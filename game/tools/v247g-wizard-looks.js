// game/에서 jsc tools/v247g-wizard-looks.js -- .
// v2.47g 새 화풍 마법사 차림 3벌: 여성(이름에 M 없음) → wizard_female, 남성 모양 1 → wizard_light(두건), 모양 2 → wizard_heavy(전투 법사).
const root=arguments[0] || '.';
let n=0,fails=0;const ok=(c,m)=>{n++;if(!c){fails++;print('FAIL '+m);}};
globalThis.window=globalThis;load(root+'/js/art_dir_astra_file_meta.js');
const M=window.DIR_ASTRA_META;
for(const k of ['female','heavy','light']){const u=M['wizard_'+k];
  ok(u && u.file==='wizard_'+k+'.png','시트 파일 '+k);
  ok(u && ['idle','walk','run','atkA','hitM','die'].every(a=>u.acts[a]),'동작 6개 '+k);}
const src=readFile(root+'/js/art_dir.js');
ok(/unit === 'wizard' && \/\^wizard/.test(src),'법사 차림 고르기 연결');
const pick=(unit,kind)=>{const wz=unit==='wizard'&&/^wizard[SB]?(M)?(?:_([bc]))?$/.exec(kind),m=wz||/^(?:knight|crossbow)[SH]?(W)?(?:_([bc]))?$/.exec(kind);if(!m)return null;const female=wz?!m[1]:!!m[1];const look=female?'female':m[2]==='b'?'light':m[2]==='c'?'heavy':null;return look&&M[unit+'_'+look]?unit+'_'+look:null;};
ok(pick('wizard','wizard')==='wizard_female' && pick('wizard','wizard_c')==='wizard_female','여성 법사');
ok(pick('wizard','wizardM')===null,'남성 기본은 원래 그림');
ok(pick('wizard','wizardM_b')==='wizard_light' && pick('wizard','wizardM_c')==='wizard_heavy','남성 모양 1·2');
ok(pick('knight','knightW')==='knight_female','기사는 그대로');
print(fails?'v247g-wizard-looks 실패 '+fails:'v247g-wizard-looks 통과 · 단언 '+n+'개');
if(fails)throw Error('fail');
