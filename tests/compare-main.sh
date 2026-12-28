#!/bin/zsh
# Release check: run every review round's probes against main (live) and against the working tree,
# and list any probe that was correct on main but is not correct now. Exit 1 if any regress.
set -u
ROOT=${0:A:h:h}; D=$(mktemp -d); trap 'rm -rf $D' EXIT
mkdir -p $D/src $D/tests/.out
git -C $ROOT show main:src/parse.js > $D/src/parse.js; git -C $ROOT show main:src/verdict.js > $D/src/verdict.js
cp $ROOT/src/extract-node.mjs $D/src/; cp $ROOT/package.json $D/; ln -s $ROOT/node_modules $D/node_modules
cp -R $ROOT/tests/cert* $D/tests/ 2>/dev/null
norm() { grep -E '^(correct|CORRECT|PASS|pass|flagged|FLAGGED|SILENT|silent|correct-not-green)\b' | awk '{s=tolower($1); if (s=="pass") s="correct"; print s, $2}' | sort -k2; }
bad=0
for dir in $ROOT/tests/cert*-tech; do
  r=${dir:t}; [ -f $dir/run.mjs ] || continue
  (cd $D && node tests/$r/run.mjs 2>/dev/null | norm) > $D/main.txt
  (cd $ROOT && node tests/$r/run.mjs 2>/dev/null | norm) > $D/next.txt
  reg=$(join -1 2 -2 2 $D/main.txt $D/next.txt | awk '($2=="correct" && $3!="correct") || ($3=="silent" && $2!="silent") {print $1, $2"->"$3}')
  if [ -n "$reg" ]; then echo "REGRESSION in $r:"; echo "$reg"; bad=1; fi
done
[ $bad = 0 ] && echo "compare-main: no probe got worse than main"
exit $bad
