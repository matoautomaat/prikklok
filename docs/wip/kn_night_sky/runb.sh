#!/bin/bash
# runb.sh PORT prefix hours places...
cd $(dirname $0); port=$1; pre=$2; hours=$3; shift 3
for p in "$@"; do PORT=$port bash ../slot_low.sh timeout 280 node strip.cjs $p ${pre}_$p $hours ${WEATHER:-clear}; done
