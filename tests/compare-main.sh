#!/bin/zsh
# Release check: run every review round's probes against main (live) and against the working tree,
# and list any probe that was correct on main but is not correct now. Exit 1 if any regress.
set -u
ROOT=${0:A:h:h}; D=$(mktemp -d); trap 'rm -rf $D' EXIT
mkdir -p $D/src $D/tests/.out
# origin/main is what GitHub Pages serves. The local main branch can be stale (it was, 12-28 to 12-29), so never use it.
git -C $ROOT fetch -q origin main || { echo "compare-main: could not fetch origin/main"; exit 1; }
BASE=${1:-origin/main} # pass a tag to compare with an older release
echo "comparing with $BASE: $(git -C $ROOT log -1 --format='%h %s' $BASE | cut -c1-90)"
git -C $ROOT show ${BASE}:src/parse.js > $D/src/parse.js; git -C $ROOT show ${BASE}:src/verdict.js > $D/src/verdict.js
[ -s $D/src/parse.js ] && [ -s $D/src/verdict.js ] || { echo "compare-main: could not read $BASE"; exit 1; }
cp $ROOT/src/extract-node.mjs $D/src/; cp $ROOT/package.json $D/; ln -s $ROOT/node_modules $D/node_modules
cp -R $ROOT/tests/cert* $D/tests/ 2>/dev/null
# Runners print results three ways: "correct NAME", "OK NAME [good]" (cert8) and "NAME: CORRECT" / "== NAME: CORRECT" (cert28, cert31).
norm() { perl -ne '
  s/^== //;
  my ($n, $k);
  if (/^([\w.-]+): (CORRECT-NOT-GREEN|CORRECT|FLAGGED|SILENT|WRONG)(?![\w-])/) { ($n, $k) = ($1, lc $2) }
  elsif (/^OK\s+(\S+?):?\s+.*verdict=(\w+)/ || /^OK\s+(\S+?):?\s+\[(\w+)\]/) { ($n, $k) = ($1, $2 eq "good" ? "correct" : "correct-not-green") }
  elsif (/^(correct|pass|flagged|silent|visible|false-alarm|wrong)([-\w()]*)\s+(\S+)/i) { my $x = lc $2; $n = $3; $k = lc $1; $k = "correct" if $k eq "pass"; $k .= $x unless $x eq "-green"; $k = "silent" if $k =~ /silent/ }
  print "$k $n\n" if $n && $n !~ /^\d+$/;
' | sort -k2; }
# A runner that hangs is killed after 5 minutes; the count check below then fails the release.
run() { perl -e 'alarm 300; exec @ARGV' node $1 2>/dev/null | norm; }
bad=0
for dir in $ROOT/tests/cert*-tech; do
  r=${dir:t}; [ -f $dir/run.mjs ] || continue
  (cd $D && run tests/$r/run.mjs) > $D/main.txt
  (cd $ROOT && run tests/$r/run.mjs) > $D/next.txt
  m=$(wc -l < $D/main.txt); n=$(wc -l < $D/next.txt)
  if [ $m -ne $n ] || [ $n -eq 0 ]; then echo "INCOMPLETE $r: $m probes on main, $n now"; bad=1; else echo "$r: compared $n"; fi
  reg=$(join -1 2 -2 2 $D/main.txt $D/next.txt | awk '($2=="correct" && $3!="correct") || ($3=="silent" && $2!="silent") {print $1, $2"->"$3}')
  if [ -n "$reg" ]; then echo "REGRESSION in $r:"; echo "$reg"; bad=1; fi
done
[ $bad = 0 ] && echo "compare-main: no probe got worse than main"
exit $bad
