// jsc tools/v094-expedition.js -- .
const root=arguments[0] || '.';
const full=Array.from(arguments).includes('--full');
function check(ok,message) { if (!ok) throw Error(message); }
function trial(cls,mode,floor,n,options=[],setup='') {
  const env=createGlobalObject(), rows=[];
  env.arguments=[root,mode,'cave',String(floor),String(n),'0','5',cls,'--passive',...options];
  env.print=line=>rows.push(JSON.parse(line));
  env.setup=setup;
  env.eval(`const originalLoad=load;
    globalThis.load=path=>{
      originalLoad(path);
      if (path.endsWith('/tools/v062-engine.js') && setup) (0,eval)(setup);
    };`);
  env.load(root+'/tools/v062-walk.js');
  return {env,rows};
}
function checkEnd(row) {
  const {reason,end}=row;
  check(row.times.length===row.reached && row.times.every(t=>t>0),'층 기록');
  if (row.clear) {
    check(reason==='cleared' && row.reached===5 && row.bossBag!==null,'보스 격파');
    return;
  }
  check(end && end.action && ['dead','empty','stuck','timeout'].includes(reason),'종료 상태');
  check(end.dead===(reason==='dead' || reason==='empty'),'종료 사망 표지');
  if (end.dead) check(end.hp===0 && (end.red+end.orange+end.cart===0)===(reason==='empty'),'사망 순간 재고');
}
for (const cls of ['knight','peddler']) {
  const normal=trial(cls,'shortest',full?'all':1,full?6:1,['--gear=normal'],
    "const plain=startTrial; startTrial=(k,f,s,n,g,stock)=>plain(k,f,s,n,g,stock || {depot:67,red:1,orange:1});");
  for (const row of normal.rows) {
    const {floor,seed}=row;
    const other=normal.env.eval(`(()=>{
      death=null;
      const player=startTrial('cave',${floor},${seed},0,DUNGEON.version,{depot:67,red:200,orange:30});
      if (GAME.weight()>=GAME.carrySlow()) throw Error('단층 표준량 과적');
      return walk('cave',${floor},${seed},0,'shortest',{player,direct:0});
    })()`);
    check(other.clear || other.dead,cls+' 단층 미완주·생존 '+[floor,seed]);
    check(other.clear===row.clear && other.time===row.time && other.bottles===row.bottles,
      cls+' 단층 대조 '+JSON.stringify([row,other]));
    print([cls,floor,seed,row.clear,row.time,row.bottles].join(' · '));
  }
  if (!full) continue;
  // 5,000 of each would slow the hero. Lift only the fixture's weight limit.
  const options=['--gear=normal','--finite','--red=5000','--orange=5000'];
  for (const heavy of [false,true]) {
    const abundant=trial(cls,'expedition',1,6,options,heavy ? '' : 'DATA.STR.base+=2000;');
    const deltas={1:[],2:[],4:[]};
    for (const row of abundant.rows) {
      checkEnd(row);
      // Ordinary shortest refills both colors after each tick. Keep one actor
      // for this reference, too. In the heavy case ballast matches walking speed.
      const reference=normal.env.eval(`(()=>{
        const fresh=startTrial;
        const p=fresh('cave',1,${row.seed},0,DUNGEON.version,{depot:67,red:1,orange:1});
        const c=GAME.S.cave,times=[];
        if (${heavy}) p.inv.green=5000;
        try {
          startTrial=()=>p;
          while (!p.dead && !c.victory) {
            if (c.layout.rest) GAME.cartSupply('all');
            times.push(walk('cave',c.floor,${row.seed},0,'shortest').time);
          }
        } finally { startTrial=fresh; }
        return {clear:c.victory,times};
      })()`);
      // v1.14 주황 홀드·잔열로 일부 씨앗은 도중 사망한다. 각 층 시간과 최종 생사를 대조한다.
      check(Boolean(row.clear)===Boolean(reference.clear) && String(row.times)===String(reference.times),
        cls+' 연속 원정 대조 '+row.seed+' '+JSON.stringify([row.times,reference.times]));
      for (const single of normal.rows.filter(r=>r.seed===row.seed)) {
        if (!single.clear || single.floor>row.times.length) continue;
        deltas[single.floor].push(row.times[single.floor-1]-single.time);
      }
    }
    const ranges=Object.values(deltas).map(ds=>[Math.min(...ds),Math.max(...ds)].map(t=>t.toFixed(2)).join('~'));
    print(cls+' '+(heavy?'과적':'기본 속도')+' 연속 원정 6회 일치 · 새로 시작한 1·2·4층과 시간 차(초) '+ranges.join(', '));
  }
}
const locked=trial('peddler','expedition',1,1,['--finite','--red=65','--hero-load=24','--no-cart-drink']).rows[0];
checkEnd(locked);
check(locked.reason==='dead' && locked.end.red===0 && locked.end.cart===24 && !locked.end.usableCart,'닫힌 수레의 잔량');
const zero=trial('knight','expedition',1,1,['--finite','--red=0']).rows;
zero.forEach(checkEnd);
check(zero[0].reason==='empty','빈 가방 출발');
const scarce=trial('peddler','expedition',1,full?6:2,['--finite','--red=100','--hero-load=24']).rows;
scarce.forEach(checkEnd);
const death=scarce[1];
check(death.reason==='dead' && death.reached===1 && String(death.times)==='47.05' && death.end.red===35 && // v1.37 직업 조정으로 갱신
  death.direct===0 && death.end.cart===24 && death.end.action.potion==='red' && death.end.foes===7,'씨앗 2 사망 직전 장부');
check((!full || scarce.some(r=>r.reason==='empty')) && scarce.some(r=>r.direct>0),'고갈 사망과 실제 수레 음용');
for (const [reason,update] of [['stuck','()=>{}'],['timeout','()=>{GAME.S.p.y+=.01*(GAME.S.p.y<26 ? 1 : -1);}']]) {
  const {rows}=trial('knight','expedition',1,1,['--finite'],'GAME.update='+update);
  checkEnd(rows[0]);
  check(rows[0].reason===reason && rows[0].end.red===100,'살아 있는 봇의 종료 '+reason);
}
print('v0.94 통과 · 격파·재고가 남은 사망·고갈 사망·막힘·시간 초과');
