// 冒険図鑑。固有名・出現先は戦闘と同じ表から引く。prism は敵と素材で別の項目。
import { RARITIES, tier } from './rare.js';
import { DIMS, SPECIAL_MATS } from './dims.js';
import { BOSS_IDS, BOSSES, RESO, BOSS_MATS } from './bosses.js';
import { FOES, FOE_IDS } from './foes.js';
import { GUEST } from './foes3.js';
import { RAID, LEGEND } from './tune.js';
import { nameOf } from './words.js';

const beasts = {
  boar:'曲がるのが苦手。本人は、道のほうが曲がりすぎだと思っている。',
  bee:'花から花へ、たまにペンギンへ。黄色いくちばしが紛らわしいらしい。',
  scorpion:'砂に書いた日記を、帰りに自分のしっぽで消してしまう。',
  fennec:'遠くでおやつの袋を開ける音が聞こえる。おすわりの声は聞こえない。',
  bunny:'雪の上に足あとで手紙を書く。春になると既読になる。',
  golem:'昨日からずっと考えごとをしている。昨日の時点で答えは出ている。',
  shooter:'動かずに暮らすつもりで家を建てた。家ごと歩いている。',
  lavaBeetle:'背中で焼いた目玉焼きは絶品。ひっくり返すと本人が困る。',
  fireSpirit:'誕生日にろうそくを吹き消したら、部屋が真っ暗になった。本人も慌てた。',
  leafSprite:'頭の葉っぱの枚数で年齢がわかる。先週、散髪に行った。',
  owlMage:'呪文を忘れたときは首をかしげる。だいたい最後までかしげている。',
  crystalCrab:'横歩きで光を屈折させる。本人だけはまっすぐ歩いているつもり。',
  crystalSprite:'かくれんぼの名人。晴れると居場所から虹が出る。',
  slime:'みんなで集合写真を撮った。現像してみると大きな一匹だった。',
  chest:'木・銀・金・虹・伝説の5種類。逃げる箱を捕まえるとお宝がもう1つ。',
  necro:'ひとりで食べるのが寂しくて骨兵を呼んだ。全員、胃がなかった。',
  bone:'召喚されるたびに骨の数を確認する。一本多い日がいちばん怖い。',
  bud:'花が咲くまでじっと待つ。咲くと嬉しくて跳び、花びらが散る。',
  kiln:'火加減は強火と、もっと強火。おかゆを作るのは苦手。',
  prism:'空を滑るたびに、地面の誰かが小さな虹を拾う。',
  bat:'逆さまに眠る。起きてからも世界のほうが直るのを少し待つ。',
  starKing:'王冠の星をひとつ食べた。その日から、夜空にひとつだけ穴がある。',
  bossBoar:'角を立派に育てた結果、森の入口で毎朝つっかえる。森は年々広くなる。',
  bossFennec:'毛づくろいを始めると砂嵐になる。きれいになったところに砂が降る。',
  bossGolem:'雪だるまを作っていたら日が暮れた。仲間だと思って朝まで見守った。',
  bossFlame:'温泉に足を入れた瞬間、その日の営業が終わった。',
  bossSprout:'千年に一度、森のみんなで記念撮影をする。前列がもう大木だ。',
  bossPrism:'鏡の前で多数決を取る。即位以来、一度も反対票が出ていない。',
  queenBee:'働きバチ全員の名前を覚えている。全員、ハチと呼んでいる。',
  giantScorp:'自分の影で昼寝がしたい。日陰を追って砂漠を三周した。',
  snowHare:'耳をたたむと小山に見える。たまに登山届が届く。',
  magmaBeetle:'背中に小さな火山がある。くしゃみの前には避難訓練をする。',
  greatOwl:'森でいちばんの物知り。昼間の森については、ほぼ伝聞。',
  prismCrab:'両手で宝石を磨くのが趣味。磨き終えると自分の手だった。',
};
const goods = {
  leaf:'束ねると丈夫な糸になる。ほどくと、がんばった草に戻る。',
  gleaf:'秋を待ちきれず、ひとりだけ先に仕上がった。',
  sand:'握ると少し砂漠が増える。ポケットに入れると帰宅後に気づく。',
  amber:'太陽を閉じ込めた石。夜に見ると、ちゃんと寝ている。',
  frost:'手のひらで少しずつ小さくなる。値札だけは小さくならない。',
  core:'よく見ると六角形。もっとよく見ると、指が冷たい。',
  ember:'鍛冶屋の冬の必需品。夏は店の外に置かれる。',
  magma:'冷めるまでそっとしておこう、と書かれた札が三代引き継がれている。',
  wood:'年輪を数えると途中に一度だけ、ものすごく調子のいい年がある。',
  spiritLeaf:'耳にあてると森の声がする。主に、そこをどいてほしいという話。',
  gemShard:'角度によって色が変わる。値段は店主の角度によって変わる。',
  prism:'白い光を七色に分ける。元に戻す係はまだ決まっていない。',
  horn:'先端だけでもこの大きさ。持ち主の枕には穴がふたつある。',
  stormTail:'一本で砂ぼこりが立つ。ほうきにする案はすぐに取り下げられた。',
  giantCore:'耳をすますと、ずいぶんゆっくりした鼓動が聞こえる。次は明日。',
  emberHeart:'小さな火種。息を吹きかけると、向こうも吹き返す。',
  elderSeed:'植える前に、千年後の日当たりを確認しておこう。',
  queenShard:'どの面からのぞいても、こちらが頭を下げているように映る。',
  royalJelly:'ひとさじで王様気分。ふたさじ目からは仕事もついてくる。',
  scorpShell:'硬くて軽い。裏側には脱ぎ方が小さく書いてある。',
  snowFur:'ひとつまみで冬を越せそう。くしゃみ一回で全部飛ぶ。',
  magmaPlate:'ひびの奥がまだ赤い。鍋敷きにしたら鍋が沸いた。',
  owlPlume:'夜中になるとペンが走る。朝、本人にも読めない。',
  prismClaw:'紙も石も切れる。値札を切るときだけ、店主に止められる。',
  starHeart:'伝説の素材。王がのみこんだ星は、鍛冶屋の炉でも冷たく光る。',
  starShard:'願いごとの途中で落ちてきた。残りの半分を聞きたそうにしている。',
};
const worlds = Object.entries(DIMS).filter(([,d]) => !d.peace && Object.keys(d.mix).length);
const joint = Object.entries(RESO);
const items = [...new Set(worlds.flatMap(([,d])=>[d.drop.id,d.rare.id])), ...Object.keys(BOSS_MATS), ...Object.keys(SPECIAL_MATS)];
function creature(id) {
  const boss = BOSSES[id], pair = joint.find(([,b])=>b.foe===id);
  const mystery = boss ? (id==='starKing' ? '裏ボス' : '界主') : pair ? '中ボス' : RARITIES[id] ? '希少種' : '';
  const guest = ['necro','bone','bat'].includes(id);
  const start = id==='bat' ? RAID.batRoll : id==='necro' || id==='bone' ? RAID.necroRoll : RAID.first;
  const where = worlds.filter(([k,d])=>RARITIES[id]?.[1].includes(k) || d.mix[id] || (id==='chest' && d.chests) ||
    (guest ? GUEST[k] : GUEST[k]===id) || boss?.dim===k || pair?.[0]===k);
  const how = id==='starKing' ? `共鳴の中ボス撃破後の界主選択か、${LEGEND.period}ロールごと` : ['','希少種','左右に両方の世界が必要','庭の主'][tier(id)] || (boss ? 'ボス戦' : pair ? '左右の世界が共鳴' : id==='bone' ? 'ネクロマンサーが召喚' :
    guest || Object.values(GUEST).includes(id) ? 'ロール'+start+'以降' : id==='chest' ? '宝箱' : '通常敵');
  return {id,name:FOES[id].name,icon:'foe:'+id,mystery,how,where:where.map(([,d])=>d.name),text:RARITIES[id]?.[5] || beasts[id]};
}
function material(id) {
  const boss = Object.entries(BOSSES).find(([,b])=>b.mat===id);
  const pair = joint.find(([,b])=>b.mat===id);
  const where = worlds.filter(([k,d])=>d.drop.id===id || d.rare.id===id || boss?.[1].dim===k ||
    pair?.[0]===k || (id==='starShard' && d.stars));
  const how = boss ? FOES[boss[0]].name : pair ? '共鳴・'+FOES[pair[1].foe].name :
    id==='starShard' ? '流れ星' : where.some(([,d])=>d.rare.id===id) ? 'レア素材' : '通常素材';
  return {id,name:nameOf(id),icon:id,source:boss?.[0] || pair?.[1].foe,how,where:where.map(([,d])=>d.name),text:goods[id]};
}
export const GUIDE = { foes:FOE_IDS.map(creature), mats:items.map(material) };

// ID は保存・ペア表示で共通。称号は見た目だけ。
export const TITLES = [
  ['rookie','旅のはじまり','初めから使える','start',1],
  ['first','はじめの一撃','敵を1体倒す','kills',1],
  ['ten','十人前','一度の冒険で10体倒す','best',10],
  ['crowd','一羽当千','敵を累計1,000体倒す','kills',1000],
  ['hunter','きのこの天敵','きのこを30体倒す','shooter',30],
  ['ooze','ぷるぷる鑑定士','スライムを50体倒す','slime',50],
  ['bone','骨のあるやつ','ちび骨兵を20体倒す','bone',20],
  ['horn','猪突猛進','草原の界主を倒す','bossBoar',1],
  ['echo','世界を重ねる者','共鳴の中ボスを3種類倒す','echoes',3],
  ['lords','六界の覇者','通常のボスを全種類倒す','lords',BOSS_IDS.length],
  ['bag','拾いぐせ','素材を10種類集める','goods',10],
  ['star','星を拾う鳥','星のかけらを拾う','starShard',1],
  ['home','ただいまの達人','帰還ポータルで5回帰還する','returns',5],
  ['deep','境界を渡る者','一度の冒険で20ロール進む','distance',20],
  ['rareHunter','幻獣を追う者','希少種を3種類倒す','rareKinds',3],
  ['keeper','宵の灯守','宵灯の女帝を倒す','lantern',1],
  ['archive','歩く図鑑','希少種・裏ボス・伝説素材を除く全項目を記録','all',FOE_IDS.filter(k=>!RARITIES[k]&&k!=='starKing').length+items.filter(k=>k!=='starHeart').length],
].map(([id,name,goal,key,need])=>({id,name,goal,key,need}));
