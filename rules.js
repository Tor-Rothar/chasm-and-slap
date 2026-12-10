// Gouffre et Baffe — règles des personnages, objets, compétences et créatures (pur, sans DOM)
(function(root){
const CARS=['for','dex','int','sag','con'],CAR_NAME={for:'Force',dex:'Dextérité',int:'Intelligence',sag:'Sagesse',con:'Constitution'};
// une seule règle pour tous (PJ, PNJ, créatures) : points de caractéristique au niveau 1 (pc), gagnés par niveau (pcl),
// points de compétence au départ (pk) et par niveau (pkl), PV de base (pvb : PV = pvb + 2 × CON + 2 par niveau)
const RACES={
  humain:{nom:'Humain',pc:12,pk:0,pcl:2,pkl:1,pvb:10},
  elfe:{nom:'Elfe',pc:10,pk:1,pcl:2,pkl:1,pvb:10},
  gnome:{nom:'Gnome',pc:8,pk:2,pcl:2,pkl:1,pvb:10},
  nain:{nom:'Nain',pc:12,pk:0,pcl:2,pkl:1,pvb:10,noCarLv2:true}};
// natures de créatures — d : dé de l'arme naturelle ; rgDex : attaque à distance de la spécialité DEX ; pmB : bonus de PM ; fl : étages d'apparition
const NATURES={
  rat:{nom:'Rat',pc:6,pcl:1,pkl:0,pvb:2,d:4,pmB:1,fl:[1,6],col:'#8a7d6b',sp:{for:['Rat enragé','rat_for'],dex:['Rat éclaireur','rat_dex'],con:['Rat cuirassé','rat_con']}},
  gobelin:{nom:'Gobelin',pc:8,pcl:2,pkl:0,pvb:4,d:6,rgDex:{d:4,rg:4},fl:[2,10],col:'#6f9a4a',sp:{for:['Gobelin guerrier','gobelin_for'],dex:['Gobelin archer','gobelin_dex'],con:['Gobelin costaud','gobelin_for']}},
  squelette:{nom:'Squelette',pc:10,pcl:2,pkl:0,pvb:4,d:6,rgDex:{d:6,rg:6},fl:[5,14],col:'#d8d2c2',sp:{for:['Squelette guerrier','squelette_for'],dex:['Squelette archer','squelette_dex'],con:['Squelette cuirassé','squelette_for']}},
  zombi:{nom:'Zombie',pc:10,pcl:2,pkl:0,pvb:8,d:6,pmB:-1,fl:[8,17],col:'#7a9a5a',sp:{for:['Zombie','zombi_for'],dex:['Zombie vif','zombi_for'],con:['Zombie cuirassé','zombi_con']}},
  liche:{nom:'Liche',pc:12,pcl:2,pkl:1,pvb:8,d:8,rgDex:{d:8,rg:5},fl:[13,20],col:'#6a3a9a',sp:{for:['Liche guerrière','liche_for'],dex:['Liche mage','liche_int'],con:['Liche cuirassée','liche_sag']}}};
const SPECS=['for','dex','con'];
const START_PO=20,CREATE_MAX=10,CAR_MAX=20;
// objets — st : caractéristique des dégâts (for, dex ou les deux), d : dé, rg : portée (1 = contact), h2 : deux mains
// t : premier étage où le marchand errant peut le vendre ; hb/db : bonus au toucher et aux dégâts ; resu : relève un PJ à terre (part des PV)
const ITEMS={
  baton:{nom:'Bâton',slot:'main',st:['for'],d:4,rg:1,intB:1,prix:15,t:1},
  dague:{nom:'Dague',slot:'main',st:['dex'],d:4,rg:1,prix:5,t:1},
  epee_courte:{nom:'Épée courte',slot:'main',st:['for','dex'],d:6,rg:1,prix:10,t:1},
  epee_longue:{nom:'Épée longue',slot:'main',st:['for'],d:8,rg:1,req:{for:8},prix:10,t:1},
  hache2m:{nom:'Hache à deux mains',slot:'main',h2:1,st:['for'],d:12,rg:1,req:{for:12},prix:15,t:1},
  arc_court:{nom:'Arc court',slot:'main',h2:1,st:['dex'],d:4,rg:4,prix:10,t:1},
  arc_long:{nom:'Arc long',slot:'main',h2:1,st:['dex'],d:6,rg:6,prix:15,t:1},
  masse:{nom:'Masse d\'armes',slot:'main',st:['for'],d:10,rg:1,req:{for:10},prix:25,t:5},
  rapiere:{nom:'Rapière',slot:'main',st:['dex'],d:8,rg:1,req:{dex:10},prix:25,t:5},
  arbalete:{nom:'Arbalète',slot:'main',h2:1,st:['dex'],d:10,rg:6,req:{dex:8},prix:30,t:8},
  epee_fine:{nom:'Épée longue +1',slot:'main',st:['for'],d:8,rg:1,hb:1,db:1,req:{for:8},prix:60,t:10},
  arc_elfique:{nom:'Arc long +1',slot:'main',h2:1,st:['dex'],d:6,rg:7,hb:1,db:1,req:{dex:10},prix:60,t:10},
  hache_runique:{nom:'Hache runique +2',slot:'main',h2:1,st:['for'],d:12,rg:1,hb:2,db:2,req:{for:14},prix:120,t:15},
  bouclier:{nom:'Bouclier',slot:'bouclier',def:1,req:{for:4},prix:5,t:1},
  pavois:{nom:'Pavois',slot:'bouclier',def:2,req:{for:8},prix:25,t:5},
  cuir:{nom:'Armure de cuir',slot:'armure',def:1,prix:5,t:1},
  mailles:{nom:'Cotte de mailles',slot:'armure',def:3,req:{con:8},prix:10,t:1},
  plaques:{nom:'Armure de plaques',slot:'armure',def:5,req:{for:10,con:12},pm:-1,prix:15,t:1},
  ecailles:{nom:'Armure d\'écailles',slot:'armure',def:4,req:{con:10},prix:40,t:8},
  plaques_runiques:{nom:'Plaques runiques',slot:'armure',def:7,req:{for:12,con:14},pm:-1,prix:120,t:15},
  potion_soin:{nom:'Potion de soin',slot:'sac',pv:5,prix:5,t:1},
  potion_energie:{nom:'Potion d\'énergie',slot:'sac',pp:5,prix:5,t:1},
  grande_soin:{nom:'Grande potion de soin',slot:'sac',pv:15,prix:15,t:5},
  grande_energie:{nom:'Grande potion d\'énergie',slot:'sac',pp:12,prix:15,t:5},
  potion_resu:{nom:'Potion de résurrection',slot:'sac',resu:0.5,prix:25,t:1},
  grande_resu:{nom:'Grande potion de résurrection',slot:'sac',resu:1,prix:60,t:5}};
// marchand de la salle d'entrée : stock de base sans limite
const SHOP_BASE=['baton','dague','epee_courte','epee_longue','hache2m','arc_court','arc_long','bouclier','cuir','mailles','plaques','potion_soin','potion_energie','potion_resu'];
// marchand errant : stock limité selon l'étage (k = numéro d'étage, à partir de 1)
function wanderStock(k,rnd){const pool=Object.keys(ITEMS).filter(id=>ITEMS[id].t<=k),best=pool.filter(id=>ITEMS[id].t>=Math.max(1,k-6)),out={};
  const n=4+Math.floor(rnd()*4);for(let i=0;i<n;i++){const l=rnd()<0.7&&best.length?best:pool,id=l[Math.floor(rnd()*l.length)];out[id]=(out[id]||0)+1+Math.floor(rnd()*2)}
  for(const id of ['potion_soin','potion_resu'])out[id]=(out[id]||0)+1+Math.floor(rnd()*3);
  if(k>=5)out.grande_resu=(out.grande_resu||0)+1;return out}
const BAG=6;
// compétences — rang 1 seulement pour l'instant ; rangs 1 à 5 coûtent 1,2,3,4,5 points
// k : 'passif' | 'attaque' (cible une créature) | 'soutien' (cible un PJ) | 'soi' (sur soi / le groupe)
const SKILLS={
  coup_puissant:{nom:'Coup puissant',req:{for:6},k:'attaque',desc:'Attaque au contact, dégâts +FOR/2.'},
  frappe_precise:{nom:'Frappe précise',req:{dex:6},k:'attaque',desc:'Attaque, +3 au toucher.'},
  parade:{nom:'Parade',req:{dex:4,sag:4},k:'soi',desc:'−3 au toucher des coups reçus pendant SAG/2 tours (sans action).'},
  maitrise_bouclier:{nom:'Maîtrise du bouclier',req:{for:4,con:4},k:'passif',desc:'+1 en Défense avec un bouclier.'},
  charge:{nom:'Charge',req:{dex:4,for:4},k:'soi',desc:'+3 PM ce tour pour aller au contact (sans action).'},
  esquive:{nom:'Esquive',req:{dex:6},k:'passif',desc:'+1 en Défense.'},
  robustesse:{nom:'Robustesse',req:{con:6},k:'passif',desc:'+5 PV.'},
  trait_magique:{nom:'Trait magique',req:{int:4},k:'attaque',rg:5,free:1,desc:'Touche à coup sûr, dégâts INT/4 (min. 1), portée 5, sans PP.'},
  trait_feu:{nom:'Trait de feu',req:{int:6},k:'attaque',rg:5,desc:'1d20 + INT contre la Défense, dégâts 1d6 + INT/2, portée 5.'},
  bouclier_arcanique:{nom:'Bouclier arcanique',req:{sag:4,int:4},k:'soutien',rg:2,desc:'+2 en Défense pendant SAG/2 tours, portée 2.'},
  detection:{nom:'Détection',req:{int:6},k:'soi',expl:1,desc:'Révèle le pilier du levier, les objets et créatures cachés de la salle.'},
  soin:{nom:'Soin',req:{sag:8},k:'soutien',rg:2,expl:1,desc:'Rend 2 + SAG/2 PV, relève un PJ à terre, portée 2.'},
  benediction:{nom:'Bénédiction',req:{int:4,sag:4},k:'soi',desc:'+2 au toucher pour les PJ de la salle pendant SAG/2 tours.'},
  perception:{nom:'Perception',req:{sag:6},k:'soi',expl:1,desc:'Signale les stèles et les clefs des salles voisines.'},
  apaisement:{nom:'Apaisement',req:{sag:6},k:'attaque',rg:4,desc:'1d20 + SAG ≥ 10 + niveau de la créature : elle se calme SAG/4 tours.'},
  discretion:{nom:'Discrétion',req:{dex:6},k:'soi',expl:1,desc:'1d20 + DEX contre le DD de chaque créature : on passe sans déclencher le combat.'},
  negociation:{nom:'Négociation',req:{sag:8,int:8},k:'passif',desc:'−10 % au shop.'}};
const ppCost=id=>{const s=SKILLS[id];if(!s||s.k==='passif'||s.free)return 0;return s.req.sag?2:1};
// créatures : nature × spécialité (FOR, DEX ou CON), construites avec la règle commune des races
const MONSTERS={};for(const [n,N] of Object.entries(NATURES))for(const sp of SPECS){const [nom,img]=N.sp[sp],rg=sp==='dex'&&N.rgDex?N.rgDex.rg:1;
  MONSTERS[n+'_'+sp]={nom,nat:n,sp,lv:1,img,col:N.col,rg,fl:N.fl}}
// répartition automatique des points : 60 % dans la spécialité, le reste partagé entre les deux autres (plafond 10 au niveau 1, 20 ensuite)
function autoCars(total,sp,lv,others){const cap=lv<=1?10:20,ks=others||SPECS,o=ks.filter(k=>k!==sp),c={for:1,dex:1,int:1,sag:1,con:1};
  let main=Math.ceil(total*0.6),rest=total-main;c[sp]+=main;
  if(c[sp]>cap){rest+=c[sp]-cap;c[sp]=cap}
  for(let i=0;rest>0&&i<400;i++){const k=o[i%o.length];if(c[k]<cap){c[k]++;rest--}}
  return c}
const natPoints=(N,lv)=>N.pc+N.pcl*(lv-1);
function monStats(t,lv){const b=MONSTERS[t],N=NATURES[b.nat],c=autoCars(natPoints(N,lv),b.sp,lv),F=c.for,D=c.dex,C=c.con;
  const ranged=b.sp==='dex'&&N.rgDex,d=ranged?N.rgDex.d:N.d;
  return {nom:b.nom,lv,img:b.img,col:b.col,rg:b.rg,d,db:Math.floor((ranged?D:F)/2),hit:D,dex:D,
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
const car=(s,k)=>s.c[CARS.indexOf(k)];
const meets=(s,req)=>!req||Object.keys(req).every(k=>car(s,k)>=req[k]);
function derive(s){
  const F=car(s,'for'),D=car(s,'dex'),I=car(s,'int'),W=car(s,'sag'),C=car(s,'con');
  const w=ITEMS[s.eq.m1]||null,sh=ITEMS[s.eq.m2]&&ITEMS[s.eq.m2].slot==='bouclier'?ITEMS[s.eq.m2]:null,ar=ITEMS[s.eq.ar]||null;
  const pvMax=((RACES[s.r]||{}).pvb||10)+2*C+2*(s.lv-1)+(s.sk.robustesse?5:0);
  const ppMax=W;
  const pm=Math.max(1,2+Math.floor(D/2)/2+(ar&&ar.pm||0)); // vitesse au demi-PM près
  const def=8+(ar?ar.def:0)+(sh?sh.def:0)+Math.floor(D/4)+(s.sk.esquive?1:0)+(sh&&s.sk.maitrise_bouclier?1:0)+(s.bf.bou?2:0);
  const st=w?w.st:['for'],dmgStat=Math.max(...st.map(k=>car(s,k)));
  return {pvMax,ppMax,pm,def,weapon:w,wName:w?w.nom:'Mains nues',d:w?w.d:2,rg:w?w.rg:1,dmgB:Math.floor(dmgStat/2)+((w&&w.db)||0),hit:D+(s.bf.ben?2:0)+((w&&w.hb)||0),intB:(w&&w.intB)||0,F,D,I,W,C};
}
const xpNext=lv=>100*lv;
// ---- dés ----
const die=(n,rnd)=>1+Math.floor((rnd||Math.random)()*n);
root.GR={NATURES,SPECS,autoCars,natPoints,naturesAt,wanderStock,PORTRAITS,ATTITUDES,carCap,CARS,CAR_NAME,RACES,START_PO,CREATE_MAX,CAR_MAX,ITEMS,SHOP_BASE,BAG,SKILLS,ppCost,MONSTERS,monStats,defaultMonLevel,newSheet,car,meets,derive,xpNext,die};
})(typeof window!=='undefined'?window:globalThis);
