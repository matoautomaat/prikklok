f='/home/user/prikklok-kin/web/sky/echo/finds.js';t=open(f).read()
a="r = await tell('meet', 'asami'); } catch { return; }"
assert t.count(a)==1; t=t.replace(a,"r = await tell('meet', 'asami'); } catch { ui.say(t('say.later'), { icon: 'person' }); return; }")
b="    if (d < 2.8 && Math.abs(me.y - A.y) < 1.5 && T > A.said) offer('asami'"
assert t.count(b)==1; t=t.replace(b,"    if (d < 2.8 && Math.abs(me.y - A.y) < 1.5 && T > A.said && A.leave <= 0) offer('asami'")
open(f,'w').write(t)
