// game/에서 osascript -l JavaScript tools/v232a-place-phone.js
// v2.32a 장소 창(U1·U2): 상점 탭 9칸 → 위 장소 그림 + 아래 길 줄, 대장간 도구·큰 망치 단추. 390×844 · 360×640 · 844×390
ObjC.import('Cocoa'); ObjC.import('WebKit');
function spin(s){$.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(s));}
function run(){
  const root=$.NSFileManager.defaultManager.currentDirectoryPath.js,url=$.NSURL.fileURLWithPath(root+'/index.html');
  const source=$.NSString.stringWithContentsOfURLEncodingError(url,$.NSUTF8StringEncoding,null).js;
  const win=$.NSWindow.alloc.initWithContentRectStyleMaskBackingDefer($.NSMakeRect(0,0,390,844),0,$.NSBackingStoreBuffered,false);
  const view=$.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0,0,390,844),'','v232a');
  win.contentView=view; view.preferences.privateBrowsingEnabled=true;
  const setup='(function(){window.qaErrors=[];addEventListener("error",e=>qaErrors.push(e.message+" "+e.lineno));const bag=new Map();Object.defineProperty(window,"localStorage",{value:{getItem:k=>bag.get(k)??null,setItem:(k,v)=>bag.set(k,String(v)),removeItem:k=>bag.delete(k)}});window.requestAnimationFrame=()=>0;})()';
  const ev=c=>{const r=view.stringByEvaluatingJavaScriptFromString('JSON.stringify((()=>{try{return {v:(()=>{'+c+'})()}}catch(e){return {e:String(e)}}})())').js;const p=JSON.parse(r||'{}');if(p.e)throw Error(p.e);return p.v;};
  let n=0; const out=[];
  for (const [w,h] of [[390,844],[360,640],[844,390]]) {
    view.setFrameSize($.NSMakeSize(w,h));
    view.mainFrame.loadHTMLStringBaseURL(source.replace('<head>','<head><script>'+setup+'</script>'),url);
    spin(.2); for(let i=0;i<120&&!ev('return document.readyState==="complete" && !!window.GAME?.S');i++) spin(.05);
    const r=ev(`
      const bad=[];const ok=(c,m)=>{if(!c)bad.push(m);};
      GAME.newGame('knight');UI.update();
      document.querySelectorAll('.overlay:not(#shop)').forEach(e=>e.classList.add('hidden'));
      const p=GAME.S.p; p.mats.weapon=3; p.gearAsh=40;
      const sh=document.querySelector('#shop .shop-sheet'), $=id=>document.getElementById(id);
      // 눌러지는지: 가운데로 끌어온 뒤 그 자리 맨 위 요소가 단추 자신
      const touch=(b,m)=>{ if(!b){bad.push('없음 '+m);return;} b.scrollIntoView({block:'center'}); const q=b.getBoundingClientRect();
        const t=document.elementFromPoint(q.x+q.width/2,q.y+q.height/2); ok(q.width>=44&&q.height>=44&&b.contains(t),'가림/작음 '+m+' '+[Math.round(q.width),Math.round(q.height),t&&(t.id||t.className)]); };
      UI.openShop('forge');
      ok($('place-name').textContent==='대장간','장소 이름 대장간');
      ok(getComputedStyle(document.querySelector('.place-scene')).backgroundImage.includes('forge.png'),'대장간 그림');
      ok(sh.scrollTop===0,'맨 위(그림)부터');
      ok(getComputedStyle(document.querySelector('#pane-forge .forge-rule')).display==='none','규칙 문장 숨김');
      const route=document.querySelector('.shop-tabs.place-route');
      const vis=[...route.querySelectorAll('button')].filter(b=>b.offsetParent);
      ok(vis.length>=5 && vis.length<=7,'길 줄 장소 수 '+vis.length);
      ok(vis.every(b=>!/[\\u{1F300}-\\u{1FAFF}]/u.test(b.textContent)),'길 줄에 이모지 없음');
      ok(route.querySelector('.active')?.dataset.shopTab==='forge','길 줄 대장간 켜짐');
      for(const b of document.querySelectorAll('#forge button:not(:disabled)')) touch(b,'대장간 '+b.textContent.slice(0,12));
      const go=document.querySelector('#forge .forge-go:not(:disabled)');
      ok(go && parseFloat(getComputedStyle(go).minHeight)>=56,'망치 단추 크게');
      touch($('shop-close'),'닫기');
      touch(route.querySelector('[data-shop-tab="wall"]'),'길 줄 성벽');
      route.querySelector('[data-shop-tab="wall"]').click();
      ok($('place-name').textContent==='성벽 관리소' && document.getElementById('pane-wall').classList.contains('active'),'길 줄로 성벽');
      route.querySelector('[data-shop-tab="shop"]').click();
      ok($('place-name').textContent==='물약방' && getComputedStyle($('potion-tools')).display!=='none','물약방 도구 줄');
      document.querySelector('#potion-tools [data-shop-tab="alchemy"]').click();
      ok($('pane-alchemy').classList.contains('active') && $('place-name').textContent==='물약방','연금대도 물약방');
      ok(getComputedStyle(route.querySelector('[data-shop-tab="shop"]')).color!==getComputedStyle(route.querySelector('[data-shop-tab="forge"]')).color,'연금대일 때 물약방 켜짐');
      route.querySelector('[data-shop-tab="forge"]').click();
      ok(getComputedStyle($('potion-tools')).display==='none','대장간에선 물약 도구 숨김');
      document.querySelector('#forge [data-kit="tab"][data-key="craft"]').click();
      for(const b of document.querySelectorAll('#forge button:not(:disabled)')) touch(b,'제작 '+b.textContent.slice(0,12));
      $('shop-close').click();
      ok($('shop').classList.contains('hidden'),'닫기');
      ok(!qaErrors.length,'오류 '+qaErrors.join());
      return bad;`);
    n++; if (r.length) throw Error(w+'×'+h+' '+r.slice(0,6).join(' | '));
    out.push(w+'×'+h+' 통과');
  }
  return 'PASS v2.32a 장소 창 '+out.join(' · ');
}
