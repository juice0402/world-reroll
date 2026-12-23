import { TREE, NODES, allowed, crowns, duet, prune } from './data/tree.js';
import { TUNE } from './data/tune.js';
import { GROW } from './data/tree/tune.js';
import { WORDS } from './data/words.js';
import { SAVE, save, calc, pointsAll, pointsLeft, pointCap, expNext } from './build.js';
import { lines } from './describe.js';
import { iconImg } from './icons.js';
import { sfx, chime } from './sound.js';
import { UI, U, toast, render } from './base.js';

const colors=['#ff9874','#89c4ff','#ccacff','#a3db88','#77e2d7','#fbc76d'];
const emblems=['sharp','autoWall','vortex','callPen','gale','starfall'];
const selected=()=>NODES[UI.node]||NODES.a1;
function pos(i){
  if(i<4)return [12.5+i*25,7];
  const j=(i-4)%8;
  return [(i<12?25:75)+[0,-12,12,0,0,-12,12,0][j],[22,35,35,48,61,74,74,88][j]];
}
function map(p,n,t,paths){
  let routes='',stars='';
  for(const m of p.nodes){
    const [x,y]=pos(m.i),lit=!!t[m.id],open=allowed(m,t,paths);
    for(const id of m.prev){
      const [a,b]=pos(NODES[id].i);
      if(m.i===4){
        const active=lit||t[p.nodes[12].id];
        routes+='<path class="'+(active?'lit':t[id]?'next':'')+'" d="M'+a+' '+b+'V14.5H75"/>';
      }
      const start=m.i===4||m.i===12?'M75 14.5H'+x:'M'+a+' '+b;
      routes+='<path class="'+(t[id]?(lit?'lit':'next'):'')+'" d="'+start+'L'+x+' '+y+'"/>';
    }
    const cl=[lit?'lit':open?'next':'',m===n?'focus':'',m.crown?'crown':m.special?'art':''].join(' ');
    const status=lit?'取得済み':!open?'未解放':pointsLeft()<m.pt?'ポイント不足':'取得可能';
    stars+='<button class="stNode '+cl+'" data-a="star-pick" data-id="'+m.id+'" aria-label="'+m.name+' '+status+'" aria-pressed="'+(m===n)+'" style="--x:'+x+'%;--y:'+y+'%">'+
      iconImg(m.icon)+(m.crown?'<b>'+m.name+'</b>':'')+(lit?'<i>✓</i>':'')+'</button>';
  }
  return '<div class="scroll stView"><div class="stMap '+(UI.starZoom?'zoom':'')+'"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g>'+routes+'</g></svg>'+stars+'</div></div>';
}
function refund(t,id){
  const copy={...t};
  delete copy[id];
  return prune(copy);
}
// 左右どちらからでも届く分岐は、進んでいる方の取得可能な点を案内する。
function nearest(n,t,paths){
  let queue=n.prev;
  while(queue.length){
    const parents=queue.map(id=>NODES[id]);
    const next=parents.find(m=>!t[m.id]&&allowed(m,t,paths));
    if(next)return next;
    queue=[...new Set(parents.flatMap(m=>m.prev))];
  }
}
function effect(n){
  const fx=n.fx[0];
  // 防御の変換は最後に整数化される。装備ごとの実際の差だけを見せる。
  if(n.id==='d4'&&SAVE.tree.d3){
    const stats=tree=>calc({...SAVE,tree}).S.atk;
    const without={...SAVE.tree};delete without.d4;
    const plus=stats({...without,d4:1})-stats(without);
    return '防御の'+fx.v+'%を攻撃に（上限'+fx.cap+'）・今は+'+plus;
  }
  const text=n.id==='h4'?'余った回復の'+fx.act.pow+'%をバリアに ・ '+fx.cd+'秒間隔'
    :n.text||lines(n.fx).join(' ・ ');
  return text.replace(/ ・ ([0-9.]+秒間隔)$/, ' <span>・ $1</span>');
}
function detail(n,t,paths){
  const taken=!!t[n.id],arm=UI.treeArm;
  const removed=taken?Object.keys(t).length-Object.keys(refund(t,n.id)).length:0;
  const other=n.crown&&!taken&&paths.includes(n.path);
  const full=n.crown&&!taken&&paths.length>=GROW.crowns;
  const can=taken||allowed(n,t,paths)&&pointsLeft()>=n.pt;
  const guide=!arm&&!taken&&!other&&!full&&!allowed(n,t,paths)&&nearest(n,t,paths);
  const hint=other?'同系統は1つ':full?'奥義枠が満杯':!allowed(n,t,paths)?'手前から取得':'ポイント不足';
  const label=arm?'確定する':guide?'手前のマスへ':taken?(removed>1?removed+'個外す':'外す'):can?'取得する':hint;
  const tip=arm==='all'?'全系統をリセット':arm?'つながりの切れる'+removed+'個を外す':n.name;
  const more=arm?'外す分のポイントが戻ります':effect(n);
  const action=guide?'star-guide':'star-take';
  return '<div class="stDetail" aria-live="polite"><div><strong>'+tip+'</strong>'+
    (arm?'':'<small>'+(n.crown?'奥義':n.special?'特技':WORDS.path[n.path])+'　'+n.pt+' pt</small>')+'</div><div class="stText">'+more+'</div>'+
    '<div class="stActions"><button class="glass" data-a="star-reset" '+(!Object.keys(t).length?'disabled':'')+'>'+(arm?'やめる':'全リセット')+'</button>'+
    '<button class="gold" data-id="'+n.id+'" data-a="'+action+'" '+(can||arm||guide?'':'disabled')+'>'+label+'</button></div></div>';
}
export function treePage(){
  const n=selected(),p=TREE.find(q=>q.id===n.path),t=SAVE.tree,paths=crowns(t);
  const tabs=TREE.map((q,i)=>{
    const count=q.nodes.filter(m=>t[m.id]).length;
    return '<button data-a="star-tab" data-id="'+q.id+'" aria-label="'+WORDS.path[q.id]+' '+count+'個取得" aria-pressed="'+(p===q)+'" style="--tone:'+colors[i]+'">'+
      iconImg(emblems[i])+'<b>'+WORDS.path[q.id]+'</b>'+(paths.includes(q.id)?'<i>◆</i>':'')+
      '<span class="stMeter"><span style="width:'+100*count/(q.nodes.length-1)+'%"></span></span></button>';
  }).join('');
  const r=duet(t)||(!t[n.id]&&n.crown?duet({...t,[n.id]:1}):null);
  const pair=r?(paths.length===2?'共鳴 ': '予告 ')+r.name+'　'+lines(r.fx).join(''):'奥義 '+paths.length+' / '+GROW.crowns+'　異なる2系統で共鳴';
  return '<div class="stTree" style="--tone:'+colors[TREE.indexOf(p)]+'"><div class="stTabs">'+tabs+'</div>'+
    '<div class="stBar"><b>'+pointsAll()+' / '+pointCap()+' pt</b><span>'+(expNext()?'次まで '+expNext()+' EXP':'MAX')+'</span>'+
    '<button class="glass" data-a="star-zoom">'+(UI.starZoom?'縮小 −':'拡大 ＋')+'</button></div>'+
    map(p,n,t,paths)+'<div class="stPair">'+pair+'</div>'+detail(n,t,paths)+'</div>';
}
export function treeTap(a,id,btn,burst){
  const t=SAVE.tree,n=selected(),arm=UI.treeArm;
  UI.treeArm=null;
  if(a==='star-guide'){
    UI.node=nearest(n,t,crowns(t))?.id||n.id;
    // 案内と取得は同じ場所。移動時の連打でポイントを消費させない。
    UI.starLast={id:UI.node,at:performance.now()};
  }
  else if(a==='star-pick')UI.node=id;
  else if(a==='star-tab'){
    const nodes=TREE.find(q=>q.id===id).nodes;
    UI.node=(nodes.find(m=>t[m.id]&&m.crown)||nodes.find(m=>!t[m.id]&&allowed(m,t))||nodes[0]).id;
  }else if(a==='star-zoom')UI.starZoom=!UI.starZoom;
  else if(a==='star-reset'){UI.treeArm=arm?null:'all';UI.armTime=performance.now();}
  else if(a==='star-take'&&n.id===id){
    if(arm&&performance.now()-UI.armTime<TUNE.mashGap*1000){UI.treeArm=arm;return;}
    const take=!t[id]&&arm!=='all';
    if(take&&(!allowed(n,t)||pointsLeft()<n.pt))return render();
    const next=arm==='all'?{}:take?{...t,[id]:1}:refund(t,id);
    if(!arm&&Object.keys(t).length-Object.keys(next).length>1){
      UI.treeArm=id;UI.armTime=performance.now();
      return render();
    }
    // 二度押しで取得直後の点を外したり、外した点を戻したりしない。
    if(UI.starLast?.id===id&&performance.now()-UI.starLast.at<TUNE.mashGap*1000)return render();
    SAVE.tree=next;
    if(save()===false){SAVE.tree=t;toast(U.saveRetry);return render();}
    UI.starLast={id,at:performance.now()};
    if(take){chime();burst(document.querySelector('.stNode.focus')||btn);}
    else sfx('back');
    return render();
  }
  sfx('tap');
  render();
  if(['star-tab','star-zoom','star-guide','star-pick'].includes(a))revealTree();
}

// 再入場と縦横切替でも選択中の点と奥義名を表示範囲に戻す。
export function revealTree(){
  const view=document.querySelector('.stView'),node=view?.querySelector('.focus');
  if(!node)return;
  const label=node.querySelector('b');
  const x=node.offsetLeft,y=node.offsetTop;
  const dx=Math.max(node.offsetWidth+16,label?.offsetWidth||0)/2;
  const dy=node.offsetHeight/2+8;
  if(x-dx<view.scrollLeft||x+dx>view.scrollLeft+view.clientWidth)
    view.scrollLeft=x-view.clientWidth/2;
  if(y-dy<view.scrollTop||y+dy+(label?.offsetHeight||0)>view.scrollTop+view.clientHeight)
    view.scrollTop=y-view.clientHeight/2;
}
