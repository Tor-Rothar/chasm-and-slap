// Généré par build.py à partir de index.html : ne pas modifier à la main.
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
function addLog(s){S.G.log.push(String(s).slice(0,160));while(S.G.log.length>5)S.G.log.shift()}
function flash(s){note=s;noteT=Date.now();render();setTimeout(render,3200)}

// ================= moteur (MJ, autorité) =================
function startGame(seed,role,auto){
  S.D=genDungeon(seed);const st=S.D.floors[0].start;
  S.G={v:4,seed:S.D.seed,dj:S.dj,pj:SPAWN.map((p,i)=>({n:i+1,on:i===0?1:0,f:0,rx:st.x,ry:st.y,x:p[0],y:p[1],tg:0,ctl:0,peer:null,imm:0})),inv:{k:[],p:[]},op:[],tk:[],dlg:null,log:[],vis:[],res:[],ch:[null,null,null,null,null,null,null,null],mo:[],np:[],ack:{},say:{},sid:0,vote:null,mid:0,cb:null,ask:null,rest:{s:2,l:0,d:0},rev:[],fl:0,gd:[],gid:0,pd:{},ws:{},sr:[],over:null,auto:auto===false?0:1,dif:1,dv:{}};
  VIS=S.D.floors.map(()=>new Set());RES=S.D.floors.map(()=>new Set());PATH={};markVis(pjOf(1));
  S.role=role;S.sel=1;S.follow=1;
  addLog('Le groupe descend l’escalier de pierre. Le Gouffre s’ouvre sous vos pieds.');
  changed();
}
const markVis=p=>VIS[p.f].add(p.ry*FW+p.rx);
// un PJ à terre (ou hors jeu) dont c'est le tour termine automatiquement son tour
function autoEndKO(){const c=S.G.cb;for(let k=0;c&&S.G.cb===c&&k<10;k++){const e=c.ord[c.i];if(!e||e[0]!=='p')return;const s=sh(e[1]);
  if(!(s.ko||!pjOf(e[1]).on))return;addLog(`${pname(e[1])} est ${s.ko?'à terre':'absent'} : fin de tour automatique.`);advance()}}
function changed(){if(!S.G)return;if(isMJ()){checkCombat();autoEndKO();checkDif();checkResolved();S.G.vis=VIS.map(enc);S.G.res=RES.map(enc);save();publish()}render()}
const ON=(p,f,rx,ry)=>p.on&&p.f===f&&p.rx===rx&&p.ry===ry;
const fmt=v=>String(Math.round(v*10)/10).replace('.',',');
const tilesOf=p=>roomTiles(S.D,p.f,roomOf(p.f,p.rx,p.ry));
// corps qui occupent une case : PJ présents + gardiens non passés
function bodies(f,rx,ry,except,exMon,exNpc){const ex=[].concat(except||[]),B=new Set(),room=roomOf(f,rx,ry);
  for(const q of S.G.pj)if(!ex.includes(q.n)&&ON(q,f,rx,ry))B.add(q.y*RW+q.x);
  for(const g of room.guards)if(!opened(S.D.links[g.link]))B.add(g.y*RW+g.x);
  roomTiles(S.D,f,room);for(const id of room.items)if(S.D.items[id].type==='stele'){const q=room.itemPos[id];if(q)B.add(q[1]*RW+q[0])}
  for(const m of S.G.mo)if(m.pv>0&&m.id!==exMon&&m.f===f&&m.rx===rx&&m.ry===ry)B.add(m.y*RW+m.x);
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
    o.pts.shift();PREV[n]=[p.x,p.y];p.x=x;p.y=y;any=true;pickup(n);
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
  if(v===T.DOOR)tryExit(n,{door:p.y===0?'n':p.y===RH-1?'s':p.x===0?'w':'e'});
  else if(v===T.UP||v===T.DOWN)tryExit(n,{stair:v===T.UP?'up':'down'});
  changed();
}
// changement de salle : au moins 50 % des PJ présents dans la salle doivent être dans la porte (ou sur l'escalier)
function tryExit(n,o){
  const p=pjOf(n),{f,rx,ry}=p,grp=S.G.pj.filter(q=>ON(q,f,rx,ry)&&!sh(q.n).ko);
  const cells=o.door?DOOR_TILES[o.door]:STAIR_TILES,isOn=q=>cells.some(([x,y])=>x===q.x&&y===q.y);
  const vot=grp.filter(q=>!q.mc),on=vot.filter(isOn).length,need=Math.ceil(vot.length/2);
  if(on<need){addLog(`PJ ${n} attend ${o.door?'dans la porte':'sur l’escalier'} (${on}/${vot.length} — il en faut ${need}).`);return}
  if(o.stair==='up'&&f===0){addLog('La lumière du jour filtre là-haut… Pas question de remonter maintenant.');return}
  if(!gate(n,linkAt(f,rx,ry,o.door||o.stair)))return;
  let nf=f,nrx=rx,nry=ry,from;
  if(o.door){nrx+=DIRS[o.door][0];nry+=DIRS[o.door][1];from=DOOR_TILES[OPP[o.door]].map(([x,y])=>[x===0?1:x===RW-1?RW-2:x,y===0?1:y===RH-1?RH-2:y])}
  else{nf+=o.stair==='up'?-1:1;from=STAIR_TILES}
  const spots=freeCells(nf,nrx,nry,from);
  grp.sort((a,b)=>isOn(b)-isOn(a));
  const first=!VIS[nf].has(nry*FW+nrx);
  for(const q of grp){delete PATH[q.n];const c=spots.shift()||[15,11];Object.assign(q,{f:nf,rx:nrx,ry:nry,x:c[0],y:c[1]})}
  markVis(p);const nr=roomOf(nf,nrx,nry);roomTiles(S.D,nf,nr);
  const who=grp.length>1?`Le groupe (${grp.length} PJ)`:`PJ ${n}`;
  if(o.stair)addLog(`${who} ${o.stair==='up'?'remonte':'descend'} à l’étage ${nf+1}.`+(o.stair==='down'?' L’air est plus froid.':''));
  else if(first)addLog(`${who} découvre : ${LAYOUTS[nr.layout][0]} (groupe ${gname(nr.g)}).`);
  if(o.stair==='down'&&nf>S.G.fl){S.G.fl=nf;const x=10*(nf+1);for(const q of S.G.pj)if(q.on)addXP(q.n,x);addLog(`Nouvel étage atteint : +${x} XP chacun.`)}
  leaveRoom(f,rx,ry);spawnRoom(nf,nrx,nry,from);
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
  if(t.k==='mon'){const m=monById(t.id|0);return m&&m.pv>0&&m.f===p.f&&m.rx===p.rx&&m.ry===p.ry?[m.x,m.y]:null}
  if(t.k==='npc'){const q=npcById(t.id|0);return q&&q.f===p.f&&q.rx===p.rx&&q.ry===p.ry?[q.x,q.y]:null}
  if(t.k==='stele')return room.items.includes(t.id)?room.itemPos[t.id]:null;
  if(t.k==='pillar')return t.x>=0&&t.y>=0&&t.x<RW&&t.y<RH&&tilesOf(p)[t.y*RW+t.x]===T.PILLAR?[t.x,t.y]:null;
  if(t.k==='guard'){const g=room.guards.find(g=>g.link===t.l&&!opened(S.D.links[g.link]));return g?[g.x,g.y]:null}
  if(t.k==='shop')return isShopRoom(p.f,p.rx,p.ry)?SHOP_POS:null;
  if(t.k==='tav')return isTavRoom(p.f,p.rx,p.ry)?TAV_POS:null;
  if(t.k==='gd'){const g=S.G.gd.find(q=>q.id===t.id);return g&&g.f===p.f&&g.rx===p.rx&&g.ry===p.ry?[g.x,g.y]:null}
  return null}
function canStand(p,x,y,ex){if(x<1||y<1||x>=RW-1||y>=RH-1)return false;return tilesOf(p)[y*RW+x]===T.FLOOR&&!bodies(p.f,p.rx,p.ry,ex).has(y*RW+x)}
function readStele(who,id){const it=S.D.items[id],L=S.D.links[it.link],w=it.pwd||it.text;if(!S.G.sr.includes(id))S.G.sr.push(id);
  if(!S.G.inv.p.some(o=>o.w===w))S.G.inv.p.push({g:gname(L.to),w,t:it.pwd?'pwd':'hint'});
  addLog(`${who} déchiffre une stèle : « ${w} »`)}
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
  else if(rq.a==='step'){if(p.ctl)return;const dx=Math.sign(rq.dx|0),dy=Math.sign(rq.dy|0);if(dx||dy)stepPJ(n,dx,dy)}
  else if(rq.a==='talk'){const L=S.D.links[rq.l|0];if(!L)return;const g=roomOf(p.f,p.rx,p.ry).guards.find(q=>q.link===L.id);if(g)approach(n,g.x,g.y,{guard:L.id})}
  else if(rq.a==='act'&&rq.t&&typeof rq.t==='object'){const t={k:String(rq.t.k),n:rq.t.n|0,id:rq.t.id|0,x:rq.t.x|0,y:rq.t.y|0,l:rq.t.l|0};
    if(rq.v==='go'){const pos=targetPos(p,t);if(pos&&!p.ctl)approach(n,pos[0],pos[1],null)}else doAct(n,String(rq.v),t)}
  else if(rq.a==='self')doAct(n,String(rq.v),null);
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
const {NATURES,SPECS,autoCars,naturesAt,wanderStock,PORTRAITS,ATTITUDES,carCap,CARS,CAR_NAME,RACES,ITEMS,SHOP_BASE,BAG,SKILLS,ppCost,MONSTERS,monStats,defaultMonLevel,newSheet,car,meets,derive,xpNext,die}=GR;
const SHOP_POS=[13,6],TAV_POS=[18,8];
// portraits de PJ pour les PNJ de service (marchands, tavernier), tirés de la graine
const npcImg=(f,rx,ry,k)=>PORTRAITS[(seedNum(S.D.seed+'/'+k+'/'+f+'/'+rx+'/'+ry))%PORTRAITS.length].id;
// salle du tavernier : salle d'arrivée de chaque étage
const isTavRoom=(f,rx,ry)=>{const s=S.D.floors[f].start;return s.x===rx&&s.y===ry};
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
const cheb=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const monById=id=>S.G.mo.find(m=>m.id===id);
const npcById=id=>S.G.np.find(q=>q.id===id);
const pname=n=>{const s=S.G.ch[n-1];return s&&s.ok?s.nm:`PJ ${n}`};
const mname=m=>MONSTERS[m.t].nom+(m.lv>MONSTERS[m.t].lv?' niv. '+m.lv:'');
const price=(n,id)=>{const p=ITEMS[id].prix;return sh(n).sk.negociation?Math.ceil(p*0.9):p};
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
const eDef=e=>{const s=eSheet(e);return s?derive(s).def:monStats(eObj(e).t,eObj(e).lv).def};
const eRg=e=>{const s=eSheet(e);return s?derive(s).rg:(MONSTERS[eObj(e).t].rg||1)};
const eIn=(e,f,rx,ry)=>{const o=eObj(e);return !!o&&o.f===f&&o.rx===rx&&o.ry===ry};
function entsIn(f,rx,ry){const out=[];
  for(const p of S.G.pj)if(ON(p,f,rx,ry))out.push(['p',p.n]);
  for(const m of S.G.mo)if(m.pv>0&&m.f===f&&m.rx===rx&&m.ry===ry)out.push(['m',m.id]);
  for(const q of S.G.np)if(q.f===f&&q.rx===rx&&q.ry===ry)out.push(['n',q.id]);
  return out}
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
// adversaires : les ennemis visent les PJ et alliés (un neutre seulement s'il est désigné comme cible), les alliés visent les ennemis
function opponents(e,list){const sd=eSide(e);
  return list.filter(x=>{if(same(x,e)||!eAlive(x)||eHidden(x))return false;const s2=eSide(x);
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
  while(s.xp>=xpNext(s.lv)){s.xp-=xpNext(s.lv);s.lv++;s.pc+=2;if(!(RACES[s.r]&&RACES[s.r].noSkLv2&&s.lv===2))s.pk+=1;s.pv+=2;
    addLog(`${pname(n)} passe au niveau ${s.lv} ! Points à répartir hors combat.`)}}
function onOpen(L){if(S.G.op.includes(L.id))return;S.G.op.push(L.id);
  const x=5*(L.f+1);for(const p of S.G.pj)if(p.on)addXP(p.n,x);
  if(L.type!=='free')addLog(`Passage vers ${gname(L.to)} ouvert : +${x} XP pour chaque PJ.`)}

// ---- fiche : création en 2 étapes, points fixés pour de bon ----
function baseProblems(o){const m=[];if(!o||!RACES[o.r])m.push('choisis une race');if(!o||!['h','f'].includes(o.sx))m.push('choisis le sexe');
  if(!o||!String(o.nm||'').trim())m.push('donne un nom');if(!o||!PORTRAITS.some(p=>p.id===o.img&&p.r===o.r&&p.sx===o.sx))m.push('choisis un portrait');return m}
function setBase(s,o){const R=RACES[o.r];Object.assign(s,{nm:String(o.nm).replace(/[<>]/g,'').trim().slice(0,16),r:o.r,sx:o.sx,img:o.img,pc:R.pc,pk:R.pk,ok:1});
  const d=derive(s);s.pv=d.pvMax;s.pp=d.ppMax}
function baseSheet(n,o){const s=sh(n);if(s.ok)return fail('Race et nom déjà fixés.');const pb=baseProblems(o);if(pb.length)return fail('Fiche incomplète : '+pb.join(', ')+'.');
  setBase(s,o);addLog(`${s.nm}, ${RACES[s.r].nom.toLowerCase()}, rejoint l’aventure.`);return true}
function allocProblems(s,d){if(!Array.isArray(d)||d.length!==5||d.some(v=>!Number.isInteger(v)||v<0))return 'répartition invalide';
  const sum=d.reduce((a,b)=>a+b,0);if(!sum)return 'aucun point placé';if(sum>s.pc)return `seulement ${s.pc} point(s) disponible(s)`;
  const cap=carCap(s);for(let i=0;i<5;i++)if(s.c[i]+d[i]>cap)return `${CAR_NAME[CARS[i]]} dépasserait ${cap}`;return ''}
function allocCar(s,d,who){const pb=allocProblems(s,d);if(pb)return fail('Points refusés : '+pb+'.');
  const before=derive(s);for(let i=0;i<5;i++)s.c[i]+=d[i];s.pc-=d.reduce((a,b)=>a+b,0);const after=derive(s);
  s.pv+=after.pvMax-before.pvMax;s.pp+=after.ppMax-before.ppMax;if(who)addLog(`${who} fixe ses caractéristiques.`);return true}
function skillProblems(s,ids){if(!Array.isArray(ids)||!ids.length)return 'aucune compétence choisie';if(ids.length>s.pk)return `seulement ${s.pk} point(s) de compétence`;
  for(const id of ids){const K=SKILLS[id];if(!K)return 'compétence inconnue';if(s.sk[id])return K.nom+' déjà connue';if(!meets(s,K.req))return K.nom+' : prérequis non atteints'}
  if(new Set(ids).size!==ids.length)return 'doublon';return ''}
function learnSkills(s,ids,who){const pb=skillProblems(s,ids);if(pb)return fail('Compétences refusées : '+pb+'.');
  for(const id of ids){s.sk[id]=1;s.pk--;if(id==='robustesse')s.pv+=5}if(who)addLog(`${who} apprend : ${ids.map(i=>SKILLS[i].nom).join(', ')}.`);return true}
const slotOf=id=>{const it=ITEMS[id];return it.slot==='main'?'m1':it.slot==='bouclier'?'m2':it.slot==='armure'?'ar':null};
function equip(n,bi){const s=sh(n),id=s.bag[bi],it=ITEMS[id];if(!it)return;if(inCbt(pjOf(n)))return fail('Pas de changement d’équipement en combat.');
  const sl=slotOf(id);if(!sl)return;if(!meets(s,it.req))return fail(`${pname(n)} n’a pas les caractéristiques pour ${it.nom}.`);
  s.bag.splice(bi,1);const back=[];if(s.eq[sl])back.push(s.eq[sl]);
  if(it.h2&&s.eq.m2)back.push(s.eq.m2),delete s.eq.m2;
  if(sl==='m2'&&s.eq.m1&&ITEMS[s.eq.m1].h2)back.push(s.eq.m1),delete s.eq.m1;
  if(s.bag.length+back.length>BAG){s.bag.splice(bi,0,id);return fail('Sac plein.')}
  s.eq[sl]=id;s.bag.push(...back);clampRes(s);addLog(`${pname(n)} équipe : ${it.nom}.`)}
function unequip(n,sl){const s=sh(n);if(!s.eq[sl])return;if(inCbt(pjOf(n)))return fail('Pas de changement d’équipement en combat.');if(s.bag.length>=BAG)return fail('Sac plein.');s.bag.push(s.eq[sl]);delete s.eq[sl];clampRes(s)}
function clampRes(s){const d=derive(s);s.pv=Math.min(s.pv,d.pvMax);s.pp=Math.min(s.pp,d.ppMax)}
function useItem(n,bi){const s=sh(n),id=s.bag[bi],it=ITEMS[id],p=pjOf(n);if(!it||it.slot!=='sac'||s.ko)return;
  if(inCbt(p)){if(!isCur(n))return fail('Ce n’est pas ton tour.');if(!S.G.cb.bon)return fail('Action bonus déjà utilisée.');S.G.cb.bon=0}
  const d=derive(s);s.bag.splice(bi,1);
  if(it.pv){s.pv=Math.min(d.pvMax,s.pv+it.pv);addLog(`${pname(n)} boit une potion de soin (+${it.pv} PV).`)}
  if(it.pp){s.pp=Math.min(d.ppMax,s.pp+it.pp);addLog(`${pname(n)} boit une potion d’énergie (+${it.pp} PP).`)}
  if(it.resu){s.pv=Math.max(s.pv,Math.ceil(d.pvMax*it.resu));addLog(`${pname(n)} boit ${it.nom.toLowerCase()} (PV ${s.pv}/${d.pvMax}).`)}}
// donner une potion à un personnage à terre (au contact ; action bonus en combat)
function giveItem(n,bi,E2){const s=sh(n),id=s.bag[bi],it=ITEMS[id],qs=eSheet(E2);if(!it||!qs||!qs.ko)return fail('Personne à relever.');
  if(inCbt(pjOf(n))){if(!isCur(n))return fail('Ce n’est pas ton tour.');if(!S.G.cb.bon)return fail('Action bonus déjà utilisée.');S.G.cb.bon=0}
  const d=derive(qs);s.bag.splice(bi,1);qs.ko=0;qs.pv=it.resu?Math.ceil(d.pvMax*it.resu):Math.min(d.pvMax,it.pv||1);
  addLog(`${pname(n)} fait boire ${it.nom.toLowerCase()} à ${eName(E2)}, qui se relève (PV ${qs.pv}/${d.pvMax}).`)}

// ---- repos ----
function restBlock(){if(S.G.cb)return 'impossible en combat';for(const p of S.G.pj)if(p.on&&hostileHere(p.f,p.rx,p.ry))return 'impossible : une créature hostile est dans une salle du groupe';return ''}
function rest(kind){const why=restBlock();if(why)return fail('Repos '+why+'.');const R=S.G.rest;
  if(kind==='s'&&R.s<1)return fail('Plus de repos courts : il faut un repos long.');
  const all=[...S.G.pj.filter(p=>p.on).map(p=>sh(p.n)),...S.G.np.filter(q=>q.att==='allie').map(q=>q.s)];
  for(const s of all){if(!s.ok)continue;const d=derive(s);
    if(kind==='s'){s.pv=Math.min(d.pvMax,s.pv+Math.ceil(d.pvMax/2));s.pp=Math.min(d.ppMax,s.pp+Math.ceil(d.ppMax/2))}else{s.pv=d.pvMax;s.pp=d.ppMax}
    if(s.pv>0)s.ko=0}
  if(kind==='s'){R.s--;addLog(`Repos court : +50 % PV et PP. Repos courts restants : ${R.s}.`)}
  else{R.l++;R.s=2;R.d=0;addLog(`Repos long n°${R.l} : PV et PP au maximum. Le fond du Gouffre s’en souviendra…`)}}

// ---- shop ----
function stockOf(d){if(d.shop!=='wander')return null;const p=pjOf(d.pj);if(!S.G.ws[p.f])S.G.ws[p.f]=wanderStock(p.f+1,Math.random);return S.G.ws[p.f]}
function openShop(n){if(S.G.dlg)return fail('Une interaction est déjà en cours.');const p=pjOf(n),k=isShopRoom(p.f,p.rx,p.ry);S.G.dlg={pj:n,shop:k||'base'};stockOf(S.G.dlg);addLog(`${pname(n)} salue le marchand${k==='wander'?' ambulant':''}.`)}
function buy(n,id){const d=S.G.dlg,s=sh(n);if(!d||!d.shop||d.pj!==n||!ITEMS[id])return;const st=stockOf(d);
  if(st?!(st[id]>0):!SHOP_BASE.includes(id))return fail('Plus en stock.');const pr=price(n,id);
  if(s.po<pr)return fail('Pas assez d’or.');if(s.bag.length>=BAG)return fail('Sac plein.');
  s.po-=pr;s.bag.push(id);if(st){st[id]--;if(!st[id])delete st[id]}addLog(`${pname(n)} achète ${ITEMS[id].nom} (${pr} po).`);
  const sl=slotOf(id);if(sl&&!s.eq[sl]&&meets(s,ITEMS[id].req)&&!(sl==='m2'&&s.eq.m1&&ITEMS[s.eq.m1].h2)&&!(ITEMS[id].h2&&s.eq.m2))equip(n,s.bag.length-1)}
function sell(n,from,key){const d=S.G.dlg,s=sh(n);if(!d||!d.shop||d.pj!==n)return;let id;
  if(from==='bag'){id=s.bag[key|0];if(!id)return;s.bag.splice(key|0,1)}else{id=s.eq[key];if(!id)return;delete s.eq[key];clampRes(s)}
  const g=Math.floor(ITEMS[id].prix/2);s.po+=g;addLog(`${pname(n)} vend ${ITEMS[id].nom} (${g} po).`)}

// ---- portée et ligne de vue ----
function los(t,x0,y0,x1,y1){let dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1,e=dx+dy,x=x0,y=y0;
  while(!(x===x1&&y===y1)){const e2=2*e;if(e2>=dy){e+=dy;x+=sx}if(e2<=dx){e+=dx;y+=sy}if(x===x1&&y===y1)break;const v=t[y*RW+x];if(v===T.WALL||v===T.PILLAR)return false}return true}
const inRange=(p,pos,rg)=>{const d=cheb(p,{x:pos[0],y:pos[1]});return d<=rg&&(d<=1||los(tilesOf(p),p.x,p.y,pos[0],pos[1]))};

// ---- attaque générique ----
function attack(A,B,o={}){
  const sA=eSheet(A),sB=eSheet(B),oB=eObj(B);let hit,nd,dB;
  if(sA){const d=derive(sA);hit=d.hit+(o.hit||0)+(o.useInt?d.I-d.D:0);nd=o.dice||d.d;dB=o.useInt?Math.floor(d.I/2)+d.intB:d.dmgB;if(sA.bf.hid)delete sA.bf.hid}
  else{const ms=monStats(eObj(A).t,eObj(A).lv);hit=ms.hit;nd=ms.d;dB=ms.db}
  if(o.auto&&oB&&oB.calm>0){oB.calm=0;addLog(`${eName(B)} se réveille.`)}
  const calmed=oB&&oB.calm>0,shotInMelee=!o.spell&&!o.aoo&&eRg(A)>1&&meleeFoes(A).length>0;let r=die(20);
  if(calmed&&!shotInMelee){const r2=die(20);r=Math.max(r,r2);addLog(`${eName(B)}, surpris dans sa torpeur, se réveille (avantage : ${r}).`)}
  else if(shotInMelee&&!calmed){const r2=die(20);r=Math.min(r,r2);addLog(`${eName(A)} tire au contact d’un ennemi (désavantage : ${r}).`)}
  if(calmed)oB.calm=0;
  const crit=!o.spell&&r===20,pen=sB&&sB.bf.par?3:0,def=eDef(B),tag=o.aoo?' (opportunité)':'';
  if(!o.auto&&!o.spell&&!crit&&r+hit-pen<def){addLog(`${eName(A)}${tag} rate ${eName(B)} (${r}+${hit-pen} contre ${def}).`);return}
  let dmg=o.flat!=null?o.flat:die(nd)+(crit?die(nd):0)+dB;dmg=Math.max(1,dmg+(o.extra||0));
  addLog(`${eName(A)}${tag} ${o.verb||'frappe'} ${eName(B)}${crit?' — CRITIQUE':''} : ${dmg} dégâts.`);
  hurt(B,dmg,A);
}
function hurt(B,dmg,A){const oB=eObj(B);
  if(B[0]==='m'){oB.pv-=dmg;if(oB.pv<=0){addLog(`${mname(oB)} est vaincu !`);const ms=monStats(oB.t,oB.lv);
      shareXP(oB.f,oB.rx,oB.ry,ms.xp,mname(oB));lootOf(oB,oB.lv)}return}
  const s=eSheet(B);s.pv=Math.max(0,s.pv-dmg);
  if(B[0]==='n'&&oB.att==='neutre'&&A&&eSide(A)==='pj'){oB.att='ennemi';addLog(`${s.nm} devient hostile !`)}
  if(s.pv<=0&&!s.ko){s.ko=1;addLog(`${eName(B)} est à terre !`);if(B[0]==='p'){S.G.rest.d++;delete PATH[B[1]]}
    if(B[0]==='n'&&oB.att==='ennemi'){shareXP(oB.f,oB.rx,oB.ry,10*s.lv,s.nm);lootOf(oB,s.lv)}}}
// attaque d'opportunité : quand X quitte le contact d'un adversaire (sauf désengagement)
// ennemis au contact d'une entité (pour la règle du tir au contact)
// un tireur qui commence son tour au contact d'un ennemi garde le désavantage tout le tour, même s'il s'éloigne
const startedInMelee=X=>{const c=S.G.cb,e=c&&c.ord[c.i];return !!(c&&c.mel&&e&&same(e,X))};
const meleeFoes=X=>{const o=eObj(X);if(!o)return [];return opponents(X,entsIn(o.f,o.rx,o.ry)).filter(Y=>eActive(Y)&&cheb(eObj(Y),o)===1)};
function aooFor(X,nx,ny,dis){const c=S.G.cb,o=eObj(X);if(!c||!inCbt(o)||dis)return true;
  for(const Y of entsIn(c.f,c.rx,c.ry).filter(Y=>!same(Y,X)&&opponents(Y,[X]).length)){
    if(!eActive(Y)||c.aoo.includes(Y.join(''))||eRg(Y)>1)continue;const oy=eObj(Y);
    if(cheb(oy,o)===1&&cheb(oy,{x:nx,y:ny})>1){c.aoo.push(Y.join(''));attack(Y,X,{aoo:1});if(!eAlive(X))return false}}
  return true}
const aooOnPJStep=(n,nx,ny)=>aooFor(['p',n],nx,ny,S.G.cb&&S.G.cb.dis);

// ---- combat ----
function checkCombat(){if(S.G.cb)return;
  for(const p of S.G.pj){if(!p.on)continue;const e=['p',p.n];if(!eAlive(e)||eHidden(e))continue;
    if(hostileHere(p.f,p.rx,p.ry)){startCombat(p.f,p.rx,p.ry);return}}}
function initOf(e){const s=eSheet(e);return die(10)+(s?car(s,'dex'):monStats(eObj(e).t,eObj(e).lv).dex)}
function startCombat(f,rx,ry){
  const ord=entsIn(f,rx,ry).filter(e=>eSide(e)!=='neutre').map(e=>[e[0],e[1],initOf(e)]);
  for(const p of pjsIn(f,rx,ry)){delete PATH[p.n];if(S.G.dlg&&S.G.dlg.pj===p.n)S.G.dlg=null}
  ord.sort((a,b)=>b[2]-a[2]);
  S.G.cb={f,rx,ry,ord:ord.map(e=>[e[0],e[1]]),i:-1,rd:1,pm:0,act:0,bon:0,dis:0,chg:0,aoo:[],xp:0};
  addLog('Combat ! Ordre : '+ord.map(e=>eName(e)).join(', ')+'.');advance();
}
function endCombat(win){const c=S.G.cb;if(!c)return;const here=pjsIn(c.f,c.rx,c.ry);
  for(const e of entsIn(c.f,c.rx,c.ry)){const s=eSheet(e);if(s){delete s.bf.par;delete s.bf.bou;delete s.bf.ben}}
  if(win){addLog(`Victoire !${objDone(c.f,c.rx,c.ry)?'':' L’XP reste en attente : terminez les objectifs de la salle.'}`);
    // fin du combat : les PJ, mercenaires et PNJ alliés à terre se relèvent avec 1 PV
    const up=[];for(const e of entsIn(c.f,c.rx,c.ry)){if(e[0]==='m'||eSide(e)!=='pj')continue;const q=eSheet(e);if(q&&q.ok!==0&&q.ko){q.ko=0;q.pv=1;up.push(eName(e))}}
    if(up.length)addLog(`${up.join(', ')} se relève${up.length>1?'nt':''} avec 1 PV.`)}
  else{addLog('Tout le groupe est à terre… Fin de partie.');S.G.over={fl:S.G.fl+1,at:Date.now()}}
  S.G.cb=null}
function tickBuffs(s){for(const k of ['par','bou','ben'])if(s.bf[k]>0){s.bf[k]--;if(!s.bf[k])delete s.bf[k]}}
function advance(){const c=S.G.cb;if(!c)return;
  if(!hostileHere(c.f,c.rx,c.ry))return endCombat(true);
  if(!pjsIn(c.f,c.rx,c.ry).some(p=>!sh(p.n).ko))return endCombat(false);
  for(let k=0;k<c.ord.length*2+2;k++){
    c.i++;if(c.i>=c.ord.length){c.i=0;c.rd++;c.aoo=[]}
    const e=c.ord[c.i];if(!eIn(e,c.f,c.rx,c.ry)||!eAlive(e)||(e[0]==='p'&&!pjOf(e[1]).on))continue;const o=eObj(e),s=eSheet(e);c.mel=meleeFoes(e).length>0;
    if(o.calm>0){o.calm--;if(!o.calm)addLog(`${eName(e)} sort de sa torpeur.`);continue}
    if(e[0]==='n'&&eSide(e)==='neutre')continue;
    if(e[0]==='p'&&!sh(e[1]).ok)continue;
    if(s)tickBuffs(s);
    if(e[0]==='p'&&isMerc(e[1])){Object.assign(c,{pm:derive(s).pm,act:1,bon:1,dis:0,chg:0});const tok=c.rd+':'+c.i;c.tok=tok;setTimeout(()=>{if(S.G.cb===c&&c.tok===tok)aiMerc(e)},550);return}
    if(e[0]==='p'){Object.assign(c,{pm:derive(s).pm,act:1,bon:1,dis:0,chg:0});addLog(`Tour ${c.rd} : à ${pname(e[1])} de jouer.`);return}
    Object.assign(c,{pm:s?derive(s).pm:monStats(o.t,o.lv).pm,act:1,bon:0,dis:0});const tok=c.rd+':'+c.i;c.tok=tok;
    setTimeout(()=>{if(S.G.cb===c&&c.tok===tok)aiTurn(e)},550);return}
  endCombat(true);
}
function stepCost(path,from){let c=0,x=from.x,y=from.y;return path.map(([a,b])=>{c+=(a!==x&&b!==y)?1.5:1;x=a;y=b;return c})}
function bodiesFor(e){const o=eObj(e);return bodies(o.f,o.rx,o.ry,e[0]==='p'?[e[1]]:[],e[0]==='m'?e[1]:null,e[0]==='n'?e[1]:null)}
function planTo(e,target,pm,rg){
  const o=eObj(e),t=roomTiles(S.D,o.f,roomOf(o.f,o.rx,o.ry)),B=bodiesFor(e);let best=null;rg=rg||1;
  const ok=(x,y)=>cheb({x,y},target)<=rg&&(rg<=1||cheb({x,y},target)<=1||los(t,x,y,target.x,target.y));
  if(ok(o.x,o.y))return {steps:[],reach:true,cost:0};
  const cand=[];for(let y=Math.max(1,target.y-rg);y<=Math.min(RH-2,target.y+rg);y++)for(let x=Math.max(1,target.x-rg);x<=Math.min(RW-2,target.x+rg);x++)if(ok(x,y)&&!(x===target.x&&y===target.y))cand.push([x,y]);
  for(const [x,y] of cand){const r=findPath(t,o.x,o.y,x,y,B);if(r&&(!best||r.cost<best.cost))best=r}
  if(!best)return {steps:[],reach:false,cost:99};
  const cs=stepCost(best.path,o);let k=0;while(k<cs.length&&cs[k]<=pm)k++;
  return {steps:best.path.slice(0,k),reach:k===best.path.length,cost:best.cost}}
async function entMove(e,steps,aoo){const c=S.G.cb,o=eObj(e);
  for(const [x,y] of steps){if(S.G.cb!==c)return false;if(!aooFor(e,x,y,!aoo)){changed();return false}o.x=x;o.y=y;changed();await sleep(150)}
  return true}
// tireurs (arme ou attaque à distance) : se placer à la portée maximale de la cible ;
// au contact d'un ennemi, 1d6 : 1-2 attaque au contact (désavantage), 3-4 désengagement et éloignement maximal,
// 5-6 recule jusqu'à sa portée en subissant les attaques d'opportunité, puis tire
function reachCells(e,pm){const o=eObj(e),t=tilesOf(o),cm=GB.costMap(t,o.x,o.y,bodiesFor(e),pm),out=[{x:o.x,y:o.y,c:0}];
  for(let i=0;i<cm.length;i++)if(cm[i]>0&&cm[i]<=pm&&t[i]===T.FLOOR)out.push({x:i%RW,y:(i/RW)|0,c:cm[i]});return out}
function pathTo(e,x,y){const o=eObj(e);if(o.x===x&&o.y===y)return [];const r=findPath(tilesOf(o),o.x,o.y,x,y,bodiesFor(e));return r?r.path:[]}
async function aiRanged(e,c,o,pm,rg,tg){
  const P=x=>eObj(x),tl=tilesOf(o),low=a=>a.slice().sort((a,b)=>eDef(a)-eDef(b))[0];
  const sight=(x,y,tp)=>cheb({x,y},tp)<=rg&&los(tl,x,y,tp.x,tp.y),safe=q=>tg.every(x=>cheb(P(x),q)>=2);
  const kite=tp=>{let best=null;for(const q of reachCells(e,pm)){if(!sight(q.x,q.y,tp)||!safe(q))continue;const sc=cheb(q,tp)*10-q.c;if(!best||sc>best.sc)best={...q,sc}}return best};
  const contact=tg.filter(x=>cheb(P(x),o)===1);let target=null,mode='tir',aoo=true,ok=true;
  if(contact.length){const r=die(6);
    if(r<=2){mode='contact';target=low(contact)}
    else if(r<=4){mode='fuite';aoo=false;addLog(`${eName(e)} se désengage et prend ses distances.`)}
    else{mode='recul';addLog(`${eName(e)} recule pour tirer, quitte à encaisser des coups.`)}}
  if(mode==='fuite'){let best=null;for(const q of reachCells(e,pm)){const m=Math.min(...tg.map(x=>cheb(P(x),q))),sc=m*10-q.c;if(!best||sc>best.sc)best={...q,sc}}
    if(best)ok=await entMove(e,pathTo(e,best.x,best.y),false)}
  else{
    if(!target){const marked=eSide(e)==='foe'?tg.find(x=>P(x).tg):null;
      const cand=tg.map(x=>({x,k:kite(P(x))})).filter(z=>z.k);
      target=marked&&cand.some(z=>same(z.x,marked))?marked:cand.length?low(cand.map(z=>z.x)):(marked||tg.slice().sort((a,b)=>cheb(P(a),o)-cheb(P(b),o))[0])}
    const tp=P(target);
    if(mode!=='contact'){const k=kite(tp);
      if(k){if(k.x!==o.x||k.y!==o.y)ok=await entMove(e,pathTo(e,k.x,k.y),aoo)}
      else if(!sight(o.x,o.y,tp)){const pl=planTo(e,tp,pm,rg);ok=await entMove(e,pl.steps,aoo)}}
    if(ok&&S.G.cb===c&&eAlive(e)&&eAlive(target)&&cheb(tp,o)<=rg&&los(tilesOf(o),o.x,o.y,tp.x,tp.y))attack(e,target,{verb:'touche à distance'})}
  if(S.G.cb!==c)return;
  changed();await sleep(350);const ce=curEnt();if(S.G.cb===c&&ce&&same(ce,e)){advance();changed()}}
// comportement commun aux créatures, ennemis et alliés
async function aiTurn(e){
  const c=S.G.cb;if(!c||!eAlive(e)){advance();return changed()}
  const o=eObj(e),pm=c.pm,rg=eRg(e),here=entsIn(c.f,c.rx,c.ry),tg=opponents(e,here);
  if(!tg.length){advance();return changed()}
  if(rg>1)return aiRanged(e,c,o,pm,rg,tg);
  const P=x=>eObj(x),low=a=>a.slice().sort((a,b)=>eDef(a)-eDef(b))[0],reach=x=>planTo(e,P(x),pm,rg).reach;
  const contact=tg.filter(x=>cheb(P(x),o)===1);let target=null,attackIt=true,aoo=true;
  const marked=eSide(e)==='foe'?tg.find(x=>P(x).tg):null;
  if(marked&&(cheb(P(marked),o)<=rg&&(rg<=1||los(tilesOf(o),o.x,o.y,P(marked).x,P(marked).y))||reach(marked)))target=marked;
  else if(rg>1){const inR=tg.filter(x=>cheb(P(x),o)<=rg&&los(tilesOf(o),o.x,o.y,P(x).x,P(x).y));target=inR.length?low(inR):(tg.filter(reach).length?low(tg.filter(reach)):tg.slice().sort((a,b)=>cheb(P(a),o)-cheb(P(b),o))[0])}
  else if(contact.length){const w=low(contact),far=tg.filter(x=>!contact.some(y=>same(x,y))&&eDef(x)<=eDef(w)-5&&reach(x));
    if(far.length){const r=die(6),f2=low(far);
      if(r<=2)target=w;else if(r<=4){target=f2;attackIt=false;aoo=false;addLog(`${eName(e)} se désengage vers ${eName(f2)}.`)}else{target=f2;addLog(`${eName(e)} fonce sur ${eName(f2)} sans se soucier des coups.`)}}
    else target=w}
  else{const r2=tg.filter(reach);target=r2.length?low(r2):tg.slice().sort((a,b)=>cheb(P(a),o)-cheb(P(b),o))[0]}
  const tp=P(target),inR=()=>cheb(tp,o)<=rg&&(rg<=1||cheb(tp,o)<=1||los(tilesOf(o),o.x,o.y,tp.x,tp.y));
  if(!inR()){const pl=planTo(e,tp,pm,rg);if(!await entMove(e,pl.steps,aoo)){if(S.G.cb===c){advance();changed()}return}}
  if(S.G.cb!==c)return;
  if(attackIt&&eAlive(e)&&eAlive(target)&&inR())attack(e,target,{verb:rg>1?'touche à distance':'frappe'});
  changed();await sleep(350);const ce=curEnt();if(S.G.cb===c&&ce&&same(ce,e)){advance();changed()}
}
// ---- actions des PJ ----
function selfOptions(n){const p=pjOf(n),s=sh(n);if(!p||!p.on||s.ko||!s.ok)return [];const out=[],c=S.G.cb,fight=inCbt(p);
  if(fight){if(!isCur(n))return [];
    if(c.act)out.push({v:'dash',label:'+5 PM (action)'},{v:'dis',label:'Désengagement (action)'});
    for(const id of ['parade','charge','benediction']){if(!s.sk[id])continue;const cst=ppCost(id);if(s.pp<cst)continue;
      if(id==='benediction'&&!c.act)continue;if(id==='charge'&&c.chg)continue;
      out.push({v:'sk:'+id,label:`${SKILLS[id].nom} (${cst} PP${id==='benediction'?', action':''})`})}
    s.bag.forEach((id,i)=>{if(ITEMS[id].slot==='sac'&&c.bon)out.push({v:'use:'+i,label:`${ITEMS[id].nom} (action bonus)`})});
    out.push({v:'end',label:'Fin du tour'});
  }else{
    for(const id of ['detection','perception','discretion']){if(!s.sk[id])continue;const cst=ppCost(id);if(s.pp>=cst)out.push({v:'sk:'+id,label:`${SKILLS[id].nom} (${cst} PP)`})}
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
    const mf=dv.rg>1?meleeFoes(['p',n]):[],mustMelee=mf.length>0&&d!==1;
    if(fight&&act){if(inRange(p,pos,dv.rg)&&!mustMelee)out.push({v:'attack',label:`Attaquer (${dv.wName})${mf.length?' — désavantage':''}`});
      for(const id in s.sk){const K=SKILLS[id];if(K.k!=='attaque')continue;const cst=ppCost(id),rg=K.rg||(id==='coup_puissant'?1:dv.rg);
        if(s.pp>=cst&&inRange(p,pos,rg))out.push({v:'sk:'+id,label:`${K.nom}${cst?' ('+cst+' PP)':''}`})}
      if(d===1)out.push({v:'push',label:'Pousser (test FOR)'})}
    if(!fight&&(!eActive(T2)||eSide(T2)==='neutre'))out.push({v:'wake',label:eSide(T2)==='neutre'?'Attaquer (il devient hostile)':'Attaquer (déclenche le combat)'});
  }
  if(t.k==='pj'||(t.k==='npc'&&eSide(T2)==='pj')){const ts=eSheet(T2),self=t.k==='pj'&&t.n===n;
    if(!self&&d===1&&act){const dx=pos[0]-p.x,dy=pos[1]-p.y,ex=t.k==='pj'?[n,t.n]:[n];
      if(canStand(p,pos[0]+dx,pos[1]+dy,ex))out.push({v:'push',label:'Pousser'});
      if(canStand(p,p.x-dx,p.y-dy,ex))out.push({v:'pull',label:'Tirer'});
      out.push({v:'swap',label:'Échanger les places'});
      if(ts.ko)out.push({v:'aid',label:`Aide (SAG, DD ${10+S.G.rest.d})`})}
    if(!self&&d<=1&&ts.ko&&(!fight||(isCur(n)&&c.bon)))s.bag.forEach((id,i)=>{const it=ITEMS[id];if(it.pv||it.resu)out.push({v:'give:'+i,label:`Donner : ${it.nom}`})});
    for(const id of ['soin','bouclier_arcanique']){const K=SKILLS[id];if(!s.sk[id]||d>K.rg||s.pp<ppCost(id))continue;
      if(fight?act:!!K.expl)out.push({v:'sk:'+id,label:`${K.nom} (${ppCost(id)} PP)`})}
  }
  if(t.k==='stele'&&d===1)out.push({v:'read',label:'Déchiffrer la stèle'});
  if(t.k==='pillar'&&d===1)out.push({v:'search',label:'Fouiller le pilier'});
  if(t.k==='guard'&&d===1&&!fight)out.push({v:'talk',label:'Parler'});
  if(t.k==='shop'&&d===1&&!fight)out.push({v:'shop',label:'Commercer'});
  if(t.k==='tav'&&d===1&&!fight&&!p.mc)out.push({v:'hire',label:freeSlot()?'Engager un mercenaire (gratuit)':'Engager un mercenaire (aucune place libre)'});
  if(t.k==='gd'&&d<=1&&!fight&&!foeAlive(p.f,p.rx,p.ry))out.push({v:'take1',label:'Ramasser'});
  return out}
function useAct(n){const c=S.G.cb;if(c&&inCbt(pjOf(n))){if(!isCur(n)||!c.act)return fail('Action déjà utilisée ce tour.');c.act=0}return true}
const tgtEnt=t=>t.k==='mon'?['m',t.id]:t.k==='npc'?['n',t.id]:['p',t.n];
function forcedOK(n,t){const E2=tgtEnt(t),s2=eSheet(E2);
  const a=car(sh(n),'for')+die(10),b=(s2?car(s2,'con'):4+2*eObj(E2).lv)+die(10);
  addLog(`Test de force : ${a} contre ${b} — ${a>=b?'réussi':'raté'}.`);return a>=b}
function doForced(n,v,t){const p=pjOf(n),E2=tgtEnt(t),q=eObj(E2);const dx=q.x-p.x,dy=q.y-p.y;
  delete PATH[n];if(t.k==='pj')delete PATH[q.n];const ex=t.k==='pj'?[n,q.n]:[n];
  if(v==='push'){if(!canStand(p,q.x+dx,q.y+dy,ex))return fail('Pas de place derrière la cible.');q.x+=dx;q.y+=dy;addLog(`${pname(n)} pousse ${eName(E2)}.`)}
  else if(v==='pull'){const ox=p.x,oy=p.y;p.x-=dx;p.y-=dy;q.x=ox;q.y=oy;addLog(`${pname(n)} tire ${eName(E2)} vers lui.`)}
  else{[p.x,q.x]=[q.x,p.x];[p.y,q.y]=[q.y,p.y];addLog(`${pname(n)} échange sa place avec ${eName(E2)}.`)}
  pickup(n);if(t.k==='pj')pickup(q.n)}
function resolveAsk(ok){const a=S.G.ask;if(!a)return;S.G.ask=null;const t={k:'pj',n:a.b};
  if(ok){addLog(`${pname(a.b)} se laisse faire.`);doForced(a.a,a.v,t)}else{addLog(`${pname(a.b)} résiste.`);if(forcedOK(a.a,t))doForced(a.a,a.v,t)}changed()}
function doAct(n,v,t){
  const p=pjOf(n),s=sh(n);
  if(!s.ok){fail('Crée d’abord ton personnage (bouton Fiche).');return changed()}
  if(t){if(!options(n,t).some(o=>o.v===v)){fail('Action impossible d’ici.');return changed()}}
  else if(!selfOptions(n).some(o=>o.v===v)){fail('Action impossible maintenant.');return changed()}
  const c=S.G.cb,W=car(s,'sag'),E2=t&&['mon','npc','pj'].includes(t.k)?tgtEnt(t):null;
  if(v==='push'||v==='pull'||v==='swap'){if(!useAct(n))return changed();
    if(t.k==='pj'){const q=pjOf(t.n),qs=sh(t.n);if(qs.ko||!q.peer||q.ctl)doForced(n,v,t);else{S.G.ask={a:n,b:t.n,v};addLog(`${pname(n)} veut ${v==='push'?'pousser':v==='pull'?'tirer':'échanger avec'} ${pname(t.n)}…`)}}
    else if(t.k==='npc'&&eSide(E2)==='pj')doForced(n,v,t);
    else if(forcedOK(n,t))doForced(n,v,t)}
  else if(v==='aid'){if(!useAct(n))return changed();const qs=eSheet(E2),r=die(20)+W,dd=10+S.G.rest.d;
    if(r>=dd){qs.ko=0;qs.pv=Math.max(1,qs.pv);addLog(`${pname(n)} relève ${eName(E2)} (${r} contre ${dd}).`)}else addLog(`${pname(n)} n’arrive pas à relever ${eName(E2)} (${r} contre ${dd}).`)}
  else if(v==='attack'){useAct(n);attack(['p',n],E2)}
  else if(v==='wake'){const o=eObj(E2);o.calm=0;delete s.bf.hid;if(E2[0]==='n'&&o.att==='neutre'){o.att='ennemi';addLog(`${eName(E2)} devient hostile !`)}else addLog(`${pname(n)} attaque ${eName(E2)} !`)}
  else if(v==='read')readStele(pname(n),t.id);
  else if(v==='search'){const room=roomOf(p.f,p.rx,p.ry),lv=room.lever,L=lv&&S.D.links[lv.link];
    if(lv&&PILLARS6[lv.p][0]===t.x&&PILLARS6[lv.p][1]===t.y){if(opened(L))addLog('Le levier caché a déjà été actionné.');
      else{addLog(`${pname(n)} trouve un levier caché dans le pilier et l’abaisse. Au loin, une grille se lève.`);onOpen(L)}}
    else addLog(`${pname(n)} fouille le pilier : rien.`)}
  else if(v==='talk')gate(n,S.D.links[t.l]);
  else if(v==='shop')openShop(n);
  else if(v==='dash'){useAct(n);c.pm+=5;addLog(`${pname(n)} se précipite (+5 PM).`)}
  else if(v==='dis'){useAct(n);c.dis=1;addLog(`${pname(n)} se désengage : pas d’attaque d’opportunité ce tour.`)}
  else if(v==='end'){addLog(`${pname(n)} termine son tour.`);advance()}
  else if(v.startsWith('use:'))useItem(n,+v.slice(4));
  else if(v.startsWith('give:'))giveItem(n,+v.slice(5),E2);
  else if(v==='hire')hireMerc(n);
  else if(v==='take'){for(const g of groundNear(p))take(n,g)}
  else if(v==='take1'){const g=S.G.gd.find(q=>q.id===t.id);if(g)take(n,g)}
  else if(v.startsWith('sk:')){const id=v.slice(3),K=SKILLS[id],cst=ppCost(id);if(!K||!s.sk[id]||s.pp<cst)return;
    const fightNow=inCbt(p),needAct=fightNow&&!['parade','charge'].includes(id);if(needAct&&!useAct(n))return changed();s.pp-=cst;if(id!=='discretion')delete s.bf.hid;
    const dur=Math.max(1,Math.floor(W/2)),A=['p',n];
    if(id==='coup_puissant')attack(A,E2,{extra:Math.floor(car(s,'for')/2),verb:'assène un coup puissant à'});
    else if(id==='frappe_precise')attack(A,E2,{hit:3,verb:'porte une frappe précise à'});
    else if(id==='trait_magique')attack(A,E2,{auto:1,spell:1,flat:Math.max(1,Math.floor(car(s,'int')/4))+derive(s).intB,verb:'lance un trait magique sur'});
    else if(id==='trait_feu')attack(A,E2,{useInt:1,dice:6,verb:'embrase',spell:1});
    else if(id==='apaisement'){const o=eObj(E2),lv=E2[0]==='m'?o.lv:o.s.lv,r=die(20)+W;if(r>=10+lv){o.calm=Math.max(1,Math.floor(W/4));addLog(`${pname(n)} apaise ${eName(E2)} pour ${o.calm} tour(s).`)}else addLog(`${eName(E2)} ne se laisse pas apaiser (${r} contre ${10+lv}).`)}
    else if(id==='soin'){const qs=eSheet(E2),dq=derive(qs),h=2+Math.floor(W/2);qs.pv=Math.min(dq.pvMax,qs.pv+h);if(qs.ko&&qs.pv>0)qs.ko=0;addLog(`${pname(n)} soigne ${eName(E2)} (+${h} PV).`)}
    else if(id==='bouclier_arcanique'){eSheet(E2).bf.bou=dur;addLog(`${pname(n)} protège ${eName(E2)} : +2 en Défense pendant ${dur} tour(s).`)}
    else if(id==='benediction'){for(const e of entsIn(p.f,p.rx,p.ry))if(eSide(e)==='pj'&&eSheet(e))eSheet(e).bf.ben=dur;addLog(`${pname(n)} bénit le groupe : +2 au toucher pendant ${dur} tour(s).`)}
    else if(id==='parade'){s.bf.par=dur;addLog(`${pname(n)} se met en garde : −3 au toucher des coups reçus pendant ${dur} tour(s).`)}
    else if(id==='charge'){c.pm+=3;c.chg=1;addLog(`${pname(n)} charge (+3 PM).`)}
    else if(id==='detection'){const room=roomOf(p.f,p.rx,p.ry),k=`${p.f},${p.rx},${p.ry}`;if(!S.G.rev.includes(k))S.G.rev.push(k);
      addLog(room.lever&&!opened(S.D.links[room.lever.link])?`${pname(n)} sent un mécanisme dans l’un des piliers… il apparaît maintenant.`:`${pname(n)} ne détecte rien de caché ici.`)}
    else if(id==='perception'){const f=S.D.floors[p.f],seen=[];
      for(const o of f.rooms){const dd=Math.abs(o.x-p.rx)+Math.abs(o.y-p.ry);if(!dd||dd>2)continue;const its=o.items.filter(i=>S.D.items[i].type==='stele'||!S.G.tk.includes(i));
        if(its.length){const dir=(o.y<p.ry?'nord':o.y>p.ry?'sud':'')+(o.x<p.rx?'-ouest':o.x>p.rx?'-est':'');seen.push(`${its.length} objet(s) au ${dir.replace(/^-/,'')} (${dd} salle${dd>1?'s':''})`)}}
      addLog(seen.length?`${pname(n)} perçoit : ${seen.join(' ; ')}.`:`${pname(n)} ne perçoit rien d’intéressant alentour.`)}
    else if(id==='discretion'){s.bf.hid=1;addLog(`${pname(n)} se fond dans l’ombre.`)}}
  changed();
}
// discrétion : à l'entrée dans une salle occupée, jet contre le DD de chaque créature hostile
function stealthCheck(n){const s=sh(n),p=pjOf(n);if(!s.bf.hid)return;let any=false;
  for(const e of entsIn(p.f,p.rx,p.ry)){if(eSide(e)!=='foe'||!eActive(e))continue;any=true;const o=eObj(e),dd=e[0]==='m'?monStats(o.t,o.lv).dd:10+o.s.lv,r=die(20)+car(s,'dex');
    if(r<dd){delete s.bf.hid;addLog(`${eName(e)} repère ${pname(n)} (${r} contre ${dd}) !`);return}}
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
  S.G.mo.push({id:++S.G.mid,t,lv,f,rx,ry,x,y,pv:ms.pv,mx:ms.pv,calm:0});addLog(`Le MJ place : ${MONSTERS[t].nom} niveau ${lv}.`);
  const c=S.G.cb;if(c&&c.f===f&&c.rx===rx&&c.ry===ry)c.ord.push(['m',S.G.mid]);changed()}
function removeMon(id){const m=monById(id);if(m&&m.ks&&m.ks.length){for(const k of m.ks)dropAt(m.f,m.rx,m.ry,m.x,m.y,'key',k);m.ks=[]}S.G.mo=S.G.mo.filter(m=>m.id!==id);dropFromOrder(['m',id]);changed()}
function dropFromOrder(e){const c=S.G.cb;if(!c)return;const k=c.ord.findIndex(x=>same(x,e));if(k>=0){c.ord.splice(k,1);if(k<=c.i)c.i--}}
function placeNpc(d,f,rx,ry,x,y,quiet){if(d.att==='ennemi'){setRes(f,rx,ry,false);pendOf(f,rx,ry).c=1}const s=newSheet();s.lv=Math.max(1,Math.min(20,d.lv|0||1));setBase(s,d);
  s.pc=0;s.pk=0;s.c=d.c.slice();for(const id of d.sk)s.sk[id]=1;for(const id of (d.eq||[])){const sl=slotOf(id);if(sl)s.eq[sl]=id}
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
  S.G.gd=S.G.gd.filter(g=>!(g.f===f&&g.rx===rx&&g.ry===ry));if(isRes(f,rx,ry))return;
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
  const D=difOf(),k=f+1,pjs=pjsIn(f,rx,ry),budget=Math.max(1,Math.round(pjs.reduce((a,p)=>a+(sh(p.n).ok?sh(p.n).lv:1),0)*1.5*D.k));
  const nats=naturesAt(k),foePJ=!nats.length||Math.random()<0.15,nat=foePJ?null:pickR(nats),lo=Math.max(1,k-2)+D.lv,hi=k+D.lv;
  const lvs=[];let left=budget;while(lvs.length<10&&(left>0||!lvs.length)){const lv=lo+Math.floor(Math.random()*(hi-lo+1));lvs.push(lv);left-=lv}
  const t=roomTiles(S.D,f,roomOf(f,rx,ry)),B=bodies(f,rx,ry,[]),seen=reach8(t,from,new Set()),cells=[];
  for(let y=2;y<RH-2;y++)for(let x=2;x<RW-2;x++){const i=y*RW+x;if(t[i]!==T.FLOOR||B.has(i)||!seen[i])continue;cells.push([x,y,Math.min(...from.map(([a,b])=>Math.max(Math.abs(a-x),Math.abs(b-y))))])}
  cells.sort((a,b)=>b[2]-a[2]);const pool=cells.slice(0,Math.max(lvs.length*3,Math.ceil(cells.length*0.4)));const ids=[];
  for(const lv of lvs){if(!pool.length)break;const [x,y]=pool.splice(Math.floor(Math.random()*pool.length),1)[0],sp=pickR(SPECS);
    if(foePJ)ids.push(spawnFoePJ(lv,sp,f,rx,ry,x,y));
    else{const tt=nat+'_'+sp,ms=monStats(tt,lv);S.G.mo.push({id:++S.G.mid,t:tt,lv,f,rx,ry,x,y,pv:ms.pv,mx:ms.pv,calm:0,ks:[]});ids.push(['m',S.G.mid])}}
  if(!ids.length)return;
  keys.forEach((id,i)=>{const o=eObj(ids[i%ids.length]);(o.ks=o.ks||[]).push(id)});
  setRes(f,rx,ry,false);pendOf(f,rx,ry).c=1;
  addLog(foePJ?`Des aventuriers hostiles vous attendent ici (${ids.length}) !`:`${ids.length>1?ids.length+' créatures':'Une créature'} (${NATURES[nat].nom.toLowerCase()}) surgi${ids.length>1?'ssent':'t'} !`+(keys.length?' L’une d’elles porte une clef.':''))}
// difficulté : coefficient du budget de créatures et bonus de niveau ; change si 100 % des PJ actifs la choisissent, hors combat
const DIFS=[{nom:'Facile',k:0.7,lv:0},{nom:'Normal',k:1,lv:0},{nom:'Difficile',k:1.4,lv:1},{nom:'Cauchemar',k:1.8,lv:2}];
const difOf=()=>DIFS[S.G.dif==null?1:S.G.dif];
const activePJ=()=>S.G.pj.filter(p=>p.on&&!p.mc&&sh(p.n).ok);
function voteDif(n,v){if(!(v>=0&&v<DIFS.length))return;S.G.dv=S.G.dv||{};S.G.dv[n]=v;addLog(`${pname(n)} vote pour la difficulté « ${DIFS[v].nom} ».`);checkDif()}
function checkDif(){const dv=S.G.dv;if(!dv||S.G.cb)return;const act=activePJ();if(!act.length)return;const v=dv[act[0].n];
  if(v==null||!act.every(p=>dv[p.n]===v))return;S.G.dv={};if((S.G.dif==null?1:S.G.dif)===v)return;S.G.dif=v;addLog(`Difficulté du donjon : ${DIFS[v].nom} (tous les joueurs actifs sont d’accord).`)}
// ================= mercenaires =================
// un mercenaire occupe une place de joueur (pj.mc = place de son propriétaire). Il compte pour l'XP et la difficulté,
// pas pour les votes ni pour la règle des 50 % aux portes. Il joue seul en combat et ne se déplace pas de lui-même hors combat.
const isMerc=n=>!!(pjOf(n)&&pjOf(n).mc);
const freeSlot=()=>S.G.pj.find(p=>!p.on&&!p.peer&&!p.mc&&!(S.G.ch[p.n-1]&&S.G.ch[p.n-1].ok));
function hireMerc(n){const q=freeSlot();if(!q)return fail('Aucune place libre pour un mercenaire (8 places prises).');
  const s=newSheet();s.po=0;s.bag=['epee_courte','arc_court'];s.pt=0;s.off={};S.G.ch[q.n-1]=s;q.mc=n;q.peer=null;q.tg=0;q.ctl=0;placeNear(q.n,pjOf(n));
  addLog(`${pname(n)} engage un mercenaire (place PJ ${q.n}). Ouvre sa fiche en le touchant pour le créer.`)}
function fireMerc(m){const q=pjOf(m),nm=pname(m);S.G.ch[m-1]=null;q.on=0;q.mc=0;delete PATH[m];
  const c=S.G.cb;if(c){const j=c.ord.findIndex(x=>x[0]==='p'&&x[1]===m);if(j>=0){const cur=j===c.i;c.ord.splice(j,1);if(j<c.i||cur)c.i--;if(cur)advance()}}
  addLog(`Le mercenaire ${nm} est congédié.`)}
// le propriétaire se déconnecte : ses mercenaires passent aux ordres d'un autre PJ connecté
function reassignMercs(n){const to=S.G.pj.find(q=>q.peer&&!q.mc&&q.n!==n);for(const q of S.G.pj)if(q.mc===n&&to){q.mc=to.n;addLog(`${pname(q.n)} passe aux ordres de ${pname(to.n)}.`)}}
function giveTo(n,m,i){const s=sh(n),id=s.bag[i];if(pjOf(m).mc!==n)return fail('Ce n’est pas ton mercenaire.');if(!id)return;if(inCbt(pjOf(n)))return fail('Hors combat seulement.');
  const t=sh(m);if(t.bag.length>=BAG)return fail('Le sac du mercenaire est plein.');s.bag.splice(i,1);t.bag.push(id);addLog(`${pname(n)} donne ${ITEMS[id].nom} à ${pname(m)}.`)}
function takeBack(m,i){const o=pjOf(m).mc,t=sh(m),id=t.bag[i];if(!o||!id)return;if(inCbt(pjOf(m)))return fail('Hors combat seulement.');const s=sh(o);
  if(s.bag.length>=BAG)return fail('Ton sac est plein.');t.bag.splice(i,1);s.bag.push(id);addLog(`${pname(o)} reprend ${ITEMS[id].nom} à ${pname(m)}.`)}
// tour d'un mercenaire : potion sous le seuil de PV, soin d'un allié debout sous la moitié de ses PV, sinon combat comme les créatures
async function aiMerc(e){const c=S.G.cb,n=e[1],s=sh(n);if(!c||!eAlive(e)){advance();return changed()}
  INREQ=true;try{
    if(s.pt>0&&s.pv<=s.pt&&c.bon){const i=s.bag.findIndex(id=>ITEMS[id].pv);if(i>=0)doAct(n,'use:'+i,null)}
    if(s.sk.soin&&!(s.off||{}).soin&&s.pp>=ppCost('soin')&&c.act){const o=eObj(e);
      const hurtAl=entsIn(c.f,c.rx,c.ry).filter(x=>eSide(x)==='pj'&&eAlive(x)).map(x=>({x,q:eSheet(x)})).filter(z=>z.q&&z.q.pv<derive(z.q).pvMax/2).sort((a,b)=>a.q.pv/derive(a.q).pvMax-b.q.pv/derive(b.q).pvMax);
      if(hurtAl.length){const tx=hurtAl[0].x,tp=eObj(tx),tt=tx[0]==='p'?{k:'pj',n:tx[1]}:{k:'npc',id:tx[1]},rg=SKILLS.soin.rg||2;
        if(cheb(tp,o)>rg){const pl=planTo(e,tp,c.pm,rg);INREQ=false;if(!await entMove(e,pl.steps,true)){if(S.G.cb===c){advance();changed()}return}INREQ=true}
        if(S.G.cb===c&&options(n,tt).some(x=>x.v==='sk:soin')){doAct(n,'sk:soin',tt);INREQ=false;changed();await sleep(350);const ce=curEnt();if(S.G.cb===c&&ce&&same(ce,e)){advance();changed()}return}}}
  }finally{INREQ=false}
  return aiTurn(e)}
const FOE_NAMES={h:['Bran','Torvin','Aldric','Merek','Osric','Garet','Fenn','Hugo','Corvin','Darius'],f:['Ysolde','Maëlle','Brina','Ilsa','Nessa','Orla','Sigrid','Tamsin','Edda','Runa']};
function spawnFoePJ(lv,sp,f,rx,ry,x,y){const r=pickR(Object.keys(RACES)),sx=Math.random()<.5?'h':'f',img=pickR(PORTRAITS.filter(p=>p.r===r&&p.sx===sx)).id;
  const cc=autoCars(RACES[r].pc+2*(lv-1),sp,lv),c=CARS.map(k=>cc[k]);
  const eq=sp==='dex'?['arc_court','cuir']:sp==='con'?['epee_courte','bouclier',cc.con>=8?'mailles':'cuir']:[cc.for>=8?'epee_longue':'epee_courte','cuir'];
  placeNpc({r,sx,nm:pickR(FOE_NAMES[sx]),img,att:'ennemi',lv,c,sk:[],eq},f,rx,ry,x,y,true);const q=S.G.np[S.G.np.length-1];q.ks=[];return ['n',q.id]}
// objets au sol (petit rond) : po, objet ou clef
function dropAt(f,rx,ry,x,y,k,v,r0){const t=roomTiles(S.D,f,roomOf(f,rx,ry)),used=new Set(S.G.gd.filter(g=>g.f===f&&g.rx===rx&&g.ry===ry).map(g=>g.y*RW+g.x));let best=null;
  for(let r=r0||0;r<5&&!best;r++)for(let dy=-r;dy<=r&&!best;dy++)for(let dx=-r;dx<=r;dx++){const a=x+dx,b=y+dy;if(a<1||b<1||a>=RW-1||b>=RH-1)continue;const i=b*RW+a;if(t[i]===T.FLOOR&&!used.has(i)){best=[a,b];break}}
  best=best||[x,y];S.G.gd.push({id:++S.G.gid,f,rx,ry,x:best[0],y:best[1],k,v})}
// butin d'un ennemi vaincu : 20 % de po, 2 % d'objet de l'étage, et toujours la clef qu'il porte
function lootOf(o,lv){const k=o.f+1;
  if(Math.random()<0.2)dropAt(o.f,o.rx,o.ry,o.x,o.y,'po',1+Math.floor(Math.random()*(2+lv)));
  if(Math.random()<0.02){const pool=Object.keys(ITEMS).filter(id=>ITEMS[id].t<=k);dropAt(o.f,o.rx,o.ry,o.x,o.y,'it',pickR(pool))}
  for(const id of (o.ks||[])){dropAt(o.f,o.rx,o.ry,o.x,o.y,'key',id);addLog(`${o.s?o.s.nm:mname(o)} lâche la clef ${S.D.items[id].name}.`)}o.ks=[]}
const gdName=g=>g.k==='po'?g.v+' po':g.k==='key'?'clef '+S.D.items[g.v].name:ITEMS[g.v].nom;
const groundNear=p=>S.G.gd.filter(g=>g.f===p.f&&g.rx===p.rx&&g.ry===p.ry&&Math.max(Math.abs(g.x-p.x),Math.abs(g.y-p.y))<=1);
// ramasser : hors combat, une fois les ennemis de la salle vaincus ; en attente tant que la salle est irrésolue
function take(n,g){const p=pjOf(n),s=sh(n),res=isRes(p.f,p.rx,p.ry);if(inCbt(p)||foeAlive(p.f,p.rx,p.ry))return fail('Il reste des ennemis.');
  if(g.k==='it'&&s.bag.length>=BAG)return fail('Sac plein.');
  S.G.gd=S.G.gd.filter(q=>q!==g);
  if(g.k==='key'){if(!S.G.tk.includes(g.v)){S.G.tk.push(g.v);S.G.inv.k.push(S.D.items[g.v].name)}}
  else if(g.k==='po'){if(res){s.po+=g.v;s.tp=(s.tp||0)+g.v}else{const P=pendOf(p.f,p.rx,p.ry);P.g[n]=(P.g[n]||0)+g.v}}
  else{s.bag.push(g.v);if(!res){const P=pendOf(p.f,p.rx,p.ry);(P.i[n]=P.i[n]||[]).push(g.v)}}
  addLog(`${pname(n)} ramasse ${gdName(g)}${!res&&g.k!=='key'?' (en attente)':''}.`)}
// jeter un objet du sac : hors combat, il tombe aux pieds du personnage
// réinitialiser une fiche (hors combat) : tout est effacé, le joueur garde sa place et recrée son personnage
function resetSheet(n){const p=pjOf(n),s=S.G.ch[n-1];if(!s)return;if(inCbt(p))return fail('Hors combat seulement.');const nm=s.nm;
  S.G.ch[n-1]=null;for(const k in S.G.pd){const P=S.G.pd[k];delete P.x[n];delete P.g[n];delete P.i[n]}
  if(S.G.dlg&&S.G.dlg.pj===n)S.G.dlg=null;if(S.G.dv)delete S.G.dv[n];addLog(`La fiche de ${nm||'PJ '+n} est réinitialisée.`)}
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
    const s=+pr.slot;if(!(s>=1&&s<=8))continue;const pj=pjOf(s);if(pj.mc)continue;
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
function fixG(st,old){for(const [k,v] of [['gd',[]],['pd',{}],['ws',{}],['sr',[]],['dv',{}]])if(st[k]==null)st[k]=old&&old[k]!=null?old[k]:v;if(st.over===undefined)st.over=null;if(!st.gid)st.gid=0}
// ================= sauvegarde =================
const KEY='gb_mj_v6';
function save(){if(S.role==='pj')return;try{localStorage.setItem(KEY,JSON.stringify({G:S.G,role:S.role,code:S.code}))}catch(e){}}
function loadSaved(){try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}}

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
  else if(o.op==='skills'){if(inCbt(p))fail('Hors combat seulement.');else learnSkills(s,Array.isArray(o.ids)?o.ids.map(String):null,pname(n))}
  else if(o.op==='equip')equip(n,o.i|0);else if(o.op==='unequip')unequip(n,String(o.sl));else if(o.op==='use'){if(isMerc(n))fail('Le mercenaire boit ses potions tout seul.');else doAct(n,'use:'+(o.i|0),null)}
  else if(o.op==='drop')dropItem(n,o.i|0);else if(o.op==='reset')resetSheet(n);
  else if(o.op==='give')giveTo(n,o.to|0,o.i|0);else if(o.op==='takeback')takeBack(n,o.i|0);
  else if(o.op==='pt'&&isMerc(n))s.pt=Math.max(0,Math.min(999,o.v|0));
  else if(o.op==='skoff'&&isMerc(n)&&s.sk[o.id]){s.off=s.off||{};if(o.on)delete s.off[o.id];else s.off[String(o.id)]=1}}
