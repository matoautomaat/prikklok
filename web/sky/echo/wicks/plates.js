// THE HUNDRED WICKS: a word of light under the sign of a door, to be read from the other side of the hall.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';
import { SIGN_INK } from './signs.js';
export function plateOf(words, sign) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(10,6,12,.82)'; g.beginPath(); g.roundRect?.(6, 6, 500, 84, 22); g.fill(); g.lineWidth = 4; g.strokeStyle = SIGN_INK[sign] || '#ffd9a0'; g.stroke();
  let s = 58; do g.font = `700 ${s -= 2}px "Noto Serif SC","Songti SC",Georgia,serif`; while (g.measureText(words).width > 460 && s > 20); g.fillStyle = '#fff4dc'; g.fillText(words, 256, 50);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.6, .675), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false })); mesh.name = 'plate';
  return { mesh, dispose() { mesh.removeFromParent(); mesh.geometry.dispose(); map.dispose(); mesh.material.dispose(); } };
}
