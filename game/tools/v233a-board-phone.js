// game/에서 osascript -l JavaScript tools/v233a-board-phone.js [캡처.png]
// v2.33a 현황판(U3): 본부를 열면 현황판 — 파티마다 요약 화면 한 줄, 위험 알림, 대원 체력 막대, 방 줄(현황판·명부·모집·창고·시설). 390×844
ObjC.import('Cocoa');ObjC.import('WebKit');
function spin(s){$.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(s));}
function run(args){
  const out=args[0],room='board',W=390,H=844;
  const root=$.NSFileManager.defaultManager.currentDirectoryPath.js,url=$.NSURL.fileURLWithPath(root+'/index.html');
  const source=$.NSString.stringWithContentsOfURLEncodingError(url,$.NSUTF8StringEncoding,null).js;
  const win=$.NSWindow.alloc.initWithContentRectStyleMaskBackingDefer($.NSMakeRect(0,0,W,H),0,$.NSBackingStoreBuffered,false);
  const view=$.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,W,H),'','snap');
  win.contentView=view;view.preferences.privateBrowsingEnabled=true;
  const L=(act,land,extra)=>Object.assign({act,land,foes:[],n:act==='fight'?4:1,x:10,y:10},extra||{});
  const A=(id,name,cls,g,lv,task,sum,partyOf)=>({id,name,cls,gender:g,partyOf,task,sum:Object.assign({lv,hp:100,maxhp:100,red:120,phase:'hunt',kills:50},sum||{})});
  const advs=[
    A('a1','로웬','knight','male',33,{aim:'mats',land:'volcano',route:'sweep',homeRed:5},{live:L('boss','volcano',{cave:true,foes:[['lavaGolem',null]],boss:{r:.64}}),hp:82,cave:true,kills:212}),
    A('a2','이브','wizard','female',31,null,{hp:70},'a1'),A('a3','미르','archer','female',30,null,{hp:91},'a1'),A('a4','한','crossbow','male',29,null,{hp:38},'a1'),
    A('b1','루나','wizard','female',30,{aim:'loot',land:'jungle',route:'sweep',homeRed:5},{live:L('fight','jungle'),hp:31,red:9,kills:88}),
    A('b2','세라','archer','female',27,null,{hp:72},'b1'),A('b3','바론','knight','male',28,null,{hp:80},'b1'),
    A('c1','핀','archer','male',22,{aim:'xp',land:'desert',route:'sweep',homeRed:5},{live:L('fight','desert'),hp:88,kills:143}),
    A('c2','타오','crossbow','male',19,null,{hp:64},'c1'),
    A('d1','카이','knight','female',24,{aim:'mats',land:'ice',route:'sweep',homeRed:5},{live:L('walk','ice'),hp:95,kills:57}),
    A('d2','노아','wizard','male',23,null,{hp:83},'d1'),
    A('e1','유나','crossbow','female',12,null,{phase:'off'}),A('e2','도윤','knight','male',10,null,{phase:'off'}),
  ];
  const hq={advs,board:[],fac:{ops:3},gold:12480,nextId:20,lastSeen:Date.now()};
  const setup='(function(){window.qaErrors=[];addEventListener("error",e=>qaErrors.push(e.message+" "+e.lineno));const bag=new Map([["rp_hq_v1",'+JSON.stringify(JSON.stringify(hq))+']]);Object.defineProperty(window,"localStorage",{value:{getItem:k=>bag.get(k)??null,setItem:(k,v)=>bag.set(k,String(v)),removeItem:k=>bag.delete(k)}});window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),16);window.Worker=undefined;Object.defineProperty(document,\"hidden\",{get:()=>false});})()';
  view.mainFrame.loadHTMLStringBaseURL(source.replace('<head>','<head><script>'+setup+'</script>'),url);
  const ev=code=>{const r=view.stringByEvaluatingJavaScriptFromString('JSON.stringify((()=>{try{return {v:(()=>{'+code+'})()}}catch(e){return {e:String(e)+" "+(e.stack||"").slice(0,300)}}})())').js;const p=JSON.parse(r||'{}');if(p.e)throw Error(p.e);return p.v;};
  for(let i=0;i<100&&!ev('return document.readyState==="complete" && !!window.GuildHQ');i++)spin(0.1);
  spin(1);
  ev('const st=GuildHQ.state(),wk=GuildHQ.workers();for(const id of ["a1","a2","a3","a4","b1","b2","b3","c1","c2","d1","d2"]){const a=st.advs.find(x=>x.id===id);const lead=a.partyOf||id;const rec={land:st.advs.find(x=>x.id===lead).task.land,members:new Set([id]),post:()=>{},w:{postMessage(){}},fake:1};wk.set(id,rec);a.sum=Object.assign(a.sum||{},{live:(st.advs.find(x=>x.id===lead).sum.live)});}return 1');
  ev('GuildHQ.open();return 1');spin(0.3);
  if(room!=='board') ev('document.querySelector(\'[data-act="room"][data-room="'+room+'"]\').click();return 1');
  for(let i=0;i<30;i++){spin(0.07);}
  // 사건 흉내: 루나 물약, 이브 레벨업, 한 맞음
  ev('const st=GuildHQ.state();st.advs.find(a=>a.id==="b1").sum.red=8;st.advs.find(a=>a.id==="a2").sum.lv=32;st.advs.find(a=>a.id==="a4").sum.hp=30;return 1');
  for(let i=0;i<5;i++)spin(0.07);
  const perf=ev('const t0=performance.now();for(let i=0;i<60;i++)HQLive.tick(id=>null);const a=performance.now()-t0;return 1');
  const r=ev(`const bad=[],ok=(c,m)=>{if(!c)bad.push(m)};
    const rows=[...document.querySelectorAll('#hq .hqb-row')];
    ok(rows.length===4,'달리는 팀 4줄 '+rows.length);
    ok(document.querySelectorAll('#hq .hqb-idle button').length===2,'쉬는 2명은 작은 단추');
    const al=document.querySelector('[data-bt=alert]');ok(al && !al.hidden && /한 체력 30%/.test(al.textContent) && al.dataset.id==='a1','가장 급한 알림 '+(al&&al.textContent));
    ok(rows[0].querySelector('[data-bt=tag]').textContent==='보스 64%','보스 태그');
    ok(rows[1].classList.contains('warn') && rows[1].querySelector('[data-bt=tag]').textContent==='위험','루나 팀 위험 테두리');
    ok(rows[0].querySelectorAll('[data-m]').length===4,'대원 4명 막대');
    ok(rows[0].querySelector('[data-m=a4] b').className==='low','낮은 체력 막대');
    for(const row of rows){const cv=row.querySelector('canvas');const d=cv.getContext('2d').getImageData(0,40,320,30).data;let n=0;for(let i=0;i<d.length;i+=16)if(d[i]+d[i+1]+d[i+2]>60)n++;ok(n>100,'그림 '+row.dataset.row+' '+n);}
    window.__keep=rows[2];GuildHQ.state().advs.find(a=>a.id==='c1').sum.hp=20;
    return {bad};`);
  for(let i=0;i<12;i++)spin(0.07);
  const r2=ev(`const bad=[],ok=(c,m)=>{if(!c)bad.push(m)};
    const rows=[...document.querySelectorAll('#hq .hqb-row')];ok(rows[2]===window.__keep && rows[2].querySelector('[data-m=c1] b').className==='low','틀은 그대로 숫자만 갱신');
    const info=id=>{const a=GuildHQ.state().advs.find(x=>x.id===id);return a&&{cls:a.cls,land:(a.task&&a.task.land)||'basin',mode:'hunt',live:a.sum.live,kills:a.sum.kills,hp:a.sum.hp,maxhp:100,party:[]}};
    const t0=performance.now();for(let i=0;i<30;i++)HQLive.tick(info);const ms=(performance.now()-t0)/30;
    ok(ms<12,'틱 '+ms.toFixed(2)+'ms');
    const room=(k,re,m)=>{document.querySelector('[data-act=room][data-room='+k+']').click();ok(re.test(document.getElementById('hq').textContent) && !document.querySelector('.hqb-row') && document.querySelector('[data-act=room][data-room='+k+']').getAttribute('aria-pressed')==='true',m);};
    ok(document.querySelectorAll('#hq .hq-rooms button').length===5,'방 줄 5칸');
    room('roster',/모험가 명부/,'명부 방');const lr=[...document.querySelectorAll('#hq .hq-lrow')];ok(lr.length===13,'명부 13줄 '+lr.length);
    ok(document.querySelectorAll('#hq .hq-lrow:not(.member) .hq-lgo').length===lr.filter(r=>!r.classList.contains('member')).length && !document.querySelector('#hq .hq-lrow.member .hq-lgo'),'대장·혼자만 행동 하나');
    ok(!document.querySelector('#hq .hq-ltools'),'처음엔 접힘');
    document.querySelector('#hq [data-act=rexp][data-id=a1]').click();
    ok(document.querySelectorAll('#hq .hq-ltools').length===1 && document.querySelector('#hq .hq-ltools [data-act=party]') && document.querySelector('#hq .hq-ltools [data-act=equip]'),'줄 누르면 펼침');
    document.querySelector('#hq [data-act=rexp][data-id=a1]').click();ok(!document.querySelector('#hq .hq-ltools'),'다시 누르면 접힘');
    for(const b of document.querySelectorAll('#hq .hq-lgo, #hq .hq-lmain')){const r=b.getBoundingClientRect();ok(r.height>=44 && r.right<=390,'단추 크기 '+b.textContent.slice(0,6)+' '+r.height);}ok(/로웬/.test(document.getElementById('hq').textContent),'명부에 로웬');ok(!document.querySelector('#hq [data-act=hire]') && !document.querySelector('#hq [data-act=fac]'),'명부엔 고용·시설 없음');
    room('hire',/고용 게시판/,'모집 방');room('stock',/장비대|공방/,'창고 방');room('fac',/마을 시설/,'시설 방');
    ok(!/[\\u{1F300}-\\u{1FAFF}]/u.test([...document.querySelectorAll('#hq .hq-rooms button')].map(b=>b.textContent).join('')),'방 줄 이모지 없음');
    document.querySelector('[data-act=room][data-room=board]').click();
    ok(document.querySelectorAll('.hqb-row').length===4,'다시 현황판');
    ok(!qaErrors.length,'오류 '+qaErrors.join());
    return {bad,ms:ms.toFixed(2)};`);
  if(out){const rep=view.bitmapImageRepForCachingDisplayInRect(view.bounds);view.cacheDisplayInRectToBitmapImageRep(view.bounds,rep);rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG,$()).writeToFileAtomically(out,true);}
  const bad=[...r.bad,...r2.bad];if(bad.length)throw Error(bad.join(' | '));
  return 'PASS v2.33a 현황판 · 4칸 틱 '+r2.ms+'ms';
}
