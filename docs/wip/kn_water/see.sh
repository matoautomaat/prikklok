S=/tmp/claude-0/s/315604982439/scratchpad; cd $S/kn_water; export NODE_PATH=/opt/node22/lib/node_modules EI_OUT=$S/kn_water/out; rm -f sheet.log
for a in ${1:-near all}; do bash $S/slot_low.sh timeout 200 node sheet.cjs ${ID:-lotil} plain morning ${a#all}; done > sheet.log 2>&1; echo ready >> sheet.log
