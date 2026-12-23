#!/bin/bash
# use.sh script.js : ride.js + lib.js + script
cat ride.js lib.js what.js > _$1; cat $1 >> _$1; grep -q "walk(" $1 && { cat ride.js lib.js what.js walk.js $1 > _$1; }; MAX=${MAX:-95000} bash run.sh 1 _$1 2>&1 | cut -c1-4000
