#!/bin/bash
D=$(dirname "$0"); export NODE_PATH=$(npm root -g); cd $D; CDP=9671 bash ../slot_low.sh node play.cjs "$@"
