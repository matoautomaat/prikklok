#!/bin/bash
# use.sh script.js : ride.js + lib.js + script
cat ride.js lib.js walk.js $1 > _$1; MAX=${MAX:-95000} bash run.sh 1 _$1 2>&1 | cut -c1-1100
