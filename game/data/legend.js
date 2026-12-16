// 既存の品を上書きせず、図鑑・装備・展示で同じIDを使う。
import { GEAR, GEAR_IDS } from './gear.js';
import { ICON_OF } from './iconmodels.js';
import { WORDS } from './words.js';
import { WLOOK } from './volumes.js';
import { VARIANT } from './volvariants.js';
import { ROOK_ITEMS } from './rook.js';
import { stars,royalRook } from './legendSets.js';
import { STAR_POWER, LEGEND as L } from './tune.js';

export const KING = 'starKing';
export const relics = Object.keys(stars);
const palettes = [
  {w:0xfff3b8,s:0xffbe52,d:0x854bb4,k:0x352054,g:0x7adbe5,y:0xeaffff},
  {h:0x492e70,b:0x5b3a91,t:0xffda86,l:0x5ceeee,m:0xffffc1,e:0xafefff},
  {h:0x382440,b:0x80549f,g:0xffb74a,y:0xffefd8,o:0xff9485,f:0xffdf87,w:0xffedc2},
];
for (const [i,id] of relics.entries()) {
  const [kind,name,tint,,,,x,y,z]=stars[id];
  GEAR[id] = {slot:'weapon',kind,cost:{starHeart:L.cost},fx:STAR_POWER[id][0]};
  GEAR_IDS.push(id);
  WORDS.name[id]='★ '+name;
  ICON_OF[id]=['weapon'];
  WLOOK[id]={pal:palettes[i]||{w:0xfff8d9,s:tint,d:0x514576,k:0x30243e,h:0x49365e,b:0x362645,
    t:tint,c:tint,g:0xf4b650,y:0xffeb91,gs2:tint,o:tint,l:tint}};
  if(royalRook[id]){
    const shade=0x523378;
    ROOK_ITEMS[id]=Object.assign(GEAR[id],{name,note:royalRook[id],color:tint,shade,form:3});
    Object.assign(WLOOK[id].pal,{C:tint,D:shade});
  }
  if(i<palettes.length)continue;
  VARIANT[id]=(b,o)=>{
    // 斜めに光を拾う星の留め金。双手の展示では左右それぞれに。
    const stud=(u,v,w)=>{
      b.line([u,v,w-2],[u,v,w],'g');
      b.orb(u,v,w,2,2,1,'g',true);
      for(const q of [-1,1])b.put(u+q*2,v,w,'w');
      b.crystal(u,v,w+1,1,2,tint,'w','d');
    };
    if(kind==='twinblade'&&!o.one)for(const q of [-1,1])stud(5*q,6*q,-3*q+2);
    else if(kind==='flipper'&&!o.one)for(const q of [-1,1])stud(6*q,-3*q,3*q+5);
    else stud(x,y,z);
  };
}
WORDS.name.starHeart = '星喰いの心核';
WORDS.from.starHeart = '星喰いの王';
ICON_OF.starHeart = ['gem',0xffb641];

// 手持ちと展示の両方に、環・流星の尾・夜明けの光を造形する。
VARIANT.orbitBlade = b => {
  for (let i=0;i<32;i++) {
    const a=i*Math.PI/16;
    b.put(Math.round(6*Math.cos(a)),Math.round(6*Math.sin(a)),Math.round(3*Math.sin(a)),i%4?'g':'w');
  }
  b.crystal(0,5,3,1,4,'g','w','d');
};
VARIANT.cometBow = b => {
  for(const q of [-1,1]) {
    b.line([3,q*8,0],[11,q*13,0],'l',1);
    b.line([3,q*8,0],[7,q*16,0],'m');
    b.crystal(4,q*9,2,2,3,'l','w','e');
  }
};
VARIANT.dawnStaff = b => {
  for (let i=-3;i<=3;i++) {
    const a=i*Math.PI/6, x=Math.sin(a), y=Math.cos(a);
    b.line([Math.round(7*x),12+Math.round(7*y),0],[Math.round(10*x),12+Math.round(10*y),0],'g',1);
  }
  b.crystal(0,12,0,4,6,'o','w','g');
};
