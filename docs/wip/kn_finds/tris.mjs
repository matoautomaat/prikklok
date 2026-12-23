import { catShape, awningShape, trimShape } from '/home/user/prikklok-kin/web/sky/echo/finds_shapes.js';
for (const f of [catShape, awningShape, trimShape]) { const g = f(); g.computeBoundingBox(); console.log(f.name, g.index.count / 3, g.attributes.position.count, g.boundingBox.min.toArray().map(v => +v.toFixed(2)), g.boundingBox.max.toArray().map(v => +v.toFixed(2))); }
