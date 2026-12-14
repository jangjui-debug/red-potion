// 사용: game/ 폴더에서  osascript -l JavaScript <이 파일> <out.png> [장면=field|town] [초=2.5] [가로=960] [세로=540]
// WebKit으로 게임을 열고 기사로 시작해 잠깐 돌린 뒤 화면을 PNG로 저장(검사·시안용).
ObjC.import('Cocoa');
ObjC.import('WebKit');
function spin(s) { $.NSRunLoop.currentRunLoop.runUntilDate($.NSDate.dateWithTimeIntervalSinceNow(s)); }
function run(args) {
  const out = args[0], scene = args[1] || 'field', secs = +(args[2] || 2.5), W = +(args[3] || 960), H = +(args[4] || 540);
  const root = $.NSFileManager.defaultManager.currentDirectoryPath.js;
  const url = $.NSURL.fileURLWithPath(root + '/index.html');
  const source = $.NSString.stringWithContentsOfURLEncodingError(url, $.NSUTF8StringEncoding, null).js;
  const win = $.NSWindow.alloc.initWithContentRectStyleMaskBackingDefer($.NSMakeRect(0, 0, W, H), 0, $.NSBackingStoreBuffered, false);
  const view = $.WebView.alloc.initWithFrameFrameNameGroupName($.NSMakeRect(0, 0, W, H), '', 'snap');
  win.contentView = view;
  view.preferences.privateBrowsingEnabled = true;
  const setup = function () {
    window.qaErrors = []; window.addEventListener('error', e => qaErrors.push(e.message + ' ' + e.lineno));
    const bag = new Map();
    Object.defineProperty(window, 'localStorage', { value: { getItem: k => bag.get(k) ?? null, setItem: (k, v) => bag.set(k, String(v)), removeItem: k => bag.delete(k) } });
  };
  const http = $.NSProcessInfo.processInfo.environment.objectForKey('SNAP_URL');
  if (http && http.js) {
    const html = $.NSString.stringWithContentsOfURLEncodingError($.NSURL.URLWithString(http.js + '/index.html'), $.NSUTF8StringEncoding, null).js;
    view.mainFrame.loadHTMLStringBaseURL(html.replace('<head>', '<head><script>(' + setup + ')()</script>'), $.NSURL.URLWithString(http.js + '/index.html'));
  } else view.mainFrame.loadHTMLStringBaseURL(source.replace('<head>', '<head><script>(' + setup + ')()</script>'), url);
  const ev = code => {
    const r = view.stringByEvaluatingJavaScriptFromString('JSON.stringify((()=>{try{return {v:(()=>{' + code + '})()}}catch(e){return {e:String(e)}}})())').js;
    const p = JSON.parse(r || '{}'); if (p.e) throw Error(p.e); return p.v;
  };
  for (let i = 0; i < 100 && !ev('return document.readyState==="complete" && !!window.UI'); i++) spin(0.1);
  ev("UI.start('knight');" + (scene === 'field' ? "GAME.exitTown(true); const p=GAME.S.p, m=GAME.S.mons.find(x=>!x.dead); if(m){p.x=m.x+1.3; p.y=m.y+0.3; p.target=m;}" : '') + 'return 1');
  spin(secs);
  ev('return 1');
  // 게임 루프가 화면 밖 창에서 안 돌 수 있어 직접 몇 프레임 돌리고 그린다
  ev('for(let i=0;i<Math.round(' + secs + '*60);i++){ GAME.update(1/60) } GAME.draw(); return 1');
  const b64 = ev("const c=document.getElementById('view'); return c.toDataURL('image/png').split(',')[1]");
  if (!$.NSData.alloc.initWithBase64EncodedStringOptions(b64, 0).writeToFileAtomically(out, true)) throw Error('save');
  return 'saved ' + out + ' errors=' + ev('return JSON.stringify(qaErrors.slice(0,3))');
}
