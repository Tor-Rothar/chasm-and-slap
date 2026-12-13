// Généré par build.py à partir de jeu.html : ne pas modifier à la main.
// ==== DÉBUT DU MOTEUR ====
const {RW,RH,FW,FH,T,DIRS,OPP,DK,SX,SY,DOOR_TILES,STAIR_TILES,PILLARS6,LAYOUTS,RIDDLES,SEED_RE,cleanSeed,genDungeon,roomTiles,findPath,walk,mulberry32,seedNum,reach8}=GB;
const TYPE_LABEL={key:'clef',pwd:'mot de passe',lever:'levier',riddle:'énigme',free:'libre',kill:'gardien à tuer'};
const LINK_COL={key:'#d9a441',pwd:'#d0574a',riddle:'#d0574a',lever:'#a07be0',free:'#7bd07b',kill:'#d0574a'};
const COLORS=['#d9a441','#5fb0e8','#e86f5f','#7bd07b','#c58be8','#e8c35f','#5fe0d0','#e88fb8'];
const GCOL=(i,a=1)=>`hsla(${(i*67+20)%360},48%,46%,${a})`;
const SPAWN=[[15,11],[16,11],[14,11],[17,11],[13,11],[18,11],[14,10],[17,10]];
const S={D:null,G:null,role:null,slot:1,sel:1,follow:1,view:{f:0,rx:0,ry:0},mapF:null,show:{col:1,name:1,key:1,stele:1,guard:1,ens:1,all:0,pwd:0,res:1},link:-1,me:null,dj:'',code:'',net:'—'};
let RES=[],VIS=[],PATH={},PREV={},SEEN={},NR=null,note='',noteT=0;
const $=id=>document.getElementById(id);
const isMJ=()=>S.role==='mj'||S.role==='local';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pjOf=n=>S.G.pj[n-1];
const roomOf=(f,rx,ry)=>S.D.floors[f].rooms[ry*FW+rx];
const gname=g=>S.D.groups[g].name;
const linkAt=(f,rx,ry,k)=>{const id=S.D.lk[`${f},${rx},${ry},${k}`];return id==null?null:S.D.links[id]};
const opened=L=>!L||L.type==='free'||S.G.op.includes(L.id);
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]/g,'');
const enc=set=>{if(!set.size)return '';const b=new Uint8Array(50);for(const i of set)b[i>>3]|=1<<(i&7);return btoa(String.fromCharCode(...b))};
const dec=s=>{const o=new Set();try{const b=atob(s);for(let i=0;i<b.length;i++){const c=b.charCodeAt(i);for(let j=0;j<8;j++)if(c&1<<j)o.add(i*8+j)}}catch(e){}return o};
let HOOK=null; // crochet de journal (salle d'essai)
function addLog(s){if(HOOK)HOOK('log',String(s));S.G.log.push(String(s).slice(0,160));while(S.G.log.length>5)S.G.log.shift()}
function flash(s){note=s;noteT=Date.now();render();setTimeout(render,3200)}

// ================= moteur (MJ, autorité) =================
// salle de test : la salle d'arrivée de l'étage 2 devient une arène avec piliers et murets (escalier au centre pour revenir)
function makeTestRoom(D){const o=D.floors[1].rooms.find(r=>r.x===D.floors[1].start.x&&r.y===D.floors[1].start.y),t=roomTiles(D,1,o).slice();
  for(let y=1;y<RH-1;y++)for(let x=1;x<RW-1;x++){const v=t[y*RW+x];if(v!==T.UP&&v!==T.DOWN)t[y*RW+x]=T.FLOOR}
  for(const [x,y] of [[6,4],[6,13],[25,4],[25,13],[11,8],[20,9]])t[y*RW+x]=T.PILLAR;
  for(const [x0,x1,y] of [[9,12,3],[19,22,14]])for(let x=x0;x<=x1;x++)t[y*RW+x]=T.WALL;
  for(const [x,y0,y1] of [[4,7,10],[27,7,10]])for(let y=y0;y<=y1;y++)t[y*RW+x]=T.WALL;
  o.tiles=t;o.ok=true;o.items=[];o.guards=[];o.lever=null}
function startGame(seed,role,auto){
  S.D=genDungeon(seed);const st=S.D.floors[0].start;
  S.G={v:5,seed:S.D.seed,dj:S.dj,cof:[],cofR:[],cofid:0,cer:[],cerR:[],cerid:0,spe:[],acid:{},pj:SPAWN.map((p,i)=>({n:i+1,on:i===0?1:0,f:0,rx:st.x,ry:st.y,x:p[0],y:p[1],tg:0,ctl:0,peer:null,imm:0})),inv:{k:[],p:[]},op:[],tk:[],dlg:null,log:[],vis:[],res:[],ch:[null,null,null,null,null,null,null,null],mo:[],np:[],ack:{},say:{},sid:0,vote:null,mid:0,cb:null,ask:null,rest:{s:2,l:0,d:0},rev:[],fl:0,gd:[],gid:0,pd:{},ws:{},sr:[],over:null,auto:auto===false?0:1,dif:2,dv:{}};
  VIS=S.D.floors.map(()=>new Set());RES=S.D.floors.map(()=>new Set());PATH={};markVis(pjOf(1));
  S.role=role;S.sel=1;S.follow=1;
  addLog('Le groupe descend l’escalier de pierre. Le Gouffre s’ouvre sous vos pieds.');
  changed();
}
const markVis=p=>VIS[p.f].add(p.ry*FW+p.rx);
// un PJ à terre (ou hors jeu) dont c'est le tour termine automatiquement son tour
function autoEndKO(){const c=S.G.cb;for(let k=0;c&&S.G.cb===c&&k<10;k++){const e=c.ord[c.i];if(!e||e[0]!=='p')return;const s=sh(e[1]);
  if(!(s.ko||!pjOf(e[1]).on))return;addLog(`${pname(e[1])} est ${s.ko?'à terre':'absent'} : fin de tour automatique.`);advance()}}
function changed(){if(!S.G)return;if(isMJ()){autoPreset();soloShare();checkCombat();autoEndKO();checkDif();checkResolved();S.G.vis=VIS.map(enc);S.G.res=RES.map(enc);save();publish()}autoSel();render();if(S.essai)essaiBarUI()}
// partie locale ou salle d'essai : le PJ dont c'est le tour est choisi automatiquement (une fois par tour, on peut en changer ensuite)
function autoSel(){const c=S.G.cb;if(S.role!=='local'||!c)return;const e=c.ord[c.i],k=c.id+':'+c.rd+':'+c.i;if(e&&e[0]==='p'&&!pjOf(e[1]).mc&&S.autoKey!==k){S.autoKey=k;S.sel=S.follow=e[1]}}
const ON=(p,f,rx,ry)=>p.on&&!p.out&&p.f===f&&p.rx===rx&&p.ry===ry; // PJ présent dans la salle (pas en attente à une sortie)
const fmt=v=>String(Math.round(v*10)/10).replace('.',',');
const tilesOf=p=>roomTiles(S.D,p.f,roomOf(p.f,p.rx,p.ry));
// corps qui occupent une case : PJ présents + gardiens non passés
function bodies(f,rx,ry,except,exMon,exNpc){const ex=[].concat(except||[]),B=new Set(),room=roomOf(f,rx,ry);
  for(const q of S.G.pj)if(!ex.includes(q.n)&&ON(q,f,rx,ry))B.add(q.y*RW+q.x);
  for(const g of room.guards)if(!opened(S.D.links[g.link]))B.add(g.y*RW+g.x);
  for(const k of (S.G.cof||[]))if(k.f===f&&k.rx===rx&&k.ry===ry)B.add(k.y*RW+k.x);
  for(const k of (S.G.cer||[]))if(k.f===f&&k.rx===rx&&k.ry===ry)for(const [x,y] of cerCells(k))B.add(y*RW+x);
  for(const d of DK)if(room.doors[d])for(const [x,y] of DOOR_TILES[d])B.add(y*RW+x); // portes et escaliers : infranchissables (on les touche pour sortir)
  if(room.stair)for(const [x,y] of STAIR_TILES)B.add(y*RW+x);
  roomTiles(S.D,f,room);for(const id of room.items)if(S.D.items[id].type==='stele'&&!(S.D.items[id].pwd&&isSpeRoom(f,rx,ry)!=null)){const q=room.itemPos[id];if(q)B.add(q[1]*RW+q[0])}
  for(const q of (S.G.spe||[]))if(q.f===f&&q.rx===rx&&q.ry===ry)B.add(q.y*RW+q.x);
  for(const m of S.G.mo)if(m.pv>0&&m.id!==exMon&&m.f===f&&m.rx===rx&&m.ry===ry)for(const [x,y] of cellsOf(m))B.add(y*RW+x);
  for(const q of S.G.np)if(q.id!==exNpc&&q.f===f&&q.rx===rx&&q.ry===ry)B.add(q.y*RW+q.x);
  if(isShopRoom(f,rx,ry))B.add(SHOP_POS[1]*RW+SHOP_POS[0]);
  if(isTavRoom(f,rx,ry))B.add(TAV_POS[1]*RW+TAV_POS[0]);
  return B}
function pathFor(n,x,y){const p=pjOf(n);return findPath(tilesOf(p),p.x,p.y,x,y,bodies(p.f,p.rx,p.ry,n))}
const M8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
// cases de sol libres les plus proches d'un point de départ
function freeCells(f,rx,ry,from,except){
  const t=roomTiles(S.D,f,roomOf(f,rx,ry)),B=bodies(f,rx,ry,except||0),q=from.map(([x,y])=>y*RW+x),seen=new Set(q),out=[];
  for(let h=0;h<q.length&&out.length<12;h++){const i=q[h],x=i%RW,y=(i/RW)|0;if(t[i]===T.FLOOR&&!B.has(i))out.push([x,y]);
    for(const [dx,dy] of M8){const nx=x+dx,ny=y+dy;if(nx<1||ny<1||nx>=RW-1||ny>=RH-1)continue;const j=ny*RW+nx;if(!seen.has(j)&&walk(t[j])){seen.add(j);q.push(j)}}}
  return out;
}
function orderMove(n,x,y,intent){
  const p=pjOf(n);if(!p.on)return;
  const r=pathFor(n,x,y);
  if(!r){if(isMJ())flash('Impossible d’aller là (case occupée ou inaccessible).');return}
  if(sh(n).ko)return flash(`${pname(n)} est à terre.`);
  if(inCbt(p)){const c=S.G.cb;if(!isCur(n))return flash('Ce n\u2019est pas le tour de ce personnage.');
    if(r.cost>c.pm)return flash(`Pas assez de PM (coût ${fmt(r.cost)}, reste ${fmt(c.pm)}).`);c.pm-=r.cost}
  PATH[n]={pts:r.path,x,y,intent};if(!r.path.length){delete PATH[n];arrive(n,intent)}
}
// s'approcher d'une cible (gardien, stèle, pilier, personnage) : case libre adjacente la moins chère
const adjacent=(p,x,y)=>Math.max(Math.abs(p.x-x),Math.abs(p.y-y))===1;
function approach(n,gx,gy,intent){
  const p=pjOf(n);let best=null;
  if(adjacent(p,gx,gy))return arrive(n,intent);
  for(const [dx,dy] of M8){const r=pathFor(n,gx+dx,gy+dy);if(r&&(!best||r.cost<best.c))best={c:r.cost,x:gx+dx,y:gy+dy}}
  if(!best)return flash('Impossible d\u2019approcher.');
  if(inCbt(p)&&best.c>S.G.cb.pm)return flash('Trop loin pour ce tour.');
  orderMove(n,best.x,best.y,intent);
}
function tick(){
  if(!isMJ()||!S.G)return;let any=false;
  for(const k in PATH){const n=+k,o=PATH[k],p=pjOf(n);
    if(!o.pts.length||!p.on){delete PATH[k];continue}
    const [x,y]=o.pts[0],B=bodies(p.f,p.rx,p.ry,n);
    if(B.has(y*RW+x)){const r=findPath(tilesOf(p),p.x,p.y,o.x,o.y,B);if(!r||!r.path.length)delete PATH[k];else o.pts=r.path;continue}
    if(!aooOnPJStep(n,x,y)){delete PATH[k];any=true;continue}
    o.pts.shift();PREV[n]=[p.x,p.y];p.x=x;p.y=y;any=true;pickup(n);acidHit(['p',n],x,y,'traverse');if(!eAlive(['p',n])){delete PATH[k];continue}
    if(!o.pts.length){delete PATH[k];arrive(n,o.intent)}}
  if(any)changed();
}
setInterval(tick,75);
function pickup(n){
  const p=pjOf(n),room=roomOf(p.f,p.rx,p.ry);roomTiles(S.D,p.f,room);
  if(!keyOnFloor(p.f,p.rx,p.ry))return;
  for(const id of room.items){const q=room.itemPos[id];if(!q||q[0]!==p.x||q[1]!==p.y)continue;const it=S.D.items[id];
    if(it.type==='key'&&!S.G.tk.includes(id)){S.G.tk.push(id);S.G.inv.k.push(it.name);addLog(`${pname(n)} ramasse la clef ${it.name}.`)}}
}
function gate(n,L){
  if(opened(L))return true;
  if(L.type==='key'){const miss=L.keys.filter(k=>!S.G.inv.k.includes(k));
    if(!miss.length){S.G.inv.k=S.G.inv.k.filter(k=>!L.keys.includes(k));addLog(`${pname(n)} ouvre le passage vers ${gname(L.to)} avec ${L.keys.join(', ')}.`);onOpen(L);return true}
    addLog(`${L.kind==='stair'?'Une grille scelle l\u2019escalier':'Porte scellée'} vers ${gname(L.to)} : il faut ${L.keys.join(', ')}.`);return false}
  if(L.type==='lever'){addLog(`Une grille massive bloque le passage vers ${gname(L.to)}. Aucune serrure : un mécanisme la retient.`);return false}
  if(L.type==='kill'){addLog(`${L.guard||'Un gardien'} bloque le passage vers ${gname(L.to)}. (Combat à venir.)`);return false}
  if(S.G.dlg){addLog(S.G.dlg.pj===n?`${L.guard} attend toujours votre réponse.`:'Une interaction est déjà en cours.');return false}
  S.G.dlg={pj:n,link:L.id};
  addLog(L.type==='riddle'?`${L.guard} barre le passage vers ${gname(L.to)} et pose une énigme.`:`${L.guard} barre le passage vers ${gname(L.to)} : « Le mot de passe ? »`);return false;
}
function arrive(n,intent){
  const p=pjOf(n),v=tilesOf(p)[p.y*RW+p.x];
  if(intent&&intent.guard!=null){const L=S.D.links[intent.guard];if(!opened(L))gate(n,L);changed();return}
  if(intent&&intent.act){doAct(n,intent.act,intent.t);return}
  if(intent&&intent.exit){exitVote(n,intent.exit);return}
  if(v===T.DOOR)tryExit(n,{door:p.y===0?'n':p.y===RH-1?'s':p.x===0?'w':'e'});
  else if(v===T.UP||v===T.DOWN)tryExit(n,{stair:v===T.UP?'up':'down'});
  changed();
}
// changement de salle : au moins 50 % des PJ présents dans la salle doivent être dans la porte (ou sur l'escalier)
// ==== sorties : repère 2×2 derrière chaque porte (et l'escalier), fuite tour par tour, vote en attendant dehors ====
const INR=(p,f,rx,ry)=>p.on&&p.f===f&&p.rx===rx&&p.ry===ry; // PJ de la salle, y compris ceux qui attendent à une sortie
const exitCells=d=>d==='stair'?STAIR_TILES:DOOR_TILES[d];
const exitKey=(room,d)=>d==='stair'?room.stair:d;
const exitLab=(room,d)=>d==='stair'?(room.stair==='up'?'escalier montant':'escalier descendant'):{n:'porte nord',s:'porte sud',w:'porte ouest',e:'porte est'}[d];
function exitProblem(p,d){const room=roomOf(p.f,p.rx,p.ry);if(S.essai)return 'Salle d’essai : pas de sortie.';
  if(d==='stair'?!room.stair:!room.doors[d])return 'Pas de sortie ici.';if(d==='stair'&&room.stair==='up'&&p.f===0)return 'La lumière du jour filtre là-haut… Pas question de remonter maintenant.';
  if(S.G.test)return 'Salle de test : utilise l’escalier habituel.';return null}
// toucher un repère : fuir vers cette sortie (désengagement ou +5 PM en combat), puis voter une fois au contact
function fleeTo(n,d){const p=pjOf(n),s=sh(n);if(!p||!p.on||p.out||!s.ok)return;if(s.ko)return fail(`${pname(n)} est à terre.`);
  const pb=exitProblem(p,d);if(pb)return fail(pb);const cells=exitCells(d),near=(x,y)=>cells.some(([a,b])=>Math.max(Math.abs(a-x),Math.abs(b-y))===1);
  if(near(p.x,p.y))return exitVote(n,d);
  const fight=inCbt(p),c=S.G.cb;if(fight&&!isCur(n))return fail('Ce n’est pas le tour de ce personnage.');
  const t=tilesOf(p),B=bodies(p.f,p.rx,p.ry,n);let best=null;
  for(const [a,b] of cells)for(const [dx,dy] of M8){const x=a+dx,y=b+dy;if(x<1||y<1||x>=RW-1||y>=RH-1||t[y*RW+x]!==T.FLOOR||B.has(y*RW+x))continue;const r=pathFor(n,x,y);if(r&&(!best||r.cost<best.c))best={x,y,c:r.cost}}
  if(!best)return fail('Sortie bloquée.');
  if(fight&&c.act&&best.c>c.pm){const v=meleeFoes(['p',n]).length?'dis':'dash';doAct(n,v,null)}
  if(!fight||best.c<=S.G.cb.pm){addLog(`${pname(n)} se dirige vers la ${exitLab(roomOf(p.f,p.rx,p.ry),d)}.`);return orderMove(n,best.x,best.y,{exit:d})}
  // trop loin pour ce tour : avancer au plus près de la sortie
  let q=null;for(const r of reachCells(['p',n],S.G.cb.pm)){const h=Math.max(Math.abs(r.x-best.x),Math.abs(r.y-best.y));if(!q||h<q.h||(h===q.h&&r.c<q.c))q={...r,h}}
  if(!q||(q.x===p.x&&q.y===p.y))return fail('Plus de PM pour fuir ce tour.');addLog(`${pname(n)} fuit vers la ${exitLab(roomOf(p.f,p.rx,p.ry),d)}.`);orderMove(n,q.x,q.y)}
function exitVote(n,d){const p=pjOf(n),room=roomOf(p.f,p.rx,p.ry),pb=exitProblem(p,d);if(pb)return fail(pb);
  if(!gate(n,linkAt(p.f,p.rx,p.ry,exitKey(room,d))))return;
  p.out=d;delete PATH[n];const c=S.G.cb;let wasCur=false;if(c&&c.f===p.f&&c.rx===p.rx&&c.ry===p.ry){const e=c.ord[c.i];wasCur=e&&e[0]==='p'&&e[1]===n;dropFromOrder(['p',n])}
  addLog(`${pname(n)} sort par la ${exitLab(room,d)} et attend le groupe.`);if(!exitCheck(p.f,p.rx,p.ry)&&wasCur)advance()}
// 50 % ou plus des PJ non à terre (hors mercenaires) attendent à la même sortie : tout le groupe part ; aussi quand plus personne n'est debout dans la salle
function exitCheck(f,rx,ry){const all=S.G.pj.filter(q=>INR(q,f,rx,ry)),out=all.filter(q=>q.out);if(!out.length)return false;
  const vot=all.filter(q=>!q.mc&&!sh(q.n).ko),tally={};for(const q of out)if(!q.mc)tally[q.out]=(tally[q.out]||0)+1;
  let d=Object.keys(tally).sort((a,b)=>tally[b]-tally[a])[0];const inside=all.some(q=>!q.out&&!sh(q.n).ko);
  if(!(tally[d]>=(S.G.solo?1:Math.ceil(vot.length/2)))&&inside)return false;const room=roomOf(f,rx,ry),n=out.find(q=>q.out===d).n;
  tryExit(n,d==='stair'?{stair:room.stair,force:1}:{door:d,force:1});return true}
function exitBack(n){const p=pjOf(n);if(!p||!p.out)return;const d=p.out;delete p.out;const spot=freeCells(p.f,p.rx,p.ry,exitCells(d).map(([x,y])=>[Math.min(RW-2,Math.max(1,x)),Math.min(RH-2,Math.max(1,y))]),n)[0];
  if(spot){p.x=spot[0];p.y=spot[1]}const c=S.G.cb;if(c&&c.f===p.f&&c.rx===p.rx&&c.ry===p.ry)c.ord.push(['p',n]);addLog(`${pname(n)} revient dans la salle.`)}
function tryExit(n,o){if(S.essai)return fail('Salle d’essai : pas de sortie.');
  const p=pjOf(n),{f,rx,ry}=p,grp=S.G.pj.filter(q=>o.force?INR(q,f,rx,ry):(ON(q,f,rx,ry)&&!sh(q.n).ko));
  const cells=o.door?DOOR_TILES[o.door]:STAIR_TILES,isOn=q=>cells.some(([x,y])=>x===q.x&&y===q.y);
  const vot=grp.filter(q=>!q.mc),on=vot.filter(isOn).length,need=Math.ceil(vot.length/2);
  if(on<need&&!o.force){addLog(`PJ ${n} attend ${o.door?'dans la porte':'sur l’escalier'} (${on}/${vot.length} — il en faut ${need}).`);return}
  if(S.G.test){if(o.door)return addLog('Salle de test : seul l’escalier relie l’accueil et la salle de test.');
    const a=S.D.floors[0].start,b=S.D.floors[1].start,toT=f===0,nf=toT?1:0,nx=toT?b.x:a.x,ny=toT?b.y:a.y,spots=freeCells(nf,nx,ny,STAIR_TILES);
    for(const q of grp){delete PATH[q.n];const c=spots.shift()||[15,11];Object.assign(q,{f:nf,rx:nx,ry:ny,x:c[0],y:c[1]})}
    markVis(p);return addLog(toT?'Le groupe entre dans la salle de test.':'Le groupe revient à l’accueil.')}
  if(o.stair==='up'&&f===0){addLog('La lumière du jour filtre là-haut… Pas question de remonter maintenant.');return}
  if(!gate(n,linkAt(f,rx,ry,o.door||o.stair)))return;
  let nf=f,nrx=rx,nry=ry,from;
  if(o.door){nrx+=DIRS[o.door][0];nry+=DIRS[o.door][1];from=DOOR_TILES[OPP[o.door]].map(([x,y])=>[x===0?1:x===RW-1?RW-2:x,y===0?1:y===RH-1?RH-2:y])}
  else{nf+=o.stair==='up'?-1:1;from=STAIR_TILES}
  const spots=freeCells(nf,nrx,nry,from);
  grp.sort((a,b)=>isOn(b)-isOn(a));
  const first=!VIS[nf].has(nry*FW+nrx);
  for(const q of grp){delete PATH[q.n];delete q.out;const sq=sh(q.n);if(sq&&sq.ko){sq.ko=0;sq.pv=1;addLog(`${pname(q.n)} est relevé avec 1 PV et suit le groupe.`)}const c=spots.shift()||[15,11];Object.assign(q,{f:nf,rx:nrx,ry:nry,x:c[0],y:c[1]})}
  markVis(p);const nr=roomOf(nf,nrx,nry);roomTiles(S.D,nf,nr);
  const who=grp.length>1?`Le groupe (${grp.length} PJ)`:`PJ ${n}`;
  if(o.stair)S.G.back={f:nf,rx:nrx,ry:nry}; // escalier par lequel le groupe est arrivé en dernier : point de retour après une défaite
  if(o.stair)addLog(`${who} ${o.stair==='up'?'remonte':'descend'} à l’étage ${nf+1}.`+(o.stair==='down'?' L’air est plus froid.':''));
  else if(first)addLog(`${who} découvre : ${LAYOUTS[nr.layout][0]} (groupe ${gname(nr.g)}).`);
  if(o.stair==='down'&&nf>S.G.fl){S.G.fl=nf;const x=10*(nf+1);for(const q of S.G.pj)if(q.on)addXP(q.n,x);addLog(`Nouvel étage atteint : +${x} XP chacun.`)}
  // fuite : les PJ partis quittent le combat ; s'il ne reste aucun PJ debout dans la salle, le combat s'arrête (la salle reste irrésolue)
  const cb0=S.G.cb;if(cb0&&cb0.f===f&&cb0.rx===rx&&cb0.ry===ry){const cur=cb0.ord[cb0.i];for(const q of grp){dropFromOrder(['p',q.n]);delete q.prov}
    if(!pjsIn(f,rx,ry).some(q=>!sh(q.n).ko)){for(const e of entsIn(f,rx,ry)){const o=eObj(e);if(o){delete o.brn;delete o.prov;delete o.ben;delete o.bou;delete o.par}}
      for(const q of grp){const sq=sh(q.n);for(const k of ['par','parV','parR','bou','bouV','ben','benH','benD','aura','auraR'])delete sq.bf[k];delete sq.unl}
      S.G.cb=null;addLog(`${who} fuit le combat.`)}
    else{addLog(`${who} fuit le combat.`);if(cur&&cur[0]==='p'&&grp.some(q=>q.n===cur[1]))advance()}}
  leaveRoom(f,rx,ry);rollChests(nf,nrx,nry,from);rollCoffins(nf,nrx,nry,from);spawnRoom(nf,nrx,nry,from);if(S.G.solo){S.sel=S.follow=1}
  const c=S.G.cb;if(c&&c.f===nf&&c.rx===nrx&&c.ry===nry)for(const q of grp)if(!c.ord.some(e=>e[0]==='p'&&e[1]===q.n))c.ord.push(['p',q.n]);
  for(const q of grp)stealthCheck(q.n);
  if(isShopRoom(nf,nrx,nry)&&first)addLog(isShopRoom(nf,nrx,nry)==='wander'?'Un marchand ambulant a posé son sac ici.':'Un marchand a installé son étal ici.');
}
const normAns=s=>norm(String(s).trim().replace(/^(les\s+|le\s+|la\s+|une\s+|un\s+|des\s+|l['\u2019]\s*)/i,'')).replace(/[sx]$/,'');
function dlgAct(a,w){
  const d=S.G.dlg;if(!d)return;const L=S.D.links[d.link];
  if(a==='say'){const good=L.type==='riddle'?RIDDLES[L.riddle].a.some(x=>normAns(x)===normAns(w)):(norm(w)&&norm(w)===norm(L.pwd));
    if(good&&normAns(w)){S.G.dlg=null;onOpen(L);addLog(`« ${String(w).slice(0,40)} » \u2014 ${L.guard} s\u2019écarte lentement. Le passage vers ${gname(L.to)} est libre.`)}
    else addLog(`« ${String(w).slice(0,40)} » \u2014 ${L.guard} ne bouge pas.`)}
  else if(a==='fight')addLog(`PJ ${d.pj} attaque ${L.guard}\u2026 qui le repousse sans effort. (Combat à venir.)`);
  else if(a==='leave'){S.G.dlg=null;addLog(`PJ ${d.pj} s\u2019éloigne de ${L.guard}.`)}
  changed();
}
// ---- cibles ----
function targetPos(p,t){const room=roomOf(p.f,p.rx,p.ry);roomTiles(S.D,p.f,room);
  if(t.k==='pj'){const q=pjOf(t.n|0);return q&&ON(q,p.f,p.rx,p.ry)?[q.x,q.y]:null}
  if(t.k==='mon'){const m=monById(t.id|0);if(!(m&&m.pv>0&&m.f===p.f&&m.rx===p.rx&&m.ry===p.ry))return null;if(!m.sz||m.sz<2)return [m.x,m.y];
    // grande créature : la case la plus proche du PJ
    return cellsOf(m).sort((a,b)=>Math.max(Math.abs(a[0]-p.x),Math.abs(a[1]-p.y))-Math.max(Math.abs(b[0]-p.x),Math.abs(b[1]-p.y)))[0]}
  if(t.k==='npc'){const q=npcById(t.id|0);return q&&q.f===p.f&&q.rx===p.rx&&q.ry===p.ry?[q.x,q.y]:null}
  if(t.k==='stele')return room.items.includes(t.id)?room.itemPos[t.id]:null;
  if(t.k==='spe'){const q=(S.G.spe||[]).find(o=>o.st===t.st);return q&&q.f===p.f&&q.rx===p.rx&&q.ry===p.ry?[q.x,q.y]:null}
  if(t.k==='pillar')return t.x>=0&&t.y>=0&&t.x<RW&&t.y<RH&&tilesOf(p)[t.y*RW+t.x]===T.PILLAR?[t.x,t.y]:null;
  if(t.k==='guard'){const g=room.guards.find(g=>g.link===t.l&&!opened(S.D.links[g.link]));return g?[g.x,g.y]:null}
  if(t.k==='shop')return isShopRoom(p.f,p.rx,p.ry)?SHOP_POS:null;
  if(t.k==='tav')return isTavRoom(p.f,p.rx,p.ry)?TAV_POS:null;
  if(t.k==='cof'){const k=(S.G.cof||[]).find(q=>q.id===t.id);return k&&k.f===p.f&&k.rx===p.rx&&k.ry===p.ry?[k.x,k.y]:null}
  if(t.k==='cer'){const k=(S.G.cer||[]).find(q=>q.id===t.id);if(!k||k.f!==p.f||k.rx!==p.rx||k.ry!==p.ry)return null;return cerCells(k).sort((a,b)=>Math.max(Math.abs(a[0]-p.x),Math.abs(a[1]-p.y))-Math.max(Math.abs(b[0]-p.x),Math.abs(b[1]-p.y)))[0]}
  if(t.k==='cell'){const v=t.x>=0&&t.y>=0&&t.x<RW&&t.y<RH?tilesOf(p)[t.y*RW+t.x]:-1;return v===T.FLOOR||v===T.RUBBLE||v===T.WATER?[t.x,t.y]:null}
  if(t.k==='gd'){const g=S.G.gd.find(q=>q.id===t.id);return g&&g.f===p.f&&g.rx===p.rx&&g.ry===p.ry?[g.x,g.y]:null}
  return null}
function canStand(p,x,y,ex){if(x<1||y<1||x>=RW-1||y>=RH-1)return false;return tilesOf(p)[y*RW+x]===T.FLOOR&&!bodies(p.f,p.rx,p.ry,ex).has(y*RW+x)}
function readStele(who,id){const it=S.D.items[id],L=S.D.links[it.link],w=it.pwd||it.text;if(!S.G.sr.includes(id))S.G.sr.push(id);
  if(!S.G.inv.p.some(o=>o.w===w))S.G.inv.p.push({g:gname(L.to),w,t:it.pwd?'pwd':'hint'});
  addLog(who==='Le spectre paisible'?`Le spectre paisible murmure : « ${w} » — le mot de passe de ${L.guard}.`:`${who} déchiffre une stèle : « ${w} »`)}
function teleport(n,f,rx,ry,x,y){
  const p=pjOf(n);if(bodies(f,rx,ry,n).has(y*RW+x))return flash('Case occupée.');
  const o0=[p.f,p.rx,p.ry];delete PATH[n];Object.assign(p,{on:1,f,rx,ry,x,y});markVis(p);addLog(`Le MJ déplace ${pname(n)}.`);leaveRoom(...o0);stealthCheck(n);changed()}
function placeNear(n,lead){const c=freeCells(lead.f,lead.rx,lead.ry,[[lead.x,lead.y]],n)[0]||[15,11];Object.assign(pjOf(n),{on:1,f:lead.f,rx:lead.rx,ry:lead.ry,x:c[0],y:c[1]});markVis(pjOf(n))}
function stepPJ(n,dx,dy){
  const p=pjOf(n);if(!p.on||PATH[n])return;const x=p.x+dx,y=p.y+dy;
  const r=pathFor(n,x,y);if(!r||r.path.length!==1)return;
  if(sh(n).ko)return;
  if(inCbt(p)){const c=S.G.cb;if(!isCur(n)||r.cost>c.pm)return flash(isCur(n)?'Plus assez de PM.':'Ce n\u2019est pas le tour de ce personnage.');c.pm-=r.cost}
  if(!aooOnPJStep(n,x,y))return changed();
  PREV[n]=[p.x,p.y];p.x=x;p.y=y;pickup(n);
  const v=tilesOf(p)[y*RW+x];if(v!==T.FLOOR)arrive(n);else changed();
}
function handleReq(n,rq){
  const p=pjOf(n);
  if(rq.a==='move'){if(p.ctl)return;const x=rq.x|0,y=rq.y|0;if(x>=0&&y>=0&&x<RW&&y<RH)orderMove(n,x,y)}
  else if(rq.a==='moveact'){if(p.ctl)return;const x=rq.x|0,y=rq.y|0;if(x>=0&&y>=0&&x<RW&&y<RH)orderMove(n,x,y,{act:String(rq.v),t:rq.t})}
  else if(rq.a==='dashmove'){if(p.ctl)return;const x=rq.x|0,y=rq.y|0;if(x>=0&&y>=0&&x<RW&&y<RH){doAct(n,'dash',null);orderMove(n,x,y)}}
  else if(rq.a==='step'){if(p.ctl)return;const dx=Math.sign(rq.dx|0),dy=Math.sign(rq.dy|0);if(dx||dy)stepPJ(n,dx,dy)}
  else if(rq.a==='talk'){const L=S.D.links[rq.l|0];if(!L)return;const g=roomOf(p.f,p.rx,p.ry).guards.find(q=>q.link===L.id);if(g)approach(n,g.x,g.y,{guard:L.id})}
  else if(rq.a==='act'&&rq.t&&typeof rq.t==='object'){const t={k:String(rq.t.k),n:rq.t.n|0,id:rq.t.id|0,x:rq.t.x|0,y:rq.t.y|0,l:rq.t.l|0};
    if(rq.v==='go'){const pos=targetPos(p,t);if(pos&&!p.ctl)approach(n,pos[0],pos[1],null)}else doAct(n,String(rq.v),t)}
  else if(rq.a==='self')doAct(n,String(rq.v),null);
  else if(rq.a==='flee')fleeTo(n,String(rq.d));else if(rq.a==='back')exitBack(n);
  else if(rq.a==='sheet'){const w=rq.who|0,T=w&&w!==n&&pjOf(w)&&pjOf(w).mc===n?w:n;sheetDo(T,rq.o||{});changed()}
  else if(rq.a==='buy'){buy(n,String(rq.id));changed()}
  else if(rq.a==='sell'){sell(n,rq.from==='bag'?'bag':'eq',rq.from==='bag'?rq.key|0:String(rq.key));changed()}
  else if(rq.a==='consent'){if(S.G.ask&&S.G.ask.b===n)resolveAsk(!!rq.ok)}
  else if(rq.a==='rest'){rest(rq.k==='l'?'l':'s');changed()}
  else if(rq.a==='say')say(n,String(rq.t||''));
  else if(rq.a==='vote'){castVote(n,!!rq.ok);changed()}
  else if(rq.a==='propose'){proposeDelete(rq.n|0,n);changed()}
  else if(rq.a==='fire'){if(!isMerc(n))proposeFire(rq.n|0,n);changed()}
  else if(rq.a==='dif'){voteDif(n,rq.v|0);changed()}
  else if(rq.a==='newrun'&&S.G.over&&S.G.auto!==0){const sd=cleanSeed(String(rq.seed||''));if(SEED_RE.test(sd))newRun(sd)}
  else if(rq.a==='close'&&S.G.dlg&&S.G.dlg.pj===n&&S.G.dlg.shop){S.G.dlg=null;changed()}
  else if(['say','fight','leave'].includes(rq.a)&&S.G.dlg&&S.G.dlg.pj===n)dlgAct(rq.a,String(rq.w||'').slice(0,60));
}

// ================= personnages, PNJ, shop, combat (MJ, autorité) =================
const {LICH_TEAM,fpAbs,fpPJ,PRESETS,fpVs,refPJ,raceGain,raceTotal,RANK_LV,RANK_COST,skMax,skVal,skReq,skLv,rankProblem,OLD_ITEMS,NATURES,SPECS,autoCars,naturesAt,wanderStock,PORTRAITS,ATTITUDES,carCap,CARS,CAR_NAME,RACES,ITEMS,SHOP_BASE,BAG,SKILLS,ppCost,MONSTERS,monStats,defaultMonLevel,newSheet,car,meets,derive,xpNext,die,BASE_ITEMS,rollLoot,EQ_SLOTS,eqItems,eqFx,carBase,skAll,SPAWN_GROUPS,SPAWN_TABLE}=GR;
const SHOP_POS=[13,6],TAV_POS=[18,8];
// portraits de PJ pour les PNJ de service (marchands, tavernier), tirés de la graine
const npcImg=(f,rx,ry,k)=>PORTRAITS[(seedNum(S.D.seed+'/'+k+'/'+f+'/'+rx+'/'+ry))%PORTRAITS.length].id;
// salle du tavernier : salle d'arrivée de chaque étage
const isTavRoom=(f,rx,ry)=>{if(S.G&&S.G.test&&f>0)return false;const s=S.D.floors[f].start;return s.x===rx&&s.y===ry};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const sh=n=>{const a=S.G.ch;if(!a[n-1])a[n-1]=newSheet();return a[n-1]};
// marchand de la salle d'entrée (étage 1, stock de base sans limite) et marchand errant (un par étage, stock limité)
const WM={};
function wanderRoom(f){const k=S.D.seed+'/'+f;if(WM[k]!==undefined)return WM[k];const fl=S.D.floors[f],st=fl.start,r=mulberry32(seedNum(S.D.seed+'/marchand/'+f));
  const c=fl.rooms.filter(o=>!o.stair&&!o.items.length&&!o.guards.length&&!o.lever&&!(o.x===st.x&&o.y===st.y));
  const o=c.length?c[Math.floor(r()*c.length)]:null;return WM[k]=o?{rx:o.x,ry:o.y}:null}
const isShopRoom=(f,rx,ry)=>{const s=S.D.floors[f].start;if(f===0&&s.x===rx&&s.y===ry)return 'base';const w=wanderRoom(f);return w&&w.rx===rx&&w.ry===ry?'wander':null};
// salles sans combat : salle d'arrivée de chaque étage et salle du marchand errant
const isAuto=()=>!S.G||S.G.auto!==0;
// une clef est posée au sol sauf si le DJ automatique la confie à une créature
const keyOnFloor=(f,rx,ry)=>!isAuto()||safeRoom(f,rx,ry);
const safeRoom=(f,rx,ry)=>{const s=S.D.floors[f].start;return (s.x===rx&&s.y===ry)||isShopRoom(f,rx,ry)==='wander'};
// distance entre deux blocs (une créature de 2 × 2 cases a sz = 2, sa case de référence est en haut à gauche)
const bdx=(a,b)=>{const as=a.sz||1,bs=b.sz||1;return [Math.max(0,a.x-(b.x+bs-1),b.x-(a.x+as-1)),Math.max(0,a.y-(b.y+bs-1),b.y-(a.y+as-1))]};
const cheb=(a,b)=>{if(!a.sz&&!b.sz)return Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));const [dx,dy]=bdx(a,b);return Math.max(dx,dy)};
// portée : comptée comme un déplacement (1 par case, 1,5 en diagonale) ; les 8 cases voisines restent au contact
const rdist=(a,b)=>{const [dx,dy]=(a.sz||b.sz)?bdx(a,b):[Math.abs(a.x-b.x),Math.abs(a.y-b.y)];return Math.max(dx,dy)+Math.min(dx,dy)/2};
const cellsOf=o=>{const z=o.sz||1,out=[];for(let j=0;j<z;j++)for(let i=0;i<z;i++)out.push([o.x+i,o.y+j]);return out};
const inRg=(a,b,rg)=>cheb(a,b)<=1||rdist(a,b)<=rg;
const monById=id=>S.G.mo.find(m=>m.id===id);
const npcById=id=>S.G.np.find(q=>q.id===id);
const pname=n=>{const s=S.G.ch[n-1];return s&&s.ok?s.nm:`PJ ${n}`};
const mname=m=>MONSTERS[m.t].nom+(m.lv>MONSTERS[m.t].lv?' niv. '+m.lv:'');
const price=(n,id)=>{const p=ITEMS[id].prix,r=skR(sh(n),'negociation');return r?Math.ceil(p*(100-skVal('negociation','disc',r))/100):p};
const resale=(n,id)=>{const r=skR(sh(n),'negociation');return Math.floor(ITEMS[id].prix*(r?skVal('negociation','resale',r):50)/100)};
let RKO=null; // rang choisi au lancement (sk:id@r) : rang inférieur au rang appris
const skR=(s,id)=>{const r=skAll(s)[id]|0;return RKO&&RKO.id===id?Math.min(r,RKO.r):r};
// la compétence vient de l'objet quand son rang dépasse celui du personnage : gratuite, une fois par repos
const skObj=(s,id)=>{const o=s.eq?eqFx(s).skill[id]|0:0;return o>(s.sk[id]|0)};
const skPP=(s,id)=>skObj(s,id)?0:ppCost(id,skR(s,id));
const usesLeft=(s,id)=>{const K=SKILLS[id];if(!K)return 0;if(skObj(s,id))return 1-((s.use||{})['o:'+id]||0);if(!K.uses)return 99;return skVal(id,'uses',skR(s,id))-((s.use||{})[id]||0)};
let REQERR=null,INREQ=false;
function fail(msg){if(INREQ)REQERR=msg;flash(msg);return false}

// ---- entités : ['p',n] joueur, ['m',id] créature, ['n',id] PNJ ----
const eObj=e=>e[0]==='p'?pjOf(e[1]):e[0]==='m'?monById(e[1]):npcById(e[1]);
const eSheet=e=>e[0]==='p'?sh(e[1]):e[0]==='n'?(npcById(e[1])||{}).s:null;
const eName=e=>e[0]==='p'?pname(e[1]):e[0]==='m'?mname(monById(e[1])):(npcById(e[1])||{s:{nm:'PNJ'}}).s.nm;
const eSide=e=>e[0]==='p'?'pj':e[0]==='m'?'foe':({allie:'pj',ennemi:'foe'}[(npcById(e[1])||{}).att]||'neutre');
function eAlive(e){const o=eObj(e);if(!o)return false;if(e[0]==='m')return o.pv>0;if(e[0]==='p'&&!o.on)return false;return !eSheet(e).ko}
const eActive=e=>eAlive(e)&&!(eObj(e).calm>0);
const eHidden=e=>{const s=eSheet(e);return !!(s&&s.bf&&s.bf.hid)};
// discrétion : un observateur dont DEX + SAG est inférieur au score ne peut pas viser le personnage caché
const obsScore=e=>{const s=eSheet(e);if(s)return car(s,'dex')+car(s,'sag');const ms=monStats(eObj(e).t,eObj(e).lv);return ms.D+1};
const hiddenFrom=(x,obs)=>{const s=eSheet(x);return !!(s&&s.bf&&s.bf.hid&&obsScore(obs)<s.bf.hid)};
const eDef=e=>{const s=eSheet(e);if(!s){const o=eObj(e);return monStats(o.t,o.lv).def+(o.bou?o.bou.v:0)}let d=derive(s).def;
  // Maîtrise du bouclier R5 : +1 en Défense pour un allié au contact
  const o=eObj(e);if(o&&eSide(e)==='pj')for(const x of entsIn(o.f,o.rx,o.ry)){if(same(x,e)||eSide(x)!=='pj')continue;const q=eSheet(x);
    if(q&&skR(q,'maitrise_bouclier')>=5&&q.eq.m2&&ITEMS[q.eq.m2]&&ITEMS[q.eq.m2].cat==='bouclier'&&cheb(eObj(x),o)===1){d++;break}}return d};
const eRg=e=>{const s=eSheet(e);return s?derive(s).rg:(MONSTERS[eObj(e).t].rg||1)};
// tir au contact avec désavantage : arcs et arbalète (pas les armes de jet ni la lance)
const eShoots=e=>{const s=eSheet(e);if(!s)return (MONSTERS[eObj(e).t].rg||1)>1;const d=derive(s);return d.rg>1&&!d.jet&&!d.reach};
const eIn=(e,f,rx,ry)=>{const o=eObj(e);return !!o&&o.f===f&&o.rx===rx&&o.ry===ry};
function entsIn(f,rx,ry){const out=[];
  for(const p of S.G.pj)if(ON(p,f,rx,ry))out.push(['p',p.n]);
  for(const m of S.G.mo)if(m.pv>0&&m.f===f&&m.rx===rx&&m.ry===ry)out.push(['m',m.id]);
  for(const q of S.G.np)if(q.f===f&&q.rx===rx&&q.ry===ry)out.push(['n',q.id]);
  return out}
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
// adversaires : les ennemis visent les PJ et alliés (un neutre seulement s'il est désigné comme cible), les alliés visent les ennemis
function opponents(e,list){const sd=eSide(e);
  return list.filter(x=>{if(same(x,e)||!eAlive(x)||hiddenFrom(x,e))return false;const s2=eSide(x);
    if(sd==='foe')return s2==='pj'||(s2==='neutre'&&eObj(x).tg);if(sd==='pj')return s2==='foe';return false})}
const hostileHere=(f,rx,ry)=>entsIn(f,rx,ry).some(e=>eSide(e)==='foe'&&eActive(e));
const pjsIn=(f,rx,ry)=>S.G.pj.filter(p=>ON(p,f,rx,ry));
// XP d'un ennemi vaincu : chaque PJ présent dans la salle (debout ou à terre) en reçoit une part égale
function shareXP(f,rx,ry,xp,who){const ps=pjsIn(f,rx,ry).filter(p=>sh(p.n).ok);if(!ps.length)return;const part=Math.max(1,Math.round(xp/ps.length));
  for(const p of ps)pendXP(f,rx,ry,p.n,part);addLog(`${who} : ${xp} XP, soit +${part} XP pour chacun des ${ps.length} PJ.`)}
const monsIn=(f,rx,ry)=>S.G.mo.filter(m=>m.f===f&&m.rx===rx&&m.ry===ry&&m.pv>0);
const inCbt=o=>{const c=S.G.cb;return !!c&&!!o&&o.f===c.f&&o.rx===c.rx&&o.ry===c.ry};
const curEnt=()=>{const c=S.G.cb;return c?c.ord[c.i]:null};
const isCur=n=>{const e=curEnt();return !!e&&e[0]==='p'&&e[1]===n};

// ---- XP ----
function addXP(n,x){const s=sh(n);if(!s.ok)return;s.xp+=x;s.tx=(s.tx||0)+x;
  while(s.xp>=xpNext(s.lv)){s.xp-=xpNext(s.lv);s.lv++;{const g=raceGain(s.r,s.lv);s.pc+=g[0];s.pk+=g[1]}s.pv+=2;
    addLog(`${pname(n)} passe au niveau ${s.lv} ! Points à répartir hors combat.`)}}
function onOpen(L){if(S.G.op.includes(L.id))return;S.G.op.push(L.id);
  const x=5*(L.f+1);for(const p of S.G.pj)if(p.on)addXP(p.n,x);
  if(L.type!=='free')addLog(`Passage vers ${gname(L.to)} ouvert : +${x} XP pour chaque PJ.`)}

// ---- fiche : création en 2 étapes, points fixés pour de bon ----
function baseProblems(o){const m=[];if(!o||!RACES[o.r])m.push('choisis une race');if(!o||!['h','f'].includes(o.sx))m.push('choisis le sexe');
  if(!o||!String(o.nm||'').trim())m.push('donne un nom');if(!o||!PORTRAITS.some(p=>p.id===o.img&&p.r===o.r&&p.sx===o.sx))m.push('choisis un portrait');return m}
function setBase(s,o){const R=RACES[o.r];Object.assign(s,{nm:String(o.nm).replace(/[<>]/g,'').trim().slice(0,16),r:o.r,sx:o.sx,img:o.img,pc:R.pc,pk:R.pk,ok:1});
  const d=derive(s);s.pv=d.pvMax;s.pp=d.ppMax}
// personnage prêt : identité, caractéristiques, compétences et équipement d'un coup (le nom ne doit pas être déjà pris)
const presetFree=P=>!S.G.ch.some(q=>q&&q.ok&&q.nm===P.nm);
function autoPreset(){if(!S.G||S.essai)return;for(const p of S.G.pj){if(!p.on||p.mc||p.pre)continue;const s=S.G.ch[p.n-1];if(s&&s.ok){p.pre=1;continue}
  const P=PRESETS.find(presetFree);p.pre=1;if(!P)continue;S.G.ch[p.n-1]=S.G.ch[p.n-1]||newSheet();if(presetSheet(p.n,P.id))addLog(`${pname(p.n)} arrive avec la fiche prête « ${P.nm} » (réinitialisable pour créer son propre personnage).`)}}
function presetSheet(n,id){const P=PRESETS.find(q=>q.id===id),s=sh(n);if(!P)return fail('Personnage inconnu.');if(s.ok)return fail('Fiche déjà créée.');if(!presetFree(P))return fail('Ce nom est déjà pris.');
  const img=(PORTRAITS.find(q=>q.r===P.r&&q.sx===P.sx&&q.id.endsWith('_'+P.sp))||PORTRAITS.find(q=>q.r===P.r&&q.sx===P.sx)||{}).id||'';
  if(!baseSheet(n,{r:P.r,sx:P.sx,nm:P.nm,img}))return;
  const d=P.c.map((v,i)=>Math.max(0,v-s.c[i]));if(d.some(v=>v>0)&&!allocProblems(s,d))allocCar(s,d,pname(n));
  const ok=[];for(const [id,r] of Object.entries(P.sk))for(let k=0;k<r;k++){const t=[...ok,id];if(!skillProblems(s,t))ok.push(id);else{addLog(`${P.nm} : ${SKILLS[id]?SKILLS[id].nom:id} impossible (${skillProblems(s,t)}).`);break}}
  if(ok.length)learnSkills(s,ok,pname(n));
  s.eq=Object.assign({},P.eq);if(P.po!=null)s.po=P.po;const dv=derive(s);s.pv=dv.pvMax;s.pp=dv.ppMax;return true}
function baseSheet(n,o){const s=sh(n);if(s.ok)return fail('Race et nom déjà fixés.');const pb=baseProblems(o);if(pb.length)return fail('Fiche incomplète : '+pb.join(', ')+'.');
  setBase(s,o);addLog(`${s.nm}, ${RACES[s.r].nom.toLowerCase()}, rejoint l’aventure.`);return true}
function allocProblems(s,d){if(!Array.isArray(d)||d.length!==5||d.some(v=>!Number.isInteger(v)||v<0))return 'répartition invalide';
  const sum=d.reduce((a,b)=>a+b,0);if(!sum)return 'aucun point placé';if(sum>s.pc)return `seulement ${s.pc} point(s) disponible(s)`;
  const cap=carCap(s);for(let i=0;i<5;i++)if(s.c[i]+d[i]>cap)return `${CAR_NAME[CARS[i]]} dépasserait ${cap}`;return ''}
function allocCar(s,d,who){const pb=allocProblems(s,d);if(pb)return fail('Points refusés : '+pb+'.');
  const before=derive(s);for(let i=0;i<5;i++)s.c[i]+=d[i];s.pc-=d.reduce((a,b)=>a+b,0);const after=derive(s);
  s.pv+=after.pvMax-before.pvMax;s.pp+=after.ppMax-before.ppMax;if(who)addLog(`${who} fixe ses caractéristiques.`);return true}
// ids : une entrée par rang gagné (une compétence peut apparaître plusieurs fois). Coût d'un rang : 1, 2, 2, 3, 3 points.
function skillPlan(s,ids){const sk={...s.sk};let cost=0;
  for(const id of ids){const K=SKILLS[id];if(!K)return {err:'compétence inconnue'};const r=(sk[id]|0)+1,pb=rankProblem(s,id,r);if(pb)return {err:pb};cost+=RANK_COST[r-1];sk[id]=r}
  return {cost,sk}}
function skillProblems(s,ids){if(!Array.isArray(ids)||!ids.length)return 'aucune compétence choisie';const pl=skillPlan(s,ids);if(pl.err)return pl.err;
  if(pl.cost>s.pk)return `il faut ${pl.cost} point(s), tu en as ${s.pk}`;return ''}
function learnSkills(s,ids,who){const pb=skillProblems(s,ids);if(pb)return fail('Compétences refusées : '+pb+'.');
  const before=derive(s),pl=skillPlan(s,ids);s.sk=pl.sk;s.pk-=pl.cost;const after=derive(s);s.pv+=Math.max(0,after.pvMax-before.pvMax);
  if(who)addLog(`${who} progresse : ${[...new Set(ids)].map(i=>SKILLS[i].nom+' rang '+s.sk[i]).join(', ')}.`);return true}
const SLOT_OF={main:'m1',bouclier:'m2',armure:'ar',casque:'ca',bottes:'bo',amulette:'am',anneau:'a1'};
const slotOf=(id,s)=>{const it=ITEMS[id];const sl=it&&SLOT_OF[it.slot];if(sl==='a1'&&s&&s.eq.a1&&!s.eq.a2)return 'a2';return sl||null};
function equip(n,bi){const s=sh(n),id=s.bag[bi],it=ITEMS[id];if(!it)return;if(inCbt(pjOf(n)))return fail('Pas de changement d’équipement en combat.');
  const sl=slotOf(id,s);if(!sl)return;if(!meets(s,it.req))return fail(`${pname(n)} n’a pas les caractéristiques pour ${it.nom}.`);
  s.bag.splice(bi,1);const back=[];if(s.eq[sl])back.push(s.eq[sl]);
  if(it.h2&&s.eq.m2)back.push(s.eq.m2),delete s.eq.m2;
  if(sl==='m2'&&s.eq.m1&&ITEMS[s.eq.m1].h2)back.push(s.eq.m1),delete s.eq.m1;
  if(s.bag.length+back.length>bagCap()){s.bag.splice(bi,0,id);return fail('Sac plein.')}
  s.eq[sl]=id;s.bag.push(...back);clampRes(s);addLog(`${pname(n)} équipe : ${it.nom}.`)}
function unequip(n,sl){const s=sh(n);if(!s.eq[sl])return;if(inCbt(pjOf(n)))return fail('Pas de changement d’équipement en combat.');if(s.bag.length>=bagCap())return fail('Sac plein.');s.bag.push(s.eq[sl]);delete s.eq[sl];clampRes(s)}
function clampRes(s){const d=derive(s);s.pv=Math.min(s.pv,d.pvMax);s.pp=Math.min(s.pp,d.ppMax)}
function useItem(n,bi){const s=sh(n),id=s.bag[bi],it=ITEMS[id],p=pjOf(n);if(!it||it.slot!=='sac'||s.ko)return;
  if(inCbt(p)){if(!isCur(n))return fail('Ce n’est pas ton tour.');if(!S.G.cb.bon)return fail('Action bonus déjà utilisée.');S.G.cb.bon=0}
  const d=derive(s);s.bag.splice(bi,1);
  if(it.pv){s.pv=Math.min(d.pvMax,s.pv+it.pv);addLog(`${pname(n)} boit une potion de soin (+${it.pv} PV).`)}
  if(it.pp){s.pp=Math.min(d.ppMax,s.pp+it.pp);addLog(`${pname(n)} boit une potion d’énergie (+${it.pp} PP).`)}
}
// donner une potion à un personnage à terre (au contact ; action bonus en combat)
function giveItem(n,bi,E2){const s=sh(n),id=s.bag[bi],it=ITEMS[id],qs=eSheet(E2);if(!it||!qs||!qs.ko)return fail('Personne à relever.');
  if(inCbt(pjOf(n))){if(!isCur(n))return fail('Ce n’est pas ton tour.');if(!S.G.cb.bon)return fail('Action bonus déjà utilisée.');S.G.cb.bon=0}
  if(!it.pv)return fail('Seule une potion de soin relève un allié.');const d=derive(qs);s.bag.splice(bi,1);qs.ko=0;qs.pv=Math.min(d.pvMax,it.pv);
  addLog(`${pname(n)} fait boire ${it.nom.toLowerCase()} à ${eName(E2)}, qui se relève (PV ${qs.pv}/${d.pvMax}).`)}

// ---- repos ----
function restBlock(){if(S.G.cb)return 'impossible en combat';for(const p of S.G.pj)if(p.on&&hostileHere(p.f,p.rx,p.ry))return 'impossible : une créature hostile est dans une salle du groupe';return ''}
function rest(kind){const why=restBlock();if(why)return fail('Repos '+why+'.');const R=S.G.rest;
  if(kind==='s'&&R.s<1)return fail('Plus de repos courts : il faut un repos long.');
  const all=[...S.G.pj.filter(p=>p.on).map(p=>sh(p.n)),...S.G.np.filter(q=>q.att==='allie').map(q=>q.s)];
  for(const s of all){if(!s.ok)continue;s.use={};const d=derive(s);
    if(kind==='s'){s.pv=Math.min(d.pvMax,s.pv+Math.ceil(d.pvMax/2));s.pp=Math.min(d.ppMax,s.pp+Math.ceil(d.ppMax/2))}else{s.pv=d.pvMax;s.pp=d.ppMax}
    if(s.pv>0)s.ko=0}
  if(kind==='s'){R.s--;addLog(`Repos court : +50 % PV et PP. Repos courts restants : ${R.s}.`)}
  else{R.l++;R.s=2;R.d=0;addLog(`Repos long n°${R.l} : PV et PP au maximum. Le fond du Gouffre s’en souviendra…`)}}

// ---- shop ----
function stockOf(d){if(d.shop!=='wander')return null;const p=pjOf(d.pj);if(!S.G.ws[p.f])S.G.ws[p.f]=wanderStock(p.f+1,Math.random);return S.G.ws[p.f]}
function openShop(n){if(S.G.dlg)return fail('Une interaction est déjà en cours.');const p=pjOf(n),k=isShopRoom(p.f,p.rx,p.ry);S.G.dlg={pj:n,shop:k||'base'};stockOf(S.G.dlg);addLog(`${pname(n)} salue le marchand${k==='wander'?' ambulant':''}.`)}
function buy(n,id){const d=S.G.dlg,s=sh(n);if(!d||!d.shop||d.pj!==n||!ITEMS[id])return;const st=stockOf(d);
  if(st?!(st[id]>0):!SHOP_BASE.includes(id))return fail('Plus en stock.');const pr=price(n,id);
  if(s.po<pr)return fail('Pas assez d’or.');if(s.bag.length>=bagCap())return fail('Sac plein.');
  s.po-=pr;s.bag.push(id);if(st){st[id]--;if(!st[id])delete st[id]}addLog(`${pname(n)} achète ${ITEMS[id].nom} (${pr} po).`);
  const sl=slotOf(id,s);if(sl&&!s.eq[sl]&&meets(s,ITEMS[id].req)&&!(sl==='m2'&&s.eq.m1&&ITEMS[s.eq.m1].h2)&&!(ITEMS[id].h2&&s.eq.m2))equip(n,s.bag.length-1)}
function sell(n,from,key){const d=S.G.dlg,s=sh(n);if(!d||!d.shop||d.pj!==n)return;let id;
  if(from==='bag'){id=s.bag[key|0];if(!id)return;s.bag.splice(key|0,1)}else{id=s.eq[key];if(!id)return;delete s.eq[key];clampRes(s)}
  const g=resale(n,id);s.po+=g;addLog(`${pname(n)} vend ${ITEMS[id].nom} (${g} po).`)}

// ---- portée et ligne de vue ----
function los(t,x0,y0,x1,y1){let dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1,e=dx+dy,x=x0,y=y0;
  while(!(x===x1&&y===y1)){const e2=2*e;if(e2>=dy){e+=dy;x+=sx}if(e2<=dx){e+=dx;y+=sy}if(x===x1&&y===y1)break;const v=t[y*RW+x];if(v===T.WALL||v===T.PILLAR)return false}return true}
const inRange=(p,pos,rg)=>{const q={x:pos[0],y:pos[1]},d=cheb(p,q);return inRg(p,q,rg)&&(d<=1||los(tilesOf(p),p.x,p.y,pos[0],pos[1]))};

// ---- attaque générique ----
function attack(A,B,o={}){if(A[0]==='m'&&eObj(A)&&monStats(eObj(A).t,eObj(A).lv).autoHit)o.auto=1;
  const sA=eSheet(A),sB=eSheet(B),oB=eObj(B),c=S.G.cb;let hit,nd,dB;const hidA=sA&&sA.bf.hid?(sA.bf.hidR||1):0,dA=sA?derive(sA):null;
  if(dA&&dA.reload&&!o.spell&&o.flat==null)sA.unl=1;
  if(sA){const d=derive(sA);hit=d.hit+(o.hit||0)+(o.useInt?d.I-d.D:0);nd=o.dice||d.d;dB=o.useInt?Math.floor(d.I/2)+d.intB:d.dmgB;
}
  else{const ms=monStats(eObj(A).t,eObj(A).lv),oA=eObj(A);hit=ms.hit+(o.hit||0)+(oA.ben?oA.ben.h:0);nd=ms.d;dB=(o.dbx!=null?o.dbx:ms.db)+(oA.ben?oA.ben.d:0)+(ms.rage&&oA.pv<oA.mx/2&&!o.spell?2:0)}
  if(c&&c.chgD&&same(curEnt()||[],A)&&!o.aoo&&!o.spell){o.extra=(o.extra||0)+c.chgD;c.chgD=0}
  // Esquive R5 : la 10e attaque à l'arme reçue est esquivée
  const hB=sB||oB;if(!o.spell&&eSk(B,'esquive')>=5){hB.esq=(hB.esq||0)+1;if(hB.esq>=10){hB.esq=0;addLog(`${eName(B)} esquive l’attaque de ${eName(A)} !`);if(hidA&&sA)delete sA.bf.hid;return}}
  if(o.spell&&sB){const k=derive(sB).defl;for(let i=0;i<k;i++)if(die(10)>=10){addLog(`La déflexion magique de ${eName(B)} détourne le sort de ${eName(A)} !`);return}}
  if(o.auto&&oB&&oB.calm>0){oB.calm=0;addLog(`${eName(B)} se réveille.`)}
  const calmed=oB&&oB.calm>0,shotInMelee=!o.spell&&!o.aoo&&eShoots(A)&&meleeFoes(A).length>0;
  let adv=(calmed?1:0)+(hidA>=3&&!o.spell?1:0),dis=(shotInMelee?1:0)+(o.aoo&&eSk(B,'esquive')>=3?1:0);let r=die(20);
  if(adv>dis){const r2=die(20);r=Math.max(r,r2);addLog(calmed?`${eName(B)}, surpris dans sa torpeur, se réveille (avantage : ${r}).`:`${eName(A)} frappe depuis l’ombre (avantage : ${r}).`)}
  else if(dis>adv){const r2=die(20);r=Math.min(r,r2);addLog(shotInMelee?`${eName(A)} tire au contact d’un ennemi (désavantage : ${r}).`:`${eName(B)} esquive à demi (désavantage : ${r}).`)}
  if(calmed)oB.calm=0;
  const crit=!o.spell&&(r===20||(o.crit19&&r>=19)),pen=sB&&sB.bf.par?(sB.bf.parV||3):(!sB&&oB&&oB.par?oB.par.v:0),def=eDef(B),tag=o.aoo?' (opportunité)':'';
  if(!o.auto&&!o.spell&&!crit&&r+hit-pen<def){addLog(`${eName(A)}${tag} rate ${eName(B)} (${r}+${hit-pen} contre ${def}).`);
    if(hidA&&sA)delete sA.bf.hid;
    // arme « implacable » : dégâts assurés même quand l'attaque rate
    if(dA&&dA.sure&&!o.spell&&o.flat==null){const sd=dA.sure===1?1:Math.max(1,Math.floor((die(nd)+dB+(o.extra||0))/2));addLog(`L’arme de ${eName(A)} inflige quand même ${sd} dégât(s) magique(s).`);hurt(B,sd,A)}
    // Parade R5 : riposte gratuite (une par tour) contre un ennemi au contact qui rate
    if(sB&&sB.bf.par&&(sB.bf.parR|0)>=5&&!o.rip&&!o.aoo&&c&&sB.bf.ripRd!==c.rd&&!sB.ko&&cheb(eObj(A),oB)===1){sB.bf.ripRd=c.rd;attack(B,A,{rip:1,verb:'riposte contre'})}
    return}
  let dmg=o.flat!=null?o.flat:(o.roll?o.roll()+(crit?o.roll():0):die(nd)+(crit?die(nd):0))+dB;if(dA&&dA.reach&&o.flat==null&&!o.spell&&cheb(eObj(A),oB)>1)dmg-=2;dmg=Math.max(1,dmg+(o.extra||0));
  addLog(`${eName(A)}${tag} ${o.verb||'frappe'} ${eName(B)}${crit?' — CRITIQUE':''}${o.auto||o.spell?'':` (${r}+${hit-pen} contre ${def})`} : ${dmg} dégâts.`);if((o.fire||o.acid)&&oB)oB.burnt=1;
  hurt(B,dmg,A);
  // discrétion : l'attaque fait sortir de la cachette, sauf au rang 5 si la cible est tuée
  if(hidA&&sA&&!(hidA>=5&&!eAlive(B)))delete sA.bf.hid;
}
function hurt(B,dmg,A){const oB=eObj(B),cb=S.G.cb;
  if(cb&&A&&eSide(A)==='pj'){cb.dt=cb.dt||{};const kb=B.join(''),ka=A.join('');cb.dt[kb]=cb.dt[kb]||{};cb.dt[kb][ka]=(cb.dt[kb][ka]||0)+dmg;cb.dm=cb.dm||{};cb.dm[A.join('')]=(cb.dm[A.join('')]||0)+dmg;if(B[0]==='m'){cb.hb=cb.hb||{};const k=B.join('');cb.hb[k]=cb.hb[k]||[];if(!cb.hb[k].includes(A.join('')))cb.hb[k].push(A.join(''))}}
  if(B[0]==='m'){oB.pv-=dmg;if(oB.pv<=0&&monStats(oB.t,oB.lv).und&&cb&&cb.f===oB.f&&cb.rx===oB.rx&&cb.ry===oB.ry){oB.pv=0;oB.ko=1;addLog(`${mname(oB)} s’effondre.`);return}
    if(oB.pv<=0){addLog(`${mname(oB)} est vaincu !`);const ms=monStats(oB.t,oB.lv);
      shareXP(oB.f,oB.rx,oB.ry,ms.xp,mname(oB));lootOf(oB,oB.lv);if(isMimic(B)){const it=rollLoot(oB.f+1,null,2,1);dropAt(oB.f,oB.rx,oB.ry,oB.x,oB.y,'it',it);addLog(`La mimique recrache ${ITEMS[it].nom} !`)}}return}
  const s=eSheet(B);const red=derive(s).red;if(red&&A){dmg=Math.max(0,dmg-red);if(!dmg){addLog(`${eName(B)} encaisse sans broncher.`);return}}
  s.pv=Math.max(0,s.pv-dmg);if(s.bf.hid)delete s.bf.hid;
  if(B[0]==='n'&&oB.att==='neutre'&&A&&eSide(A)==='pj'){oB.att='ennemi';addLog(`${s.nm} devient hostile !`)}
  if(s.pv<=0&&!s.ko){s.ko=1;addLog(`${eName(B)} est à terre !`);if(B[0]==='p'){S.G.rest.d++;delete PATH[B[1]]}
    if(B[0]==='n'&&oB.att==='ennemi'){shareXP(oB.f,oB.rx,oB.ry,10*s.lv,s.nm);lootOf(oB,s.lv)}}}
// attaque d'opportunité : quand X quitte le contact d'un adversaire (sauf désengagement)
// ennemis au contact d'une entité (pour la règle du tir au contact)
// un tireur qui commence son tour au contact d'un ennemi garde le désavantage tout le tour, même s'il s'éloigne
const startedInMelee=X=>{const c=S.G.cb,e=c&&c.ord[c.i];return !!(c&&c.mel&&e&&same(e,X))};
const meleeFoes=X=>{const o=eObj(X);if(!o)return [];return opponents(X,entsIn(o.f,o.rx,o.ry)).filter(Y=>eActive(Y)&&cheb(eObj(Y),o)===1)};
function aooFor(X,nx,ny,dis){const c=S.G.cb,o=eObj(X);if(!c||!inCbt(o)||dis)return true;if(c.chgSafe&&same(curEnt()||[],X))return true;
  for(const Y of entsIn(c.f,c.rx,c.ry).filter(Y=>!same(Y,X)&&opponents(Y,[X]).length)){
    if(!eActive(Y)||c.aoo.includes(Y.join(''))||eRg(Y)>1)continue;const oy=eObj(Y);
    if(cheb(oy,o)===1&&cheb(oy,{x:nx,y:ny})>1){c.aoo.push(Y.join(''));attack(Y,X,{aoo:1});if(!eAlive(X))return false}}
  return true}
const aooOnPJStep=(n,nx,ny)=>aooFor(['p',n],nx,ny,S.G.cb&&S.G.cb.dis);

// ---- combat ----
function checkCombat(){if(S.G.cb)return;
  for(const p of S.G.pj){if(!p.on)continue;const e=['p',p.n];if(!eAlive(e)||eHidden(e))continue;
    if(hostileHere(p.f,p.rx,p.ry)){startCombat(p.f,p.rx,p.ry);return}}}
function initOf(e){const s=eSheet(e);return die(10)+(s?car(s,'dex')+derive(s).ini:monStats(eObj(e).t,eObj(e).lv).dex)}
function startCombat(f,rx,ry){if(S.G.solo)soloRegroup(f,rx,ry);
  const ord=entsIn(f,rx,ry).filter(e=>eSide(e)!=='neutre').map(e=>[e[0],e[1],initOf(e)+(e[0]==='m'&&(S.G.surp||[]).includes(e[1])?100:0)]);S.G.surp=[];
  for(const p of pjsIn(f,rx,ry)){delete PATH[p.n];if(S.G.dlg&&S.G.dlg.pj===p.n)S.G.dlg=null}
  ord.sort((a,b)=>b[2]-a[2]);
  S.G.cbid=(S.G.cbid|0)+1;S.G.cb={id:S.G.cbid,f,rx,ry,ord:ord.map(e=>[e[0],e[1]]),i:-1,rd:1,pm:0,act:0,bon:0,dis:0,chg:0,aoo:[],xp:0};
  addLog('Combat ! Ordre : '+ord.map(e=>eName(e)).join(', ')+'.');advance();
}
function endCombat(win){const c=S.G.cb;if(!c)return;if(HOOK)setTimeout(()=>HOOK('end',win),0);const here=pjsIn(c.f,c.rx,c.ry);
  for(const e of entsIn(c.f,c.rx,c.ry)){const s=eSheet(e),o=eObj(e);if(o){delete o.brn;delete o.prov;delete o.ben;delete o.bou;delete o.par;delete o.bfU;delete o.rock;delete o.down;delete o.burnt;delete o.endU;delete o.fbU;delete o.fbT}if(s){for(const k of ['par','parV','parR','bou','bouV','ben','benH','benD','pierre','pierreV','aura','auraR','ripRd'])delete s.bf[k];delete s.unl}}
  for(const m of S.G.mo){if(!m.ko||m.pv>0||m.f!==c.f||m.rx!==c.rx||m.ry!==c.ry)continue;m.ko=0;m.pv=-1;if(win){const ms=monStats(m.t,m.lv);addLog(`${mname(m)} tombe en poussière.`);shareXP(m.f,m.rx,m.ry,ms.xp,mname(m));lootOf(m,m.lv)}}
  if(win){addLog(`Victoire !${objDone(c.f,c.rx,c.ry)?'':' L’XP reste en attente : terminez les objectifs de la salle.'}`);
    // fin du combat : les PJ, mercenaires et PNJ alliés à terre se relèvent avec 1 PV
    const up=[];for(const e of entsIn(c.f,c.rx,c.ry)){if(e[0]==='m'||eSide(e)!=='pj')continue;const q=eSheet(e);if(q&&q.ok!==0&&q.ko){q.ko=0;q.pv=1;up.push(eName(e))}}
    if(up.length)addLog(`${up.join(', ')} se relève${up.length>1?'nt':''} avec 1 PV.`)}
  else if(!S.essai&&!S.G.test){defeatBack(c);return}
  else{addLog('Tout le groupe est à terre… Fin de partie.');S.G.over={fl:S.G.fl+1,at:Date.now()}}
  S.G.cb=null}
// défaite dans le donjon : le groupe se réveille à 1 PV dans la salle de l'escalier par lequel il est arrivé en dernier (sans créature) ; la salle perdue reste irrésolue
function defeatBack(c){const {f,rx,ry}=c;S.G.cb=null;const st=S.D.floors[0].start,B=S.G.back||{f:0,rx:st.x,ry:st.y};
  const grp=S.G.pj.filter(q=>INR(q,f,rx,ry)),spots=freeCells(B.f,B.rx,B.ry,STAIR_TILES);
  for(const q of grp){delete PATH[q.n];delete q.out;const s=sh(q.n);s.ko=0;s.pv=Math.max(1,Math.min(s.pv,1));const c2=spots.shift()||[15,11];Object.assign(q,{f:B.f,rx:B.rx,ry:B.ry,x:c2[0],y:c2[1]})}
  leaveRoom(f,rx,ry);if(grp[0])markVis(grp[0]);
  addLog(`Tout le groupe est à terre… Il se réveille avec 1 PV à l’escalier d’arrivée de l’étage ${B.f+1}.`)}
function tickBuffs(s){for(const k of ['par','bou','ben','pierre','hidT'])if(s.bf[k]>0){s.bf[k]--;if(!s.bf[k]){delete s.bf[k];if(k==='hidT')delete s.bf.hid}}}
// effets au début du tour d'une entité ; renvoie false si elle meurt
function turnStart(e){if(HOOK)HOOK('turn',e);const o=eObj(e),s=eSheet(e);if(o&&o.fear&&e[0]!=='m'){fearTurn(e);return false}
  if(!s&&o)for(const k of ['ben','bou','par'])if(o[k]){o[k].t--;if(o[k].t<=0)delete o[k]}
  if(acidHit(e,o.x,o.y,'reste dans'),!eAlive(e))return false;
  if(o.brn>0){o.brn--;o.burnt=1;addLog(`${eName(e)} brûle (2 dégâts).`);hurt(e,2,null);if(!eAlive(e))return false}
  // régénération (troll) : sauf s'il a subi du feu ou de l'acide depuis son dernier tour
  if(!s&&o&&e[0]==='m'){const ms=monStats(o.t,o.lv);if(ms.regen){if(o.burnt)addLog(`${eName(e)} ne se régénère pas : le feu ou l’acide l’en empêche.`);else if(o.pv<o.mx){const h=Math.min(o.mx-o.pv,1+Math.floor(o.lv/2));o.pv+=h;addLog(`${eName(e)} se régénère (+${h} PV).`)}}delete o.burnt}
  if(o.prov){o.prov.t--;if(o.prov.t<=0)delete o.prov}
  if(s&&s.bf.aura>0){const r=s.bf.auraR||1,W=car(s,'sag'),rad=r>=5?4:3;
    for(const x of entsIn(o.f,o.rx,o.ry)){if(eSide(x)!=='pj')continue;const q=eSheet(x);if(!q||cheb(eObj(x),o)>rad)continue;
      const h=[die(4)+Math.floor(W/4),die(6)+Math.floor(W/4),die(8)+Math.floor(W/4),die(8)+Math.floor(W/3),die(8)+Math.floor(W/2)][r-1]+derive(s).intB;healEnt(x,h,null,true)}
    addLog(`L’aura de vie de ${eName(e)} soigne les alliés proches.`);s.bf.aura--;if(!s.bf.aura)delete s.bf.aura}
  return true}
function advance(){const c=S.G.cb;if(!c)return;
  if(!hostileHere(c.f,c.rx,c.ry))return endCombat(true);
  if(!pjsIn(c.f,c.rx,c.ry).some(p=>!sh(p.n).ko)){if(exitCheck(c.f,c.rx,c.ry))return;return endCombat(false)}
  for(let k=0;k<c.ord.length*2+2;k++){
    c.i++;if(c.i>=c.ord.length){c.i=0;c.rd++;c.aoo=[]}
    const e=c.ord[c.i];if(e&&e[0]==='m')lichRise(e,c);if(!eIn(e,c.f,c.rx,c.ry)||!eAlive(e)||(e[0]==='p'&&!pjOf(e[1]).on))continue;const o=eObj(e),s=eSheet(e);c.mel=meleeFoes(e).length>0;
    if(o.calm>0){o.calm--;if(!o.calm)addLog(`${eName(e)} sort de sa torpeur.`);continue}
    if(e[0]==='n'&&eSide(e)==='neutre')continue;
    if(e[0]==='p'&&!sh(e[1]).ok)continue;
    if(s)tickBuffs(s);if(!turnStart(e))continue;const down=o.down;delete o.down;
    if(e[0]==='p'&&isMerc(e[1])){Object.assign(c,{pm:derive(s).pm,act:1,bon:1,dis:0,chg:0,chgD:0,chgSafe:0,fb:0,rel:null});if(down)c.pm=0;if(grabOf(e))c.pm=0;const tok=c.rd+':'+c.i;c.tok=tok;setTimeout(()=>{if(S.G.cb===c&&c.tok===tok)aiMerc(e)},550);return}
    if(e[0]==='m')for(const x of entsIn(c.f,c.rx,c.ry)){const g=eObj(x).grab;if(g&&g.m===e[1]){g.t--;if(g.t<=0){delete eObj(x).grab;addLog(`${eName(x)} n’est plus agrippé.`)}}}
    if(e[0]==='p'){Object.assign(c,{pm:derive(s).pm,act:1,bon:1,dis:0,chg:0,chgD:0,chgSafe:0,fb:0,rel:null});if(down){c.pm=0;addLog(`${pname(e[1])} est à terre : pas de déplacement ce tour.`)}if(grabOf(e)){c.pm=0;addLog(`${pname(e[1])} est agrippé : il doit se dégager pour bouger.`)}addLog(`Tour ${c.rd} : à ${pname(e[1])} de jouer.`);return}
    Object.assign(c,{pm:s?derive(s).pm:monStats(o.t,o.lv).pm,act:1,bon:0,dis:0,chgD:0,chgSafe:0,fb:0,rel:null});if(down)c.pm=0;const tok=c.rd+':'+c.i;c.tok=tok;
    setTimeout(()=>{if(S.G.cb===c&&c.tok===tok)aiTurn(e)},550);return}
  endCombat(true);
}
function stepCost(path,from){let c=0,x=from.x,y=from.y;return path.map(([a,b])=>{c+=(a!==x&&b!==y)?1.5:1;x=a;y=b;return c})}
function bodiesFor(e){const o=eObj(e),B=bodies(o.f,o.rx,o.ry,e[0]==='p'?[e[1]]:[],e[0]==='m'?e[1]:null,e[0]==='n'?e[1]:null);if(!o.sz||o.sz<2)return B;
  // grande créature : une case de référence est bloquée si l'une de ses 4 cases est occupée
  const A=new Set();for(const i of B){const x=i%RW,y=(i/RW)|0;for(const [dx,dy] of [[0,0],[-1,0],[0,-1],[-1,-1]])A.add((y+dy)*RW+x+dx)}return A}
const BIGT={};
function mvTiles(e){const o=eObj(e),t=tilesOf(o);if(!o.sz||o.sz<2)return t;const k=roomKey(o);if(BIGT[k]&&BIGT[k].t===t)return BIGT[k].g;
  const g=new Uint8Array(t.length).fill(T.WALL);for(let y=0;y<RH-1;y++)for(let x=0;x<RW-1;x++){const i=y*RW+x;if(t[i]===T.FLOOR&&t[i+1]===T.FLOOR&&t[i+RW]===T.FLOOR&&t[i+RW+1]===T.FLOOR)g[i]=T.FLOOR}
  BIGT[k]={t,g};return g}
function planTo(e,target,pm,rg,noAvoid){
  if(!noAvoid&&!isMimic(e)&&acidCells(eObj(e)).size){const r=planTo(e,target,pm,rg,'x');if(!r.steps.some(([x,y])=>acidAt(eObj(e),x,y)))return r;const r2=planToB(e,target,pm,rg,new Set([...bodiesFor(e),...acidCells(eObj(e))]));if(r2.reach||!r.reach)return r2.steps.length||r2.reach?r2:r;return r}
  return planToB(e,target,pm,rg,bodiesFor(e))}
function planToB(e,target,pm,rg,B){
  const o=eObj(e),t=mvTiles(e),tl=tilesOf(o),z=o.sz||1;let best=null;rg=rg||1;
  const ok=(x,y)=>inRg({x,y,sz:o.sz},target,rg)&&(rg<=1||cheb({x,y,sz:o.sz},target)<=1||los(tl,x,y,target.x,target.y));
  if(ok(o.x,o.y))return {steps:[],reach:true,cost:0};
  const cand=[];for(let y=Math.max(1,target.y-rg-z+1);y<=Math.min(RH-2,target.y+rg+1);y++)for(let x=Math.max(1,target.x-rg-z+1);x<=Math.min(RW-2,target.x+rg+1);x++)if(t[y*RW+x]===T.FLOOR&&ok(x,y)&&cheb({x,y,sz:o.sz},target)>0)cand.push([x,y]);
  for(const [x,y] of cand){const r=findPath(t,o.x,o.y,x,y,B);if(r&&(!best||r.cost<best.cost))best=r}
  if(!best)return {steps:[],reach:false,cost:99};
  const cs=stepCost(best.path,o);let k=0;while(k<cs.length&&cs[k]<=pm)k++;
  return {steps:best.path.slice(0,k),reach:k===best.path.length,cost:best.cost}}
async function entMove(e,steps,aoo){const c=S.G.cb,o=eObj(e);
  for(const [x,y] of steps){if(S.G.cb!==c)return false;if(!aooFor(e,x,y,!aoo)){changed();return false}o.x=x;o.y=y;acidHit(e,x,y,'traverse');if(!eAlive(e)){changed();return false}changed();await sleep(150)}
  return true}
// tireurs (arme ou attaque à distance) : se placer à la portée maximale de la cible ;
// au contact d'un ennemi, 1d6 : 1-2 attaque au contact (désavantage), 3-4 désengagement et éloignement maximal,
// 5-6 recule jusqu'à sa portée en subissant les attaques d'opportunité, puis tire
function reachCells(e,pm){const o=eObj(e),t=mvTiles(e),cm=GB.costMap(t,o.x,o.y,bodiesFor(e),pm),out=[{x:o.x,y:o.y,c:0}];
  for(let i=0;i<cm.length;i++)if(cm[i]>0&&cm[i]<=pm&&t[i]===T.FLOOR)out.push({x:i%RW,y:(i/RW)|0,c:cm[i]});return out}
function pathTo(e,x,y){const o=eObj(e);if(o.x===x&&o.y===y)return [];const r=findPath(mvTiles(e),o.x,o.y,x,y,bodiesFor(e));return r?r.path:[]}
const provTarget=(e,tg)=>{const o=eObj(e);if(!o||!o.prov)return null;return tg.find(x=>o.prov.m?(x[0]==='m'&&x[1]===o.prov.m):(x[0]==='p'&&x[1]===o.prov.n))||null};
// PJ provoqué par une créature : il ne peut viser qu'elle tant qu'elle est debout dans la salle
const provEnt=p=>{if(!p||!p.prov||!p.prov.m)return null;const m=monById(p.prov.m);return m&&m.pv>0&&m.f===p.f&&m.rx===p.rx&&m.ry===p.ry?['m',m.id]:null};
async function aiRanged(e,c,o,pm,rg,tg){
  const P=x=>eObj(x),tl=tilesOf(o),low=a=>a.slice().sort((a,b)=>eDef(a)-eDef(b))[0];
  const sight=(x,y,tp)=>inRg({x,y},tp,rg)&&los(tl,x,y,tp.x,tp.y),safe=q=>tg.every(x=>cheb(P(x),q)>=2);
  const kite=tp=>{let best=null;for(const q of reachCells(e,pm)){if(!sight(q.x,q.y,tp)||!safe(q))continue;const sc=cheb(q,tp)*10-q.c;if(!best||sc>best.sc)best={...q,sc}}return best};
  const contact=tg.filter(x=>cheb(P(x),o)===1);let target=null,mode='tir',aoo=true,ok=true;
  if(contact.length){const r=die(6);
    if(r<=2){mode='contact';target=low(contact)}
    else if(r<=4){mode='fuite';aoo=false;addLog(`${eName(e)} se désengage et prend ses distances.`)}
    else{mode='recul';addLog(`${eName(e)} recule pour tirer, quitte à encaisser des coups.`)}}
  if(mode==='fuite'){let best=null;for(const q of reachCells(e,pm)){const m=Math.min(...tg.map(x=>cheb(P(x),q))),sc=m*10-q.c;if(!best||sc>best.sc)best={...q,sc}}
    if(best)ok=await entMove(e,pathTo(e,best.x,best.y),false)}
  else{
    if(!target){const marked=provTarget(e,tg)||(eSide(e)==='foe'?tg.find(x=>P(x).tg):null);
      const cand=tg.map(x=>({x,k:kite(P(x))})).filter(z=>z.k);
      target=marked&&cand.some(z=>same(z.x,marked))?marked:cand.length?low(cand.map(z=>z.x)):(marked||tg.slice().sort((a,b)=>cheb(P(a),o)-cheb(P(b),o))[0])}
    const tp=P(target);
    if(mode!=='contact'){const k=kite(tp);
      if(k){if(k.x!==o.x||k.y!==o.y)ok=await entMove(e,pathTo(e,k.x,k.y),aoo)}
      else if(!sight(o.x,o.y,tp)){const pl=planTo(e,tp,pm,rg);ok=await entMove(e,pl.steps,aoo)}}
    if(ok&&S.G.cb===c&&eAlive(e)&&eAlive(target)&&inRg(tp,o,rg)&&los(tilesOf(o),o.x,o.y,tp.x,tp.y))attack(e,target,{verb:'touche à distance'})}
  if(S.G.cb!==c)return;
  changed();await sleep(350);const ce=curEnt();if(S.G.cb===c&&ce&&same(ce,e)){advance();changed()}}
// ==== groupe 1 : coffres, mimique, acide, IA des gobelins ====
let HEALER=null; // PJ qui lance un soin (suivi des soins pour l'IA de la mimique)
const D8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
const isMimic=e=>!!e&&e[0]==='m'&&((MONSTERS[(eObj(e)||{}).t]||{}).nat==='mimique');
const monAi=x=>x&&x[0]==='m'?monStats(eObj(x).t,eObj(x).lv).ai:null;
const roomKey=o=>`${o.f},${o.rx},${o.ry}`;
// acide : cases contaminées d'une salle {index de case: dégâts}, jusqu'au départ du groupe
const acidMap=o=>(S.G.acid||{})[roomKey(o)]||null;
const acidAt=(o,x,y)=>{const m=acidMap(o);return m?(m[y*RW+x]|0):0};
const acidCells=o=>{const m=acidMap(o);return new Set(m?Object.keys(m).map(Number):[])};
function acidHit(e,x,y,how){if(!e||isMimic(e)||!eAlive(e))return;const o=eObj(e);if(!o)return;const v=cellsOf({x,y,sz:o.sz}).reduce((m,[a,b])=>Math.max(m,acidAt(o,a,b)),0);if(!v)return;o.burnt=1;
  addLog(`${eName(e)} ${how} l’acide : ${v} dégâts.`);hurt(e,v,null)}
// groupe d'apparition d'une zone : tiré une fois pour toutes à partir de la graine et du numéro de zone
function spawnGroupOf(f,rx,ry){const room=roomOf(f,rx,ry),g=room&&room.g!=null?room.g:0,row=SPAWN_TABLE[Math.max(0,Math.min(19,f))],r=GB.mulberry32(GB.seedNum(String(S.G.seed)+'|groupe|'+g));
  let x=r()*100;for(let i=0;i<row.length;i++){x-=row[i];if(x<0)return i}return 0}
// coffres : 30 % des salles des groupes à coffre en ont un ; 30 % des coffres sont des mimiques (provisoire)
function rollChests(f,rx,ry,from){if(!isAuto()||!S.G.cofR)return;const key=`${f},${rx},${ry}`;if(S.G.cofR.includes(key))return;S.G.cofR.push(key);
  if(safeRoom(f,rx,ry)||!SPAWN_GROUPS[spawnGroupOf(f,rx,ry)].coffre||Math.random()>=0.3)return;
  const t=roomTiles(S.D,f,roomOf(f,rx,ry)),B=bodies(f,rx,ry,[]),seen=reach8(t,from,new Set()),cells=[];
  for(let y=2;y<RH-2;y++)for(let x=2;x<RW-2;x++){const i=y*RW+x;if(t[i]!==T.FLOOR||B.has(i)||!seen[i])continue;
    if(Math.min(...from.map(([a,b])=>Math.max(Math.abs(a-x),Math.abs(b-y))))<4)continue;
    let wall=0;for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(t[(y+dy)*RW+x+dx]===T.WALL)wall++;cells.push([x,y,wall])}
  if(!cells.length)return;const wl=cells.filter(c=>c[2]>0),pk=pickR(wl.length?wl:cells);
  S.G.cof.push({id:++S.G.cofid,f,rx,ry,x:pk[0],y:pk[1],mim:Math.random()<0.3?1:0,lv:Math.max(1,f+1+difOf().lv),open:0,det:[]})}
function placeChest(f,rx,ry,x,y,mim){S.G.cof.push({id:++S.G.cofid,f,rx,ry,x,y,mim:mim?1:0,lv:Math.max(1,f+1),open:0,det:[]});addLog(`Le MJ pose un coffre${mim?' (mimique)':''}.`);changed()}
// ==== spectre paisible : dans la salle d'une stèle à mot de passe (en jeu automatique), 10 cercueils ; il sort du premier cercueil ouvert et donne le mot de passe ====
const isSpeRoom=(f,rx,ry)=>{if(!isAuto()||safeRoom(f,rx,ry))return null;const room=roomOf(f,rx,ry);const id=room.items.find(i=>S.D.items[i].type==='stele'&&S.D.items[i].pwd);return id!=null?id:null};
const speOf=(f,rx,ry)=>(S.G.spe||[]).find(q=>q.f===f&&q.rx===rx&&q.ry===ry);
function spectreRise(n,k){const {f,rx,ry}=k,st=isSpeRoom(f,rx,ry);if(st==null||speOf(f,rx,ry))return false;const kk=f+1,p=pjOf(n);
  // cercueil piégé : un Nuage de mort du niveau de l'étage, centré sur le cercueil (pas avant l'étage 7, où le sort n'existe pas encore)
  const r=kk>=15?5:kk>=10?4:kk>=7?3:0;
  if(k.trap&&!k.seal&&r){const [dn,dd]=skVal('boule_feu','dice',r),h=(skVal('boule_feu','zone',r)-1)/2,cs=cerCells(k);addLog('Le cercueil exhale un nuage de mort !');
    for(const x of entsIn(f,rx,ry).filter(q=>eAlive(q)&&!(q[0]==='m'&&isUnd(eObj(q)))&&cs.some(([a,b])=>Math.max(Math.abs(eObj(q).x-a),Math.abs(eObj(q).y-b))<=h))){let dm=Math.floor(kk/2);for(let i=0;i<dn;i++)dm+=die(dd);addLog(`${eName(x)} suffoque : ${dm} dégâts.`);hurt(x,dm,null)}}
  k.trap=0;k.open=1;const tl=roomTiles(S.D,f,roomOf(f,rx,ry)),B=bodies(f,rx,ry,[]),spot=[];for(const [a,b] of cerCells(k))for(const [dx,dy] of M8){const x=a+dx,y=b+dy;if(x>0&&y>0&&x<RW-1&&y<RH-1&&tl[y*RW+x]===T.FLOOR&&!B.has(y*RW+x))spot.push([x,y])}
  const [x,y]=spot.length?pickR(spot):[k.x,k.y];S.G.spe.push({f,rx,ry,x,y,st});
  addLog('Une silhouette pâle s’élève du cercueil : un spectre paisible. « Écoute, vivant… »');readStele('Le spectre paisible',st);
  if(Math.random()<0.3&&p){const it=rollLoot(kk);dropAt(f,rx,ry,p.x,p.y,'it',it);pendOf(f,rx,ry).c=1;addLog(`Le cercueil contenait aussi ${ITEMS[it].nom}.`)}return true}
// ==== cercueils (groupes 3 à 7) : 40 % des salles, 1 × 2 cases, vides / butin / pièces, ou piégés (morts-vivants) ====
const cerCells=k=>k.o==='h'?[[k.x,k.y],[k.x+1,k.y]]:[[k.x,k.y],[k.x,k.y+1]];
const cerIn=(f,rx,ry)=>(S.G.cer||[]).filter(k=>k.f===f&&k.rx===rx&&k.ry===ry);
function rollCoffins(f,rx,ry,from){if(!isAuto()||!S.G.cerR)return;const key=`${f},${rx},${ry}`;if(S.G.cerR.includes(key))return;S.G.cerR.push(key);
  const spe=isSpeRoom(f,rx,ry)!=null&&!speOf(f,rx,ry);if(!spe&&(safeRoom(f,rx,ry)||!SPAWN_GROUPS[spawnGroupOf(f,rx,ry)].cercueil||Math.random()>=0.4))return;
  let r=Math.random()*100,n=1;for(const w of [10,25,25,20,8,5,3,2,1,1]){if((r-=w)<0)break;n++}n=spe?10:Math.min(10,n);
  const trap=Math.floor(Math.random()*(Math.min(5,Math.floor(n/2))+1));
  const t=roomTiles(S.D,f,roomOf(f,rx,ry)),seen=reach8(t,from,new Set()),cand=[];
  for(let y=2;y<RH-2;y++)for(let x=2;x<RW-2;x++)for(const o of ['h','v']){const cs=o==='h'?[[x,y],[x+1,y]]:[[x,y],[x,y+1]];
    if(cs.some(([a,b])=>a>RW-3||b>RH-3||t[b*RW+a]!==T.FLOOR||!seen[b*RW+a]||Math.min(...from.map(([u,v])=>Math.max(Math.abs(u-a),Math.abs(v-b))))<4))continue;
    let wall=0;for(const [a,b] of cs)for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(t[(b+dy)*RW+a+dx]===T.WALL)wall++;cand.push({x,y,o,wall})}
  const placed=[];for(let i=0;i<n&&cand.length;i++){const B=bodies(f,rx,ry,[]),free=cand.filter(c=>{const cs=c.o==='h'?[[c.x,c.y],[c.x+1,c.y]]:[[c.x,c.y],[c.x,c.y+1]];
      return cs.every(([a,b])=>!B.has(b*RW+a)&&!placed.some(k=>cerCells(k).some(([u,v])=>Math.max(Math.abs(u-a),Math.abs(v-b))<=1)))});if(!free.length)break;
    const wl=free.filter(c=>c.wall>0),c=pickR(wl.length&&Math.random()<0.8?wl:free),q=Math.random()*100;
    const k={id:++S.G.cerid,f,rx,ry,x:c.x,y:c.y,o:c.o,trap:i<trap?1:0,seal:0,open:0,c:q<60?'vide':q<90?'butin':'po',det:[]};S.G.cer.push(k);placed.push(k)}}
function placeCoffin(f,rx,ry,x,y,trap){S.G.cer.push({id:++S.G.cerid,f,rx,ry,x,y,o:'h',trap:trap?1:0,seal:0,open:0,c:'vide',det:[]});addLog(`Le MJ pose un cercueil${trap?' piégé':''}.`);changed()}
const cerDD=k=>10+Math.floor((k.f+1)/2);
function openCoffin(n,k){if(S.G.cb||k.open)return;const p=pjOf(n);
  if(spectreRise(n,k)){changed();return}
  if(k.trap&&!k.seal)return coffinTrap(n,k);
  if(k.c!=='vide')pendOf(k.f,k.rx,k.ry).c=1;
  k.open=1;if(k.c==='butin'){const it=rollLoot(k.f+1);dropAt(p.f,p.rx,p.ry,p.x,p.y,'it',it);addLog(`${pname(n)} ouvre le cercueil : ${ITEMS[it].nom} repose parmi les ossements.`)}
  else if(k.c==='po'){const po=die(6)*(k.f+1)+die(6);dropAt(p.f,p.rx,p.ry,p.x,p.y,'po',po);addLog(`${pname(n)} ouvre le cercueil : ${po} po.`)}
  else addLog(`${pname(n)} ouvre le cercueil : des ossements, rien d’autre.`)}
function identCoffin(n,k){const s=sh(n),r=skR(s,'ident_pieges'),c=ppCost('ident_pieges',r);if(s.pp<c)return fail('Pas assez de PP.');s.pp-=c;const d=die(10),v=d+Math.floor(car(s,'sag')/2),dd=cerDD(k);
  if(v>=dd){k.det=k.det||[];if(!k.det.includes(n))k.det.push(n);addLog(`${pname(n)} examine le cercueil (${d}+${v-d} contre ${dd}) : ${k.trap&&!k.seal?'il est piégé !':'aucun piège.'}`)}
  else addLog(`${pname(n)} examine le cercueil (${d}+${v-d} contre ${dd}) : impossible de savoir.`)}
function disarmCoffin(n,k){const s=sh(n),r=skR(s,'desarmer_pieges'),c=ppCost('desarmer_pieges',r);if(s.pp<c)return fail('Pas assez de PP.');s.pp-=c;const d=die(10),v=d+Math.floor(car(s,'dex')/2),dd=cerDD(k);
  if(!k.trap||k.seal){addLog(`${pname(n)} inspecte le cercueil : aucun piège à désarmer.`);return}
  if(v>=dd){k.seal=1;addLog(`${pname(n)} scelle le cercueil (${d}+${v-d} contre ${dd}) : ce qui dort dedans n’en sortira pas.`)}
  else if(dd-v>=5){addLog(`${pname(n)} rate le désarmement (${d}+${v-d} contre ${dd}) : le cercueil s’ouvre !`);coffinTrap(n,k)}
  else addLog(`${pname(n)} n’arrive pas à désarmer le cercueil (${d}+${v-d} contre ${dd}), sans le déclencher.`)}
// cercueil piégé : tous les cercueils piégés non scellés de la salle s'ouvrent ; 20 % du budget d'une salle par cercueil ; morts-vivants du groupe (pas de liche) ; ils jouent en premier
function coffinTrap(n,k0){const {f,rx,ry}=k0,ks=cerIn(f,rx,ry).filter(k=>k.trap&&!k.seal&&!k.open);for(const k of ks)k.open=1;
  const D=difOf(),kk=f+1,nP=Math.max(1,pjsIn(f,rx,ry).filter(p=>sh(p.n).ok).length);let left=0.7*nP*D.k*0.2*ks.length;
  const und=g=>Object.keys(MONSTERS).filter(t=>MONSTERS[t].complete&&SPAWN_GROUPS[g].fam.includes(MONSTERS[t].nat)&&monStats(t,1).und&&!LICH_TEAM[t]&&MONSTERS[t].nat!=='cercueil');
  let gi=spawnGroupOf(f,rx,ry),types=und(gi);if(!types.length)types=Object.keys(MONSTERS).filter(t=>MONSTERS[t].complete&&monStats(t,1).und&&!LICH_TEAM[t]&&MONSTERS[t].nat!=='cercueil');
  const lvOf=()=>{let r=Math.random()*100,o=-3;for(const w of [5,10,20,30,20,10,5]){if((r-=w)<0)break;o++}return Math.max(1,Math.min(20,kk+D.lv+Math.min(3,o)))};
  const CUR=[];
  // cercueils maudits : le cercueil prend vie (il compte dans le budget)
  let cursed=0;for(const k of ks.slice()){if(Math.random()>=CER_CURSE)continue;const t=Math.random()<0.5?'cercueil_int':'cercueil_for';let lv=lvOf();while(lv>1&&fpVs(t,lv,kk)>left+0.02)lv--;const fp=fpVs(t,lv,kk);if(fp>left+0.02)continue;
    left-=fp;const ms=monStats(t,lv);S.G.cer=S.G.cer.filter(q=>q!==k);ks.splice(ks.indexOf(k),1);CUR.push({t,lv,x:k.x,y:k.y});cursed++;addLog(`Un cercueil prend vie : ${MONSTERS[t].nom} !`)}
  const picks=[];if(ks.length)for(let i=0;i<40&&picks.length<12;i++){const t=pickR(types),lv=lvOf(),fp=fpVs(t,lv,kk);if(fp<=left+0.02){picks.push({t,lv});left-=fp}else if(left<0.2)break}
  if(!picks.length&&!cursed&&ks.length)picks.push({t:pickR(types),lv:Math.max(1,kk-3)});
  setRes(f,rx,ry,false);pendOf(f,rx,ry).c=1;S.G.surp=[];
  for(const q of CUR){const ms=monStats(q.t,q.lv);S.G.mo.push({id:++S.G.mid,t:q.t,lv:q.lv,f,rx,ry,x:q.x,y:q.y,pv:ms.pv,mx:ms.pv,pp:ms.pp||0,calm:0,ks:[]});S.G.surp.push(S.G.mid)}
  const tl=roomTiles(S.D,f,roomOf(f,rx,ry));let j=0;
  for(const q of picks){const k=ks[j++%ks.length],B=bodies(f,rx,ry,[]),spot=[];for(const [a,b] of cerCells(k))for(const [dx,dy] of M8){const x=a+dx,y=b+dy;if(x>0&&y>0&&x<RW-1&&y<RH-1&&tl[y*RW+x]===T.FLOOR&&!B.has(y*RW+x))spot.push([x,y])}
    if(!spot.length)continue;const [x,y]=pickR(spot),ms=monStats(q.t,q.lv);S.G.mo.push({id:++S.G.mid,t:q.t,lv:q.lv,f,rx,ry,x,y,pv:ms.pv,mx:ms.pv,pp:ms.pp||0,calm:0,ks:[]});S.G.surp.push(S.G.mid)}
  if(ks.length)addLog(`${ks.length>1?ks.length+' cercueils s’ouvrent':'Le cercueil s’ouvre'} : ${S.G.surp.length-cursed} mort${S.G.surp.length-cursed>1?'s-vivants surgissent':'-vivant surgit'} !`);checkCombat();changed()}
// ouvrir (ou frapper) un coffre, hors combat seulement
function openChest(n,k,open){if(S.G.cb)return;const p=pjOf(n);
  if(k.mim)return revealMimic(k,open?n:0);
  if(!open){addLog(`${pname(n)} frappe le coffre : il est solide, rien ne se passe.`);return}
  k.open=1;const po=die(6)*(k.f+1)+die(6),it=rollLoot(k.f+1);dropAt(p.f,p.rx,p.ry,p.x,p.y,'po',po);dropAt(p.f,p.rx,p.ry,p.x,p.y,'it',it);
  addLog(`${pname(n)} ouvre le coffre : ${po} po et ${ITEMS[it].nom} !`)}
function revealMimic(k,n){S.G.cof=S.G.cof.filter(q=>q!==k);const t='mimique_con',ms=monStats(t,k.lv);setRes(k.f,k.rx,k.ry,false);pendOf(k.f,k.rx,k.ry).c=1;
  S.G.mo.push({id:++S.G.mid,t,lv:k.lv,f:k.f,rx:k.rx,ry:k.ry,x:k.x,y:k.y,pv:ms.pv,mx:ms.pv,pp:0,calm:0,ks:[]});const e=['m',S.G.mid];
  addLog(`Le coffre s’ouvre sur une gueule pleine de dents : c’est une mimique !`);
  if(n&&eAlive(['p',n]))mimicBite(e,['p',n],'surprend et mord');
  checkCombat();changed()}
const healAny=(x,h,by)=>{if(eSheet(x))return healEnt(x,h,by);const q=eObj(x);const g=Math.min(q.mx,q.pv+h)-q.pv;q.pv+=g;addLog(`${by} soigne ${eName(x)} (+${g} PV).`)};
const isShooter=x=>{const s=eSheet(x);if(!s)return eRg(x)>1;const d=derive(s);return (d.rg>1&&!d.reach)||Object.keys(skAll(s)).some(id=>SKILLS[id]&&SKILLS[id].spell)};
async function aiEnd(e,c){if(S.G.cb!==c)return;try{morbidStrike(e,c)}catch(err){oops(err)}changed();await sleep(350);const ce=curEnt();if(S.G.cb===c&&ce&&same(ce,e)){advance();changed()}}
// score de cible commun : 20 − Défense, +4 sous la moitié de ses PV, +2 le plus proche, −3 s'il faut subir une attaque d'opportunité, bonus, + 1d6
function aiScore(e,o,list,bonus){const P=x=>eObj(x),all=opponents(e,entsIn(o.f,o.rx,o.ry)),dmin=Math.min(...list.map(x=>cheb(P(x),o))),contact=all.filter(x=>cheb(P(x),o)===1);
  return list.map(x=>{let v=20-eDef(x);if(eHalf(x))v+=4;if(cheb(P(x),o)===dmin)v+=2;if(contact.length&&!contact.some(y=>same(x,y)))v-=3;v+=bonus?bonus(x):0;const r=die(6);return {x,b:v,r,v:v+r}}).sort((a,b)=>b.v-a.v)}
function pickScore(e,o,list,bonus,lab){const sc=aiScore(e,o,list,bonus);aiLog(`${eName(e)} — ${lab||'cible'} : ${sc.slice(0,3).map(z=>`${eName(z.x)} ${z.b}+${z.r}=${z.v}`).join(' · ')}`);return sc[0].x}
// se replacer : à 3 cases d'un allié, le plus loin possible des PJ et des mercenaires (désengagement : sans attaque d'opportunité)
async function retreat(e,c,o,tg,allies,dis){const P=x=>eObj(x);let best=null;
  for(const q of reachCells(e,c.pm)){if(acidAt(o,q.x,q.y)&&!(q.x===o.x&&q.y===o.y))continue;const dmin=tg.length?Math.min(...tg.map(x=>cheb(P(x),q))):9,da=allies.length?Math.min(...allies.map(a=>cheb(P(a),q))):3;
    const sc=Math.min(dmin,6)*10-Math.abs(da-3)*4-Math.max(0,da-3)*20-q.c*0.2;if(!best||sc>best.sc)best={...q,sc}}
  if(best&&(best.x!==o.x||best.y!==o.y))await entMove(e,pathTo(e,best.x,best.y),!dis)}
// ---- gobelin archer : garde ses distances, tire ----
async function gobArcher(e,c,o,tg){const ms=monStats(o.t,o.lv),sk=ms.sk||{},me=eName(e),P=x=>eObj(x),rg=ms.rg,t=tilesOf(o),end=()=>aiEnd(e,c);
  const sup=entsIn(c.f,c.rx,c.ry).filter(a=>!same(a,e)&&eAlive(a)&&eSide(a)===eSide(e)&&['gob_sag','gob_int'].includes(monAi(a)));
  const bonus=x=>sup.some(a=>((c.hb||{})[a.join('')]||[]).includes(x.join('')))?3:0;
  const forced=provTarget(e,tg)||(tg.find(x=>P(x).tg)),contact=tg.filter(x=>cheb(P(x),o)===1);
  const safe=q=>tg.every(x=>cheb(P(x),q)>=2),sightFrom=(q,tp)=>inRg(q,tp,rg)&&los(t,q.x,q.y,tp.x,tp.y);
  const spot=tp=>{let best=null;for(const q of reachCells(e,c.pm)){if(acidAt(o,q.x,q.y)&&!(q.x===o.x&&q.y===o.y))continue;if(!sightFrom(q,tp)||!safe(q))continue;const d=cheb(q,tp),sc=(d>=3?20:d===2?15:0)-q.c;if(!best||sc>best.sc)best={...q,sc}}return best};
  let target=forced||pickScore(e,o,tg,bonus),shoot=true;
  if(contact.length&&!forced){const r=die(6);
    if(r<=2){target=pickScore(e,o,contact,bonus,'tir au contact');aiLog(`${me} — 1d6 = ${r} : tire au contact`)}
    else{const dis=r<=4;if(dis){shoot=false;c.act=0;addLog(`${me} se désengage.`)}aiLog(`${me} — 1d6 = ${r} : ${dis?'désengagement':'recule sous les coups'}`);
      const sp=spot(P(target));if(sp){if(!await entMove(e,pathTo(e,sp.x,sp.y),!dis))return end()}else await retreat(e,c,o,tg,[],dis)}}
  else if(!contact.length){const tp=P(target);if(!(sightFrom(o,tp)&&safe(o))){const sp=spot(tp);if(sp){if(!await entMove(e,pathTo(e,sp.x,sp.y),true))return end()}else{const pl=planTo(e,tp,c.pm,rg);if(!await entMove(e,pl.steps,true))return end()}}}
  if(!shoot||!c.act||S.G.cb!==c||!eAlive(e)||!eAlive(target))return end();
  const adj=tg.filter(x=>eAlive(x)&&cheb(P(x),o)===1);if(adj.length&&!adj.some(x=>same(x,target)))target=adj[0];
  if(!inRange(o,[P(target).x,P(target).y],rg))return end();
  c.act=0;
  if(sk.attaque_sournoise&&o.pp>=ppCost('attaque_sournoise',sk.attaque_sournoise)&&entsIn(c.f,c.rx,c.ry).some(x=>!same(x,e)&&eAlive(x)&&eSide(x)===eSide(e)&&cheb(P(x),P(target))===1)){const r=sk.attaque_sournoise,cost=ppCost('attaque_sournoise',r);
    if(aiRoll(me,'Attaque sournoise',(ePv(target)<=12?3:0)-(o.pp<=cost?3:0),8)){o.pp-=cost;attack(e,target,{extra:sumD([2,2,3,3,4][r-1],6)+[0,2,0,2,0][r-1],verb:'tire en traître sur'});return end()}}
  if(sk.frappe_precise&&o.pp>=ppCost('frappe_precise',sk.frappe_precise)){const r=sk.frappe_precise,cost=ppCost('frappe_precise',r),avg=(ms.d+1)/2+ms.db+skVal('frappe_precise','dmg',r);
    if(aiRoll(me,'Frappe précise',(eDef(target)>=14?4:0)+(avg>=ePv(target)?5:0)-(o.pp<=cost?4:0),12)){o.pp-=cost;attack(e,target,{hit:skVal('frappe_precise','hit',r),extra:skVal('frappe_precise','dmg',r),crit19:r>=5,verb:'décoche une flèche précise sur'});return end()}}
  attack(e,target,{verb:'tire sur'});return end()}
// ---- gobelin chaman : soigne, protège, bénit ; au contact sans sort lancé, il se désengage ----
async function gobChaman(e,c,o,tg){const ms=monStats(o.t,o.lv),sk=ms.sk||{},me=eName(e),P=x=>eObj(x),W=ms.W,end=()=>aiEnd(e,c);
  const allies=entsIn(c.f,c.rx,c.ry).filter(x=>!same(x,e)&&eAlive(x)&&eSide(x)===eSide(e)),friends=[e,...allies];
  const fr=x=>{const s=eSheet(x),q=P(x);return s?s.pv/derive(s).pvMax:q.pv/q.mx},atPJ=x=>tg.some(y=>cheb(P(y),P(x))===1),cost=id=>ppCost(id,sk[id]),W2=Math.max(1,Math.floor(W/2));
  const contact=()=>tg.filter(x=>cheb(P(x),o)===1),strong=x=>['gob_for','rat_for'].includes(monAi(x));
  const tryCast=async canMove=>{
    if(sk.soin&&o.pp>=cost('soin')){const r=sk.soin,rg=skVal('soin','rg',r),w=friends.filter(x=>fr(x)<0.5).sort((a,b)=>fr(a)-fr(b))[0];
      if(w){const wo=P(w);let ok=same(w,e)||inRg(o,wo,rg);
        if(!ok&&canMove){const pl=planTo(e,wo,c.pm,rg);if(pl.reach){if(!await entMove(e,pl.steps,true))return true;ok=true}}
        if(ok&&aiRoll(me,'Soin',(fr(w)<0.25?6:0)-(o.pp<=cost('soin')?4:0),6)){o.pp-=cost('soin');c.act=0;
          const h=[2+Math.floor(W/2),4+Math.floor(W/2),4+die(4)+Math.floor(W/2),4+die(8)+Math.floor(W/2),4+die(8)+W][r-1];
          for(const x of (r>=5?friends.filter(x=>cheb(P(x),wo)<=1):[w]))healAny(x,h,me);return true}}}
    const reachTo=async(list,rg)=>{for(const w of list){if(inRg(o,P(w),rg))return w}if(!canMove)return null;for(const w of list){const pl=planTo(e,P(w),c.pm,rg);if(pl.reach){if(!await entMove(e,pl.steps,true))return null;return w}}return null};
    if(sk.bouclier_arcanique&&o.pp>=cost('bouclier_arcanique')){const r=sk.bouclier_arcanique,rg=skVal('bouclier_arcanique','rg',r);
      const w=await reachTo(friends.filter(x=>x[0]==='m'&&atPJ(x)&&!P(x).bou).sort((a,b)=>(monAi(b)==='gob_for')-(monAi(a)==='gob_for')),rg);
      if(S.G.cb!==c||!eAlive(e))return true;
      if(w&&aiRoll(me,'Bouclier arcanique',monAi(w)==='gob_for'?3:0,12)){o.pp-=cost('bouclier_arcanique');c.act=0;P(w).bou={v:skVal('bouclier_arcanique','def',r),t:W2};addLog(`${me} protège ${eName(w)} d’un bouclier arcanique (+${P(w).bou.v} en Défense).`);return true}}
    if(sk.benediction&&o.pp>=cost('benediction')){const r=sk.benediction,rg=skVal('benediction','rg',r);
      const w=await reachTo(friends.filter(x=>x[0]==='m'&&atPJ(x)&&!P(x).ben).sort((a,b)=>strong(b)-strong(a)),rg);if(S.G.cb!==c||!eAlive(e))return true;
      if(w&&aiRoll(me,'Bénédiction',strong(w)?3:0,12)){o.pp-=cost('benediction');c.act=0;P(w).ben={h:skVal('benediction','hit',r),d:skVal('benediction','dmg',r),t:W2};addLog(`${me} bénit ${eName(w)} (+${P(w).ben.h} au toucher).`);return true}}
    return false};
  const cast=await tryCast(!contact().length);
  if(S.G.cb!==c||!eAlive(e))return end();
  // se replacer à 3 cases d'un allié engagé au contact des PJ (pour pouvoir le soutenir), sinon de n'importe quel allié
  if(!cast){const dis=contact().length>0,eng=allies.filter(atPJ);if(dis){c.act=0;addLog(`${me} se désengage.`)}await retreat(e,c,o,tg,eng.length?eng:allies,dis)}
  return end()}
// ---- gobelin sorcier : Boule de feu, Trait de feu, Trait magique gratuit ; jamais à la baguette ----
async function gobSorcier(e,c,o,tg){const ms=monStats(o.t,o.lv),sk=ms.sk||{},me=eName(e),P=x=>eObj(x),I=ms.I,t=tilesOf(o),end=()=>aiEnd(e,c);
  const allies=entsIn(c.f,c.rx,c.ry).filter(x=>!same(x,e)&&eAlive(x)&&eSide(x)===eSide(e)),forced=provTarget(e,tg)||(tg.find(x=>P(x).tg));
  const contact=tg.filter(x=>cheb(P(x),o)===1);
  if(contact.length&&!provTarget(e,tg)){const r=die(6);if(r>=5){aiLog(`${me} — 1d6 = ${r} : se désengage`);c.act=0;addLog(`${me} se désengage.`);await retreat(e,c,o,tg,allies,true);return end()}aiLog(`${me} — 1d6 = ${r} : reste et lance un sort`)}
  if(sk.boule_feu&&!o.bfU&&c.act&&o.pp>=ppCost('boule_feu',sk.boule_feu)){const r=sk.boule_feu,rg=skVal('boule_feu','rg',r),h=(skVal('boule_feu','zone',r)-1)/2;let best=null;
    for(let y=1;y<RH-1;y++)for(let x=1;x<RW-1;x++){if(!inRg(o,{x,y},rg)||!los(t,o.x,o.y,x,y))continue;const inZ=q=>Math.max(Math.abs(q.x-x),Math.abs(q.y-y))<=h;
      if(inZ(o)||allies.some(a=>inZ(P(a))))continue;const n=tg.filter(q=>inZ(P(q))).length;if(n>=2&&(!best||n>best.n))best={x,y,n}}
    if(best&&aiRoll(me,'Boule de feu',4*best.n,18)){o.pp-=ppCost('boule_feu',r);o.bfU=1;c.act=0;const [k,dd]=skVal('boule_feu','dice',r);addLog(`${me} lance une boule de feu !`);
      for(const x of entsIn(c.f,c.rx,c.ry).filter(q=>eAlive(q)&&Math.max(Math.abs(P(q).x-best.x),Math.abs(P(q).y-best.y))<=h)){let dm=Math.floor(I/2);for(let i=0;i<k;i++)dm+=die(dd);attack(e,x,{spell:1,flat:dm,fire:1,verb:'brûle'})}
      return end()}}
  let target=forced||pickScore(e,o,tg);
  const rgTM=sk.trait_magique?skVal('trait_magique','rg',sk.trait_magique):5,rgTF=sk.trait_feu?skVal('trait_feu','rg',sk.trait_feu):0,sightFrom=(q,tp,rg)=>inRg(q,tp,rg)&&los(t,q.x,q.y,tp.x,tp.y);
  const rgPos=sk.trait_feu&&o.pp>=ppCost('trait_feu',sk.trait_feu)?rgTF:rgTM;
  if(!contact.length){const tp=P(target);let best=null;
    for(const q of reachCells(e,c.pm)){if(acidAt(o,q.x,q.y)&&!(q.x===o.x&&q.y===o.y))continue;if(!sightFrom(q,tp,rgPos))continue;const sc=Math.min(...tg.map(x=>cheb(P(x),q)))*10-q.c;if(!best||sc>best.sc)best={...q,sc}}
    if(best){if(best.x!==o.x||best.y!==o.y){if(!await entMove(e,pathTo(e,best.x,best.y),true))return end()}}
    else{const pl=planTo(e,tp,c.pm,rgPos);if(!await entMove(e,pl.steps,true))return end()}}
  if(S.G.cb!==c||!eAlive(e)||!c.act||!eAlive(target))return end();
  const tp=P(target);
  if(sk.trait_feu&&o.pp>=ppCost('trait_feu',sk.trait_feu)&&sightFrom(o,tp,rgTF)){const r=sk.trait_feu,[k,dd]=skVal('trait_feu','dice',r),cost=ppCost('trait_feu',r),avg=k*(dd+1)/2+Math.floor(I/2);
    if(aiRoll(me,'Trait de feu',(avg>=ePv(target)?5:0)-(o.pp<=cost?4:0),10)){o.pp-=cost;c.act=0;let dm=Math.floor(I/2);for(let i=0;i<k;i++)dm+=die(dd);attack(e,target,{spell:1,flat:dm,fire:1,verb:'embrase'});if(r>=5&&eAlive(target))tp.brn=2;return end()}}
  if(sk.trait_magique&&sightFrom(o,tp,rgTM)){const r=sk.trait_magique,dm=Math.max(1,[Math.floor(I/4),Math.floor(I/4)+1,Math.floor(I/3),Math.floor(I/3)+2,Math.floor(I/3)+2][r-1]);c.act=0;
    attack(e,target,{spell:1,flat:dm,verb:'lance un trait magique sur'});if(r>=5&&eAlive(target))attack(e,target,{spell:1,flat:Math.max(1,Math.floor(I/3)+2),verb:'relance un trait magique sur'})}
  return end()}
// ---- mimique : bond, puis 1d10 (1 Crachat acide, 2-3 Large langue, 4-8 Morsure, 9-10 Salive) ; sans cible, capacité suivante ----
const SIDES={N:[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0]],S:[[-1,1],[0,1],[1,1],[-1,0],[1,0]],O:[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1]],E:[[1,-1],[1,0],[1,1],[0,-1],[0,1]]};
const sideHits=(tg,side,q)=>tg.filter(x=>{const p=eObj(x);return SIDES[side].some(([dx,dy])=>p.x===q.x+dx&&p.y===q.y+dy)});
const rollDice=(k,d)=>()=>{let s=0;for(let i=0;i<k;i++)s+=die(d);return s};
function mimicBite(e,T2,verb){const o=eObj(e),ms=monStats(o.t,o.lv),r=ms.mr,[k,d]=[[1,8],[1,10],[2,8],[2,10],[3,10]][r-1];
  attack(e,T2,{hit:[5,6,7,8,9][r-1],roll:rollDice(k,d),dbx:r===1?Math.floor(ms.F/4):Math.floor(ms.F/2),verb:verb||'mord'})}
function mimicTongue(e,o,ms,tg){let best=null;for(const sd in SIDES){const h=sideHits(tg,sd,o);if(!h.length)continue;const v=3*h.length+die(4);if(!best||v>best.v)best={h,v}}
  if(!best)return false;const r=ms.mr,[k,d]=[[1,6],[1,8],[2,6],[2,8],[3,6]][r-1],dbx=r===5?Math.floor(ms.F/2):Math.floor(ms.F/4);
  addLog(`${eName(e)} déploie une large langue (${best.h.length} cible(s)).`);for(const x of best.h)if(eAlive(x))attack(e,x,{roll:rollDice(k,d),dbx,verb:'fouette'});return true}
function mimicSaliva(e,o,ms,tg,c){const t=tilesOf(o),vis=tg.filter(x=>{const p=eObj(x);return los(t,o.x,o.y,p.x,p.y)});if(!vis.length)return false;
  const dt=((c.dt||{})[e.join('')])||{},hl=c.heal||{},T2=pickScore(e,o,vis,x=>Math.floor((dt[x.join('')]||0)/5)+Math.floor((hl[x.join('')]||0)/5),'Salive');
  const r=ms.mr,[k,d]=[[1,6],[1,8],[2,6],[2,8],[3,6]][r-1];attack(e,T2,{spell:1,flat:Math.max(1,(r===5?Math.floor(ms.I/2):Math.floor(ms.I/4))+rollDice(k,d)()),verb:'projette sa salive sur'});return true}
function contaminate(o,cells,val,tg){const key=roomKey(o),t=tilesOf(o),open=v=>v===T.FLOOR||v===T.RUBBLE||v===T.WATER;S.G.acid=S.G.acid||{};const m=S.G.acid[key]=S.G.acid[key]||{};const pjs=tg.map(x=>eObj(x));
  for(const [x,y] of cells){const i=y*RW+x;if(!m[i]){m[i]=val;continue}
    // case déjà contaminée : l'acide déborde sur une case saine voisine de la flaque, de préférence vers les PJ
    let best=null;for(const kk of Object.keys(m)){const ci=+kk,cx=ci%RW,cy=(ci/RW)|0;for(const [dx,dy] of D8){const nx=cx+dx,ny=cy+dy,ni=ny*RW+nx;
      if(nx<1||ny<1||nx>=RW-1||ny>=RH-1||m[ni]||!open(t[ni]))continue;const d=pjs.length?Math.min(...pjs.map(p=>Math.max(Math.abs(p.x-nx),Math.abs(p.y-ny)))):0;
      const sc=d+Math.max(Math.abs(nx-x),Math.abs(ny-y))*0.3+Math.random()*0.5;if(!best||sc<best.sc)best={ni,sc}}}
    if(best)m[best.ni]=val}}
function mimicSpit(e,o,ms,tg){const t=tilesOf(o),r=ms.mr,P=x=>eObj(x),open=v=>v===T.FLOOR||v===T.RUBBLE||v===T.WATER,am=acidMap(o)||{};let best=null;
  for(let sy=1;sy<RH-2;sy++)for(let sx=1;sx<RW-2;sx++){const cells=[[sx,sy],[sx+1,sy],[sx,sy+1],[sx+1,sy+1]];if(!cells.every(([x,y])=>open(t[y*RW+x])))continue;
    const inside=tg.filter(x=>cells.some(([a,b])=>P(x).x===a&&P(x).y===b));if(!inside.length||!cells.some(([x,y])=>los(t,o.x,o.y,x,y)))continue;
    const v=3*inside.length+(inside.some(isShooter)?2:0)+cells.filter(([x,y])=>!am[y*RW+x]).length+die(6);if(!best||v>best.v)best={cells,inside,v}}
  if(!best)return false;const [k,d,ib]=[[1,4,0],[1,6,0],[1,6,1],[1,8,1],[2,6,1]][r-1];
  addLog(`${eName(e)} crache une gerbe d’acide !`);
  for(const x of best.inside)if(eAlive(x))attack(e,x,{spell:1,flat:Math.max(1,(ib?Math.floor(ms.I/4):0)+rollDice(k,d)()),acid:1,verb:'asperge d’acide'});
  contaminate(o,best.cells,[2,2,3,4,5][r-1],tg);return true}
async function mimicTurn(e,c,o,tg){const ms=monStats(o.t,o.lv),me=eName(e),P=x=>eObj(x),t=tilesOf(o),end=()=>aiEnd(e,c);
  const free=(x,y)=>{if(x<1||y<1||x>=RW-1||y>=RH-1)return false;const i=y*RW+x;return t[i]===T.FLOOR&&!bodiesFor(e).has(i)&&!entsIn(o.f,o.rx,o.ry).some(z=>!same(z,e)&&eAlive(z)&&eObj(z).x===x&&eObj(z).y===y)};
  const near=()=>tg.filter(x=>eAlive(x)&&cheb(P(x),o)===1),bestSide=q=>Math.max(0,...Object.keys(SIDES).map(sd=>sideHits(tg,sd,q).length));
  let bond=null;
  if(!near().length){let bd=1e9;for(const [dx,dy] of D8){const x=o.x+dx,y=o.y+dy;if(!free(x,y))continue;const d=Math.min(...tg.map(z=>cheb(P(z),{x,y})));if(d<bd){bd=d;bond=[x,y]}}}
  else if(die(2)===1){let bv=bestSide(o);for(const [dx,dy] of D8){const x=o.x+dx,y=o.y+dy;if(!free(x,y))continue;const v=bestSide({x,y});if(v>bv){bv=v;bond=[x,y]}}}
  if(bond){o.x=bond[0];o.y=bond[1];addLog(`${me} fait un bond.`);aiLog(`${me} — Bond`);changed();await sleep(250)}
  if(!c.act||S.G.cb!==c)return end();
  const d10=die(10),start=d10===1?0:d10<=3?1:d10<=8?2:3,names=['Crachat acide','Large langue','Morsure','Salive sous pression'];aiLog(`${me} — 1d10 = ${d10} : ${names[start]}`);
  const acts=[()=>mimicSpit(e,o,ms,tg),()=>mimicTongue(e,o,ms,tg),()=>{const nb=near();if(!nb.length)return false;mimicBite(e,pickScore(e,o,nb,null,'Morsure'));return true},()=>mimicSaliva(e,o,ms,tg,c)];
  c.act=0;for(let i=0;i<4;i++){const j=(start+i)%4;if(acts[j]()){if(i)aiLog(`${me} — sans cible, passe à : ${names[j]}`);break}}
  return end()}
// ---- trolls (2 × 2 cases) : capacités propres sans PP ----
// côté d'un bloc de 2 × 2 : les 4 cases alignées le long d'un côté
function bigSide(o,sd,tg){const z=o.sz||1,cells=[];for(let i=-1;i<=z;i++){if(sd==='N')cells.push([o.x+i,o.y-1]);if(sd==='S')cells.push([o.x+i,o.y+z]);if(sd==='O')cells.push([o.x-1,o.y+i]);if(sd==='E')cells.push([o.x+z,o.y+i])}
  return tg.filter(x=>eAlive(x)&&cellsOf(eObj(x)).some(([a,b])=>cells.some(([u,v])=>u===a&&v===b)))}
function shieldBash(e,T2){const o=eObj(e),q=eObj(T2),z=o.sz||1,cx=o.x+(z-1)/2,cy=o.y+(z-1)/2,dx=Math.sign(q.x-cx),dy=Math.sign(q.y-cy),t=tilesOf(o);let m=0;
  const B=bodies(o.f,o.rx,o.ry,T2[0]==='p'?[T2[1]]:[],T2[0]==='m'?T2[1]:null,T2[0]==='n'?T2[1]:null);
  if(!(q.sz>1))for(;m<2;m++){const x=q.x+dx,y=q.y+dy;if(t[y*RW+x]!==T.FLOOR||B.has(y*RW+x))break;q.x=x;q.y=y;acidHit(T2,x,y,'est projeté dans')}
  if(T2[0]==='p')delete PATH[T2[1]];q.down=1;addLog(`${eName(e)} donne un coup de bouclier : ${eName(T2)} recule de ${m} case(s) et tombe à terre.`)}
async function trollTurn(e,c,o,tg){const ms=monStats(o.t,o.lv),r=ms.mr,ai=ms.ai,me=eName(e),P=x=>eObj(x),end=()=>aiEnd(e,c),t=tilesOf(o);
  const here=entsIn(c.f,c.rx,c.ry),allies=here.filter(x=>!same(x,e)&&eAlive(x)&&eSide(x)===eSide(e)),adj=()=>tg.filter(x=>eAlive(x)&&cheb(P(x),o)===1);
  const forced=provTarget(e,tg)||(tg.find(x=>P(x).tg));
  // cible : le troll force vise le groupe le plus dense ; le troll cuirassé, ce qui menace ses alliés
  let target=forced||pickScore(e,o,tg,x=>ai==='troll_for'?2*tg.filter(y=>!same(x,y)&&cheb(P(x),P(y))<=2).length:(allies.some(a=>cheb(P(a),P(x))<=2)?4:0)+(allies.some(a=>eHalf(a)&&cheb(P(a),P(x))===1)?3:0));
  let aoo=true,attackIt=true;const ct=adj();
  if(!forced&&ct.length&&!ct.some(y=>same(y,target))){
    if(ai==='troll_con'){target=ct[0];aiLog(`${me} — ne lâche pas l’adversaire au contact`)}
    else{const d=die(6);if(d<=2){target=ct[0];aiLog(`${me} — 1d6 = ${d} : reste au contact`)}else if(d<=4){aoo=false;attackIt=false;addLog(`${me} se désengage.`);aiLog(`${me} — 1d6 = ${d} : désengagement`)}else aiLog(`${me} — 1d6 = ${d} : fonce et subit l'attaque d'opportunité`)}}
  // lancer de rocher (une fois par combat) : un tireur ou lanceur de sorts hors d'atteinte ce tour
  if(!o.rock&&c.act&&!adj().length){const far=tg.filter(x=>isShooter(x)&&cheb(P(x),o)<=5&&los(t,o.x,o.y,P(x).x,P(x).y)&&!planTo(e,P(x),c.pm,1).reach);
    if(far.length&&aiRoll(me,'Lancer de rocher',0,14)){o.rock=1;c.act=0;attack(e,pickScore(e,o,far,null,'rocher'),{roll:rollDice(2,8),dbx:Math.floor(ms.F/4),verb:'lance un rocher sur'});return end()}}
  // charge (troll force), gratuite
  if(ai==='troll_for'&&!c.chg&&cheb(P(target),o)>1){const add=[3,4,4,5,5][r-1];if(!planTo(e,P(target),c.pm,1).reach&&planTo(e,P(target),c.pm+add,1).reach&&aiRoll(me,'Charge',0,6)){c.pm+=add;c.chg=1;c.chgD=[0,0,2,2,3][r-1];c.chgSafe=r>=5;addLog(`${me} charge (+${add} PM) !`)}}
  if(cheb(P(target),o)>1){const pl=planTo(e,P(target),c.pm,1);if(!await entMove(e,pl.steps,aoo))return end()}
  if(S.G.cb!==c||!eAlive(e))return end();
  if(ai==='troll_con'){
    if(!o.par&&adj().length>=2&&aiRoll(me,'Parade',3*adj().length,14)){o.par={v:[3,4,4,5,5][r-1],t:2};addLog(`${me} se met en garde derrière son bouclier (−${o.par.v} au toucher des coups reçus).`)}
    const rad=skVal('provocation','rad',r),inRad=tg.filter(x=>cheb(P(x),o)<=rad);
    if(c.act&&inRad.length>=2&&!here.some(x=>{const q=eObj(x);return q&&q.prov&&q.prov.m===o.id})&&aiRoll(me,'Provocation',3*inRad.length,12)){c.act=0;let k=0;
      for(const x of inRad){const sx=eSheet(x),con=sx?car(sx,'con'):1;if(die(10)+ms.C+skVal('provocation','bon',r)>=con){P(x).prov={m:o.id,t:skVal('provocation','dur',r)};k++}}
      addLog(`${me} rugit : ${k} adversaire(s) ne peuvent plus viser que lui.`);return end()}
    const thr=adj().filter(x=>allies.some(a=>eHalf(a)&&cheb(P(a),P(x))===1));
    if(c.act&&thr.length&&aiRoll(me,'Coup de bouclier',0,8)){c.act=0;shieldBash(e,thr[0]);return end()}}
  if(!attackIt||!c.act)return end();
  if(ai==='troll_for'){let best=null;for(const sd of ['N','S','O','E']){const h=bigSide(o,sd,tg);if(h.length>=2&&(!best||h.length>best.h.length))best={h}}
    if(best&&aiRoll(me,'Balayage',4*best.h.length,12)){c.act=0;addLog(`${me} balaie tout devant lui !`);for(const x of best.h)if(eAlive(x))attack(e,x,{roll:rollDice(2,6),verb:'balaie'});return end()}}
  const a2=adj();if(!a2.length)return end();if(!a2.some(x=>same(x,target)))target=a2[0];c.act=0;
  if(ai==='troll_for'){const F=ms.F,ex=[Math.floor(F/2),Math.floor(F/2)+2,F,F+3,F+4][r-1];
    if(aiRoll(me,'Coup puissant',7+ms.db+ex>=ePv(target)?5:0,12)){attack(e,target,{roll:rollDice(2,6),extra:ex,crit19:r>=5,verb:'écrase'});return end()}
    attack(e,target,{roll:rollDice(2,6),verb:'frappe de sa massue'});return end()}
  attack(e,target,{verb:'frappe de son marteau'});return end()}
// ---- IA des créatures à fiche (rats pour l'instant) : cible au score + 1d6, règle du 1d6 au contact, placement, jets de compétences ----
const aiLog=t=>{if(HOOK)HOOK('ia',String(t));const L=S.G.ailog=S.G.ailog||[];L.push(String(t).slice(0,160));while(L.length>40)L.shift()};
const eSk=(e,id)=>{const s=eSheet(e);if(s)return skR(s,id);const o=eObj(e);return o&&e[0]==='m'?((monStats(o.t,o.lv).sk||{})[id]|0):0};
const eHalf=e=>{const s=eSheet(e),o=eObj(e);return s?s.pv<derive(s).pvMax/2:o.pv<o.mx/2};
const ePv=e=>{const s=eSheet(e);return s?s.pv:eObj(e).pv};
function aiRoll(who,lab,mod,dd){const r=die(20),ok=r+mod>=dd;aiLog(`${who} — ${lab} : ${r}${mod?(mod>0?' + ':' − ')+Math.abs(mod):''} = ${r+mod} ${ok?'≥':'<'} ${dd} → ${ok?'oui':'non'}`);return ok}
function freeNear(e,cx,cy,dist,ref){const o=eObj(e),t=tilesOf(o),B=bodiesFor(e);let best=null;
  for(let y=1;y<RH-1;y++)for(let x=1;x<RW-1;x++){if(Math.max(Math.abs(x-cx),Math.abs(y-cy))!==dist)continue;const i=y*RW+x;if(t[i]!==T.FLOOR||B.has(i))continue;
    const r=x===o.x&&y===o.y?{cost:0,path:[]}:findPath(t,o.x,o.y,x,y,B);if(!r)continue;const sc=r.cost+(ref?ref(x,y):0);if(!best||sc<best.sc)best={x,y,sc,path:r.path}}
  return best}
// ==== cercueils maudits ====
let CER_CURSE=0.3; // chance qu’un cercueil piégé soit maudit
// V1 (lueur) : Lueur funeste (terreur, rayon 2/2/2,5/2,5/3, recharge 3 tours), Trait morbide, Trait magique ; reste à 3-5 cases
// V2 (étreinte) : bras spectraux qui touchent toujours ; Étreinte (1d20 ≥ 12 sur un coup : la cible ne bouge plus sans se dégager, 1/1/2/2/3 tours) ; deux coups à partir du rang 3
async function cerTurn(e,c,o,tg){const ms=monStats(o.t,o.lv),sk=ms.sk||{},me=eName(e),P=x=>eObj(x),t=tilesOf(o),end=()=>aiEnd(e,c),I=ms.I,r=lichR(o.lv);
  tg=tg.filter(x=>eAlive(x));if(!tg.length)return end();if(ms.und)morbidHeal(e,c,o,ms);
  const contact=()=>tg.filter(x=>eAlive(x)&&cheb(P(x),o)===1);
  if(ms.ai==='cer_int'){if(lichTerror(e,c,o,ms,tg,[2,2,2.5,2.5,3][r-1],'Lueur funeste'))return end();
    let target=pickScore(e,o,tg);const rgTF=sk.trait_feu?skVal('trait_feu','rg',sk.trait_feu):5,rgTM=sk.trait_magique?skVal('trait_magique','rg',sk.trait_magique):5,sight=(q,tp,rg)=>inRg(q,tp,rg)&&los(t,q.x,q.y,tp.x,tp.y);
    if(!contact().length){const tp=P(target);let best=null;for(const q of reachCells(e,c.pm)){const dmin=Math.min(...tg.map(x=>cheb(P(x),q)));const sc=(sight(q,tp,rgTF)?20:0)+Math.min(dmin,3)*10-Math.max(0,dmin-5)*5-q.c*0.5;if(!best||sc>best.sc)best={...q,sc}}
      if(best&&(best.x!==o.x||best.y!==o.y)){if(!await entMove(e,pathTo(e,best.x,best.y),true))return end()}}
    if(S.G.cb!==c||!eAlive(e)||!c.act)return end();const tp=P(target);
    if(sk.trait_feu&&o.pp>=ppCost('trait_feu',sk.trait_feu)&&sight(o,tp,rgTF)&&aiRoll(me,'Trait morbide',0,8)){const rr=sk.trait_feu,[k,dd]=skVal('trait_feu','dice',rr);o.pp-=ppCost('trait_feu',rr);c.act=0;let dm=Math.floor(I/2);for(let i=0;i<k;i++)dm+=die(dd);attack(e,target,{spell:1,flat:dm,verb:'flétrit d’un trait morbide'});return end()}
    if(sk.trait_magique&&sight(o,tp,rgTM)){const rr=sk.trait_magique,dm=Math.max(1,[Math.floor(I/4),Math.floor(I/4)+1,Math.floor(I/3),Math.floor(I/3)+2,Math.floor(I/3)+2][rr-1]);c.act=0;attack(e,target,{spell:1,flat:dm,verb:'lance un trait magique sur'})}
    return end()}
  // V2 : ne lâche jamais une cible agrippée
  const held=tg.find(x=>(P(x).grab||{}).m===o.id&&cheb(P(x),o)===1);let target=held||pickScore(e,o,tg,x=>-cheb(P(x),o));
  const ct=contact();if(!held&&ct.length&&!ct.some(y=>same(y,target))){const d=die(6);if(d<=3){target=ct[0];aiLog(`${me} — 1d6 = ${d} : reste au contact`)}else aiLog(`${me} — 1d6 = ${d} : change de cible`)}
  if(cheb(P(target),o)>1){const pl=planTo(e,P(target),c.pm,1);if(!await entMove(e,pl.steps,true))return end()}
  if(S.G.cb!==c||!eAlive(e)||!c.act)return end();const adj=contact();if(!adj.length)return end();if(!adj.some(x=>same(x,target)))target=adj[0];c.act=0;
  const hit=x=>{attack(e,x,{auto:1,verb:'saisit de ses bras spectraux'});if(eAlive(x)&&!(P(x).grab)&&die(20)>=12){P(x).grab={m:o.id,t:[1,1,2,2,3][r-1]};addLog(`${eName(x)} est agrippé par ${me} !`)}};
  hit(target);if(r>=3){const other=adj.filter(x=>eAlive(x)&&!same(x,target));const t2=other[0]||(eAlive(target)?target:null);if(t2)hit(t2)}
  return end()}
// agrippé : 0 PM tant que l'étreinte dure (le cercueil doit être au contact) ; « Se dégager » (action) : 1d20 + max(FOR, DEX) ≥ 10 + FOR/2 du cercueil
function grabOf(e){const o=eObj(e);if(!o||!o.grab)return null;const m=S.G.mo.find(q=>q.id===o.grab.m);if(!m||m.pv<=0||cheb(m,o)!==1){delete o.grab;return null}return m}
// ==== liches ====
const sumD=(n,d)=>{let t=0;for(let i=0;i<n;i++)t+=die(d);return t};
let LICH_P=0.15; // part des salles de liche dans les groupes qui en contiennent
const lichR=lv=>lv>=15?5:lv>=10?4:lv>=6?3:lv>=3?2:1;
// Endurance des liches (action bonus sous la moitié des PV) : 2d12+niv / +3 / 3d12+niv / +3 / idem deux fois
function lichEndurance(e,c,o){const r=lichR(o.lv);if(!c.bon||o.pv>=o.mx/2||(o.endU|0)>=(r>=5?2:1))return false;const h=Math.min(o.mx-o.pv,sumD(r>=3?3:2,12)+o.lv+(r===2||r>=4?3:0));
  o.endU=(o.endU|0)+1;c.bon=0;o.pv+=h;addLog(`${eName(e)} puise dans la non-vie (Endurance des liches) : +${h} PV.`);return true}
const isUnd=m=>m&&monStats(m.t,m.lv).und;
// début du tour : régénération (guerrière), aura morbide (mage), aura de non-vie (nécromancienne)
function lichAura(e,c,o,ms){const r=lichR(o.lv),me=eName(e),here=entsIn(c.f,c.rx,c.ry);
  if(ms.ai==='liche_for'&&o.pv<o.mx){const h=Math.max(1,Math.round(o.mx*[3,4,5,6,8][r-1]/100));o.pv=Math.min(o.mx,o.pv+h);addLog(`${me} se régénère (+${h} PV).`)}
  if(ms.ai==='liche_int'){const rad=[1.5,2,2.5,3,3][r-1],[k,dd,b]=[[1,4,0],[1,6,0],[1,6,2],[2,6,0],[2,6,3]][r-1];
    for(const x of opponents(e,here).filter(x=>eAlive(x)&&rdist(eObj(x),o)<=rad)){attack(e,x,{spell:1,flat:sumD(k,dd)+b,verb:'ronge de son aura morbide'})}}
  if(ms.ai==='liche_sag'){const rad=[2.5,3,3.5,4,4.5][r-1],h=[2,3,4,5,6][r-1];
    for(const m of S.G.mo){if(m.id===o.id||m.f!==c.f||m.rx!==c.rx||m.ry!==c.ry||!isUnd(m)||rdist(m,o)>rad)continue;if(m.pv<=0&&!m.ko)continue;
      if(m.pv<=0){m.pv=Math.min(m.mx,h);m.ko=0;addLog(`${mname(m)} se relève, ranimé par l’aura de non-vie (${m.pv} PV).`)}else if(m.pv<m.mx)m.pv=Math.min(m.mx,m.pv+h)}}}
// la guerrière se relève tant qu'un autre ennemi est debout
function lichRise(e,c){const o=eObj(e);if(!o||o.pv>0||!o.ko)return false;const ms=monStats(o.t,o.lv);if(ms.ai!=='liche_for')return false;
  if(!entsIn(c.f,c.rx,c.ry).some(x=>x[0]==='m'?x[1]!==o.id:false)&&!S.G.np.some(q=>q.att==='ennemi'&&!q.s.ko&&q.f===c.f&&q.rx===c.rx&&q.ry===c.ry))return false;
  o.pv=Math.ceil(o.mx/2);o.ko=0;addLog(`${eName(e)} se relève ! (${o.pv} PV) Abattez d’abord ses alliés.`);return true}
// Terreur : onde à 2,5 cases (PJ, mercenaires, PNJ alliés) ; 1d20 + CON ≥ 10 + INT/2 pour résister ; sinon fuite au prochain tour, sans action ni action bonus
function lichTerror(e,c,o,ms,tg,rad=2.5,nom='Terreur'){const me=eName(e),inR=tg.filter(x=>eAlive(x)&&rdist(eObj(x),o)<=rad);
  if((o.terT|0)>c.rd||!(inR.length>=2||inR.some(x=>cheb(eObj(x),o)===1)))return false;
  if(!aiRoll(me,nom,4*inR.length,12))return false;o.terT=c.rd+3;c.act=0;addLog(`${me} émet une onde de terreur (${nom}) !`);
  for(const x of inR){const s=eSheet(x),con=s?car(s,'con'):5,r=die(20),dd=10+Math.floor(ms.I/2);if(r+con>=dd)addLog(`${eName(x)} résiste à la terreur (${r}+${con} contre ${dd}).`);else{eObj(x).fear=o.id;addLog(`${eName(x)} est terrifié (${r}+${con} contre ${dd}) : il fuira à son prochain tour.`)}}return true}
// fuite d'un terrifié : s'éloigne au maximum de la liche avec tous ses PM, sans action ni action bonus
function fearTurn(e){const o=eObj(e),c=S.G.cb;if(!o||!o.fear||!c)return false;const L=S.G.mo.find(m=>m.id===o.fear);delete o.fear;const s=eSheet(e),pm=s?derive(s).pm:3;
  if(L&&L.pv>0){let best=null;for(const q of reachCells(e,pm)){const d=rdist(q,L);if(!best||d>best.d||(d===best.d&&q.c<best.c))best={...q,d}}
    if(best&&(best.x!==o.x||best.y!==o.y)){o.x=best.x;o.y=best.y}}addLog(`${eName(e)} fuit, terrifié ! (tour perdu)`);return true}
async function lichTurn(e,c,o,tg){const ms=monStats(o.t,o.lv),sk=ms.sk||{},me=eName(e),P=x=>eObj(x),t=tilesOf(o),end=()=>aiEnd(e,c),I=ms.I,ai=ms.ai;
  lichAura(e,c,o,ms);if(S.G.cb!==c||!eAlive(e))return end();tg=tg.filter(x=>eAlive(x));if(!tg.length)return end();
  lichEndurance(e,c,o);
  const forced=tg.find(x=>P(x).tg),dt=(c.dt||{})[e.join('')]||{},top=Object.keys(dt).sort((a,b)=>dt[b]-dt[a])[0];
  const near=x=>tg.filter(y=>!same(x,y)&&cheb(P(x),P(y))<=1).length,heal=x=>((c.heal||{})[x.join('')]?2:0);
  const contact=()=>tg.filter(x=>eAlive(x)&&cheb(P(x),o)===1);
  // ---- guerrière ----
  if(ai==='liche_for'){let target=forced||pickScore(e,o,tg,x=>(x.join('')===top?3:0)+heal(x)+2*near(x));
    const ct=contact();if(!forced&&ct.length&&!ct.some(y=>same(y,target))){const d=die(6);if(d<=3){target=ct[0];aiLog(`${me} — 1d6 = ${d} : frappe l’adversaire au contact`)}else aiLog(`${me} — 1d6 = ${d} : fonce vers sa cible`)}
    if(cheb(P(target),o)>1){const pl=planTo(e,P(target),c.pm,1);if(!await entMove(e,pl.steps,true))return end()}
    if(S.G.cb!==c||!eAlive(e)||!c.act)return end();const adj=contact();if(!adj.length)return end();if(!adj.some(x=>same(x,target)))target=adj[0];
    const cost=id=>ppCost(id,sk[id]);
    if(sk.tourbillon&&adj.length>=2&&o.pp>=cost('tourbillon')&&aiRoll(me,'Tourbillon',4*adj.length,14)){const r=sk.tourbillon,F=ms.F;o.pp-=cost('tourbillon');c.act=0;addLog(`${me} fait tournoyer son épée maudite !`);
      for(const x of adj)attack(e,x,{extra:[Math.floor(F/2),Math.floor(F/2)+1,Math.floor(F/2)+2,Math.floor(F/2)+3,F][r-1],verb:'fauche'});return end()}
    if(sk.coup_puissant&&o.pp>=cost('coup_puissant')){const r=sk.coup_puissant,F=ms.F,ex=[Math.floor(F/2),Math.floor(F/2)+2,F,F+3,F+4][r-1],avg=(ms.d+1)/2+ms.db+ex;
      if(aiRoll(me,'Coup puissant',(avg>=ePv(target)?5:0)+(ePv(target)<P(target).mx/2||(eSheet(target)&&eSheet(target).pv<derive(eSheet(target)).pvMax/2)?3:0)-(o.pp<=cost('coup_puissant')?4:0),12)){o.pp-=cost('coup_puissant');c.act=0;attack(e,target,{extra:ex,crit19:r>=5,verb:'abat son épée maudite sur'});return end()}}
    c.act=0;attack(e,target,{verb:'frappe de son épée maudite'});return end()}
  // ---- mage et nécromancienne : sorts (Trait morbide, Nuage de mort, Trait magique) ----
  let target=forced||pickScore(e,o,tg,ai==='liche_int'?(x=>(eShoots(x)?3:0)+2*near(x)+(x.join('')===top?2:0)):(x=>2*near(x)+heal(x)));
  const engaged=contact().length>0;
  if(ai==='liche_int'&&engaged&&c.bon&&sk.bouclier_arcanique&&!o.bou&&o.pp>=ppCost('bouclier_arcanique',sk.bouclier_arcanique)&&aiRoll(me,'Bouclier arcanique',0,8)){const r=sk.bouclier_arcanique;o.pp-=ppCost('bouclier_arcanique',r);c.bon=0;o.bou={v:skVal('bouclier_arcanique','def',r),t:2};addLog(`${me} s’entoure d’un bouclier arcanique.`)}
  if(ai==='liche_sag'&&lichTerror(e,c,o,ms,tg))return end();
  const rgTF=sk.trait_feu?skVal('trait_feu','rg',sk.trait_feu):5,rgTM=sk.trait_magique?skVal('trait_magique','rg',sk.trait_magique):5,sight=(q,tp,rg)=>inRg(q,tp,rg)&&los(t,q.x,q.y,tp.x,tp.y);
  // placement : à distance si personne au contact (mage : à portée, à 3 cases au moins ; nécro : à 4 cases au moins, le plus de morts-vivants dans son aura)
  if(!engaged){const tp=P(target),minD=ai==='liche_sag'?4:3,rad=[2.5,3,3.5,4,4.5][lichR(o.lv)-1];let best=null;
    for(const q of reachCells(e,c.pm)){const dmin=Math.min(...tg.map(x=>cheb(P(x),q)));let sc=(sight(q,tp,rgTF)?20:0)+Math.min(dmin,minD)*10-q.c*0.5;
      if(ai==='liche_sag')sc+=3*S.G.mo.filter(m=>m.id!==o.id&&m.f===c.f&&m.rx===c.rx&&m.ry===c.ry&&isUnd(m)&&(m.pv>0||m.ko)&&rdist(m,q)<=rad).length;if(!best||sc>best.sc)best={...q,sc}}
    if(best&&(best.x!==o.x||best.y!==o.y)){if(!await entMove(e,pathTo(e,best.x,best.y),true))return end()}}
  if(S.G.cb!==c||!eAlive(e)||!c.act)return end();
  // Nuage de mort (ne touche pas les morts-vivants ; la nécromancienne : une fois par combat)
  if(sk.boule_feu&&o.pp>=ppCost('boule_feu',sk.boule_feu)&&!(ai==='liche_sag'&&o.nuage)){const r=sk.boule_feu,rg=skVal('boule_feu','rg',r),h=(skVal('boule_feu','zone',r)-1)/2;let best=null;
    for(let y=1;y<RH-1;y++)for(let x=1;x<RW-1;x++){if(!inRg(o,{x,y},rg)||!los(t,o.x,o.y,x,y))continue;const n=tg.filter(q=>Math.max(Math.abs(P(q).x-x),Math.abs(P(q).y-y))<=h).length;if(n>=2&&(!best||n>best.n))best={x,y,n}}
    if(best&&aiRoll(me,'Nuage de mort',4*best.n,14)){o.pp-=ppCost('boule_feu',r);o.nuage=1;c.act=0;const [k,dd]=skVal('boule_feu','dice',r);addLog(`${me} libère un nuage de mort !`);
      for(const x of entsIn(c.f,c.rx,c.ry).filter(q=>eAlive(q)&&!(q[0]==='m'&&isUnd(eObj(q)))&&Math.max(Math.abs(P(q).x-best.x),Math.abs(P(q).y-best.y))<=h)){let dm=Math.floor(I/2);for(let i=0;i<k;i++)dm+=die(dd);attack(e,x,{spell:1,flat:dm,verb:'asphyxie'})}
      return end()}}
  const tp=P(target);
  if(sk.trait_feu&&o.pp>=ppCost('trait_feu',sk.trait_feu)&&sight(o,tp,rgTF)){const r=sk.trait_feu,[k,dd]=skVal('trait_feu','dice',r),cost=ppCost('trait_feu',r),avg=k*(dd+1)/2+Math.floor(I/2);
    if(aiRoll(me,'Trait morbide',(avg>=ePv(target)?4:0)-(o.pp<=cost?4:0),8)){o.pp-=cost;c.act=0;let dm=Math.floor(I/2);for(let i=0;i<k;i++)dm+=die(dd);attack(e,target,{spell:1,flat:dm,verb:'flétrit d’un trait morbide'});if(r>=5&&eAlive(target)){tp.brn=2;addLog(`${eName(target)} pourrit sur pied.`)}return end()}}
  if(sk.trait_magique&&sight(o,tp,rgTM)){const r=sk.trait_magique,dm=Math.max(1,[Math.floor(I/4),Math.floor(I/4)+1,Math.floor(I/3),Math.floor(I/3)+2,Math.floor(I/3)+2][r-1]);c.act=0;attack(e,target,{spell:1,flat:dm,verb:'lance un trait magique sur'});return end()}
  if(!engaged){const pl=planTo(e,tp,c.pm,rgTM);await entMove(e,pl.steps,true)}return end()}
// morts-vivants : Endurance morbide (comme Endurance, un dé plus fort : d12) et Frappe bonus morbide (une attaque gratuite par tour, rang = utilisations par combat)
function morbidHeal(e,c,o,ms){const r=(ms.msk||{}).endurance_morbide;if(!r||!c.bon||o.pv>=o.mx/2||(o.endU|0)>=(r>=5?2:1))return;
  const n=r>=3?2:1,h=Math.min(o.mx-o.pv,sumD(n,12)+o.lv+(r===2||r>=4?2:0));o.endU=(o.endU|0)+1;c.bon=0;o.pv+=h;addLog(`${eName(e)} rassemble ses os (Endurance morbide) : +${h} PV.`);aiLog(`${eName(e)} — Endurance morbide R${r}`)}
function morbidStrike(e,c){const o=eObj(e);if(!o||e[0]!=='m'||S.G.cb!==c||!eAlive(e))return;const ms=monStats(o.t,o.lv),r=(ms.msk||{}).frappe_bonus_morbide;if(!r||(o.fbU|0)>=r||o.fbT===c.rd+':'+c.id)return;
  const t=opponents(e,entsIn(c.f,c.rx,c.ry)).filter(x=>eAlive(x)&&cheb(eObj(x),o)===1);if(!t.length)return;o.fbU=(o.fbU|0)+1;o.fbT=c.rd+':'+c.id;aiLog(`${eName(e)} — Frappe bonus morbide (${o.fbU}/${r})`);attack(e,t.sort((a,b)=>ePv(a)-ePv(b))[0],{verb:'enchaîne une frappe sur'})}
async function creatureTurn(e,c,o,tg){
  const ms=monStats(o.t,o.lv),ai=ms.ai,me=eName(e),P=x=>eObj(x),here=entsIn(c.f,c.rx,c.ry),sk=ms.sk||{};if(o.pp==null)o.pp=ms.pp||0;
  if(ms.und)morbidHeal(e,c,o,ms);
  if(ai==='mimique')return mimicTurn(e,c,o,tg);if(ai&&ai.startsWith('liche_'))return lichTurn(e,c,o,tg);if(ai==='cer_int'||ai==='cer_for')return cerTurn(e,c,o,tg);if(ai==='gob_dex'||ai==='orc_dex')return gobArcher(e,c,o,tg);if(ai==='troll_for'||ai==='troll_con')return trollTurn(e,c,o,tg);if(ai==='gob_sag')return gobChaman(e,c,o,tg);if(ai==='gob_int')return gobSorcier(e,c,o,tg);
  const allies=here.filter(x=>!same(x,e)&&eAlive(x)&&eSide(x)===eSide(e));
  const engaged=x=>allies.some(a=>cheb(P(a),P(x))===1);
  const contact=tg.filter(x=>cheb(P(x),o)===1),cost=id=>ppCost(id,sk[id]);
  const end=async()=>{if(S.G.cb!==c)return;changed();await sleep(350);const ce=curEnt();if(S.G.cb===c&&ce&&same(ce,e)){advance();changed()}};
  // 1. cible : 20 − Défense, +4 sous la moitié de ses PV, +2 la plus proche, −3 s'il faut subir une attaque d'opportunité, bonus de spécialité, + 1d6
  const forced=provTarget(e,tg)||(eSide(e)==='foe'?tg.find(x=>P(x).tg):null);let target=forced,scores=null;
  if(!target){const dmin=Math.min(...tg.map(x=>cheb(P(x),o))),dmTop=Object.entries(c.dm||{}).sort((a,b)=>b[1]-a[1])[0];
    const sc=x=>{let v=20-eDef(x);if(eHalf(x))v+=4;if(cheb(P(x),o)===dmin)v+=2;if(contact.length&&!contact.some(y=>same(x,y)))v-=3;
      if(ai==='rat_for'&&engaged(x))v+=3;
      if(ai==='orc_for'&&(((c.dt||{})[e.join('')]||{})[x.join('')]))v+=3;
      if(ai==='gob_for'){if(allies.some(a=>['gob_dex','gob_sag','gob_int'].includes(monAi(a))&&cheb(P(a),P(x))===1))v+=4;if(engaged(x))v+=2}
      if(ai==='rat_dex'&&engaged(x))v+=6;
      if(ai==='rat_con'||ai==='orc_con'){if(allies.some(a=>eHalf(a)&&((c.hb||{})[a.join('')]||[]).includes(x.join(''))))v+=5;if(dmTop&&dmTop[0]===x.join(''))v+=3}
      return v};
    scores=tg.map(x=>{const b=sc(x),r=die(6);return {x,b,r,v:b+r}}).sort((a,b)=>b.v-a.v);target=scores[0].x;
    aiLog(`${me} — cible : ${scores.slice(0,3).map(z=>`${eName(z.x)} ${z.b}+${z.r}=${z.v}`).join(' · ')}`)}
  else aiLog(`${me} — cible imposée : ${eName(target)}`);
  // 2. règle du 1d6 quand la cible choisie n'est pas l'adversaire au contact (pas sous provocation)
  let aoo=true,attackIt=true;
  if(!forced&&contact.length&&!contact.some(y=>same(y,target))){const r=ai==='orc_con'?1:die(6),w=scores?scores.find(z=>contact.some(y=>same(y,z.x))).x:contact[0];
    if(r<=2){target=w;aiLog(`${me} — 1d6 = ${r} : reste au contact`)}
    else if(r<=4){aoo=false;attackIt=false;addLog(`${me} se désengage vers ${eName(target)}.`);aiLog(`${me} — 1d6 = ${r} : désengagement`)}
    else{addLog(`${me} fonce sur ${eName(target)} sans se soucier des coups.`);aiLog(`${me} — 1d6 = ${r} : fonce et subit l'attaque d'opportunité`)}}
  let tp=P(target);const inR=()=>eAlive(target)&&cheb(P(target),o)===1;
  // 3. placement selon la spécialité
  if((ai==='rat_for'||ai==='orc_for')&&!inR()&&sk.charge&&!c.chg&&o.pp>=cost('charge')){const pl=planTo(e,tp,c.pm,1),add=skVal('charge','pm',sk.charge);
    if(!pl.reach&&planTo(e,tp,c.pm+add,1).reach&&aiRoll(me,'Charge',o.pp<=cost('charge')?-4:0,6)){
      o.pp-=cost('charge');c.pm+=add;c.chg=1;c.chgD=skVal('charge','dmg',sk.charge)||0;c.chgSafe=sk.charge>=5;addLog(`${me} charge (+${add} PM) !`)}}
  if(ai==='rat_dex'&&attackIt&&!engaged(target)&&allies.length&&!inR()){
    if(aiRoll(me,'Prise en tenaille (attendre)',0,10)){const spot=freeNear(e,tp.x,tp.y,2,(x,y)=>-Math.min(...allies.map(a=>cheb(P(a),{x,y})))*0);
      if(spot){const pl=stepCost(spot.path,o);let k=0;while(k<pl.length&&pl[k]<=c.pm)k++;await entMove(e,spot.path.slice(0,k),aoo)}
      addLog(`${me} tourne autour de ${eName(target)}, à l’affût.`);return end()}}
  if(ai==='rat_con'||ai==='orc_con'){const w=(ai==='orc_con'?allies.filter(a=>['gob_dex','orc_dex'].includes(monAi(a))&&tg.some(x=>cheb(P(x),P(a))<=2)):[]).concat(allies.filter(a=>eHalf(a)).sort((a,b)=>ePv(a)-ePv(b)))[0];
    if(w&&!forced&&aiRoll(me,'Interposition',0,8)){const wo=P(w),near=tg.slice().sort((a,b)=>cheb(P(a),wo)-cheb(P(b),wo))[0],no=P(near);
      const spot=freeNear(e,wo.x,wo.y,1,(x,y)=>3*cheb({x,y},no));
      if(spot){const pl=stepCost(spot.path,o);let k=0;while(k<pl.length&&pl[k]<=c.pm)k++;if(!await entMove(e,spot.path.slice(0,k),aoo))return end();addLog(`${me} s’interpose devant ${eName(w)}.`)}
      const adj=tg.filter(x=>cheb(P(x),o)===1);if(!adj.some(x=>same(x,target))&&adj.length)target=adj.includes(near)?near:adj[0];tp=P(target)}}
  // déplacement vers la cible
  if(!inR()){const pl=planTo(e,tp,c.pm,1);if(!await entMove(e,pl.steps,aoo))return end()}
  if(S.G.cb!==c||!eAlive(e))return end();
  // 4. compétences (1d20 + modificateurs ≥ seuil), puis 5. attaque simple
  if((ai==='rat_con'||ai==='orc_con')&&sk.provocation&&c.act&&o.pp>=cost('provocation')&&!here.some(x=>{const q=eObj(x);return q&&q.prov&&q.prov.m===o.id})){
    const rad=skVal('provocation','rad',sk.provocation),inRad=tg.filter(x=>cheb(P(x),o)<=rad),hurtAlly=allies.some(a=>eHalf(a));
    if(inRad.length&&aiRoll(me,'Provocation',3*inRad.length+(hurtAlly?5:0),15)){o.pp-=cost('provocation');c.act=0;let k=0;
      for(const x of inRad){const sx=eSheet(x),con=sx?car(sx,'con'):1,t=die(10)+ms.C+skVal('provocation','bon',sk.provocation);
        if(t>=con){P(x).prov={m:o.id,t:skVal('provocation','dur',sk.provocation)};k++}}
      addLog(`${me} pousse un cri strident : ${k} adversaire(s) ne peuvent plus viser que lui.`);return end()}}
  if((ai==='gob_for'||ai==='orc_con')&&sk.parade&&!o.par&&o.pp>=cost('parade')){const n=tg.filter(x=>cheb(P(x),o)===1).length;
    if(n&&aiRoll(me,'Parade',3*n-(o.pp<=cost('parade')?4:0),14)){o.pp-=cost('parade');o.par={v:skVal('parade','pen',sk.parade),t:Math.max(1,Math.floor(ms.W/2))+skVal('parade','durB',sk.parade)};addLog(`${me} se met en garde (−${o.par.v} au toucher des coups reçus).`)}}
  if(!attackIt||!c.act||!inR())return end();
  c.act=0;
  if(ai==='orc_for'&&sk.tourbillon&&o.pp>=cost('tourbillon')){const adj=tg.filter(x=>eAlive(x)&&cheb(P(x),o)===1);
    if(adj.length>=2&&aiRoll(me,'Tourbillon',4*adj.length,14)){const r=sk.tourbillon,F=ms.F;o.pp-=cost('tourbillon');addLog(`${me} tournoie !`);for(const x of adj)attack(e,x,{extra:[Math.floor(F/2),Math.floor(F/2)+1,Math.floor(F/2)+2,Math.floor(F/2)+3,F][r-1],verb:'balaie'});return end()}}
  if((ai==='rat_for'||ai==='gob_for'||ai==='orc_for')&&sk.coup_puissant&&o.pp>=cost('coup_puissant')){const r=sk.coup_puissant,F=ms.F,ex=[Math.floor(F/2),Math.floor(F/2)+2,F,F+3,F+4][r-1];
    const avg=(ms.d+1)/2+ms.db+ex,mod=(avg>=ePv(target)?5:0)+(eHalf(target)?3:0)+(o.pp>=2*cost('coup_puissant')?2:0)-(o.pp<=cost('coup_puissant')?4:0);
    if(aiRoll(me,'Coup puissant',mod+(ai==='orc_for'&&o.pv<o.mx/2?4:0),ai==='orc_for'?12:14)){o.pp-=cost('coup_puissant');attack(e,target,{extra:ex,crit19:r>=5,verb:ai.startsWith('rat')?'mord violemment':'assène un coup puissant à'});return end()}}
  if(ai==='rat_dex'&&sk.attaque_sournoise&&engaged(target)&&o.pp>=cost('attaque_sournoise')&&aiRoll(me,'Attaque sournoise',0,5)){const r=sk.attaque_sournoise;
    let ex=[0,2,0,2,0][r-1];for(let i=0;i<[2,2,3,3,4][r-1];i++)ex+=die(6);o.pp-=cost('attaque_sournoise');attack(e,target,{extra:ex,verb:'frappe en traître'});return end()}
  attack(e,target,{verb:ai.startsWith('rat')?'mord':ai==='orc_for'?'tranche':'frappe'});return end()}
// comportement commun aux créatures, ennemis et alliés
async function aiTurn(e){
  const c=S.G.cb;if(!c||!eAlive(e)){advance();return changed()}
  const o=eObj(e),pm=c.pm,rg=eRg(e),here=entsIn(c.f,c.rx,c.ry),tg=opponents(e,here);
  if(!tg.length){advance();return changed()}
  if(e[0]==='m'&&monStats(o.t,o.lv).ai)return creatureTurn(e,c,o,tg);
  if(rg>1)return aiRanged(e,c,o,pm,rg,tg);
  const P=x=>eObj(x),low=a=>a.slice().sort((a,b)=>eDef(a)-eDef(b))[0],reach=x=>planTo(e,P(x),pm,rg).reach;
  const contact=tg.filter(x=>cheb(P(x),o)===1);let target=null,attackIt=true,aoo=true;
  const marked=provTarget(e,tg)||(eSide(e)==='foe'?tg.find(x=>P(x).tg):null);
  if(marked&&(inRg(P(marked),o,rg)&&(rg<=1||los(tilesOf(o),o.x,o.y,P(marked).x,P(marked).y))||reach(marked)))target=marked;
  else if(rg>1){const inR=tg.filter(x=>inRg(P(x),o,rg)&&los(tilesOf(o),o.x,o.y,P(x).x,P(x).y));target=inR.length?low(inR):(tg.filter(reach).length?low(tg.filter(reach)):tg.slice().sort((a,b)=>cheb(P(a),o)-cheb(P(b),o))[0])}
  else if(contact.length){const w=low(contact),far=tg.filter(x=>!contact.some(y=>same(x,y))&&eDef(x)<=eDef(w)-5&&reach(x));
    if(far.length){const r=die(6),f2=low(far);
      if(r<=2)target=w;else if(r<=4){target=f2;attackIt=false;aoo=false;addLog(`${eName(e)} se désengage vers ${eName(f2)}.`)}else{target=f2;addLog(`${eName(e)} fonce sur ${eName(f2)} sans se soucier des coups.`)}}
    else target=w}
  else{const r2=tg.filter(reach);target=r2.length?low(r2):tg.slice().sort((a,b)=>cheb(P(a),o)-cheb(P(b),o))[0]}
  const tp=P(target),inR=()=>inRg(tp,o,rg)&&(rg<=1||cheb(tp,o)<=1||los(tilesOf(o),o.x,o.y,tp.x,tp.y));
  if(!inR()){const pl=planTo(e,tp,pm,rg);if(!await entMove(e,pl.steps,aoo)){if(S.G.cb===c){advance();changed()}return}}
  if(S.G.cb!==c)return;
  if(attackIt&&eAlive(e)&&eAlive(target)&&inR())attack(e,target,{verb:rg>1?'touche à distance':'frappe'});
  changed();await sleep(350);const ce=curEnt();if(S.G.cb===c&&ce&&same(ce,e)){advance();changed()}
}
// ---- actions des PJ ----
function selfOptions(n){const p=pjOf(n),s=sh(n);if(!p||!p.on||s.ko||!s.ok)return [];const out=[],c=S.G.cb,fight=inCbt(p);
  if(fight){if(!isCur(n))return [];
    if(c.act)out.push({v:'dash',label:'+5 PM (action)'},{v:'dis',label:'Désengagement (action)'});
    if(c.act&&grabOf(['p',n]))out.push({v:'degage',label:'Se dégager de l’étreinte (action)'});
    if(c.act&&s.unl)out.push({v:'reload',label:'Recharger l’arbalète (action)'});
    for(const id in skAll(s)){const K=SKILLS[id],r=skR(s,id);if(!K||!r)continue;const cst=skPP(s,id);if(s.pp<cst||usesLeft(s,id)<=0)continue;
      const self=K.k==='soi'||(id==='bouclier_arcanique'&&r>=5);if(!self||id==='detection')continue;
      if(id==='charge'&&c.chg)continue;if(K.bonus?!c.bon:(!K.free&&!c.act))continue;
      if(id==='tourbillon'&&!meleeFoes(['p',n]).length)continue;
      out.push({v:'sk:'+id,label:`${K.nom} R${r} (${cst?cst+' PP':'gratuit'}${K.free?'':K.bonus?', action bonus':', action'}${K.uses?', reste '+usesLeft(s,id):''})`})}
    s.bag.forEach((id,i)=>{if(ITEMS[id].slot==='sac'&&c.bon)out.push({v:'use:'+i,label:`${ITEMS[id].nom} (action bonus)`})});
    out.push({v:'end',label:'Fin du tour'});
  }else{
    for(const id of ['detection','discretion','endurance']){if(!skR(s,id)||usesLeft(s,id)<=0)continue;const cst=skPP(s,id);if(s.pp>=cst)out.push({v:'sk:'+id,label:`${SKILLS[id].nom} R${skR(s,id)} (${cst?cst+' PP':'gratuit'})`})}
    const near=groundNear(p);if(near.length&&!foeAlive(p.f,p.rx,p.ry))out.push({v:'take',label:`Ramasser (${near.length})`});
    s.bag.forEach((id,i)=>{if(ITEMS[id].slot==='sac')out.push({v:'use:'+i,label:ITEMS[id].nom})});
  }
  return out}
function options(n,t){
  const p=pjOf(n),s=sh(n);if(!p||!p.on||s.ko)return [];const pos=targetPos(p,t);if(!pos)return [];
  const c=S.G.cb,fight=inCbt(p),act=!fight||(isCur(n)&&c.act),d=cheb(p,{x:pos[0],y:pos[1]}),out=[],dv=derive(s);
  if(fight&&!isCur(n))return [];
  const T2=t.k==='mon'?['m',t.id]:t.k==='npc'?['n',t.id]:t.k==='pj'?['p',t.n]:null;
  const foe=T2&&(eSide(T2)==='foe'||eSide(T2)==='neutre')&&T2[0]!=='p';
  if(foe){
    // arme à distance : si un ennemi est au contact, on doit viser un ennemi au contact (avec désavantage)
    const shoot=dv.rg>1&&!dv.jet&&!dv.reach,mf=shoot?meleeFoes(['p',n]):[],mustMelee=mf.length>0&&d!==1,unl=dv.reload&&s.unl;
    const pvk=provEnt(p);if(pvk&&!same(T2,pvk)&&fight)return out;
    if(fight&&isCur(n)){
      if(act&&inRange(p,pos,dv.rg)&&!mustMelee&&!unl)out.push({v:'attack',label:`Attaquer (${dv.wName})${mf.length?' — désavantage':''}${dv.reach&&cheb(p,{x:pos[0],y:pos[1]})>1?' — allonge, −2 dégâts':''}`});
      for(const id in skAll(s)){const K=SKILLS[id],r=skR(s,id);if(!K||!r||K.k!=='attaque')continue;const cst=skPP(s,id);if(s.pp<cst||usesLeft(s,id)<=0)continue;
        if(K.extra?c.fb:!act)continue;
        const rg=K.melee?1:K.rg?skVal(id,'rg',r):dv.rg;if(!K.spell&&(mustMelee||unl))continue;
        if(id==='attaque_sournoise'&&!sneakOK(n,T2))continue;
        if(inRange(p,pos,rg))out.push({v:'sk:'+id,label:`${K.nom} R${r}${cst?' ('+cst+' PP)':''}${K.uses?' · reste '+usesLeft(s,id):''}${K.extra?' (sans action)':''}`})}
      const RL=c.rel;if(RL&&RL.n===n&&SKILLS[RL.id].k==='attaque'&&RL.ex!==T2.join('')&&inRange(p,pos,skVal(RL.id,'rg',RL.r)))out.push({v:'rel',label:`${SKILLS[RL.id].nom} R${RL.r} (relance gratuite)`});
      if(act&&d===1)out.push({v:'push',label:'Pousser (test FOR)'});
      if(act&&d===1&&dv.kick)out.push({v:'kick',label:'Coup de pied au cul (3 cases)'})}
    if(!fight&&(!eActive(T2)||eSide(T2)==='neutre'))out.push({v:'wake',label:eSide(T2)==='neutre'?'Attaquer (il devient hostile)':'Attaquer (déclenche le combat)'});
  }
  if(t.k==='pj'||(t.k==='npc'&&eSide(T2)==='pj')){const ts=eSheet(T2),self=t.k==='pj'&&t.n===n;
    if(!self&&d===1&&act){const dx=pos[0]-p.x,dy=pos[1]-p.y,ex=t.k==='pj'?[n,t.n]:[n];
      if(canStand(p,pos[0]+dx,pos[1]+dy,ex))out.push({v:'push',label:'Pousser'});
      if(canStand(p,p.x-dx,p.y-dy,ex))out.push({v:'pull',label:'Tirer'});
      out.push({v:'swap',label:'Échanger les places'});
      if(ts.ko)out.push({v:'aid',label:`Aide (SAG, DD ${10+S.G.rest.d})`})}
    if(!self&&d<=1&&ts.ko&&(!fight||(isCur(n)&&c.bon)))s.bag.forEach((id,i)=>{const it=ITEMS[id];if(it.pv)out.push({v:'give:'+i,label:`Donner : ${it.nom}`})});
    for(const id of ['soin','bouclier_arcanique','benediction']){const K=SKILLS[id],r=skR(s,id);if(!r||(id==='bouclier_arcanique'&&r>=5))continue;
      const rg=skVal(id,'rg',r);if(s.pp<skPP(s,id)||!inRange(p,pos,rg))continue;
      if(fight?act:!!K.expl)out.push({v:'sk:'+id,label:`${K.nom} R${r} (${skPP(s,id)} PP)`})}
    const RL=c&&c.rel;if(fight&&RL&&RL.n===n&&SKILLS[RL.id].k==='soutien'&&RL.ex!==T2.join('')&&inRange(p,pos,skVal(RL.id,'rg',RL.r)))out.push({v:'rel',label:`${SKILLS[RL.id].nom} R${RL.r} (relance gratuite)`});
  }
  if(t.k==='stele'&&d===1)out.push({v:'read',label:'Déchiffrer la stèle'});
  if(t.k==='spe')out.push({v:'spe',label:'Parler au spectre'});
  if(t.k==='cer'){const k=S.G.cer.find(q=>q.id===t.id);if(k&&!k.open&&!fight&&d===1){out.push({v:'opencer',label:'Ouvrir le cercueil'});const s=sh(n);
    if(skR(s,'ident_pieges')&&s.pp>=ppCost('ident_pieges',skR(s,'ident_pieges')))out.push({v:'idcer',label:`Identifier les pièges R${skR(s,'ident_pieges')}`});
    if(skR(s,'desarmer_pieges')&&s.pp>=ppCost('desarmer_pieges',skR(s,'desarmer_pieges')))out.push({v:'discer',label:`Désarmer les pièges R${skR(s,'desarmer_pieges')}`})}}
  if(t.k==='cof'){const k=S.G.cof.find(q=>q.id===t.id);if(k&&!k.open&&!fight){if(d===1)out.push({v:'openc',label:'Ouvrir le coffre'});if(d<=1)out.push({v:'hitc',label:'Frapper le coffre'})}}
  if(t.k==='pillar'&&d===1)out.push({v:'search',label:'Fouiller le pilier'});
  if(t.k==='guard'&&d===1&&!fight)out.push({v:'talk',label:'Parler'});
  if(t.k==='shop'&&d===1&&!fight)out.push({v:'shop',label:'Commercer'});
  if(t.k==='tav'&&d===1&&!fight&&!p.mc)out.push({v:'hire',label:freeSlot()?'Engager un mercenaire (gratuit)':'Engager un mercenaire (aucune place libre)'});
  if(t.k==='gd'&&d<=1&&!fight&&!foeAlive(p.f,p.rx,p.ry))out.push({v:'take1',label:'Ramasser'});
  if(t.k==='cell'){const pvk=provEnt(p);for(const id in skAll(s)){const K=SKILLS[id],r=skR(s,id),z=K&&zoneOf(id,r);if(!z)continue;
    if(pvk&&fight&&K.k==='attaque'&&cheb(eObj(pvk),{x:pos[0],y:pos[1]})>(z-1)/2)continue;
    if(s.pp<skPP(s,id)||usesLeft(s,id)<=0)continue;if(fight?!act:!K.expl)continue;
    if(inRange(p,pos,skVal(id,'rg',r)))out.push({v:'sk:'+id,label:`${K.nom} R${r} (zone ${z} × ${z})`})}}
  return out}
function useAct(n){const c=S.G.cb;if(c&&inCbt(pjOf(n))){if(!isCur(n)||!c.act)return fail('Action déjà utilisée ce tour.');c.act=0}return true}
const tgtEnt=t=>t.k==='mon'?['m',t.id]:t.k==='npc'?['n',t.id]:['p',t.n];
const nm0=n=>pname(n);
// coup de pied au cul (bottes) : repousse la cible de 3 cases sans test ; 1 dégât par case non parcourue en cas de choc, aussi pour la créature heurtée
function kick(n,E2){const p=pjOf(n),q=eObj(E2);if(!q)return;if(q.sz>1){addLog(`${eName(E2)} est bien trop massif pour être repoussé.`);return}const dx=Math.sign(q.x-p.x),dy=Math.sign(q.y-p.y),t=tilesOf(p);let moved=0,hitE=null;
  for(;moved<3;moved++){const x=q.x+dx,y=q.y+dy;if(x<1||y<1||x>=RW-1||y>=RH-1||t[y*RW+x]!==T.FLOOR)break;
    const other=entsIn(p.f,p.rx,p.ry).find(e=>!same(e,E2)&&eAlive(e)&&eObj(e).x===x&&eObj(e).y===y);if(other){hitE=other;break}
    if(bodies(p.f,p.rx,p.ry).has(y*RW+x))break;q.x=x;q.y=y}
  if(E2[0]==='p')delete PATH[E2[1]];const lost=3-moved;
  addLog(`${pname(n)} envoie un coup de pied à ${eName(E2)}, qui recule de ${moved} case(s)${lost?' et heurte '+(hitE?eName(hitE):'un obstacle'):''}.`);
  if(lost){hurt(E2,lost,['p',n]);if(hitE&&eAlive(hitE))hurt(hitE,lost,['p',n])}}
function forcedOK(n,t){const E2=tgtEnt(t),s2=eSheet(E2);
  const a=car(sh(n),'for')+die(10),b=(s2?car(s2,'con'):4+2*eObj(E2).lv)+die(10);
  addLog(`Test de force : ${a} contre ${b} — ${a>=b?'réussi':'raté'}.`);return a>=b}
function doForced(n,v,t){const p=pjOf(n),E2=tgtEnt(t),q=eObj(E2);if(q.sz>1)return fail('Cette créature est bien trop massive.');const dx=q.x-p.x,dy=q.y-p.y;
  delete PATH[n];if(t.k==='pj')delete PATH[q.n];const ex=t.k==='pj'?[n,q.n]:[n];
  if(v==='push'){if(!canStand(p,q.x+dx,q.y+dy,ex))return fail('Pas de place derrière la cible.');q.x+=dx;q.y+=dy;addLog(`${pname(n)} pousse ${eName(E2)}.`)}
  else if(v==='pull'){const ox=p.x,oy=p.y;p.x-=dx;p.y-=dy;q.x=ox;q.y=oy;addLog(`${pname(n)} tire ${eName(E2)} vers lui.`)}
  else{[p.x,q.x]=[q.x,p.x];[p.y,q.y]=[q.y,p.y];addLog(`${pname(n)} échange sa place avec ${eName(E2)}.`)}
  pickup(n);if(t.k==='pj')pickup(q.n)}
function resolveAsk(ok){const a=S.G.ask;if(!a)return;S.G.ask=null;const t={k:'pj',n:a.b};
  if(ok){addLog(`${pname(a.b)} se laisse faire.`);doForced(a.a,a.v,t)}else{addLog(`${pname(a.b)} résiste.`);if(forcedOK(a.a,t))doForced(a.a,a.v,t)}changed()}
function doAct(n,v,t){const m=/^sk:([a-z_0-9]+)@(\d)$/.exec(String(v));if(!m)return doAct0(n,v,t);RKO={id:m[1],r:+m[2]};try{return doAct0(n,'sk:'+m[1],t)}finally{RKO=null}}
function doAct0(n,v,t){
  const p=pjOf(n),s=sh(n);
  if(!s.ok){fail('Crée d’abord ton personnage (bouton Fiche).');return changed()}
  if(t){if(!options(n,t).some(o=>o.v===v)){fail('Action impossible d’ici.');return changed()}}
  else if(!selfOptions(n).some(o=>o.v===v)){fail('Action impossible maintenant.');return changed()}
  const c=S.G.cb,W=car(s,'sag'),E2=t&&['mon','npc','pj'].includes(t.k)?tgtEnt(t):null,ZC=t&&t.k==='cell'?{f:p.f,rx:p.rx,ry:p.ry,x:t.x,y:t.y}:null;
  if(v==='push'||v==='pull'||v==='swap'){if(!useAct(n))return changed();
    if(t.k==='pj'){const q=pjOf(t.n),qs=sh(t.n);if(qs.ko||!q.peer||q.ctl)doForced(n,v,t);else{S.G.ask={a:n,b:t.n,v};addLog(`${pname(n)} veut ${v==='push'?'pousser':v==='pull'?'tirer':'échanger avec'} ${pname(t.n)}…`)}}
    else if(t.k==='npc'&&eSide(E2)==='pj')doForced(n,v,t);
    else if(forcedOK(n,t))doForced(n,v,t)}
  else if(v==='aid'){if(!useAct(n))return changed();const qs=eSheet(E2),r=die(20)+W,dd=10+S.G.rest.d;
    if(r>=dd){qs.ko=0;qs.pv=Math.max(1,qs.pv);addLog(`${pname(n)} relève ${eName(E2)} (${r} contre ${dd}).`)}else addLog(`${pname(n)} n’arrive pas à relever ${eName(E2)} (${r} contre ${dd}).`)}
  else if(v==='attack'){useAct(n);attack(['p',n],E2)}
  else if(v==='wake'){const o=eObj(E2);o.calm=0;delete s.bf.hid;if(E2[0]==='n'&&o.att==='neutre'){o.att='ennemi';addLog(`${eName(E2)} devient hostile !`)}else addLog(`${pname(n)} attaque ${eName(E2)} !`)}
  else if(v==='read')readStele(pname(n),t.id);
  else if(v==='spe'){addLog('« Je ne garde qu’un secret, et je te l’ai confié… »');readStele('Le spectre paisible',t.st)}
  else if(v==='search'){const room=roomOf(p.f,p.rx,p.ry),lv=room.lever,L=lv&&S.D.links[lv.link];
    if(lv&&PILLARS6[lv.p][0]===t.x&&PILLARS6[lv.p][1]===t.y){if(opened(L))addLog('Le levier caché a déjà été actionné.');
      else{addLog(`${pname(n)} trouve un levier caché dans le pilier et l’abaisse. Au loin, une grille se lève.`);onOpen(L)}}
    else addLog(`${pname(n)} fouille le pilier : rien.`)}
  else if(v==='talk')gate(n,S.D.links[t.l]);
  else if(v==='shop')openShop(n);
  else if(v==='reload'){if(!useAct(n))return changed();delete s.unl;addLog(`${pname(n)} recharge son arbalète.`)}
  else if(v==='kick'){if(!useAct(n))return changed();kick(n,E2)}
  else if(v==='dash'){useAct(n);c.pm+=5;addLog(`${pname(n)} se précipite (+5 PM).`)}
  else if(v==='degage'){const m=grabOf(['p',n]);useAct(n);if(!m)return;const d=die(20),b=Math.max(car(s,'for'),car(s,'dex')),dd=10+Math.floor(monStats(m.t,m.lv).F/2);
    if(d+b>=dd){delete p.grab;c.pm=derive(s).pm;addLog(`${pname(n)} se dégage de l’étreinte (${d}+${b} contre ${dd}).`)}else addLog(`${pname(n)} n’arrive pas à se dégager (${d}+${b} contre ${dd}).`)}
  else if(v==='dis'){useAct(n);c.dis=1;addLog(`${pname(n)} se désengage : pas d’attaque d’opportunité ce tour.`)}
  else if(v==='end'){addLog(`${pname(n)} termine son tour.`);advance()}
  else if(v.startsWith('use:'))useItem(n,+v.slice(4));
  else if(v.startsWith('give:'))giveItem(n,+v.slice(5),E2);
  else if(v==='hire')hireMerc(n);
  else if(v==='take'){for(const g of groundNear(p))take(n,g)}
  else if(v==='take1'){const g=S.G.gd.find(q=>q.id===t.id);if(g)take(n,g)}
  else if(v==='opencer'||v==='idcer'||v==='discer'){const k=S.G.cer.find(q=>q.id===t.id);if(k){if(v==='opencer')openCoffin(n,k);else if(v==='idcer')identCoffin(n,k);else disarmCoffin(n,k)}}
  else if(v==='openc'||v==='hitc'){const k=S.G.cof.find(q=>q.id===t.id);if(k)openChest(n,k,v==='openc')}
  else if(v.startsWith('sk:')||v==='rel'){let id,r,free=false;
    if(v==='rel'){const RL=c&&c.rel;if(!RL||RL.n!==n)return;id=RL.id;r=RL.r;free=true;c.rel=null}else{id=v.slice(3);r=skR(s,id)}
    const K=SKILLS[id];if(!K||!r)return;const cst=free?0:ppCost(id,r);if(s.pp<cst)return fail('Pas assez de PP.');
    if(!free&&usesLeft(s,id)<=0)return fail('Plus d’utilisation avant le prochain repos.');
    if(inCbt(p)&&!free){if(K.bonus){if(!c.bon)return fail('Action bonus déjà utilisée.');c.bon=0}
      else if(K.extra){if(c.fb)return fail('Déjà utilisée ce tour.');c.fb=1}
      else if(!K.free&&!useAct(n))return changed()}
    s.pp-=cst;if(!free&&skObj(s,id)){s.use=s.use||{};s.use['o:'+id]=1;addLog(`${nm0(n)} utilise le pouvoir de son objet : ${K.nom} rang ${r}.`)}else if(K.uses&&!free){s.use=s.use||{};s.use[id]=(s.use[id]||0)+1}
    HEALER=['p',n];try{doSkill(n,id,r,E2,ZC)}finally{HEALER=null}}
  changed();
}
// ---- effets des compétences (rang r) ----
const fl=Math.floor;
function healEnt(e,h,by,quiet){const q=eSheet(e);if(!q)return;const d=derive(q),was=q.ko,pv0=q.pv;q.pv=Math.min(d.pvMax,q.pv+h);
  if(HEALER&&S.G.cb){const cb=S.G.cb,k=HEALER.join('');cb.heal=cb.heal||{};cb.heal[k]=(cb.heal[k]||0)+(q.pv-pv0)}if(q.ko&&q.pv>0)q.ko=0;
  if(!quiet||was)addLog(`${by?by+' soigne ':''}${eName(e)}${by?'':' récupère'} (+${h} PV)${was&&!q.ko?', qui se relève':''}.`)}
// entités dans une zone carrée (taille 3 ou 5) centrée sur une entité ou sur une case {f,rx,ry,x,y}
function zoneEnts(E,size){const o=Array.isArray(E)?eObj(E):E,h=(size-1)/2;return entsIn(o.f,o.rx,o.ry).filter(x=>cheb(eObj(x),o)<=h)}
// sorts de zone : ils visent une case (taille du carré, 0 si la compétence n'a pas de zone à ce rang)
const zoneOf=(id,r)=>id==='boule_feu'?skVal(id,'zone',r):(r>=5&&(id==='soin'||id==='benediction'||id==='apaisement'))?3:0;
const sneakOK=(n,T)=>{const s=sh(n);if(s.bf.hid)return true;const o=eObj(T);return entsIn(o.f,o.rx,o.ry).some(x=>eSide(x)==='pj'&&!same(x,['p',n])&&eAlive(x)&&cheb(eObj(x),o)===1)};
const creatureSag=E=>{const q=eSheet(E);return q?car(q,'sag'):1},creatureCon=E=>{const q=eSheet(E);return q?car(q,'con'):monStats(eObj(E).t,eObj(E).lv).C};
function calmTry(n,E,r){const s=sh(n),W=car(s,'sag'),o=eObj(E),t=die(10)+fl(W/2)+skVal('apaisement','bon',r),dd=creatureSag(E);
  if(t>=dd){o.calm=Math.max(1,fl(W/4));addLog(`${pname(n)} apaise ${eName(E)} pour ${o.calm} tour(s) (${t} contre ${dd}).`)}else addLog(`${eName(E)} ne se laisse pas apaiser (${t} contre ${dd}).`)}
function doSkill(n,id,r,E2,ZC){const Z=ZC||E2;const s=sh(n),p=pjOf(n),c=S.G.cb,F=car(s,'for'),I=car(s,'int'),W=car(s,'sag'),C=car(s,'con'),A=['p',n],nm=pname(n),
    dur=Math.max(1,fl(W/2)),V=k=>skVal(id,k,r),dv=derive(s),ally=x=>eSide(x)==='pj';
  switch(id){
  case 'coup_puissant':attack(A,E2,{extra:[fl(F/2),fl(F/2)+2,F,F+3,F+4][r-1],crit19:r>=5,verb:'assène un coup puissant à'});break;
  case 'frappe_precise':attack(A,E2,{hit:V('hit'),extra:V('dmg'),crit19:r>=5,verb:'porte une frappe précise à'});break;
  case 'frappe_bonus':attack(A,E2,{verb:'enchaîne une frappe sur'});break;
  case 'attaque_sournoise':{let ex=[0,2,0,2,0][r-1];for(let i=0;i<[2,2,3,3,4][r-1];i++)ex+=die(6);attack(A,E2,{extra:ex,verb:'frappe en traître'});break}
  case 'trait_magique':attack(A,E2,{spell:1,flat:Math.max(1,[fl(I/4),fl(I/4)+1,fl(I/3),fl(I/3)+2,fl(I/3)+2][r-1])+dv.intB,verb:'lance un trait magique sur'});
    if(r>=5&&c){c.rel={n,id,r:4,ex:''};addLog(`${nm} peut lancer un second trait magique (gratuit).`)}break;
  case 'trait_feu':{const [k,dd]=V('dice');let dm=fl(I/2)+dv.intB;for(let i=0;i<k;i++)dm+=die(dd);attack(A,E2,{spell:1,flat:dm,fire:1,verb:'embrase'});
    if(r>=5&&eAlive(E2)){eObj(E2).brn=2;addLog(`${eName(E2)} prend feu.`)}break}
  case 'boule_feu':{const [k,dd]=V('dice');let dm=fl(I/2)+dv.intB;for(let i=0;i<k;i++)dm+=die(dd);addLog(`${nm} lance une boule de feu !`);
    for(const x of zoneEnts(Z,V('zone')))if(eAlive(x))attack(A,x,{spell:1,flat:dm,fire:1,verb:'brûle'});break}
  case 'apaisement':if(E2)calmTry(n,E2,r);if(r>=5){for(const x of zoneEnts(Z,3))if(!(E2&&same(x,E2))&&eSide(x)==='foe'&&eAlive(x))calmTry(n,x,r)}
    else if(r>=3&&c){c.rel={n,id,r:2,ex:E2.join('')};addLog(`${nm} peut apaiser une seconde cible (gratuit).`)}break;
  case 'soin':{const h=[2+fl(W/2),4+fl(W/2),4+die(4)+fl(W/2),4+die(8)+fl(W/2),4+die(8)+W][r-1]+dv.intB;const tg=r>=5?zoneEnts(Z,3).filter(ally):[E2];if(!tg.length)addLog(`${nm} lance un soin, mais aucun allié n’est dans la zone.`);for(const x of tg)healEnt(x,h,nm);break}
  case 'bouclier_arcanique':{const tg=r>=5?entsIn(p.f,p.rx,p.ry).filter(x=>ally(x)&&cheb(eObj(x),p)<=3&&eSheet(x)):[E2];
    for(const x of tg){const q=eSheet(x);q.bf.bou=dur;q.bf.bouV=V('def')}addLog(`${nm} protège ${tg.map(eName).join(', ')} : +${V('def')} en Défense pendant ${dur} tour(s).`);
    if(r===4&&c){c.rel={n,id,r:3,ex:E2.join('')};addLog(`${nm} peut protéger une seconde cible (gratuit).`)}break}
  case 'benediction':{const tg=r>=5?zoneEnts(Z,3).filter(x=>ally(x)&&eSheet(x)):[E2];if(!tg.length){addLog(`${nm} bénit une zone vide.`);break}
    for(const x of tg){const q=eSheet(x);q.bf.ben=dur;q.bf.benH=V('hit');q.bf.benD=V('dmg')}addLog(`${nm} bénit ${tg.map(eName).join(', ')} : +${V('hit')} au toucher${V('dmg')?', +'+V('dmg')+' aux dégâts':''} pendant ${dur} tour(s).`);break}
  case 'parade':s.bf.par=dur+V('durB');s.bf.parV=V('pen');s.bf.parR=r;addLog(`${nm} se met en garde : −${V('pen')} au toucher des coups reçus pendant ${s.bf.par} tour(s).`);break;
  case 'charge':c.pm+=V('pm');c.chg=1;c.chgD=V('dmg');c.chgSafe=r>=5;addLog(`${nm} charge (+${V('pm')} PM).`);break;
  case 'tourbillon':{const ex=[fl(F/2),fl(F/2)+1,fl(F/2)+2,fl(F/2)+3,F][r-1];addLog(`${nm} tournoie !`);for(const Y of meleeFoes(A))attack(A,Y,{extra:ex,verb:'balaie'});break}
  case 'provocation':{const rad=V('rad');let k=0;for(const x of entsIn(p.f,p.rx,p.ry)){if(eSide(x)!=='foe'||!eAlive(x)||cheb(eObj(x),p)>rad)continue;
      if(x[0]==='m'&&MONSTERS[eObj(x).t].nat==='squelette'){addLog(`${eName(x)} ignore la provocation (squelette).`);continue}
      const t=die(10)+C+V('bon'),dd=creatureCon(x);if(t>=dd){eObj(x).prov={n,t:V('dur')};k++}}
    addLog(k?`${nm} provoque ${k} ennemi(s) : ils doivent le viser pendant ${V('dur')} tour(s).`:`${nm} provoque… sans effet.`);break}
  case 'endurance':healEnt(A,[die(10)+s.lv,die(10)+s.lv+2,die(10)+die(10)+s.lv,die(10)+die(10)+s.lv+2,die(10)+die(10)+s.lv+2][r-1],null);break;
  case 'aura_vie':s.bf.aura=Math.max(1,fl(W/4))+[0,0,1,1,2][r-1];s.bf.auraR=r;addLog(`${nm} déploie une aura de vie (${s.bf.aura} tour(s)).`);break;
  case 'peau_pierre':s.bf.pierre=dur+V('durB');s.bf.pierreV=V('red');addLog(`${nm} se couvre d’une peau de pierre : −${V('red')} aux dégâts pendant ${s.bf.pierre} tour(s).`);break;
  case 'discretion':{const sc=car(s,'dex')+die(10)+V('bon');s.bf.hid=sc;s.bf.hidT=dur;s.bf.hidR=r;addLog(`${nm} se fond dans l’ombre (score de discrétion ${sc}).`);break}
  case 'detection':{const room=roomOf(p.f,p.rx,p.ry),k=`${p.f},${p.rx},${p.ry}`;if(!S.G.rev.includes(k))S.G.rev.push(k);const out=[];
    if(room.lever&&!opened(S.D.links[room.lever.link]))out.push('un mécanisme dans l’un des piliers (il apparaît maintenant)');
    const car2=[...S.G.mo.filter(m=>m.pv>0&&m.f===p.f&&m.rx===p.rx&&m.ry===p.ry&&m.ks&&m.ks.length),...S.G.np.filter(q=>q.f===p.f&&q.rx===p.rx&&q.ry===p.ry&&q.ks&&q.ks.length)];
    for(const m of car2){m.kv=1;out.push(`${m.s?m.s.nm:mname(m)} porte une clef`)}
    const mims=[...(S.G.cof||[]).filter(k=>k.mim&&!k.open&&k.f===p.f&&k.rx===p.rx&&k.ry===p.ry),...(S.G.cer||[]).filter(k=>k.trap&&!k.seal&&!k.open&&k.f===p.f&&k.rx===p.rx&&k.ry===p.ry)];for(const k of mims){k.det=k.det||[];if(!k.det.includes(n))k.det.push(n)}if(mims.length)out.push('quelque chose qu’il est seul à voir');
    addLog(out.length?`${nm} détecte : ${out.join(' ; ')}.`:`${nm} ne détecte rien de caché ici (aucun déclencheur).`);break}
  }}
// discrétion : à l'entrée dans une salle occupée, jet contre le DD de chaque créature hostile
function stealthCheck(n){const s=sh(n),p=pjOf(n);if(!s.bf.hid)return;let any=false;
  for(const e of entsIn(p.f,p.rx,p.ry)){if(eSide(e)!=='foe'||!eActive(e))continue;any=true;const sc=obsScore(e);
    if(sc>=s.bf.hid){addLog(`${eName(e)} repère ${pname(n)} (${sc} contre ${s.bf.hid}) !`);delete s.bf.hid;return}}
  if(any)addLog(`${pname(n)} passe inaperçu.`)}
// ---- salles résolues / irrésolues ----
// Une salle devient résolue quand un PJ s'y trouve hors combat et qu'aucune créature ou PNJ ennemi n'y est encore en vie.
// On n'en garde alors que sa nature (générée par la graine) et ce drapeau : les créatures vaincues sont oubliées.
const isRes=(f,rx,ry)=>!!RES[f]&&RES[f].has(ry*FW+rx);
const foeAlive=(f,rx,ry)=>entsIn(f,rx,ry).some(e=>eSide(e)==='foe'&&eAlive(e));
function setRes(f,rx,ry,on){const i=ry*FW+rx;if(on){if(RES[f].has(i))return;RES[f].add(i);validatePend(f,rx,ry);
    const before=S.G.mo.length;S.G.mo=S.G.mo.filter(m=>!(m.f===f&&m.rx===rx&&m.ry===ry&&m.pv<=0));
    S.G.np=S.G.np.filter(q=>!(q.f===f&&q.rx===rx&&q.ry===ry&&q.att==='ennemi'&&q.s.ko))}
  else RES[f].delete(i)}
function checkResolved(){if(!RES.length)return;for(const p of S.G.pj){if(!p.on||isRes(p.f,p.rx,p.ry))continue;
  if(S.G.cb&&inCbt(p))continue;if(foeAlive(p.f,p.rx,p.ry)||!objDone(p.f,p.rx,p.ry))continue;
  const pd=S.G.pd[rkey(p.f,p.rx,p.ry)];if(!isAuto()||safeRoom(p.f,p.rx,p.ry)||(pd&&pd.c))setRes(p.f,p.rx,p.ry,true)}}
// ---- créatures et PNJ posés par le MJ ----
function placeMon(t,lv,f,rx,ry,x,y){if(!MONSTERS[t])return;const ms=monStats(t,lv);setRes(f,rx,ry,false);pendOf(f,rx,ry).c=1;
  S.G.mo.push({id:++S.G.mid,t,lv,f,rx,ry,x,y,pv:ms.pv,mx:ms.pv,pp:ms.pp||0,calm:0,...(ms.sz>1?{sz:ms.sz}:{})});addLog(`Le MJ place : ${MONSTERS[t].nom} niveau ${lv}.`);
  const c=S.G.cb;if(c&&c.f===f&&c.rx===rx&&c.ry===ry)c.ord.push(['m',S.G.mid]);changed()}
function removeMon(id){const m=monById(id);if(m&&m.ks&&m.ks.length){for(const k of m.ks)dropAt(m.f,m.rx,m.ry,m.x,m.y,'key',k);m.ks=[]}S.G.mo=S.G.mo.filter(m=>m.id!==id);dropFromOrder(['m',id]);changed()}
function dropFromOrder(e){const c=S.G.cb;if(!c)return;const k=c.ord.findIndex(x=>same(x,e));if(k>=0){c.ord.splice(k,1);if(k<=c.i)c.i--}}
function placeNpc(d,f,rx,ry,x,y,quiet){if(d.att==='ennemi'){setRes(f,rx,ry,false);pendOf(f,rx,ry).c=1}const s=newSheet();s.lv=Math.max(1,Math.min(20,d.lv|0||1));setBase(s,d);
  s.pc=0;s.pk=0;s.c=d.c.slice();for(const id of d.sk)s.sk[id]=(s.sk[id]|0)+1;for(const id of (d.eq||[])){const sl=slotOf(id);if(sl)s.eq[sl]=id}
  const dv=derive(s);s.pv=dv.pvMax;s.pp=dv.ppMax;
  S.G.np.push({id:++S.G.mid,att:d.att,tg:0,calm:0,f,rx,ry,x,y,s});if(quiet)return;addLog(`Le MJ place ${s.nm} (${ATTITUDES[d.att].toLowerCase()}).`);
  const c=S.G.cb;if(c&&c.f===f&&c.rx===rx&&c.ry===ry&&d.att!=='neutre')c.ord.push(['n',S.G.mid]);changed()}
function removeNpc(id){S.G.np=S.G.np.filter(q=>q.id!==id);dropFromOrder(['n',id]);changed()}
function setAtt(id,att){const q=npcById(id);if(!q||!ATTITUDES[att])return;q.att=att;if(att==='ennemi')setRes(q.f,q.rx,q.ry,false);addLog(`${q.s.nm} devient ${ATTITUDES[att].toLowerCase()}.`);
  const c=S.G.cb;if(c&&inCbt(q)&&att!=='neutre'&&!c.ord.some(x=>same(x,['n',id])))c.ord.push(['n',id]);changed()}


// ================= DJ autonome : objectifs, apparition, butin, objets au sol, XP en attente =================
const rkey=(f,rx,ry)=>`${f},${rx},${ry}`;
const rnd01=()=>Math.random(),pickR=a=>a[Math.floor(Math.random()*a.length)];
// objectifs d'une salle : clef ramassée, stèle déchiffrée, levier tiré
function roomObjectives(f,rx,ry){const room=roomOf(f,rx,ry),out=[];
  for(const id of room.items){const it=S.D.items[id];out.push(it.type==='key'?{k:'key',id,done:S.G.tk.includes(id)}:{k:'stele',id,done:S.G.sr.includes(id)})}
  if(room.lever)out.push({k:'lever',done:opened(S.D.links[room.lever.link])});return out}
const objDone=(f,rx,ry)=>roomObjectives(f,rx,ry).every(o=>o.done);
// gains en attente d'une salle : c (un combat a eu lieu), x (XP), g (po), i (objets ramassés)
const pendOf=(f,rx,ry)=>{const k=rkey(f,rx,ry);return S.G.pd[k]||(S.G.pd[k]={c:0,x:{},g:{},i:{}})};
function pendXP(f,rx,ry,n,x){if(isRes(f,rx,ry))return addXP(n,x);const P=pendOf(f,rx,ry);P.x[n]=(P.x[n]||0)+x}
function validatePend(f,rx,ry){const k=rkey(f,rx,ry),P=S.G.pd[k];if(!P)return;delete S.G.pd[k];let any=false;
  for(const n in P.x){addXP(+n,P.x[n]);any=true}
  for(const n in P.g){const s=sh(+n);s.po+=P.g[n];s.tp=(s.tp||0)+P.g[n];any=true}
  if(any||Object.keys(P.i).length)addLog('Salle résolue : l’XP et le butin sont acquis.')}
// le groupe quitte une salle : ce qui reste au sol est oublié ; si elle est irrésolue, ses créatures et les gains en attente aussi
function leaveRoom(f,rx,ry){if(pjsIn(f,rx,ry).length)return;
  if(S.G.acid)delete S.G.acid[`${f},${rx},${ry}`];
  S.G.gd=S.G.gd.filter(g=>!(g.f===f&&g.rx===rx&&g.ry===ry));
  // une salle quittée ne garde rien d'autre que son état résolu / irrésolu : coffres et mimiques effacés ;
  // irrésolue, elle pourra en retirer de nouveaux en y revenant
  if(S.G.cof)S.G.cof=S.G.cof.filter(k=>!(k.f===f&&k.rx===rx&&k.ry===ry));if(S.G.cer)S.G.cer=S.G.cer.filter(k=>!(k.f===f&&k.rx===rx&&k.ry===ry));
  if(!isRes(f,rx,ry)&&S.G.cerR)S.G.cerR=S.G.cerR.filter(k=>k!==`${f},${rx},${ry}`);
  if(!isRes(f,rx,ry)&&S.G.cofR)S.G.cofR=S.G.cofR.filter(k=>k!==`${f},${rx},${ry}`);
  if(isRes(f,rx,ry))return;
  const here=m=>m.f===f&&m.rx===rx&&m.ry===ry;
  S.G.mo=S.G.mo.filter(m=>!here(m));S.G.np=S.G.np.filter(q=>!(here(q)&&q.att==='ennemi'));
  const k=rkey(f,rx,ry),P=S.G.pd[k];if(!P)return;delete S.G.pd[k];let lost=Object.values(P.x).some(v=>v)||Object.values(P.g).some(v=>v);
  for(const n in P.i){const s=sh(+n);for(const id of P.i[n]){const j=s.bag.indexOf(id);if(j>=0){s.bag.splice(j,1);lost=true}}}
  if(lost)addLog('La salle reste irrésolue : l’XP et le butin en attente sont perdus.')}
// apparition des créatures à l'entrée du groupe dans une salle irrésolue
function spawnRoom(f,rx,ry,from){if(!isAuto()||isRes(f,rx,ry)||safeRoom(f,rx,ry))return;
  if(S.G.mo.some(m=>m.pv>0&&m.f===f&&m.rx===rx&&m.ry===ry)||S.G.np.some(q=>q.att==='ennemi'&&!q.s.ko&&q.f===f&&q.rx===rx&&q.ry===ry))return;
  const objs=roomObjectives(f,rx,ry),keys=objs.filter(o=>o.k==='key'&&!o.done).map(o=>o.id);
  if(!objs.some(o=>!o.done)&&Math.random()<0.6)return;
  const D=difOf(),k=f+1,pjs=pjsIn(f,rx,ry),nP=Math.max(1,pjs.filter(p=>sh(p.n).ok).length),budget=0.7*nP*D.k;
  // groupe d'apparition de la zone : seules les créatures complètes (fiche, IA, image) apparaissent ; la mimique ne vient que des coffres
  // groupe pas encore développé (aucune créature complète) : on descend au groupe précédent, jusqu'à un groupe jouable
  const gAll=g=>Object.keys(MONSTERS).filter(t=>MONSTERS[t].complete&&SPAWN_GROUPS[g].fam.includes(MONSTERS[t].nat)),gTypes=g=>gAll(g).filter(t=>!LICH_TEAM[t]);
  let gi=spawnGroupOf(f,rx,ry);const lichs=gAll(gi).filter(t=>LICH_TEAM[t]);let types=gTypes(gi);while(!types.length&&gi>0)types=gTypes(--gi);if(!types.length&&!lichs.length)return;const grp=SPAWN_GROUPS[gi];
  // budget en FP (référence : niveau de l'étage) ; niveau des créatures : étage −3 à +3 (5/10/20/30/20/10/5 %) ; 1 à 1,5 × PJ créatures, 12 au plus
  const foePJ=false,maxN=Math.min(12,Math.ceil(1.5*nP)),lvOf=()=>{let r=Math.random()*100,o=-3;for(const w of [5,10,20,30,20,10,5]){if((r-=w)<0)break;o++}return Math.max(1,Math.min(20,k+D.lv+Math.min(3,o)))};
  const picks=[];let left=budget;
  // salle de liche (15 % des salles de son groupe) : la liche et toute son équipe de squelettes, au niveau le plus haut qui rentre dans le budget
  if(lichs.length&&Math.random()<LICH_P){const L=pickR(lichs);for(let lv=lvOf();lv>=1;lv--){const team=[L,...LICH_TEAM[L]],cost=team.reduce((a,t)=>a+fpVs(t,lv,k),0);
    if(cost<=left+0.02){for(const tt of team)picks.push({tt,lv,fp:fpVs(tt,lv,k)});left-=cost;addLog(`Une ${MONSTERS[L].nom.toLowerCase()} se dresse avec sa garde !`);break}}}
  while(picks.length<maxN&&types.length){let got=null;for(let i=0;i<15&&!got;i++){const tt=pickR(types),lv=lvOf(),fp=fpVs(tt,lv,k);if(fp<=left+0.02)got={tt,lv,fp}}
    if(!got){if(!picks.length){const lv=Math.max(1,k+D.lv),tt=types.slice().sort((a,b)=>fpVs(a,lv,k)-fpVs(b,lv,k))[0];got={tt,lv,fp:fpVs(tt,lv,k)}}else break}
    picks.push(got);left-=got.fp}
  const t=roomTiles(S.D,f,roomOf(f,rx,ry)),B=bodies(f,rx,ry,[]),seen=reach8(t,from,new Set()),cells=[];
  for(let y=2;y<RH-2;y++)for(let x=2;x<RW-2;x++){const i=y*RW+x;if(t[i]!==T.FLOOR||B.has(i)||!seen[i])continue;cells.push([x,y,Math.min(...from.map(([a,b])=>Math.max(Math.abs(a-x),Math.abs(b-y))))])}
  cells.sort((a,b)=>b[2]-a[2]);const pool=cells.slice(0,Math.max(picks.length*3,Math.ceil(cells.length*0.4)));const ids=[];
  for(const {tt,lv} of picks){if(!pool.length)break;const [x,y]=pool.splice(Math.floor(Math.random()*pool.length),1)[0];
    if(foePJ)ids.push(spawnFoePJ(lv,sp,f,rx,ry,x,y));
    else{const ms=monStats(tt,lv);let X=x,Y=y;if(ms.sz>1){const fr=(a,b)=>[[a,b],[a+1,b],[a,b+1],[a+1,b+1]].every(([u,v])=>t[v*RW+u]===T.FLOOR&&!B.has(v*RW+u)&&!S.G.mo.some(m=>m.pv>0&&m.f===f&&m.rx===rx&&m.ry===ry&&cellsOf(m).some(([p,q])=>p===u&&q===v)));
        const a=[[x,y],...pool].find(([a,b])=>fr(a,b));if(!a)continue;[X,Y]=a}
      S.G.mo.push({id:++S.G.mid,t:tt,lv,f,rx,ry,x:X,y:Y,pv:ms.pv,mx:ms.pv,pp:ms.pp||0,calm:0,ks:[],...(ms.sz>1?{sz:ms.sz}:{})});ids.push(['m',S.G.mid])}}
  if(!ids.length)return;
  keys.forEach((id,i)=>{const o=eObj(ids[i%ids.length]);(o.ks=o.ks||[]).push(id)});
  setRes(f,rx,ry,false);pendOf(f,rx,ry).c=1;
  addLog(foePJ?`Des aventuriers hostiles vous attendent ici (${ids.length}) !`:`${ids.length>1?ids.length+' créatures':'Une créature'} (${[...new Set(ids.map(x=>NATURES[MONSTERS[eObj(x).t].nat].nom.toLowerCase()))].join(', ')}) surgi${ids.length>1?'ssent':'t'} !`+(keys.length?' L’une d’elles porte une clef.':''))}
// difficulté : coefficient du budget de créatures et bonus de niveau ; change si 100 % des PJ actifs la choisissent, hors combat
const DIFS=[{nom:'Très facile',k:0.4,lv:0},{nom:'Facile',k:0.7,lv:0},{nom:'Normal',k:1,lv:0},{nom:'Difficile',k:1.4,lv:1},{nom:'C’est chaud',k:1.7,lv:2},{nom:'Mamma mia',k:2,lv:2}];
const difOf=()=>DIFS[S.G.dif==null?2:S.G.dif];
const activePJ=()=>S.G.pj.filter(p=>p.on&&!p.mc&&sh(p.n).ok);
function voteDif(n,v){if(!(v>=0&&v<DIFS.length))return;S.G.dv=S.G.dv||{};S.G.dv[n]=v;addLog(`${pname(n)} vote pour la difficulté « ${DIFS[v].nom} ».`);checkDif()}
function checkDif(){const dv=S.G.dv;if(!dv||S.G.cb)return;const act=activePJ();if(!act.length)return;const v=dv[act[0].n];
  if(v==null||!act.every(p=>dv[p.n]===v))return;S.G.dv={};if((S.G.dif==null?2:S.G.dif)===v)return;S.G.dif=v;addLog(`Difficulté du donjon : ${DIFS[v].nom} (tous les joueurs actifs sont d’accord).`)}
// ================= mercenaires =================
// un mercenaire occupe une place de joueur (pj.mc = place de son propriétaire). Il compte pour l'XP et la difficulté,
// pas pour les votes ni pour la règle des 50 % aux portes. Il joue seul en combat et ne se déplace pas de lui-même hors combat.
const isMerc=n=>!!(pjOf(n)&&pjOf(n).mc);
const freeSlot=()=>S.G.pj.find(p=>!p.on&&!p.peer&&!p.mc&&!(S.G.ch[p.n-1]&&S.G.ch[p.n-1].ok));
// créatures présentes à l'arrivée : les autres PJ se placent près du PJ 1, à plus de 3 cases de tout ennemi, jamais collés (haut, bas, gauche, droite) à un autre PJ
const bagCap=()=>S.G&&S.G.solo?BAG*S.G.solo:BAG;
// donjon solo : un sac commun (10 × nombre de PJ) et une bourse commune ; chaque fiche pointe sur le même sac, l'or est réparti à chaque mise à jour
function soloShare(){const G=S.G;if(!G||!G.solo)return;G.sac=G.sac||[];if(G.bourse==null)G.bourse=0;let p=G.bourse;
  for(const s of G.ch){if(!s)continue;if(s.bag!==G.sac){for(const id of s.bag)G.sac.push(id);s.bag=G.sac}p+=(s.po|0)-(s._ps==null?0:s._ps)}
  p=Math.max(0,p);for(const s of G.ch)if(s){s.po=p;s._ps=p}G.bourse=p}
function soloRegroup(f,rx,ry){let lead=pjOf(S.sel);if(!lead||!ON(lead,f,rx,ry)||sh(lead.n).ko)lead=pjOf(1);if(!lead||!ON(lead,f,rx,ry))return;/* autour du PJ sous contrôle */const foes=S.G.mo.filter(m=>m.pv>0&&m.f===f&&m.rx===rx&&m.ry===ry);if(!foes.length)return;
  const t=roomTiles(S.D,f,roomOf(f,rx,ry)),others=S.G.pj.filter(q=>q.n!==lead.n&&ON(q,f,rx,ry)),placed=[[lead.x,lead.y]];
  const B=bodies(f,rx,ry,others.map(q=>q.n)),far=(x,y)=>foes.every(m=>cellsOf(m).every(([a,b])=>Math.max(Math.abs(a-x),Math.abs(b-y))>3));
  const cells=[];for(let y=1;y<RH-1;y++)for(let x=1;x<RW-1;x++){const i=y*RW+x;if(t[i]===T.FLOOR&&!B.has(i)&&far(x,y))cells.push([x,y,Math.max(Math.abs(x-lead.x),Math.abs(y-lead.y))+Math.hypot(x-lead.x,y-lead.y)/100])}
  cells.sort((a,b)=>a[2]-b[2]);
  for(const q of others){if(sh(q.n).ko)continue;const c=cells.find(([x,y])=>!placed.some(([a,b])=>(a===x&&b===y)||(Math.abs(a-x)+Math.abs(b-y)===1)));if(!c)continue;delete PATH[q.n];q.x=c[0];q.y=c[1];placed.push([c[0],c[1]])}}
function hireMerc(n){if(S.G.solo)return fail('Pas de mercenaire en donjon solo.');const q=freeSlot();if(!q)return fail('Aucune place libre pour un mercenaire (8 places prises).');
  const s=newSheet();s.po=0;s.bag=[];s.mcw=1;s.pt=0;s.off={};S.G.ch[q.n-1]=s;q.mc=n;q.peer=null;q.tg=0;q.ctl=0;placeNear(q.n,pjOf(n));
  addLog(`${pname(n)} engage un mercenaire (place PJ ${q.n}). Ouvre sa fiche en le touchant pour le créer.`)}
function fireMerc(m){const q=pjOf(m),nm=pname(m);S.G.ch[m-1]=null;q.on=0;q.mc=0;delete PATH[m];
  const c=S.G.cb;if(c){const j=c.ord.findIndex(x=>x[0]==='p'&&x[1]===m);if(j>=0){const cur=j===c.i;c.ord.splice(j,1);if(j<c.i||cur)c.i--;if(cur)advance()}}
  addLog(`Le mercenaire ${nm} est congédié.`)}
// le propriétaire se déconnecte : ses mercenaires passent aux ordres d'un autre PJ connecté
function reassignMercs(n){const to=S.G.pj.find(q=>q.peer&&!q.mc&&q.n!==n);for(const q of S.G.pj)if(q.mc===n&&to){q.mc=to.n;addLog(`${pname(q.n)} passe aux ordres de ${pname(to.n)}.`)}}
function giveTo(n,m,i){const s=sh(n),id=s.bag[i];if(pjOf(m).mc!==n)return fail('Ce n’est pas ton mercenaire.');if(!id)return;if(inCbt(pjOf(n)))return fail('Hors combat seulement.');
  const t=sh(m);if(t.bag.length>=bagCap())return fail('Le sac du mercenaire est plein.');s.bag.splice(i,1);t.bag.push(id);addLog(`${pname(n)} donne ${ITEMS[id].nom} à ${pname(m)}.`)}
function takeBack(m,i){const o=pjOf(m).mc,t=sh(m),id=t.bag[i];if(!o||!id)return;if(inCbt(pjOf(m)))return fail('Hors combat seulement.');const s=sh(o);
  if(s.bag.length>=bagCap())return fail('Ton sac est plein.');t.bag.splice(i,1);s.bag.push(id);addLog(`${pname(o)} reprend ${ITEMS[id].nom} à ${pname(m)}.`)}
// tour d'un mercenaire : potion sous le seuil de PV, soin d'un allié debout sous la moitié de ses PV, sinon combat comme les créatures
async function aiMerc(e){const c=S.G.cb,n=e[1],s=sh(n);if(!c||!eAlive(e)){advance();return changed()}
  INREQ=true;try{
    if(s.pt>0&&s.pv<=s.pt&&c.bon){const i=s.bag.findIndex(id=>ITEMS[id].pv);if(i>=0)doAct(n,'use:'+i,null)}
    if(skR(s,'soin')&&!(s.off||{}).soin&&s.pp>=skPP(s,'soin')&&c.act){const o=eObj(e);
      const hurtAl=entsIn(c.f,c.rx,c.ry).filter(x=>eSide(x)==='pj'&&eAlive(x)).map(x=>({x,q:eSheet(x)})).filter(z=>z.q&&z.q.pv<derive(z.q).pvMax/2).sort((a,b)=>a.q.pv/derive(a.q).pvMax-b.q.pv/derive(b.q).pvMax);
      if(hurtAl.length){const tx=hurtAl[0].x,tp=eObj(tx),tt=tx[0]==='p'?{k:'pj',n:tx[1]}:{k:'npc',id:tx[1]},rg=skVal('soin','rg',skR(s,'soin'));
        if(!inRg(tp,o,rg)){const pl=planTo(e,tp,c.pm,rg);INREQ=false;if(!await entMove(e,pl.steps,true)){if(S.G.cb===c){advance();changed()}return}INREQ=true}
        if(S.G.cb===c&&options(n,tt).some(x=>x.v==='sk:soin')){doAct(n,'sk:soin',tt);INREQ=false;changed();await sleep(350);const ce=curEnt();if(S.G.cb===c&&ce&&same(ce,e)){advance();changed()}return}}}
  }finally{INREQ=false}
  return aiTurn(e)}
const FOE_NAMES={h:['Bran','Torvin','Aldric','Merek','Osric','Garet','Fenn','Hugo','Corvin','Darius'],f:['Ysolde','Maëlle','Brina','Ilsa','Nessa','Orla','Sigrid','Tamsin','Edda','Runa']};
function spawnFoePJ(lv,sp,f,rx,ry,x,y){const r=pickR(Object.keys(RACES)),sx=Math.random()<.5?'h':'f',img=pickR(PORTRAITS.filter(p=>p.r===r&&p.sx===sx)).id;
  const cc=autoCars(raceTotal(r,lv)[0],sp,lv),c=CARS.map(k=>cc[k]);
  const eq=sp==='dex'?['arc_court','cuir']:sp==='con'?['epee_courte','bouclier',cc.con>=8?'mailles':'cuir']:[cc.for>=8?'epee_longue':'epee_courte','cuir'];
  placeNpc({r,sx,nm:pickR(FOE_NAMES[sx]),img,att:'ennemi',lv,c,sk:[],eq},f,rx,ry,x,y,true);const q=S.G.np[S.G.np.length-1];q.ks=[];return ['n',q.id]}
// objets au sol (petit rond) : po, objet ou clef
function dropAt(f,rx,ry,x,y,k,v,r0){const t=roomTiles(S.D,f,roomOf(f,rx,ry)),used=new Set(S.G.gd.filter(g=>g.f===f&&g.rx===rx&&g.ry===ry).map(g=>g.y*RW+g.x));let best=null;
  for(let r=r0||0;r<5&&!best;r++)for(let dy=-r;dy<=r&&!best;dy++)for(let dx=-r;dx<=r;dx++){const a=x+dx,b=y+dy;if(a<1||b<1||a>=RW-1||b>=RH-1)continue;const i=b*RW+a;if(t[i]===T.FLOOR&&!used.has(i)){best=[a,b];break}}
  best=best||[x,y];S.G.gd.push({id:++S.G.gid,f,rx,ry,x:best[0],y:best[1],k,v})}
// butin d'un ennemi vaincu : 20 % de po, 2 % d'objet de l'étage (table de rareté), et toujours la clef qu'il porte
function lootOf(o,lv){const k=o.f+1;
  if(Math.random()<0.2)dropAt(o.f,o.rx,o.ry,o.x,o.y,'po',1+Math.floor(Math.random()*(2+lv)));
  if(Math.random()<0.02)dropAt(o.f,o.rx,o.ry,o.x,o.y,'it',rollLoot(k));
  for(const id of (o.ks||[])){dropAt(o.f,o.rx,o.ry,o.x,o.y,'key',id);addLog(`${o.s?o.s.nm:mname(o)} lâche la clef ${S.D.items[id].name}.`)}o.ks=[]}
const gdName=g=>g.k==='po'?g.v+' po':g.k==='key'?'clef '+S.D.items[g.v].name:ITEMS[g.v].nom;
const groundNear=p=>S.G.gd.filter(g=>g.f===p.f&&g.rx===p.rx&&g.ry===p.ry&&Math.max(Math.abs(g.x-p.x),Math.abs(g.y-p.y))<=1);
// ramasser : hors combat, une fois les ennemis de la salle vaincus ; en attente tant que la salle est irrésolue
function take(n,g){const p=pjOf(n),s=sh(n),res=isRes(p.f,p.rx,p.ry);if(inCbt(p)||foeAlive(p.f,p.rx,p.ry))return fail('Il reste des ennemis.');
  if(g.k==='it'&&s.bag.length>=bagCap())return fail('Sac plein.');
  S.G.gd=S.G.gd.filter(q=>q!==g);
  if(g.k==='key'){if(!S.G.tk.includes(g.v)){S.G.tk.push(g.v);S.G.inv.k.push(S.D.items[g.v].name)}}
  else if(g.k==='po'){if(res){s.po+=g.v;s.tp=(s.tp||0)+g.v}else{const P=pendOf(p.f,p.rx,p.ry);P.g[n]=(P.g[n]||0)+g.v}}
  else{s.bag.push(g.v);if(!res){const P=pendOf(p.f,p.rx,p.ry);(P.i[n]=P.i[n]||[]).push(g.v)}}
  addLog(`${pname(n)} ramasse ${gdName(g)}${!res&&g.k!=='key'?' (en attente)':''}.`)}
// jeter un objet du sac : hors combat, il tombe aux pieds du personnage
// réinitialiser une fiche (hors combat) : tout est effacé, le joueur garde sa place et recrée son personnage
// réinitialiser une fiche : il faut porter au moins 20 po de valeur (or + équipement + sac), pour éviter de donner son matériel puis de repartir avec 20 po neufs
const sheetWorth=s=>(S.G.solo?0:(s.po|0))+[...Object.values(s.eq||{}),...(S.G.solo?[]:(s.bag||[]))].reduce((a,id)=>a+((ITEMS[id]&&ITEMS[id].prix)|0),0);
function resetSheet(n){const p=pjOf(n),s=S.G.ch[n-1];if(!s)return;if(inCbt(p))return fail('Hors combat seulement.');const nm=s.nm;
  if(s.ok&&sheetWorth(s)<GR.START_PO)return fail(`Réinitialisation refusée : ${nm} doit porter au moins ${GR.START_PO} po de valeur (or et équipement : ${sheetWorth(s)} po).`);
  S.G.ch[n-1]=null;for(const k in S.G.pd){const P=S.G.pd[k];delete P.x[n];delete P.g[n];delete P.i[n]}
  if(S.G.dlg&&S.G.dlg.pj===n)S.G.dlg=null;if(S.G.dv)delete S.G.dv[n];addLog(`La fiche de ${nm||'PJ '+n} est réinitialisée.`)}
// outils du MJ : donner un objet, monter ou descendre un PJ d'un niveau
// outil MJ : objet tiré au hasard à l'étage (« __mag » = forcément magique, « __loot » = butin normal)
function mjPick(id,f){if(id!=='__mag'&&id!=='__loot')return id;let x=rollLoot(f+1),g=0;while(id==='__mag'&&!x.includes('.')&&g++<50)x=rollLoot(f+1);return x}
function mjGive(n,id){const s=sh(n);id=mjPick(id,pjOf(n).f);if(!ITEMS[id]||!s.ok)return fail('Choisis un PJ avec une fiche.');if(s.bag.length>=bagCap())return fail('Sac plein.');s.bag.push(id);addLog(`Le MJ donne ${ITEMS[id].nom} à ${pname(n)}.`)}
function mjLevel(n,d){const s=sh(n);if(!s.ok)return fail('Ce PJ n’a pas de fiche.');
  if(d>0){if(s.lv>=20)return fail('Niveau 20 atteint.');s.lv++;const g=raceGain(s.r,s.lv);s.pc+=g[0];s.pk+=g[1];s.pv+=2;s.xp=0}
  else{if(s.lv<=1)return fail('Déjà au niveau 1.');const g=raceGain(s.r,s.lv);s.lv--;s.pc=Math.max(0,s.pc-g[0]);s.pk=Math.max(0,s.pk-g[1]);s.xp=0;const d2=derive(s);s.pv=Math.min(s.pv,d2.pvMax)}
  addLog(`Le MJ ${d>0?'fait monter':'fait descendre'} ${pname(n)} au niveau ${s.lv}.`)}
function dropItem(n,bi){const p=pjOf(n),s=sh(n),id=s.bag[bi];if(!id)return;if(inCbt(p))return fail('Hors combat seulement.');
  s.bag.splice(bi,1);const P=S.G.pd[rkey(p.f,p.rx,p.ry)];if(P&&P.i[n]){const j=P.i[n].indexOf(id);if(j>=0)P.i[n].splice(j,1)}
  dropAt(p.f,p.rx,p.ry,p.x,p.y,'it',id,1);addLog(`${pname(n)} jette ${ITEMS[id].nom}.`)}
// image d'un gardien : un portrait de PJ tiré de la graine
const guardImg=L=>PORTRAITS[(L.id*13+seedNum(S.D.seed))%PORTRAITS.length].id;
// nouvelle partie (fin de partie) : nouvelle graine, fiches remises à zéro, joueurs conservés
function newRun(seed){const keep=S.G.pj.map(p=>p.peer),auto=S.G.auto;startGame(seed,S.role,auto!==0);
  keep.forEach((peer,i)=>{if(!peer)return;const p=S.G.pj[i];p.peer=peer;if(i)placeNear(p.n,pjOf(1))});changed()}


// ================= moteur réseau et sauvegarde (partagés avec le serveur) =================
let pubT=0,pubWait=false;
function publish(){
  if(!NR||S.role!=='mj'||pubWait)return;pubWait=true;
  setTimeout(()=>{pubWait=false;pubT=Date.now();const st=JSON.parse(JSON.stringify(S.G));const core=()=>{const {ch,mo,cb,ask,rest,np,pd,ws,...c}=st;return JSON.stringify(c).length};
    while(core()>3700&&st.log.length){st.log.shift()}
    NR.presence({role:'mj',st}).catch(()=>{})},Math.max(0,120-(Date.now()-pubT)));
}
let LASTPEERS=[];const GONE={};
function sweepGone(){if(S.role!=='mj'||!S.G)return false;let d=false;const here=new Set(LASTPEERS.map(p=>p.peer));
  for(const pj of S.G.pj){if(!pj.peer||here.has(pj.peer)){delete GONE[pj.n];continue}GONE[pj.n]=GONE[pj.n]||Date.now();
    if(Date.now()-GONE[pj.n]>10000){addLog(`${pname(pj.n)} quitte la partie (joueur déconnecté). Sa fiche est conservée.`);pj.peer=null;pj.off=Date.now()-10000;delete GONE[pj.n];d=true;
      const cur=isCur(pj.n),cb=S.G.cb,j=cb?cb.ord.findIndex(x=>x[0]==='p'&&x[1]===pj.n):-1;if(j>=0){cb.ord.splice(j,1);if(j<cb.i||(cur&&j===cb.i))cb.i--}pj.on=0;delete PATH[pj.n];if(S.G.dlg&&S.G.dlg.pj===pj.n)S.G.dlg=null;if(S.G.ask&&(S.G.ask.a===pj.n||S.G.ask.b===pj.n))S.G.ask=null;
      if(S.G.vote){S.G.vote.yes=S.G.vote.yes.filter(x=>x!==pj.n);S.G.vote.no=S.G.vote.no.filter(x=>x!==pj.n)}
      reassignMercs(pj.n);if(cur)advance()}}return d}
setInterval(()=>{if(sweepGone()){changed();if(LASTPEERS.length)onPeersMJ({peers:LASTPEERS})}},2000);
function onPeersMJ(ch){
  LASTPEERS=ch.peers;let dirty=sweepGone();
  for(const p of ch.peers){
    if(p.sameTab)continue;const pr=p.presence||{};if(pr.role!=='pj')continue;
    let s=+pr.slot;
    // place automatique : la place déjà tenue, sinon celle de cet appareil, sinon la première place libre sans fiche, sinon une place libre
    if(!s){const held=S.G.pj.find(q=>q.peer===p.peer),prev=pr.dev&&S.G.pj.find(q=>q.dev===pr.dev&&!q.mc),
        empty=S.G.pj.find(q=>!q.peer&&!q.mc&&!q.on&&!(S.G.ch[q.n-1]&&S.G.ch[q.n-1].ok)),free=S.G.pj.find(q=>!q.peer&&!q.mc&&!(S.G.ch[q.n-1]&&S.G.ch[q.n-1].ok)&&q.n!==1);
      const pick=held||prev||empty||free;if(!pick)continue;s=pick.n}
    if(!(s>=1&&s<=8))continue;const pj=pjOf(s);if(pj.mc)continue;
    if(pj.peer!==p.peer){
      if(pj.peer){const old=ch.peers.find(q=>q.peer===pj.peer),od=old&&old.presence&&old.presence.dev;
        // le même appareil revient (ancienne connexion fantôme) : il reprend sa place tout de suite
        const num=x=>+String(x).replace(/^c/,''),newer=!old||num(p.peer)>num(pj.peer);
        if(!(pr.dev&&(pj.dev===pr.dev||od===pr.dev)&&newer))continue;delete GONE[s];addLog(`${pname(s)} se reconnecte.`);pj.peer=p.peer;pj.dev=pr.dev;dirty=true;continue}
      pj.peer=p.peer;pj.dev=pr.dev||null;delete pj.off;
      if(!pj.on){placeNear(s,S.G.pj.find(q=>q.on&&q.n!==s)||pjOf(1));const cb=S.G.cb;if(cb&&ON(pj,cb.f,cb.rx,cb.ry)&&!cb.ord.some(x=>x[0]==='p'&&x[1]===s))cb.ord.push(['p',s])}
      addLog(`Un joueur prend PJ ${s}.`);dirty=true}
    const rq=pr.req;if(rq&&typeof rq==='object'&&+rq.n>(SEEN[p.peer]||0)){SEEN[p.peer]=+rq.n;INREQ=true;REQERR=null;try{handleReq(s,rq)}finally{INREQ=false}S.G.ack[s]=[+rq.n,REQERR||''];dirty=true}
  }
  S.netPeers=ch.peers.filter(p=>!p.sameTab&&(p.presence||{}).role==='pj').length;
  if(dirty)changed();else render();
}
// champs ajoutés en V0.9 (valeurs par défaut si le salon n'a pas encore tout transmis)
function fixSheet(q){if(!q)return;if(q.bag)q.bag=q.bag.map(id=>OLD_ITEMS[id]||id).filter(id=>ITEMS[id]);if(q.eq)for(const k in q.eq){const id=OLD_ITEMS[q.eq[k]]||q.eq[k];if(ITEMS[id])q.eq[k]=id;else delete q.eq[k]}if(q.eq&&q.eq.hd){if(!q.eq.ca)q.eq.ca=q.eq.hd;delete q.eq.hd}if(q.sk)for(const id in q.sk)if(!SKILLS[id])delete q.sk[id]}
function fixG(st,old){if((st.v|0)<5){if(st.dif!=null)st.dif++;st.v=5}if(!st.cof)st.cof=[];if(!st.cer)st.cer=[];if(!st.spe)st.spe=[];if(!st.cerR)st.cerR=[];if(!st.cerid)st.cerid=0;if(!st.cofR)st.cofR=[];if(!st.acid)st.acid={};if(!st.cofid)st.cofid=0;if(Array.isArray(st.ch))st.ch.forEach(fixSheet);if(Array.isArray(st.np))st.np.forEach(q=>fixSheet(q.s));for(const [k,v] of [['gd',[]],['pd',{}],['ws',{}],['sr',[]],['dv',{}]])if(st[k]==null)st[k]=old&&old[k]!=null?old[k]:v;if(st.over===undefined)st.over=null;if(!st.gid)st.gid=0;st.gd=st.gd.filter(g=>g.k!=='it'||ITEMS[g.v=OLD_ITEMS[g.v]||g.v]);for(const f in st.ws){const w=st.ws[f];for(const id in w)if(!ITEMS[id])delete w[id]}}
// ================= sauvegarde =================
const KEY='gb_mj_v6';
// pas de sauvegarde automatique de la partie (elle n'était jamais relue et coûtait un enregistrement complet à chaque action)
function save(){}
try{localStorage.removeItem(KEY)}catch(e){}

function say(n,t){t=String(t).replace(/[<>]/g,'').trim().slice(0,20);if(!t||!pjOf(n).on)return;S.G.sid=(S.G.sid||0)+1;S.G.say[n]=[t,S.G.sid];addLog(`${pname(n)} : « ${t} »`);changed()}
// ---- vote de suppression d'une fiche (PJ absent) ----
const connected=()=>S.G.pj.filter(p=>p.peer);
const offFor=p=>p.peer?0:(p.off?Date.now()-p.off:1e9);
const canPropose=n=>{const p=pjOf(n),s=S.G.ch[n-1];return !!(s&&s.ok&&!p.peer&&!p.mc&&S.G.ch.every(c=>c&&c.ok)&&offFor(p)>=120000)};
function proposeFire(m,by){if(!isMerc(m))return;if(S.G.vote)return fail('Un vote est déjà en cours.');
  if(!connected().length){fireMerc(m);return}
  S.G.vote={n:m,k:'fire',yes:[],no:[]};addLog(`${by?pname(by):'Le DJ'} propose de congédier le mercenaire ${pname(m)} (il faut 50 % des joueurs connectés).`);if(by)castVote(by,true)}
function proposeDelete(n,by){if(isMerc(n))return proposeFire(n,by);const p=pjOf(n),s=S.G.ch[n-1];if(!s||!s.ok||p.peer)return fail('Seule la fiche d’un personnage sans joueur connecté peut être supprimée.');
  if(!connected().length){S.G.ch[n-1]=null;p.on=0;addLog(`Fiche de ${s.nm} supprimée (aucun joueur connecté pour voter).`);return changed()}
  if(!canPropose(n))return fail('Vote possible seulement si les 8 places sont prises et que le joueur est absent depuis plus de 2 minutes.');
  if(S.G.vote)return fail('Un vote est déjà en cours.');
  S.G.vote={n,yes:[],no:[]};addLog(`${by?pname(by):'Le DJ'} propose de supprimer la fiche de ${s.nm} (il faut 50 % des joueurs connectés).`);if(by)castVote(by,true);changed()}
function castVote(slot,ok){const v=S.G.vote;if(!v||!pjOf(slot).peer)return;v.yes=v.yes.filter(x=>x!==slot);v.no=v.no.filter(x=>x!==slot);(ok?v.yes:v.no).push(slot);
  const nb=connected().length;
  if(v.k==='fire'){if(v.yes.length*2>=nb){S.G.vote=null;fireMerc(v.n)}else if(v.no.length*2>nb){addLog(`Vote rejeté : ${pname(v.n)} reste dans le groupe.`);S.G.vote=null}else addLog(`Vote : ${v.yes.length} pour, ${v.no.length} contre (sur ${nb} joueurs connectés).`);return}
  if(v.yes.length*2>=nb){const s=S.G.ch[v.n-1];S.G.ch[v.n-1]=null;pjOf(v.n).on=0;addLog(`Vote accepté (${v.yes.length}/${nb}) : la fiche de ${s?s.nm:'PJ '+v.n} est supprimée.`);S.G.vote=null}
  else if(v.no.length*2>nb){addLog(`Vote rejeté : la fiche de ${pname(v.n)} est conservée.`);S.G.vote=null}
  else addLog(`Vote : ${v.yes.length} pour, ${v.no.length} contre (sur ${nb} joueurs connectés).`)}

// opérations sur une fiche (sa fiche ou celle de son mercenaire)
function sheetDo(n,o){const s=sh(n),p=pjOf(n);
  if(o.op==='base')baseSheet(n,o.d);else if(o.op==='alloc'){if(inCbt(p))fail('Hors combat seulement.');else allocCar(s,Array.isArray(o.d)?o.d.map(v=>v|0):null,pname(n))}
  else if(o.op==='preset')presetSheet(n,String(o.id));
  else if(o.op==='skills'){if(inCbt(p))fail('Hors combat seulement.');else learnSkills(s,Array.isArray(o.ids)?o.ids.map(String):null,pname(n))}
  else if(o.op==='equip')equip(n,o.i|0);else if(o.op==='unequip')unequip(n,String(o.sl));else if(o.op==='use'){if(isMerc(n))fail('Le mercenaire boit ses potions tout seul.');else doAct(n,'use:'+(o.i|0),null)}
  else if(o.op==='drop')dropItem(n,o.i|0);else if(o.op==='reset')resetSheet(n);
  else if(o.op==='give'&&S.G.solo)fail('Sac commun : inutile de donner un objet.');
  else if(o.op==='give')giveTo(n,o.to|0,o.i|0);else if(o.op==='takeback')takeBack(n,o.i|0);
  else if(o.op==='pt'&&isMerc(n))s.pt=Math.max(0,Math.min(999,o.v|0));
  else if(o.op==='skoff'&&isMerc(n)&&s.sk[o.id]){s.off=s.off||{};if(o.on)delete s.off[o.id];else s.off[String(o.id)]=1}}
