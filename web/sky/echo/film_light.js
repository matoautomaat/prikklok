// FILM WEIGHT: the film of a great spell is about two: who casts, and the giant. On a phone everybody else may stand there in a lighter figure, but only behind them or small. Four players,
// a princess and a grown animal under a friend cost 129,700 triangles in the first second of a film (the promise is 130,000), with this and outside.js 101,000 (tests/sky/tools/film-weight.cjs).
//   finale.js makes one for every film and hangs it on the group of the film; world.js finds it there and says look.film. So nothing of this is fetched before the first film.
// Nobody is touched outside a film, on a better phone, or when they stand clearly nearer to the lens than who casts.
import * as THREE from '../../vendor/three-0.188.0/three-wok.min.js';

export const SMALL = .6, EASE = .03, BESIDE = .5, FACE = .5; // of the height of the picture: smaller than this and beside or behind the hero, then the light figure; how much before it changes back; metres before the hero that still count as beside them; a princess keeps her fine face from this part of the picture's height up
const TALL = 1.7, V = new THREE.Vector3(), D = new THREE.Vector3(), E = new THREE.Vector3();

// for one picture: may this figure be the light one? c: { root, isFar }, d: metres from the lens
export function bystanders(hero, camera) {
  if (!hero?.root) return () => false; const h = camera.position.distanceTo(hero.root.position), k = 2 * Math.tan(camera.fov * Math.PI / 360);
  return (c, d) => c !== hero && d > h - BESIDE && TALL / (d * k) < SMALL + (c.isFar ? EASE : -EASE);
}

// an animal of which the middle is not in the picture: a horn or a paw at the edge, or nothing
export function onlyEdge(b, camera) {
  if (!camera) return false; camera.getWorldDirection(D); V.copy(b.root.position); V.y += b.h * b.size / 2; V.sub(camera.getWorldPosition(E)); const l = V.length(); if (l < .01) return false;
  const half = Math.tan(camera.fov * Math.PI / 360); return V.dot(D) / l < Math.cos(Math.atan(Math.hypot(half, half * camera.aspect)));
}

export const filmLight = hero => ({ behind: camera => bystanders(hero, camera), edge: onlyEdge, face: camera => 1.65 / (FACE * 2 * Math.tan(camera.fov * Math.PI / 360)) });
