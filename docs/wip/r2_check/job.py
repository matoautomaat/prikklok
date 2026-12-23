import sys,base64; from L import rq
s=open(sys.argv[1]).read() if sys.argv[1].endswith('.js') else sys.argv[1]; r=rq('do',{'js':open('pre.js').read()+"\ntry {\n"+s+"\n} catch (e) { LG.push('JS: '+(e.stack||e.message).slice(0,500)); } return LG.join('\\n');"})
for l in r.split('\n'):
    if l.startswith('IMG '): _,n,d=l.split(' ',2); open('shots/'+n+'.jpg','wb').write(base64.b64decode(d))
    else: print(l)
