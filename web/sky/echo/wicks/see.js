// THE HUNDRED WICKS: you always see yourself. The stone of a hall is one shape, so a pillar cannot be put away: what stands between the lens
// and you gets a round hole instead, with a grain at its edge (no see-through layers, that costs a phone too much). The floor and the walls stay whole (the lens stands inside them: lens.js).
//   const see = seeThrough(material)   see.hall(at, half)   see.at(you, chest)   every picture
export function seeThrough(m) {
  const you = { value: { x: 0, y: -999, z: 0 } }, hall = { value: { x: 0, y: 0, z: 1e9 } }, /* the middle, and how far the walls are */ box = { value: { x: 0, y: 1e9 } }, /* the chest stays whole */ first = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = function (s, r) {
    first?.call(this, s, r); s.uniforms.wkYou = you; s.uniforms.wkHall = hall; s.uniforms.wkBox = box;
    s.vertexShader = 'varying vec3 vWk;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWk = ( modelMatrix * vec4( position, 1.0 ) ).xyz;');
    s.fragmentShader = 'varying vec3 vWk;\nuniform vec3 wkYou;\nuniform vec3 wkHall;\nuniform vec2 wkBox;\n' + s.fragmentShader.replace('void main() {', `void main() {
  if ( vWk.y > wkYou.y + 0.08 && max( abs( vWk.x - wkHall.x ), abs( vWk.z - wkHall.y ) ) < wkHall.z - 0.2 && distance( vWk.xz, wkBox ) > 1.5 ) {
    vec3 wa = wkYou + vec3( 0.0, 0.9, 0.0 ), wd = wa - cameraPosition; float wl = length( wd ); wd /= wl; vec3 wp = vWk - cameraPosition; float wt = dot( wp, wd );
    if ( wt < wl - 0.35 ) { float wo = length( wp - wd * wt ) / ( 0.7 + 0.42 * max( wt, 0.0 ) ); if ( wo < 0.8 + 0.2 * fract( 52.98 * fract( dot( gl_FragCoord.xy, vec2( 0.0671, 0.00584 ) ) ) ) ) discard; }
  }`);
  };
  m.customProgramCacheKey = function () { return (key ? key.call(this) : '') + '|wksee'; }; m.needsUpdate = true;
  return { hall(at, half) { hall.value.x = at.x; hall.value.y = at.z; hall.value.z = half; }, at(p, c) { box.value.x = c ? c.x : 0; box.value.y = c ? c.z : 1e9; you.value.x = p.x; you.value.y = p.y; you.value.z = p.z; } };
}
