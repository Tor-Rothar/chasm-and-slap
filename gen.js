// Gouffre et Baffe — génération du donjon, couche par couche (pure, sans DOM, déterministe)
// Graine du donjon : un mot de 3 à 9 lettres + 1 à 3 chiffres (ex. « ombre42 »).
// Graine d'étage : « ombre42/2 », puis « ombre42/2b », « /2c »… si l'étage n'est pas faisable.
(function(root){
const RW=32,RH=18,FW=20,FH=20,NFLOORS=20;
const T={FLOOR:0,WALL:1,DOOR:2,UP:3,DOWN:4,PILLAR:5,RUBBLE:6,WATER:7,FURN:8};
const DIRS={n:[0,-1],e:[1,0],s:[0,1],w:[-1,0]},OPP={n:'s',s:'n',e:'w',w:'e'},DK=['n','e','s','w'];
const SX=15,SY=8;
const DOOR_FRONT={n:[15,1],s:[15,RH-2],w:[1,8],e:[RW-2,8]};
const DOOR_TILES={n:[14,15,16,17].map(x=>[x,0]),s:[14,15,16,17].map(x=>[x,RH-1]),w:[7,8,9,10].map(y=>[0,y]),e:[7,8,9,10].map(y=>[RW-1,y])};
const STAIR_TILES=[[SX,SY],[SX+1,SY],[SX,SY+1],[SX+1,SY+1]];
const PILLARS6=[[6,4],[11,4],[20,4],[25,4],[6,13],[25,13]];
const M8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash(...v){let h=2166136261>>>0;for(const n of v){h=Math.imul(h^(n>>>0),16777619);h^=h>>>15}return h>>>0}
function seedNum(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
const ri=(r,a,b)=>a+Math.floor(r()*(b-a+1)),pick=(r,a)=>a[Math.floor(r()*a.length)];
const manh=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
function weighted(r,w){let s=0;for(const k in w)s+=w[k];let x=r()*s;for(const k in w){x-=w[k];if(x<0)return k}return Object.keys(w)[0]}
const SEED_RE=/^[a-z]{3,9}[0-9]{1,3}$/;
function cleanSeed(s){return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]/g,'')}

const LAYOUTS={vide:['Salle nue','répertoire'],colonnade:['Colonnade','répertoire'],crypte:['Crypte','répertoire'],refectoire:['Réfectoire','répertoire'],piliers:['Salle aux six piliers','répertoire'],bassin:['Bassin','générée'],eboulement:['Éboulement','générée'],caverne:['Caverne','générée']};
// l'aménagement suit l'étage (décor), la difficulté de quête non
const WEIGHTS=[
 {vide:3,colonnade:3,crypte:1,refectoire:3,bassin:1,eboulement:2,caverne:0},
 {vide:2,colonnade:3,crypte:3,refectoire:2,bassin:2,eboulement:3,caverne:1},
 {vide:1,colonnade:2,crypte:3,refectoire:1,bassin:2,eboulement:3,caverne:3},
 {vide:1,colonnade:1,crypte:2,refectoire:0,bassin:3,eboulement:3,caverne:5}];
const LOOPS=0.1;
const CFG={minGroup:10,maxGroups:8,
  link:{key:40,pwd:15,lever:15,riddle:10,free:20,kill:0},   // kill (gardien à tuer) : inactif tant que le combat n'existe pas
  ensMin:50,ensMax:400,ensFloors:2,keyCount:{1:75,2:20,3:5},retries:25};
const PW_A=['Lune','Ombre','Cendre','Givre','Sang','Fer','Brume','Rouille','Braise','Silex','Corbeau','Racine','Abîme','Étoile'];
const PW_B=['des abysses','de minuit','sans retour','du roi mort','de sel','d\'ébène','des anciens','de la fosse','d\'hiver','sans nom','d\'argent','des profondeurs'];
const GUARDS=['Gardien de pierre','Sentinelle d\'os','Chevalier sans visage','Golem de fer','Veilleur cornu','Colosse de basalte'];
const SPHINX=['Sphinx de cendre','Gardienne voilée','Tête de bronze','Vieux portier'];
// listes à enrichir
const HINTS=[{id:'pilier',text:'Dans le pilier se trouve la solidité du passage.'}];
const RIDDLES=[{q:'Je suis loin du nez et je me sens seule. Les personnes me sentent de loin et je suis encore plus seule.',a:['chaussette']}];

// ---------------------------------------------------------------- donjon
function genDungeon(seed){
  seed=cleanSeed(seed);
  const D={seed,floors:[],groups:[],links:[],items:[],lk:{},used:[],fseeds:[]};
  for(let k=0;k<NFLOORS;k++){
    for(let a=0;a<=CFG.retries;a++){
      const fs=`${seed}/${k+1}${a?String.fromCharCode(97+a):''}`,last=a===CFG.retries;
      // instantané léger : seul l'étage précédent peut être modifié (escalier gardé, objets d'un ensemble sur 2 étages)
      const snap=last?null:{prev:k?structuredClone(D.floors[k-1]):null,nG:D.groups.length,nL:D.links.length,nI:D.items.length,lk:Object.assign({},D.lk),used:D.used.slice()};
      const sn=seedNum(fs),r=mulberry32(sn);
      const ups=k?D.floors[k-1].downs:[{x:ri(r,5,14),y:ri(r,5,14)}];
      const f=genFloor(D,k,ups,k<NFLOORS-1,r,sn);D.floors.push(f);
      placeSystems(D,f,r);
      const res=solve(D,k);
      if(res.ok||!snap){D.fseeds.push(res.ok?fs:fs+' (non vérifiée)');break}
      D.floors.length=k;if(snap.prev)D.floors[k-1]=snap.prev;
      D.groups.length=snap.nG;D.links.length=snap.nL;D.items.length=snap.nI;D.lk=snap.lk;D.used=snap.used;
    }
  }
  return D;
}

// ---------------------------------------------------------------- étage
function genFloor(D,k,ups,hasDown,r,sn){
  const N=FW*FH,rooms=[];
  for(let y=0;y<FH;y++)for(let x=0;x<FW;x++)rooms.push({x,y,doors:{n:0,e:0,s:0,w:0},stair:null,g:-1,kind:'vide',tiles:null,layout:null,items:[],guards:[],itemPos:{},lever:null,ok:true});
  const R=(x,y)=>rooms[y*FW+x],inb=(x,y)=>x>=0&&y>=0&&x<FW&&y<FH;
  const nbs=i=>{const x=i%FW,y=(i/FW)|0,o=[];for(const d of DK){const nx=x+DIRS[d][0],ny=y+DIRS[d][1];if(inb(nx,ny))o.push([ny*FW+nx,d])}return o};
  const open=(a,d)=>{const b=R(a.x+DIRS[d][0],a.y+DIRS[d][1]);a.doors[d]=1;b.doors[OPP[d]]=1;return b};
  // étape 1 : escaliers de l'étage précédent (chaque arrivée = entrée d'un groupe racine)
  for(const p of ups)R(p.x,p.y).stair='up';
  const reserved=new Set(ups.map(p=>p.y*FW+p.x));
  // étape 2 : groupes créés un par un, dans l'ordre d'accès
  const G=Math.max(ups.length,ri(r,1,CFG.maxGroups));
  const w=Array.from({length:G},()=>0.35+r()*1.3),sw=w.reduce((a,b)=>a+b,0);
  const target=w.map(v=>CFG.minGroup+Math.round((N-CFG.minGroup*G)*v/sw));
  const lab=new Int16Array(N).fill(-1),loc=[];
  const grow=(gi,seed,size)=>{const fr=[];let n=0;
    const add=i=>{lab[i]=gi;n++;for(const [j] of nbs(i))if(lab[j]===-1&&!reserved.has(j))fr.push(j)};
    add(seed);
    while(n<size&&fr.length){const j=Math.floor(r()*fr.length),i=fr[j];fr[j]=fr[fr.length-1];fr.pop();if(lab[i]===-1)add(i)}
    return n};
  for(const u of ups){const gi=loc.length,i=u.y*FW+u.x;reserved.delete(i);loc.push({parent:-1,up:u});grow(gi,i,target[gi])}
  for(let t=ups.length;t<G;t++){
    const cand=[];
    for(let j=0;j<N;j++)if(lab[j]===-1&&!reserved.has(j)){const a=nbs(j).filter(([q])=>lab[q]!==-1);if(a.length)cand.push([j,lab[pick(r,a)[0]]])}
    if(!cand.length)break;
    const [seed,par]=pick(r,cand),gi=loc.length,n=grow(gi,seed,target[t]);
    if(n<CFG.minGroup){for(let j=0;j<N;j++)if(lab[j]===gi)lab[j]=par;continue}
    loc.push({parent:par});
  }
  for(let j=0;j<N;j++)if(lab[j]===-1){ // restes : rattachés à un groupe voisin (portes internes seulement)
    const comp=[j],seen=new Set([j]),adj=new Set();
    for(let h=0;h<comp.length;h++)for(const [q] of nbs(comp[h])){if(lab[q]===-1){if(!seen.has(q)){seen.add(q);comp.push(q)}}else adj.add(lab[q])}
    const to=adj.size?pick(r,[...adj]):0;for(const q of comp)lab[q]=to;
  }
  const base=D.groups.length;
  loc.forEach((L,li)=>{
    const ids=[];for(let j=0;j<N;j++)if(lab[j]===li)ids.push(j);
    const cx=ids.reduce((a,j)=>a+j%FW,0)/ids.length,cy=ids.reduce((a,j)=>a+((j/FW)|0),0)/ids.length;
    let best=ids[0],bd=1e9;for(const j of ids){const d=(j%FW-cx)**2+(((j/FW)|0)-cy)**2;if(d<bd){bd=d;best=j}}
    const parent=L.parent>=0?base+L.parent:(k?D.floors[k-1].rooms[L.up.y*FW+L.up.x].g:-1);
    D.groups.push({idx:base+li,f:k,n:li+1,name:`${k+1}.${li+1}`,parent,root:L.parent<0,size:ids.length,link:-1,lx:best%FW,ly:(best/FW)|0});
  });
  for(let j=0;j<N;j++)rooms[j].g=base+lab[j];
  // étape 3 : escaliers descendants, dans n'importe quel groupe
  const downs=[];
  if(hasDown){const n=ri(r,1,5);let tries=0;
    while(downs.length<n&&tries++<3000){const o=rooms[Math.floor(r()*N)];
      if(o.stair||downs.some(d=>manh(d,o)<4)||ups.some(u=>manh(u,o)<3))continue;downs.push({x:o.x,y:o.y});o.stair='down'}}
  // étape 4 : portes internes (arbre couvrant + boucles) puis une seule porte de système par groupe non racine
  const conn=new Uint8Array(N),fr=[];
  const addF=i=>{for(const [j,d] of nbs(i))if(!conn[j]&&lab[j]===lab[i])fr.push([i,d,j])};
  loc.forEach((_,li)=>{const s=lab.indexOf(li);if(s<0)return;conn[s]=1;addF(s)});
  while(fr.length){const q=Math.floor(r()*fr.length),[i,d,j]=fr[q];fr[q]=fr[fr.length-1];fr.pop();if(conn[j])continue;open(rooms[i],d);conn[j]=1;addF(j)}
  for(const o of rooms)for(const d of ['e','s']){const nx=o.x+DIRS[d][0],ny=o.y+DIRS[d][1];
    if(inb(nx,ny)&&!o.doors[d]&&R(nx,ny).g===o.g&&r()<LOOPS)open(o,d)}
  const mkLink=o=>{o.id=D.links.length;D.links.push(o);D.groups[o.to].link=o.id;return o};
  for(let li=0;li<loc.length;li++){
    const gi=base+li,par=D.groups[gi].parent;
    if(loc[li].parent<0){if(k===0)continue;const u=loc[li].up;
      const L=mkLink({type:'free',kind:'stair',from:par,to:gi,f:k-1,rx:u.x,ry:u.y});
      D.lk[`${k-1},${u.x},${u.y},down`]=L.id;D.lk[`${k},${u.x},${u.y},up`]=L.id;continue}
    const edges=[];for(const o of rooms)if(o.g===par)for(const [j,d] of nbs(o.y*FW+o.x))if(rooms[j].g===gi)edges.push([o,d]);
    const [o,d]=pick(r,edges);open(o,d);
    const L=mkLink({type:'free',kind:'door',from:par,to:gi,f:k,rx:o.x,ry:o.y,dir:d});
    D.lk[`${k},${o.x},${o.y},${d}`]=L.id;D.lk[`${k},${o.x+DIRS[d][0]},${o.y+DIRS[d][1]},${OPP[d]}`]=L.id;
  }
  for(const o of rooms)o.kind=o.stair?pick(r,['vide','colonnade']):weighted(r,WEIGHTS[Math.min(3,Math.floor(k/5))]);
  return {k,sn,rooms,ups:ups.map(p=>({...p})),downs,start:{...ups[0]},groups:loc.map((_,i)=>base+i)};
}

// ---------------------------------------------------------------- étape 5 : systèmes
function placeSystems(D,f,r){
  const used=new Set(D.used),pws=new Set(D.links.filter(l=>l.pwd).map(l=>l.pwd));
  const roomAt=(k,x,y)=>D.floors[k].rooms[y*FW+x];
  const touch=o=>{o.tiles=null;o.itemPos={}};
  for(const L of D.links){
    if(!f.groups.includes(L.to))continue;
    L.type=weighted(r,CFG.link);if(L.type==='free')continue;
    // ensemble : les groupes créés juste avant la cible (jamais elle, jamais après), 50 à 400 salles, 2 étages max
    const t=L.to,b=t-1,want=ri(r,CFG.ensMin,CFG.ensMax);let a=b,sum=D.groups[b].size;
    while(a>0&&sum<want&&D.groups[a-1].f>=D.groups[b].f-(CFG.ensFloors-1)){if(sum>=CFG.ensMin&&sum+D.groups[a-1].size>CFG.ensMax)break;a--;sum+=D.groups[a].size}
    L.ens=[a,b];L.ensName=`${D.groups[a].name}-${D.groups[b].name}`;L.ensRooms=sum;
    const pool=[];for(let g=a;g<=b;g++){const fl=D.floors[D.groups[g].f];for(const o of fl.rooms)if(o.g===g&&!used.has(`${fl.k},${o.x},${o.y}`))pool.push([fl.k,o])}
    const put=it=>{const q=Math.floor(r()*pool.length),[k,o]=pool[q];pool.splice(q,1);used.add(`${k},${o.x},${o.y}`);touch(o);
      Object.assign(it,{id:D.items.length,link:L.id,f:k,rx:o.x,ry:o.y});D.items.push(it);o.items.push(it.id);return [k,o]};
    // côté où se tient un gardien / se trouve le mécanisme
    const side=L.kind==='door'?roomAt(L.f,L.rx,L.ry):roomAt(L.f,L.rx,L.ry);
    const gpos=L.kind==='door'?DOOR_FRONT[L.dir]:[SX,SY-1];
    if(L.type==='key'){const n=+weighted(r,CFG.keyCount);L.keys=[];for(let i=0;i<n;i++){const name=D.groups[t].name+'abc'[i];L.keys.push(name);put({type:'key',name})}}
    else if(L.type==='pwd'){let pw;do{pw=pick(r,PW_A)+' '+pick(r,PW_B)}while(pws.has(pw)&&pws.size<150);pws.add(pw);L.pwd=pw;L.guard=pick(r,GUARDS);
      put({type:'stele',text:`« ${pw} »`,pwd:pw});side.guards.push({link:L.id,x:gpos[0],y:gpos[1]});touch(side)}
    else if(L.type==='riddle'){const q=Math.floor(r()*RIDDLES.length);L.riddle=q;L.guard=pick(r,SPHINX);side.guards.push({link:L.id,x:gpos[0],y:gpos[1]});touch(side)}
    else if(L.type==='lever'){const h=pick(r,HINTS);L.hint=h.id;const [,o]=put({type:'stele',text:h.text,hint:h.id});o.kind='piliers';o.lever={link:L.id,p:ri(r,0,5)}}
  }
  D.used=[...used];
}

// ---------------------------------------------------------------- salles
function setT(t,x,y,v){if(x>0&&y>0&&x<RW-1&&y<RH-1)t[y*RW+x]=v}
function fill(t,x,y,w,h,v){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)setT(t,i,j,v)}
function decorate(t,r,kind){
  switch(kind){
  case 'vide':for(let i=ri(r,0,4);i>0;i--)setT(t,ri(r,2,RW-3),ri(r,2,RH-3),T.RUBBLE);break;
  case 'colonnade':for(const x of [4,8,12,19,23,27])for(const y of [4,13])setT(t,x,y,T.PILLAR);break;
  case 'piliers':for(const [x,y] of PILLARS6)setT(t,x,y,T.PILLAR);break;
  case 'crypte':for(const x of [4,7,10,21,24,27]){fill(t,x,3,1,2,T.FURN);fill(t,x,13,1,2,T.FURN)}break;
  case 'refectoire':for(const [x,y] of [[5,4],[20,4],[5,13],[20,13]])fill(t,x,y,7,1,T.FURN);break;
  case 'bassin':{const cx=pick(r,[7,24]),cy=pick(r,[5,12]),rx=ri(r,3,5),ry=ri(r,2,3);
    for(let y=1;y<RH-1;y++)for(let x=1;x<RW-1;x++){const a=(x-cx)/rx,b=(y-cy)/ry;if(a*a+b*b<=1)setT(t,x,y,T.WATER)}break}
  case 'eboulement':for(let c=ri(r,3,6);c>0;c--){let x=ri(r,3,RW-4),y=ri(r,3,RH-4);for(let s=ri(r,4,10);s>0;s--){setT(t,x,y,T.RUBBLE);x+=ri(r,-1,1);y+=ri(r,-1,1)}}break;
  case 'caverne':{let g=new Uint8Array(RW*RH);
    for(let y=1;y<RH-1;y++)for(let x=1;x<RW-1;x++)g[y*RW+x]=r()<0.36?1:0;
    for(let it=0;it<3;it++){const n=new Uint8Array(RW*RH);
      for(let y=1;y<RH-1;y++)for(let x=1;x<RW-1;x++){let c=0;
        for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)if(i||j){const xx=x+i,yy=y+j;c+=(xx<=0||yy<=0||xx>=RW-1||yy>=RH-1)?1:g[yy*RW+xx]}
        n[y*RW+x]=c>=5?1:0}
      g=n}
    for(let y=1;y<RH-1;y++)for(let x=1;x<RW-1;x++)if(g[y*RW+x])t[y*RW+x]=T.WALL;break}
  }
}
const walk=v=>v===T.FLOOR||v===T.DOOR||v===T.UP||v===T.DOWN;
// zone atteignable en 8 directions (sans raser les murs), corps exclus
function reach8(t,from,blocked){
  const free=(x,y)=>x>=0&&y>=0&&x<RW&&y<RH&&walk(t[y*RW+x])&&!blocked.has(y*RW+x);
  const seen=new Uint8Array(RW*RH),q=[];for(const [x,y] of from)if(free(x,y)){seen[y*RW+x]=1;q.push(y*RW+x)}
  for(let h=0;h<q.length;h++){const i=q[h],x=i%RW,y=(i/RW)|0;
    for(const [dx,dy] of M8){const nx=x+dx,ny=y+dy;if(!free(nx,ny))continue;if(dx&&dy&&(!free(x+dx,y)||!free(x,y+dy)))continue;const j=ny*RW+nx;if(!seen[j]){seen[j]=1;q.push(j)}}}
  return seen;
}
const nearOk=(seen,x,y)=>M8.some(([dx,dy])=>{const nx=x+dx,ny=y+dy;return nx>=0&&ny>=0&&nx<RW&&ny<RH&&seen[ny*RW+nx]});
const inClear=(x,y)=>(x>=13&&x<=18&&y>=6&&y<=11)||(x>=13&&x<=18&&(y<=3||y>=RH-4))||(y>=6&&y<=11&&(x<=3||x>=RW-4));
function roomTiles(D,k,room){
  if(room.tiles)return room.tiles;
  const sn=D.floors[k].sn;
  for(let a=0;a<14;a++){
    const r=mulberry32(hash(sn,room.x,room.y,a)),t=new Uint8Array(RW*RH);
    for(let y=0;y<RH;y++)for(let x=0;x<RW;x++)if(!x||!y||x===RW-1||y===RH-1)t[y*RW+x]=T.WALL;
    const kind=a<13?room.kind:(room.lever?'piliers':'vide');decorate(t,r,kind);
    fill(t,13,6,6,6,T.FLOOR);const keys=[];
    const CLR={n:[13,1,6,3],s:[13,RH-4,6,3],w:[1,6,3,6],e:[RW-4,6,3,6]};
    for(const d of DK)if(room.doors[d]){for(const [x,y] of DOOR_TILES[d])t[y*RW+x]=T.DOOR;fill(t,...CLR[d],T.FLOOR);keys.push(DOOR_TILES[d][1])}
    if(room.stair){fill(t,SX,SY,2,2,room.stair==='up'?T.UP:T.DOWN);keys.push([SX,SY])}
    if(room.lever)for(const [x,y] of PILLARS6)t[y*RW+x]=T.PILLAR;
    // objets : clefs sur du sol, stèles (obstacles) au milieu d'un espace dégagé
    const base=reach8(t,keys.length?keys:[[15,11]],new Set());
    const spots=[],open3=[];
    for(let y=2;y<RH-2;y++)for(let x=2;x<RW-2;x++){const i=y*RW+x;if(!base[i]||t[i]!==T.FLOOR||inClear(x,y))continue;spots.push([x,y]);
      if(M8.every(([dx,dy])=>t[(y+dy)*RW+x+dx]===T.FLOOR))open3.push([x,y])}
    const pos={};let fail=false;const takeSpot=(list,p)=>{const j=list.findIndex(q=>q[0]===p[0]&&q[1]===p[1]);if(j>=0)list.splice(j,1)};
    for(const id of room.items){const it=D.items[id],list=it.type==='stele'?open3:spots;
      if(!list.length){fail=true;break}const p=list.splice(Math.floor(r()*list.length),1)[0];pos[id]=p;takeSpot(spots,p);takeSpot(open3,p);
      if(it.type==='stele')for(const [dx,dy] of M8)takeSpot(open3,[p[0]+dx,p[1]+dy])}
    if(fail)continue;
    // vérification dans la salle : portes, escalier, objets, stèles, levier et gardiens reliés malgré les corps
    const blocked=new Set();for(const id of room.items)if(D.items[id].type==='stele')blocked.add(pos[id][1]*RW+pos[id][0]);
    for(const g of room.guards)blocked.add(g.y*RW+g.x);
    const seen=reach8(t,keys.length?keys:[[15,11]],blocked);
    const ok=keys.every(([x,y])=>seen[y*RW+x])&&
      room.items.every(id=>{const [x,y]=pos[id];return D.items[id].type==='stele'?nearOk(seen,x,y):seen[y*RW+x]})&&
      room.guards.every(g=>nearOk(seen,g.x,g.y))&&(!room.lever||nearOk(seen,...PILLARS6[room.lever.p]));
    if(!ok)continue;
    room.tiles=t;room.layout=kind;room.itemPos=pos;room.ok=true;return t;
  }
  // dernier recours : salle nue (tolère l'échec, signalé au solveur)
  room.ok=false;const t=new Uint8Array(RW*RH);for(let y=0;y<RH;y++)for(let x=0;x<RW;x++)if(!x||!y||x===RW-1||y===RH-1)t[y*RW+x]=T.WALL;
  for(const d of DK)if(room.doors[d])for(const [x,y] of DOOR_TILES[d])t[y*RW+x]=T.DOOR;
  if(room.stair)fill(t,SX,SY,2,2,room.stair==='up'?T.UP:T.DOWN);
  room.itemPos={};room.items.forEach((id,i)=>room.itemPos[id]=[4+i*3,3]);room.tiles=t;room.layout='vide';return t;
}

// ---------------------------------------------------------------- étape 6 : solveur
// Joue le donjon déjà généré : on part de l'entrée, on ramasse ce qui est atteignable, on ouvre ce qui peut l'être, jusqu'à ne plus rien changer.
// upTo (facultatif) : vérifie seulement l'étage upTo, les étages précédents étant déjà validés (ils restent tous ouverts)
function solve(D,upTo){
  const nf=D.floors.length,op=new Set(),inv=new Set(),levers=new Set();
  const inc=upTo!=null&&upTo>0,lo=inc?upTo-1:0;
  const isOpen=L=>!L||L.type==='free'||op.has(L.id);
  const canOpen=L=>{if(L.type==='key'||L.type==='pwd')return D.items.filter(i=>i.link===L.id).every(i=>inv.has(i.id));
    if(L.type==='riddle')return true;if(L.type==='lever')return levers.has(L.id);return false};
  // seules les salles qui portent un objet, un gardien ou un levier doivent être validées ; les autres sont calculées à la demande (salle nue en dernier recours)
  for(let k=lo;k<nf;k++)for(const o of D.floors[k].rooms){if(!o.items.length&&!o.guards.length&&!o.lever)continue;roomTiles(D,k,o);if(!o.ok)return {ok:false,why:'salle'}}
  // acquis des étages déjà validés
  let firstL=0,firstI=0;
  if(inc){firstL=D.links.findIndex(L=>D.groups[L.to].f>=upTo);if(firstL<0)firstL=D.links.length;
    for(const L of D.links)if(L.id<firstL)op.add(L.id);
    for(const it of D.items)if(D.groups[D.links[it.link].to].f<upTo)inv.add(it.id);
    for(const L of D.links)if(L.type==='lever'&&L.id<firstL)levers.add(L.id)}
  let reached;
  for(let it=0;it<200;it++){
    reached=new Set();const q=[];
    const go=(k2,x2,y2)=>{if(k2<lo)return;const key=`${k2},${x2},${y2}`;if(!reached.has(key)){reached.add(key);q.push([k2,x2,y2])}};
    if(inc){for(const o of D.floors[lo].rooms)go(lo,o.x,o.y)}else{const st=D.floors[0].start;go(0,st.x,st.y)}
    for(let h=0;h<q.length;h++){const [k,x,y]=q[h],o=D.floors[k].rooms[y*FW+x];
      for(const d of DK)if(o.doors[d]){const id=D.lk[`${k},${x},${y},${d}`];if(isOpen(id==null?null:D.links[id]))go(k,x+DIRS[d][0],y+DIRS[d][1])}
      if(o.stair==='down'&&k+1<nf&&isOpen(D.links[D.lk[`${k},${x},${y},down`]]))go(k+1,x,y);
      if(o.stair==='up'&&k>0)go(k-1,x,y)}
    let ch=false;
    for(const key of reached){const [k,x,y]=key.split(',').map(Number),o=D.floors[k].rooms[y*FW+x];
      for(const id of o.items)if(!inv.has(id)){inv.add(id);ch=true}
      if(o.lever&&!levers.has(o.lever.link)){levers.add(o.lever.link);ch=true}}
    for(const L of D.links){if(isOpen(L))continue;const side=`${L.f},${L.rx},${L.ry}`;if(reached.has(side)&&canOpen(L)){op.add(L.id);ch=true}}
    if(!ch)break;
  }
  let rooms=0;for(let k=lo;k<nf;k++)rooms+=D.floors[k].rooms.length;
  const ok=reached.size===rooms&&D.links.every(isOpen)&&inv.size===D.items.length;
  return {ok,reached:reached.size,rooms,closed:D.links.filter(l=>!isOpen(l)).length};
}

// coût (en PM) pour atteindre chaque case depuis (sx,sy), jusqu'à max ; 0 = inatteignable (ou départ). Mêmes règles que findPath.
function costMap(t,sx,sy,blocked,max){const B=blocked||new Set(),out=new Float32Array(RW*RH),lim=Math.round(max*2);
  const fl=(x,y)=>x>=0&&y>=0&&x<RW&&y<RH&&t[y*RW+x]===T.FLOOR;
  const dist=new Int32Array(RW*RH).fill(1e9),s=sy*RW+sx,bk=[[s]];dist[s]=0;
  for(let c=0;c<bk.length&&c<=lim;c++){const L=bk[c];if(!L)continue;
    for(const i of L){if(dist[i]!==c)continue;if(i!==s)out[i]=c/2;if(i!==s&&!fl(i%RW,(i/RW)|0))continue;const x=i%RW,y=(i/RW)|0;
      for(const [dx,dy,w] of MOVES){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=RW||ny>=RH)continue;const j=ny*RW+nx;if(B.has(j)||!walk(t[j]))continue;
        if(dx&&dy&&(!fl(x+dx,y)||!fl(x,y+dy)))continue;const nc=c+w;if(nc<=lim&&nc<dist[j]){dist[j]=nc;(bk[nc]=bk[nc]||[]).push(j)}}}}
  return out}
// chemin le moins coûteux, 8 directions : côté = 1 point, diagonale = 1,5 point. blocked : cases occupées.
const MOVES=[[1,0,2],[-1,0,2],[0,1,2],[0,-1,2],[1,1,3],[1,-1,3],[-1,1,3],[-1,-1,3]];
// les portes et l'escalier ne se traversent pas : on n'y entre que comme destination (pour quitter la salle ou l'étage)
function findPath(t,sx,sy,tx,ty,blocked){
  const B=blocked||new Set(),free=(x,y)=>x>=0&&y>=0&&x<RW&&y<RH&&(x===tx&&y===ty?walk(t[y*RW+x]):t[y*RW+x]===T.FLOOR);
  if(!free(tx,ty)||B.has(ty*RW+tx))return null;
  const s=sy*RW+sx,g=ty*RW+tx;if(s===g)return {path:[],cost:0};
  const dist=new Int32Array(RW*RH).fill(1e9),prev=new Int32Array(RW*RH).fill(-1),bk=[[s]];dist[s]=0;
  for(let c=0;c<bk.length;c++){const L=bk[c];if(!L)continue;
    for(const i of L){if(dist[i]!==c)continue;if(i===g){c=bk.length;break}const x=i%RW,y=(i/RW)|0;
      for(const [dx,dy,w] of MOVES){const nx=x+dx,ny=y+dy;if(!free(nx,ny))continue;const j=ny*RW+nx;if(B.has(j))continue;
        if(dx&&dy&&(!free(x+dx,y)||!free(x,y+dy)))continue;
        const nc=c+w;if(nc<dist[j]){dist[j]=nc;prev[j]=i;(bk[nc]=bk[nc]||[]).push(j)}}}}
  if(prev[g]<0)return null;
  const p=[];for(let i=g;i!==s;i=prev[i])p.push([i%RW,(i/RW)|0]);return {path:p.reverse(),cost:dist[g]/2};
}
root.GB={costMap,mulberry32,seedNum,reach8,RW,RH,FW,FH,NFLOORS,T,DIRS,OPP,DK,SX,SY,DOOR_TILES,STAIR_TILES,PILLARS6,M8,LAYOUTS,CFG,HINTS,RIDDLES,SEED_RE,cleanSeed,genDungeon,roomTiles,findPath,walk,solve};
})(typeof window!=='undefined'?window:globalThis);
