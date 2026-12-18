// v2.48o 바깥 땅 몹 차림 B·C(사냥개·들소·모래 도적·미라): 묶음·연결
const root=arguments[0]||'.';let n=0;const ok=(c,m)=>{n++;if(!c){print('FAIL '+m);throw Error('fail');}};
const units=JSON.parse(readFile(root+'/art/px/dir_astra/units.json'));
for(const b of ['hound','bison','sandBandit','mummy'])for(const s of ['B','C'])ok(!!(units['f'+b+s]||units.units?.['f'+b+s]),'units.json 에 f'+b+s);
const ad=readFile(root+'/js/art_dir.js'),gj=readFile(root+'/js/game.js');
ok(/FIELD2\[vm\[1\]\]; if \(fu && astraMeta\(fu \+ vm\[2\]\)\) return fu \+ vm\[2\]/.test(ad),'astraUnit houndB → fhoundB');
ok(/astraLooks: kind =>/.test(ad),'차림 목록');
ok(/for \(const k of \[kind, kind \+ 'B', kind \+ 'C'\]\)/.test(ad),'땅 정리 때 차림 시트도 남김');
ok(/DIR8\.astraLooks\?\.\(kind\)/.test(gj) && /DIR8\.has\(kind\+s,'idle'\)/.test(gj),'개체 ID로 원래·B·C 섞기, 안 실렸으면 원래');
print('v248o-mob-looks 통과 · 단언 '+n+'개');