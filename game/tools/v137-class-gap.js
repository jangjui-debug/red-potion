// jsc tools/v137-class-gap.js -- .  (시드 1, 50판)
const root=arguments[0] || '.', env=createGlobalObject();
const sites=['wide/zone1','steppe/nest1','cave/5','mine/7','plateau/boss'];
const rows=[], failures=[];
env.arguments=[root,'^('+sites.join('|')+')$','1','recommended','','roam','0','body',
  '--gear=normal','--hunt-bench','--boss-hit','--class-gap'];
env.print=line=>{rows.push(JSON.parse(line)); print(line);};
env.load(root+'/tools/balance-sim.js');
const classes=Object.keys(env.DATA.CLASSES);
if (classes.length!==10 || rows.length!==50) throw Error('직업·장소 표본 누락');
function range(label,value,lo,hi) {
  if (!Number.isFinite(value)) failures.push(label+' 측정 누락');
  else if (value<lo || value>hi) failures.push(label+' '+value.toFixed(1)+' ('+lo+'~'+hi+')');
}
for (const cls of classes) {
  let pressure=0;
  for (const [i,id] of sites.entries()) {
    const r=rows.find(v=>v.cls===cls && v.id===id);
    const knight=rows.find(v=>v.cls==='knight' && v.id===id);
    const label=cls+' '+id;
    if (!r || r.lv!==[6,12,5,11,18][i] || r.seeds!==1) throw Error(label+' 표본 누락');
    if (r.deaths || i>=2 && r.kills!==r.seeds) failures.push(label+' 사망·미처치');
    if (!Number.isFinite(r.singleHitPct)) failures.push(label+' 단발 측정 누락');
    else if (r.singleHitPct>12.000001) failures.push(label+' 단발 '+r.singleHitPct.toFixed(2)+'% > 12%');
    if (cls==='berserker') range(label+' 자해 압박 %p',r.selfPressure,0,15);
    const key=i<2?'killsPerMinute':'killTime';
    range(label+' 기사 대비 %',100*r[key]/knight[key],i<2?80:75,i<2?120:125);
    pressure+=r.pressure;
  }
  const melee=['knight','dual','lancer','berserker','peddler'].includes(cls);
  range(cls+' 평균 압박 %',pressure/sites.length,melee?45:25,melee?78:60);
}
if (failures.length) throw Error(failures.join('\n'));
print('v1.37 대표 50판 완주');
