// category 0 素材、1 強化、2 オーブ、3 祝福。表示と抽選は同じID。
import { FEST as F } from './tune.js';
export const EVENTS={
  rush:['素材ラッシュ','群れを倒して 大磁石を拾え',0],
  parade:['黄金の大行進','金色の群れからレア素材',0],
  vault:['宝箱祭り','次元の核とお宝を手に入れよう',0],
  lucky:['レア素材確変','レア素材の出現率 ×5',0],
  harvest:['大収穫祭','討伐の素材ドロップ量 ×3',0],
  thief:['盗賊の逃走','逃げる砂狐から宝を取り戻せ',0],
  meteor:['流星群','星のかけらを集めよう',0],
  beast:['幻獣の宴','輝く幻獣からレア素材',0],
  power:['限界突破','通常攻撃の威力 ×2',1],
  rapid:['超高速戦闘','通常攻撃の速度 ×3',1],
  rapidSp:['無限解放','必殺技の再使用が加速',1],
  giant:['巨大化','体と攻撃範囲が拡大',1],
  twins:['分身の術','分身が左右から援護',1],
  thunder:['雷神降臨','敵に次々と落雷',1],
  phoenix:['不死鳥の加護','このロール中 一度だけ致命傷を防ぐ',1],
  rain:['恵みの雨','HPを連続回復',1],
  fever:['オーブフィーバー','オーブの数 ×3',2],
  pull:['超重力','素材とオーブを全回収',2],
  shine:['黄金の時間','オーブが一段階昇格',2],
  torrent:['次元の奔流','ゲージの自然上昇 ×2',2],
  rainbow:['虹色の世界','虹の宝箱が出現・宝箱報酬が昇格',3],
  echo:['奇跡の共鳴','左右どちらでも攻撃強化 ＋ 自動回復',3],
  kings:['王の行進','弱った中ボスから固有素材',3],
  blessing:['世界の祝福','強化を同時に3つ獲得',3],
};
export const POOLS=Array.from({length:4},(_,n)=>Object.keys(EVENTS).filter(k=>EVENTS[k][2]===n));
export const TOKENS={
  magnet:['大磁石','#65fff0'], rapid:['加速','#ffb360'], power:['剛力','#ff7357'],
  rain:['再生','#85ff9c'], thunder:['雷神','#cd9cff'], core:['次元の核','#ffd970'],
};
export function plan(roll,last,rnd) {
  if (roll<2) return [];
  if (roll===2) return ['rush'];
  const [,rate,extra,rare]=F.odds.find(([max])=>roll<=max);
  if (rnd()>=rate) return [];
  const list=[];
  function pick() {
    const group=rnd()<rare?3:Math.floor(rnd()*3);
    const ids=POOLS[group].filter(k=>!last.includes(k)&&!list.includes(k));
    if (ids.length) list.push(ids[Math.floor(rnd()*ids.length)]);
  }
  pick(); if (rnd()<extra) pick();
  return list;
}
