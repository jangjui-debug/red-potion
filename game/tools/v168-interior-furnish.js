// jsc tools/v168-interior-furnish.js -- .
// v103-phone also runs checkInteriorPhone against actual WebKit HUD rectangles.
if (typeof readFile==='function') {
  globalThis.root=arguments[0] || '.';
  const originalRead=readFile, requests=[], draws=[];
  const prefix='art/px/props/in_';
  class RoomImage {
    set src(path) {
      this.path=path;
      if (!path.startsWith(prefix)) return;
      requests.push(path);
      const bytes=originalRead(root+'/'+path,'binary');
      const png=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
      if (png.getUint32(0)!==0x89504e47) throw Error(path);
      this.naturalWidth=png.getUint32(16);
      this.naturalHeight=png.getUint32(20);
      this.onload?.();
    }
  }
  Object.defineProperty(globalThis,'Image',{get:()=>RoomImage,set:()=>{},configurable:true});
  globalThis.readFile=path=>{
    const src=originalRead(path);
    return path.endsWith('/js/game.js') ? src.replace('  window.GAME = {',`  window.roomTest={
      roomTargets,findPath,resize,
      camera:()=>[camX,camY,ZOOM],
      layers(){drawInterior(S.interior,S.p,S.world,()=>roomHero());}
    };
    window.GAME = {`):src;
  };
  load(root+'/tools/party-engine.js');
  globalThis.readFile=originalRead;
  const expected={
    shop:'shop_counter potion_shelf potion_shelf barrels rug',
    bench:'alch_table cauldron bookshelf potion_shelf',
    smithy:'forge_in anvil_set weapon_rack weapon_rack barrels',
    guild:'guild_desk quest_board guild_table guild_table weapon_rack rug',
    treasury:'vault_lockers vault_lockers vault_chest guild_desk',
    depot:'depot_rack depot_rack donation_chest barrels barrels',
    inn:'inn_bar inn_fireplace guild_table guild_table tea_stand inn_bed rug stairs_in'
  };
  const canvas=document.getElementById('view'), probe=roomTest;
  canvas.getContext('2d').drawImage=(img,x,y,w,h)=>{
    if (img.path?.startsWith(prefix)) draws.push({kind:img.path.slice(prefix.length,-4),img,x,y,w,h});
  };
  globalThis.roomHero=()=>draws.push({kind:'hero'});
  const p=fresh();
  G.draw();
  check(!requests.length,'실외 첫 프레임 가구 요청');
  for (const [id,list] of Object.entries(expected)) {
    const before=requests.length;
    check(G.dispatch({type:'enterInterior',id,actorId:'local'}),id+' 입장');
    const s=G.S.interior.spec;
    check(requests.length===before,'입장 명령만으로 가구 요청 '+id);
    draws.length=0;G.draw();
    check(draws.map(d=>d.kind).sort().join(' ')===list.split(' ').sort().join(' '),id+' 실제 그리기 경로');
    for (const prop of s.props) {
      const kind=prop.asset.slice('props/in_'.length);
      const d=draws.find(d=>d.kind===kind);
      check(d.w===d.img.naturalWidth*prop.scale && d.h===d.img.naturalHeight*prop.scale &&
        prop.foot[0]===d.img.naturalWidth/2 && prop.foot[1]===d.img.naturalHeight,kind+' 배율·발');
      check(F.walkable(prop.x,prop.y)===(kind==='rug'),id+' '+kind+' 점유');
    }
    const exit=s.exitMat, counter=[s.npcX,3.5];
    const destinations=[counter,[exit[0]+.5,exit[2]+.5],[exit[1]+.5,exit[2]+.5]];
    for(const start of [s.entry,counter]) for(const dest of destinations){
      if(start===dest) continue;
      const path=probe.findPath(...start,...dest);
      check(path.length && path.every(cell=>F.walkable(...cell)) &&
        dest.every((v,i)=>Math.floor(path.at(-1)[i])===Math.floor(v)),id+' 문·창구·매트 '+dest);
    }
    if(id==='guild') for(let i=0;i<3;i++) G.guildOf().recruits.push({id:300+i,cls:'archer',name:'손님'});
    for(const t of probe.roomTargets(p).filter(t=>t.action)){
      const path=probe.findPath(...s.entry,t.x,t.y), end=path.at(-1);
      check(end && Math.hypot(end[0]-t.x,end[1]-t.y)<=s.interiorTalkR,id+' 상호작용 '+t.action);
      if(t.name) check(F.walkable(t.x,t.y) && end.every((v,i)=>Math.floor(v)===Math.floor([t.x,t.y][i])),id+' 좌석');
    }
    const prop=s.props.find(prop=>!prop.floor && s.props.filter(q=>q.asset===prop.asset).length===1);
    for(const delta of [-.45,.45]){
      p.x=prop.x+delta;p.y=prop.y+delta;
      draws.length=0;probe.layers();
      const order=draws.map(d=>d.kind);
      check((order.indexOf('hero')<order.indexOf(prop.asset.slice('props/in_'.length)))===(delta<0),id+' 앞뒤 정렬');
      if(list.includes('rug')) check(order[0]==='rug',id+' 바닥 깔개');
    }
    if(id==='guild' || id==='inn'){
      for(const [w,h] of [[700,480],[360,640],[568,320],[640,360],[844,390]]){
        canvas.clientWidth=w;canvas.clientHeight=h;probe.resize();
        const sample=(x,y)=>{p.x=x;p.y=y;G.draw();return probe.camera();};
        const left=sample(1.5,s.h-1.5),right=sample(s.w-1.5,1.5);
        check(left[2]>=.8 && left[2]===right[2] && left[1]===right[1],id+' 세로 고정');
        if(w===360){
          const center=sample(s.w/2,s.h/2);
          check(left[0]<center[0] && center[0]<right[0] &&
            sample(-12,20)[0]===left[0] && sample(20,-12)[0]===right[0],id+' 양 끝 추적 한계');
        }else{
          check(left[0]===right[0] && (s.w+s.h-4)*32*left[2]<=w,id+' 방 전체 가로 고정');
        }
      }
      canvas.clientWidth=360;canvas.clientHeight=180;probe.resize();
      const vertical=(x,y)=>{p.x=x;p.y=y;G.draw();return probe.camera()[1];};
      const back=vertical(1.5,1.5),middle=vertical(s.w/2,s.h/2),front=vertical(s.w-1.5,s.h-1.5);
      check(back<middle && middle<front && vertical(-5,-5)===back && vertical(20,20)===front,id+' 세로 추적 한계');
    }
    check(G.dispatch({type:'exitInterior',actorId:'local'}),id+' 퇴장');
  }
  check(requests.length===22 && new Set(requests).size===22,'사용 가구 22종 한 번씩 요청');
  print('v1.68 실내 7채 가구 경로·배율·지연 로딩·보행·깊이·카메라 통과');
}

function checkInteriorPhone(page, measure, view, spin, check, overlap) {
  // Capture the two exit diamonds from the live canvas. Their centers locate
  // the isometric grid independently of the camera implementation.
  page(function(){
    const move=CanvasRenderingContext2D.prototype.moveTo;
    window.roomOriginalMove=move;
    CanvasRenderingContext2D.prototype.moveTo=function(x,y){
      if(this.canvas.id==='view' && this.fillStyle==='#3b6e6c' && this.strokeStyle==='#c8a668'){
        const t=this.getTransform(), k=this.canvas.getBoundingClientRect().width/this.canvas.width;
        window.matPoint=[(t.a*(x+30)+t.e)*k,(t.d*y+t.f)*k,t.a*k];
      }
      return move.apply(this,arguments);
    };
  });
  for(const [w,h] of [[360,640],[568,320],[640,360],[844,390],[700,480]]){
    view.setFrameSize($.NSMakeSize(w,h));spin(.06);
    for(const id of ['shop','bench','smithy','guild','treasury','depot','inn']){
      page(function(id){
        dispatchEvent(new Event('resize'));
        if(!GAME.dispatch({type:'enterInterior',id,actorId:'local'})) throw Error(id);
      },id);
      for(const pose of ["entry","counter","exit","left","right"]) for(const pad of [false,true]){
        const points=page(function(pad,pose){
          const spec=GAME.S.interior.spec, coords={entry:spec.entry,counter:[spec.npcX,3.5],exit:[spec.exitMat[0]+.5,spec.h-1.5],left:[1.5,spec.h-1.5],right:[spec.w-1.5,1.5]};
          [GAME.S.p.x,GAME.S.p.y]=coords[pose];
          if ((getComputedStyle(document.getElementById('vpad')).display!=='none')!==pad) document.getElementById('vtoggle').click();
          window.matPoint=null;
          GAME.draw(); UI.update();
          const s=GAME.S.interior.spec,[mx,my,z]=matPoint, ex=s.exitMat[1]+.5, ey=s.h-.5;
          const point=(x,y,dx,up,down)=>[mx+((x-ex-y+ey)*32-dx)*z,my+((x-ex+y-ey)*16-up)*z,dx*2*z,(up+down)*z];
          return [point(s.npcX,1.5,16,50,0),point(s.npcX,2.6,16,16,4),point(ex,ey,30,15,15),point(ex-1,ey,30,15,15)];
        },pad,pose);
        const panels=page(measure).panels;
        for(const [i,p] of points.entries()){
          check(p[0]>=-.5 && p[1]>=-.5 && p[0]+p[2]<=w+.5 && p[1]+p[3]<=h+.5,'실내 잘림 '+[w,id,pose,pad,i,p]);
          for(const [name,r] of Object.entries(panels)) check(!overlap(p,r),'실내 HUD 겹침 '+[w,id,pose,pad,i,name,p,r]);
        }
      }
      page(function(){GAME.dispatch({type:'exitInterior',actorId:'local'});});
    }
  }
  page(function(){
    CanvasRenderingContext2D.prototype.moveTo=window.roomOriginalMove;
    delete window.roomOriginalMove;
    delete window.matPoint;
    if (getComputedStyle(document.getElementById('vpad')).display!=='none') document.getElementById('vtoggle').click();
  });
}
