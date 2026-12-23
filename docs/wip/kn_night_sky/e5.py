p='/home/user/prikklok-kin/web/sky/world.js'; s=open(p).read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
rep("const FOG = 'uniform vec3 fogCol; uniform float fogNear, fogFar;', haze = { fogCol: U.fogCol, fogNear: U.fogNear, fogFar: U.fogFar };","const FOG = 'uniform vec3 fogCol; uniform float fogNear, fogFar, skNight;', haze = { fogCol: U.fogCol, fogNear: U.fogNear, fogFar: U.fogFar, skNight: U.dark || { value: 0 } };")
rep("vec3 stone = vec3(0.93, 0.88, 0.74), jade = mix(vec3(0.32, 0.86, 0.68), vec3(0.98, 0.93, 0.62), 0.35 + 0.35 * sin(t * 1.6 + a * 2.0));","vec3 stone = vec3(0.93, 0.88, 0.74) * mix(vec3(1.0), vec3(0.13, 0.17, 0.30), skNight), jade = mix(vec3(0.32, 0.86, 0.68), vec3(0.98, 0.93, 0.62), 0.35 + 0.35 * sin(t * 1.6 + a * 2.0)) * (1.0 - 0.45 * skNight);")
rep("uniform float fogNear, fogFar; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); k = on[int(id + 0.5)] * (0.9 + 0.1 * sin(t * 3.1 + id * 2.0)) * (1.0 - 0.75 * smoothstep(fogNear, fogFar, -m.z));","uniform float fogNear, fogFar, skNight; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); k = on[int(id + 0.5)] * (0.9 + 0.1 * sin(t * 3.1 + id * 2.0)) * (1.0 - (0.75 - 0.35 * skNight) * smoothstep(fogNear, fogFar, -m.z));")
rep("gl_PointSize = k > 0.001 ? px * 2.6 / -m.z : 0.0;","gl_PointSize = k > 0.001 ? max(3.0 * skNight, px * (2.6 + 0.8 * skNight) / -m.z) : 0.0;")
open(p,'w').write(s)
