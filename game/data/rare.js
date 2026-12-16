// カード提示時に抽選したIDを、そのまま出現・図鑑・報酬に使う。
import { RARE as R } from './tune.js';

export const RARITIES = {
  dawnBoar: ['朝露の金猪',['grass'],'boar',0xe09a39,0x69f7ba,'朝露を全部集めてから走る。一歩目で半分こぼす。'],
  duskFox: ['夕映えの砂狐',['desert'],'fennec',0xd45e47,0xffca60,'夕焼けに紛れて昼寝をする。朝焼けでも、もう一度寝る。'],
  moonHare: ['月白うさぎ',['snow'],'bunny',0x9ee5fa,0x779aff,'月まで跳べた夜も、足あとだけは雪の上に残った。'],
  sunShell: ['日輪甲虫',['volcano'],'lavaBeetle',0x962b46,0xff983c,'背中に日が昇る。寝返りを打つと近所の朝がやり直しになる。'],
  mossOwl: ['苔むす賢者',['forest'],'owlMage',0x38736c,0xaff564,'考え込んでいたら苔が生えた。何を考えていたかは、苔に聞いてほしい。'],
  roseCrab: ['薔薇水晶ガニ',['crystal'],'crystalCrab',0xea779e,0xffcfec,'片方のハサミで花束を作り、もう片方で丁寧に切りそろえる。残るのは茎。'],
  groveWing: ['花冠のミツバチ',['grass','forest'],'bee',0xf59e36,0xff81bc,'草原で花粉を集め、森で花を届ける。送り主も受取人も本人。'],
  kilnFox: ['蜃気楼の双尾',['desert','volcano'],'fennec',0x5e3d97,0xff663b,'尾がふたつ見えるのは暑さのせい。数えてみたら本当にふたつあった。'],
  iceLuna: ['氷鏡の夜蝶',['snow','crystal'],null,0x588eea,0x82fbff,'羽の模様は夜空の地図。裏返すと帰り道になる。'],
  lantern: ['宵灯の女帝',['garden'],null,0x843989,0xffb244,'消灯の見回り中。最後の一灯を探して、朝まで自分の光を追っている。'],
};
export const tier = id => id==='lantern' ? 3 : RARITIES[id]?.[1].length || 0;
export function rarePick(dim, other, roll, rnd) {
  if (dim==='garden') return 'lantern';
  if (dim===other || roll<R.first) return null; // 共鳴は中ボスを優先
  let native;
  for (const [id,[,ds]] of Object.entries(RARITIES)) {
    if (!ds.includes(dim)) continue;
    if (ds.length===1) native=id;
    else if (ds.includes(other) && rnd()<R.pair) return id;
  }
  return native && rnd()<R.native ? native : null;
}

// 金の冠と、種ごとに異なる飾り。原型の歩行・攻撃の全こまに追従。
const gold=0xffcb57, light=0xfff3be;
function decorate(id,boxes,glow) {
  const s=R.scale, out=boxes.map(b=>[...b.slice(0,6).map(n=>n*s), b[6]]);
  const h=Math.max(...out.map(b=>b[4]+b[1]/2));
  out.push([.48,.09,.32,0,h+.06,0,gold],[.16,.2,.15,0,h+.18,0,glow],[.08,.08,.08,0,h+.3,0,light]);
  // 通常敵の描画バッファ（最大32箱）を増やさない。
  if (id==='mossOwl') return out;
  for(const sign of [-1,1]) {
    const add=(x,y,z,w,c)=>out.push([w,w,w,x*sign,y,z,c]);
    if (id!=='groveWing' && id!=='roseCrab') add(.2,h+.15,0,.12,gold);
    if(id==='kilnFox') {
      for(let j=0;j<4;j++) add(.13+j*.1,.28+j*.12,-.44-j*.13,.24,j===3?light:glow);
    } else if (id==='groveWing') {
      add(.32,h+.14,0,.2,glow);
    } else if (id==='roseCrab' || id==='sunShell') {
      out.push([.15,.38,.17,.34*sign,h-.12,-.17,glow]); if (id==='sunShell') add(.34,h+.1,-.17,.12,light);
    } else {
      add(.32,h-.11,-.14,.14,glow); add(.42,h-.03,-.18,.1,light);
    }
  }
  return out;
}
// 灯籠の腹・触角・二段の羽。構えると羽を広げ、中央の光が白くなる。
function moth(flap,charge,queen) {
  const a=[[.48,.66,.46,0,.43,0,'a'],[.62,.46,.54,0,.86,.08,'a'],
    [.52,.4,.5,0,.44,0,charge?light:'g'],[.58,.07,.56,0,.22,0,gold],
    [.58,.07,.56,0,.66,0,gold],[.12,.16,.13,0,.1,0,'g'],[.17,.17,.14,0,1.14,.1,gold]];
  for (const side of [-1,1]) {
    const box=(x,y,z,w,h,d,c)=>a.push([w,h,d,x*side,y,z,c]);
    box(.15,.87,.36,.1,.15,.06,'e'); box(.15,.91,.4,.055,.055,.02,light);
    if (queen) {
      box(.23,1.23,.12,.13,.38,.18,gold);
      box(.23,1.43,.12,.1,.1,.1,0xff708d);
    } else {
      box(.21,1.16,.04,.055,.22,.05,gold); box(.29,1.29,.04,.13,.13,.12,'g');
    }
    box(.49,.7,-.05,.48,.74,.14,'a'); box(.83,queen?1.1:.97,flap,.36,queen ? .94:.62,.15,'g');
    box(.83,.98,flap+.09,.2,.26,.06,'a'); box(.83,.98,flap+.14,.105,.105,.04,light);
    box(1.04,queen?1.53:1.21,flap,.12,queen ? .48:.3,.14,gold); box(.63,.36,flap,.36,.3,.16,'g');
    box(.7,.16,flap,.13,queen ? .54:.22,.12,gold); box(.4,.42,.27,.1,.1,.16,light);
  }
  if (queen) {
    a.push([.6,.12,.2,0,1.11,.14,gold]);
    return a.map(b=>[...b.slice(0,6).map(n=>n*R.queenScale),b[6]]);
  }
  return a;
}
export function addRares(foes) {
  for (const [id,[name,,base,a,g]] of Object.entries(RARITIES)) {
    const rank=tier(id), d=foes[base];
    let def;
    if (!base) {
      const wing=(flap,charge=false)=>moth(flap,charge,rank===3);
      def={act:'shoot',...R.moth,size:1.7,
        fan:rank===3?R.guardianFan:R.fan,look:{fly:.52,fps:6,sway:.09},die:'pop',
        pal:{a,g,e:0x1f1636},model:wing(-.18),model2:wing(.18),poses:{wind:wing(0,true),hit:wing(.1)}};
    } else {
      const skin=parts=>decorate(id,parts,g);
      def={...d,r:d.r*R.scale,spd:d.spd*R.speed,pal:{...d.pal,a,g,w:light},
        model:skin(d.model),model2:skin(d.model2||d.model),
        poses:Object.fromEntries(Object.entries(d.poses||{}).map(([k,v])=>[k,skin(v)]))};
      if (rank===2) def.atk={...d.atk,reach:d.atk.reach*R.reach,cd:d.atk.cd*R.cooldown};
      if (id==='mossOwl') Object.assign(def,{fan:R.fan,fanA:R.moth.fanA});
    }
    const hp=rank===3 ? R.guardianHp : rank===2 ? R.echoHp : Math.max(R.floor,d.hp*R.hp);
    foes[id]={...def,name,hp,rareRank:rank};
  }
}
