#!/bin/zsh
# suite.sh : 현재 폴더(game)에서 전체 검사를 돌리고 실패만 보여준다.
J=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
ok=0; bad=0
for f in tools/v*.js; do
  case $f in tools/v062-engine*|tools/v108-*|tools/v103-phone*|tools/v184-phone*|tools/v185-phone*|tools/v186-phone*|tools/v187-phone*|tools/v188-phone*|tools/v189-phone*|tools/v190-phone*|tools/v191-phone*|tools/v192-phone*|tools/v193-phone*|tools/v194-phone*|tools/v195-phone*|tools/v196-phone*|tools/v197-phone*) continue;; esac
  out=$($J $f -- . 2>&1); rc=$?
  if [ $rc -eq 0 ] && ! echo "$out" | grep -qE "FAIL|실패 [1-9]"; then ok=$((ok+1)); else bad=$((bad+1)); echo "XX $f"; echo "$out" | grep -E "FAIL|실패|Error|Exception" | head -5; fi
done
echo "OK $ok BAD $bad"
osascript -l JavaScript tools/v103-phone.js 2>&1 | tail -2
