// The rest of what rules need, next to kit.js: everything of kit.js comes along.
export * from './kit.js';
export const abs = Math.abs, round = Math.round, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
