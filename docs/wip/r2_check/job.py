import sys; from L import rq
s=open(sys.argv[1]).read() if sys.argv[1].endswith('.js') else sys.argv[1]; print(rq('do',{'js':open('pre.js').read()+"\ntry {\n"+s+"\n} catch (e) { LG.push('JS: '+(e.stack||e.message).slice(0,500)); } return LG.join('\\n');"}))
