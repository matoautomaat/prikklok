import gzip,json,struct,sys
b=open(sys.argv[1],'rb').read()
if b[:2]==b'\x1f\x8b': b=gzip.decompress(b)
n=struct.unpack('<I',b[4:8])[0]; d=json.loads(b[8:8+n]); print(b[:4]); print([ (p[0],p[1],p[2]) for p in d['parts']]); e=d['extras']; print(e.keys()); print([ (x[0],x[1],[round(v,3) for v in x[2:]]) for x in e['bones']]); k=list(e['people'])[0]; print({a:(v if a!='rest' else '..') for a,v in e['people'][k].items()})
