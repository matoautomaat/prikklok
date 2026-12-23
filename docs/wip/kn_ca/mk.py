# makes kn_ca/cand = release/joined (or argv[1]) + only the seven animals
import subprocess, os, shutil, sys
K='/home/user/prikklok-kin'; S='/tmp/claude-0/s/315604982439/scratchpad/kn_ca'; C=S+'/cand'; J=sys.argv[1] if len(sys.argv)>1 else 'release/joined'; B='86c3743'
A=['kwaki','lotil','snippo','trommo','zegella','oeli','lampio']
def show(r,f): return subprocess.run(['git','-C',K,'show',f'{r}:{f}'],capture_output=True).stdout
OWN=[p for a in A for p in (f'web/sky/echo/beasts/{a}.js',f'web/sky/assets/beasts/{a}.pack',f'art/sky/beasts/{a}.py')]+['art/sky/beasts/_raw.py']
R=['species.js','moves.js','wilds.js']
WHOLE=['art/sky/beasts/sheet.cjs']+[f'{d}/{f}' for d in ('web/sky/echo/rules','supabase/functions/echo/rules') for f in R]+['web/sky/echo/'+f for f in ('music.js','beasts.js','signs.js','touch_wonder.js','beasts/_move.js','beasts/_stand.js','rules/core.js','wild.js')]+['supabase/functions/echo/rules/core.js','tests/echo/rules.test.mjs','tests/echo/field.test.mjs','tests/sky/arena.test.mjs']
SKIP={'web/sky/echo/rules/core.js','supabase/functions/echo/rules/core.js'} # their difference is not ours
if __name__=='__main__':
    shutil.rmtree(C,ignore_errors=True); os.makedirs(C); subprocess.run(f'git -C {K} archive {J} web tests supabase art/sky | tar x -C {C}',shell=True,check=True)
    for f in OWN: os.makedirs(os.path.dirname(f'{C}/{f}'),exist_ok=True); shutil.copy(f'{K}/{f}',f'{C}/{f}')
    for f in WHOLE:
        if f in SKIP: continue
        base=show(B,f) or show(J,f)
        for n,t in (('m',open(f'{K}/{f}','rb').read()),('b',base),('j',show(J,f))): open(f'{S}/_{n}','wb').write(t)
        r=subprocess.run(['git','merge-file','-p',f'{S}/_m',f'{S}/_b',f'{S}/_j'],capture_output=True)
        if r.returncode: print('CONFLICT',f,r.returncode)
        open(f'{C}/{f}','wb').write(r.stdout)
    for f in OWN+WHOLE: # say what is different from J
        d=subprocess.run(['diff','-u0',f'{C}/{f}','-'],input=show(J,f),capture_output=True).stdout.decode(errors='replace').splitlines() if f.endswith(('.js','.mjs','.cjs')) and f in WHOLE else []
        if f in WHOLE: print(f, sum(x.startswith('-') for x in d)-1 if d else 0, 'lines new,', sum(x.startswith('+') for x in d)-1 if d else 0, 'gone')
