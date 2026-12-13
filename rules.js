// Gouffre et Baffe — règles des personnages, objets, compétences et créatures (pur, sans DOM)
(function(root){
const CARS=['for','dex','int','sag','con'],CAR_NAME={for:'Force',dex:'Dextérité',int:'Intelligence',sag:'Sagesse',con:'Constitution'};
// une seule règle pour tous (PJ, PNJ, créatures) : points de caractéristique au niveau 1 (pc), gagnés par niveau (pcl),
// points de compétence au départ (pk) et par niveau (pkl), PV de base (pvb : PV = pvb + 2 × CON + 2 par niveau)
const RACES={
  // ordre : gnome (le moins de caractéristiques, le plus de compétences) < elfe < humain < nain (l'inverse)
  gnome:{nom:'Gnome',pc:15,pk:2,pvb:10,gain:lv=>[2,2]},
  elfe:{nom:'Elfe',pc:16,pk:1,pvb:10,gain:lv=>lv%4===0?[3,1]:[2,2]},
  humain:{nom:'Humain',pc:17,pk:1,pvb:10,gain:lv=>[lv%2===0?3:2,lv%2===1?2:1]},
  nain:{nom:'Nain',pc:18,pk:1,pvb:10,gain:lv=>[2+(lv%2===0?1:0)+(lv%5===0?1:0),1]}};
// points gagnés en atteignant le niveau lv : [caractéristique, compétence]
const raceGain=(r,lv)=>RACES[r]?RACES[r].gain(lv):[2,1];
// total des points reçus du niveau 1 au niveau lv
const raceTotal=(r,lv)=>{const R=RACES[r]||{pc:12,pk:0};let c=R.pc,k=R.pk;for(let l=2;l<=lv;l++){const g=raceGain(r,l);c+=g[0];k+=g[1]}return [c,k]};
// natures de créatures — d : dé de l'arme naturelle ; rgDex : attaque à distance de la spécialité DEX ; pmB : bonus de PM ; fl : étages d'apparition
const NATURES={
  rat:{nom:'Rat',pc:6,pcl:1,pkl:0,pvb:2,d:4,arme:'Dent de rongeur',st2:1,pmB:1,fl:[1,20],col:'#8a7d6b',sp:{for:['Rat enragé','rat_for'],dex:['Rat éclaireur','rat_dex'],con:['Rat cuirassé','rat_con']}},
  gobelin:{nom:'Gobelin',pc:8,pcl:2,pkl:0,pvb:4,d:6,rgDex:{d:4,rg:3},fl:[2,10],col:'#6f9a4a',sp:{for:['Gobelin guerrier','gobelin_for'],dex:['Gobelin archer','gobelin_dex'],sag:['Gobelin chaman','gobelin_sag'],int:['Gobelin sorcier','gobelin_int'],con:['Gobelin costaud','gobelin_for']}},
  orc:{nom:'Orc',pc:14,pcl:2.4,pkl:0,pvb:6,d:8,fl:[3,15],col:'#5f8a3a',sp:{for:['Orc berserker','orc_for'],dex:['Orc archer','orc_dex'],con:['Orc cuirassé','orc_con']}},
  troll:{nom:'Troll',pc:18,pcl:2.5,pkl:0,pvb:30,d:12,fl:[6,20],col:'#6a7a8a',sz:2,sp:{for:['Troll','troll_for'],con:['Troll cuirassé','troll_con']}},
  mimique:{nom:'Mimique',pc:18,pcl:2.5,pkl:0,pvb:40,d:8,fl:[1,20],col:'#9a6a3a',sp:{con:['Mimique','mimique_con']}},
  squelette:{nom:'Squelette',pc:10,pcl:2,pkl:0,pvb:4,d:6,rgDex:{d:6,rg:6},fl:[5,14],col:'#d8d2c2',sp:{for:['Squelette guerrier','squelette_for'],dex:['Squelette archer','squelette_dex'],con:['Squelette garde','squelette_for'],int:['Squelette mage','squelette_int']}},
  zombi:{nom:'Zombie',pc:10,pcl:2,pkl:0,pvb:8,d:6,pmB:-1,fl:[8,17],col:'#7a9a5a',sp:{for:['Zombie','zombi_for'],dex:['Zombie vif','zombi_for'],con:['Zombie cuirassé','zombi_con']}},
  cercueil:{nom:'Cercueil maudit',pc:12,pcl:2,pkl:0,pvb:10,d:8,fl:[1,20],col:'#6b4a2a',sp:{int:['Cercueil maudit (lueur)','cercueil_v1'],for:['Cercueil maudit (étreinte)','cercueil_v2']}},
  liche:{nom:'Liche',pc:12,pcl:2,pkl:1,pvb:8,d:8,rgDex:{d:8,rg:5},fl:[13,20],col:'#6a3a9a',sp:{for:['Liche guerrière','liche_for'],int:['Liche mage','liche_int'],sag:['Liche nécromancienne','liche_sag']}}};
const SPECS=['for','dex','con'];
const START_PO=20,CREATE_MAX=10,CAR_MAX=20;
// objets — slot : emplacement (main, bouclier = seconde main, armure, casque, bottes, amulette, anneau, sac) ; cat : catégorie
// st : caractéristique des dégâts (for, dex ou les deux), d : dé, rg : portée (1 = contact), h2 : deux mains
// jet : arme de jet (contact ou lancer, sans malus au contact) ; reach : allonge (frappe à 2 cases, −2 aux dégâts à distance)
// reload : recharge = une action ; half : caractéristique divisée par 2 ; defCon : Défense = CON/4 ; mag : n'existe qu'en version magique
// t : premier étage où l'objet peut apparaître ; prix provisoires (à fixer avec les simulations)
const BASE_ITEMS={
  dague:{nom:'Dague',slot:'main',cat:'combat',st:['dex'],d:4,rg:1,prix:5,t:1},
  epee_courte:{nom:'Épée courte',slot:'main',cat:'combat',st:['for','dex'],d:6,rg:1,prix:10,t:1},
  lance:{nom:'Lance',slot:'main',cat:'combat',st:['for'],d:6,rg:2,reach:1,prix:15,t:1},
  epee_longue:{nom:'Épée longue',slot:'main',cat:'combat',h2:1,st:['for'],d:8,rg:1,req:{for:4},prix:15,t:3},
  masse:{nom:'Masse d\'armes',slot:'main',cat:'combat',st:['for'],d:10,rg:1,req:{for:10},prix:25,t:5},
  hache2m:{nom:'Hache à deux mains',slot:'main',cat:'combat',h2:1,st:['for'],d:12,rg:1,req:{for:10},prix:30,t:5},
  arc_court:{nom:'Arc court',slot:'main',cat:'distance',h2:1,st:['dex'],d:4,rg:3,prix:10,t:1},
  arc_long:{nom:'Arc long',slot:'main',cat:'distance',h2:1,st:['dex'],d:6,rg:4,prix:15,t:3},
  arbalete:{nom:'Arbalète',slot:'main',cat:'distance',h2:1,st:['dex'],d:10,rg:6,reload:1,req:{dex:8,for:4},prix:30,t:7},
  javelot:{nom:'Javelot',slot:'main',cat:'distance',jet:1,st:['for'],d:4,rg:3,prix:5,t:1},
  hachette:{nom:'Hachette',slot:'main',cat:'distance',jet:1,st:['for'],d:4,rg:2,prix:5,t:1},
  baguette:{nom:'Baguette',slot:'main',cat:'magie',st:['dex'],d:4,rg:1,prix:5,t:1},
  baton:{nom:'Bâton',slot:'main',cat:'magie',st:['for'],d:6,rg:1,prix:10,t:1},
  livre:{nom:'Livre de magie',slot:'bouclier',cat:'magie',prix:15,t:3},
  bouclier:{nom:'Bouclier',slot:'bouclier',cat:'bouclier',def:1,req:{for:4},prix:5,t:1},
  pavois:{nom:'Pavois',slot:'bouclier',cat:'bouclier',defCon:1,half:'for',req:{for:8},prix:25,t:5},
  cuir:{nom:'Armure de cuir',slot:'armure',cat:'armure',def:1,prix:5,t:1},
  mailles:{nom:'Cotte de mailles',slot:'armure',cat:'armure',def:3,req:{con:8},prix:15,t:3},
  ecailles:{nom:'Armure d\'écailles',slot:'armure',cat:'armure',def:4,req:{con:10},prix:40,t:7},
  plaques:{nom:'Armure de plaques',slot:'armure',cat:'armure',def:5,half:'dex',req:{for:10,con:12},prix:60,t:10},
  plaques_runiques:{nom:'Plaques runiques',slot:'armure',cat:'armure',def:7,half:'dex',req:{for:12,con:14},prix:120,t:15},
  calotte:{nom:'Calotte de cuir',slot:'casque',cat:'casque',def:1,prix:5,t:1},
  casque_fer:{nom:'Casque de fer',slot:'casque',cat:'casque',def:2,req:{con:8},prix:15,t:3},
  heaume:{nom:'Heaume',slot:'casque',cat:'casque',def:3,req:{for:8,con:10},prix:35,t:7},
  bottes_cuir:{nom:'Bottes de cuir',slot:'bottes',cat:'bottes',def:1,prix:5,t:1},
  bottes_ferrees:{nom:'Bottes ferrées',slot:'bottes',cat:'bottes',def:2,req:{con:8},prix:20,t:5},
  amulette:{nom:'Amulette',slot:'amulette',cat:'amulette',mag:1,prix:10,t:5},
  anneau:{nom:'Anneau',slot:'anneau',cat:'anneau',mag:1,prix:10,t:5},
  potion_soin:{nom:'Petite potion de soin',slot:'sac',cat:'conso',pv:5,prix:5,t:1},
  soin_10:{nom:'Potion de soin',slot:'sac',cat:'conso',pv:10,prix:12,t:4},
  grande_soin:{nom:'Grande potion de soin',slot:'sac',cat:'conso',pv:20,prix:25,t:8},
  soin_sup:{nom:'Potion de soin supérieure',slot:'sac',cat:'conso',pv:35,prix:45,t:12},
  soin_supreme:{nom:'Potion de soin suprême',slot:'sac',cat:'conso',pv:50,prix:70,t:16},
  potion_energie:{nom:'Petite potion d\'énergie',slot:'sac',cat:'conso',pp:3,prix:5,t:1},
  energie_6:{nom:'Potion d\'énergie',slot:'sac',cat:'conso',pp:6,prix:12,t:4},
  grande_energie:{nom:'Grande potion d\'énergie',slot:'sac',cat:'conso',pp:10,prix:25,t:8},
  energie_sup:{nom:'Potion d\'énergie supérieure',slot:'sac',cat:'conso',pp:15,prix:45,t:12},
  energie_supreme:{nom:'Potion d\'énergie suprême',slot:'sac',cat:'conso',pp:20,prix:70,t:16}};
// anciens objets (sauvegardes) : remplacés
const OLD_ITEMS={potion_resu:'soin_10',grande_resu:'grande_soin',rapiere:'epee_courte',epee_fine:'epee_longue',arc_elfique:'arc_long',hache_runique:'hache2m'};

// ---- objets magiques ----
// un objet magique est un code « base.rareté.graine » (ex. mailles.5.48213) : ses effets se recalculent toujours à l'identique
// effet : [famille, note de rareté, libellé, données]
const CAR_FULL={for:'Force',dex:'Dextérité',con:'Constitution',sag:'Sagesse',int:'Intelligence'};
const FX={};
{const add=(id,fam,note,lab,dat)=>FX[id]={id,fam,note,lab,...dat};
 for(const k of ['for','dex','con','sag','int'])[1,2,3,4].forEach((v,i)=>add(`${k}${v}`,'car_'+k,[1,3,5,7][i],`+${v} ${k.toUpperCase()}`,{car:k,v}));
 [1,2,3,4].forEach((v,i)=>add('def'+v,'def',[2,4,6,8][i],`+${v} Défense`,{def:v}));
 [1,2].forEach((v,i)=>{add('hit'+v,'hit',[2,4][i],`+${v} toucher`,{hit:v});add('dmg'+v,'dmg',[2,4][i],`+${v} dégâts`,{dmg:v});add('spell'+v,'spell',[2,4][i],`+${v} aux sorts (dégâts et soins)`,{spell:v});add('ini'+v,'ini',[1,2][i],`+${v} initiative`,{ini:v})});
 [1,2,3].forEach((v,i)=>add('rng'+v,'rng',[1,2,3][i],`+${v} portée`,{rng:v}));
 add('pm1','pm',3,'+1 PM',{pm:1});
 add('det','det',2,'Détection gratuite (1 fois par repos)',{skill:'detection',r:1});
 add('poison','poison',3,'Résistance au poison',{poison:1});
 [[5,2],[10,4],[20,6]].forEach(([v,nt])=>add('pv'+v,'pv',nt,`+${v} PV`,{pv:v}));
 [[2,2],[4,4],[6,6]].forEach(([v,nt])=>add('pp'+v,'pp',nt,`+${v} PP`,{pp:v}));
 add('kick','kick',4,'Coup de pied au cul',{kick:1});
 add('defl','defl',5,'Déflexion magique (1d10 contre DD 10 contre chaque sort)',{defl:1});
 add('sure1','sure',5,'1 dégât magique assuré à chaque attaque',{sure:1});
 add('sure50','sure',9,'50 % des dégâts assurés à chaque attaque',{sure:50});
 for(let r=1;r<=5;r++)add('sk'+r,'skill',2*r,`Compétence rang ${r} (1 fois gratuite par repos)`,{skr:r})}
// effets possibles par catégorie
const FX_POOL={
  casque:['det','def1','def2','sag1','int1','con1'],
  bottes:['pm1','ini1','ini2','kick','dex1'],
  armure:['def1','def2','def3','def4','for1','con1','defl'],
  bouclier:['def1','def2','def3','con1','defl'],
  distance:['rng1','rng2','rng3','hit1','hit2','dex1'],
  magie:['spell1','spell2','sag1','int1'],
  combat:['dmg1','dmg2','hit1','hit2','sure1','sure50','for1','dex1']};
FX_POOL.amulette=FX_POOL.anneau=[...['for','dex','con','sag','int'].flatMap(k=>[1,2,3,4].map(v=>k+v)),'sk1','sk2','sk3','sk4','sk5','poison','pv5','pv10','pv20','pp2','pp4','pp6','defl'];
const prng=seed=>{let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
const SKILL_FROM_ITEM=()=>Object.keys(SKILLS).filter(id=>SKILLS[id].k!=='piege');
// effets d'un objet : 1 à 3 effets de familles différentes dont les notes font la rareté demandée (ou le plus près possible)
function rollFx(cat,R,seed){const pool=(FX_POOL[cat]||[]).map(id=>FX[id]),rnd=prng(seed);let best=[];
  for(let t=0;t<80;t++){const n=R<=2?1:1+Math.floor(rnd()*3),out=[];let sum=0;
    for(let k=0;k<n;k++){const left=R-sum,last=k===n-1,c=pool.filter(e=>!out.some(o=>o.fam===e.fam)&&(last?e.note===left:e.note<=left-(n-1-k)));
      if(!c.length)break;const e=c[Math.floor(rnd()*c.length)];out.push(e);sum+=e.note}
    const tot=out.reduce((a,e)=>a+e.note,0);if(tot===R&&out.length)return out.map(e=>e.id);
    if(tot<=R&&tot>best.reduce((a,id)=>a+FX[id].note,0))best=out.map(e=>e.id)}
  return best}
const FX_NAME={car_for:'de Force',car_dex:'de Dextérité',car_con:'de Constitution',car_sag:'de Sagesse',car_int:'d’Intelligence',def:'de protection',hit:'de précision',dmg:'de puissance',spell:'des arcanes',
  ini:'de vivacité',rng:'de longue portée',pm:'de célérité',det:'du guetteur',poison:'d’antidote',pv:'de vitalité',pp:'d’énergie',kick:'du coup de pied',defl:'de déflexion',sure:'de l’implacable',skill:''};
const MAGIC={};
function magicItem(code){if(MAGIC[code])return MAGIC[code];const [b,rs,ss]=String(code).split('.'),base=BASE_ITEMS[b];if(!base||rs==null)return undefined;
  const R=Math.max(1,Math.min(10,rs|0)),seed=ss|0,ids=rollFx(base.cat,R,seed),fx=ids.map(id=>({...FX[id]}));
  for(const e of fx)if(e.fam==='skill'){const L=SKILL_FROM_ITEM();e.skill=L[seed%L.length];e.r=Math.min(e.skr,skMax(e.skill));e.lab=`${SKILLS[e.skill].nom} rang ${e.r} (1 fois gratuite par repos)`}
  const r=fx.reduce((a,e)=>a+e.note,0),main=fx.slice().sort((a,b)=>b.note-a.note)[0];
  const suf=main?(main.fam==='skill'?'de '+SKILLS[main.skill].nom:FX_NAME[main.fam]):'';
  return MAGIC[code]={...base,nom:`${base.nom} ${suf}`.trim()+(fx.length>1?' +':''),base:b,fx,r,mag:0,magic:1,prix:base.prix+10*r*(r+1),t:base.t}}
// ITEMS[id] marche pour les objets de base et pour les codes d'objets magiques
const ITEMS=new Proxy(BASE_ITEMS,{get:(t,k)=>typeof k!=='string'?t[k]:k in t?t[k]:k.includes('.')?magicItem(k):undefined,has:(t,k)=>k in t||(typeof k==='string'&&k.includes('.')&&!!magicItem(k))});
// rareté d'un objet trouvé selon l'étage (sur 100) : colonnes 0 (sans magie) à 10
const RARITY=[[72,28],[69,22,9],[65,22,13],[62,18,14,6],[58,17,16,9],[54,14,17,11,4],[51,12,16,14,7],[47,9,16,15,9,4],[44,7,14,17,12,6],[40,5,12,17,15,8,3],
  [36,4,10,16,17,12,5],[33,3,8,14,17,14,8,3],[29,2,6,13,17,17,11,5],[26,2,5,11,17,17,13,7,2],[22,1,4,9,16,18,16,10,4],[18,1,3,7,14,19,18,12,6,2],
  [15,1,2,6,12,18,18,15,9,4],[11,1,2,5,10,16,17,18,12,6,2],[8,1,1,3,8,15,20,19,14,8,3],[5,1,1,3,7,13,19,18,17,11,5]];
// poids des catégories au tirage (provisoire)
const CAT_W={combat:12,distance:9,magie:9,armure:12,casque:10,bottes:10,bouclier:8,anneau:10,amulette:5};
const pickW=(o,rnd)=>{let t=0;for(const k in o)t+=o[k];let x=rnd()*t;for(const k in o){x-=o[k];if(x<0)return k}return Object.keys(o)[0]};
// objet trouvé à l'étage k (1 à 20) : base permise à l'étage, rareté tirée dans la table
// bump : rareté ajoutée (mimique : +2) ; magic : objet magique garanti
function rollLoot(k,rnd,bump,magic){rnd=rnd||Math.random;k=Math.max(1,Math.min(20,k|0));
  const cat=pickW(CAT_W,rnd),pool=Object.keys(BASE_ITEMS).filter(id=>BASE_ITEMS[id].cat===cat&&BASE_ITEMS[id].t<=k);if(!pool.length)return rollLoot(k,rnd,bump,magic);
  const b=pool[Math.floor(rnd()*pool.length)],row=RARITY[k-1];let R=0,x=rnd()*100;for(let i=0;i<row.length;i++){x-=row[i];if(x<0){R=i;break}}
  if(bump)R=Math.min(10,R+bump);if(magic&&!R)R=1+(bump||0);if(BASE_ITEMS[b].mag&&!R)R=1;return R?`${b}.${R}.${1+Math.floor(rnd()*99999)}`:b}
// marchand de la salle d'entrée : stock de base sans limite
const SHOP_BASE=['dague','epee_courte','lance','javelot','hachette','arc_court','baguette','baton','bouclier','cuir','calotte','bottes_cuir','potion_soin','potion_energie'];
// marchand errant : stock limité selon l'étage (k = numéro d'étage, à partir de 1), plus un ou deux objets magiques
function wanderStock(k,rnd){const pool=Object.keys(BASE_ITEMS).filter(id=>BASE_ITEMS[id].t<=k&&!BASE_ITEMS[id].mag),best=pool.filter(id=>BASE_ITEMS[id].t>=Math.max(1,k-6)),out={};
  const n=4+Math.floor(rnd()*4);for(let i=0;i<n;i++){const l=rnd()<0.7&&best.length?best:pool,id=l[Math.floor(rnd()*l.length)];out[id]=(out[id]||0)+1+Math.floor(rnd()*2)}
  // potions : toujours au moins la meilleure potion de soin et d'énergie disponible à cet étage
  const best2=k2=>Object.keys(BASE_ITEMS).filter(id=>BASE_ITEMS[id][k2]&&BASE_ITEMS[id].slot==='sac'&&BASE_ITEMS[id].t<=k).sort((a,b)=>BASE_ITEMS[b].t-BASE_ITEMS[a].t)[0];
  for(const id of [best2('pv'),best2('pp')])if(id)out[id]=(out[id]||0)+1+Math.floor(rnd()*3);
  for(let i=0,m=1+Math.floor(rnd()*2);i<m;i++){let id=rollLoot(k,rnd),g=0;while(!id.includes('.')&&g++<20)id=rollLoot(k,rnd);if(id.includes('.'))out[id]=1}
  return out}
const BAG=10;
// emplacements d'équipement
const EQ_SLOTS=[['m1','Arme'],['m2','Seconde main'],['ar','Armure'],['ca','Casque'],['bo','Bottes'],['am','Amulette'],['a1','Anneau'],['a2','Anneau']];
const eqItems=s=>EQ_SLOTS.map(([sl])=>ITEMS[(s.eq||{})[sl]]).filter(Boolean);
// bonus magiques de l'équipement : somme par clé ; compétences : rang le plus fort par compétence
function eqFx(s){const o={car:{},def:0,hit:0,dmg:0,spell:0,ini:0,rng:0,pm:0,pv:0,pp:0,defl:0,sure:0,poison:0,kick:0,skill:{}};
  for(const it of eqItems(s))for(const e of (it.fx||[])){if(e.car)o.car[e.car]=(o.car[e.car]||0)+e.v;
    for(const k of ['def','hit','dmg','spell','ini','rng','pm','pv','pp'])if(e[k])o[k]+=e[k];
    if(e.defl)o.defl++;if(e.sure)o.sure=Math.max(o.sure,e.sure);if(e.poison)o.poison=1;if(e.kick)o.kick=1;
    if(e.skill)o.skill[e.skill]=Math.max(o.skill[e.skill]||0,e.r)}return o}
// compétences — rang 1 seulement pour l'instant ; rangs 1 à 5 coûtent 1,2,3,4,5 points
// k : 'passif' | 'attaque' (cible une créature) | 'soutien' (cible un PJ) | 'soi' (sur soi / le groupe)
// ---- compétences : 5 rangs (validées le 11 décembre 2026, voir competences-rangs.md) ----
// k : attaque (cible ennemie), soutien (cible alliée), soi, passif, piege. lvl : niveau d'apparition du rang 1.
// one : un seul rang. free : sans action. bonus : action bonus. uses : utilisations par repos (court ou long).
// Les tableaux donnent la valeur pour les rangs 1 à 5.
const RANK_LV=[1,3,6,10,15],RANK_COST=[1,2,2,3,3];
const SKILLS={
  coup_puissant:{nom:'Coup puissant',k:'attaque',melee:1,req:{for:6},pp:[1,1,2,2,3],
    desc:['Au contact, dégâts + FOR/2.','Dégâts + FOR/2 + 2.','Dégâts + FOR.','Dégâts + FOR + 3.','Dégâts + FOR + 4, critique sur 19-20.']},
  frappe_precise:{nom:'Frappe précise',k:'attaque',req:{dex:6},pp:[1,1,2,2,3],hit:[3,4,5,6,7],dmg:[0,0,2,2,3],
    desc:['+3 au toucher.','+4 au toucher.','+5 au toucher, +2 dégâts.','+6 au toucher, +2 dégâts.','+7 au toucher, +3 dégâts, critique sur 19-20.']},
  parade:{nom:'Parade',k:'soi',free:1,req:{dex:4,sag:4},pp:[2,2,3,3,4],pen:[3,4,4,5,5],durB:[0,0,1,1,1],
    desc:['−3 au toucher des coups reçus pendant SAG/2 tours (sans action).','−4.','−4, durée + 1 tour.','−5, durée + 1 tour.','−5, durée + 1 tour, et riposte gratuite (une par tour) contre un ennemi au contact qui te rate.']},
  maitrise_bouclier:{nom:'Maîtrise du bouclier',k:'passif',req:{for:4,con:4},def:[1,1,2,2,3],red:[0,1,1,2,2],
    desc:['Avec un bouclier : +1 en Défense.','+1 en Défense, −1 aux dégâts subis.','+2 en Défense, −1 aux dégâts subis.','+2 en Défense, −2 aux dégâts subis.','+3 en Défense, −2 aux dégâts subis, +1 en Défense pour un allié au contact.']},
  charge:{nom:'Charge',k:'soi',free:1,req:{dex:4,for:4},pp:[1,1,2,2,3],pm:[3,4,4,5,5],dmg:[0,0,2,2,3],
    desc:['+3 PM ce tour (sans action, une fois par tour).','+4 PM.','+4 PM, +2 aux dégâts de l’attaque qui suit.','+5 PM, +2 aux dégâts.','+5 PM, +3 aux dégâts, sans attaque d’opportunité pendant la charge.']},
  esquive:{nom:'Esquive',k:'passif',req:{dex:6},def:[1,2,2,3,3],
    desc:['+1 en Défense.','+2 en Défense.','+2 en Défense, attaques d’opportunité contre toi avec désavantage.','+3 en Défense, attaques d’opportunité avec désavantage.','+3 en Défense, désavantage aux attaques d’opportunité, et la 10e attaque à l’arme reçue est esquivée.']},
  robustesse:{nom:'Robustesse',k:'passif',req:{con:6},pv:[5,13,25,41,61],
    desc:['+5 PV.','+13 PV au total.','+25 PV au total.','+41 PV au total.','+61 PV au total.']},
  trait_magique:{nom:'Trait magique',k:'attaque',spell:1,req:{int:4},pp:[0,0,0,0,1],rg:[5,6,6,7,7],
    desc:['Sort, touche toujours : INT/4 dégâts, portée 5.','INT/4 + 1, portée 6.','INT/3, portée 6.','INT/3 + 2, portée 7.','INT/3 + 2, portée 7, puis un Trait magique de rang 4 gratuit.']},
  trait_feu:{nom:'Trait de feu',k:'attaque',spell:1,req:{int:6},pp:[1,1,2,2,3],rg:[5,5,6,6,6],dice:[[1,6],[1,8],[2,6],[2,8],[3,6]],
    desc:['Sort, touche toujours : 1d6 + INT/2, portée 5.','1d8 + INT/2.','2d6 + INT/2, portée 6.','2d8 + INT/2, portée 6.','3d6 + INT/2, portée 6, la cible brûle (2 dégâts par tour pendant 2 tours).']},
  bouclier_arcanique:{nom:'Bouclier arcanique',k:'soutien',req:{sag:4,int:4},pp:[2,2,3,3,4],rg:[2,3,3,3,3],def:[2,2,3,3,4],
    desc:['+2 en Défense pendant SAG/2 tours, portée 2.','+2, portée 3.','+3, portée 3.','+3, puis un Bouclier de rang 3 gratuit sur une autre cible.','+4 sur tous les alliés à 3 cases ou moins.']},
  detection:{nom:'Détection',k:'soi',expl:1,one:1,req:{sag:6,dex:6},pp:[1],
    desc:['Révèle le pilier du levier, indique si une créature porte une clef et signale les cases à déclencheur.']},
  ident_pieges:{nom:'Identification des pièges',k:'piege',one:1,req:{sag:14,dex:6},pp:[2],
    desc:['1d10 + SAG/2 contre le DD du mécanisme : révèle la nature du piège (les pièges arriveront plus tard).']},
  desarmer_pieges:{nom:'Désamorcer les pièges',k:'piege',one:1,req:{sag:6,dex:14},pp:[4],
    desc:['1d10 + DEX/2 contre le DD du mécanisme ; un échec de 5 ou plus déclenche le piège (les pièges arriveront plus tard).']},
  soin:{nom:'Soin',k:'soutien',expl:1,req:{sag:8},pp:[2,2,3,3,4],rg:[2,2,3,3,3],
    desc:['2 + SAG/2 PV, portée 2 ; relève un allié à terre.','4 + SAG/2 PV.','4 + 1d4 + SAG/2 PV, portée 3.','4 + 1d8 + SAG/2 PV, portée 3.','4 + 1d8 + SAG PV, portée 3, sur une zone de 3 × 3.']},
  benediction:{nom:'Bénédiction',k:'soutien',req:{int:4,sag:4},pp:[2,2,3,3,4],rg:[2,2,3,3,3],hit:[2,2,3,3,3],dmg:[0,1,1,2,2],
    desc:['Un allié : +2 au toucher pendant SAG/2 tours, portée 2.','+2 au toucher, +1 aux dégâts.','+3 au toucher, +1 aux dégâts, portée 3.','+3 au toucher, +2 aux dégâts.','+3 au toucher, +2 aux dégâts, sur une zone de 3 × 3.']},
  apaisement:{nom:'Apaisement',k:'attaque',req:{sag:6},pp:[2,2,3,3,4],rg:[4,4,4,4,4],bon:[0,2,2,4,4],
    desc:['1d10 + SAG/2 ≥ SAG de la créature : calmée SAG/4 tours.','+2 au test.','+2 au test, puis un Apaisement de rang 2 gratuit sur une autre cible.','+4 au test, puis un Apaisement de rang 2 gratuit.','+4 au test, sur une zone de 3 × 3.']},
  discretion:{nom:'Discrétion',k:'soi',expl:1,req:{dex:6},pp:[1,1,2,2,3],bon:[0,2,2,4,4],
    desc:['Caché pendant SAG/2 tours avec un score DEX + 1d10 : une créature dont DEX + SAG est plus bas ne peut pas te viser.','+2 au score.','+2 au score, première attaque depuis la cachette avec avantage.','+4 au score, avec l’avantage.','+4 au score, avec l’avantage, et on reste caché si l’attaque tue la cible.']},
  negociation:{nom:'Négociation',k:'passif',req:{sag:8,int:8},disc:[10,15,20,25,30],resale:[50,50,60,60,75],
    desc:['−10 % sur les achats.','−15 %.','−20 %, revente à 60 %.','−25 %, revente à 60 %.','−30 %, revente à 75 %.']},
  provocation:{nom:'Provocation',k:'soi',lvl:3,req:{con:8},pp:[1,1,2,2,3],rad:[3,3,4,4,5],bon:[0,2,2,4,4],dur:[2,2,2,2,3],
    desc:['Ennemis à 3 cases : 1d10 + CON ≥ leur CON, ils doivent te viser 2 tours.','+2 au test.','4 cases.','4 cases, +4 au test.','5 cases, +4 au test, 3 tours.']},
  endurance:{nom:'Endurance',k:'soi',lvl:3,bonus:1,expl:1,req:{con:8},pp:[0,0,0,0,0],uses:[1,1,1,1,2],
    desc:['Action bonus : 1d10 + niveau PV, une fois par repos.','1d10 + niveau + 2.','2d10 + niveau.','2d10 + niveau + 2.','2d10 + niveau + 2, deux fois par repos.']},
  attaque_sournoise:{nom:'Attaque sournoise',k:'attaque',lvl:3,req:{dex:8},pp:[1,1,2,2,3],
    desc:['+2d6 dégâts si la cible est au contact d’un allié ou si tu es caché.','+2d6 + 2.','+3d6.','+3d6 + 2.','+4d6.']},
  tourbillon:{nom:'Tourbillon',k:'soi',lvl:5,req:{for:10,dex:6},pp:[2,2,3,3,4],
    desc:['Une attaque contre chaque ennemi au contact, + FOR/2 dégâts.','+ FOR/2 + 1.','+ FOR/2 + 2.','+ FOR/2 + 3.','+ FOR dégâts à chacun.']},
  frappe_bonus:{nom:'Frappe bonus',k:'attaque',lvl:5,extra:1,req:{for:8,int:8},pp:[2,2,2,2,2],uses:[1,2,3,4,5],
    desc:['Attaque à l’arme gratuite (une fois par tour), une fois par repos.','Deux fois par repos.','Trois fois par repos.','Quatre fois par repos.','Cinq fois par repos.']},
  boule_feu:{nom:'Boule de feu',k:'attaque',spell:1,lvl:7,req:{int:12},pp:[3,3,4,4,5],rg:[5,6,7,8,9],uses:[1,1,1,1,1],dice:[[2,6],[3,6],[3,8],[3,8],[4,8]],zone:[3,3,3,5,5],
    desc:['Sort, touche toujours, une fois par repos : zone 3 × 3, 2d6 + INT/2 à tous (alliés compris), portée 5.','3d6 + INT/2, portée 6.','3d8 + INT/2, portée 7.','Zone 5 × 5, 3d8 + INT/2, portée 8.','Zone 5 × 5, 4d8 + INT/2, portée 9.']},
  aura_vie:{nom:'Aura de vie',k:'soi',lvl:7,req:{sag:12},pp:[4,5,6,7,8],uses:[1,1,1,1,1],
    desc:['Une fois par repos : au début de tes tours, soigne (et relève) les alliés à 3 cases, 1d4 + SAG/4 PV, pendant SAG/4 tours.','1d6 + SAG/4.','1d8 + SAG/4, durée + 1 tour.','1d8 + SAG/3, durée + 1 tour.','1d8 + SAG/2, 4 cases, durée + 2 tours.']},
  peau_pierre:{nom:'Peau de pierre',k:'soi',lvl:9,req:{con:10},pp:[2,2,3,3,4],red:[3,4,5,5,6],durB:[0,0,0,1,1],
    desc:['Sur soi : −3 aux dégâts subis pendant SAG/2 tours.','−4.','−5.','−5, durée + 1 tour.','−6, durée + 1 tour.']}};
const skMax=id=>SKILLS[id].one?1:5;
const skVal=(id,key,r)=>{const a=SKILLS[id][key];return Array.isArray(a)?a[Math.max(1,Math.min(r||1,a.length))-1]:a};
const skReq=(id,r)=>{const K=SKILLS[id],o={};for(const k in K.req)o[k]=Math.min(20,K.req[k]+2*((r||1)-1));return o};
const skLv=(id,r)=>(r||1)===1?(SKILLS[id].lvl||1):Math.max(SKILLS[id].lvl||1,RANK_LV[r-1]);
const ppCost=(id,r)=>{const K=SKILLS[id];return K&&K.pp?skVal(id,'pp',r):0};
// problème pour passer une compétence au rang suivant (chaîne vide si possible)
function rankProblem(s,id,r){const K=SKILLS[id];if(!K)return 'compétence inconnue';if(r>skMax(id))return K.nom+' : rang maximal atteint';
  if(s.lv<skLv(id,r))return `${K.nom} rang ${r} : niveau ${skLv(id,r)} requis`;if(!meets(s,skReq(id,r)))return `${K.nom} rang ${r} : caractéristiques insuffisantes`;return ''}
// créatures : nature × spécialité (FOR, DEX ou CON), construites avec la règle commune des races
const MONSTERS={};for(const [n,N] of Object.entries(NATURES))for(const sp of Object.keys(N.sp)){const [nom,img]=N.sp[sp],rg=sp==='dex'&&N.rgDex?N.rgDex.rg:1;
  MONSTERS[n+'_'+sp]={nom,nat:n,sp,lv:1,img,col:N.col,rg,fl:N.fl,sz:N.sz||1}}
// répartition automatique des points : 60 % dans la spécialité, le reste partagé entre les deux autres (plafond 10 au niveau 1, 20 ensuite)
function autoCars(total,sp,lv,others){const cap=lv<=1?10:20,ks=others||SPECS,o=ks.filter(k=>k!==sp),c={for:1,dex:1,int:1,sag:1,con:1};
  let main=Math.ceil(total*0.6),rest=total-main;c[sp]+=main;
  if(c[sp]>cap){rest+=c[sp]-cap;c[sp]=cap}
  for(let i=0;rest>0&&i<400;i++){const k=o[i%o.length];if(c[k]<cap){c[k]++;rest--}}
  return c}
const natPoints=(N,lv)=>N.pc+N.pcl*(lv-1);
// ---- fiches de créature complètes (niveaux 1 à 20) : points = base + par niveau, répartis selon des parts ; compétences par rang ----
// seules les créatures complètes (fiche + IA + image) apparaissent dans le donjon
const SHEETS={
  // rats : 4 PM de base (règle de race)
  rat_for:{fp:.35,pts:[9,1.5],w:{for:.50,dex:.22,con:.18,sag:.10},sk:['coup_puissant','charge'],ai:'rat_for',pmBase:4},
  rat_dex:{fp:.35,pts:[9,1.5],w:{for:.12,dex:.52,con:.14,sag:.22},sk:['esquive','attaque_sournoise'],ai:'rat_dex',pmBase:4},
  rat_con:{fp:.35,pts:[9,1.5],w:{for:.18,dex:.10,con:.52,sag:.20},sk:['robustesse','provocation'],ai:'rat_con',pmBase:4},
  // gobelins : 4 PM de base, armes du catalogue
  gobelin_for:{fp:.5,pts:[11,1.7],w:{for:.40,con:.25,dex:.20,sag:.15},sk:['coup_puissant','parade'],ai:'gob_for',pmBase:4,wd:6,wst:'for',defB:2,arme:'Épée courte, bouclier, cuir'},
  gobelin_dex:{fp:.5,pts:[11,1.7],w:{dex:.50,con:.20,sag:.20,for:.10},sk:['frappe_precise','esquive'],ai:'gob_dex',pmBase:4,wd:4,wst:'dex',wrg:3,arme:'Arc court'},
  gobelin_sag:{fp:.5,fpM:1.3,pts:[12,1.7],start:{sag:8},w:{sag:.50,int:.22,con:.22,dex:.06},sk:['soin','benediction','bouclier_arcanique'],ai:'gob_sag',pmBase:4,wd:6,wst:'for',arme:'Bâton'},
  gobelin_int:{fp:.5,fpM:1.3,pts:[11,1.7],w:{int:.50,sag:.25,con:.18,dex:.07},sk:['trait_magique','trait_feu','boule_feu'],ai:'gob_int',pmBase:4,wd:4,wst:'dex',arme:'Baguette (jamais utilisée)'},
  // orcs : à peine moins forts qu'un PJ ; Rage (+2 dégâts sous la moitié des PV) ; 4 PM de base
  orc_for:{fp:.8,pts:[14,2.4],w:{for:.45,con:.30,dex:.15,sag:.10},sk:['coup_puissant','charge','tourbillon'],ai:'orc_for',pmBase:4,pvb:6,wd:12,wst:'for',rage:1,arme:'Hache à deux mains'},
  orc_dex:{fp:.8,pts:[14,2.4],w:{dex:.45,con:.25,for:.15,sag:.15},sk:['frappe_precise','esquive'],ai:'orc_dex',pmBase:4,pvb:6,wd:6,wst:'dex',wrg:4,rage:1,arme:'Arc long'},
  orc_con:{fp:.8,fpM:.8,pts:[14,2.4],w:{con:.45,for:.30,sag:.15,dex:.10},sk:['provocation','parade','robustesse'],ai:'orc_con',pmBase:4,pvb:6,wd:10,wst:'for',defB:4,rage:1,arme:'Masse d’armes, bouclier, cotte de mailles'},
  // trolls : 2 × 2 cases, aussi forts que 3 PJ ; régénération (sauf feu ou acide) ; capacités propres sans PP
  // squelettes (morts-vivants) : insensibles à la Provocation ; Endurance morbide (niv. 6/10/13/16/19) et Frappe bonus morbide (garde) sans exigence de caractéristique
  squelette_for:{fp:.5,fpM:1.1,und:1,pts:[10,2],start:{for:6},w:{for:.45,con:.25,dex:.20,sag:.10},sk:['coup_puissant','esquive'],msk:{endurance_morbide:[6,10,13,16,19]},ai:'gob_for',pmBase:3,wd:8,wst:'for',arme:'Épée longue'},
  squelette_con:{fp:.6,fpM:1.1,und:1,pts:[10,2],start:{con:6},w:{con:.40,for:.30,dex:.15,sag:.15},sk:['maitrise_bouclier'],msk:{frappe_bonus_morbide:[1,3,6,10,15],endurance_morbide:[6,10,13,16,19]},ai:'orc_con',pmBase:3,wd:6,wst:'for',defB:2,arme:'Épée courte, bouclier, cuir'},
  squelette_dex:{fp:.6,fpM:1.1,und:1,pts:[10,2],start:{dex:6},w:{dex:.45,con:.20,sag:.20,for:.15},sk:['frappe_precise','attaque_sournoise'],msk:{endurance_morbide:[6,10,13,16,19]},ai:'gob_dex',pmBase:3,wd:6,wrg:6,wst:'dex',arme:'Arc long'},
  squelette_int:{fp:.5,fpM:1.4,und:1,pts:[10,2],start:{int:6},w:{int:.40,sag:.25,con:.20,dex:.15},sk:['trait_feu','trait_magique'],msk:{endurance_morbide:[6,10,13,16,19]},ai:'gob_int',pmBase:3,wd:4,arme:'Bâton'},
  // liches : monstres (FP 2 à 3) qui n'apparaissent qu'avec leur équipe de squelettes (15 % des salles de leurs groupes) ; capacités par rang (niveaux 1/3/6/10/15)
  liche_for:{fp:3,fpM:1.4,tune:'mix',und:1,lich:'for',pts:[16,2.5],start:{for:8,dex:6},w:{for:.45,con:.25,dex:.15,sag:.15},sk:['coup_puissant','tourbillon','esquive'],msk:{endurance_liche:[1,3,6,10,15]},ai:'liche_for',pmBase:3,wd:10,wst:'for',arme:'Épée à deux mains maudite'},
  liche_int:{fp:2.5,fpM:1.3,tune:'pv',caster:1,und:1,lich:'int',pts:[16,2.5],start:{int:8,sag:4},w:{int:.40,sag:.30,con:.20,dex:.10},sk:['trait_feu','boule_feu','bouclier_arcanique','trait_magique'],msk:{endurance_liche:[1,3,6,10,15]},ai:'liche_int',pmBase:3,wd:6,arme:'Bâton'},
  liche_sag:{fp:2,fpM:1.4,tune:'pv',caster:1,und:1,lich:'sag',pts:[16,2.5],start:{int:8,sag:6},w:{int:.35,sag:.35,con:.20,dex:.10},sk:['trait_feu','boule_feu','trait_magique'],msk:{endurance_liche:[1,3,6,10,15]},ai:'liche_sag',pmBase:3,wd:6,arme:'Bâton'},
  // cercueils maudits : ne viennent que des cercueils piégés (30 % de chance chacun) ; morts-vivants ; capacités par rang (niveaux 1/3/6/10/15)
  cercueil_int:{fp:1,fpM:1.3,tune:'pv',caster:1,und:1,pts:[12,2],start:{int:8,sag:4},w:{int:.45,con:.25,sag:.20,dex:.10},sk:['trait_feu','trait_magique'],msk:{endurance_morbide:[6,10,13,16,19]},ai:'cer_int',pmBase:2,wd:4,arme:'Lanterne funeste'},
  cercueil_for:{fp:1,fpM:1.2,tune:'mix',autoHit:1,und:1,pts:[12,2],start:{for:8,con:4},w:{for:.45,con:.35,dex:.10,sag:.10},sk:[],msk:{endurance_morbide:[6,10,13,16,19]},ai:'cer_for',pmBase:2,wd:8,wst:'for',arme:'Bras spectraux (touchent toujours)'},
  troll_for:{fp:3,fpM:lv=>1.5+.025*(lv-1),pts:[18,2.5],w:{for:.45,con:.40,dex:.08,sag:.07},sk:[],ai:'troll_for',pmBase:4,noPP:1,wd:6,wst:'for',xpM:3,regen:1,
    pvf:(c,lv)=>Math.round(30+4*c.con+3*(lv-1)+0.75*lv*lv),arme:'Massue (2d6), Balayage, Coup puissant, Charge, Lancer de rocher'},
  troll_con:{fp:3,fpM:lv=>1.05+.01*Math.max(0,lv-8),pts:[18,2.5],w:{con:.50,for:.35,sag:.08,dex:.07},sk:[],ai:'troll_con',pmBase:4,noPP:1,wd:12,wst:'for',defB:2,xpM:3,regen:1,
    pvf:(c,lv)=>Math.round(30+4*c.con+3*(lv-1)+0.75*lv*lv),arme:'Marteau (1d12), bouclier, Coup de bouclier, Provocation, Parade, Lancer de rocher'},
  // mimique : créature solitaire déguisée en coffre ; aucun PM (bond), aucun PP, PV montant avec le carré du niveau
  mimique_con:{fp:4,fpM:lv=>.7+.07*lv,pts:[18,2.5],w:{con:.35,for:.30,int:.25,dex:.10},sk:[],ai:'mimique',pm0:1,noPP:1,defB:4,wd:8,wst:'for',xpM:4,
    pvf:(c,lv)=>40+4*c.con+4*(lv-1)+lv*lv,arme:'Morsure, Large langue, Salive sous pression, Crachat acide'}};
for(const t in SHEETS)if(MONSTERS[t]){MONSTERS[t].complete=1;if(SHEETS[t].wrg)MONSTERS[t].rg=SHEETS[t].wrg}
// caractéristiques : chaque point va à la caractéristique la plus en retard sur sa part (progression régulière, jamais de baisse)
function sheetCars(t,lv){const F=SHEETS[t],tot=F.pts[0]+Math.round(F.pts[1]*(lv-1)),o={for:1,dex:1,con:1,sag:1,int:1,...(F.start||{})},st=F.start||{},base=Object.values(o).reduce((a,b)=>a+b,0);
  for(let i=1;i<=tot-base;i++){let best=null,bd=-1e9;for(const k in F.w){const d=F.w[k]*i-(o[k]-(st[k]||1));if(d>bd&&o[k]<20){bd=d;best=k}}if(!best)break;o[best]++}return o}
// rang d'une compétence de créature : mêmes règles que les PJ (niveau et caractéristiques)
function sheetRank(id,c,lv){let r=0;for(let k=1;k<=skMax(id);k++){if(lv<skLv(id,k))break;const q=skReq(id,k);if(Object.keys(q).some(x=>c[x]<q[x]))break;r=k}return r}
// ---- FP (facteur de puissance) : 1 FP = 1 PJ du niveau de référence ----
// PJ de référence : moyenne d'un guerrier, d'un cuirassé, d'un archer et d'un soigneur du niveau donné, sans objet magique
const REF_CLS={for:{r:'humain',sk:['coup_puissant','charge','robustesse'],eq:{m1:'epee_longue',ar:'mailles'}},con:{r:'nain',sk:['provocation','maitrise_bouclier','robustesse'],eq:{m1:'epee_courte',m2:'bouclier',ar:'mailles'}},
  dex:{r:'elfe',sk:['frappe_precise','esquive'],eq:{m1:'arc_long',ar:'cuir'}},sag:{r:'humain',sk:['soin','benediction'],eq:{m1:'masse',ar:'cuir'}}};
const REFC={};
function refPJ(lv){if(REFC[lv])return REFC[lv];const o={pv:0,def:0,hit:0,dm:0},R=RANK_LV.filter(l=>l<=lv).length;
  for(const sp in REF_CLS){const k=REF_CLS[sp],s=newSheet(),cc=autoCars(raceTotal(k.r,lv)[0],sp,lv);Object.assign(s,{r:k.r,c:CARS.map(x=>cc[x]),lv,eq:Object.assign({},k.eq)});
    k.sk.forEach((id,i)=>{if(SKILLS[id])s.sk[id]=Math.max(1,R-(i>=2?1:0))});const d=derive(s);o.pv+=d.pvMax/4;o.def+=d.def/4;o.hit+=d.hit/4;o.dm+=((d.d+1)/2+d.dmgB)/4}
  return REFC[lv]=o}
const pHit=(h,d)=>Math.min(.95,Math.max(.05,(21-(d-h))/20));
// lanceurs de sorts (caster) : leurs dégâts sont ceux du Trait de feu (touche toujours), pas ceux de leur bâton
const spellAvg=m=>{const r=(m.sk||{}).trait_feu;if(!r)return Math.max(1,Math.floor((m.I||1)/4));const [k,dd]=skVal('trait_feu','dice',r);return k*(dd+1)/2+Math.floor((m.I||1)/2)};
const dmAvg=(t,m)=>(SHEETS[t]&&SHEETS[t].caster)?spellAvg(m):(t==='troll_for'?7:(m.d+1)/2)+m.db;
// FP brut d'une créature face au PJ de référence (Lanchester : √(PV × dégâts/tour) des deux côtés), corrigé des capacités non modélisées
function fpRaw(t,m,ref){const P=refPJ(ref),F=SHEETS[t]||{};return Math.sqrt(m.pv*(F.caster||F.autoHit?0.95:pHit(m.hit,P.def))*dmAvg(t,m)/(P.pv*pHit(P.hit,m.def)*P.dm))*(typeof F.fpM==='function'?F.fpM(m.lv):(F.fpM||1))}
// FP d'une créature de niveau lv quand l'étage (niveau de référence) vaut ref
// échelle absolue : un PJ de niveau 1 sans objet magique vaut 1 FP. Un PJ équipé des objets enchantés de son étage vaut 1 + 0,2 × (niveau − 1) (0,31 d'après le butin, ramené à 0,2 par simulation de contrôle)
// (simulation du butin à 2 % par créature + coffres) ; sans objet magique : 1 + 0,125 × (niveau − 1)
const fpPJ=lv=>1+0.2*(lv-1),fpPJnu=lv=>1+0.125*(lv-1),gearR=lv=>fpPJ(lv)/fpPJnu(lv);
// FP absolu d'une créature de niveau lv
const FPA={};
function fpAbs(t,lv){const k=t+'|'+lv;if(FPA[k]!=null)return FPA[k];return FPA[k]=Math.round(fpRaw(t,monStats(t,lv),lv)*fpPJnu(lv)*100)/100}
// FP d'une créature de niveau lv face à un PJ équipé de l'étage (niveau de référence ref) : sert au budget des salles
function fpVs(t,lv,ref){return Math.round(fpAbs(t,lv)/fpPJ(ref)*100)/100}
const MSC={};
function monStats(t,lv){const key=t+'|'+lv;if(MSC[key])return MSC[key];return MSC[key]=fpTune(t,monStats0(t,lv))}
function monStats0(t,lv){if(SHEETS[t]){const F=SHEETS[t],b=MONSTERS[t],N=NATURES[b.nat],c=sheetCars(t,lv),sk={};for(const id of F.sk){const r=sheetRank(id,c,lv);if(r)sk[id]=r}
    const Fo=c.for,D=c.dex,C=c.con,W=c.sag,esq=sk.esquive?skVal('esquive','def',sk.esquive):0,rob=sk.robustesse?skVal('robustesse','pv',sk.robustesse):0;
    const st=F.wst==='dex'?D:F.wst==='for'?Fo:Math.max(Fo,D),mr=lv>=15?5:lv>=10?4:lv>=6?3:lv>=3?2:1;
    return {nom:b.nom,lv,img:b.img,col:b.col,rg:F.wrg||b.rg||1,d:F.wd||N.d,db:Math.floor((F.wst?st:(N.st2?Math.max(Fo,D):Fo))/4),hit:D,dex:D,
      pv:F.pvf?F.pvf(c,lv):(F.pvb!=null?F.pvb:N.pvb)+2*C+2*(lv-1)+rob,def:8+Math.floor(D/4)+esq+(F.defB||0),
      pm:F.pm0?0:Math.max(1,(F.pmBase!=null?F.pmBase:2)+Math.floor(D/2)/2),xp:10*lv*(F.xpM||1),po:[1,2+lv],dd:8+Math.floor(lv/2),F:Fo,D,C,W,I:c.int,c,sk,pp:F.noPP?0:W,ai:F.ai,mr,arme:F.arme,rage:!!F.rage,regen:!!F.regen,sz:b.sz||1,und:!!F.und,autoHit:!!F.autoHit,msk:Object.fromEntries(Object.entries(F.msk||{}).map(([k,L])=>[k,L.filter(x=>x<=lv).length]).filter(([,r])=>r)),complete:1}}
  return monStatsOld(t,lv)}
function fpTune(t,m){const F=SHEETS[t];if(!F||!F.fp)return m;const k=F.fp*gearR(m.lv)/fpRaw(t,m,m.lv),dm0=dmAvg(t,m),pv0=m.pv;m.pv0=pv0;m.db0=m.db;
  // tune:'pv' : tout l'ajustement passe dans les PV (lanceurs de sorts, boss : pas de coups démesurés) ; tune:'mix' : dégâts au plus ×1,5, le reste en PV
  const kd=F.tune==='pv'?1:F.tune==='mix'?Math.min(k,1.5):k;m.db=Math.max(0,m.db+Math.round((kd-1)*dm0));m.pv=Math.max(1,Math.round(pv0*k*k*dm0/dmAvg(t,m)));m.fp=F.fp;m.xp=Math.round(10*F.fp*m.lv);return m}
function monStatsOld(t,lv){const b=MONSTERS[t],N=NATURES[b.nat],c=autoCars(natPoints(N,lv),b.sp,lv),F=c.for,D=c.dex,C=c.con;
  const ranged=b.sp==='dex'&&N.rgDex,d=ranged?N.rgDex.d:N.d;
  return {nom:b.nom,lv,img:b.img,col:b.col,rg:b.rg,d,db:Math.floor((ranged?D:N.st2?Math.max(F,D):F)/4),hit:D,dex:D,
    pv:N.pvb+2*C+2*(lv-1),def:8+Math.floor(D/4),pm:Math.max(1,2+Math.floor(D/2)/2+(N.pmB||0)),xp:10*lv,po:[1,2+lv],dd:8+Math.floor(lv/2),F,D,C}}
const defaultMonLevel=(t,floor)=>Math.max(1,floor+1);
// natures possibles à un étage (k à partir de 1)
const naturesAt=k=>Object.keys(NATURES).filter(n=>NATURES[n].fl[0]<=k&&k<=NATURES[n].fl[1]);
// portraits jouables (illustration complète dans assets/img, jeton dans assets/tok) — ordre d'affichage : CON, FOR, DEX, INT, SAG
const PORTRAITS=[];
{const L={humain:{h:['con','for','dex','int'],f:['for','int','sag']},nain:{h:['con','for','dex','int','sag'],f:['con','for','dex','sag']},
  elfe:{h:['con','for','dex','int'],f:['for','dex','int','sag']},gnome:{h:['for','dex','int','sag'],f:['for','dex','int','sag']}};
 for(const r in L)for(const sx of ['h','f'])for(const c of L[r][sx])PORTRAITS.push({id:`${r}_${sx}_${c}`,r,sx})}
const ATTITUDES={neutre:'Neutre',allie:'Allié',ennemi:'Ennemi'};

// ---- fiche ----
function newSheet(){return {nm:'',r:'',sx:'',img:'',c:[1,1,1,1,1],pc:0,pk:0,lv:1,xp:0,po:START_PO,sk:{},eq:{},bag:[],pv:0,pp:0,ko:0,bf:{},ok:0}}
// plafond d'une caractéristique : 10 au niveau 1, 20 ensuite
const carCap=s=>s.lv<=1?CREATE_MAX:CAR_MAX;
// caractéristique de base (prérequis) et caractéristique effective (bonus d'objets, puis division par 2 des contreparties)
const carBase=(s,k)=>s.c[CARS.indexOf(k)];
function car(s,k){let v=carBase(s,k);if(!s.eq)return v;let half=false;
  for(const it of eqItems(s)){if(it.half===k)half=true;for(const e of (it.fx||[]))if(e.car===k)v+=e.v}return half?Math.floor(v/2):v}
// les bonus d'objets ne comptent jamais pour les prérequis
const meets=(s,req)=>!req||Object.keys(req).every(k=>carBase(s,k)>=req[k]);
// rang d'une compétence : le plus fort entre le personnage et ses objets (sans cumul)
const skAll=s=>{const o={...(s.sk||{})},x=s.eq?eqFx(s).skill:{};for(const id in x)o[id]=Math.max(o[id]|0,x[id]);return o};
function derive(s){
  const F=car(s,'for'),D=car(s,'dex'),I=car(s,'int'),W=car(s,'sag'),C=car(s,'con'),SK=skAll(s),R=id=>SK[id]|0,bf=s.bf||{},X=eqFx(s);
  // mercenaire sans arme : il se bat comme à l'épée courte (FOR ≥ DEX) ou comme à l'arc court (DEX > FOR)
  const w=ITEMS[s.eq.m1]||(s.mcw?(F>=D?{...ITEMS.epee_courte,nom:'Poings (comme une épée courte)'}:{...ITEMS.arc_court,nom:'Pierres lancées (comme un arc court)'}):null),m2=ITEMS[s.eq.m2]||null,sh=m2&&m2.cat==='bouclier'?m2:null,ar=ITEMS[s.eq.ar]||null;
  const pvMax=((RACES[s.r]||{}).pvb||10)+2*C+2*(s.lv-1)+(R('robustesse')?skVal('robustesse','pv',R('robustesse')):0)+X.pv;
  const ppMax=W+X.pp;
  const pm=Math.max(1,2+Math.floor(D/2)/2+(ar&&ar.pm||0)+X.pm); // vitesse au demi-PM près
  const gear=eqItems(s).reduce((a,it)=>a+(it.defCon?Math.floor(C/4):(it.def||0)),0);
  const def=8+gear+X.def+Math.floor(D/4)+(R('esquive')?skVal('esquive','def',R('esquive')):0)
    +(sh&&R('maitrise_bouclier')?skVal('maitrise_bouclier','def',R('maitrise_bouclier')):0)+(bf.bou?(bf.bouV||2):0);
  const red=(sh&&R('maitrise_bouclier')?skVal('maitrise_bouclier','red',R('maitrise_bouclier')):0)+(bf.pierre?(bf.pierreV||0):0);
  const st=w?w.st:['for'],dmgStat=Math.max(...st.map(k=>car(s,k)));
  // attaque de base : dé de l'arme + FOR/4 ou DEX/4
  const rg=w?(w.rg>1&&!w.reach?w.rg+X.rng:w.rg):1;
  return {pvMax,ppMax,pm,def,red,weapon:w,wName:w?w.nom:'Mains nues',d:w?w.d:2,rg,jet:!!(w&&w.jet),reach:!!(w&&w.reach),reload:!!(w&&w.reload),
    dmgB:Math.floor(dmgStat/4)+X.dmg+(bf.ben?(bf.benD||0):0),hit:D+(bf.ben?(bf.benH||2):0)+X.hit,intB:X.spell,ini:X.ini,defl:X.defl,sure:X.sure,kick:X.kick,poison:X.poison,F,D,I,W,C};
}
const xpNext=lv=>XP_LV*lv,XP_LV=1350; // XP pour passer au niveau suivant (calibrée par simulation : 225 combats par étage)
// ---- dés ----
const die=(n,rnd)=>1+Math.floor((rnd||Math.random)()*n);
// ---- groupes d'apparition : chaque zone (groupe de salles) tire un groupe selon son étage ----
// équipes des liches (squelettes du même niveau)
const LICH_TEAM={liche_for:['squelette_con','squelette_int','squelette_dex'],liche_int:['squelette_con','squelette_for','squelette_dex'],liche_sag:['squelette_for','squelette_for','squelette_for','squelette_dex','squelette_dex']};
const SPAWN_GROUPS=[
  {nom:'Rats et gobelins',fam:['rat','gobelin'],coffre:1},
  {nom:'Peaux-vertes',fam:['gobelin','orc','troll'],coffre:1},
  {nom:'Crypte des rats',fam:['rat','squelette','liche'],cercueil:1},
  {nom:'Repaire d’araignées',fam:['araignee','araignee_geante'],cercueil:1,toile:1},
  {nom:'Ossuaire',fam:['squelette','zombie','liche'],cercueil:1},
  {nom:'Tombeau hanté',fam:['squelette','zombie','liche','spectre'],cercueil:1},
  {nom:'Sanctuaire de la liche',fam:['liche','spectre'],cercueil:1}];
// chance (%) de chaque groupe selon l'étage (1 à 20)
const SPAWN_TABLE=[[82,6,3,3,2,2,2],[41,27,17,6,3,3,3],[35,29,21,8,3,2,2],[27,31,24,10,4,2,2],[20,31,27,13,5,2,2],[15,28,29,17,6,3,2],[10,27,28,21,9,3,2],
  [7,23,27,25,12,4,2],[5,18,25,28,16,6,2],[4,14,21,28,21,9,3],[3,10,17,29,25,12,4],[2,7,13,26,29,17,6],[2,5,9,22,31,22,9],[2,4,6,18,30,27,13],
  [2,3,5,13,28,31,18],[2,3,4,10,24,33,24],[2,3,3,7,20,34,31],[3,3,3,6,16,33,36],[3,3,3,5,13,31,42],[3,3,3,4,10,28,49]];
// personnages prêts (équipement d'une valeur de 20 po, donc 0 po ; une fiche réinitialisée repart de la création libre avec 20 po), proposés à l'arrivée d'un joueur si le nom n'est pas déjà pris (caractéristiques dans l'ordre FOR, DEX, INT, SAG, CON)
const PRESETS=[
  {id:'bretteur',nm:'Bretteur',r:'humain',sx:'h',sp:'for',c:[4,8,1,1,8],sk:{esquive:1},eq:{m1:'epee_courte',m2:'bouclier',ar:'cuir'},po:0},
  {id:'archer',nm:'Archer',r:'elfe',sx:'h',sp:'dex',c:[1,10,1,3,6],sk:{frappe_precise:1},eq:{m1:'arc_court',ar:'cuir',bo:'bottes_cuir'},po:0},
  {id:'tank',nm:'Tank',r:'nain',sx:'h',sp:'con',c:[4,7,1,1,10],sk:{maitrise_bouclier:1},eq:{m1:'epee_courte',m2:'bouclier',ar:'cuir'},po:0},
  {id:'guerisseuse',nm:'Guérisseuse',r:'gnome',sx:'f',sp:'sag',c:[1,2,4,8,5],sk:{trait_magique:1,soin:1},eq:{m1:'baguette',ar:'cuir',ca:'calotte',bo:'bottes_cuir'},po:0},
  {id:'elfe_mage',nm:'Elfe-mage',r:'elfe',sx:'f',sp:'dex',c:[1,4,6,6,4],sk:{trait_feu:1},eq:{m1:'arc_court',ar:'cuir',bo:'bottes_cuir'},po:0},
  {id:'gnome_mage',nm:'Gnome-mage',r:'gnome',sx:'h',sp:'int',c:[1,2,8,6,3],sk:{trait_magique:1,trait_feu:1},eq:{m1:'baguette',ar:'cuir',ca:'calotte',bo:'bottes_cuir'},po:0},
  {id:'lanciere',nm:'Lancière',r:'elfe',sx:'f',sp:'for',c:[6,8,1,2,4],sk:{coup_puissant:1},eq:{m1:'lance',m2:'bouclier'},po:0},
  {id:'mini_tank',nm:'Mini-tank',r:'gnome',sx:'f',sp:'for',c:[4,6,1,1,8],sk:{esquive:1,maitrise_bouclier:1},eq:{m1:'lance',m2:'bouclier'},po:0}];
root.GR={LICH_TEAM,fpAbs,fpPJ,fpPJnu,PRESETS,refPJ,fpVs,fpRaw,XP_LV,SPAWN_GROUPS,SPAWN_TABLE,SHEETS,sheetCars,sheetRank,BASE_ITEMS,FX,FX_POOL,RARITY,CAT_W,rollLoot,magicItem,rollFx,EQ_SLOTS,eqItems,eqFx,carBase,skAll,raceGain,raceTotal,RANK_LV,RANK_COST,skMax,skVal,skReq,skLv,rankProblem,OLD_ITEMS,NATURES,SPECS,autoCars,natPoints,naturesAt,wanderStock,PORTRAITS,ATTITUDES,carCap,CARS,CAR_NAME,RACES,START_PO,CREATE_MAX,CAR_MAX,ITEMS,SHOP_BASE,BAG,SKILLS,ppCost,MONSTERS,monStats,defaultMonLevel,newSheet,car,meets,derive,xpNext,die};
})(typeof window!=='undefined'?window:globalThis);
