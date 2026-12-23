import re,subprocess
def grab(sh,args):  # the js a script would run, without running it
    t=open(sh).read().replace('bash run.sh','echo_ '); open('/tmp/claude-0/s/315604982439/scratchpad/r2_place/_t.sh','w').write('echo_(){ printf "%s" "$3"; }\n'+t)
    return subprocess.run(['bash','_t.sh',*args],capture_output=True,text=True).stdout
js=[grab('sit.sh',['x','0.4','-2.5,-7;-8.5,1;-8,9;-15,14;-3,8']), grab('pace.sh',['x','0.4','7,1.5;-1.7,1.5;-3.4,-0.5;-3.4,-3.5;-5.2,-3.5;-7.7,-1.2;-11.6,0.64;-14,0.64;-16.6,0.64;-21.5,0.4;-23.2,0.4;-23.2,3.4;-19.5,6.2;-17.2,12.3;-14.4,13;-14.4,10.5;-9.3,8.6;-4,8']).replace('45000','60000')]
see=subprocess.run(['bash','-c',''],capture_output=True); import os; os.environ.update(AX='-20.5',AZ='1',NAP='1500')
js.insert(1,grab('see.sh',['x','0.4','-22,3,9,-17,4,1,60;-22.3,1.75,-1.1,-24.4,0.75,-2.1,55']))
open('fin.js','w').write('@@'.join(js)); print(len(js[0]),len(js[1]),len(js[2]))
