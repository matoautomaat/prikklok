// Check after the world renders. A loaded rig can still be waiting for its
// first pose, a compiled shader or a texture upload (look.js masks its mesh).
export function ready(B, w) {
  const mesh = B?.body?.mesh, root = B?.root;
  if (!mesh?.visible || B.fresh || !root?.visible || !root.parent || mesh.parent !== root) return false;
  return mesh.layers.test(w.camera.layers) && (w.look?.waiting === 0 || !w.look?.isWaiting?.(root));
}
