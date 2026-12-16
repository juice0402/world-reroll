// 見た目、装備説明、入荷段階、戦闘で同じ品の情報を使う。
import { ROOK } from './tune.js';
export const ROOK_KINDS={gemspit:'魔石',choir:'召喚鈴',voice:'メガホン',nestbox:'カラクリ巣箱'};
const chime=[{t:'add',s:'summon',v:ROOK.choir.cap}];
export const ROOK_ITEMS={};
function item(id,kind,name,note,color,shade,fx=[],form=0) {
  const [roll,cost]=ROOK.stock[id];
  ROOK_ITEMS[id]={slot:'weapon',kind,name,note,roll,cost,color,shade,fx,form};
}
item('riverGem','gemspit','水跳ねの魔石','口から跳弾・最後に砕ける',0x51dbdf,0x197397,[{t:'add',s:'pierce',v:ROOK.stone.extra}]);
item('glacierGem','gemspit','霜星の魔石','跳弾の終点で周囲を凍結',0xa6edff,0x5466ba,[],1);
item('lavaGem','gemspit','熔花の魔石','跳弾の終点で周囲を燃やす',0xff813a,0x9c2940,[],2);
item('starChime','choir','こぺんの星鈴','こぺんを召喚・満員で応援',0xffcd52,0xaf632b,[...chime,{t:'add',s:'sumPow',v:ROOK.choir.extra}]);
item('dewChime','choir','若葉の呼び鈴','こぺんがつつくと回復',0x7fd885,0x26716c,[...chime,{t:'on',ev:'sumHit',cd:ROOK.choir.cd,act:{do:'heal',of:'heal',pow:ROOK.choir.heal}}],1);
item('guardChime','choir','星守りの呼び鈴','こぺんの一撃でバリア',0xbb9eff,0x553993,[...chime,{t:'on',ev:'sumHit',cd:ROOK.choir.cd,act:{do:'barrier',pow:ROOK.choir.bar}}],2);
item('brassVoice','voice','やまびこメガホン','全周攻撃・3声目にこだま',0xffb83a,0xb74332,[{t:'add',s:'area',v:ROOK.voice.area}]);
item('windVoice','voice','渦巻メガホン','3声目に引き寄せて追撃',0x63dac5,0x156685,[],1);
item('snowVoice','voice','雪原メガホン','3声目のこだまで凍結',0xadf1ff,0x586ec9,[],2);
item('pineNest','nestbox','カラクリ巣箱','離れても自動射撃・最大2台',0xf0ac58,0x954737,[{t:'add',s:'pierce',v:ROOK.nest.extra}]);
item('thornNest','nestbox','いばらの巣箱','巣箱の4発目に毒を付与',0x9fdb5a,0x327465,[],1);
item('boltNest','nestbox','雷雲の巣箱','巣箱の4発目に連鎖雷',0xd2a5ff,0x563ba0,[],2);
export const rookMap=fn=>Object.fromEntries(Object.entries(ROOK_ITEMS).map(([id,d])=>[id,fn(d)]));
