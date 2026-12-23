#!/bin/bash
cd "$(dirname "$0")"; timeout 280 node film.cjs "$1" > "log_$1.txt" 2>&1
