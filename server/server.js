// Gouffre et Baffe — serveur de jeu (Render gratuit, Node 20+, aucune dépendance)
// Le serveur fait foi : il fait tourner le même moteur que la page (engine.js, extrait de index.html),
// une instance isolée par table (n° de DJ + code). Les joueurs envoient leurs demandes, le serveur
// renvoie seulement les parties de l'état qui ont changé. Sauvegarde facultative dans un dépôt GitHub privé.
'use strict';
const http=require('http'),crypto=require('crypto'),fs=require('fs'),path=require('path'),vm=require('vm');
const PORT=+process.env.PORT||10000;
const GH_TOKEN=process.env.GH_TOKEN||'',GH_REPO=process.env.GH_REPO||'',GH_BRANCH=process.env.GH_BRANCH||'main';
const MAX_TABLES=12,IDLE_MS=15*60*1000,SAVE_MS=60*1000;
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const SRC={rules:read('rules.js'),gen:read('gen.js'),engine:read('engine.js')};
const log=(...a)=>console.log(new Date().toISOString().slice(11,19),...a);

// ------------------------------------------------------------ sauvegarde GitHub (facultative)
const ghOn=!!(GH_TOKEN&&GH_REPO);
const GH_H={Authorization:'Bearer '+GH_TOKEN,Accept:'application/vnd.github+json','User-Agent':'gouffre-et-baffe','X-GitHub-Api-Version':'2022-11-28'};
const ghURL=f=>`https://api.github.com/repos/${GH_REPO}/contents/${f}`;
async function ghGet(f){if(!ghOn)return null;const r=await fetch(ghURL(f)+'?ref='+GH_BRANCH,{headers:GH_H});if(r.status===404)return null;
  if(!r.ok)throw new Error('GitHub '+r.status);const j=await r.json();return {sha:j.sha,text:Buffer.from(j.content,'base64').toString('utf8')}}
async function ghPut(f,text,sha){if(!ghOn)return null;
  const body={message:'sauvegarde '+f,content:Buffer.from(text,'utf8').toString('base64'),branch:GH_BRANCH};if(sha)body.sha=sha;
  let r=await fetch(ghURL(f),{method:'PUT',headers:GH_H,body:JSON.stringify(body)});
  if(r.status===409||r.status===422){const cur=await ghGet(f);if(cur)body.sha=cur.sha;r=await fetch(ghURL(f),{method:'PUT',headers:GH_H,body:JSON.stringify(body)})}
  if(!r.ok)throw new Error('GitHub '+r.status);const j=await r.json();return j.content&&j.content.sha}
const saveFile=(dj,code)=>`saves/${dj}-${code}.json`;

// ------------------------------------------------------------ tables (une instance du moteur chacune)
const tables=new Map();
const PRE='function render(){}function ui(){}\n';
const POST=`
function __restore(G){S.G=G;fixG(S.G);S.D=genDungeon(G.seed);VIS=G.vis.map(dec);RES=S.D.floors.map((_,i)=>dec((G.res||[])[i]||''));S.role='mj';S.G.pj.forEach(p=>{p.peer=null});changed()}
`;
function makeTable(dj,code){
  const timers=new Set(),T={dj,code,conns:new Map(),last:{},lastSt:null,dirty:false,sha:null,empty:Date.now(),timers};
  const wrap=f=>()=>{try{f()}catch(e){console.error('table',dj,e)}};
  const ctx={console,structuredClone,performance,
    setTimeout:(f,ms)=>{const t=setTimeout(()=>{timers.delete(t);wrap(f)()},ms);timers.add(t);return t},clearTimeout:t=>{clearTimeout(t);timers.delete(t)},
    setInterval:(f,ms)=>{const t=setInterval(wrap(f),ms);timers.add(t);return t},clearInterval:t=>{clearInterval(t);timers.delete(t)},
    localStorage:{getItem:()=>null,setItem(){}},document:{getElementById:()=>null},
    btoa:s=>Buffer.from(s,'binary').toString('base64'),atob:s=>Buffer.from(s,'base64').toString('binary')};
  ctx.window=ctx;ctx.globalThis=ctx;vm.createContext(ctx);
  vm.runInContext(SRC.rules,ctx,{filename:'rules.js'});vm.runInContext(SRC.gen,ctx,{filename:'gen.js'});
  vm.runInContext(PRE+SRC.engine+POST,ctx,{filename:'engine.js'});
  ctx.__pub=st=>broadcast(T,st);
  vm.runInContext(`S.dj=${JSON.stringify(dj)};S.code=${JSON.stringify(code)};S.role='mj';NR={label:'serveur',presence:p=>{__pub(p.st);return Promise.resolve()},leave:()=>Promise.resolve()};`,ctx);
  T.ctx=ctx;T.run=src=>vm.runInContext(src,ctx);
  return T}
function disposeTable(T){for(const t of T.timers){clearTimeout(t);clearInterval(t)}tables.delete(T.dj+'-'+T.code);log('table fermée',T.dj)}
// diffusion : on n'envoie à chaque joueur que les clefs de l'état qui ont changé pour lui
function broadcast(T,st){T.lastSt=st;T.dirty=true;const str={};for(const k in st)str[k]=JSON.stringify(st[k]);
  for(const c of T.conns.values())sendState(c,str)}
function sendState(c,str){const d={};let n=0;for(const k in str)if(c.sent[k]!==str[k]){d[k]=str[k];c.sent[k]=str[k];n++}
  if(!n)return;c.send('{"t":"st","d":{'+Object.entries(d).map(([k,v])=>JSON.stringify(k)+':'+v).join(',')+'}}')}
function peersChanged(T){const peers=[...T.conns.values()].filter(c=>c.pres).map(c=>({peer:c.id,presence:c.pres}));
  T.ctx.__peers={peers,joined:[],left:[],updated:[]};T.run('onPeersMJ(__peers)')}
async function saveTable(T){if(!ghOn||!T.dirty||!T.ctx)return;T.dirty=false;
  try{const G=T.run('JSON.stringify({G:S.G,dj:S.dj,code:S.code,at:Date.now()})');T.sha=await ghPut(saveFile(T.dj,T.code),G,T.sha)||T.sha;log('sauvegardé',T.dj)}
  catch(e){T.dirty=true;log('échec sauvegarde',T.dj,e.message)}}
async function loadTable(dj,code){if(!ghOn)return null;try{const f=await ghGet(saveFile(dj,code));if(!f)return null;
  const sv=JSON.parse(f.text);const T=makeTable(dj,code);T.sha=f.sha;T.ctx.__G=sv.G;T.run('__restore(__G)');tables.set(dj+'-'+code,T);log('table rechargée',dj);return T}
  catch(e){log('échec chargement',dj,e.message);return null}}
setInterval(()=>{for(const T of tables.values()){saveTable(T);
  if(!T.conns.size&&Date.now()-T.empty>IDLE_MS){saveTable(T).finally(()=>disposeTable(T))}}},SAVE_MS);

// ------------------------------------------------------------ messages des joueurs
const cleanCode=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]/g,'').slice(0,16);
const SEED_RE=/^[a-z]{3,9}[0-9]{1,3}$/;
let nextId=1;
async function onMessage(c,txt){let m;try{m=JSON.parse(txt)}catch(e){return}if(!m||typeof m!=='object')return;
  if(m.t==='create'||m.t==='join'){if(c.T)return;const code=cleanCode(m.code);if(code.length<3)return c.err('Code d’accès trop court (3 caractères au moins).');
    let T;
    if(m.t==='create'){const seed=String(m.seed||'').toLowerCase();if(!SEED_RE.test(seed))return c.err('Graine invalide : un mot de 3 à 9 lettres suivi de 1 à 3 chiffres.');
      if(tables.size>=MAX_TABLES)return c.err('Le serveur est plein, réessaie plus tard.');
      let dj;do{dj=String(1000+Math.floor(Math.random()*9000))}while([...tables.keys()].some(k=>k.startsWith(dj+'-')));
      T=makeTable(dj,code);T.ctx.__seed=seed;T.run('startGame(__seed,"mj",true)');tables.set(dj+'-'+code,T);log('table créée',dj,seed)}
    else{const dj=String(m.dj||'').replace(/\D/g,'').slice(0,6);T=tables.get(dj+'-'+code)||await loadTable(dj,code);
      if(!T)return c.err('Aucune partie pour ce n° de DJ et ce code.')}
    if(c.closed)return;
    if(m.id&&typeof m.id==='string'&&/^c\d+$/.test(m.id)&&![...T.conns.values()].some(x=>x.id===m.id))c.id=m.id;
    c.T=T;T.conns.set(c.id,c);c.send(JSON.stringify({t:'hello',id:c.id,dj:T.dj}));
    const st=T.lastSt||JSON.parse(T.run('JSON.stringify(S.G)'));const str={};for(const k in st)str[k]=JSON.stringify(st[k]);sendState(c,str);return}
  if(m.t==='pr'&&c.T&&m.p&&typeof m.p==='object'){c.pres=m.p;peersChanged(c.T)}}

// ------------------------------------------------------------ WebSocket (RFC 6455, minimal)
function wsAccept(req,sock){
  const key=req.headers['sec-websocket-key'];if(!key)return sock.destroy();
  const acc=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+acc+'\r\n\r\n');sock.setNoDelay(true);
  const frame=(op,p)=>{let h;if(p.length<126)h=Buffer.from([0x80|op,p.length]);else if(p.length<65536){h=Buffer.alloc(4);h[0]=0x80|op;h[1]=126;h.writeUInt16BE(p.length,2)}
    else{h=Buffer.alloc(10);h[0]=0x80|op;h[1]=127;h.writeBigUInt64BE(BigInt(p.length),2)}return Buffer.concat([h,p])};
  const c={id:'c'+(nextId++),sent:{},alive:true,closed:false,pres:null,T:null,
    send:txt=>{if(!sock.destroyed)sock.write(frame(1,Buffer.from(txt,'utf8')))},
    err:m=>{c.send(JSON.stringify({t:'err',m}))},ping:()=>{if(!sock.destroyed)sock.write(frame(9,Buffer.alloc(0)))},
    close:()=>{if(!sock.destroyed){try{sock.write(frame(8,Buffer.alloc(0)))}catch(e){}sock.end()}}};
  let buf=Buffer.alloc(0),frag=[];
  sock.on('data',d=>{buf=Buffer.concat([buf,d]);
    for(;;){if(buf.length<2)return;const fin=buf[0]&0x80,op=buf[0]&15,masked=buf[1]&0x80;let len=buf[1]&127,o=2;
      if(len===126){if(buf.length<4)return;len=buf.readUInt16BE(2);o=4}else if(len===127){if(buf.length<10)return;len=Number(buf.readBigUInt64BE(2));o=10}
      if(len>65536)return sock.destroy();const mk=masked?buf.subarray(o,o+4):null;if(masked)o+=4;if(buf.length<o+len)return;
      const p=Buffer.from(buf.subarray(o,o+len));if(mk)for(let i=0;i<p.length;i++)p[i]^=mk[i&3];buf=buf.subarray(o+len);
      if(op===8){c.close();return}if(op===9){sock.write(frame(10,p));continue}if(op===10){c.alive=true;continue}
      if(op===1||op===0){frag.push(p);if(fin){const txt=Buffer.concat(frag).toString('utf8');frag=[];onMessage(c,txt).catch(e=>console.error(e))}}}});
  const gone=()=>{if(c.closed)return;c.closed=true;const T=c.T;if(T){T.conns.delete(c.id);if(!T.conns.size)T.empty=Date.now();try{peersChanged(T)}catch(e){console.error(e)}}};
  sock.on('close',gone);sock.on('error',()=>{gone();sock.destroy()});
  c.hb=setInterval(()=>{if(sock.destroyed)return clearInterval(c.hb);if(!c.alive){sock.destroy();return}c.alive=false;c.ping()},25000);
}

// ------------------------------------------------------------ HTTP : réveil, état, WebSocket
const server=http.createServer((req,res)=>{
  const h={'Access-Control-Allow-Origin':'*','Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'};
  if(req.url.startsWith('/ping')){res.writeHead(200,h);return res.end('ok')}
  if(req.url==='/'||req.url.startsWith('/etat')){res.writeHead(200,h);return res.end(`Gouffre et Baffe — serveur en ligne.\nTables ouvertes : ${tables.size}\nSauvegarde GitHub : ${ghOn?'active ('+GH_REPO+')':'inactive'}\n`)}
  res.writeHead(404,h);res.end('introuvable')});
server.on('upgrade',(req,sock)=>{if(!req.url.startsWith('/ws'))return sock.destroy();wsAccept(req,sock)});
server.listen(PORT,()=>log(`Gouffre et Baffe : serveur prêt sur le port ${PORT} · sauvegarde GitHub ${ghOn?'active':'inactive'}`));
for(const sig of ['SIGTERM','SIGINT'])process.on(sig,async()=>{log('arrêt : sauvegarde des tables');await Promise.all([...tables.values()].map(saveTable));process.exit(0)});
