// 新規の装備選択から直接ソロへ出たときだけ。保存済みの冒険・招待・訓練からは呼ばない。
import { ctx } from './state.js';

let starting=false;
export function firstSolo(go) {
  starting=true;
  try { go(0); } finally { starting=false; }
}
export function beginLesson(R) {
  if (starting && !ctx.pair && !ctx.practice) {
    R.lesson={waves:[],special:true,choice:true};
  }
}

// メニューの一時停止は通常通り使える。戦闘に戻る時は必殺技を押すまで停止を維持。
let close;
export function clearLesson() {
  close?.();
  close=null;
  if(ctx.R?.lesson) delete ctx.R.lesson;
}
export function teachSpecial(R,project,fire) {
  if (close) return;
  const app=document.getElementById('app'), menu=document.getElementById('pause');
  const button=document.createElement('button');
  button.id='firstSpecial';
  button.type='button';
  button.innerHTML='<span>タップで必殺技</span>';
  const place=()=>{
    const [x,y]=project();
    button.style.left=x+'px';
    button.style.top=y+'px';
    button.classList.toggle('below',y<115);
    button.firstChild.style.left=Math.max(80,Math.min(ctx.cam.v.w-80,x))-x+'px';
  };
  ctx.hold.clear();
  ctx.P.g.visible=true;
  ctx.paused=true;
  app.append(button);
  place();
  const resize=new ResizeObserver(place);
  resize.observe(app);
  const pause=new MutationObserver(()=>{
    if (menu.hidden && close && ctx.R===R) ctx.paused=true;
  });
  pause.observe(menu,{attributes:true,attributeFilter:['hidden']});
  close=()=>{ resize.disconnect(); pause.disconnect(); button.remove(); };
  button.onclick=()=>{
    if (!menu.hidden || ctx.R!==R || ctx.pair || !fire()) return;
    close(); close=null;
    R.lesson.special=false;
    if (!R.lesson.choice) delete R.lesson;
    ctx.paused=false;
  };
}
