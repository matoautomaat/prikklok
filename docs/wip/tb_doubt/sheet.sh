#!/bin/bash
# sheet.sh name cols width : the pictures of a film side by side
cd /tmp/claude-0/s/315604982439/scratchpad/tb_doubt/shots && montage $(ls $1_[0-9][0-9].png) -tile ${2:-6}x -geometry ${3:-260}x+4+4 -background '#222' sheet_$1.png && identify sheet_$1.png
