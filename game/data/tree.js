import { BALANCE as B } from './tune.js';
import { GROW, ROOTS, EXPLORE, BRANCHES, DUETS } from "./tree/tune.js";
// 旧20点のID・効果・価格・前提は維持。
export const TREE = [
  { id: 'atk', nodes: [
    { id: 'a1', fx: [{ t: 'add', s: 'atk', v: 3 }] },
    { id: 'a2', fx: [{ t: 'add', s: 'crit', v: 5 }] },
    { id: 'a3', fx: [{ t: 'add', s: 'critDmg', v: 30 }] },
    { id: 'a4', pt: 2, fx: [{ t: 'mul', s: 'atk', v: 20 }] },
  ] },
  { id: 'def', nodes: [
    { id: 'd1', fx: [{ t: 'add', s: 'hp', v: 25 }] },
    { id: 'd2', fx: [{ t: 'add', s: 'def', v: 8 }] },
    { id: 'd3', fx: [{ t: 'add', s: 'guard', v: 8 }] },
    { id: 'd4', pt: 2, fx: [{ t: 'conv', from: 'def', to: 'atk', v: 5, cap: 5 }] },
  ] },
  { id: 'heal', nodes: [
    { id: 'h1', fx: [{ t: 'add', s: 'heal', v: 6 }] },
    { id: 'h2', fx: [{ t: 'add', s: 'leech', v: 2 }] },
    { id: 'h3', fx: [{ t: 'add', s: 'barrier', v: 25 }] },
    { id: 'h4', pt: 2, fx: [{ t: 'on', ev: 'overheal', cd: B.excessCd, act: { do: 'barrier', of: 'amt', pow: B.h4 } }] },
  ] },
  { id: 'spd', nodes: [
    { id: 's1', fx: [{ t: 'add', s: 'mspd', v: 8 }] },
    { id: 's2', fx: [{ t: 'add', s: 'aspd', v: 10 }] },
    { id: 's3', fx: [{ t: 'add', s: 'magnet', v: 1 }] },
    { id: 's4', pt: 2, fx: [{ t: 'add', s: 'cdr', v: 15 }] },
  ] },
  { id: 'odd', nodes: [
    { id: 'o1', fx: [{ t: 'add', s: 'dur', v: 20 }] },
    { id: 'o2', fx: [{ t: 'add', s: 'area', v: 15 }] },
    { id: 'o3', fx: [{ t: 'add', s: 'summon', v: 1 }] },
    { id: 'o4', pt: 2, fx: [{ t: 'add', s: 'pierce', v: 1 }, { t: 'add', s: 'split', v: 1 }] },
  ] },
];
TREE.push({id:'seek',nodes:EXPLORE.map((n,i)=>({...n,id:'e'+(i+1),pt:i===3?2:1}))});
TREE.sort((a,b)=>Object.keys(BRANCHES).indexOf(a.id)-Object.keys(BRANCHES).indexOf(b.id));
export const NODES=Object.create(null);
const edges=[[],[0],[0],[1,2],[3],[4],[4],[5,6]];
for(const p of TREE){
  const nodes=p.nodes;
  nodes.forEach((n,i)=>Object.assign(n,{icon:n.id,name:ROOTS[p.id]?.[i],...n,prev:i?[nodes[i-1].id]:[]}));
  BRANCHES[p.id].forEach((n,k)=>{
    const j=k%8, prefix='tree_'+p.id+(k<8?'L':'R');
    const prev=j?edges[j].map(t=>prefix+t):[nodes[3].id];
    nodes.push({...n,id:prefix+j,prev,crown:j===7,special:[3,5,6].includes(j),pt:j===7?GROW.cost:1});
  });
  nodes.forEach((n,i)=>NODES[n.id]=Object.assign(n,{path:p.id,i,pt:n.pt||1}));
}
export const crowns=t=>Object.keys(t).filter(id=>t[id]&&NODES[id]?.crown).map(id=>NODES[id].path);
export function allowed(n,t,paths=crowns(t)){
  return (!n.prev.length||n.prev.some(id=>t[id])) &&
    (!n.crown||(!paths.includes(n.path)&&paths.length<GROW.crowns));
}
// 親から子へ一度だけ走査。もう片方から届く枝は外さない。
export function prune(t={},limit=Infinity){
  const out={}, paths=[];
  for(const p of TREE)for(const n of p.nodes){
    if(!t[n.id]||n.pt>limit||!allowed(n,out,paths))continue;
    out[n.id]=1;
    limit-=n.pt;
    if(n.crown)paths.push(n.path);
  }
  return Object.fromEntries(Object.keys(t).filter(id=>out[id]).map(id=>[id,1]));
}
export function duet(t){
  const paths=crowns(t);
  if(paths.length!==2)return null;
  const pair=DUETS[paths.join('_')]||DUETS[paths.reverse().join('_')];
  if(!pair)return null;
  const [name,s,v]=pair;
  return {name,fx:[{t:'add',s,v}]};
}
