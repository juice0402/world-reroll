// 先頭から詰め直す描画専用。空き枠は転送しない。
// 描画を休んだ後も、次に使う範囲は必ず全て更新する。
function prefix(attr,n) {
  attr.clearUpdateRanges();
  attr.addUpdateRange(0,n*attr.itemSize);
  attr.needsUpdate=true;
}
export function uploadInstances(mesh) {
  if (!mesh.count) return;
  prefix(mesh.instanceMatrix,mesh.count);
  if (mesh.instanceColor) prefix(mesh.instanceColor,mesh.count);
}
