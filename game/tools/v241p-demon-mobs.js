const root=arguments[0]||'.';load(root+'/tools/party-engine.js');let n=0;const ok=(c,m)=>{n++;check(c,m);};
const K=['obsidianGuard','chainEnforcer','abyssMage','hexBellringer','ironBreaker'];
for(const k of K){ok(D.WASTE_MONSTERS[k]&&D.IRON_RIDGE_MONSTERS[k],'정의 '+k);ok(DIR8.unitActs(k),'그림 '+k);}
ok(D.IRON_RIDGE_MONSTERS.hexBellringer.chant.breakStun===1.6 && D.IRON_RIDGE_MONSTERS.hexBellringer.hornCall.mix[0][0]==='obsidianGuard','종지기 영창·증원');
ok(D.IRON_RIDGE_MONSTERS.abyssMage.range===5.8 && D.IRON_RIDGE_MONSTERS.chainEnforcer.tombSlam.radius===2.2,'마도사 사거리·사슬 내려찍기');
load(root+'/js/art_dir_astra_file_meta.js');const meta=DIR_ASTRA_META; for(const k of K){const u=meta['f'+k];ok(u&&/^field2[789]\.png$/.test(u.file)&&['idle','walk','atkA','hitM','die'].every(a=>u.acts[a]),'새 화풍 시트 '+k+' '+(u&&u.file));}
print('v241p-demon-mobs 통과 · 단언 '+n+'개');