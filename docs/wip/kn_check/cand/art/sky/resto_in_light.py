"""CHEN'S GARDEN, inside: the light, and everything is written down. Blender's Cycles follows the real light twice: once the day (sky and sun through the windows), once the lamps.
It bounces from wall to wall and takes the colour of the wood with it. Walls, floors, ceilings and table tops get it in a picture (left the day, right the lamps), all other things in their points,
a chair as light from six sides."""
import bpy, time
from resto_in_kit import *
from PIL import Image
from pack3d import pack
from scipy import ndimage as nd
DST = f'{WEB}/assets'; t0 = time.time(); say = lambda *a: print(*a, round(time.time()-t0), 's', flush=True)
def mesh(name, V, F_, uv=None, col=None):
    me = bpy.data.meshes.new(name); me.from_pydata(np.c_[V[:, 0], -V[:, 2], V[:, 1]].tolist(), [], F_.tolist()); idx = np.array(F_).ravel()   # Blender has z up
    if uv is not None: u = me.uv_layers.new(name='l'); u.data.foreach_set('uv', np.asarray(uv)[idx].ravel())
    if col is not None: c = me.color_attributes.new('c', 'FLOAT_COLOR', 'CORNER'); c.data.foreach_set('color', np.c_[np.repeat(col, 3, 0), np.ones(len(col)*3)].ravel())
    me.polygons.foreach_set('use_smooth', [False]*len(me.polygons)); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def paint_mat(img):
    m = bpy.data.materials.new('m'); m.use_nodes = True; n = m.node_tree; b = n.nodes.get('Principled BSDF') or n.nodes.new('ShaderNodeBsdfPrincipled'); a = n.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'c'; n.links.new(a.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 1.; b.inputs['Specular IOR Level'].default_value = 0.
    if img: t = n.nodes.new('ShaderNodeTexImage'); t.image = img; n.nodes.active = t; t.select = True
    return m
def bake(o, img, spp, what=('DIRECT', 'INDIRECT')):
    s = bpy.context.scene; s.cycles.samples = spp; [q.select_set(False) for q in bpy.context.scene.objects]; o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='DIFFUSE', pass_filter=set(what), margin=3, margin_type='EXTEND', use_clear=True); a = np.empty(img.size[0]*img.size[1]*4, 'f4'); img.pixels.foreach_get(a); return a.reshape(img.size[1], img.size[0], 4)[::-1, :, :3].copy()
def write(seats, LAMPS, FADE, BIG):
    global REDO; REDO = 'light' in sys.argv    # light: the shapes did not move, take the light that was followed the last time
    bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.max_bounces = 6; S.cycles.diffuse_bounces = 5; S.cycles.use_denoising = False; S.cycles.sample_clamp_indirect = 4.; S.render.threads_mode = 'FIXED'; S.render.threads = 4; S.render.bake.use_selected_to_active = False
    A = T.paint(); B_ = np.clip(A[..., :3], 0, 1); small = B_.reshape(T.N//8, 8, T.N//8, 8, 3).mean((1, 3)); lin = lambda c: np.where(c <= .04045, c/12.92, ((np.maximum(c, 0)+.055)/1.055)**2.4); small = lin(small)
    size, at, turned, dens = place(); LM = np.array(size); say('light sheet', size, len(rects), 'pieces'); sh = {k: shell_done(k, at, turned, dens, LM) for k in shells}; parts = {k: v.done() for k, v in piles.items() if v.V}
    mean = {}
    for k in TILES: r = R.get({'white': 'plaster', 'tile': 'plaster', 'ceil': 'cloth', 'leather': 'piece'}.get(k, k)); mean[k] = B_[r[1]:r[3], r[0]:r[2]].reshape(-1, 3).mean(0)
    mean['white'] = np.array([.86, .835, .79]); mean['tile'] = np.array([.72, .70, .66]); mean['ceil'] = np.array([.93, .92, .90]); names = list(TILES)
    # everything that stops or throws back light, in one piece; what gives light itself does not stop it
    Vs, Fs, Cs, n = [], [], [], 0
    def put(V, F_, c): nonlocal n; Vs.append(V); Fs.append(F_+n); Cs.append(c); n += len(V)
    for q in sh.values(): put(q['V'], q['F'], lin(np.array([mean[names[round(r*255)]] for r in q['C'][q['F'][:, 0], 0]])))
    def pcol(q): u = q['U'][q['F']].mean(1); return small[np.clip((u[:, 1]*len(small)).astype(int), 0, len(small)-1), np.clip((u[:, 0]*len(small)).astype(int), 0, len(small)-1)]
    for k, q in parts.items():
        if k.startswith('room_') and k != 'room_cloth': ok = q['A'][q['F']].max(1) < .5; put(q['V'], q['F'][ok], pcol(q)[ok])
    for name, to, x, y, z, yaw, s, du in COPY:
        if to == 'glass': continue
        q = parts['u_'+name]; ok = q['A'][q['F']].max(1) < .5; put(q['V']*s@turn(yaw).T+A3(x, y, z), q['F'][ok], pcol(q)[ok])
    for x, z, yaw, arm in seats: q = parts['armchair' if arm else 'chair']; put(q['V']@turn(yaw).T+A3(x, F, z), q['F'], pcol(q))
    world = mesh('world', np.concatenate(Vs), np.concatenate(Fs), col=np.clip(np.concatenate(Cs), .01, .86)); world.data.materials.append(paint_mat(None)); say('world', len(np.concatenate(Fs)), 'triangles')
    if REDO:                                                     # points that are new (or moved a little) take the light of the nearest old point that looks the same way
        from scipy.spatial import cKDTree; out = dict(np.load(os.environ.get('ROOMS_RAW', '/tmp/rooms_raw.npz'))); keys = [k for k in parts if k.startswith('room_')]; NV = np.concatenate([parts[k]['B'] for k in keys]); NN = np.concatenate([parts[k]['N'] for k in keys]); NN[np.linalg.norm(NN, axis=1) < .5] = (0, 1, 0); np_ = len(NV); oV, oN = out['PV'], out['PN']; nc = 6*(len(seats)+len(COPY)); no = len(oV)-nc
        ix = np.r_[cKDTree(np.c_[oV[:no], oN[:no]*.25]).query(np.c_[NV, NN*.25])[1], np.arange(no, len(oV))]; m = len(ix); side = int(np.ceil(np.sqrt(m))); say('old light for', m, 'points')
        for k in ('pbounce', 'psky', 'psun', 'plamp', 'pglow'): v = out[k][::-1].reshape(-1, 3)[ix]; out[k] = np.r_[v, np.zeros((side*side-m, 3), v.dtype)].reshape(side, side, 3)[::-1]
        out['PV'], out['PN'] = np.r_[NV, oV[no:]], np.r_[NN, oN[no:]]; return finish(out, A, sh, parts, keys, np_, m, side, size, mean, seats, FADE, BIG)
    # the light sheet
    img = bpy.data.images.new('l', int(LM[0]), int(LM[1]), float_buffer=True, alpha=False); Vq, Fq, Uq, k0 = [], [], [], 0
    for q in sh.values(): Vq.append(q['V']+q['N']*.0015); Fq.append(q['F']+k0); Uq.append(np.c_[q['U'][:, 0], 1-q['U'][:, 1]]); k0 += len(q['V'])
    shell = mesh('shell', np.concatenate(Vq), np.concatenate(Fq), np.concatenate(Uq), np.tile([.6, .6, .6], (sum(len(f) for f in Fq), 1))); shell.data.materials.append(paint_mat(img))
    # one small tile for every point of the other things, a little before it, and six for every chair
    keys = [k for k in parts if k.startswith('room_')]; PV = np.concatenate([parts[k]['B'] for k in keys]); PN = np.concatenate([parts[k]['N'] for k in keys]); PN[np.linalg.norm(PN, axis=1) < .5] = (0, 1, 0); np_ = len(PV); six = np.array([(1, 0, 0), (-1, 0, 0), (0, 0, 1), (0, 0, -1), (0, 1, 0), (0, -1, 0)], float)
    def eye(x, z, yaw, k, d): # where the light of a chair is measured: never inside its own back. Before the back (what looks forward), well behind it, beside it, above and below the seat
        f = A3(np.sin(yaw), 0, np.cos(yaw)); c = d@f; at_ = A3(x, 0, z); return at_+A3(0, F+.78, 0)-f*.02 if k == 4 else at_+A3(0, F+.40, 0)-f*.45 if k == 5 else at_-f*.10+A3(0, F+.86, 0) if c > .3 else at_-f*.20+d*.26+A3(0, F+.82, 0) if c < -.3 else at_+d*.285+A3(0, F+.80, 0)
    reach = lambda n: np.abs(parts['u_'+n]['V']).max(0); CV = [eye(x, z, yaw, k, six[k]) for x, z, yaw, _ in seats for k in range(6)]
    for name, to, x, y, z, yaw, s, du in COPY: v = parts['u_'+name]['V']; m_ = (v.min(0)+v.max(0))/2; h_ = (v.max(0)-v.min(0))/2*s; hr = max(h_[0], h_[2]) if name != 'hatlamp' else .2; CV += [A3(x, y+m_[1]*s, z)+six[k]*((hr if k < 4 else h_[1])+.01)+(A3(0, .02, 0) if k < 4 else 0) for k in range(6)]
    CV = np.array(CV); PV = np.r_[PV, CV]; PN = np.r_[PN, np.tile(six, (len(seats)+len(COPY), 1))]; m = len(PV); side = int(np.ceil(np.sqrt(m))); up = np.where(np.abs(PN[:, 1:2]) < .9, A3(0, 1, 0)[None], A3(1, 0, 0)[None]); X = np.cross(up, PN); X /= np.linalg.norm(X, axis=1, keepdims=True); Y_ = np.cross(PN, X)
    o = PV+PN*.014; e = .006; quad4 = np.stack([o-X*e-Y_*e, o+X*e-Y_*e, o+X*e+Y_*e, o-X*e+Y_*e], 1).reshape(-1, 3); ix = np.arange(m); u0, v0 = ix % side, ix//side; uv = np.stack([np.stack([u0, v0], -1), np.stack([u0+1, v0], -1), np.stack([u0+1, v0+1], -1), np.stack([u0, v0+1], -1)], 1).reshape(-1, 2)/side; Fp = np.concatenate([np.stack([ix*4, ix*4+1, ix*4+2], -1), np.stack([ix*4, ix*4+2, ix*4+3], -1)])
    pimg = bpy.data.images.new('p', side, side, float_buffer=True, alpha=False); probe = mesh('probe', quad4, Fp, uv, np.tile([.6, .6, .6], (len(Fp), 1))); probe.data.materials.append(paint_mat(pimg))
    for q in (shell, probe): q.visible_diffuse = q.visible_glossy = q.visible_transmission = q.visible_shadow = q.visible_volume_scatter = False
    say('points', m, side)
    W, D = P['WINDOWS'], P['DOORS']; coll = S.collection
    def light(kind, at_, power, col, **o): l = bpy.data.lights.new('l', kind); l.energy = power; l.color = col; [setattr(l, k, v) for k, v in o.items() if k != 'rot']; q = bpy.data.objects.new('l', l); q.location = (at_[0], -at_[2], at_[1]); coll.objects.link(q); q.rotation_euler = o.get('rot', (0, 0, 0)); return q
    from mathutils import Vector
    w_ = bpy.data.worlds.new('w'); S.world = w_; w_.use_nodes = True; nt = w_.node_tree; bg = nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground'); tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); rp = nt.nodes.new('ShaderNodeValToRGB'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -1.; nt.links.new(tc.outputs['Generated'], sx.inputs[0]); nt.links.new(sx.outputs['Z'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], rp.inputs[0]); nt.links.new(rp.outputs[0], bg.inputs[0]); r_ = rp.color_ramp; r_.elements[0].position, r_.elements[0].color = .40, (.34, .36, .24, 1); r_.elements[1].position, r_.elements[1].color = .56, (1.0, .97, .90, 1); q = r_.elements.new(.80); q.color = (.62, .80, 1.0, 1)
    out = {}; spp = (24, 24) if QUICK else (160, 128)
    if not nt.links: pass
    # the day: the sky through every window (as doors for the light), the sun from the south-east, low enough to reach the floor
    bg.inputs[1].default_value = 3.0; day = []
    def portal(x0_, z0_, x1_, z1_, lo, hi, n): c = A3((x0_+x1_)/2, (lo+hi)/2, (z0_+z1_)/2)-A3(*n)*.14; q = light('AREA', c, 0, (1, 1, 1), shape='RECTANGLE', size=float(np.hypot(x1_-x0_, z1_-z0_)), size_y=hi-lo); q.data.cycles.is_portal = True; q.rotation_euler = Vector((n[0], -n[2], n[1])).to_track_quat('-Z', 'Y').to_euler(); day.append(q)
    for k, nrm in dict(eastN=(-1, 0, 0), eastS=(-1, 0, 0), north=(0, 0, 1), corner=(-.707, 0, .707), south=(0, 0, -1), gardenE=(0, 0, -1), gardenW=(0, 0, -1), west=(1, 0, 0)).items(): portal(*W[k], nrm)
    portal(*D['street'][:4], F, F+D['street'][4], (-1, 0, 0)); portal(*D['garden'][:4], F, F+D['garden'][4], (0, 0, -1))
    # the kitchen side is closed: warm light comes from there in both
    K = P['ROOMS']['kitchen']['box']; blk = mesh('blk', np.array([(-15.6, y, z) for y in (-1, 4.2) for z in (-6, 3)], float), np.array([[0, 1, 3], [0, 3, 2]]), col=np.full((2, 3), .1)); blk.data.materials.append(paint_mat(None))
    sun = light('SUN', (0, 10, 0), 15.0, (1.0, .86, .62), angle=.014); sd = A3(.70, .50, .51); sd /= np.linalg.norm(sd); sun.rotation_euler = Vector((-sd[0], sd[2], -sd[1])).to_track_quat('-Z', 'Y').to_euler(); day.append(sun)
    fire = [light('AREA', (-15.35, 1.9, -3.25), 26, (1.0, .52, .20), shape='DISK', size=1.3), light('AREA', (-15.35, 1.65, -1.3), 14, (1.0, .72, .42), shape='RECTANGLE', size=1.3, size_y=.9)]
    for q in fire: q.rotation_euler = Vector((1, 0, 0)).to_track_quat('-Z', 'Y').to_euler()
    # apart: the sun (sharp), the sky (soft), what bounces (very soft), so each can be freed of its grain in its own way
    n1, n2 = (16, 24) if QUICK else (64, 160); D1, I1 = ('DIRECT',), ('INDIRECT',)
    out['bounce'] = bake(shell, img, n2, I1); out['pbounce'] = bake(probe, pimg, n2, I1); say('day bounce'); sun.data.energy = 0.; out['sky'] = bake(shell, img, n1, D1); out['psky'] = bake(probe, pimg, n1*2, D1); say('sky'); bg.inputs[1].default_value = 0.; sun.data.energy = 15.; [setattr(q.data, 'energy', 0.) for q in fire]; out['sun'] = bake(shell, img, 24, D1); out['psun'] = bake(probe, pimg, 48, D1); say('sun'); fire[0].data.energy, fire[1].data.energy = 26, 14
    for q in day: bpy.data.objects.remove(q)
    bg.inputs[1].default_value = .0
    for x, y, z, pw, k in LAMPS:
        warm = (1.0, .76, .50)
        if k == 's': q = light('SPOT', (x, y, z), 70*pw, (1.0, .84, .64), spot_size=1.75, spot_blend=.75, shadow_soft_size=.05)
        elif k == 'u': q = light('AREA', (x, y, z), 60*pw, (1.0, .84, .62), shape='DISK', size=1.9); q.rotation_euler = (np.pi, 0, 0)
        elif k == 'h': light('POINT', (x, y, z), 20*pw, warm, shadow_soft_size=.06)
        elif k == 'r': light('POINT', (x, y, z), 26*pw, (1.0, .30, .22), shadow_soft_size=.15)
        else: light('POINT', (x, y, z), 26*pw, warm, shadow_soft_size=.07)
    for x0_, z0_, x1_, z1_ in (P['ROOMS']['front']['box'], P['ROOMS']['south']['box']): # the hidden light behind the edge of the ceiling
        for cx_, cz, sx_, sz in (((x0_+x1_)/2, z0_+.58, x1_-x0_-1.4, .04), ((x0_+x1_)/2, z1_-.58, x1_-x0_-1.4, .04), (x0_+.58, (z0_+z1_)/2, .04, z1_-z0_-1.4), (x1_-.58, (z0_+z1_)/2, .04, z1_-z0_-1.4)): q = light('AREA', (cx_, C-.06, cz), 1.0*max(sx_, sz), (1.0, .82, .60), shape='RECTANGLE', size=sx_, size_y=sz); q.rotation_euler = (np.pi, 0, 0)
    out['lamp'] = bake(shell, img, n1, D1); out['plamp'] = bake(probe, pimg, n1*2, D1); say('lamps'); out['glow'] = bake(shell, img, n2, I1); out['pglow'] = bake(probe, pimg, n2, I1); say('lamp bounce')
    out['at'] = np.array([(a[0], a[1], *((h, w) if tu else (w, h))) for a, tu, (w, h) in zip(at, turned, [(int(np.ceil(r[0]*d)), int(np.ceil(r[1]*d))) for r, d in zip(rects, dens)])]); out['PV'], out['PN'] = PV, PN
    np.savez(os.environ.get('ROOMS_RAW', '/tmp/rooms_raw.npz'), **out); print({k: np.percentile(v.mean(-1)[v.sum(-1) > 0], [5, 25, 50, 75, 95, 99]).round(3).tolist() for k, v in out.items()})
    finish(out, A, sh, parts, keys, np_, m, side, size, mean, seats, FADE, BIG)
def soft(a, at, s, wide=None): # the grain of the light goes away, every piece on its own so nothing leaks from its neighbour on the sheet
    out = a.copy()
    for j, (x, y, w, h) in enumerate(at.astype(int)): s_ = s*(wide[j] if wide is not None else 1); c = a[max(y-2, 0):y+h+2, max(x-2, 0):x+w+2]; m = (c.sum(-1) > 0).astype(float); g = nd.gaussian_filter(m, s_, mode='constant')+1e-6; b = np.stack([nd.gaussian_filter(c[..., k]*m, s_, mode='constant')/g for k in range(3)], -1); out[max(y-2, 0):y+h+2, max(x-2, 0):x+w+2] = b
    return out
def friends(v, V, N, r, groups): # the same for points: the average of the points round it that look the same way
    from scipy.spatial import cKDTree
    out = v.copy()
    for a, b, wide in groups: r_ = r*wide if r > .1 else r; T_ = cKDTree(V[a:b]); d, i = T_.query(V[a:b], k=min(14 if wide < 2 else 60, b-a), distance_upper_bound=r_); ok = np.isfinite(d); i = np.where(ok, i, 0); w = ok*np.clip((N[a:b][i]*N[a:b][:, None]).sum(-1)-.55, 0, 1)*np.exp(-(np.where(ok, d, 9)/r_*1.6)**2); w[:, 0] += 1e-4; out[a:b] = (v[a:b][i]*w[..., None]).sum(1)/w.sum(1)[:, None]
    return out
def curve(x, k): return 1-np.exp(-np.maximum(x, 0)**.78*k)         # soft at the top: a sunny floor by the window stays a floor, and deep in the house it is not dark
KD, KL = .60, 1.15
def pale(a, k): g = (a*(.3, .55, .15)).sum(-1, keepdims=True); return g+(a-g)*k
def finish(out, A, sh, parts, keys, np_, m, side, size, mean, seats, FADE, BIG):
    at = out['at']; enc = lambda x: np.clip(x, 0, 1)**(1/2.2); s = size[0]/1024*(.55 if QUICK else 1)
    D0 = 14 if QUICK else 26; of = lambda *n: {q['rc'] for s_ in shells.values() for q in s_.Q if q['r'] in [NR[k] for k in n]}; up, side_, tops = of('ceil'), of('plaster', 'woodwall', 'dado', 'stone')-of('ceil'), of('table', 'linen'); wide = np.array([3. if k in up else 1.5 if k in side_ else 1. for k in range(len(at))])*np.array([min((r[2] or D0)/D0, 1.6) for r in rects]); hue = np.ones(out['bounce'].shape[:2]+(1,), 'f4')*.5
    for k, (x, y, w, h) in enumerate(at.astype(int)): hue[max(y-2, 0):y+h+2, max(x-2, 0):x+w+2] = .12 if k in up else .20 if k in side_ else .50   # white ceilings and walls hardly take the colour of the floor
    dayw = pale(soft(out['bounce'], at, 3.2*s, wide)+soft(out['sky'], at, 1.7*s, wide), hue+.25)+soft(out['sun'], at, .55)*1.15; dayw = pale(dayw, np.minimum(hue+.3, 1))
    for k in up:                                                    # a white ceiling stays a calm white one by day, also deep in the house: hardly any clouds of shade in it
        x, y, w, h = at[k].astype(int); c = dayw[y:y+h, x:x+w]
        if c.size: q = np.percentile(c.reshape(-1, 3), 85, axis=0); q = q*max(1, .95/max((q*(.3, .55, .15)).sum(), .05)); a_ = slice(max(y-2, 0), y+h+2), slice(max(x-2, 0), x+w+2); on = dayw[a_].sum(-1, keepdims=True) > 0; dayw[a_] = np.where(on, dayw[a_]*.35+q*.65, 0)
    lampw = pale(soft(out['lamp'], at, 1.3*s, wide)+soft(out['glow'], at, 3.2*s, wide), hue+.12); L = np.concatenate([enc(curve(dayw, KD)), enc(curve(lampw, KL))], 1); im = Image.fromarray((L*255).round().astype('u1')); im.save(f'{DST}/resto_light.webp', 'WEBP', quality=86, method=6)
    g, i = [], 0
    for k in keys: g.append((i, i+len(parts[k]['V']))); i += len(parts[k]['V'])
    p = {k: out[k][::-1].reshape(-1, 3)[:m] for k in   # the first points lie in the lowest row of their picture
         ('pbounce', 'psky', 'psun', 'plamp', 'pglow')}; g = [(a, b, 3. if keys[j] == 'room_cloth' else 1.) for j, (a, b) in enumerate(g)]; f = lambda k, r: friends(p[k], out['PV'], out['PN'], r, g); pd, pl = curve(f('pbounce', .5)+f('psky', .3)+f('psun', .06), KD).mean(-1), curve(f('plamp', .16)+f('pglow', .5), KL).mean(-1); i = 0
    for k in keys: q = parts[k]; n = len(q['V']); a, b = np.maximum(pd[i:i+n], .035), np.maximum(pl[i:i+n], .05); thin = np.isclose(q['A'], .001); a[thin] = .70; b[thin] = np.maximum(b[thin], .25); q['A'][thin] = 0; a, b = (.26*a+.74*max(np.percentile(a, 85), .45), .34*b+.66*np.percentile(b, 85)) if k == 'room_cloth' else (a, b); q['L'] = np.stack([np.ones(n), a, b], -1); i += n
    sd, sl = pd[np_:].reshape(-1, 6), pl[np_:].reshape(-1, 6); even = lambda a: a*.55+.45*np.maximum(a.mean(1, keepdims=True), np.sort(a, 1)[:, 3:5].mean(1, keepdims=True)); sd, sl = even(sd), even(sl)
    for k, q in parts.items():
        if 'L' in q: continue
        y_ = q['V'][:, 1]; b = np.ones(len(y_)) if k == 'glass' else np.clip(.72+.28*(y_-y_.min())/max(np.ptp(y_), .001)*1.4, 0, 1) if k != 'u_hatlamp' else np.ones(len(y_))
        if k.startswith(('chair', 'armchair')): H = P['SEAT_H']; b = np.clip(.30+.75*y_/H, .3, 1); at_seat = (y_ > H-.06); d = np.clip((q['V'][:, 2]+.22)/.12, 0, 1); b = np.where(at_seat & (y_ < H+.10), np.minimum(b, .62+.38*d), b)
        q['L'] = np.stack([b, np.ones_like(b), np.ones_like(b)], -1)
    im = Image.fromarray((np.clip(A, 0, 1)*255).astype('u1'), 'RGBA'); s2 = (SHEET[0]//2, SHEET[1]//2); sm = Image.merge('RGBA', [c.resize(s2, Image.LANCZOS) for c in im.split()])
    for pic, f, lim in ((im, 'resto_in', 292e3), (sm, 'resto_in_s', 146e3)):
        for ql in range(86, 40, -4):
            pic.save(f'{DST}/{f}.webp', 'WEBP', quality=ql, method=6, exact=True, alpha_quality=60)
            if os.path.getsize(f'{DST}/{f}.webp') < lim: print(f, 'quality', ql); break
    def weld(q): k = np.c_[np.round(q['V']*4000), np.round(q['N']*60), np.round(q['U']*9000), np.round(q['A']*250), np.round(q['L']*120)].astype(int); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); F_ = inv.ravel()[q['F']]; ok = (F_[:, 0] != F_[:, 1]) & (F_[:, 1] != F_[:, 2]) & (F_[:, 0] != F_[:, 2]); return {**{a: q[a][i] for a in 'VNUAL'}, 'F': F_[ok], 'name': q['name']}
    def order(q): # neighbours in the list are neighbours in the room: packs smaller and draws faster
        f = q['F']; first = np.full(len(q['V']), len(f)*3); fl = f.ravel(); first[fl[::-1]] = np.arange(len(fl))[::-1]; o = np.argsort(first, kind='stable'); inv = np.empty_like(o); inv[o] = np.arange(len(o)); return {**q, **{a: q[a][o] for a in 'VNUAL'}, 'F': inv[f]}
    outp = []
    for k, q in sh.items(): outp.append(dict(name=k, V=np.round(q['V'], 4)/5, N=q['N'], U=q['U'], F=q['F'], C=q['C']))
    for k, q in parts.items(): q = order(weld(q)); big = k.startswith('room_') or k == 'glass'; outp.append(dict(name=k, V=(np.round(q['V'], 3) if k.startswith('room') else q['V'])/(5 if big else 1/4), N=q['N'], U=q['U'], F=q['F'], C=np.c_[np.round(q['L']*63)/63, q['A']]))
    rg = {'white': 'plaster', 'tile': 'plaster', 'ceil': 'cloth', 'leather': 'piece'}
    pack(outp, dict(seats=[[*np.round(s[:3], 4).tolist(), int(s[3]), *np.round(np.r_[a, b], 3).tolist()] for s, a, b in zip(seats, sd, sl)], names=(nm := sorted({c[0] for c in COPY})), copies=[[nm.index(c[0]), ['room_north', 'room_south', 'room_bar', 'room_veranda', 'glass', 'hang'].index(c[1]), *[round(float(v), 3) for v in c[2:7]], c[7], *np.round(np.r_[a, b]*99).astype(int).tolist()] for c, a, b in zip(COPY, sd[len(seats):], sl[len(seats):])], size=SHEET, light=list(map(int, size)), tiles=[[k, *map(int, R[rg.get(k, k)]), round(TILES[k][0], 4), round(TILES[k][1], 4), round(TILES[k][2], 4), *np.round(mean[k], 4).tolist()] for k in TILES], fades=[[round(float(v), 3) for v in f] for f in FADE], big=BIG), f'{DST}/resto_in.pack')
    c = {o['name']: len(o['F']) for o in outp}; print(c); print('rooms', sum(v for k, v in c.items() if k.startswith(('room', 'shell'))), 'copies', sum(c['u_'+q[0]] for q in COPY), len(COPY), 'glass', c['glass'], 'chairs', sum(c['armchair' if s[3] else 'chair'] for s in seats), {k: os.path.getsize(f'{DST}/{k}')//1000 for k in ('resto_in.pack', 'resto_in.webp', 'resto_in_s.webp', 'resto_light.webp')}, 'kB'); say('done')
    if 'count' in sys.argv: [print(n, *k, open(f'{HERE}/{k[1]}').read().split('\n')[k[2]-1][:120]) for k, n in sorted(Pile.count.items(), key=lambda q: -q[1])[:45]]
