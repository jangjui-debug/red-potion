#!/bin/zsh
# 코덱스 일감 줄 세우기(Claude 2026-12-12): 폴더 목록을 받아 두 개씩 차례로 돌린다. 각 폴더의 지시서.md를 그대로 준다.
# 쓰기: nohup tools/codex_queue.sh <이름> 폴더1 폴더2 ... &   → 진행은 _queue_<이름>.log
cd "$(dirname "$0")/.." || exit 1
name=$1; shift
log="_queue_$name.log"; echo "시작 $(date '+%H:%M') · $# 개" > "$log"
run(){ d=$1; echo "▶ $d $(date '+%H:%M')" >> "$log"
  (cd "$d" && codex exec --skip-git-repo-check --sandbox workspace-write -c model_reasoning_effort=medium "$(cat 지시서.md)" > "../_codex_${d}_줄.log" 2>&1 < /dev/null)
  echo "■ $d $(date '+%H:%M') 끝($?)" >> "$log"; }
while (( $# )); do
  run "$1" & shift
  if (( $# )); then run "$1" & shift; fi
  wait
done
echo "모두 끝 $(date '+%H:%M')" >> "$log"
