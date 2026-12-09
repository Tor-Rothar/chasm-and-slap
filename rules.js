// Gouffre et Baffe — règles des personnages, objets, compétences et créatures (pur, sans DOM)
(function(root){
const CARS=['for','dex','int','sag','con'],CAR_NAME={for:'Force',dex:'Dextérité',int:'Intelligence',sag:'Sagesse',con:'Constitution'};
const RACES={
  humain:{nom:'Humain',pc:12,pk:0},
  elfe:{nom:'Elfe',pc:10,pk:1},
  gnome:{nom:'Gnome',pc:8,pk:2},
  nain:{nom:'Nain',pc:12,pk:0,noCarLv2:true}};
const START_PO=20,CREATE_MAX=10,CAR_MAX=20;
// objets — st : caractéristique des dégâts (for, dex ou les deux), d : dé, rg : portée (1 = contact), h2 : deux mains
const ITEMS={
  baton:{nom:'Bâton',slot:'main',st:['for'],d:4,rg:1,intB:1,prix:15},
  dague:{nom:'Dague',slot:'main',st:['dex'],d:4,rg:1,prix:5},
  epee_courte:{nom:'Épée courte',slot:'main',st:['for','dex'],d:6,rg:1,prix:10},
  epee_longue:{nom:'Épée longue',slot:'main',st:['for'],d:8,rg:1,req:{for:8},prix:10},
  hache2m:{nom:'Hache à deux mains',slot:'main',h2:1,st:['for'],d:12,rg:1,req:{for:12},prix:15},
  arc_court:{nom:'Arc court',slot:'main',h2:1,st:['dex'],d:4,rg:4,prix:10},
  arc_long:{nom:'Arc long',slot:'main',h2:1,st:['dex'],d:6,rg:6,prix:15},
  bouclier:{nom:'Bouclier',slot:'bouclier',def:1,req:{for:4},prix:5},
  cuir:{nom:'Armure de cuir',slot:'armure',def:1,prix:5},
  mailles:{nom:'Cotte de mailles',slot:'armure',def:3,req:{con:8},prix:10},
  plaques:{nom:'Armure de plaques',slot:'armure',def:5,req:{for:10,con:12},pm:-1,prix:15},
  potion_soin:{nom:'Potion de soin',slot:'sac',pv:5,prix:5},
  potion_energie:{nom:'Potion d\'énergie',slot:'sac',pp:5,prix:5}};
const SHOP_BASE=['baton','dague','epee_courte','epee_longue','hache2m','arc_court','arc_long','bouclier','cuir','mailles','plaques','potion_soin','potion_energie'];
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
// créatures (niveau de base) — par niveau en plus : +4 PV, +1 au toucher et en Défense tous les 2 niveaux
const MONSTERS={
  rat_cuirasse:{nom:'Rat cuirassé',lv:1,pv:9,def:12,hit:3,d:4,db:0,dex:2,pm:4,xp:20,po:[0,2],dd:8,col:'#8a7d6b',img:'rat_con'},
  rat_eclaireur:{nom:'Rat éclaireur',lv:1,pv:5,def:11,hit:4,d:4,db:0,dex:5,pm:6,xp:15,po:[0,2],dd:9,col:'#7d8a5b',img:'rat_dex'},
  rat_enrage:{nom:'Rat enragé',lv:1,pv:6,def:10,hit:3,d:6,db:1,dex:3,pm:5,xp:18,po:[0,2],dd:8,col:'#9a5b4b',img:'rat_for'},
  gobelin:{nom:'Gobelin',lv:1,pv:8,def:11,hit:3,d:6,db:0,dex:4,pm:4,xp:20,po:[1,4],dd:10,col:'#6f9a4a'},
  squelette:{nom:'Squelette guerrier',lv:2,pv:13,def:13,hit:4,d:6,db:1,dex:2,pm:3,xp:35,po:[2,6],dd:9,col:'#d8d2c2',img:'squelette_for'},
  squelette_archer:{nom:'Squelette archer',lv:2,pv:10,def:12,hit:5,d:6,db:1,rg:6,dex:4,pm:4,xp:35,po:[2,6],dd:11,col:'#6a8a3a',img:'squelette_dex'},
  squelette_mage:{nom:'Squelette mage',lv:3,pv:11,def:11,hit:5,d:8,db:2,rg:5,dex:3,pm:3,xp:50,po:[3,8],dd:10,col:'#5a4a9a',img:'squelette_int'},
  zombi:{nom:'Zombie',lv:2,pv:16,def:9,hit:4,d:8,db:1,dex:1,pm:3,xp:40,po:[1,4],dd:7,col:'#7a9a5a',img:'zombi_for'},
  orc:{nom:'Orc',lv:2,pv:16,def:11,hit:4,d:8,db:2,dex:2,pm:4,xp:45,po:[3,8],dd:11,col:'#5c7a3a'},
  zombi_cuirasse:{nom:'Zombie cuirassé',lv:3,pv:24,def:13,hit:4,d:6,db:2,dex:0,pm:2,xp:60,po:[2,6],dd:6,col:'#a06a3a',img:'zombi_con'},
  liche_roi:{nom:'Roi liche',lv:6,pv:45,def:15,hit:7,d:10,db:3,dex:3,pm:3,xp:300,po:[20,40],dd:14,col:'#b0302a',img:'liche_for'},
  liche_mage:{nom:'Liche mage',lv:6,pv:32,def:13,hit:7,d:8,db:3,rg:5,dex:3,pm:3,xp:280,po:[15,30],dd:14,col:'#6a3a9a',img:'liche_int'},
  necromancien:{nom:'Liche nécromancienne',lv:6,pv:34,def:13,hit:6,d:6,db:2,rg:4,dex:3,pm:3,xp:280,po:[15,30],dd:14,col:'#4a2a6a',img:'liche_sag'}};
// portraits jouables (illustration complète dans assets/img, jeton dans assets/tok) — ordre d'affichage : CON, FOR, DEX, INT, SAG
const PORTRAITS=[
  {id:'humain_con',r:'humain',sx:'h'},{id:'humain_for',r:'humain',sx:'h'},{id:'humain_int',r:'humain',sx:'f'},{id:'humain_sag',r:'humain',sx:'f'},
  {id:'nain_con',r:'nain',sx:'h'},{id:'nain_for',r:'nain',sx:'h'},{id:'nain_dex',r:'nain',sx:'f'},{id:'nain_sag',r:'nain',sx:'f'},
  {id:'elfe_for',r:'elfe',sx:'h'},{id:'elfe_dex',r:'elfe',sx:'h'},{id:'elfe_int',r:'elfe',sx:'f'},{id:'elfe_sag',r:'elfe',sx:'f'},
  {id:'gnome_for',r:'gnome',sx:'h'},{id:'gnome_dex',r:'gnome',sx:'h'},{id:'gnome_int',r:'gnome',sx:'f'},{id:'gnome_sag',r:'gnome',sx:'f'}];
const ATTITUDES={neutre:'Neutre',allie:'Allié',ennemi:'Ennemi'};
function monStats(t,lv){const b=MONSTERS[t],up=Math.max(0,lv-b.lv);
  return {...b,lv,pv:b.pv+4*up,def:b.def+Math.floor(up/2),hit:b.hit+Math.floor(up/2),xp:Math.round(b.xp*(1+up*0.5)),dd:b.dd+Math.floor(up/2)}}
const defaultMonLevel=(t,floor)=>MONSTERS[t].lv+2*floor;

// ---- fiche ----
function newSheet(){return {nm:'',r:'',sx:'',img:'',c:[1,1,1,1,1],pc:0,pk:0,lv:1,xp:0,po:START_PO,sk:{},eq:{},bag:[],pv:0,pp:0,ko:0,bf:{},ok:0}}
// plafond d'une caractéristique : 10 au niveau 1, 20 ensuite
const carCap=s=>s.lv<=1?CREATE_MAX:CAR_MAX;
const car=(s,k)=>s.c[CARS.indexOf(k)];
const meets=(s,req)=>!req||Object.keys(req).every(k=>car(s,k)>=req[k]);
function derive(s){
  const F=car(s,'for'),D=car(s,'dex'),I=car(s,'int'),W=car(s,'sag'),C=car(s,'con');
  const w=ITEMS[s.eq.m1]||null,sh=ITEMS[s.eq.m2]&&ITEMS[s.eq.m2].slot==='bouclier'?ITEMS[s.eq.m2]:null,ar=ITEMS[s.eq.ar]||null;
  const pvMax=10+2*C+2*(s.lv-1)+(s.sk.robustesse?5:0);
  const ppMax=W;
  const pm=Math.max(1,2+Math.floor(D/4)+(ar&&ar.pm||0));
  const def=8+(ar?ar.def:0)+(sh?sh.def:0)+Math.floor(D/4)+(s.sk.esquive?1:0)+(sh&&s.sk.maitrise_bouclier?1:0)+(s.bf.bou?2:0);
  const st=w?w.st:['for'],dmgStat=Math.max(...st.map(k=>car(s,k)));
  return {pvMax,ppMax,pm,def,weapon:w,wName:w?w.nom:'Mains nues',d:w?w.d:2,rg:w?w.rg:1,dmgB:Math.floor(dmgStat/2),hit:D+(s.bf.ben?2:0),intB:(w&&w.intB)||0,F,D,I,W,C};
}
const xpNext=lv=>100*lv;
// ---- dés ----
const die=(n,rnd)=>1+Math.floor((rnd||Math.random)()*n);
root.GR={PORTRAITS,ATTITUDES,carCap,CARS,CAR_NAME,RACES,START_PO,CREATE_MAX,CAR_MAX,ITEMS,SHOP_BASE,BAG,SKILLS,ppCost,MONSTERS,monStats,defaultMonLevel,newSheet,car,meets,derive,xpNext,die};
})(typeof window!=='undefined'?window:globalThis);
