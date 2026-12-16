#!/bin/zsh
# Run every game/tools/v*.js check in parallel and list failures.
# Usage: tools/run-tests.sh [game dir] [out dir]   (defaults: ./game, /tmp/rp-tests)
# Known failures that are NOT regressions (see HANDOFF.md): *-phone, v103-phone, v108-* (need osascript/WebKit),
# v174-horde, v176-skills, v177-fieldskills are timing tests: if one fails under parallel load, rerun it alone.
# (v158-party-line, v186-horde-cave, v196-laps were fixed in v2.29b.)
G=${1:-$PWD/game}; O=${2:-/tmp/rp-tests}; mkdir -p $O; rm -f $O/*(N)
export O JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
cd $G || exit 1
ls tools/v*.js | grep -v v062-engine | xargs -P 8 -n 1 zsh -c 'n=$(basename $0 .js); timeout 900 $JSC $0 -- . > $O/$n.txt 2>&1; echo "$? $n" >> $O/_status'
echo "ran $(wc -l < $O/_status) checks; failures:"
grep -v '^0 ' $O/_status | grep -vE 'phone|v108-' || echo "  none (beyond the known list)"
# v2.35p: some checks print FAIL but still exit 0 (v231a-workshop hid a failure that way). List those too.
quiet=$(grep '^0 ' $O/_status | awk '{print $2}' | grep -vE 'phone|v108-' | while read n; do grep -qE '^FAIL|[^A-Za-z]FAIL[^A-Za-z]|[^A-Za-z]FAIL$|^Exception' $O/$n.txt && echo "  $n (exit 0 but printed FAIL/Exception)"; done)
[ -n "$quiet" ] && echo "$quiet"
true
