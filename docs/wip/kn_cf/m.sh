# three-way: ours (worktree) / base / joined -> $S/mg/<file>, and its diff against joined
S=/tmp/claude-0/s/315604982439/scratchpad/kn_cf; cd /home/user/prikklok-kin; mkdir -p $S/mg
for f in "$@"; do o=$S/mg/$(echo $f | tr / _); git show 86c3743:$f > $S/_b 2>/dev/null || : > $S/_b; git show release/joined:$f > $S/_j; cp $f $S/_m; git merge-file -p $S/_m $S/_b $S/_j > $o; echo "#### $f conflicts=$?"; diff -U0 $S/_j $o | cut -c1-1500; done
