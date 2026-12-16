// 道の色、道幅、目印を置く形（外側へ何マス、南へ何マス）。原点は道の途中
export const COURSES = {
  grass:     [0xf5d78b, .86, [[0,0],[3,1]]],
  desert:    [0xb16a43, .58, [[0,0],[0,3]]],
  snow:      [0x5dc3e4, .73, [[0,0],[1,1],[2,2]]],
  volcano:   [0xfc7542, .28, [[0,0],[1,0],[1,1]]],
  forest:    [0xe9ae65, .66, [[0,0],[2,-1],[4,0]]],
  crystal:   [0xc39dfb, .46, [[0,0],[2,2],[4,0]]],
  slime:     [0x55cba4, .94, [[0,0],[2,1]]],
  awaken:    [0xf88a46, .54, [[0,0],[2,0],[1,2]]],
  sanctuary: [0xfff3ba, .92, [[0,0],[4,0]]],
  gold:      [0xfff0a5, .8, [[0,0],[1,0],[2,0]]],
  gem:       [0x82e2fb, .48, [[0,0],[2,1],[4,2]]],
  star:      [0xe4d88e, .25, [[0,0],[2,2],[3,-1]]],
  garden:    [0xffb469, .63, [[0,0],[2,-2],[2,2],[4,0]]],
  home:      [0xffedb4, 1, []]
};

// 1マスの 台座に 立てる。背の高い主役と小さな脇役を組み合わせる
export function landmark(push, dim, x, z, main, variation) {
  const box = (a,y,b,w,h,d,c,angle=0) => push(x+a,y+h/2,z+b,w,h,d,angle,c,2);
  const slab = (y,w,h,c) => box(0,y,0,w,h,w,c);
  const gold = 0xffce61, white = 0xfff3d4;
  const tree = (h,leaf,top) => {
    slab(0,.45,h,0x835032);
    for (let j=0;j<3;j++) slab(h-.12+j*.33,1.52-j*.37,.34,j===2?top:leaf);
    for (const a of [-1,1]) {
      box(a*.54,h+.22,a*.32,.26,.23,.24,top);
      box(a*.35,h+.15,.6,.17,.18,.16,dim==='slime'?0x92ffda:0xff7954);
    }
  };
  if (dim==='garden') {
    // 琥珀色の灯籠と、足元に灯る小さな道しるべ
    const h=main?1.1+variation*.35:.23;
    slab(0,.68,.13,0x322643); slab(.13,.23,h,0x443459);
    slab(h+.13,.72,.12,gold); slab(h+.25,.56,.55,0xff9748);
    slab(h+.8,.78,.11,0x382d57); slab(h+.91,.5,.12,0x625375);
    slab(h+1.03,.16,.2,gold);
    for (const a of [-1,1]) {
      box(0,h+.31,a*.28,.34,.38,.04,white);
      box(a*.28,h+.31,0,.04,.38,.34,white);
    }
  } else if (dim==='grass' || dim==='slime') {
    if (main) tree(.81 + variation*.49,dim==='grass'?0x699d43:0x269d81,dim==='grass'?0xaad857:0x67e6b4);
    else {
      slab(0,.85,.48,0x976443); slab(.48,.76,.04,0xf7cb89);
      for (const a of [-1,1]) {
        box(a*.22,.5,a*.12,.08,.38,.08,0x548547);
        box(a*.22,.82,a*.12,.29,.18,.29,a>0?white:gold);
      }
    }
  } else if (dim==='forest') {
    const h = main?1+variation*.56:.68, w = main?1.58:1;
    slab(0,.54,h,0xf4cc97); slab(h-.28,.74,.12,white);
    slab(h,w,.15,0xffba7c); slab(h+.15,w,.27,0xb73732); slab(h+.42,w*.69,.22,0xf06439);
    for (const a of [-1,1]) box(a*w*.23,h+.64,a*.13,.2,.05,.19,white);
    box(.12,h+.19,w*.5,.23,.14,.04,white);
  } else if (['desert','gold','awaken'].includes(dim)) {
    const h = main?1.1+variation*.8:.45+variation*.34, stone = dim==='gold'?0xe5ac34:0xd09055;
    slab(0,.99,.29,0x98603c); slab(.29,.86,.18,0xffd490);
    slab(.47,.65,h,stone); slab(h+.47,.8,.13,0x794731); slab(h+.6,.82,.11,gold);
    for(let k=0;k<3;k++) slab(h+.71+k*.14,.62-k*.19,.14,k===2?gold:stone);
    for(const a of [-1,1]) box(0,.54,a*.33,.15,h*.82,.035,dim==='awaken'?0xff5635:0x31c5ba);
  } else if (dim==='volcano') {
    for (const [a,b,t] of [[0,-.18,1],[-.28,.23,.52],[.24,.26,.68]]) {
      const h = (main?1+variation*.65:.45+variation*.45)*t;
      box(a,0,b,.49,h,.46,0x40394a);
      box(a,h,b,.5,.1,.47,0xff581e); box(a,h+.1,b,.46,.16,.45,0x68505a);
      box(a,h+.26,b,.3,.04,.31,0xffab39);
    }
  } else if (dim==='sanctuary' || dim==='star') {
    slab(0,.94,.26,0x717394); slab(.26,.6,.83,0xd8d9df); slab(1.09,.91,.16,gold);
    slab(1.25,.54,.54,dim==='star'?0xffef9f:0x79ffdf);
    for(let j=0;j<3;j++) slab(1.79+j*.16,.98-j*.32,.16,j===2?gold:0x476280);
  } else {
    const ice = dim==='snow', tint = ice?0x76c4ec:dim==='gem'?0xff91cf:0x9e81ec;
    slab(0,.97,.27,ice?0xdbf5ff:0x514876);
    for(const [a,b,t] of [[0,-.19,1],[-.27,.19,.59],[.26,.24,.4]]) {
      const h = (main?1.72:1.04)*t + variation*.16, w = .3+t*.14;
      box(a,.25,b,w,h,w,a<0?0x60d7ec:tint,.7);
      box(a,h+.25,b,w*.72,.17,w*.72,ice?0xc4eeff:0xd9baff,.7);
      box(a,h+.42,b,w*.34,.15,w*.34,0xeeffff,.7);
    }
  }
}
