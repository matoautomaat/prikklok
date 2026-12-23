#!/bin/bash
cd /tmp/claude-0/s/315604982439/scratchpad/ld_folk; timeout 90 node shoot.cjs ${1:-j4}.js > ${1:-j4}.log 2>&1; echo klaar >> ${1:-j4}.log
