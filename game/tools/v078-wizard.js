// v1.16 단일 평타와 범위 상한을 적용한 검사.
// game/에서 jsc tools/v078-wizard.js -- .
const root = arguments[0] || '.';
const originalLoad = load;
globalThis.load = path => {
  if (!path.endsWith('/js/game.js')) return originalLoad(path);
  const marker = '  window.GAME = {';
  (0,eval)(readFile(path).replace(marker, `  window.wizardTest = {
    spawnMon, basicAttack, projs, hurtPlayer, guildAttack, guildAction,
    get freeze() { return visFreezeT; }, get shake() { return shake; }
  };\n` + marker));
};
load(root + '/tools/headless-engine.js');
globalThis.load = originalLoad;
const G = GAME, F = wizardTest, D = DATA;
function check(ok, label) { if (!ok) throw Error(label); }
function step(n) { for (let i = 0; i < n; i++) G.update(.01); }
function fresh() {
  Math.random = rng(78);
  G.holdPotion(null); G.newGame('wizard');
  const p = G.S.p, town = D.FIELD1.town;
  Object.assign(p, {x:town.x1+5, y:(town.y0+town.y1+1)/2, chain:false, autoPot:false, atkCd:999});
  G.S.mons = [];
  return p;
}
function mob(dx, dy = 0) {
  const p = G.S.p, m = F.spawnMon('slime',p.x+dx,p.y+dy);
  m.d = {...m.d, spd:0, aggro:0, atk:0, def:2};
  m.hp = m.max = 10000; m.atkCd = 999;
  return m;
}
const loss = m => m.max-m.hp;
{
  const p = fresh(), main = mob(3), near = mob(3,1.19), outside = mob(3,-1.21);
  const base = D.dmg(p.atk,1,1,main.d.def);
  check(G.playerRange(p) === 5, '마법 화살 사거리');
  p.mp = 0;
  for (let n = 1; n <= 5; n++) {
    F.basicAttack(main); p.atkCd = 999;
    check(F.projs.length === (n === 4 ? 0 : 1),'4번째만 폭발 '+n);
    if (n !== 4) {
      const pr = F.projs[0], x = pr.x;
      check(pr.kind === 'magicArrow' && pr.tgt === main,'단일 화살');
      step(5);
      check(pr.x > x && loss(main) === base*(n-1),'도착 전 비행과 피해');
    }
    step(40);
    check(loss(main) === base*n && loss(near) === (n >= 4 ? Math.round(base*.5) : 0) && !loss(outside),'평타·주변 피해 '+n);
    check(!main.heroPush && !near.heroPush && main.x === p.x+3 && near.y === p.y+1.19,'폭발 위치 보존');
  }
  check(!G.S.skels.length,'해골 없음');
}
{
  const p = fresh(), m = mob(1);
  G.S.hero.heat = D.BURST.need;
  p.tech.shots = 3;
  F.basicAttack(m);
  check(G.S.hero.bursts === 1 && !m.heroPush,'네 번째 폭발과 물약 열기가 겹쳐도 위치 보존');
}
for (const aimed of [false,true]) {
  const p = fresh(), center = aimed ? 4 : 0, main = mob(center), near = mob(center,1.99), outside = mob(center,-2.01);
  p.target = aimed ? main : null;
  p.hp -= 14;
  const mana = p.mp, hp = p.hp, red = p.inv.red;
  G.useSkill();
  check(p.castT === .35 && p.skillCd === 8 && p.mp === mana-16 && p.tech.fireball.x === main.x,'예고 지점·비용');
  G.useSkill();
  check(p.mp === mana-16 && p.skillCd === 8,'재사용 차단');
  G.holdPotion('red'); G.holdPotion(null);
  check(p.inv.red === red-1 && p.hp > hp && p.mp === mana-16+3 && p.castT === .35,'시전 중 물약 즉시 회복');
  const healed = p.hp;
  if (aimed) main.x += 3;
  step(34);
  check(!loss(near) && p.castT > 0,'예고 종료 전 피해 없음');
  step(2);
  check(loss(near) === Math.round(D.dmg(p.atk,1,1,near.d.def)*p.c.skill.mult) && !loss(outside) && !near.heroPush && near.y === p.y+1.99,'2칸 경계·밀어내기 없음');
  check(aimed ? !loss(main) : loss(main)>0,'지점 고정·발밑 시전');
  check(F.freeze >= .09 * D.FEEL.hitstop.scale * D.FEEL.react.stop && F.shake > 0,'불덩이 화면 멈춤과 흔들림');
  check(p.hp === healed && !p.tech.fireball && !G.S.skels.length,'자기 피해·소환 없음');
  p.target = null; step(765);
  check(p.skillCd === 0, '8초 뒤 재사용 가능');
  p.mp = 15; G.useSkill();
  check(!p.castT && !p.skillCd && p.mp === 15,'마나 부족');
}
for (const cancel of ['switch','death']) {
  const p = fresh(), m = mob(2); p.target = m;
  G.useSkill(); step(10);
  if (cancel === 'switch') { G.switchClass('mage'); G.switchClass('wizard'); }
  else { p.hp=1; F.hurtPlayer(2,m); check(p.dead,'사망'); G.respawn(); }
  p.target = null; p.atkCd = 999;
  step(50);
  check(!p.tech.fireball && !p.castT && !loss(m) && !G.S.skels.length,'늦은 폭발 취소 '+cancel);
}
{
  fresh();
  G.saveGame(); check(G.readSave().v === 16 && G.loadGame() && G.S.p.cls === 'wizard','마법사 저장 v16');
  // Relevant fields from a v0.77 summoner save. Missing optional fields use the original defaults.
  const old = {v:14,townLayoutV:2,mapV:3,cls:'mage',regionId:'basin',lv:1,hp:76,mp:64,gold:328,
    inv:{red:17,orange:5,blue:20,green:0,brave:0,jelly:0,fang:0},up:{conc:0,combo:0,bag:0},region:1,stage:1,xp:0,pos:[97.5,97.5]};
  localStorage.setItem('red-potion-save-v1',JSON.stringify(old));
  check(G.loadGame() && G.S.p.cls === 'mage' && G.S.p.gold === 328 && G.S.p.inv.red === 17,'v0.77 저장 복원');
  check(G.switchClass('wizard') && G.loadGame() && G.S.p.cls === 'wizard' && G.S.p.gold === 328,'직업 변경 후 이어하기');
}
{
  const p = fresh(), a = {cls:'wizard',grade:'normal',lv:5,x:p.x,y:p.y,face:1};
  const role = D.GUILD.classes.wizard;
  check(G.guildMaxHp(a) === 140 && G.guildDamage(a) === 34 && role.wall && role.line === '뒷줄' && role.skill === '불덩이','길드 마법사');
  const main = mob(4), near = mob(5.5), outside = mob(4,2.01), live = [main,near,outside];
  const fire = () => F.guildAttack(a,live,.01,false,false,null,0,null);
  fire(); check(!loss(main) && F.guildAction.get(a).follow.target === main,'길드 마법 화살 비행');
  G.S.t += .32; fire(); check(loss(main) === 34 && !loss(near) && !loss(outside),'일반 대원 단일 공격');
  const start = G.S.t; a.grade = 'hero'; a.cd = 0; fire();
  check(a.specialCd === 12 && F.guildAction.get(a).windup === start+.25,'특기 12초·예고');
  main.x += 3; G.S.t = start+.24; fire(); check(!loss(near),'특기 발동 전');
  G.S.t = start+.25; fire();
  check(loss(near) === G.guildDamage(a) && loss(main) === 34 && !loss(outside) && !near.heroPush,'예고한 자리에 특기 폭발');
}
// Run full escort attacks, including special windups, against one foe and a tight group.
for (const count of [1,2,3]) for (const size of [1,6]) {
  const p = fresh(), foes = Array.from({length:size},(_,i) => mob(2+i*.1));
  const team = Array.from({length:count},() => ({cls:'wizard',lv:1,grade:'hero',x:p.x,y:p.y,face:1}));
  const seconds = 120, dt = .05;
  for (let i = 0; i < seconds/dt; i++) {
    G.S.t = i*dt;
    for (const a of team) {
      if (a.escortSkills) for (const key of ['button1','button2'])
        a.escortSkills[key]=Math.max(0,a.escortSkills[key]-dt);
      F.guildAttack(a,foes,dt,false,false,null,count,foes[0]);
    }
  }
  const baseline = D.dmg(p.atk,1,1,foes[0].d.def)*p.aspd*seconds;
  const ratio = foes.reduce((sum,m)=>sum+loss(m),0)/baseline;
  check(ratio>0 && ratio <= [0,.20,.32,.36][count],'동행 '+count+'명, 표적 '+size+'기, 화력 '+ratio);
}
{
  const classes = Object.keys(D.CLASSES);
  check(classes.length === 10 && classes[8] === 'wizard','아홉 번째 직업');
  const legacy = Object.fromEntries(Object.entries(D.CLASSES).filter(([id])=>id !== 'wizard' && id !== 'peddler'));
  const json = JSON.stringify(legacy);
  let hash = 2166136261;
  for (let i=0;i<json.length;i++) hash = Math.imul(hash ^ json.charCodeAt(i),16777619);
  check((hash>>>0).toString(16) === 'cac89783','v0.77 기존 8직업 정의 해시');
  const recommendations = Object.values(D.GUILD.recommend);
  for (const cls of classes) {
    const c = D.CLASSES[cls], role = D.GUILD.classes[cls];
    check(role.name === c.name && role.icon && role.skill && [role.hp,role.attack,role.every,role.range,role.block].every(v=>v>0),'길드 표 '+cls);
    check(recommendations.some(tip => tip.includes(c.name) || tip.includes(role.line)), '직업이나 줄에 맞는 파견 추천 '+cls);
    check(D.GUILD.quotes[cls]?.length >= 2 && D.skills[cls].member.basic && D.skills[cls].member.heroText && DIR8.UNITS[cls] &&
      D.GEAR.weapon.names[cls] && D.GEAR.armor.names[cls] && D.STR[cls],'그림·대사·행동·장비 표 '+cls);
  }
  check(Object.keys(D.NESTS).every(k=>D.GUILD.recommend[k]) && recommendations.some(s=>s.includes('마법사')),'모든 던전 파견 추천');
}
// Check the onload bake and the original mage sheet separately, without a GPU.
{
  const sample = createGlobalObject();
  sample.eval(`
    var window = globalThis, loaded = [];
    window.NO_OWN_WIZARD = true;   // 전용 시트 없이 옛 물들이기 경로를 본다
    var palette = [142,57,72,255, 119,51,50,255, 246,189,138,255, 126,69,53,255, 161,85,73,255, 227,167,111,255, 0,0,0,0];
    var Image = class {
      set src(path) {
        if (path.endsWith('/mage_idle.png')) {
          this.naturalWidth = 7; this.naturalHeight = 1;
          this.bytes = new Uint8ClampedArray(palette);
          loaded.push(this);
        }
      }
    };
    var document = {
      querySelectorAll: () => [],
      createElement: () => {
        const cv = {};
        cv.getContext = () => ({
          drawImage(source) { cv.bytes = source.bytes.slice(); },
          getImageData() { return {data:cv.bytes.slice()}; },
          putImageData(pixels) { cv.bytes = pixels.data; }
        });
        return cv;
      }
    };
  `);
  sample.eval(readFile(root+'/js/art_dir.js'));
  // 2026-12-08 Claude: 광역 법사 전용 시트가 등록된 뒤에도, 전용 시트가 없을 때의 옛 물들이기 경로가 살아 있는지 본다.
  check(sample.eval(`
    loaded[0].onload();
    let painted, ctx = {save(){},restore(){},scale(){},translate(){},drawImage(sheet){painted=sheet;}};
    DIR8.draw(ctx,'wizard','idle',2,0,0,0);
    const baked = painted, original = loaded[0];
    DIR8.draw(ctx,'wizard','idle',3,0,0,0);
    painted === baked && baked !== original && String(original.bytes) === String(palette) &&
      String(baked.bytes) === String([57,102,142,255, 50,87,119,255, ...palette.slice(8)]);
  `),'옷 색만 한 번 변환 · 피부·지팡이·금장식·투명도·소환 법사 보존');
}
print('v0.78 통과 · 마법 화살 5회 · 두 폭발 · 즉시 복용 · 시전 취소 · v16 이어하기 · 길드 특기와 동행 상한 · 10직업 표와 기존 정의 해시');
