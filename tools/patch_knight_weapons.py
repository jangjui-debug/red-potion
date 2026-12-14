#!/usr/bin/env python3
"""기사 무기별 그림(knightS 한손검+방패, knightP 창)을 게임에 연결한다. 사용: python3 patch_knight_weapons.py game
그림 원본: 작업_픽셀_기사_방패_창/. 옛 그림 묶음 + 남자 기사일 때만 쓴다(그 밖은 예전처럼 방패 덧그림·창병 그림). 여러 번 돌려도 같다."""
import sys,pathlib,shutil,json,re
g=pathlib.Path(sys.argv[1]);src=g.parent/'작업_픽셀_기사_방패_창';dst=g/'art/px/dir'
meta=json.load(open(src/'meta.json',encoding='utf8'))
alias={'knightS':{'atkH':'atkB','atkC':'atkA','atkD':'atkA'},'knightP':{'atkH':'atkA','atkC':'atkA','atkD':'atkB'}}
units={}
for u in ('knightS','knightP'):
    acts={}
    for act,a in meta[u].items():
        shutil.copyfile(src/f'{u}_{act}.png',dst/f'{u}_{act}.png')
        acts[act]={'n':a['frames'],'ms':a['ms'],**({'imp':a['impact']} if 'impact' in a else {})}
    for new,old in alias[u].items():
        shutil.copyfile(src/f'{u}_{old}.png',dst/f'{u}_{new}.png');acts[new]=dict(acts[old])
    units[u]={'unit':u,'cell':64,'ax':32,'ay':60,'acts':acts}
p=g/'js/art_dir.js';s=p.read_text(encoding='utf8')
m=re.search(r'const UNITS = (\{.*?\});\n',s,re.S);t=json.loads(m.group(1))
# 2026-12-07 공격 12장(작업_픽셀_기사_공격_12장): knight·knightS·knightP의 atkA/atkB를 12장 시트로 바꾼다. 처음 한 번만 옛 8장을 백업한다.
src12=g.parent/'작업_픽셀_기사_공격_12장'
if (src12/'meta.json').exists():
    m12=json.load(open(src12/'meta.json',encoding='utf8'));bak=g.parent / 'archive' / 'backups'/'공격8장_시트';bak.mkdir(parents=True,exist_ok=True)
    units['knight']=json.loads(json.dumps(t['knight']))
    for u,acts in m12.items():
        for act,a in acts.items():
            if u=='knight' and not (bak/f'{u}_{act}.png').exists(): shutil.copyfile(dst/f'{u}_{act}.png',bak/f'{u}_{act}.png')
            shutil.copyfile(src12/f'{u}_{act}.png',dst/f'{u}_{act}.png')
            units[u]['acts'][act]={'n':a['frames'],'ms':a['ms'],'imp':a['impact']}
    for u in ('knightS','knightP'):
        for new,old in alias[u].items():
            shutil.copyfile(dst/f'{u}_{old}.png',dst/f'{u}_{new}.png');units[u]['acts'][new]=dict(units[u]['acts'][old])
# 2026-12-08 이동·대기·피격 장수 늘림(작업_픽셀_기사_이동_12장): 걷기·달리기 12장, 대기 8장, 피격 4장. 처음 한 번만 옛 시트를 백업한다.
srcM=g.parent/'작업_픽셀_기사_이동_12장'
if (srcM/'meta.json').exists() and 'knight' in units:
    mM=json.load(open(srcM/'meta.json',encoding='utf8'));bakM=g.parent / 'archive' / 'backups'/'이동8장_시트';bakM.mkdir(parents=True,exist_ok=True)
    for u,acts in mM.items():
        for act,a in acts.items():
            if not (bakM/f'{u}_{act}.png').exists(): shutil.copyfile(dst/f'{u}_{act}.png',bakM/f'{u}_{act}.png')
            shutil.copyfile(srcM/f'{u}_{act}.png',dst/f'{u}_{act}.png')
            units[u]['acts'][act]={'n':a['frames'],'ms':a['ms']}
    # 마을 NPC 새 그림(같은 작업 폴더의 npc/)
    npcDst=g/'art/px/npc';bakN=g.parent / 'archive' / 'backups'/'NPC_옛그림';bakN.mkdir(parents=True,exist_ok=True)
    for f in sorted((srcM/'npc').glob('*.png')):
        if not (bakN/f.name).exists(): shutil.copyfile(npcDst/f.name,bakN/f.name)
        shutil.copyfile(f,npcDst/f.name)
    gp=g/'js/game.js';gs=gp.read_text();n0=gs
    for a,b in [
     ("else if (focused) { act = 'talk'; frame = Math.floor(tt / 0.13) % 6; }","else if (focused) { act = 'talk'; frame = Math.floor(tt / 0.13) % 8; }"),
     ("    else if (U.hitL && p.hdHurtT0 != null && tt - p.hdHurtT0 < .11) act = 'hitL';\n\n    const unit = d8WeaponUnit",
      "    else if (U.hitL && p.hdHurtT0 != null && tt - p.hdHurtT0 < Math.max(.11, U.hitL.n * U.hitL.ms / 1000)) act = 'hitL';\n\n    const unit = d8WeaponUnit"),
     ("    } else if (act !== 'hitL') fi = Math.floor((p.moving ? p.walkT || 0 : tt) * 1000 / ms) % n;\n    if (frameOnly) return DIR8.frameInfo(unit,act,sec,fi);",
      "    } else if (act !== 'hitL') fi = Math.floor((p.moving ? p.walkT || 0 : tt) * 1000 / ms) % n;\n    else if (n > 1) fi = Math.min(n-1, Math.floor(Math.max(0, tt - p.hdHurtT0) * 1000 / ms));\n    if (frameOnly) return DIR8.frameInfo(unit,act,sec,fi);"),
    ]:
        if b in gs: continue
        if a not in gs: print('이동12 못 찾음:',a[:60]);continue
        gs=gs.replace(a,b,1)
    if gs!=n0: gp.write_text(gs);print('game.js 이동12 patched')
    else: print('game.js 이동12 already')
if any(t.get(u)!=units[u] for u in units):
    t.update(units);s=s[:m.start(1)]+json.dumps(t,ensure_ascii=False)+s[m.end(1):];p.write_text(s,encoding='utf8');print('art_dir.js patched')
else: print('art_dir.js already')
def sub(path,pairs):
    s=path.read_text();n=0
    for a,b in pairs:
        if b in s: continue
        if a not in s: sys.exit('못 찾음: '+a[:70])
        s=s.replace(a,b,1);n+=1
    path.write_text(s);print(path.name,'patched' if n else 'already')
# v1.83에서 코덱스가 이 주변을 다시 썼다(연결은 유지). 이미 연결돼 있으면 건너뛴다.
if (g/'js/game.js').read_text().count('d8WeaponUnit=wu')>=2: print('game.js already (v1.83 형태)');sys.exit()
sub(g/'js/game.js',[
 ("  function drawDir8Hero(p, pose, alpha, tt, frameOnly = false) {",
  "  // 무기별 기사 그림(Claude 2026-12-07): 옛 그림 묶음의 남자 기사만. 그리기 직전에 정하고 끝나면 비운다.\n  let d8WeaponUnit=null;\n  const knightWeaponUnit=(weapon,p)=>{const u=weapon===2?'knightS':weapon===1?'knightP':null;return u && p.cls==='knight' && p.gender!=='female' && DIR8.style==='old' && DIR8.UNITS[u] ? u : null;};\n  function drawDir8Hero(p, pose, alpha, tt, frameOnly = false) {"),
 ("    const unit = DIR8.heroUnit(p.cls, p.gender, act);\n    if (!DIR8.has(unit, act)) return false;\n    const {n, ms, imp = Math.floor(n / 2)} = DIR8.unitActs(unit)[act];\n    if (act === 'die') fi = Math.min(n-1, Math.floor(Math.max(0, tt - (p.deadDrawT0 ?? tt))",
  "    const unit = d8WeaponUnit && p.cls==='knight' && DIR8.has(d8WeaponUnit, act) ? d8WeaponUnit : DIR8.heroUnit(p.cls, p.gender, act);\n    if (!DIR8.has(unit, act)) return false;\n    const {n, ms, imp = Math.floor(n / 2)} = DIR8.unitActs(unit)[act];\n    if (act === 'die') fi = Math.min(n-1, Math.floor(Math.max(0, tt - (p.deadDrawT0 ?? tt))"),
 # 시험장
 ("        let model=p;\n        if(p.cls==='knight' && h.settings.weapon===1) {",
  "        let model=p;\n        const wu=knightWeaponUnit(h.settings.weapon,p);\n        if(p.cls==='knight' && h.settings.weapon===1 && !wu) {"),
 ("        const shieldAim=p.cls==='knight' && h.settings.weapon===2 && trialShieldAim(p);",
  "        const shieldAim=p.cls==='knight' && h.settings.weapon===2 && !wu && trialShieldAim(p);\n        d8WeaponUnit=wu;"),
 ("        const unit=finish && DIR8.heroUnit(model.cls,p.gender,'atkB');",
  "        const unit=finish && (wu || DIR8.heroUnit(model.cls,p.gender,'atkB'));"),
 ("        if(p.cls==='knight' && h.settings.weapon===2) {\n          if(shieldAim[1]>=-.3) drawTrialShield(x,y,...shieldAim);\n        }",
  "        d8WeaponUnit=null;\n        if(shieldAim) {\n          if(shieldAim[1]>=-.3) drawTrialShield(x,y,...shieldAim);\n        }"),
 # 들판
 ("        const aim=weapon===2 && trialShieldAim(p);\n        if(aim && aim[1]<-.3) drawTrialShield(psx,psy,...aim);\n        if(weapon===1) {",
  "        const wu=knightWeaponUnit(weapon,p);\n        const aim=weapon===2 && !wu && trialShieldAim(p);\n        if(aim && aim[1]<-.3) drawTrialShield(psx,psy,...aim);\n        d8WeaponUnit=wu;\n        if(weapon===1 && !wu) {"),
 ("        if(aim && aim[1]>=-.3) drawTrialShield(psx,psy,...aim);",
  "        d8WeaponUnit=null;\n        if(aim && aim[1]>=-.3) drawTrialShield(psx,psy,...aim);"),
])
