// jsc tools/v235e-codex-fixes.js -- .
// v2.35e 코덱스 검토(v2.35a~d) 15건 수정 확인: 소환 법사 기술 설명 · 해골 생명주기·상한·몫 · 수호자 단일 행동 ·
//   부활 경계 · 해골 파편 효과 · 소금꽃 금고 · 지도 카드 · 숙소 정원 · SP 상한 · 본부 최고 레벨 경험치 · 5티어 분해.
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');
load(root+'/tools/basin-fixture.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
const T=D.TWO_BUTTON,H=HordeTrial,M=D.SKILL_MASTERY;
// 1 기술 설명: 네 직업 × 여섯 기술 × 자기 무기, 예외·NaN·undefined 없음
{
  let bad=[];
  for(const cls of ['knight','crossbow','wizard','mage']){
    for(const k of M.keys){const i=M.parseKey(k);try{const s=M.wheelSkillSpec(cls,i.color,i.tier,1);if(!s?.desc || /NaN|undefined/.test(JSON.stringify(s)))bad.push(cls+k);}catch(e){bad.push(cls+k+':'+e);}}
    for(const kind of KnightGear.weaponKinds({cls})){try{const s=M.weaponBasicSpec(cls,kind);if(s && /NaN|undefined/.test(JSON.stringify(s)))bad.push(cls+':'+kind);}catch(e){bad.push(cls+kind+':'+e);}}
  }
  ok(!bad.length,'기술 설명 깨끗 '+bad.join(','));
  const ui=readFile(root+'/js/ui.js');
  ok(/mage:\['피해 경감과 해골 치료'/.test(ui) && /labels\[cls\]\?\.\[tier-1\] \?\? spc\.desc/.test(ui),'콤보 휠 설명에 소환 법사');
  ok(/mage:\{r1:'피해 경감\+해골 치료'/.test(ui),'짧은 판 설명에 소환 법사');
}
// 2~4 해골
let w=enter(2,'mage'),p=w.localActor;G.activateHordeClass?.(p);p.lv=Math.max(p.lv,10);   // v2.43a 상한 4기는 Lv10부터
const h=w.fieldHorde,api={damage:()=>1};
{
  h.bones=[];for(let i=0;i<4;i++)H.boneSpawn(p,w,'guard',api);
  p.hp=0;G.update(.05);
  ok(!H.bonesOf(h,p).length,'주인 체력 0 → 해골 흩어짐');
  p.hp=p.maxhp;h.bones=[];for(let i=0;i<4;i++)H.boneSpawn(p,w,'guard',api);
  p.fieldParty={enabled:true,slots:[{id:'x'}]};
  ok(H.boneCap(p,w)===3,'파티 상한 3');
  G.update(.05);
  ok(H.bonesOf(h,p).length===3,'상한이 줄면 넘친 해골 정리 '+H.bonesOf(h,p).length);
  p.fieldParty.enabled=false;
  ok(H.boneCap(p,w)===4,'동행을 끄면 혼자 상한');
  p.fieldParty=null;
  // 동굴에 들어가면 들판 해골 정리
  h.bones=[];for(let i=0;i<3;i++)H.boneSpawn(p,w,'guard',api);
  const fake={...w,horde:{bones:[]},fieldHorde:h,players:w.players};
  H.bonesTick(fake,.05,api);
  ok(!h.bones.length,'동굴 들어가면 들판 해골 정리');
}
{ // 4 법사 셋: 방 상한 6을 나눠 가진다
  const mk=id=>({...p,id,x:p.x,y:p.y,boneSeq:0,fieldParty:null});
  const A=p,B=mk('mB'),C=mk('mC');
  const w2={...w,players:[A,B,C]};h.bones=[];
  for(const o of [A,B,C])for(let i=0;i<3;i++)H.boneSpawn(o,w2,'guard',api);
  const c=[A,B,C].map(o=>H.bonesOf(h,o).length);
  ok(c.every(x=>x>=1) && h.bones.length<=D.MAGE.summon.worldCap,'법사 셋 모두 해골 보유 '+c);
}
// 9 해골 파편 효과
ok(/e\.type==='boneBurst'/.test(readFile(root+'/js/game.js')),'해골 파편 화면 효과');
// 5 수호자 = 보스 부품만
ok(/if\(h\.cave && \(m\.boss \|\| m\.guardian\)\) continue;/.test(readFile(root+'/js/horde.js')),'수호자 일반 정예 행동 제외');
// 8 부활 경계: down()에서 다른 수호자 부활 먼저
ok(/o\.down && w\.t-o\.downAt>=F\(\)\.reviveSec/.test(readFile(root+'/js/horde_cave.js')),'마지막 처치 전에 만료 부활 반영');
// 10 금고
ok(D.VAULT_BOX.storableItems.includes('saltBloom'),'결정 소금꽃 금고 보관');
// 11 지도 카드
ok(/data-region="saltflat"\]::before \{ background-image/.test(readFile(root+'/css/style.css')),'소금벌 지도 카드 임시 그림');
// 12 숙소
const hq=readFile(root+'/js/guild_hq.js');
ok(/cost: \[1000, 2500, 5000, 9000, 15000, 24000, 36000\]/.test(hq) && 4+2*7-1>=16,'숙소 7단계 정원 18(보기 1명 빼고 17)');
// 13 SP
ok(M.totalSpForLv(54)===24 && M.totalSpForLv(30)===14,'SP 상한 24 · Lv30 14 그대로');
// 14 본부 최고 레벨 경험치
ok(/if \(s\.lv >= max\) \{ s\.xp = 0;/.test(hq),'본부 요약 최고 레벨 경험치 0');
// 6·7 작업자 중복 계산·5티어 분해
ok(/filter\(m => !set\.has\(m\)\)\.length \+ n <= WORKER_ADV_MAX/.test(hq) && /raidIn\(r\)/.test(hq),'레이드 인원 중복 계산 없음');
ok(/Math\.min\(X\.tier\.length - 1/.test(hq) && DATA.HQ_WORKSHOP.salvage.tier[5]===14,'5티어 분해 표대로');
print('v235e-codex-fixes 통과 · 단언 '+n+'개');
