#!/bin/bash
# job.sh name: the pictures of name.txt (first line the query, second the pictures, rest the js)
cd $(dirname $0); rm -f $1.log; q=$(sed -n 1p $1.txt); f=$(sed -n 2p $1.txt); TAILN=40 ./run.sh "$q" "$f" "$(tail -n +3 $1.txt)" ${3:-1000} ${4:-750} > $1.tmp 2>&1; python3 mos.py $1.jpg $(echo $f | tr ',' ' ') >> $1.tmp 2>&1; echo done >> $1.tmp; mv $1.tmp $1.log
