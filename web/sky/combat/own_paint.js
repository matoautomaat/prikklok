// WOLKENTUIN: the own colour of a character (own_colour.js) for a thing with a shader of its own: a sword of light, a dragon, a falling rock.
//   const own = paint(material); own.set(dyeOf(who, id)) before it is drawn. null: as it was made.
import * as T from '../../vendor/three-0.188.0/three-wok.min.js';
import { LIGHT } from './own_colour.js';

const HEAD = `uniform vec3 dyeAt[5]; uniform float dyeOn;
vec3 dyed(vec3 c){ if (dyeOn < .5) return c; float l = dot(pow(clamp(c, 0., 1.), vec3(.4545)), vec3(${LIGHT.join(', ')}));
  vec3 d = mix(dyeAt[0], dyeAt[1], clamp(l / .35, 0., 1.)); d = mix(d, dyeAt[2], clamp((l - .35) / .25, 0., 1.)); d = mix(d, dyeAt[3], clamp((l - .6) / .25, 0., 1.)); return mix(d, dyeAt[4], clamp((l - .85) / .15, 0., 1.)); }
`, LAST = '#include <colorspace_fragment>';
export function paint(mat) {
  const at = Array.from({ length: 5 }, () => new T.Color()), on = { value: 0 }; let now = null;
  Object.assign(mat.uniforms, { dyeAt: { value: at }, dyeOn: on }); mat.fragmentShader = HEAD + mat.fragmentShader.replace(LAST, 'gl_FragColor.rgb = dyed(gl_FragColor.rgb);\n  ' + LAST);
  return { set(ramp) { if (ramp === now) return; now = ramp; on.value = ramp ? 1 : 0; if (ramp) ramp.forEach((c, i) => at[i].set(c)); } };
}
