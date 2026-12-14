// game/에서 jsc tools/v163-dir3d-gfx-mem.js -- . [웹 출력 폴더]
const root=arguments[0] || '.';
load(root+'/tools/gfx-engine.js');
const env=boot('high',false,false,root,source=>source.replace('  window.GAME = {',
  '  window.shadowTest={shadowFrame,spawnMon}; window.GAME = {'));
env.eval(`
  function check(ok,msg) { if (!ok) throw Error(msg); }
  const dir='art/px/dir_3d/', units=JSON.parse(readFile(root+'/'+dir+'units.json'));
  const asked=[], scripts=[], tags=new Map();
  globalThis.HTMLElement=class {
    toggleAttribute(name,on) { this[name]=on; }
    appendChild(node) { return this.firstElementChild=node; }
  };
  globalThis.customElements={define(name,tag){tags.set(name,tag);}};
  document.querySelectorAll=()=>[];
  globalThis.fetch=async path=>({ok:true,json:async()=>JSON.parse(readFile(root+'/'+path))});
  globalThis.Image=class {
    set src(path) {
      asked.push(path); this.path=path;
      if (!path.startsWith('art/px/dir')) return;
      const fixturePath=path==='art/px/dir/zz_test_legacy_idle.png' ? 'art/px/dir/mage_idle.png' : path;
      const bytes=readFile(root+'/'+fixturePath,'binary');
      const header=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
      this.naturalWidth=header.getUint32(16); this.naturalHeight=header.getUint32(20);
      this.onload?.();
    }
  };
  localStorage.setItem('rp_art_style','3d');
  eval(readFile(root+'/js/art_dir.js').replace("  femaleUnit('knight');","  UNITS.zz_test_legacy=UNITS.mage; femaleUnit('knight');"));
  check(asked.length===0,'3D 부팅 시 시트 요청');
  DIR8.prepareHero('knight','male'); drainMicrotasks();
  check(asked.length===7 && asked.every(path=>path.startsWith(dir+'knight_')),'핵심 동작만 선예약');
  const hero=DIR8.frameInfo('knight','idle',2,0);
  const portrait=new (tags.get('hero-portrait'))();
  portrait.dataset={cls:'knight',gender:'male',act:'idle'}; portrait.connectedCallback();
  check(portrait['data-scaled'] && portrait.firstElementChild.width===128,'128칸 초상화');
  DIR8.has('zz_test_legacy'); drainMicrotasks();
  check(DIR8.has('zz_test_legacy') && DIR8.has('zz_test_legacy'),'옛 시트 대체');
  check(asked.filter(p=>p.startsWith('art/px/dir/')).join()==='art/px/dir/zz_test_legacy_idle.png','요청한 옛 동작 한 장');
  let drawn;
  const ctx={save(){},restore(){},drawImage(...a){drawn=a;}};
  const tint=f=>RedPotionGfx.drawHitTint(ctx,f,-f.ax,-f.ay,.8);
  tint(hero);
  check(drawn[0].width===64 && drawn[0].height===64 && drawn.slice(1).join()==='-64,-120,128,128','피격 크기·발 위치');
  for(let i=0;i<300;i++) tint({...hero,sx:i});
  check(GAME.gfx.stats().maskCount===256 && GAME.gfx.stats().maskBytes===4*1024*1024,'실루엣 256개');
  tint({...hero,w:1024,h:512,scale:1});
  check(drawn[0].width===256 && drawn[0].height===128,'한 변 상한');
  GAME.newGame('knight','male',{seed:131}); GAME.resize();
  const s=GAME.S, p=s.world.localActor;
  for (const kind of ['goblin','ogre']) {
    const m=shadowTest.spawnMon(kind,p.x+.5,p.y);
    for (const [elite,boss,localScale] of [[true,1,1],[false,1.95,1],[true,1.95,.78]]) {
      m.elite=elite; m.dungeonBoss={scale:boss}; m.d={...m.d,scale:localScale};
      const f=shadowTest.shadowFrame(m,'monster',false);
      const scale=units[kind].scale*(elite?1.5:1)*boss*localScale*(m.d.hdScale || 1);
      check(Math.abs(f.scale-scale)<1e-9 && f.ax===64 && f.ay===120,kind+' 그림자 배율·발');
    }
  }
  const source=DIR8.frameInfo('orc','idle',2,0);
  const pose={...source,image:DIR8.steppePose('ironOrc',source.image)};
  tint(pose);
  const mask=drawn[0];
  DIR8.trimCache(new Set(['knight']));
  check(pose.image.width===0 && mask.width===0 && DIR8.frameInfo('knight','idle',2,0).image===hero.image,'파생 마스크 회수·기사 보존');
  let peak=0;
  for(const [kind,u] of Object.entries(units)) for(const act of Array.isArray(u.acts)?u.acts:Object.keys(u.acts || DIR8.UNITS[kind].acts)) {
    const f=DIR8.frameInfo(kind,act,2,0);
    tint(f); peak=Math.max(peak,DIR8.bitmapBytes+GAME.gfx.stats().maskBytes);
    check(DIR8.bitmapBytes<=112*1024*1024 && peak<=120*1024*1024,'RGBA 한도');
  }
  let keeps=[];
  const trim=DIR8.trimCache;
  DIR8.trimCache=(keep,party)=>{keeps.push(keep);trim(keep,party);};
  const guild=GAME.guildOf();
  guild.roster.push({id:999,cls:'dual',unit:'zz_test_resident',gender:'female',hp:0});
  const guildImage=DIR8.frameInfo('dual','idle',2,0).image;
  GAME.draw(); GAME.draw();
  check(keeps.length===1 && keeps[0].has('knight'),'지역 경계당 한 번');
  GAME.dev.moveRegion('swamp',false,true); GAME.draw();
  check(keeps.length===2 && ['knight','dual','dualW','zz_test_resident','scale_villager_f'].every(k=>keeps[1].has(k))
    && DIR8.frameInfo('dual','idle',2,0).image===guildImage && !keeps[1].has('merchant'),'늪 이동');
  // An empty pack simulates a cold web boot. Execute the generated unit script separately below.
  window.ART_PACK={};
  document.head={appendChild(script){scripts.push(script);}};
  load(root+'/js/art_dir.js');
  DIR8.setStyle('new'); DIR8.has('knight'); drainMicrotasks(); DIR8.has('knight');
  check(!scripts.some(s=>s.src.startsWith('js/dir3d_')),'새 설정 3D 묶음 요청');
  DIR8.setStyle('3d'); DIR8.has('goblin'); drainMicrotasks(); DIR8.has('goblin'); DIR8.has('goblin');
  check(scripts.filter(s=>s.src.startsWith('js/dir3d_')).map(s=>s.src).join()==='js/dir3d_goblin.js','보이는 유닛 묶음 한 번');
  const path=dir+'goblin_idle.png', pack=scripts.at(-1);
  ART_PACK[path]='fixture';pack.onload();
  const first=DIR8.frameInfo('goblin','idle',2,0);
  check(first && !ART_PACK[path] && DIR8.frameInfo('goblin','idle',2,0).image===first.image,'디코딩 뒤 문자열 해제');
  DIR8.trimCache(new Set()); DIR8.has('goblin');
  check(pack.rpDiscard && scripts.at(-1)!==pack && scripts.at(-1).src===pack.src,'묶음 재요청');
  print('v1.63 통과 · 3D 부팅 옛 시트 0건 · 기사 핵심 7장 · 전체 등록 시트 순회 RGBA 최고 '+(peak/1048576).toFixed(2)+' MiB');
`);
if (arguments[1]) {
  const web=arguments[1], files=JSON.parse(readFile(web+'/_files.json'));
  const html=readFile(web+'/index.html');
  if (files.length+2>=512 || files.some(p=>p.includes('_x4')) || /<script src="js\/dir(?:3d|new)?_/.test(html))
    throw Error('출력 파일 또는 초기 스크립트');
  const units=JSON.parse(readFile(web+'/art/px/dir_3d/units.json'));
  globalThis.window=globalThis;
  globalThis.document={currentScript:{}};
  load(web+'/js/art_dir3d_file_meta.js');
  if (JSON.stringify(units)!==JSON.stringify(DIR_3D_FILE_META)) throw Error('웹 메타 불일치');
  for(const kind of Object.keys(units)) {
    globalThis.ART_PACK={};
    load(web+'/js/dir3d_'+kind+'.js');
    const paths=Object.keys(ART_PACK);
    if (!paths.length || paths.some(p=>p.endsWith('_x4.png') || !p.startsWith('art/px/dir_3d/'+kind+'_'))) throw Error(kind);
  }
}
