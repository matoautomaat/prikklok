// THE HUNDRED WICKS: the signs over the doors, drawn once with a brush of light. One canvas a sign, no pictures to load.
import * as THREE from '../../../vendor/three-0.188.0/three-wok.min.js';

const ink = { sword: '#ffd9a0', coat: '#a8c8ff', book: '#8ff0ff', flame: '#ff9a4a', skull: '#ff5a4a', drop: '#7dffb0', unknown: '#c79aff', bell: '#ffb060', coins: '#ffe070', hands: '#ff8ac0', pillar: '#a0ffe8' };
const DRAW = {
  sword: g => { g.moveTo(64, 14); g.lineTo(73, 30); g.lineTo(69, 80); g.lineTo(59, 80); g.lineTo(55, 30); g.closePath(); g.moveTo(42, 84); g.lineTo(86, 84); g.moveTo(64, 86); g.lineTo(64, 110); },
  coat: g => { g.moveTo(50, 20); g.lineTo(24, 36); g.lineTo(32, 58); g.lineTo(43, 50); g.lineTo(38, 108); g.lineTo(90, 108); g.lineTo(85, 50); g.lineTo(96, 58); g.lineTo(104, 36); g.lineTo(78, 20); g.quadraticCurveTo(64, 34, 50, 20); g.moveTo(64, 34); g.lineTo(64, 106); },
  book: g => { g.moveTo(64, 34); g.quadraticCurveTo(42, 20, 18, 30); g.lineTo(18, 94); g.quadraticCurveTo(42, 84, 64, 98); g.quadraticCurveTo(86, 84, 110, 94); g.lineTo(110, 30); g.quadraticCurveTo(86, 20, 64, 34); g.lineTo(64, 96); },
  flame: g => { g.moveTo(64, 12); g.bezierCurveTo(70, 40, 100, 50, 92, 84); g.bezierCurveTo(88, 112, 40, 112, 36, 84); g.bezierCurveTo(32, 62, 54, 58, 64, 12); g.moveTo(64, 66); g.bezierCurveTo(78, 82, 74, 100, 64, 100); g.bezierCurveTo(52, 100, 52, 84, 64, 66); },
  skull: g => { g.moveTo(30, 58); g.bezierCurveTo(28, 12, 100, 12, 98, 58); g.lineTo(92, 80); g.lineTo(80, 84); g.lineTo(78, 106); g.lineTo(50, 106); g.lineTo(48, 84); g.lineTo(36, 80); g.closePath(); g.moveTo(42, 52); g.lineTo(58, 60); g.lineTo(46, 68); g.closePath(); g.moveTo(86, 52); g.lineTo(70, 60); g.lineTo(82, 68); g.closePath(); g.moveTo(64, 70); g.lineTo(64, 78); g.moveTo(32, 36); g.quadraticCurveTo(10, 32, 14, 8); g.moveTo(96, 36); g.quadraticCurveTo(118, 32, 114, 8); },
  drop: g => { g.moveTo(64, 14); g.bezierCurveTo(72, 44, 96, 56, 96, 80); g.bezierCurveTo(96, 120, 32, 120, 32, 80); g.bezierCurveTo(32, 56, 56, 44, 64, 14); g.moveTo(64, 66); g.lineTo(64, 98); g.moveTo(48, 82); g.lineTo(80, 82); },
  unknown: g => { g.moveTo(40, 44); g.bezierCurveTo(40, 12, 90, 14, 88, 46); g.bezierCurveTo(86, 66, 64, 64, 64, 86); g.moveTo(64, 104); g.arc(64, 104, 3, 0, 7); },
  bell: g => { g.moveTo(24, 92); g.quadraticCurveTo(38, 80, 38, 52); g.bezierCurveTo(38, 14, 90, 14, 90, 52); g.quadraticCurveTo(90, 80, 104, 92); g.closePath(); g.moveTo(54, 102); g.quadraticCurveTo(64, 114, 74, 102); g.moveTo(70, 24); g.lineTo(58, 48); g.lineTo(70, 60); g.lineTo(60, 86); },
  coins: g => { for (const [x, y] of [[48, 46], [82, 58], [54, 84]]) { g.moveTo(x + 20, y); g.arc(x, y, 20, 0, 7); g.moveTo(x - 6, y - 6); g.rect(x - 6, y - 6, 12, 12); } },
  hands: g => { for (const k of [-1, 1]) { g.moveTo(64 + k * 8, 104); g.lineTo(64 + k * 40, 92); g.lineTo(64 + k * 46, 60); g.moveTo(64 + k * 34, 82); g.lineTo(64 + k * 34, 44); g.moveTo(64 + k * 22, 84); g.lineTo(64 + k * 20, 40); g.moveTo(64 + k * 10, 90); g.lineTo(64 + k * 8, 50); } g.moveTo(64, 34); g.arc(64, 26, 8, 0, 7); },
  pillar: g => { g.rect(48, 30, 32, 70); g.moveTo(38, 30); g.lineTo(90, 30); g.moveTo(38, 100); g.lineTo(90, 100); g.moveTo(58, 32); g.lineTo(58, 98); g.moveTo(70, 32); g.lineTo(70, 98); g.moveTo(64, 26); g.lineTo(64, 10); },
};
export const SIGNS = Object.keys(DRAW), SIGN_INK = ink;
export function signOf(name) {
  if (!DRAW[name]) return null; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; g.translate(64, 64); g.scale(.84, .84); g.translate(-64, -64); g.strokeStyle = g.shadowColor = ink[name];
  for (const [blur, wide, a] of [[26, 9, .8], [10, 7, 1]]) { g.shadowBlur = blur; g.lineWidth = wide; g.globalAlpha = a; g.beginPath(); DRAW[name](g); g.stroke(); } g.shadowBlur = 0; g.lineWidth = 2.6; g.strokeStyle = '#fffaf0'; g.beginPath(); DRAW[name](g); g.stroke();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
}
