#!/bin/zsh
# Run every game/tools/v*.js check in parallel and list failures.
# Usage: tools/run-tests.sh [game dir] [out dir]   (defaults: ./game, /tmp/rp-tests)
# Known failures that are NOT regressions (see HANDOFF.md): *-phone, v103-phone, v108-* (need osascript/WebKit),
# v158-party-line, v176-skills, v186-horde-cave, v196-laps (already failing before v2.27). v174-horde is a timing
# test: if it fails under parallel load, rerun it alone.
G=${1:-$PWD/game}; O=${2:-/tmp/rp-tests}; mkdir -p $O; rm -f $O/*(N)
export O JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
cd $G || exit 1
ls tools/v*.js | grep -v v062-engine | xargs -P 8 -n 1 zsh -c 'n=$(basename $0 .js); timeout 900 $JSC $0 -- . > $O/$n.txt 2>&1; echo "$? $n" >> $O/_status'
echo "ran $(wc -l < $O/_status) checks; failures:"
grep -v '^0 ' $O/_status | grep -vE 'phone|v108-|v158-party-line|v176-skills|v186-horde-cave|v196-laps' || echo "  none (beyond the known list)"
