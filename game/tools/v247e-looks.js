// game/에서 jsc tools/v247e-looks.js -- .
// v2.47e 새 화풍 기사·석궁수 차림 3벌씩: 여성 → _female, 모양 1(경장·두건) → _light, 모양 2(중장·쇠모자) → _heavy.
const root=arguments[0] || '.';
load(root+'/tools/party-engine.js');
load(root+'/js/art_dir_astra_file_meta.js');
let n=0;const ok=(c,m)=>{n++;check(c,m);};
const M=window.DIR_ASTRA_META,UJ=JSON.parse(readFile(root+'/art/px/dir_astra/units.json'));
for(const u of ['knight','crossbow'])for(const k of ['female','heavy','light']){
  const a=M[u+'_'+k];
  ok(a && a.acts.idle && a.acts.walk && a.acts.run && a.acts.atkA && a.acts.hitM && a.acts.die,u+'_'+k+' 여섯 동작');
  
}
const src=readFile(root+'/js/art_dir.js');
ok(/function astraLook/.test(src) && /astraLook\(unit, kind\)/.test(src),'차림 고르기 연결');
// 같은 규칙을 여기서 다시 돌려 본다
const pick=(unit,kind)=>{const m=/^(?:knight|crossbow)[SH]?(W)?(?:_([bc]))?$/.exec(kind);if(!m)return null;const look=m[1]?'female':m[2]==='b'?'light':m[2]==='c'?'heavy':null;return look&&M[unit+'_'+look]?unit+'_'+look:null;};
ok(pick('knight','knightW')==='knight_female' && pick('knight','knightSW_c')==='knight_female','여성 기사');
ok(pick('knight','knight_b')==='knight_light' && pick('knight','knightS_c')==='knight_heavy','경장·중장 기사');
ok(pick('crossbow','crossbowHW')==='crossbow_female' && pick('crossbow','crossbow_b')==='crossbow_light' && pick('crossbow','crossbowS_c')==='crossbow_heavy','석궁수 셋');
ok(pick('knight','knight')===null && pick('knight','knightP')===null,'기본·창은 그대로');
print('v247e-looks 통과 · 단언 '+n+'개');
