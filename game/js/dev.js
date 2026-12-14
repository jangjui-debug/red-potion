// v1.21 (Claude) 개발자 시험 창. 시험 주소에서 F9 또는 ` 키로 연다.
// 레벨 마음대로, 범람 마리 수 배율, 지금 바로 범람, 평화, 체력 고정, 골드·물약 채우기.
// 게임 규칙 코드는 건드리지 않고 GAME.dev 손잡이와 D.FRONT 수치만 만진다. 바꾼 것은 저장에도 남는다(시험용).
(() => {
  'use strict';
  const SIDES = [['east', '동'], ['south', '남'], ['west', '서'], ['north', '북']];
  const KEY = 'rp_dev';
  let box, timer, keepHp = false;
  const G = () => window.GAME, S = () => G()?.S, dev = () => G()?.dev;
  const base = {};
  const world = () => S()?.world;
  const localActor = () => world()?.localActor;
  const queryDev = () => /(?:^|[?&])dev=1(?:&|$)/.test(window.location?.search || '');
  function isDevAllowed() {
    return queryDev() || window.location?.hash === '#dev' || !!document.querySelector?.('meta[name="rp-dev"]');
  }
  function settings() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } }
  function store(v) { try { localStorage.setItem(KEY, JSON.stringify({ ...settings(), ...v })); } catch (_) {} }
  function note(msg) { const el = box?.querySelector('[data-note]'); if (el) el.textContent = msg; }

  // 범람 마리 수 배율: 방위별 원래 값을 기억해 두고 곱한다.
  function applyScale(side, k) {
    const F = dev()?.FRONT; if (!F) return;
    if (!(side in base)) base[side] = F.floodSize[side];
    F.floodSize[side] = Math.max(1, Math.round(base[side] * k));
  }
  function scales() { return settings().scale || {}; }

  function setLevel(target, p = localActor()) {
    const D = G().D; if (!p) return '게임 시작 후 사용';
    target = Math.max(1, Math.min(D.MAX_LV, target | 0));
    if (target > p.lv) {
      let need = -p.xp;
      for (let lv = p.lv; lv < target; lv++) need += D.XP_NEXT[lv - 1];
      dev().gainXp(Math.max(1, need));   // 실제 레벨업 경로(스킬 열림·공속 단계·체력 증가)를 그대로 탄다
    } else if (target < p.lv) {
      const st = dev().statsFor(p.cls, target);
      Object.assign(p, { lv: target, xp: 0, maxhp: st.hp, maxmp: st.mp, hp: st.hp, mp: st.mp });
      dev().refreshStats();
      const sp = G().speedTier(p.cls, target); p.speedTier = sp.tier; p.aspd = sp.aspd;
    }
    G().saveGame(); if (window.UI) UI.dirty = true;
    return '레벨 ' + p.lv;
  }

  function nestFor(side, p) {
    const D = G().D;
    const keys = Object.keys(D.NESTS).filter(k => D.NESTS[k].side === side);
    // 잠긴 둥지(앞 던전 미완료)도 시험용으로 열어 준다.
    for (const k of keys) { const need = D.NESTS[k].needs; if (need) ((p.dungeons ||= {})[need] ||= { wins: 0 }).wins ||= 1; }
    return keys.find(k => !dev().nestReady || dev().nestReady(k)) || keys[0];
  }
  function floodNow(side, skipWarning, actor = localActor()) {
    const s = S(); if (!actor) return '게임 시작 후 사용';
    if (s.region !== 1 || s.hard) return '본성 지역(1지역, 보통 난이도)에서만 범람 시험 가능';
    const key = nestFor(side, actor), st = G().nestSt(key);
    Object.assign(st, { peace: 0, rebuild: 0, pressure: dev().FRONT.maximum, next: 0 });
    dev().gateState(side).peace = 0;
    const sg = s.sieges.find(f => f.side === side);
    if (sg?.outbreak) return SIDES.find(x => x[0] === side)[1] + '문은 이미 범람 중';
    if (!dev().beginOutbreak(key, sg)) return '범람 시작 실패(재건 중일 수 있음)';
    const wave = s.sieges.find(f => f.side === side)?.outbreak;
    if (skipWarning && wave) { wave.elapsed = 0; dev().gateState(side).warning = 0; }
    return G().D.NESTS[key].name + ' 범람 ' + dev().FRONT.floodSize[side] + '마리';
  }
  function peace(sec) {
    if (!localActor()) return '게임 시작 후 사용';
    for (const k of Object.keys(G().D.NESTS)) Object.assign(G().nestSt(k), { peace: sec, pressure: 0, next: null });
    return '모든 둥지 ' + Math.round(sec / 60) + '분 평화(이미 나온 적은 그대로)';
  }

  // 잠금 전부 풀기: 실제로 내용이 있는 3지역(분지·대초원·고원)과 던전·고개·탑·종족.
  function unlockAll(p = localActor()) {
    const s = S(), g = G(), D = g.D; if (!p) return '게임 시작 후 사용';

    p.bossWin1 = true;                                   // 바람 고개·2지역 길
    for (const id of ['basin', 'steppe', 'plateau', 'waste', 'taiga', 'swamp'])
      Object.assign(p.regions[id] ||= {}, { open: true, arrived: true, campFound: true, bossFirst: true });   // 종족 열림 조건 포함
    // 오크·비늘족·요정 종족 해금 표시(지역 본판이 아직 없으니 길은 열지 않고 깃발만 세운다)
    for (const k of Object.keys(D.NESTS)) { const d = (p.dungeons ||= {})[k] ||= {}; d.wins = Math.max(1, d.wins | 0); }   // 던전 보스 처치 기록
    if (s.region === 1 && s.stage < 2) g.unlockStage(2, true);   // 넓은 들판
    for (let i = 0; i <= 20; i++) p.cleared[i] = true;   // 스테이지 판
    g.saveGame(); if (window.UI) UI.dirty = true;
    return '전부 열림(분지·대초원·고원, 던전 8곳, 고개, 종족). 첫 처치 보상은 없어짐';
  }
  function townMax(targetWorld = world()) {
    const D = G().D; if (!targetWorld?.localActor) return '게임 시작 후 사용';
    for (const [k, b] of Object.entries(D.BUILDINGS)) targetWorld.bld[k] = b.cost.length;
    dev().refreshStats(); G().saveGame(); if (window.UI) UI.dirty = true;
    return '이 지역 마을 건물 전부 최고 단계(고원 탑 열림)';
  }
  function goRegion(id) {
    const s = S(), D = G().D; if (!localActor()) return '게임 시작 후 사용';
    if (s.raid || s.boss || s.tower || s.cave || s.pass || s.steppeFight) return '전투·던전 중엔 이동 불가(먼저 나가기)';
    if (s.townScreen) G().exitTown(true);
    unlockAll();
    dev().stashRegion();
    if (id === 'basin') dev().moveRegion(1, false, true);
    else if (id === 'steppe') dev().moveRegion('steppe', false, true, D.WORLD_REGIONS.steppe.camp);
    else if (id === 'waste') dev().moveRegion('waste', false, true, D.WORLD_REGIONS.waste.camp);
    else if (id === 'taiga') dev().moveRegion('taiga', false, true, D.WORLD_REGIONS.taiga.camp);
    else if (id === 'swamp') dev().moveRegion('swamp', false, true, D.WORLD_REGIONS.swamp.camp);
    else if (id !== 'plateau' && D.WORLD_REGIONS[id]?.meadow) dev().moveRegion(id, false, true, D.WORLD_REGIONS[id].camp);   // v2.16 사막 등 새 땅
    else dev().moveRegion(2, false, true, D.WORLD_REGIONS.plateau.camp);
    G().saveGame(); if (window.UI) UI.dirty = true;
    return D.WORLD_REGIONS[id].name + '(으)로 이동';
  }

  function status() {
    const s = S(), p = localActor(); if (!p || !box) return;
    const rows = SIDES.map(([side, name]) => {
      const keys = Object.keys(G().D.NESTS).filter(k => G().D.NESTS[k].side === side);
      const pr = Math.max(...keys.map(k => G().nestSt(k).pressure | 0));
      const sg = s.sieges.find(f => f.side === side);
      const alive = sg ? sg.mons.filter(m => !m.dead).length : 0;
      const o = sg?.outbreak;
      return `${name} 압력${pr} · 적${alive}` + (o ? ` · 범람 ${o.sent}/${o.total}` : '');
    });
    box.querySelector('[data-act="escapeDev"]').textContent=s.world.localActor.prologue?.townLesson?'프롤로그 장면 · 마을 첫 5분':'프롤로그 다음 장면';
    box.querySelector('[data-act=fieldView]').textContent='들판 시야 '+G().fieldView+'배';
    box.querySelector('[data-act="twoPreview"]').textContent='두 단추 시험 세팅 · '+['기사','석궁수','법사'][s.twoPreviewNext||0];
    box.querySelector('[data-act="twoToggle"]').textContent='두 단추 모드 '+(p.twoOptions?.enabled?'켬':'끔');
    const fpCount=p.fieldParty?.enabled===false?0:(p.fieldParty?.slots?.length ?? p.fieldParty?.members?.length ?? 0);
    box.querySelector('[data-act="fieldPartyDev"]').textContent='들판 동료 0/2/4명 · 지금 '+fpCount+'명';
    const advBtn=box.querySelector('[data-act="advPartyDev"]');
    if(advBtn) advBtn.textContent='모험가 4인 시험 파티 · 보유 '+(p.adventurers?.length || 0)+'명';
    const closest=s.world.fieldHorde?.camps?.reduce((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)<Math.hypot(b.x-p.x,b.y-p.y)?a:b);
    box.querySelector('[data-pop]').textContent=closest?closest.name+' 인구 '+Math.floor(closest.pop)+'/'+DATA.STRONGHOLD_FRONT.tiers[closest.tier].cap+' · 방치 '+(s.world.sectorFront?.[closest.side]?.neglectStage || 0)+'단계':'';
    box.querySelector('[data-field-stage]').textContent=s.region===1 && !s.hard ? s.stage+'단계 · '+G().D.STAGES[s.stage-1].name+(s.world.fieldHorde?.visitName?' · '+s.world.fieldHorde.visitName:'') : '분지 밖';
    rows.push(DATA.CAVE_POP.dungeons.map((k,i)=>['굴','광산','묘지','늑대굴'][i]+' '+Math.round(s.world.cavePops[k].pop)+'%').join(' · '));
    box.querySelector('[data-status]').textContent = `Lv${p.lv} 체력${Math.round(p.hp)}/${p.maxhp}\n` + rows.join('\n');

  }

  // 시험 입력도 ID와 직렬화 가능한 값만 전달한다.
  function command(action, actor, world) {
    const {op, value, side, skip} = action;
    if (op === 'scale') { applyScale(side,value); return; }
    if (!actor) return '게임 시작 후 사용';
    if(op.startsWith('guard/'))return dev().guardTrial(op.slice(6),actor,world);
    if(op.startsWith('defense/'))return G().defenseTrial(op.slice(8),actor,world);
    if (op === 'flood') return floodNow(side,skip,actor);
    if(op==='fieldHorde') {
      G().dispatch({type:'fieldHordeToggle',actorId:actor.id});
      return '들판 물량 '+(dev().fieldHordeEnabled()?'켬':'끔')+(world.fieldHorde?'':' · 다음 입장에 적용');
    }
    if(op==='fieldPartyDev') {
      G().dispatch({type:'fieldParty',op:'devCycle',actorId:actor.id});
      status();
      return '들판 동료 '+(actor.fieldParty?.enabled===false?0:(actor.fieldParty?.slots?.length ?? actor.fieldParty?.members?.length ?? 0))+'명';
    }
    if(op==='advPartyDev') {
      G().dispatch({type:'fieldParty',op:'devAdventurers',actorId:actor.id});
      status();
      return '모험가 4인 시험 파티 편성 완료';
    }
    if(op==='huntRecord' || op==='huntReset') {
      if(!G().dispatch({type:op,actorId:actor.id})) return '기사로 넓은 들판에 들어가 주세요.';
      return op==='huntReset'?'사냥 기록을 지웠어요.':actor.showHunt?'사냥 기록 켬':'사냥 기록 끔';
    }
    if(op==='bowBot'){
      if(bowFrame) return '측정 중';
      measureBow().catch(e=>note('측정 실패 · '+e.message));
      return '들판 10분 3회와 굴 1판 측정 중';
    }
    if(op==='twoToggle'){G().dispatch({type:'twoOption',key:'enabled'});return '두 단추 모드 '+(actor.twoOptions.enabled?'켬':'끔');}
    if(op==='twoFill')return G().dispatch({type:op})?'양쪽 눈금 +10칸':'두 단추 전투에서 사용';
    if(op==='fieldView'){G().dispatch({type:op});return '들판 시야 '+G().fieldView+'배';}
    if(op==='twoPreview')return G().dispatch({type:op})?'두 단추 시험 세팅':'전환 실패';
    if(op==='wizardPreview') return G().dispatch({type:op})?'광역 법사 5레벨':'전환 실패';
    if(op.startsWith('wizard')){
      if(!HordeTrial.spellActor(actor)) return '법사 5레벨로 전환하세요';
      if(op==='wizardPerf'){
        const r=dev().wizardBenchmark();
        if(!r) return '들판에서 실행하세요';
        const line=box.querySelector('[data-wizard-perf]');
        line.hidden=false;
        line.textContent='300마리 평균 · 갱신 '+r.update.mean.toFixed(2)+'ms / 그리기 포함 '+r.frame.mean.toFixed(2)+'ms';
        box.scrollTop=0;
        return line.textContent;
      }
      if(op==='wizardCycle'){
        const result=KnightGear.cycle(actor);
        dev().refreshStats(actor);actor.charge=100;
        return '과충전 100 · '+(result==='ok'?KnightGear.name(actor.gear.weapon):result);
      }
      if(op==='wizardEmpty'){actor.mp=0;actor.autoPot=false;return '마나 0 · 자동 물약 꺼짐';}
      if(op==='wizardBrew'){world.bld.bench=Math.max(1,world.bld.bench);return G().devBrew(actor,world,'wizardBrew');}
    }
    if(op==='bowPreview') return G().dispatch({type:op})?'석궁수 5레벨 · 넓은 들판 연습':'전환 실패';
    if(['bowRadiant','bowHeat','bowCooldown'].includes(op)){
      if(actor.cls!=='crossbow') return '석궁수로 전환하세요';
      if(op==='bowHeat'){actor.heatLocked=!actor.heatLocked;if(actor.heatLocked) actor.heat=100;return '연사열 고정 '+(actor.heatLocked?'켬':'끔');}
      if(op==='bowCooldown'){
        actor.freeSkills=!actor.freeSkills;
        if(actor.freeSkills) (actor.caveInput?.ready || actor.fieldSkillReady).fill(0);
        return '기술 대기 0초 '+(actor.freeSkills?'켬':'끔');
      }
      if(actor.gearBag.length+4>DATA.KNIGHT_GEAR.capacity) return '가방 네 칸이 필요하다';
      for(const kind of [...KnightGear.weaponKinds(actor),'shield']){
        const it=KnightGear.generate(actor,world,'radiant',kind);
        if(kind!=='shield') it.options=[{key:'multi',value:1},{key:'range',value:12},{key:'speed',value:10}];
        actor.gearBag.push(it);
      }
      actor.mats.weapon+=20;return '빛나는 석궁 3종 · 방패 · 주문서 20장';
    }
    if(op==='brewOverflow' && actor.lv<DATA.CAVE.minLv) setLevel(DATA.CAVE.minLv,actor);
    if(['brewFuel','brewKills','brewOverflow','brewWin','brewLoss'].includes(op)) return G().devBrew(actor,world,op);
    if(op==='fieldStageNext') return G().dispatch({type:op,actorId:actor.id})?'넓은 들판 열림':'보통 분지의 첫 들판에서 사용할 수 있어요.';
    if(op==='fieldPatrol') return G().dispatch({type:op,actorId:actor.id})?G().S.world.fieldHorde.visitName:'넓은 들판에서 물량을 켜 주세요.';
    if(op.startsWith('basin/')){
      const [,side,band]=op.split('/');
      return G().dispatch({type:'devBasin',op:side,side,band:Number(band),actorId:actor.id})?'분지 시험 적용':'넓은 분지에서 사용할 수 있어요.';
    }
    if(op.startsWith('hold/') || op.startsWith('invasion/')){
      const [,cmd,id]=op.split('/');
      return G().dispatch({type:'stronghold',op:cmd,id,actorId:actor.id})?'거점 시험 적용':'넓은 들판에서 거점 상태를 확인해 주세요.';
    }
    if(op==='fieldCamp') return G().dispatch({type:op,actorId:actor.id})?G().S.world.fieldHorde.visitName+' 군락':'넓은 들판에서 물량을 켜 주세요.';
    if(Object.hasOwn(DATA.GEAR_GRADE,op) || op==='devAsh'){
      const result=G().dispatch({type:'knightGear',op:op==='devAsh'?op:'devGrade',key:op,actorId:actor.id});
      return result==='ok'?(op==='devAsh'?'잿가루 +'+DATA.GEAR_ASH.dev:DATA.GEAR_GRADE[op].name+' 장비 +1'):result || '기사 전용';
    }
    if(op==='gearTest') {
      const result=G().dispatch({type:'knightGear',actorId:actor.id,op:'dev'});
      return result==='ok'?'장비·재료·골드 지급':result || '기사 전용';
    }
    if(op==='firstField') return G().dispatch({type:'firstField',actorId:actor.id})?'마을 들판 입구':'현재 장면을 마친 뒤 이동할 수 있어요.';
    if (op === 'go') return goRegion(value);
    if (op === 'lv') return setLevel(value,actor);
    if (op === 'unlock') return unlockAll(actor);
    if (op === 'town') return townMax(world);
    if (op === 'peace') return peace(600);
    if (op === 'all') return SIDES.map(([key]) => floodNow(key,skip,actor)).join(' / ');
    if (op === 'hp') { actor.hp = actor.maxhp; return; }
    let msg;
    if (op === 'wall') {
      const wall = G().wallOf(undefined,world);
      wall.lv = value; wall.hp = G().D.WALL.hp[value-1]; msg = '성벽 ' + value + '단계';
    } else if (op === 'depot') {
      const depot = G().depotOf();
      Object.assign(depot,{red:value,orange:Math.round(value * .05)});
      msg = '수조 빨강 ' + depot.red + ' · 주황 ' + depot.orange;
    } else if (op === 'gold') {
      actor.gold += 10000; msg = '골드 ' + actor.gold;
    } else if (op === 'pots') {
      const room = Math.max(0,G().carryMax() * .85 - G().weight());
      actor.inv.red += Math.floor(room * .8 / G().D.POTIONS.red.w);
      actor.inv.orange += Math.floor(room * .2 / G().D.POTIONS.orange.w);
      msg = '빨강 ' + actor.inv.red + ' · 주황 ' + actor.inv.orange;
    } else return false;
    G().saveGame();
    return msg;
  }
  const send = (op, fields = {}) => G().dispatch({type:'devPanel',actorId:localActor()?.id,op,...fields});

  function build() {
    box = document.createElement('div');
    box.id = 'dev-panel';
    box.style.cssText = 'position:fixed;right:8px;top:8px;z-index:9999;width:250px;max-width:calc(100vw - 16px);max-height:80dvh;overflow-y:auto;padding:8px;background:rgba(14,11,16,.92);' +
      'color:#f0e6d0;font:12px/1.4 sans-serif;border:1px solid #6b5a3a;border-radius:6px;user-select:none';
    const sc = scales();
    box.innerHTML = `
      <output data-wizard-perf hidden></output>
      <div style="display:flex;justify-content:space-between;font-weight:bold">개발자 시험 창 <button data-close>✕</button></div>
      <div style="margin-top:6px">그림 <button data-art="old">옛</button> <button data-art="new">새</button> <button data-art="3d">3D</button> <span data-artnow></span></div>
      <div class="bow-dev"><button data-act="twoToggle">두 단추 모드 켬/끔</button><button data-act="twoPreview">두 단추 시험 세팅</button></div>
      <div class="bow-dev"><button style="min-height:44px" data-act="defense/walls">4문 목책·빗장 일괄 설치</button><button style="min-height:44px" data-act="defense/posts">길목 초소 순환 설치</button><button style="min-height:44px" data-act="defense/bell">종탑 결사항전 바로 시작</button><button style="min-height:44px" data-act="defense/short">결사항전 3초 남김</button></div><div class="bow-dev"><button data-act="fieldView">들판 시야</button><button data-act="twoFill">눈금 +10칸</button></div>
      <div class="bow-dev"><button data-act="wizardPreview">법사 5레벨 표준 전환</button><button data-act="wizardCycle">법사 무기 순환 / 과충전 100</button><button data-act="wizardEmpty">마나 0 / 맨마력 시험</button><button data-act="wizardBrew">파란 물약 즉시 숙성</button><button data-act="wizardPerf">300마리 밀집 틱 측정</button></div>
      <div class="bow-dev"><button data-act="bowPreview">석궁수 5레벨 전환</button><button data-act="bowRadiant">빛나는 석궁 3종 지급</button><button data-act="bowHeat">연사열 100 고정 토글</button><button data-act="bowCooldown">기술 대기 0초 토글</button><button data-act="bowBot">석궁 봇 측정(들판/굴)</button></div>
      <div class="brew-dev"><button data-act="brewFuel">가마솥 원료 +${DATA.CAULDRON.devFuel}</button><button data-act="brewKills">처치 +${DATA.CAULDRON.devKills}</button></div><div class="brew-dev"><button data-act="brewOverflow">과포화 세팅</button><button data-act="brewWin">습격 성공</button><button data-act="brewLoss">습격 실패</button></div>
      <div class="gear-dev"><button data-act="rough">거친 장비 +1</button><button data-act="forged">벼린 장비 +1</button><button data-act="radiant">빛나는 장비 +1</button><button data-act="devAsh">잿가루 +30</button></div>
      <div>${[['monster','새 몬스터 순환 소환'],['variant','변종 4종 소환'],['formation','새 대형 4종 이동']].map(([op,label])=>`<button style="min-height:44px" data-act="monsterTest/${op}">${label}</button>`).join(' ')}</div>
      <div class="cave-dev">${Object.entries({'enter/cave':'동 고블린굴','enter/mine':'서 광산','enter/crypt':'북 묘지','enter/den':'남 늑대굴','shape/strip':'틀: 띠','shape/maze':'틀: 미로','shape/plaza':'틀: 광장','shape/nest':'틀: 둥지',caveOverflow:'굴 인구 가득/분출',caveComplete:'현재 층 목표 즉시 완료'}).map(([key,label])=>`<button style="min-height:44px" data-act="${key}">${label}</button>`).join('')}</div>
      <div class="cave-dev"><button data-act="caveEnter">굴: 섞기 끔</button><button data-act="caveToggle">물량전 켬/끔</button><button data-act="caveFloor">굴 층 +1</button></div><div class="cave-dev"><button data-act="caveShuffle">물량 굴로</button><button data-act="caveSeed">굴: 씨앗 다시</button><button data-act="caveTrap">굴: 돌파방으로</button><button data-act="caveFork">굴: 갈림길로</button><button data-act="mine">광산 물량전으로</button><button data-act="crypt">묘지 물량전으로</button></div>
      <button data-act="twoPrologueStart">두 단추 프롤로그 · 직업 순환</button><button data-act="escapeDev">프롤로그 다음 장면</button>
      <button data-act="twoPrologueTown">프롤로그 고향 정비로</button><button data-act="escapeSkip">건너뛰고 넓은 들판으로</button><div style="margin-top:6px">레벨 <input data-lv type="number" min="1" max="30" style="width:46px">
        <button data-act="lv">적용</button> <button data-act="lv+">+1</button> <button data-act="lvmax">최고</button></div>
      <div style="margin-top:6px"><button data-act="gold">골드 +1만</button> <button data-act="pots">물약 채우기</button>
        <label><input type="checkbox" data-hp> 체력 고정</label></div>
      <div style="margin-top:6px"><button data-act="unlock">전부 열기</button> <button data-act="town">마을 완성</button></div>
      <div style="margin-top:4px">성벽 <button data-wall="1">1 말뚝</button> <button data-wall="2">2 통나무</button> <button data-wall="3">3 돌</button> <button data-wall="4">4 요새</button> <button data-wall="5">5 철갑</button></div>
      <div style="margin-top:4px">창고 <button data-depot="0">0</button> <button data-depot="600">600</button> <button data-depot="2000">2천</button> <button data-depot="6000">6천</button> <button data-depot="20000">2만</button> <button data-depot="60000">6만</button></div>
      <div><button style="min-height:44px" data-act="gearTest">장비 시험</button></div><div><button style="min-height:44px" data-act="fieldHorde">들판 물량 켬/끔</button> <button style="min-height:44px" data-act="fieldPartyDev">들판 동료 0/2/4명</button> <button style="min-height:44px" data-act="advPartyDev">모험가 4인 시험 파티</button> <button style="min-height:44px" data-act="firstField">첫 들판으로</button></div>
      <div><button style="min-height:44px" data-act="fieldStageNext">들판 단계 +1</button> <button style="min-height:44px" data-act="fieldCamp">군락으로</button> <button style="min-height:44px" data-act="fieldPatrol">순찰조로</button> <span data-field-stage></span></div>
      <div>${SIDES.flatMap(([side,name])=>['근교','중간','외곽'].map((band,i)=>`<button style="min-height:44px" data-act="basin/${side}/${i}">${name} ${band}</button>`)).join(' ')} <button style="min-height:44px" data-act="basin/open">표석 모두 열기</button></div>
      <div>${SIDES.flatMap(([side,name])=>['부락','본거지'].map((tier,i)=>`<button style="min-height:44px" data-act="hold/visit/${side}-camp-${i+3}">${name} ${tier}</button>`)).join(' ')}</div>
      <div>${[['fall','현재 거점 즉시 함락'],['rebuild','즉시 재건'],['alarm','망루 나팔 즉시 발동']].map(([op,label])=>`<button style="min-height:44px" data-act="hold/${op}">${label}</button>`).join(' ')}</div>
      <div>${[['visit','본거지 순환 이동'],['spawn','본거지 즉시 제압'],['reset','호위대 쿨 초기화']].map(([op,label])=>`<button style="min-height:44px" data-act="guard/${op}">${label}</button>`).join(' ')}</div>
      <output data-pop></output><div>${[['full','현재 거점 인구 가득'],['depart','넘침 바로 출발'],['revenge','복수대 부르기'],['neglect','방치 2단계로'],['coalition','연합 대침공'],['clear','침공 모두 지우기']].map(([op,label])=>`<button style="min-height:44px" data-act="invasion/${op}">${label}</button>`).join(' ')}</div>
      <div><button style="min-height:44px" data-act="huntRecord">사냥 기록</button> <button style="min-height:44px" data-act="huntReset">기록 지우기</button></div>
      <div style="margin-top:4px">이동 <button data-go="basin">분지</button> <button data-go="steppe">대초원</button> <button data-go="plateau">고원</button> <button data-go="waste">황무지</button> <button data-go="taiga">서리숲</button> <button data-go="swamp">안개늪</button></div>
      <div style="margin-top:8px;font-weight:bold">범람 마리 수 배율</div>
      ${SIDES.map(([side, name]) => `<div>${name} <input type="range" min="0.25" max="3" step="0.25" value="${sc[side] || 1}" data-scale="${side}" style="width:120px">
        <span data-sv="${side}"></span> <button data-flood="${side}">지금</button></div>`).join('')}
      <div style="margin-top:4px"><label><input type="checkbox" data-skip checked> 10초 경보 건너뛰기</label></div>
      <div style="margin-top:4px"><button data-act="all">4문 동시 범람</button> <button data-act="peace">10분 평화</button></div>
      <pre data-status style="margin:6px 0 0;white-space:pre-wrap;font:11px/1.35 monospace;color:#cfe3c8"></pre>
      <div data-note style="margin-top:4px;color:#ffd27a;min-height:1.2em"></div>
      <div style="color:#9a8f80;font-size:10px">F9 또는 \` 로 열고 닫기 · 동시 적 상한(문당 140, 전체 250) 때문에 많이 키우면 나눠서 나옴</div>`;
    document.body.appendChild(box);
    const label = side => box.querySelector(`[data-sv="${side}"]`).textContent = `×${(+box.querySelector(`[data-scale="${side}"]`).value).toFixed(2)} = ${dev()?.FRONT.floodSize[side] ?? '-'}마리`;
    for (const [side] of SIDES) label(side);
    box.addEventListener('keydown', e => e.stopPropagation());   // 숫자 입력이 게임 단축키로 새지 않게
    box.addEventListener('input', e => {
      const side = e.target.dataset.scale; if (!side) return;
      const k = +e.target.value; send('scale',{side,value:k}); store({ scale: { ...scales(), [side]: k } }); label(side);
    });
    box.addEventListener('change', e => { if ('hp' in e.target.dataset) keepHp = e.target.checked; });
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if ('close' in b.dataset) return toggle(false);
      if (b.dataset.art) { window.DIR8?.setStyle(b.dataset.art); artNow(); return note('캐릭터 그림: ' + b.textContent); }
      const {act,flood,go,wall,depot} = b.dataset;
      const skip = box.querySelector('[data-skip]').checked;
      let message;
      if(act?.startsWith('monsterTest/'))return note(G().dispatch({type:'devMonsterTest',op:act.split('/')[1]}) || '들판의 빈 곳에서 시험하세요.');
      if(act?.startsWith('enter/') || act?.startsWith('shape/') || ['caveOverflow','caveComplete'].includes(act)){
        const [op,key]=act.split('/');
        const ok=G().dispatch(op==='enter'?{type:'caveEnter',dungeon:key,shuffle:true}:op==='shape'?{type:'caveShape',shape:key}:{type:op});
        if(ok){toggle(false);if(G().S.world.horde?.cave)HordeControls.refresh(0,G().S.world,true);}
        else note('분지 들판이나 굴에서 확인하세요.');
        return;
      }
      if(['caveEnter','caveToggle','caveFloor','caveSeed','caveTrap','caveFork','caveShuffle','mine','crypt'].includes(act)){
        const entry=['caveEnter','caveShuffle','mine','crypt'].includes(act);
        const ok=G().dispatch(entry?{type:'caveEnter',shuffle:act!=='caveEnter',dungeon:['mine','crypt'].includes(act)?act:'cave'}:{type:act});
        if(!ok) note('기사로 입장할 수 있어요.');
        else if(act==='caveSeed') note('씨앗을 바꿨어요.');
        else if(act==='caveToggle') note('물량전 '+(HordeCave.enabled()?'켬':'끔'));
        else {toggle(false);G().S.world.horde && HordeControls.refresh(0,G().S.world,true);window.dispatchEvent(new Event('resize'));}
        return;
      }
      if(['escapeDev','twoPrologueStart','twoPrologueTown','escapeSkip'].includes(act)) {if(G().dispatch({type:act})) UI.start(G().S.p.cls,true);toggle(false);return;}
      if (flood) message = send('flood',{side:flood,skip});
      else if (go) message = send('go',{value:go});
      else if (wall) message = send('wall',{value:+wall});
      else if (depot) message = send('depot',{value:+depot});
      else if (act === 'lv') message = send('lv',{value:+box.querySelector('[data-lv]').value || 1});
      else if (act === 'lv+') message = send('lv',{value:(localActor()?.lv || 1)+1});
      else if (act === 'lvmax') message = send('lv',{value:G().D.MAX_LV});
      else message = send(act,{skip});
      if(act==='twoPreview' || (act==='bowPreview' && localActor()?.cls==='crossbow') || (act==='wizardPreview' && HordeTrial.spellActor(localActor()))){toggle(false);window.HordeControls?.leaveEscape();window.dispatchEvent(new Event('resize'));}
      if(act==='fieldView')status();
      if (message) note(message);
      if (window.UI) UI.dirty = true;
    });
  }
  function artNow() { const el = box?.querySelector('[data-artnow]'); if (el) el.textContent = '지금: ' + ({ old: '옛', new: '새', '3d': '3D' }[window.DIR8?.style] || '-'); }
  function toggle(on = !box || box.style.display === 'none') {
    if (on && !isDevAllowed()) return;
    if (on && !box) build();
    if (!box) return;
    box.style.display = on ? '' : 'none';
    if (on && !timer) timer = setInterval(status, 250);
    if (!on && timer) { clearInterval(timer); timer = null; }   // 체력 고정은 창을 닫아도 유지(따로 돈다)
    if (on) { const p = localActor(); if (p) box.querySelector('[data-lv]').value = p.lv; status(); artNow(); }
  }
  let button, hpTimer, originalDispatch, bowFrame;
  async function measureBow(){
    const frame=bowFrame=document.createElement('iframe');
    frame.hidden=true;document.body.appendChild(frame);
    try{
      const child=frame.contentWindow,doc=child.document;
      doc.open();child.gfxPreview=true;
      const data=new Map();
      Object.defineProperty(child,'localStorage',{value:{data,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)}});
      const ready=new Promise((resolve,reject)=>{
        child.addEventListener('load',resolve,{once:true});
        child.addEventListener('error',e=>reject(Error(e.message)),{once:true});
      });
      doc.write(RedPotionGfx.previewHTML);doc.close();await ready;
      for(const file of ['horde-expedition-bot','v192-bot']){
        await new Promise((resolve,reject)=>{
          const script=doc.createElement('script');script.onload=resolve;script.onerror=()=>reject(Error(file));
          script.src=new URL('tools/'+file+'.js',document.baseURI).href;doc.body.appendChild(script);
        });
      }
      const sample=child.measure('crossbow');
      let result;
      do{
        await new Promise(resolve=>setTimeout(resolve,0));
        result=sample.next();
      }while(!result.done);
      const {field,cave}=result.value;
      note('10분 '+field.rounds[0].kills+'마리 · 굴 '+(cave.win?'완주 ':'미완주 ')+cave.time+'초 / '+cave.used.reduce((a,b)=>a+b,0)+'병 · 고열 '+field.hotPct+'% · 무기 '+field.killShare.join('/')+'% · 물약 '+field.rounds.map(r=>r.spent).join('/')+'G');
    }finally{frame.remove();bowFrame=null;}
  }
  function boot() {
    if (!dev()) return;
    if (!isDevAllowed()) {
      if (!button) return;
      toggle(false); box?.remove(); box = null; button.remove(); button = null;
      clearInterval(hpTimer); keepHp = false;
      Object.assign(dev().FRONT.floodSize,base);
      G().dispatch = originalDispatch;
      return;
    }
    if (button) return;
    originalDispatch = G().dispatch;
    G().dispatch = action => {
      if (action?.type !== 'devPanel') return originalDispatch(action);
      if (!isDevAllowed() || action.actorId !== localActor()?.id) return false;
      return command(action,localActor(),world());
    };
    hpTimer = setInterval(() => { if (keepHp && localActor()) send('hp'); },200);
    for (const [side,k] of Object.entries(scales())) applyScale(side,+k || 1);
    button = document.createElement('button');
    button.id = 'dev-open'; button.type = 'button'; button.textContent = '🛠';
    button.setAttribute('aria-label','개발자 창');
    button.style.cssText = 'position:fixed;left:calc(6px + env(safe-area-inset-left,0px));top:50%;z-index:9998;width:44px;height:44px;' +
      'font-size:20px;background:rgba(14,11,16,.8);border:1px solid #6b5a3a;border-radius:8px;color:#f0e6d0';
    button.addEventListener('click', () => toggle());
    document.body.appendChild(button);
    if (queryDev()) toggle(true);
  }
  window.addEventListener('hashchange',boot);
  window.addEventListener('popstate',boot);
  window.addEventListener('keydown', e => {
    if (!isDevAllowed()) return;
    if (e.key === 'F9' || (e.key === '`' && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName || ''))) { e.preventDefault(); toggle(); }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.DEV_PANEL = { toggle, setLevel, floodNow, peace, applyScale, unlockAll, townMax, goRegion };
})();
