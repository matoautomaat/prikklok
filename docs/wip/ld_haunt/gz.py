import gzip, json, struct, sys, collections
b = open(sys.argv[1], 'rb').read(); b = gzip.decompress(b) if b[:2] == b'\x1f\x8b' else b
n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20+n]); bin_ = b[20+n+8:]
c = collections.Counter(); raw = collections.Counter()
for m in j['meshes']:
    p = m['primitives'][0]
    for a, i in [*p['attributes'].items(), ('idx', p['indices'])]:
        q = j['accessors'][i]; v = j['bufferViews'][q['bufferView']]; s = v.get('byteStride'); o = v.get('byteOffset', 0)+q.get('byteOffset', 0); size = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}[q['componentType']]*{'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[q['type']]; d = bin_[o:o+(s or size)*q['count']]; c[a] += len(gzip.compress(d, 9)); raw[a] += len(d)
print(dict(c), dict(raw), 'json', len(gzip.compress(b[20:20+n], 9)), len(b))
