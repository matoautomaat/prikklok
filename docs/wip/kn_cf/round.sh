export NODE_PATH=$(npm root -g); cd /tmp/claude-0/s/315604982439/scratchpad/kn_cf
rm -f live9655.ok; (PORT=8655 CDP=9655 node live.cjs "me=new2&film=0&weather=clear&hour=0.42" > live1.txt 2>&1 &)
for w in asami lan bo xin; do timeout 280 node studio.cjs j_$w.json > j_$w.log 2>&1; done
sleep 3000 & wait
