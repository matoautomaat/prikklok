"""CLOUD GARDEN - writes the people to a gzipped GLB (people.pack). Meshes carry joints and weights but no skin: the skeletons
are plain lists in the scene's extras (name, parent, place), so two people can share bone names and people.js can build as many
skeletons as it needs. Places are kept in steps of 1/8192 m, directions in 1/127, weights in 1/255: people.js unpacks them."""
import json, struct, gzip, numpy as np
Q = 8192
def pack(parts, extras, dst):
    B, J = bytearray(), {'asset': {'version': '2.0'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': [], 'extras': extras}], 'nodes': [], 'meshes': [], 'accessors': [], 'bufferViews': [], 'buffers': []}
    CT = {'i2': 5122, 'u2': 5123, 'i1': 5120, 'u1': 5121}
    def acc(a, ty, norm=False, tgt=34962, mm=None):
        a = np.ascontiguousarray(a); w = a.shape[1] if a.ndim > 1 else 1
        if tgt == 34962 and (w*a.itemsize) % 4: a = np.c_[a, np.zeros((len(a), (4-(w*a.itemsize) % 4)//a.itemsize), a.dtype)]       # every point starts on a whole word
        while len(B) % 4: B.append(0)
        v = {'buffer': 0, 'byteOffset': len(B), 'byteLength': a.nbytes, 'target': tgt}
        if tgt == 34962: v['byteStride'] = a.shape[1]*a.itemsize
        B.extend(a.tobytes()); J['bufferViews'].append(v); q = {'bufferView': len(J['bufferViews'])-1, 'componentType': CT[a.dtype.str[1:]], 'count': len(a), 'type': ty}
        if norm: q['normalized'] = True
        if mm is not None: q['min'], q['max'] = mm.min(0).tolist(), mm.max(0).tolist()
        J['accessors'].append(q); return len(J['accessors'])-1
    for p in parts:
        V = np.round(p['V']*Q).astype('<i2'); at = {'POSITION': acc(V, 'VEC3', mm=V), 'NORMAL': acc(np.clip(np.round(p['N']*127), -127, 127).astype('i1'), 'VEC3', True), 'TEXCOORD_0': acc(np.clip(np.round(p['U']*65535), 0, 65535).astype('<u2'), 'VEC2', True)}
        if p.get('J') is not None: at['JOINTS_0'] = acc(p['J'].astype('u1'), 'VEC4'); at['WEIGHTS_0'] = acc(whole(p['W']), 'VEC4', True)
        if p.get('C') is not None: at['COLOR_0'] = acc(np.clip(np.round(p['C']*255), 0, 255).astype('u1'), 'VEC4', True)
        pr = {'attributes': at, 'indices': acc(p['F'].astype('<u2').ravel(), 'SCALAR', tgt=34963)}; me = {'name': p['name'], 'primitives': [pr]}
        if p.get('M'):
            pr['targets'] = [{'POSITION': acc((d := np.round((q[0] if isinstance(q, tuple) else q)*Q).astype('<i2')), 'VEC3', mm=d), **({'NORMAL': acc(np.clip(np.round(q[1]*63.5), -127, 127).astype('i1'), 'VEC3', True)} if isinstance(q, tuple) else {})} for q in p['M'].values()]; me['extras'] = {'targetNames': list(p['M'])}
        J['meshes'].append(me); J['nodes'].append({'name': p['name'], 'mesh': len(J['meshes'])-1}); J['scenes'][0]['nodes'].append(len(J['nodes'])-1)
    while len(B) % 4: B.append(0)
    J['buffers'] = [{'byteLength': len(B)}]; js = json.dumps(J, separators=(',', ':')).encode(); js += b' '*(-len(js) % 4)
    raw = struct.pack('<III', 0x46546C67, 2, 28+len(js)+len(B)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(B), 0x004E4942) + bytes(B)
    g = gzip.compress(raw, 9, mtime=0); open(dst, 'wb').write(g); print(dst, len(raw), 'bytes, gzipped', len(g), {p['name']: len(p['F']) for p in parts})
def whole(w):
    """Weights in 255 steps that add up to exactly 255."""
    w = np.round(w/w.sum(1, keepdims=True)*255).astype(int); w[np.arange(len(w)), w.argmax(1)] += 255-w.sum(1); return w.astype('u1')
