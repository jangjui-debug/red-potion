// jsc tools/v122-hunt.js -- . [normal|poor|best] [seeds]
// 기본은 대표 사냥터와 보스만 확인한다. normal은 14곳 전체를 확인한다.
const root = arguments[0] || '.';
const mode = arguments[1] || 'short';
if (!['short','normal','poor','best'].includes(mode)) throw Error('검사 모드 ' + mode);
const main = ['field/zone1','wide/zone1','west/zone4','north/zone2','steppe/nest3',
  'plateau/nest1','fort/1','crypt/4','plateau/shieldRidge','cave/5','mine/7',
  'basin/boss','steppe/boss','plateau/boss'];
const core = ['wide/zone1','fort/1','steppe/nest3','mine/7'];
const cutSites = ['west/zone4','north/zone2','fort/1','steppe/nest3'];
const comparison = mode === 'poor' || mode === 'best';
const sites = comparison ? core : mode === 'normal' ? main : ['steppe/nest3','cave/5'];
const failures = [];
const seeds = Number(arguments[2] ?? (comparison ? 6 : mode === 'normal' ? 5 : 4));
for (const id of sites) {
  const env = createGlobalObject(), rows = [];
  const party = id === 'plateau/shieldRidge';
  const cut = !comparison && cutSites.includes(id);
  const cutCount = cut ? (id === 'fort/1' ? 3 : 1) : 0;
  const siteSeeds = Math.max(seeds,cutCount);
  env.arguments = [root,'^'+id+'$',String(siteSeeds),'recommended','knight','roam',party?'2':'0','body',
    '--gear='+(comparison?mode:'normal'),'--hunt-bench','--boss-hit','--cut-seeds='+cutCount];
  if (party) env.arguments.push('--front');
  env.print = line => rows.push(JSON.parse(line));
  env.load(root+'/tools/balance-sim.js');
  if (rows.length !== 1) throw Error('측정 누락 '+id);
  const r = rows[0];
  print(JSON.stringify(r));
  if (comparison) continue;
  function range(key, lo, hi) {
    if (!Number.isFinite(r[key]) || r[key]<lo || r[key]>hi)
      failures.push(id+' '+key+' '+r[key]+' ('+lo+'~'+hi+')');
  }
  range('deaths',0,0);
  if (!/^(field|wide)\//.test(id)) range('singleHitPct',0,12.000001);
  if ('killTime' in r) {
    range('kills',siteSeeds,siteSeeds);
    range('killTime',55,105); range('maxPressure4s',115,145);
  } else if (id.startsWith('field/') || id.startsWith('wide/')) {
    range('pressure',35,50); range('killsPerMinute',22,32);
    range('costShare',25,45); range('supplies',6,20);   // 형 결정 C: 들판 출정 8분 안팎이 정상(가방 키우기는 나중 밸런스 때)
  } else {
    range('pressure',60,75);
    if (party) { range('clears',siteSeeds,siteSeeds); range('duration',30,45); }
    range('costShare',65,95);
    if (cut) { range('cutoffSamples',cutCount,cutCount); range('cutoffDeaths',Math.ceil(cutCount/2),cutCount); range('cutoff',10,20); }
  }
}
if (failures.length) throw Error('v1.45 규칙 위반\n'+failures.join('\n'));
print('v1.45 '+mode+' 통과');
