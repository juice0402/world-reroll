// 保存先が異なるホーム画面・端末へ、本人が選んだファイルで移す。ペアの部屋・再接続情報は対象外。
import { KEY } from './build.js';
import { interval } from './difficulty.js';
import { key as GUIDE } from './guideRecord.js';

const game='WORLD REROLL', version=1, limit=512*1024;
const object=v=>v!==null && typeof v==='object' && !Array.isArray(v);
const id=v=>typeof v==='string' && /^[a-zA-Z0-9_.:-]{1,80}$/.test(v) && !(v in Object.prototype);
const count=v=>Number.isSafeInteger(v) && v>=0;
const dict=(v,check=count)=>object(v) && Object.entries(v).every(([k,n])=>id(k) && check(n));
const slots=(v,n)=>Array.isArray(v) && v.length===n && v.every(k=>k===null || id(k));
const build=b=>object(b) && object(b.gear) && id(b.gear.weapon) && (b.gear.armor===null || id(b.gear.armor)) &&
  slots(b.gear.acc,2) && slots(b.custom,8) && slots(b.skills,3) && id(b.special) && dict(b.tree);
const stats=v=>Array.isArray(v) && v.length<=6 && v.every(row=>Array.isArray(row) && row.length===2 &&
  id(row[0]) && count(row[1]));
const report=r=>object(r) && dict(r.bag) && dict(r.lost) && stats(r.dmg) && stats(r.fires) &&
  Object.entries(r).every(([k,n])=>['bag','lost','dmg','fires'].includes(k) ||
    (k==='ok' && typeof n==='boolean') || (id(k) && count(n)));
// 難易度画面は解放した節目ごとに行を作る。異常な件数をファイルから渡さない。
function valid({save:s,guide:g}) {
  // 旧セーブには小数の経験値もある。読込時と同じ範囲で、そのまま受け渡す。
  return build(s) && s.v===1 && s.sp===2 && dict(s.own) && dict(s.mats) && Number.isFinite(s.exp) && s.exp>=0 && s.exp<=1e9 &&
    (s.unlock===undefined || (count(s.unlock) && s.unlock<=interval*1000)) && id(s.body) && dict(s.opt,Number.isFinite) &&
    s.pend==null && (s.last===null || report(s.last)) &&
    (s.presets===undefined || (Array.isArray(s.presets) && s.presets.length<=3 && s.presets.every(p=>p===null || build(p)))) &&
    object(g) && dict(g.foes) && dict(g.mats) && [g.returns,g.distance,g.best,g.roll].every(count) &&
    (g.equipped==='' || id(g.equipped)) && Array.isArray(g.fresh) && g.fresh.every(id);
}

// 引き継ぎ用の形式だけを受け付ける。キーを元の保存先から任意に指定させない。
function read(text) {
  if (text.length>limit) throw Error();
  const data=JSON.parse(text,(key,value)=>{
    if (key in Object.prototype) throw Error();
    return value;
  });
  if (data.game!==game || data.version!==version || !valid(data)) throw Error();
  return data;
}
function blank(text) {
  if (text===null) return true;
  const g=JSON.parse(text);
  return object(g) && Object.entries(g).every(([name,value])=>{
    if (name==='foes' || name==='mats') return dict(value,n=>n===0);
    if (name==='fresh') return Array.isArray(value) && !value.length;
    return name==='equipped' ? value==='' : value===0;
  });
}
function restore(data,status) {
  try {
    const before=localStorage.getItem(GUIDE);
    if (!document.querySelector('#base[data-p=starter]:not([hidden])') ||
        localStorage.getItem(KEY)!==null || !blank(before)) {
      status.textContent='この画面にはすでに記録があります。上書きはできません。';
      return;
    }
    const guide=JSON.stringify(data.guide);
    localStorage.setItem(GUIDE,guide);
    try { localStorage.setItem(KEY,JSON.stringify(data.save)); }
    catch (err) {
      if (localStorage.getItem(GUIDE)===guide) {
        if (before===null) localStorage.removeItem(GUIDE);
        else localStorage.setItem(GUIDE,before);
      }
      throw err;
    }
  } catch {
    status.textContent='保存できませんでした。ブラウザの保存設定と空き容量を確認してください。';
    return;
  }
  location.reload();
}

function download(status) {
  try {
    const save=JSON.parse(localStorage.getItem(KEY)), guide=JSON.parse(localStorage.getItem(GUIDE));
    if (!save) { status.textContent='まだ書き出せる記録がありません。'; return; }
    const text=JSON.stringify({game,version,save,guide});
    read(text);
    const file=new Blob([text],{type:'application/json'});
    if (file.size>limit) throw Error();
    const a=document.createElement('a');
    a.href=URL.createObjectURL(file);
    a.download='WORLD-REROLL-'+new Date().toISOString().slice(0,10)+'.json';
    document.body.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    status.textContent='保存したファイルは大切に保管してください。';
  } catch { status.textContent='記録を書き出せませんでした。ブラウザの保存設定と記録を確認してください。'; }
}

export function setupTransfer(box,importing) {
  const status=box.querySelector('section'), actions=box.querySelector('.webActions');
  function button(label,onClick) {
    const b=document.createElement('button');
    b.type='button'; b.className='gold'; b.textContent=label; b.onclick=onClick;
    actions.append(b);
    return b;
  }
  if (!importing) {
    button('セーブを書き出す',()=>download(status));
    return;
  }
  const input=document.createElement('input');
  input.type='file'; input.accept='.json,application/json'; input.hidden=true; actions.append(input);
  const choose=button('ファイルを選ぶ',()=>input.click());
  let confirm;
  input.onchange=async()=>{
    const [file]=input.files;
    if (!file || choose.disabled) return;
    input.value=''; choose.disabled=true;
    confirm?.remove(); status.textContent='読み込み中…';
    try {
      if (file.size>limit) throw Error();
      const data=read(await file.text());
      if (!box.open) return;
      const kinds=Object.values(data.guide.foes).filter(Boolean).length;
      status.textContent='最高到達ロール '+data.guide.roll+'　敵図鑑 '+kinds+' 種類。この記録を引き継ぎますか？';
      confirm=button('この記録で始める',()=>{
        if (!box.open || confirm.disabled) return;
        confirm.disabled=true;
        restore(data,status);
      });
      choose.className='glass';
    } catch { status.textContent='読み込めませんでした。書き出したセーブファイルを確認してください。'; }
    finally { choose.disabled=false; }
  };
}
