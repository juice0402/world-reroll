// 累積百分率・箱の色・抽選枠数。虹イベントは虹以上。最上位は3種類。
export const BOXES=[
  ['木',55,{a:0x804329,b:0xb36a39,g:0xffcf66},1],
  ['銀',82,{a:0x446080,b:0xb7d2e5,g:0xf5ffff},1],
  ['金',95,{a:0xb56112,b:0xffb420,g:0xfff299},1],
  ['虹',99,{a:0x8957cc,b:0x57dfda,g:0xffe581},2],
  ['伝説',100,{a:0x681947,b:0xc72546,g:0xffdc49},3],
];
// 次元の核は別枠で保証。数字は木・銀・金・虹・伝説の重み。
export const GIFTS={
  rage:['狂戦士の魂',10,12,13,10,8],
  bolt:['雷帝の怒り',13,12,9,6,4],
  ice:['絶対零度',13,10,8,5,4],
  stars:['星の雨',8,10,12,12,10],
  gems:['宝石の山',16,12,10,7,6],
  slow:['時空の砂時計',10,8,6,5,4],
  flock:['ペンギン軍団',8,9,10,8,8],
  triple:['虹の祝福',2,5,9,15,20],
  king:['王の宝庫',1,4,7,14,20],
  fate:['運命の宝箱',3,5,7,10,12],
  reset:['必殺解放',16,13,9,8,4],
};
export const CHEST={
  chance:.08, chase:6, grace:.55, speed:3.4, step:.42, turn:1.1,
  rage:3, duration:10, freeze:3, radius:6, slow:.45, slowTime:6,
  birds:4, gems:5, king:8, children:3, starCount:6, gap:.38, area:1.9, damage:1.65,
  triple:['power','rapid','thunder']
};
