// Trial and field hordes. The caller supplies the engine's actor, clock and combat functions.
window.HordeTrial = (() => {
  const C = DATA.HORDE = {
    counts:[10,30,60,100,150,200,300,500], cap:1000, fieldCap:200, size:64, ringInner:3, ringStep:.27, kinds:['slime','goblin','wilddog','skelSoldier'],
    squad:{engage:6,leash:8,join:1.5,respawn:45},
    shot:{min:2,max:3.5,inner:2.3,outer:3.2,cooldown:1.6,window:.8,slots:6,perActor:2,perEscort:1,
      damage:.5,aim:.35,flight:.3,radius:.6},
    modes:['범위 + N타','범위','여러 명 조준','N타 광역'], front:[8,16,24,32],biteFront:16,frontRange:2.5,reach:1.25,holdRadius:.45,pack:.6,packNear:3, waveCount:20,waveTime:6,
    classes:{wizard:{attackMode:'spell',rules:DATA.WIZARD,weaponTypes:Object.keys(DATA.WIZARD.weapons)},crossbow:{attackMode:'projectile',rules:DATA.CROSSBOW},knight:[3,100,.6,3],berserker:[5,150,.7,3],dual:[2,70,.8,4],lancer:[3,0,.7,3],peddler:[2,80,.6,3]},
    weapons:['양손검','창','한손검+방패'], shieldRule:[2,80,.6,3], cooldowns:[4,10,30],
    skillNames:[['크게 휘두르기','돌진 베기','분노 폭발'],['꿰뚫기','쓸어 넘기기','창 꽂기'],['방패 밀치기','도발의 함성','방패 내려찍기']],
    fieldAoe:.5,aoe:[1,.7,.5],calloutTime:1.2,allySkillNames:{rain:'화살비',ice:'얼음 고리',meteor:'유성'},comboBonus:.3,comboLabel:.55,stunPoise:8,eliteSlowScale:.5,ringLife:.35,
    shield:{taken:.7,bashRadius:1.5,angle:120,push:1,stun:.8,bashDamage:.8,tauntRadius:4,tauntTime:5,tauntTaken:.6,
      slamRadius:2,tauntedRadius:3,slamStun:1.5,slamDamage:1.5,counterHits:10,counterGap:4,counterRadius:1.4,counterCap:8,counterDamage:1},
    sword:{radius:1.6,cap:12,damage:1.2,dash:4,dashWidth:.6,dashPush:.75,dashDamage:1,rageTime:6,rageRange:1.5},
    spear:{line:5,width:.5,pierceDamage:1,perHit:.05,sweep:2.2,sweepDamage:1,stun:1,slowTime:3,slowMul:.6,
      wellRadius:2.5,wellTime:5,pull:.6,burst:2},
    allies:{rainCd:12,rainRadius:2,rainTime:2,rainTick:.5,rainDamage:.4,rainSlow:.6,
      iceCd:15,iceRadius:2.5,iceTime:2,meteorCd:25,meteorDelay:1.2,meteorRadius:3.5,meteorDamage:2.5},
    lineWidth:.36, split:.6, finishRadius:1.6,finishCap:6,finishDamage:1.2,comboGap:1.2,
    push:[.6,.75,.9],normalPush:.25,chainPush:.28,chainStun:.15,chainDepth:2,
    flight:[1.2,1.8],flightTime:.25,scatter:1.5,scatterRadius:5, radius:.19, speed:2.8,
    hp:[.78,1.15], attackEvery:.8, bottleSeconds:3.5,eliteHp:18,eliteWind:.65,eliteGap:3.5,eliteRange:1.9,eliteDamage:.14,eliteInterrupt:.35,
    // 시험장 전용 간단 파티(Claude 2026-12-05). slot=[주인공이 보는 쪽 앞(+)·뒤(−), 옆] 칸. dmg는 같은 레벨 기사 기본 공격력 배수.
    partySizes:[0,2,4],partySpeed:3.6,partyRest:5,partyRoles:[
      {cls:'archer',name:'궁수',slot:[-1.3,.7],reach:5.5,every:1,targets:2,dmg:.6,hp:.7,front:4,shot:true},
      {cls:'wizard',name:'원소법사',slot:[-1.3,-.7],reach:5,every:1.6,targets:6,dmg:.7,hp:.6,front:4,shot:true,area:1.3},
      {cls:'knight',name:'방패',slot:[1.2,0],reach:1.1,every:.9,targets:3,dmg:.7,hp:1.3,front:8},
      {cls:'peddler',name:'약사',slot:[-2.1,0],reach:4.5,every:1.3,targets:1,dmg:.4,hp:.7,front:4,shot:true,heal:.12,healEvery:4}],
    stop:[.018,.036,.055],shake:[0,1.3,2.6],eventCap:24,numberCap:10, far:7,farTicks:4
  };
  const defaults={count:1,kind:0,mode:0,push:1,stop:1,shake:1,front:1,party:0,weapon:0,aoe:2};
  const choices={count:C.counts,kind:C.kinds,mode:C.modes,push:C.push,stop:C.stop,shake:C.shake,front:C.front,party:C.partySizes,weapon:C.weapons,aoe:C.aoe};
  const aoeScale=w=>w.horde?C.aoe[w.horde.settings.aoe ?? 0]:C.fieldAoe;
  const T=DATA.TWO_BUTTON;
  function twoEnabled(p){return !!(p?.twoOptions?.enabled && (p.prologue?.done!==false || p.prologue.act>=8 || p.prologue.escape?.two) && T.jobs[p.cls] && (p.cls==='knight' || p.cls==='archer' || bowActor(p) || spellActor(p) || boneActor(p) || pedActor(p)));}
  function twoActive(p,w){
    const h=p?.caveId ? w.instances.get(p.caveId)?.horde : w.horde;
    return twoEnabled(p) && !p.dead && (h ? !!(h.escape?.two && !h.building || p.caveInput && h.cave && h.cave.phase!=='rest') : !!(w.fieldHorde?.huntConfig && fieldKnight(p,w)));
  }
  const powderMaxOf=p=>p?.powderMax ?? T.jobs.crossbow.powderMax;
  // v2.10a 콤보 방식(시험): 기사만. 파랑 휠만 4칸 한 바퀴로 센다.
  const CB=T.combo;
  function comboOn(p){return !!(p?.twoOptions?.combo && CB[p.cls]);}
  function per(s,color){return s?.combo && color==='blue'?CB.bluePer:T.perLevel;}
  function cellsOf(s,color){return per(s,color)*T.duration.length;}
  function twoState(p,w){
    const s=p.twoFight ||= {red:0,blue:0,powder:powderMaxOf(p),next:w.t,autoAt:w.t,holds:{},history:[],rapid:{red:[],blue:[]},cool:w.t+T.coolDelay};
    const combo=comboOn(p);
    // v2.10i 콤보는 파란 물약을 쓰지 않는다: 들고 있거나 새로 받은 파란 물약은 곧바로 빨간 물약으로 1:1 바뀐다.
    if(combo && p.inv?.blue>0){p.inv.red=(p.inv.red||0)+p.inv.blue;p.inv.blue=0;}
    if(!!s.combo!==combo){s.combo=combo;s.blue=0;s.blueLocked=false;s.comboN=0;s.comboLoop=0;s.comboAt=w.t;if(!combo)p.comboAct=null;}
    return s;
  }
  function saveTwo(p,w){
    if(!p.twoFight || !twoActive(p,w) && !p.prologue?.twoLesson)return;
    const s=p.twoFight,row={perLevel:T.perLevel,red:s.red,blue:s.blue,powder:s.powder,buffLevel:s.buffLevel,
      healCycle:s.healCycle||0,redLocked:!!s.redLocked,blueLocked:!!s.blueLocked};
    if(s.combo){row.combo=true;row.comboN=s.comboN||0;}
    for(const key of ['cool','buffUntil','fever','ready','orangeAt','longAt'])
      row[key]=Math.max(0,(s[key]||0)-w.t);
    for(const color of ['red','blue']){
      row[color+'HeatLevel']=s[color+'HeatLevel']||0;
      for(const key of ['HeatUntil','Cool'])row[color+key]=Math.max(0,(s[color+key]||0)-w.t);
    }
    return row;
  }
  function loadTwo(p,w,row){
    if(!row || !twoActive(p,w) && !p.prologue?.twoLesson)return;
    const s=twoState(p,w);
    const bounded=(key,max)=>Math.max(0,Math.min(max,Number.isFinite(row[key])?row[key]:0));
    for(const color of ['red','blue']){
      const from=color==='blue' && row.combo===true?CB.bluePer:row.perLevel===T.perLevel?T.perLevel:4;
      const value=bounded(color,T.cells)*per(s,color)/from;
      s[color]=Math.min(cellsOf(s,color),s.combo && row.combo && color==='blue'?value:Math.floor(value));
      s[color+'HeatLevel']=Math.floor(bounded(color+'HeatLevel',T.duration.length));
      s[color+'HeatUntil']=w.t+bounded(color+'HeatUntil',T.afterglow);
      s[color+'Cool']=w.t+bounded(color+'Cool',T.notchPause+T.coolEvery);
      s[color+'Locked']=s[color]>per(s,color) || row[color+'Locked']===true;
    }
    s.comboN=s.combo && row.combo===true?Math.floor(bounded('comboN',CB.max)):0;s.comboAt=w.t;
    s.healCycle=Math.floor(bounded('healCycle',T.autoHealRatio));
    s.powder=bounded('powder',powderMaxOf(p));
    s.buffLevel=Math.floor(bounded('buffLevel',T.duration.length));
    const limits={cool:T.coolDelay,buffUntil:(twoSkill(p,'red',s.buffLevel)?.duration??T.duration[s.buffLevel-1])||0,fever:T.feverTime,
      ready:T.feverReady,orangeAt:T.orangeReady,longAt:T.manualGrace};
    for(const [key,max] of Object.entries(limits))s[key]=w.t+bounded(key,max);
  }
  function twoSkill(p,color,lv){
    if(!lv)return undefined;
    const rank=p?.skillRanks?.[(color==='red'?'r':'b')+lv]|0;
    const cls=T.jobs[p?.cls]?.wheelJob || p?.cls;
    const base=rank>1 && DATA.SKILL_MASTERY?DATA.SKILL_MASTERY.scaleSkill(cls,color,lv,rank):T.skills[cls]?.[color]?.[lv-1];
    // v2.22 형: 한손검·방패 기사의 빨강 2단계는 광역 도발(부르는 방패) — 받는 피해 줄이기는 그대로, 반사 대신 둘레 몹을 끌어온다.
    if(base && cls==='knight' && color==='red' && lv===T.shieldTaunt.level && p.gear?.weapon?.kind==='sword' && p.gear?.shield)
      return {...base,...T.shieldTaunt.skill,fx:base.fx};
    return base;
  }
  function twoStage(s,color){return Math.floor(s[color]/per(s,color));}
  function basicLevel(s,color,w){
    const level=Math.min(T.duration.length,1+twoStage(s,color));
    return s[color+'HeatUntil']>w.t?Math.max(level,s[color+'HeatLevel']):level;
  }
  function buff(p,w){
    const s=p.twoFight;
    const base=s?.buffUntil>w.t && twoSkill(p,'red',s.buffLevel) || {};
    const east=w.horde?.cave?.altar && FieldRaid.bonus(p,w,'east');
    return east?{...base,move:(base.move||1)*(1+east.moveMul),aspdMul:east.aspdMul}:base;
  }
  function twoMove(p,w){
    const gale=p?.galeBoostUntil>w.t?(p.galeBoostMove||1):1;
    if(!twoActive(p,w))return gale*(1+(window.FieldRaid?.bonus(p,w,'east')?.moveMul||0));
    const s=p.twoFight;
    return gale*(buff(p,w).move||1)*(s?.redRapid>w.t?1+((T.jobs[p.cls].rapidMove||T.rapidMove)-1)*twoWalkBonus(p):1);
  }
  function creditSinewKills(p,w,h,kills){
    if(kills<=0 || power(p,w,'sinewBook')!==K.recipes.sinewBook[4][1])return;
    const rule=K.specialCombat.sinewBook;
    p.sinewKills=(p.sinewKills||0)+kills;
    while(p.sinewKills>=rule.killsPerHeal){
      p.sinewKills-=rule.killsPerHeal;
      p.hp=Math.min(p.maxhp,p.hp+rule.healHp);
      p.mp=Math.min(p.maxmp,p.mp+rule.healMp);
      twoFx(w,h,p,'mana_ward',2,.25,0,.85);
    }
  }
  function twoWalkBonus(p){
    if(!bowActor(p))return 1;
    const keys=p.caveInput?.directions;
    return p.moving || p.twoFight?.dragging || keys && Object.values(keys).some(Boolean)?T.jobs.crossbow.moveBonus:1;
  }
  function twoArea(s,w){return s.fever>w.t?T.feverRange:1;}
  function twoCombat(p,w){
    if(twoActive(p,w)) twoState(p,w).cool=w.t+T.coolDelay;
  }
  function twoSuccess(p,w,s,name){
    s.notice=name;s.flash=w.t+T.beat;s.beat=s.flash;
  }
  function matches(history,pattern,window,manual){
    const tail=history.slice(-pattern.length);
    return tail.length===pattern.length && tail.map(e=>e.key).join('')===pattern &&
      tail.at(-1).at-tail[0].at<=window+1e-8 && (!manual || tail.at(-1).manual);
  }
  const potScale=(p,w)=>1+(window.FieldRaid?.bonus(p,w,'south')?.potMul||0);
  const rangeScale=(p,w)=>1+(window.FieldRaid?.bonus(p,w,'north')?.rangeMul||0);
  function twoRedHeal(p,w){
    if(w.fieldHorde && !w.horde && window.GAME?.potHeal) return window.GAME.potHeal('red',p)*pedHealMul(p,w);
    return (T.jobs[p.cls].redHeal+(window.GAME?.vitPotBonus?.('red',p)||0))*potScale(p,w)*pedHealMul(p,w);
  }
  function pedHealMul(p,w){return pedActor(p)?(pedWeapon(p).healMul||1)*(buff(p,w).potMul||1):1;}   // v2.45b 곤봉 ×1.15 · 비상 농축액 ×1.25
  function twoTap(p,w,color,manual,api){
    const s=twoState(p,w),job=T.jobs[p.cls],h=w.horde||w.fieldHorde;
    const red=color==='red',bow=bowActor(p),mage=spellActor(p),activeBuff=buff(p,w);
    const free=s.fever>w.t || red && !!activeBuff.length;
    const cost=red || bow || free || activeBuff.full?0:mage?(job.mana[p.gear?.weapon?.kind]||0):job.blueCost;
    const pMax=powderMaxOf(p);
    const wet=s.combo || free || p.inv[color]>0 || !red && (bow?s.powder>pMax-job.powderDrinkGap:p.mp>=cost);
    const interval=(red && (p.cls==='knight' || pedActor(p))?1/(activeBuff.speed||1)/(pedActor(p) && p.pedAspdUntil>w.t?p.pedAspd:1):(red && (bow || job.wheelJob) || !red && mage) && activeBuff.interval || 1)/(1+(window.Abyss?.haste(w,p,'speed')||0));   // v2.49b 질풍 진군
    const fastBolt=red && (bow || job.wheelJob) && activeBuff.speed && s.buffUntil-w.t>(activeBuff.duration??T.duration[s.buffLevel-1])-activeBuff.speedTime;
    s.next=w.t+T.gap*interval/(1+(activeBuff.aspdMul||0))/(fastBolt?activeBuff.speed:1)/(s.fever>w.t?T.feverSpeed:1);
    if(!manual) p.twoCount=(p.twoCount||0)+1;
    if(s.combo){
      if(!red){
        const draw=CB[p.cls].finishers[s.comboN||0].drawTime;
        if(draw){
          p.lockT=Math.max(p.lockT||0,draw);p.attackT=p.attackDur=draw;
          s.drawShot={arena:h,at:w.t+draw,manual};
        }else comboFinish(p,w,h,s,manual,api);
        return;
      }
      const n=s.comboN||0;
      // 4타까지 찬 뒤에도 계속 누르면 찌르기·올려 베기를 번갈아 친다(콤보 수는 4에서 멈춤).
      s.comboStep=n<CB.max?n:CB.max-2+((s.comboLoop=(s.comboLoop||0)+1)%2);
      s.comboN=Math.min(CB.max,n+1);s.comboAt=w.t;
    }
    const resource=!red && bow?s:p,key=red?'hp':bow?'powder':'mp',max=red?p.maxhp:bow?pMax:p.maxmp;
    const shortfall=Math.max(0,cost-resource[key]);
    if(!red)resource[key]=Math.max(0,resource[key]-cost);
    const wounded=red && !s.combo && p.hp<p.maxhp;
    if(wet){
      if(red && !s.combo && (free || wounded))p.hp=Math.min(max,p.hp+twoRedHeal(p,w));
      const before=twoStage(s,color);
      if(manual || !s[color+'Locked'] && s[color]<=per(s,color))s[color]=Math.min(manual?cellsOf(s,color):per(s,color),s[color]+T.gain);
      if(manual && s[color]>per(s,color))s[color+'Locked']=true;
      const stage=twoStage(s,color);
      if(stage>before && p===w.localActor){
        s[color+'Flash']=w.t+T.visual.lapFlash;
        emit(h,{type:'twoLap',level:stage},true);
        twoFx(w,h,p,T.rings[stage-1],stage);
      }

      if(!s.combo)emit(h,{type:'twoDrink',actorId:p.id,color,beat:s.history.length});
    }
    // The two high-lap crossbow buffs keep their special beam and fragment.
    if(red && bow && (activeBuff.length || activeBuff.pierce)){
      s.lastBasic={color,kind:p.gear.weapon.kind,level:manual?basicLevel(s,color,w):1,dry:!wet};
      tickBow(p,w,h,0,api,false,{state:s,wet});emit(h,{type:'twoBasic',color});
    }else basicAttack(p,w,h,s,color,manual,wet,api);
    api.propSwing?.(p,w);   // v2.17 무리 밖의 서 있는 물체(협곡 낙석 기둥)도 두 단추 공격에 맞는다.
    const needsBottle=red?wounded:max-resource[key]>=(bow?job.powderDrinkGap:job.manaDrinkGap);
    if(!free && needsBottle && p.inv[color]>0){
      p.inv[color]--;p.potsUsed++;
      const blueMult=window.GAME?.spiBlueMult?window.GAME.spiBlueMult(p):1;
      if(!red)resource[key]=Math.min(max,resource[key]+Math.round(job.blueMana*blueMult)-shortfall);
      if(red && !w.horde && h.loop)huntEvent(p,w,0,0,0,1);
      afterDrink(p,w);
    }
    if(!wet){s.history=[];return;}
    s.history.push({key:red?'r':'b',at:w.t,manual});s.history=s.history.slice(-4);
    if(!s.combo && matches(s.history,'rbrb',T.feverWindow,true) && twoStage(s,'red')+twoStage(s,'blue')>=T.feverLevels && !(s.ready>w.t)){
      s.fever=w.t+T.feverTime;s.ready=w.t+T.feverReady;twoSuccess(p,w,s,'피버!');
    }
  }
  // 콤보 방식: 물약은 두 단추에서 떼어 가운데 빨간 물약 단추 하나로 마신다(파란 물약은 쓰지 않는다).
  function twoPotion(p,w,s){
    const h=w.horde||w.fieldHorde;
    const freeAll=pedActor(p) && buff(p,w).freeDrink,free=freeAll || pedActor(p) && p.freeBrews>0;   // v2.45b 행상 무료 음용(약재 눈금·불로 영약)
    if(!s.combo || p.hp>=p.maxhp || !(p.inv.red>0) && !free || s.potAt>w.t)return false;
    const hp0=p.hp;
    p.hp=Math.min(p.maxhp,p.hp+Math.round(twoRedHeal(p,w)*CB.potionHeal));
    if(free){if(!freeAll)p.freeBrews--;}else p.inv.red--;
    p.potsUsed++;s.potAt=w.t+CB.potionGap;
    if(!w.horde && h?.loop)huntEvent(p,w,0,0,0,free?0:1);
    afterDrink(p,w,p.hp-hp0);
    emit(h,{type:'twoDrink',actorId:p.id,color:'red',beat:0});
    return true;
  }
  function basicAttack(p,w,h,s,color,manual,wet,api){
    const cfg=T.basic,kind=p.gear?.weapon?.kind;
    let weapon=cfg.weapons[kind];
    if(!weapon)return;
    const lv=manual?basicLevel(s,color,w):1,i=lv-1,red=color==='red';
    // v2.10a 콤보 방식: 기본 공격의 모양이 타수마다 달라진다(가로 → 되받아 → 찌르기 → 올려 베기).
    const step=s.combo && red && CB[p.cls]?.steps[s.comboStep||0] || null;
    if(step)weapon={...weapon,...step,reach:weapon.reach*step.reach,cap:weapon.cap+step.cap};
    const longbow=kind==='longbow',windBuff=longbow && red && buff(p,w);
    if(windBuff?.width)weapon={...weapon,width:windBuff.width/2,cap:windBuff.cap||weapon.cap+(windBuff.pierce||0),red:'bolt_pierce'};
    p.comboAct=step?step.actBy?.[kind]||step.acts?.[p.fieldWeapon|0]||step.act:null; // acts: 원거리 직업의 무기 번호별 동작 그림
    const knight=p.cls==='knight' || pedActor(p),bow=bowActor(p),mage=spellActor(p),boost=buff(p,w);   // v2.45a 행상은 기사 근접 길을 함께 쓴다
    let aim=targets(h,p,T.seek,1,true)[0];
    if(!aim && red && manual)for(const m of h.byId.values()){
      if(!m.dead && (!aim || distance(p,m)<distance(p,aim)))aim=m;
    }
    const angle=aim?Math.atan2(aim.y-p.y,aim.x-p.x):Math.atan2(p.aimY||0,p.aimX??1);
    const dx=Math.cos(angle),dy=Math.sin(angle);
    p.aimX=dx;p.aimY=dy;p.face=dx-dy>=0?1:-1;
    p.attackT=p.attackDur=cfg.life;p.lastSwing=w.t;
    const reinforce=!red && boneActor(p);   // 비콤보 파랑은 직접 피해 없이 병종별 명령만 내린다.
    const center=!red && mage && kind!=='stormWand' && aim?aim:p;
    const sc=K.specialCombat;
    const gale=kind==='scatter'?power(p,w,'galeScatter'):0;
    const stake=kind==='heavybow'?power(p,w,'stakeBow'):0;
    const frostB=kind==='handbow'?power(p,w,'frostBow'):0;
    const boneS=kind==='waveStaff'?power(p,w,'boneStaff'):0;
    const featherW=kind==='stormWand'?power(p,w,'featherWand'):0;
    const sinewB=kind==='vortexBook'?power(p,w,'sinewBook'):0;
    const galeTier=gale===K.recipes.galeScatter[4][1]?1:0;
    const boneExpand=!red && mage && boneS?1+boneS:1;
    const scale=rangeScale(p,w)*twoArea(s,w)*(boost.reach||1)*(!red && s.blueRapid>w.t?T.rapidArea:1);
    const radius=(red?(knight && lv===3?cfg.finisherReach:weapon.reach):
      knight?Math.max(weapon.radius||0,cfg.knightRadius[i])+(weapon.extra||0):mage?cfg.wizardRadius[i]*boneExpand:weapon.radius)*scale;
    const cap=step && longbow?weapon.cap:red?(mage?lv:(lv===3?(weapon.finalCap||Math.min(3,weapon.cap+1)):weapon.cap)+stake):cfg.blueCap;
    const fanCount=cfg.fan[i]+(!red && bow?gale:0);
    const coneArc=(weapon.arc||0)+(!red && bow && gale?sc.galeScatter.arcBonus[galeTier]:0);
    let foes=reinforce?[]:targets(h,center,radius,Infinity,true);
    if(red || bow || kind==='spear')foes=foes.filter(m=>{
      const x=m.x-p.x,y=m.y-p.y,along=x*dx+y*dy;
      if(red && !step?.cone && (!knight || weapon.line || distance(m,p)>weapon.reach))return along>=0 && Math.abs(x*dy-y*dx)<=(weapon.width||cfg.lineWidth);
      return along>=distance(p,m)*Math.cos(coneArc*Math.PI/360);
    });
    if(red && (mage && (lv===2 || step?.bounce) || boneActor(p) && step?.bounce) && foes.length)foes=[foes[0],...targets(h,foes[0],cfg.bounce,1,true,[foes[0]])];
    foes=foes.slice(0,step?.bounce?Math.max(cap,2):cap);
    const fanHits=new Map();
    if(!red && bow && foes.length){
      for(let n=0;n<fanCount;n++){
        const ray=angle+(n/(fanCount-1)-.5)*coneArc*Math.PI/180;
        let best=null,score=-Infinity;
        for(const m of foes){
          const alignment=Math.cos(ray-Math.atan2(m.y-p.y,m.x-p.x));
          if(alignment>score){score=alignment;best=m;}
        }
        fanHits.set(best,(fanHits.get(best)||0)+1);
      }
      foes=[...fanHits.keys()];
    }
    if(manual && red && knight && aim && distance(p,aim)>radius){
      const step=Math.min(T.step,distance(p,aim)-radius);
      p[w.horde?'destination':'moveTo']={x:p.x+dx*step,y:p.y+dy*step};
    }
    let mult=cfg.damage[color]*(wet?1:T.jobs[p.cls].dryHit)*(s.fever>w.t?T.feverPower:1)*(step?.mult||1);
    mult*=red && !mage && !(step && longbow)?cfg.doubleBundleMult[i]:cfg.stageMult[i];
    if(bow || mage || boneActor(p))mult*=T.jobs[p.cls].damage[kind] ?? 1;
    if(pedActor(p))mult*=T.jobs.peddler.meleeDamage[kind] ?? 1;   // v2.45a 32부 2.1 무기 배율
    if(p.cls==='crossbow')mult*=T.jobs.crossbow.boost ?? 1;   // v2.25f 석궁 화력 임시 올림(정예를 못 잡아 바깥 땅에서 멈춰 보였다). 밸런스 때 다시
    if(mage && red && !s.combo)mult*=T.jobs.wizard.redHit;   // v2.26e 버그: 옛 비콤보 '보조타' 감산이 콤보 평타에도 걸려 있었다(안티 분석)
    if(bow && red){
      // 콤보 방식은 화약을 쓰지 않는다(늘 화약 실린 화살).
      if(s.combo)mult*=T.jobs.crossbow.powderBonus;
      else if(wet && s.powder>=T.jobs.crossbow.powderCost){s.powder-=T.jobs.crossbow.powderCost;mult*=T.jobs.crossbow.powderBonus;}
      if(twoWalkBonus(p)<1 && !boost.interval)mult*=T.jobs.crossbow.moveHit;
    }
    const hadReflux=!!(mage && !red && s.reflux);
    if(mage && !red){
      if(s.reflux)mult*=1+T.jobs.wizard.reflux;
      s.reflux=false;p.spellCombat=w.t;
    }else if(mage && wet)s.reflux=true;
    const baseRounds=((weapon.rounds||1)+(red && bow?gale:0))*(step?.volley||1);
    const rounds=red && !mage?(lv>1 && !(step && longbow)?2:1)*baseRounds:1;
    const before=h.totals.kills;
    let total=0,crit=false;
    const fbTier=frostB===K.recipes.frostBow[4][1]?1:0;
    const stTier=stake===K.recipes.stakeBow[4][1]?1:0;
    const bsTier=boneS===K.recipes.boneStaff[4][1]?1:0;
    for(const m of foes){
      for(let j=0;j<(fanHits.get(m)||rounds) && !m.dead;j++){
        if(red && bow && frostB && !m.boss)m.frostChilledUntil=Math.max(m.frostChilledUntil||0,w.t+frostB);
        const hp=m.hp,share=mult/(red && !weapon.pelletDamage?baseRounds:1)*(fanHits.has(m) && j?cfg.fanRepeat:1);
        const damage=api.tapDamage?api.tapDamage(p,w,m,share):api.damage(p,m,share);
        const hitInfo={ref:p,basicTap:true,lv};
        hit(p,w,m,damage,false,api,hitInfo,true);
        if(hitInfo.crit)crit=true;
        total+=Math.min(hp,hp-m.hp);
        if(red && bow && frostB && !m.dead)slow(m,w,frostB,sc.frostBow.slow[fbTier]);
      }
      if(red && bow && frostB && m.dead && fbTier===1 && m.frostChilledUntil>=w.t){
        s.powder=Math.min(powderMaxOf(p),s.powder+sc.frostBow.killPowder);
      }
      if(red && bow && stake && !m.dead && !m.boss){
        shove(h,m,dx,dy,sc.stakeBow.push[stTier],w.t,C.chainDepth);
      }
      if(step?.push && !m.dead && !m.boss)shove(h,m,dx,dy,step.push,w.t,C.chainDepth);
      if(!red && mage && boneS && !m.dead){
        spellSlow(m,w,sc.boneStaff.dur[bsTier],sc.boneStaff.slow[bsTier]);
        const d=distance(m,center)||1;shove(h,m,(m.x-center.x)/d,(m.y-center.y)/d,sc.boneStaff.push[bsTier],w.t,C.chainDepth);
      }else if(!red && lv>=2 && !m.dead){
        if(mage)spellSlow(m,w,cfg.slowTime,cfg.slow);
        else {const d=distance(m,p)||1;shove(h,m,(m.x-p.x)/d,(m.y-p.y)/d,cfg.push,w.t,C.chainDepth);}
      }
    }
    if(windBuff?.fragment && foes.length)for(const m of targets(h,foes[0],windBuff.r,T.cap)){
      const sh=spellHit(p,w,m,windBuff.fragment*(window.GAME?.spiWheelMult?.(p)||1),api);
      total+=sh.dealt;if(sh.crit)crit=true;
    }
    const chained=[];
    if(!red && mage && featherW){
      let anchor=foes.at(-1)||p;
      const seen=[...foes];
      for(let c=0;c<featherW;c++){
        const hop=targets(h,anchor,(anchor===p?sc.featherWand.reach:sc.featherWand.jump)*scale,1,true,seen)[0]
          || targets(h,p,sc.featherWand.reach*scale,1,true,seen)[0];
        if(!hop)break;
        chained.push([anchor,hop]);seen.push(hop);anchor=hop;
      }
      for(const [,cm] of chained){
        const hp0=cm.hp,share=mult*sc.featherWand.chainShare;
        const dmg=api.tapDamage?api.tapDamage(p,w,cm,share):api.damage(p,cm,share);
        const info={ref:p,basicTap:true,lv};
        hit(p,w,cm,dmg,false,api,info,true);
        if(info.crit)crit=true;
        total+=Math.min(hp0,Math.max(0,hp0-cm.hp));
      }
      if(featherW===K.recipes.featherWand[4][1]){
        s.featherCasts=(s.featherCasts||0)+1;
        if(s.featherCasts%sc.featherWand.boltEvery===0){
          const boltTarget=(foes[0] && !foes[0].dead && foes[0]) || chained.find(([,m])=>!m.dead)?.[1] || targets(h,p,sc.featherWand.reach*scale,1,true)[0];
          if(boltTarget && !boltTarget.dead){
            const sh=spellHit(p,w,boltTarget,sc.featherWand.boltDamage*(s.fever>w.t?T.feverPower:1),api,'stormWand');
            total+=sh.dealt;if(sh.crit)crit=true;
            stun(boltTarget,w,sc.featherWand.boltStun,api);
            twoFx(w,h,boltTarget,'lightning_strike',3,.34,0,1.25);
            spellFx(h,w,boltTarget,.9,sc.featherWand.color,null,true);
          }
        }
      }
      if(chained.length)spellFx(h,w,p,0,'#8BE9FD',[chained[0][0],...chained.map(([,m])=>m)].map(o=>({x:o.x,y:o.y})));
      if(foes.length || chained.length)gearCall(p,w,'featherWand');
    }
    if(bow && gale){
      p.galeBoostUntil=w.t+sc.galeScatter.dur[galeTier];p.galeBoostMove=sc.galeScatter.move[galeTier];
      specialRing(h,w,p,1.15,sc.galeScatter.color,.28);
      if(red)twoFx(w,h,p,'bolt_fan',lv,cfg.life+.06,0,1.05,angle);
      gearCall(p,w,'galeScatter');
    }
    if(red && bow && stake && foes.length){
      const endTarget=foes.at(-1);
      if(stTier===1){
        for(const o of targets(h,endTarget,sc.stakeBow.shockRadius,T.cap)){
          const sh=spellHit(p,w,o,sc.stakeBow.shockDamage*(s.fever>w.t?T.feverPower:1),api);
          total+=sh.dealt;if(sh.crit)crit=true;
        }
        twoFx(w,h,endTarget,'shock_ring',Math.max(2,lv),.32,0,1.2);
        specialRing(h,w,endTarget,sc.stakeBow.shockRadius,sc.stakeBow.color,.34);
      }else specialRing(h,w,endTarget,.9,sc.stakeBow.color,.26);
      gearCall(p,w,'stakeBow');
    }
    if(red && bow && frostB && foes.length){
      twoFx(w,h,foes[0],'frost_nova',lv,.28,0,.85);
      specialRing(h,w,foes[0],sc.frostBow.ringRadius,sc.frostBow.color,.28);
      gearCall(p,w,'frostBow');
    }
    if(!red && mage && boneS){
      twoFx(w,h,center,'frost_nova',Math.max(2,lv),cfg.life+.1,0,Math.max(.9,radius*.62));
      specialRing(h,w,center,radius,sc.boneStaff.color,.34);
      if(foes.length)gearCall(p,w,'boneStaff');
    }
    if(!red && mage && sinewB){
      const sbTier=sinewB===K.recipes.sinewBook[4][1]?1:0,vortexR=radius*(sbTier===1?sc.sinewBook.awakenScale:1.05);
      for(const m of targets(h,center,vortexR,cfg.blueCap)){
        if(!m.boss && !m.dead){
          const d=distance(m,center)||1,f=Math.min(1,sc.sinewBook.pull/d);
          move(m,(center.x-m.x)*f,(center.y-m.y)*f,h.open);index(h,m);
        }
      }
      creditSinewKills(p,w,h,h.totals.kills-before);
      const sz=s.sinewZones ||= [];
      if(sz.length>=sc.sinewBook.zoneCap)sz.shift();
      sz.push({arena:h,x:center.x,y:center.y,r:vortexR,tier:sbTier,damage:sc.sinewBook.tickDamage*(1+(hadReflux?T.jobs.wizard.reflux:0)),left:sinewB,next:w.t+sc.sinewBook.tickEvery});
      specialRing(h,w,center,vortexR,sc.sinewBook.color,.38);
      gearCall(p,w,'sinewBook');
    }
    if(step?.splash && foes[0]){
      // 마법사 4타: 맞은 자리에서 작은 파동이 한 번 더 퍼진다.
      for(const o of targets(h,foes[0],step.splash.r*scale,cfg.blueCap,true,[foes[0]])){const sh=spellHit(p,w,o,mult*step.splash.damage,api);total+=sh.dealt;if(sh.crit)crit=true;}
      twoFx(w,h,foes[0],'pulse_ring',1,cfg.life+.08,0,Math.max(.8,step.splash.r*.6));
    }
    if(red && step && pedActor(p))pedStep(p,w,h,s,step,foes,mult);   // v2.45b 2타 약병·3타 약화·4타 약재 눈금
    if(reinforce)boneSkill(p,w,h,T.jobs.mage.reinforce,false,api,aim);
    else if(red && boneActor(p))boneStep(p,w,h,step || CB.mage.steps[0],foes,api);
    if(foes.length && boost.leech && red)p.hp=Math.min(p.maxhp,p.hp+boost.leech);
    const numAnchor=foes[0]||chained[0]?.[1]||center;
    if(total)emit(h,{type:'number',x:numAnchor.x,y:numAnchor.y,value:Math.round(total),crit});
    const hitCount=foes.length+chained.length;
    h.totals.swings++;h.totals.hits+=hitCount;if(hitCount>1)h.totals.multi++;
    feed(p,w,h.totals.kills-before);
    if(h.cave)HordeCave.ignite(w,p);
    emit(h,{type:'twoBasic',color});
    const effects=h.twoEffects ||= [];
    function flash(name,at,delay=0,turn=angle,size=1,from=null){
      while(effects.filter(e=>e.basic).length>=cfg.maxFx)effects.splice(effects.findIndex(e=>e.basic),1);
      twoFx(w,h,at,name,lv,cfg.life-delay,delay,size,turn);
      Object.assign(effects.at(-1),{basic:true,white:red,flip:delay>0,kind,tint:step && longbow && CB.stepFx[s.comboStep].color,from:from && {x:from.x,y:from.y}});
    }
    const at=step && longbow?{x:p.x+dx*radius,y:p.y+dy*radius}:red && !knight && foes.length?foes[0]:red?{x:p.x+dx*.6,y:p.y+dy*.6}:center;
    if(!red && bow){
      for(let n=0;n<fanCount;n++){
        const direction=angle+(n/(fanCount-1)-.5)*coneArc*Math.PI/180;
        const end={x:p.x+radius*Math.cos(direction),y:p.y+radius*Math.sin(direction)};
        flash('bolt_single',end,0,direction,cfg.shotLength,p);
      }
      if(lv===3 && foes.length)flash('bolt_pop',foes[0]);
    }else{
      const projectile=red && !knight,shape=mage && red && lv===3?'bolt_pierce':weapon[color];
      if(!red && mage && kind==='stormWand')flash('pulse_ring',at,0,angle,radius);
      const sf=step && knight && CB.stepFx[s.comboStep||0];
      if(sf){
        // 콤보 타수별 궤적: 크기·색·방향이 타수마다 다르다.
        const spot=sf.forward?{x:p.x+dx*radius*sf.forward,y:p.y+dy*radius*sf.forward}:at;
        flash(shape,spot,0,angle,sf.size);Object.assign(effects.at(-1),{combo:s.comboStep||0,flip:!!sf.flip,wide:sf.wide});
        if(sf.echo){flash(shape,spot,cfg.strikeDelay,angle,sf.size*sf.echo);Object.assign(effects.at(-1),{combo:s.comboStep||0,flip:false});}
      }else if(step?.cone){twoFx(w,h,{x:p.x+dx*.9,y:p.y+dy*.9},shape,2,cfg.life+.06,0,Math.max(1,radius*.42),angle);effects.at(-1).aimed=2.356;}
      else flash(shape,at,0,angle,red?(step?.size||1):radius,projectile?p:null);
      if(red && rounds>1){
        for(let n=1;n<Math.min(rounds,cfg.maxFx);n++)flash(shape,at,cfg.strikeDelay*n/Math.max(1,rounds-1),angle,1,projectile?p:null);
      }else if(!red && knight && lv===3)flash(shape,at,cfg.strikeDelay,angle,radius);
      if(red && knight && lv===3){
        const end={x:p.x+dx*radius,y:p.y+dy*radius};
        flash('sword_wave',end,2*cfg.strikeDelay,angle,1,at);
      }
      if(mage && red && lv===2 && foes[1])flash('orb_shot',foes[1],cfg.strikeDelay,angle,1,foes[0]);
      if(mage && red && lv===3 && foes.length)flash('hit_spark',foes.at(-1),cfg.strikeDelay);
      if(mage && !red && lv===3)for(const [n,m] of foes.slice(0,3).entries())flash('chain_arc',m,cfg.strikeDelay,angle,1,n?foes[n-1]:center);
      for(const [fromNode,cm] of chained)flash('chain_arc',cm,cfg.strikeDelay,angle,1.05,fromNode);
    }
    s.lastBasic={dry:!wet,color,level:lv,kind,radius,targets:hitCount,chained:chained.length,rounds,fanCount:!red && bow?fanCount:0};
    if(step && knight)for(const m of foes.slice(0,Math.min(hitCount,CB.sparkCap)))sheetFx(w,h,m,'fx_hit_spark');
    if(step){s.lastBasic.step=s.comboStep||0;s.lastBasic.combo=s.comboN;s.notice='⚔ '+step.name+' · 콤보 '+s.comboN;s.flash=w.t+T.beat;}
  }
  // v2.10a 콤보 마무리: 지금까지 친 기본 공격 수(0~4)에 따라 다른 특수 공격. 콤보를 다 쓰고 파랑 휠을 채운다.
  function comboFinish(p,w,h,s,manual,api){
    // 1+1은 없다(형 결정 2026-12-12): 기본 공격이 minFinish번 못 미치면 0+1 견제기로 나간다.
    const raw=Math.min(CB.max,s.comboN||0),n=raw<CB.minFinish?0:raw,k=CB[p.cls].finishers[n];
    s.comboN=0;s.comboLoop=0;s.comboAt=w.t;
    const aimed=targets(h,p,k.lanes?k.r*twoArea(s,w):T.seek,1,true)[0];
    const angle=aimed?Math.atan2(aimed.y-p.y,aimed.x-p.x):Math.atan2(p.aimY||0,p.aimX??1);
    const dx=Math.cos(angle),dy=Math.sin(angle);
    p.aimX=dx;p.aimY=dy;p.face=dx-dy>=0?1:-1;
    p.attackT=p.attackDur=CB.finishLife[n];p.lastSwing=w.t;p.comboAct=k.acts?.[p.fieldWeapon|0]||k.act; // acts: 원거리 무기 번호별 마무리 동작 그림
    const radius=k.r*twoArea(s,w)*(buff(p,w).reach||1);
    let center={x:p.x,y:p.y};
    if(k.offset)center={x:p.x+dx*k.offset,y:p.y+dy*k.offset};
    // 원거리 마무리: 겨눈 적이 사거리 안이면 그 자리, 아니면 앞쪽 끝에 떨어진다.
    if(k.far)center=aimed && distance(aimed,p)<=k.far?{x:aimed.x,y:aimed.y}:{x:p.x+dx*k.far,y:p.y+dy*k.far};
    const outer=k.lanes?Math.max(...k.lanes.map(Math.abs)):0;
    let found=targets(h,center,k.width?Math.hypot(radius,outer+k.width/2):radius,Infinity,true);
    if(k.arc)found=found.filter(m=>(m.x-p.x)*dx+(m.y-p.y)*dy>=distance(m,p)*Math.cos(k.arc*Math.PI/360));
    if(k.width)found=found.filter(m=>{
      const x=m.x-p.x,y=m.y-p.y,along=x*dx+y*dy;
      const side=y*dx-x*dy;
      return along>=0 && along<=radius && (k.lanes?k.lanes.some(lane=>Math.abs(side-lane)<=k.width/2):Math.abs(side)<=k.width/2);
    });
    found=k.cap===1 && aimed && found.includes(aimed)?[aimed]:found.slice(0,k.cap);
    const links=[];
    if(k.chain){
      // 연쇄: 가장 가까운 적에서 시작해 옆 적으로 건너뛴다.
      const first=aimed && distance(aimed,p)<=radius?aimed:found[0];found=[];
      for(let node=first,prev=p;node && found.length<k.chain;){
        found.push(node);links.push([prev,node]);prev=node;node=targets(h,prev,k.jump,1,true,found)[0];
      }
    }
    if(k.pull)for(const m of found)if(!m.boss && !m.dead){
      const d=distance(m,center)||1,f=Math.min(1,k.pull/d);move(m,(center.x-m.x)*f,(center.y-m.y)*f,h.open);index(h,m);
    }
    if(k.linePull)for(const m of found)if(!m.boss){
      const side=(m.y-p.y)*dx-(m.x-p.x)*dy,shift=Math.sign(side)*Math.min(Math.abs(side),k.linePull);
      move(m,dy*shift,-dx*shift,h.open);index(h,m);
    }
    const from={x:p.x,y:p.y};
    // v2.26e 버그: 자동 전투 석궁의 후퇴 산탄 뒷걸음질이 정예를 귀환선(8칸) 밖으로 끌어내 피를 다 채워 줬다 → 자동일 땐 제자리에서 쏜다
    if(k.retreat && (manual || p.cls!=='crossbow')){move(p,-dx*k.retreat-dy*(k.side||0),-dy*k.retreat+dx*(k.side||0),h.open);p[w.horde?'destination':'moveTo']=null;}
    if(k.dash){move(p,dx*radius,dy*radius,h.open);p[w.horde?'destination':'moveTo']=null;}
    const before=h.totals.kills,mult=k.damage*(s.fever>w.t?T.feverPower:1)*(T.jobs[p.cls].damage?CB.rangedFinish:1)*(p.cls==='crossbow'?T.jobs.crossbow.boost??1:1);   // v2.26h 안티 검토 7: 임시 석궁 화력이 마무리기에도
    let total=0,crit=false;
    for(const m of found){
      for(let shot=0;shot<(k.volley||1) && !m.dead;shot++){
        const sh=spellHit(p,w,m,mult/(k.volley||1),api);
        total+=sh.dealt;if(sh.crit)crit=true;
      }
      if(m.dead)continue;
      if(k.stun)stun(m,w,k.stun,api);
      if(k.slow)spellSlow(m,w,k.slow[0],k.slow[1]);
      if(k.push && !m.boss){
        // 돌진은 길 옆으로, 나머지는 중심에서 바깥으로 민다.
        let px=m.x-center.x,py=m.y-center.y;
        if(k.dash){const side=(m.x-from.x)*dy-(m.y-from.y)*dx>=0?1:-1;px=dy*side;py=-dx*side;}
        const d=Math.hypot(px,py)||1;shove(h,m,px/d,py/d,k.push,w.t,C.chainDepth);
      }
    }
    const anchor=found[0]||center;
    if(total)emit(h,{type:'number',x:anchor.x,y:anchor.y,value:Math.round(total),crit});
    h.totals.swings++;h.totals.hits+=found.length;if(found.length>1)h.totals.multi++;
    feed(p,w,h.totals.kills-before);
    if(h.cave)HordeCave.ignite(w,p);
    emit(h,{type:'twoBasic',color:'blue'});
    const fxAt=k.dash?{x:(from.x+p.x)/2,y:(from.y+p.y)/2}:k.offsetFx?{x:p.x+dx*k.offsetFx,y:p.y+dy*k.offsetFx}:k.aimFx?{x:from.x+dx*.9,y:from.y+dy*.9}:(k.cap===1 || k.chain) && found[0]?found[0]:center;
    if(links.length)spellFx(h,w,p,0,T.colors[(k.tone||1)-1],[links[0][0],...links.map(([,m])=>m)].map(o=>({x:o.x,y:o.y})));
    if(k.lanes)for(const lane of k.lanes){
      const start={x:from.x-dy*lane,y:from.y+dx*lane},end={x:start.x+dx*radius,y:start.y+dy*radius};
      for(let i=0;i<(k.volley||1);i++){
        twoFx(w,h,end,k.fx[0],k.tone,T.basic.life,i*T.basic.strikeDelay,1,angle);
        Object.assign(h.twoEffects.at(-1),{basic:true,kind:p.gear?.weapon?.kind,from:start});
      }
    }else for(const [i,name] of k.fx.entries())
      {twoFx(w,h,fxAt,name,k.tone||1,T.visual.life,i*T.visual.delay,Math.max(1,radius*T.visual.areaSize),angle);if(name==='dash_streak')h.twoEffects.at(-1).wide=CB.dashWide;if(k.aimFx)h.twoEffects.at(-1).aimed=k.aimFx;}
    for(const m of found.slice(0,CB.sparkCap))sheetFx(w,h,m,'fx_hit_spark');
    if(k.crack)sheetFx(w,h,center,'fx_ground_crack');
    const gain=CB.blueGain[n];
    if(gain){
      const stage0=twoStage(s,'blue');
      if(manual || !s.blueLocked && s.blue<=CB.bluePer)s.blue=Math.min(manual?cellsOf(s,'blue'):CB.bluePer,s.blue+gain);
      if(manual && s.blue>CB.bluePer)s.blueLocked=true;
      const stage=twoStage(s,'blue');
      if(stage>stage0 && p===w.localActor){
        s.blueFlash=w.t+T.visual.lapFlash;
        emit(h,{type:'twoLap',level:stage},true);
        twoFx(w,h,p,T.rings[stage-1],stage);
      }
    }
    if(boneActor(p))boneSkill(p,w,h,k,false,api,aimed);   // v2.35b 마무리기 = 증원 + 군단 명령
    if(pedActor(p))pedFinish(p,w,h,s,k,center);   // v2.45b 장판·향로 회복
    s.notice='💥 '+k.name+(n?' · '+n+'+1':'');s.flash=w.t+T.beat;
    if(p===w.localActor){
      if(k.shake && T.visual.shake)emit(h,{type:'twoShake',level:k.shake});
      if(manual && n>=3)emit(h,{type:'twoVibrate',level:n-2},true);
      if(k.stop && T.visual.slow)s.slowUntil=w.t+T.visual.slowTime*T.visual.slowScale;
    }
    s.lastBasic={dry:false,color:'blue',level:1,kind:p.gear?.weapon?.kind,radius,targets:found.length,chained:0,rounds:k.volley||1,fanCount:0,finisher:n};
    s.lastFinisher={n,name:k.name,targets:found.length,gain,at:w.t};
  }
  function twoFx(w,h,at,name,level,life=T.visual.life,delay=0,size=1,angle=0){
    const effects=h.twoEffects ||= [];
    while(effects.length>=T.visual.cap)effects.shift();
    effects.push({name,x:at.x,y:at.y,level,start:w.t+delay,life,size,angle});
  }
  function sheetFx(w,h,at,name){twoFx(w,h,at,name,1,CB.sheets[name][4]);h.twoEffects.at(-1).sheet=true;}
  function allyFlash(w,h,at,name){
    h.allyFlashes=(h.allyFlashes||[]).filter(t=>w.t-t<T.visual.allyWindow);
    if(h.allyFlashes.length>=T.visual.allyCap)return;
    h.allyFlashes.push(w.t);twoFx(w,h,at,name,1,T.visual.life,0,T.visual.allySize);
  }
  // Guild members have a red pocket and use the owner's blue cart reserve.
  const escortLaps=new WeakMap();
  function escortBuff(a,w){const s=escortLaps.get(a);return s?.until>w.t && T.skills[s.cls].red[0] || {};}
  function escortAbsorb(a,w,amount){
    const state=escortLaps.get(a),skill=escortBuff(a,w);
    if(!skill.cost || !state.mp)return amount;
    const cost=W.shield.cost*skill.cost,absorbed=Math.min(amount*W.shield.share,state.mp/cost);
    state.mp-=absorbed*cost;
    return amount-absorbed;
  }
  function escortTick(a,owner,w,cls,reach,strike){
    const h=w.fieldHorde;
    if(!twoActive(owner,w) || !h || a.hp<=0){escortLaps.delete(a);return;}
    let s=escortLaps.get(a);
    if(!s || s.h!==h){s={h,cls,red:0,blue:0,next:w.t,cool:w.t+T.coolDelay,mp:T.jobs.crossbow.powderMax};escortLaps.set(a,s);}
    if(w.t<s.next)return;
    s.next=w.t+T.autoGap;
    const k=T.skills[cls],foes=targets(h,a,reach,T.cap,true);
    if(!foes.length){
      if(w.t>=s.cool){s.red=Math.max(0,s.red-1);s.blue=Math.max(0,s.blue-1);s.cool+=T.coolEvery;}
      return;
    }
    s.cool=w.t+T.coolDelay;
    const reserve=owner.cauldron?.cartReserve;
    const crowded=targets(h,a,T.bigRadius,T.autoClose).length>=T.autoClose;
    const red=a.hp<=a.max*T.autoHealth || crowded;
    const skill=k.blue[0],angle=Math.atan2(foes[0].y-a.y,foes[0].x-a.x);
    const victims=targets(h,a,skill.r,Infinity,true).filter(m=>!skill.arc ||
      (m.x-a.x)*Math.cos(angle)+(m.y-a.y)*Math.sin(angle)>=distance(a,m)*Math.cos(skill.arc*Math.PI/360)).slice(0,skill.cap||T.cap);
    const color=red && (s.red===T.perLevel || a.escortRed>0) && (!s.lastRed || victims.length<T.autoTargets)?'red':'blue';
    s.lastRed=color==='red';
    if(s[color]<T.perLevel){
      const isRed=color==='red';
      if(isRed?a.escortRed<=0:!(reserve?.blue>0))return;
      const full=isRed?a.hp>=a.max:cls!=='wizard' && s.mp>=T.jobs.crossbow.powderMax;
      if(isRed){if(!full)a.escortRed--;a.hp=Math.min(a.max,a.hp+T.jobs[cls].redHeal);}
      else{if(!full)reserve.blue--;s.mp=Math.min(T.jobs.crossbow.powderMax,s.mp+T.jobs[cls].blueMana);}
      s[color]=Math.min(T.perLevel,s[color]+T.gain);
    }
    if(s[color]!==T.perLevel || (color==='red'?!red:victims.length<T.autoTargets))return;
    s[color]=0;
    if(color==='red'){
      s.until=w.t+T.duration[0];a.hp=Math.min(a.max,a.hp+T.heal[0]);
      s.mp=Math.min(T.jobs.crossbow.powderMax,s.mp+(k.red[0].resource||0));
      if(k.red[0].push)for(const m of targets(h,a,k.red[0].r,T.cap)){
        const d=distance(a,m)||1;shove(h,m,(m.x-a.x)/d,(m.y-a.y)/d,k.red[0].push,w.t,C.chainDepth);
      }
    }else for(const m of victims){
      strike(m,skill.damage);
      if(skill.push && !m.dead){const d=distance(a,m)||1;shove(h,m,(m.x-a.x)/d,(m.y-a.y)/d,skill.push,w.t,C.chainDepth);}
      if(skill.slow)slow(m,w,skill.time,skill.slow);
    }
    allyFlash(w,h,a,k[color][0].fx[0]);
  }
  function twoLong(p,w,color,api,manual=true){
    const s=twoState(p,w),lv=twoStage(s,color),h=w.horde||w.fieldHorde;
    if(!lv || !manual && (lv!==1 || s[color+'Locked']))return;
    const skill=twoSkill(p,color,lv),red=color==='red';
    s[color+'HeatLevel']=basicLevel(s,color,w);s[color+'HeatUntil']=w.t+T.afterglow;
    s[color]=0;s[color+'Locked']=false;s.history=[];if(s.pending===color)s.pending=null;
    (p.twoUses ||= [0,0,0])[lv-1]++;
    let center={x:p.x,y:p.y};
    const aimed=targets(h,p,T.seek,1,true)[0];
    const angle=aimed?Math.atan2(aimed.y-p.y,aimed.x-p.x):Math.atan2(p.aimY||0,p.aimX??1);
    const dx=Math.cos(angle),dy=Math.sin(angle);
    if(red){
      s.buffLevel=lv;s.buffUntil=w.t+(skill.duration??T.duration[lv-1]);
      p.hp=Math.min(p.maxhp,p.hp+(skill.heal??T.heal[lv-1]));
      if(bowActor(p))s.powder=Math.min(powderMaxOf(p),s.powder+skill.resource);
      if(spellActor(p) || boneActor(p))p.mp=skill.full?p.maxmp:Math.min(p.maxmp,p.mp+skill.resource);
      if(skill.taunt){   // 광역 도발: 반경 안 몹이 이 사람을 노림(무리째 쫓아옴)
        p.tauntingUntil=w.t+skill.tauntTime;
        for(const m of targets(h,p,skill.taunt,Infinity)){
          const group=h.groups?.[m.packId];
          if(group){group.state='chase';group.tauntUntil=p.tauntingUntil;}
          m.tauntBy=m.followId=p.id;m.tauntUntil=p.tauntingUntil;m.flee=0;
        }
        floorRing(w,p,skill.taunt);
      }
      if(skill.push || skill.stun && !skill.reflect){
        for(const m of targets(h,p,skill.r,T.cap)){
          if(skill.stun)stun(m,w,skill.stun,api);
          if(skill.push){const d=distance(m,p)||1;shove(h,m,(m.x-p.x)/d,(m.y-p.y)/d,skill.push,w.t,C.chainDepth);}
        }
      }
    }else{
      const radius=skill.r*twoArea(s,w);
      if(((T.jobs[p.cls].wheelJob||p.cls)==='crossbow' || boneActor(p)) && skill.offset)center={x:p.x+dx*skill.offset,y:p.y+dy*skill.offset};
      if((T.jobs[p.cls].wheelJob||p.cls)==='crossbow' && lv===3){const at=cluster(h,p,T.seek)||p;center={x:at.x,y:at.y};}
      let found=targets(h,center,skill.width?Math.hypot(radius,skill.width/2):radius,Infinity,true);
      if(skill.arc)found=found.filter(m=>(m.x-p.x)*dx+(m.y-p.y)*dy>=distance(m,p)*Math.cos(skill.arc*Math.PI/360));
      if(skill.width)found=found.filter(m=>{
        const x=m.x-p.x,y=m.y-p.y,along=x*dx+y*dy;
        return along>=0 && along<=radius && Math.abs(x*dy-y*dx)<=skill.width/2;
      });
      found=found.slice(0,skill.cap||T.cap);
      if(skill.width){
        move(p,dx*radius,dy*radius,h.open);center={x:p.x,y:p.y};
        found=found.filter(m=>(m.x-p.x)*dx+(m.y-p.y)*dy<=1e-8);
      }
      const melee=p.cls==='knight' || pedActor(p);
      if(melee && skill.offset)center={x:p.x+dx*skill.offset,y:p.y+dy*skill.offset};
      for(const m of found){
        const d=distance(m,center)||1;
        if(!m.boss && (skill.width || skill.pull || melee && skill.offset)){
          const f=skill.pull?Math.min(1,skill.pull/d):1;
          move(m,(center.x-m.x)*f,(center.y-m.y)*f,h.open);index(h,m);
        }
        if(skill.delay)stun(m,w,skill.delay,api);
      }
      const action={arena:h,center,skill,found,level:lv,radius,left:skill.count||1,next:w.t+(skill.delay||0)};
      (s.impacts ||= []).push(action);
      advanceTwo(p,w,h,s,api);
      if(skill.resource)p.mp=Math.min(p.maxmp,p.mp+skill.resource);
    }
    if(boneActor(p))boneSkill(p,w,h,skill,red,api);   // v2.35b 바퀴 기술
    if(pedActor(p))pedSkill(p,w,h,s,skill,red,center);   // v2.45b
    const ally=p!==w.localActor;
    if(ally){allyFlash(w,h,center,skill.fx[0]);return;}
    if(manual)emit(h,{type:'twoVibrate',level:lv},true);
    for(const [i,name] of skill.fx.entries()){
      if(skill.delay && name==='arcane_nova')continue;
      twoFx(w,h,center,name,lv,T.visual.life,i*T.visual.delay,lv===3 && skill.r?skill.r*T.visual.largeAreaSize:red?1:Math.max(1,skill.r*T.visual.areaSize),angle);
    }
    twoSuccess(p,w,s,skill.name);
      if(lv>=2 && T.visual.shake)emit(h,{type:'twoShake',level:lv});
      if(lv===3){s.title=skill.name;s.titleUntil=w.t+T.visual.title;s.edgeUntil=w.t+T.visual.flash;
        if(T.visual.slow)s.slowUntil=w.t+T.visual.slowTime*T.visual.slowScale;}
  }
  function advanceTwo(p,w,h,s,api){
    if(pedActor(p))pedTick(p,w,h,s,api);
    const wheelMult=window.GAME?.spiWheelMult?window.GAME.spiWheelMult(p):1;
    for(const a of s.impacts||[]){
      if(a.arena!==h){a.left=0;continue;}
      while(a.left && a.next<=w.t+1e-8){
        const k=a.skill;
        let waveTotal=0,waveCrit=false;
        for(const m of a.found){
          if(m.dead || combatMember(h,m.id)!==m || (k.count && distance(m,a.center)>a.radius))continue;
          const sh=spellHit(p,w,m,k.damage*(s.fever>w.t?T.feverPower:1)*wheelMult*(p.cls==='crossbow'?T.jobs.crossbow.boost??1:1),api);   // v2.26h 안티 검토 7: 필살기에도
          waveTotal+=sh.dealt;if(sh.crit)waveCrit=true;
          if(k.stun || k.lastStun && a.left===1)stun(m,w,k.stun||k.lastStun,api);
          if(k.slow)slow(m,w,k.time,k.slow);
          if(k.push && !m.dead){const d=distance(m,a.center)||1;shove(h,m,(m.x-a.center.x)/d,(m.y-a.center.y)/d,k.push,w.t,C.chainDepth);}
        }
        if(waveTotal)emit(h,{type:'number',x:a.center.x,y:a.center.y,value:Math.round(waveTotal),crit:waveCrit});
        if(k.count && a.left<k.count || k.delay){
          const name=k.delay?'arcane_nova':k.lastStun?'arrow_rain':k.stun?'lightning_strike':'blast_yellow';
          twoFx(w,h,a.center,name,a.level,T.visual.tap,0,Math.max(1,a.radius*(a.level===3?T.visual.largeAreaSize:T.visual.areaSize)));
        }
        if(k.zone){
          const zones=s.zones ||= [];
          if(zones.length>=T.zoneCap)zones.shift();
          zones.push({arena:h,at:a.center,r:a.radius,damage:k.dot,cap:k.cap||T.cap,hitIds:new Set(a.found.map(m=>m.id)),left:k.zone,next:a.next+T.zoneTick});
        }
        a.left--;a.next+=k.gap||0;
      }
    }
    if(s.impacts?.length)s.impacts=s.impacts.filter(a=>a.left);
    for(const z of s.zones||[])while(z.left && z.next<=w.t+1e-8){
      if(z.arena!==h){z.left=0;break;}
      let zoneTotal=0,zoneCrit=false;
      for(const m of targets(h,z.at,z.r,z.cap)){
        if(!z.hitIds.has(m.id) && z.hitIds.size>=z.cap)continue;
        z.hitIds.add(m.id);
        const sh=spellHit(p,w,m,z.damage*(s.fever>w.t?T.feverPower:1)*wheelMult,api);
        zoneTotal+=sh.dealt;if(sh.crit)zoneCrit=true;
      }
      if(zoneTotal)emit(h,{type:'number',x:z.at.x,y:z.at.y,value:Math.round(zoneTotal),crit:zoneCrit});
      twoFx(w,h,z.at,'rune_circle',3);z.left--;z.next+=T.zoneTick;
    }
    if(s.zones?.length)s.zones=s.zones.filter(z=>z.left);
    for(const z of s.sinewZones||[])while(z.left && z.next<=w.t+1e-8){
      if(z.arena!==h){z.left=0;break;}
      const rule=K.specialCombat.sinewBook,beforeKills=h.totals.kills;
      let zoneTotal=0,zoneCrit=false;
      for(const m of targets(h,z,z.r,T.basic.blueCap)){
        if(!m.boss && !m.dead){
          const d=distance(m,z)||1,f=Math.min(1,rule.tickPull/d);
          move(m,(z.x-m.x)*f,(z.y-m.y)*f,h.open);index(h,m);
        }
        const sh=spellHit(p,w,m,z.damage*(s.fever>w.t?T.feverPower:1)*wheelMult,api,'vortexBook');
        zoneTotal+=sh.dealt;if(sh.crit)zoneCrit=true;
        if(!m.dead)spellSlow(m,w,rule.tickEvery,rule.slow);
      }
      creditSinewKills(p,w,h,h.totals.kills-beforeKills);
      if(zoneTotal)emit(h,{type:'number',x:z.x,y:z.y,value:Math.round(zoneTotal),crit:zoneCrit});
      twoFx(w,h,z,'slash_vortex',z.tier===1?3:2,.32,0,Math.max(.85,z.r*.55));
      specialRing(h,w,z,z.r,rule.color,.34);
      z.left--;z.next+=rule.tickEvery;
    }
    if(s.sinewZones?.length)s.sinewZones=s.sinewZones.filter(z=>z.left);
  }
  function twoHeld(p,w,s,color,api){
    const ready=twoStage(s,color);
    if(ready){twoLong(p,w,color,api);return;}
    if(w.t+1e-8>=s.next)twoTap(p,w,color,true,api);else s.pending=color;
    s.notice=s.combo && color==='blue'?'마무리로 '+CB.bluePer+'칸 채우면 ▲':'10번 채우면 ▲';s.flash=w.t+T.beat;
  }
  function twoPress(p,w,a,api){
    const color=a.color;
    if(!twoActive(p,w)||p!==w.localActor||p.hp<=0||!['red','blue'].includes(color)) return false;
    const s=twoState(p,w);
    s.autoAt=w.t+T.autoGap;s.longAt=w.t+T.manualGrace;
    if(a.phase==='potion')return twoPotion(p,w,s);
    if(a.phase==='down'){
      if(!s.holds[color])s.holds[color]={fired:false};
      return true;
    }
    if(a.phase==='orb' || a.phase==='swipe' || a.phase==='held'){
      const hold=s.holds[color];
      if(a.phase!=='orb' && (!hold || hold.fired))return false;
      if(a.phase!=='held' && !twoStage(s,color))return false;
      if(hold)hold.fired=true;
      twoHeld(p,w,s,color,api);return true;
    }
    if(a.phase==='cancel'){delete s.holds[color];return true;}
    if(a.phase==='up'){
      const hold=s.holds[color];delete s.holds[color];
      if(!hold || hold.fired)return false;

    }else if(a.phase!=='tap')return false;
    // 연타는 실제 입력 시각으로 센다. 병 소비는 공용 간격을 따른다.
    const taps=s.rapid[color]=s.rapid[color].filter(at=>w.t-at<=T.rapidWindow);
    taps.push(w.t);if(taps.length>=T.rapidCount || s[color+'Rapid']>w.t)s[color+'Rapid']=w.t+T.rapidLife;
    s.autoAt=w.t+T.autoGap;s.longAt=w.t+T.manualGrace;
    if(w.t+1e-8<s.next)s.pending=color;
    else {s.pending=null;twoTap(p,w,color,true,api);}
    return true;
  }
  function twoTick(p,w,api){
    const s=twoState(p,w);
    p.rageUntil=p.stk=p.stStage=p.streak=p.plantT=0;p.manual=false;p.focusId=p.target=null;p._chainNext=false;
    const h=w.horde||w.fieldHorde,k=buff(p,w);
    if(w.horde)h.twoApi=api;
    if(s.drawShot){
      const shot=s.drawShot;
      if(shot.arena===h && s.combo && w.t<shot.at)return;
      delete s.drawShot;
      if(shot.arena===h && s.combo)comboFinish(p,w,h,s,shot.manual,api);
    }
    advanceTwo(p,w,h,s,api);
    if(k.slow)for(const m of targets(h,p,k.r,T.cap))spellSlow(m,w,T.gap,k.slow);
    if(p.hp<=p.maxhp*T.orangeHealth && p.inv.orange>0 && !(s.orangeAt>w.t)){
      const orangeBonus=window.GAME?.vitPotBonus?window.GAME.vitPotBonus('orange',p):0;
      p.inv.orange--;p.potsUsed++;p.hp=Math.min(p.maxhp,p.hp+(T.orangeHeal+orangeBonus)*potScale(p,w));s.orangeAt=w.t+T.orangeReady;
    }
    // 콤보는 손을 떼도 잠깐(keep초) 남고, 그 뒤 decay초에 하나씩 준다.
    if(s.combo && s.comboN>0 && w.t>=(s.comboAt||0)+CB.keep){s.comboN--;s.comboAt=w.t-CB.keep+CB.decay;}
    if(w.t>=s.cool){
      const loss=1+Math.floor((w.t-s.cool)/T.coolEvery);
      for(const color of ['red','blue']){
        const until=color+'Cool';
        let next=Math.max(s.cool,s[until]||0);
        while(s[color]>0 && next<=w.t){
          s[color]=Math.max(0,s[color]-1);next+=T.coolEvery;
          if(s[color] && s[color]%per(s,color)===0)next+=T.notchPause;
        }
        s[until]=next;
      }
      s.cool+=loss*T.coolEvery;
    }
    if(w.t+1e-8<s.next)return;
    if(s.pending){const color=s.pending;s.pending=null;twoTap(p,w,color,true,api);return;}
    if(p===w.localActor && !p.twoOptions.auto || Object.keys(s.holds).length || w.t+1e-8<s.autoAt)return;
    const route=w.horde?'destination':'moveTo';
    if((p.cls==='knight' || pedActor(p)) && p.hp<=p.maxhp*T.standHealth && s.autoStep && p[route]===s.autoStep)p[route]=null;
    const job=T.jobs[p.cls],wizard=spellActor(p);
    const range=p.cls==='archer'?T.basic.weapons.longbow.reach*rangeScale(p,w):bowActor(p) || (boneActor(p) || pedActor(p)) && T.basic.weapons[p.gear?.weapon?.kind]?T.basic.weapons[p.gear.weapon.kind].reach*rangeScale(p,w):basicRange(p,w,api),foes=targets(h,p,range,Infinity,p.cls==='archer'||bowActor(p)||wizard||boneActor(p));
    const close=targets(h,p,job.crowdRange||range,T.autoClose).length;
    const blueSkill=twoSkill(p,'blue',1);
    const blueCount=targets(h,p,blueSkill.r*twoArea(s,w),Infinity,true).filter(m=>!blueSkill.arc || !foes[0] ||
      (m.x-p.x)*(foes[0].x-p.x)+(m.y-p.y)*(foes[0].y-p.y)>=distance(m,p)*distance(foes[0],p)*Math.cos(blueSkill.arc*Math.PI/360)).length;
    const canSpend=color=>s[color]===per(s,color) && !s[color+'Locked'] && !(s.longAt>w.t) &&
      (bowActor(p)?targets(h,p,T.bowAuto[color],T.bowAuto.count,true).length>=T.bowAuto.count:color==='red'?p.hp<=p.maxhp*T.autoHealth || close>=T.autoClose:blueCount>=T.autoTargets);
    if(s.combo && p.hp<=p.maxhp*CB.autoPotion)twoPotion(p,w,s);
    function spend(color){twoLong(p,w,color,api,false);p.twoCount=(p.twoCount||0)+1;s.next=s.autoAt=w.t+T.gap/(1+(k.aspdMul||0));}
    if(canSpend('red')){spend('red');return;}
    if(canSpend('blue')){spend('blue');return;}
    const device=h.cave?.plan && CaveRooms.nearDevice(w,p);
    if(!foes.length && !device){
      if((p.cls==='knight' || pedActor(p)) && p.hp<=p.maxhp*T.standHealth && (p.inv.red || s.fever>w.t)){
        twoTap(p,w,'red',false,api);
        if(canSpend('red'))spend('red');
        return;
      }
      let goal=targets(h,p,T.seek,1,true)[0];
      // 보스전에는 들판 동선이 멈춘다. 돌진으로 탐색 반경을 벗어난 파티장의 보스를 다시 따라간다.
      const fight=!w.horde && p.autoHunt?.on && p.autoHunt.inBoss && w.fight;
      if(!goal && fight && p.autoHunt.follow===fight.owner && !fight.m.dead && visible(h,p,fight.m))goal=fight.m;
      // A diagonal corner may hide even a nearby archer target. Step to a clear
      // firing position without shooting through the obstructing tile.
      if(!goal && bowActor(p) && !p.moving && !p[route]){
        const hidden=targets(h,p,range,1)[0];
        if(hidden){
          const offsets=[[T.step,0],[-T.step,0],[0,T.step],[0,-T.step]];
          const options=offsets.map(([x,y])=>({x:p.x+x,y:p.y+y}))
            .filter(at=>h.open(at.x,at.y) && visible(h,p,at) && visible(h,at,hidden));
          options.sort((a,b)=>distance(a,hidden)-distance(b,hidden));
          if(options.length){p[route]=s.autoStep=options[0];return;}
        }
      }
      if(!goal && !h.bossBattle && h.groups && !(s.searchAt>w.t)){
        s.searchAt=w.t+T.gap;
        let best=T.seek;
        for(const m of h.byId.values())if(!m.dead && m.asleep){
          const d=distance(p,m);if(d<best){best=d;goal=m;}
        }
      }
      if((p.cls!=='knight' || p.hp>p.maxhp*T.standHealth) && goal && distance(p,goal)>range && !p.moving){
        const d=distance(p,goal),step=Math.min(T.step,d-range+T.approachMargin);
        p[route]=s.autoStep={x:p.x+(goal.x-p.x)*step/d,y:p.y+(goal.y-p.y)*step/d};
      }
      return;
    }
    const weapon=T.basic.weapons[p.gear?.weapon?.kind];
    const blueReach=(weapon?.radius || T.basic.knightRadius[0]+(weapon?.extra||0))*twoArea(s,w);
    const crowd=targets(h,p,wizard?job.crowdRange:blueReach,job.crowd||T.crowd,true).length;
    const surrounded=crowd>=(job.crowd||T.crowd);
    let color=surrounded && (!wizard || p.mp>=(job.mana[p.gear?.weapon?.kind]||0) || p.inv.blue)?'blue':'red';
    if(surrounded && p.hp<p.maxhp*T.autoHealth){
      const cycle=s.healCycle||0;
      color=p.hp<p.maxhp*T.autoCritical || cycle<T.autoHealRatio?'red':'blue';
      s.healCycle=(cycle+1)%(T.autoHealRatio+1);
    }else s.healCycle=0;
    if(device && !foes.length)color='red';
    // 콤보 방식 자동: 한 놈이면 1+1, 둘러싸이면 2+1, 그 밖에는 끝까지 쌓아 4+1.
    if(s.combo)color=foes.length && (s.comboN||0)>=(foes.length<=1 && !surrounded || surrounded?CB.minFinish:CB.max)?'blue':'red';
    if(s.combo && pedActor(p) && (s.comboN||0)===3 && foes.length && pedMates(p,w,h,PD().scent.r).some(a=>a.hp<(a.maxhp||a.max)*.65))color='blue';   // v2.45c 다친 동료가 있으면 3+1 활력 향로 파동
    s.autoLast=color;
    twoTap(p,w,color,false,api);
    if(canSpend(color)){spend(color);return;}
    const urgent=close>=T.crowd || p.hp<=p.maxhp*T.fastHealth;
    const interval=wizard && color==='blue'?(p.mp<=p.maxmp*job.autoMana?job.lowGap:job.autoGap):
      urgent?T.gap:T.normalGap;
    s.autoAt=w.t+interval/(1+(k.aspdMul||0));
  }
  // ── v2.35b 소환 법사 해골 군단(안티 설계 §1·§3) ─────────────────────────────
  // 해골은 h.bones에 산다(동료 파티와 같은 ally 꼴 — 몹이 노리고, 때리면 주인 몫). 피해는 주인 공격력 × 병종 배율.
  const MS=DATA.MAGE.summon,RES=DATA.MAGE.resonance;
  function boneArena(w){return w.horde || w.fieldHorde;}
  function bonesOf(h,p){return h?.bones?h.bones.filter(b=>b.ownerId===p.id):[];}
  // v2.43b 30부 작업 3: 채널·던전을 떠난 주인의 소환수는 모든 전장에서 바로 흩어진다(고아 0기)
  function dropBones(w,id){
    let n=0;const cut=h=>{if(!h?.bones?.length)return;const k=h.bones.length;h.bones=h.bones.filter(b=>b.ownerId!==id);n+=k-h.bones.length;};
    cut(w.horde);cut(w.fieldHorde);for(const inst of w.instances?.values?.()||[])cut(inst.horde);
    return n;
  }
  function boneParty(p,w){
    const reg=window.GAME?.S?.players,leadOf=o=>o.autoHunt?.on && o.autoHunt.follow!=null?reg?.get(o.autoHunt.follow):o;
    const lead=leadOf(p);
    return !!(p.fieldParty?.enabled!==false && p.fieldParty?.slots?.length || (w.players||[]).some(o=>o!==p && !o.dead && leadOf(o)===lead) || w.horde?.cave && w.players.filter(o=>o.caveInput && !o.dead).length>1);
  }
  const boneSpec=(p,kind)=>DATA.mageSummonSpec(p.lv,kind);   // v2.43a 30부: 주인 레벨 구간의 병종
  function boneCap(p,w){
    const wpn=DATA.MAGE.weapons[p.gear?.weapon?.kind],party=boneParty(p,w),t=DATA.mageSummonTier(p.lv);
    return (party?t.partyCap:t.soloCap)+(wpn?.extraCap||0);
  }
  function boneScale(p,w){   // 파티에서 줄어든 머릿수만큼 개체가 세진다
    if(!boneParty(p,w))return 1;
    const wpn=DATA.MAGE.weapons[p.gear?.weapon?.kind];
    const t=DATA.mageSummonTier(p.lv);
    return Math.min(MS.consolidateMax,1+MS.partyConsolidate*(t.soloCap-t.partyCap));
  }
  function boneMix(p,n){const mix=DATA.MAGE.weapons[p.gear?.weapon?.kind]?.mix || ['guard','archer'],k=mix[n%mix.length];return DATA.mageSummonTier(p.lv).kinds[k]?k:'guard';}   // 1구간은 해골병만
  function boneSpawn(p,w,kind,api,near=null){
    const h=boneArena(w);if(!h)return null;
    h.bones ||= [];
    const mine=bonesOf(h,p),cap=boneCap(p,w);
    if(kind==='mix')kind=boneMix(p,p.boneSeq|0);
    if(mine.length<cap && h.bones.length>=MS.worldCap){   // v2.35e 코덱스 검토 4: 방이 꽉 차도 법사마다 몫(6÷법사 수, 최소 1)은 보장
      const owners=[...new Set([...h.bones.map(b=>b.ownerId),p.id])],share=Math.max(1,Math.floor(MS.worldCap/owners.length));
      if(mine.length<share){
        const count=id=>h.bones.filter(b=>b.ownerId===id).length;
        const rich=owners.filter(id=>id!==p.id).sort((a,b)=>count(b)-count(a))[0];
        const vic=rich!=null && count(rich)>share && h.bones.filter(b=>b.ownerId===rich && b.kind!=='giant').sort((a,b)=>a.hp/a.maxhp-b.hp/b.maxhp)[0];
        // 몫 재배분은 사망이 아니므로 불사 중에도 일반 해골만 교체한다.
        if(vic)h.bones.splice(h.bones.indexOf(vic),1);
      }
    }
    if(mine.length>=cap || h.bones.length>=MS.worldCap){
      const giant=mine.find(b=>b.kind==='giant');
      if(kind!=='giant' && giant && mine.length>=cap){giant.hp=Math.min(giant.maxhp,giant.hp+giant.maxhp*.25);giant.until=Math.min(w.t+MS.giantLife,giant.until+6);return giant;}
      const weak=mine.filter(b=>b.kind!=='giant').sort((a,b)=>a.hp/a.maxhp-b.hp/b.maxhp)[0];
      if(!weak)return null;
      h.bones.splice(h.bones.indexOf(weak),1);
    }
    if(!DATA.mageSummonTier(p.lv).kinds[kind])kind='guard';
    const k=boneSpec(p,kind),sc=boneScale(p,w),seq=p.boneSeq=(p.boneSeq|0)+1;
    const ang=seq*2.4,at=near || p,maxhp=Math.max(8,Math.round(p.maxhp*k.hpMul*sc));
    const b={bone:true,ally:true,hordeParty:true,ownerId:p.id,id:'bone:'+p.id+':'+seq,kind,unit:k.unit,
      role:{front:k.front,reach:k.range},hordeOpen:h.open,prisonMove:true,takenMul:1,restSec:0,
      x:at.x+Math.cos(ang)*MS.spawnRadius,y:at.y+Math.sin(ang)*MS.spawnRadius,hp:maxhp,maxhp,
      until:w.t+(kind==='giant'?MS.giantLife:MS.life),atkCd:.3,attackT:0,attackDur:.3,hitT:0,lockT:0,walkT:0,moving:false,
      aimX:p.aimX||1,aimY:p.aimY||0,face:1,shots:0,hits:0,lv:p.lv,tier:DATA.mageSummonTier(p.lv).tier,scale:k.scale||1,bornAt:w.t};
    if(!(h.open||open)(b.x,b.y)){b.x=p.x;b.y=p.y;}
    h.bones.push(b);
    return b;
  }
  function boneFill(p,w,api,promote){
    const h=boneArena(w),cap=boneCap(p,w);
    if(promote && !bonesOf(h,p).some(b=>b.kind==='giant'))boneSpawn(p,w,promote,api);
    for(let i=0;i<cap && bonesOf(h,p).length<cap;i++)boneSpawn(p,w,'mix',api);
  }
  function boneStrike(p,w,h,b,m,mult,api){   // 해골 한 번 치기(주인 공격력 기준, 주인 몫)
    const wpn=DATA.MAGE.weapons[p.gear?.weapon?.kind],bf=buff(p,w);
    let k=mult*(wpn?.skelMult||1)*(bf.skelPower||1)*(p.boneFrenzyUntil>w.t?p.boneFrenzyMult:1)*(p.boneDrinkUntil>w.t?RES.drinkDmg:1)*boneScale(p,w);
    if(b.nextBoost){k*=RES.hurtNextMult;b.nextBoost=false;}
    let dmg=api.damage(p,m,k);
    if(m.boss || m.d?.tier==='boss')dmg+=DATA.mageBossPierce(p.lv);
    hit(b,w,m,Math.max(1,Math.round(dmg)),false,api,{ref:b,noCrit:true});
  }
  function boneBoom(p,w,h,b,api){   // v2.43a 폭발병 대폭발(3타 또는 쓰러질 때)
    if(b.boomed)return;b.boomed=true;
    const k=boneSpec(p,'burst'),o=k.boom||{mult:1.15,r:2.2,cap:6};
    for(const m of targets(h,b,o.r,o.cap)){
      if(o.pull && !m.boss){const d=distance(m,b)||1,st=Math.min(o.pull,d-.4);if(st>0)move(m,(b.x-m.x)/d*st,(b.y-m.y)/d*st,h.open||open);}
      boneStrike(p,w,h,b,m,o.mult,api);
      if(!m.dead && o.slow)slow(m,w,1.2,o.slow);
      if(!m.dead && o.stun && !m.boss)m.staggerUntil=Math.max(m.staggerUntil||0,w.t+o.stun);
    }
    emit(h,{type:'boneBurst',x:b.x,y:b.y,r:o.r});
  }
  function boneAttack(p,w,h,b,first,api){
    const k=boneSpec(p,b.kind);
    if(b.kind==='burst'){   // 평타 → 3타째 스스로 대폭발, 빈자리는 다음 콤보가 다시 채운다
      b.aimX=(first.x-b.x)/(distance(b,first)||1);b.aimY=(first.y-b.y)/(distance(b,first)||1);b.attackT=b.attackDur=.3;
      boneStrike(p,w,h,b,first,k.atkMul,api);
      b.hits=(b.hits|0)+1;
      if(b.hits>=(k.hits||3)){boneBoom(p,w,h,b,api);b.spent=true;}
      return;
    }
    b.aimX=(first.x-b.x)/(distance(b,first)||1);b.aimY=(first.y-b.y)/(distance(b,first)||1);
    b.attackT=b.attackDur=.3;b.face=b.aimX-b.aimY>=0?1:-1;
    if(b.kind==='guard'){
      const foes=[first,...targets(h,first,1.1,k.cleave,false,[first])].slice(0,k.cleave);
      foes.forEach((m,i)=>boneStrike(p,w,h,b,m,k.atkMul*(i?k.cleaveShare:1),api));
    }else if(b.kind==='archer'){
      b.shots=(b.shots|0)+1;b.shotAt={x:first.x,y:first.y,t:w.t};
      const pierce=b.shots%k.pierceEvery===0;
      const foes=pierce?[first,...targets(h,first,1.4,k.pierceCap,false,[first])].slice(0,k.pierceCap):[first];
      for(const m of foes)boneStrike(p,w,h,b,m,k.atkMul,api);
    }else{
      const foes=[first,...targets(h,first,k.splashR,k.splashCap,false,[first])].slice(0,k.splashCap);
      for(const m of foes){boneStrike(p,w,h,b,m,k.atkMul,api);if(!m.dead && !m.boss)m.staggerUntil=w.t+k.stagger;}
    }
  }
  function boneDie(p,w,h,b,api){
    if(b.kind==='burst'){boneBoom(p,w,h,b,api);return;}
    const D=MS.deathBurst,g=b.kind==='giant',r=g?D.giantR:D.r;
    for(const m of targets(h,b,r,D.cap)){boneStrike(p,w,h,b,m,g?D.giantDamage:D.damage,api);if(!m.dead)slow(m,w,D.slowTime,D.slow);}
    emit(h,{type:'boneBurst',x:b.x,y:b.y,r});
  }
  // v2.51e 39부 ③ 실전 마왕군: 침공 지휘 판의 내 편 무리(h.legion). 해골 군단과 같은 ally 꼴 — 수비대가 노리고, 때리면 주인 몫.
  function legionTick(w,dt,api){
    const h=w.horde,L=h?.legion;if(!L?.length)return;
    const K=DATA.HUMAN_KEEP.legion,c=h.cave,keep=[];
    for(const b of L){
      const p=w.players.find(o=>o.id===b.ownerId);
      if(!p || b.hp<=1+1e-6){c?.flashes?.push({x:b.x,y:b.y,r:.9,color:'#8c52ff',at:w.t});continue;}
      for(const key of ['atkCd','attackT','hitT','lockT'])b[key]=Math.max(0,b[key]-dt);
      const goal=window.HumanKeep?.legionGoal(c,b,p);
      let target=allyFoes(h,w,b,K.sight,api).filter(m=>!m.dead && (!goal?.rally || distance(m,b)<=K.range+1.2 && distance(m,p)<=K.leash) && window.HumanKeep.sameSide(c,b,m))[0]||null;
      let tx,ty;
      if(goal?.rally){tx=goal.x;ty=goal.y;}   // 모여: 싸우던 중이어도 물러나며 닿는 적만 친다
      else if(target){const d=distance(b,target)||1;if(d>K.range*.9){tx=target.x-(target.x-b.x)/d*K.range*.8;ty=target.y-(target.y-b.y)/d*K.range*.8;}}
      else if(goal){tx=goal.x;ty=goal.y;}
      if(tx!=null){const dx=tx-b.x,dy=ty-b.y,d=Math.hypot(dx,dy);b.moving=d>.25;if(b.moving && dt>0){const st=Math.min(d,K.spd*dt);move(b,dx/d*st,dy/d*st,h.open||open);b.walkT+=dt*5;b.aimX=dx/d;b.aimY=dy/d;}}
      else b.moving=false;
      if(!b.atkCd && !b.lockT){
        if(target && distance(b,target)<=K.range+.15){
          b.aimX=(target.x-b.x)/(distance(b,target)||1);b.aimY=(target.y-b.y)/(distance(b,target)||1);b.attackT=b.attackDur=.3;b.attackAt=w.t;
          hit(b,w,target,Math.max(1,Math.round(api.damage(p,target,K.atkMul))),false,api,{ref:b,noCrit:true});b.atkCd=K.every;
        }else if(!target && goal?.gate && Math.hypot(b.x-goal.gate.x,b.y-goal.gate.y)<=K.gateReach){
          b.attackT=b.attackDur=.3;b.attackAt=w.t;b.atkCd=K.every;window.HumanKeep.legionSwing(w,p,goal.gate);
        }
      }
      b.face=b.aimX-b.aimY>=0?1:-1;
      keep.push(b);
    }
    for(let i=0;i<keep.length;i++)for(let j=i+1;j<keep.length;j++){
      const u=keep[i],v=keep[j];let dx=v.x-u.x,dy=v.y-u.y,d=Math.hypot(dx,dy);
      if(d>=K.spacing)continue;if(d<1e-4){dx=1;dy=0;d=1;}else{dx/=d;dy/=d;}
      const push=Math.min((K.spacing-d)*.5,.5*dt*4);move(u,-dx*push,-dy*push,h.open||open);move(v,dx*push,dy*push,h.open||open);
    }
    h.legion=keep;
  }
  function bonesTick(w,dt,api){
    // v2.35e 코덱스 검토 2: 동굴에 들어가면 들판에 두고 온 내 해골은 흩어진다(전멸 뒤 돌아와도 옛 군단이 남던 것)
    if(w.horde && w.fieldHorde?.bones?.length)w.fieldHorde.bones=w.fieldHorde.bones.filter(b=>!w.players.some(o=>o.id===b.ownerId));
    const h=boneArena(w);if(!h?.bones?.length)return;
    const keep=[],count=new Map();
    // v2.35e 코덱스 검토 3: 파티에 들어가거나 무기를 바꿔 상한이 줄면 넘친 해골(약한 것부터)이 흩어진다 — 사망 파편 없음
    for(const b of [...h.bones].sort((a,b)=>(b.kind==='giant')-(a.kind==='giant') || b.hp/b.maxhp-a.hp/a.maxhp)){   // 거신병·튼튼한 것부터 남긴다
      const p=w.players.find(o=>o.id===b.ownerId);if(!p)continue;
      const n=(count.get(p.id)||0)+1;count.set(p.id,n);
      if(n>boneCap(p,w))b.dismiss=true;
    }
    for(const b of h.bones){
      const p=w.players.find(o=>o.id===b.ownerId);
      // 주인이 쓰러지면(동굴은 dead 없이 체력 0으로 남는다) 해골도 흩어진다
      if(!p || p.dead || !(p.hp>0) || !boneActor(p) || p.interior || b.dismiss){continue;}
      if(Math.hypot(b.x-p.x,b.y-p.y)>16){const a=(b.seq||0)*2.4;b.x=p.x+Math.cos(a)*1.2;b.y=p.y+Math.sin(a)*1.2;b.path=null;}   // v2.43b 층 이동·순간이동 뒤 주인 곁으로 모인다
      const bf=buff(p,w),undying=bf.skelUndying;
      if(b.restUntil>w.t || b.hp<=1+1e-6){
        if(undying){b.hp=Math.max(b.hp,b.maxhp*.3);b.restUntil=0;}
        else {boneDie(p,w,h,b,api);continue;}
      }
      if(w.t>=b.until && !undying)continue;
      if(distance(b,p)>MS.returnDist){b.x=p.x;b.y=p.y;}
      for(const key of ['atkCd','attackT','hitT','lockT'])b[key]=Math.max(0,b[key]-dt);
      if(b.spent)continue;   // 폭발병: 터지고 사라짐
      const k=boneSpec(p,b.kind),range=k.range;
      // 표적: 주인이 찍은 표식 → 주인 둘레 고삐 안에서 나와 가까운 적
      let target=p.boneFocus && h.byId?.get?.(p.boneFocus);
      if(!target || target.dead || distance(target,p)>MS.leash)target=null;
      if(!target){
        const foes=allyFoes(h,w,b,Math.max(range+3,5),api).filter(m=>distance(m,p)<=MS.leash);
        target=foes[0] || null;
      }
      let tx,ty;
      if(b.guardUntil>w.t){const a=b.slot*1.3;tx=p.x+(p.aimX||1)*1.4+Math.cos(a)*.5;ty=p.y+(p.aimY||0)*1.4+Math.sin(a)*.5;}
      else if(target){const d=distance(b,target)||1;if(d>range*.9){tx=target.x-(target.x-b.x)/d*range*.8;ty=target.y-(target.y-b.y)/d*range*.8;}}
      else {const a=(b.bornAt*3+w.t*.4)%(Math.PI*2);tx=p.x+Math.cos(a)*MS.orbitRadius;ty=p.y+Math.sin(a)*MS.orbitRadius;}
      const spd=k.spd*(bf.skelSpeed||1)*(p.boneDrinkUntil>w.t?RES.drinkMove:1);
      if(tx!=null){const dx=tx-b.x,dy=ty-b.y,d=Math.hypot(dx,dy);b.moving=d>.12;if(b.moving && dt>0){const st=Math.min(d,spd*dt);move(b,dx/d*st,dy/d*st,h.open||open);b.walkT+=dt*5;b.aimX=dx/d;b.aimY=dy/d;}}
      else b.moving=false;
      if(target && !b.atkCd && !b.lockT && distance(b,target)<=range+.15){
        const aspd=(bf.skelSpeed||1)*(p.boneHurtUntil>w.t?RES.hurtAspd:1);
        boneAttack(p,w,h,b,target,api);b.atkCd=k.every/aspd;
        if(b.spent)continue;   // v2.43a 폭발병은 터진 그 자리에서 사라진다
      }
      b.face=b.aimX-b.aimY>=0?1:-1;
      keep.push(b);
    }
    // 어깨 비켜 서기
    for(let i=0;i<keep.length;i++)for(let j=i+1;j<keep.length;j++){
      const u=keep[i],v=keep[j];let dx=v.x-u.x,dy=v.y-u.y,d=Math.hypot(dx,dy);
      if(d>=MS.spacing)continue;if(d<1e-4){dx=1;dy=0;d=1;}else{dx/=d;dy/=d;}
      const push=Math.min((MS.spacing-d)*.5,.5*dt*4);move(u,-dx*push,-dy*push,h.open||open);move(v,dx*push,dy*push,h.open||open);
    }
    h.bones=keep;
  }
  function boneStep(p,w,h,step,foes,api){   // 콤보 빨강 1~4타
    if(step.command==='focus' && foes[0])p.boneFocus=foes[0].id;
    const mine=bonesOf(h,p),min=boneParty(p,w)?MS.minKeepParty:MS.minKeepSolo;
    if(step.summonIfBelow && mine.length<min)boneSpawn(p,w,'guard',api);
    if(step.summon){
      if(mine.length>=boneCap(p,w)){const weak=mine.sort((a,b)=>a.hp/a.maxhp-b.hp/b.maxhp)[0];if(weak){weak.hp=Math.min(weak.maxhp,weak.hp+weak.maxhp*(step.summon.healPct||.25));weak.until=Math.max(weak.until,w.t+(weak.kind==='giant'?MS.giantLife:MS.life));}}
      else for(let i=0;i<(step.summon.count||1);i++)boneSpawn(p,w,step.summon.kind||'mix',api);
    }
  }
  function boneSkill(p,w,h,k,red,api,aim){   // 마무리기·바퀴 기술: 증원 + 군단 명령
    const mine=()=>bonesOf(h,p);
    if(red){
      if(k.skelHeal)for(const b of mine())b.hp=Math.min(b.maxhp,b.hp+b.maxhp*k.skelHeal);
      return;
    }
    if(k.summon){
      if(k.summon.fillCap)boneFill(p,w,api,k.summon.promote);
      else for(let i=0;i<(k.summon.count||1);i++)boneSpawn(p,w,k.summon.kind||'mix',api);
    }
    const o=k.order;if(!o)return;
    if(o.mode==='guard'){mine().sort((a,b)=>distance(a,p)-distance(b,p)).slice(0,2).forEach((b,i)=>{b.guardUntil=w.t+1.5;b.slot=i;});return;}
    if(o.mode==='frenzy'){p.boneFrenzyUntil=w.t+o.dur;p.boneFrenzyMult=o.mult;}
    const at=aim || targets(h,p,T.seek,1,true)[0];
    if(!at)return;
    for(const b of mine()){
      const order=o.mode==='squad'?(b.kind==='archer'?o.volley:o.charge):o;
      if(order.mode==='charge' || order.mode==='slam'){
        const d=distance(b,at)||1,leap=Math.min(order.leap||2.6,Math.max(0,d-1));
        if(leap>0)move(b,(at.x-b.x)/d*leap,(at.y-b.y)/d*leap,h.open||open);
      }
      if(order.mode==='frenzy')continue;
      const foes=order.mode==='slam'?targets(h,b,1.6,3):targets(h,b,order.mode==='volley'?boneSpec(p,'archer').range:2.2,1,true);
      for(const m of foes)boneStrike(p,w,h,b,m,boneSpec(p,b.kind).atkMul*order.mult,api);
      if(o.mode==='squad' && order.mode==='volley' && foes.length)b.shotAt={x:foes[0].x,y:foes[0].y,t:w.t};
      b.attackT=b.attackDur=.3;
    }
  }
  // v2.43a 레벨 구간이 바뀌면 살아 있는 내 소환수를 바로 새 병종으로(완충·수명 새로)
  function upgradeBones(p,w){
    const h=boneArena(w);if(!h?.bones)return 0;let n=0;
    const t=DATA.mageSummonTier(p.lv),sc=boneScale(p,w);
    for(const b of bonesOf(h,p)){
      if(!t.kinds[b.kind])b.kind='guard';
      const k=t.kinds[b.kind];
      Object.assign(b,{unit:k.unit,tier:t.tier,scale:k.scale||1,role:{front:k.front,reach:k.range},lv:p.lv,hits:0});
      b.maxhp=Math.max(8,Math.round(p.maxhp*k.hpMul*sc));b.hp=b.maxhp;b.until=w.t+(b.kind==='giant'?MS.giantLife:MS.life);
      emit(h,{type:'boneBurst',x:b.x,y:b.y,r:.8,upgrade:true});n++;
    }
    return n;
  }
  function boneHurt(p,w){   // 혼백 공명 ①: 주인이 맞으면 해골 공속 +25%, 다음 한 방 +35%
    if(!boneActor(p))return;
    if(!(p.boneHurtUntil>w.t))for(const b of bonesOf(boneArena(w),p))b.nextBoost=true;
    p.boneHurtUntil=w.t+RES.hurtDur;
  }
  function boneDrink(p,w){   // 혼백 공명 ②: 물약을 마시면 해골 35% 회복 + 피해·이동 증가
    if(!boneActor(p))return;
    for(const b of bonesOf(boneArena(w),p))b.hp=Math.min(b.maxhp,b.hp+b.maxhp*RES.drinkHealPct);
    p.boneDrinkUntil=w.t+RES.drinkDur;
  }
  function fieldKnight(p,w) {
    return KnightGear.supported(p) && (!C.classes[p.cls]?.attackMode || bowActor(p) || spellActor(p)) && !p.dead && !!w.fieldHorde?.available(p,w);
  }
  function weaponOf(p,w) {
    if(p.cls!=='knight') return -1;
    if(w.horde && !w.horde.escape && !w.horde.cave) return w.horde.settings.weapon;
    if(!w.horde?.escape && !w.horde?.cave && !fieldKnight(p,w)) return -1;
    if(!p.gear?.weapon) return -2;
    if(p.gear.weapon.kind==='sword' && !p.gear.shield) return -3;
    return p.gear.weapon.kind?K.weaponKinds.indexOf(p.gear.weapon.kind):0;
  }
  const callout=(a,w,text)=>{a.callout={text,until:w.t+C.calloutTime};};
  const K=DATA.KNIGHT_GEAR;
  const power=(p,w,key)=>w.horde && !w.horde.escape && !w.horde.cave?0:KnightGear.power(p,key);
  function gearCall(p,w,key) {
    const ready=p.gearCallReady ||= {};
    if(w.t<(ready[key] || 0)) return;
    ready[key]=w.t+K.calloutGap;callout(p,w,K.recipes[key][0]);
  }

  // v2.45b 32부 작업 2: 행상 약 엔진. 던지는 약병·장판은 가방 물약·골드를 쓰지 않는다(32부 1.3). 장판 약화는 겹쳐도 15%까지
  const PD=()=>DATA.PEDDLER;
  const pedWeapon=p=>PD().weapons[p.gear?.weapon?.kind]||{};
  function brewMark(m,w,dur,vuln,atkCut){
    if(m.dead)return;
    if(vuln){m.brewVuln=Math.min(.15,Math.max(m.brewVulnUntil>w.t?m.brewVuln||0:0,vuln));m.brewVulnUntil=Math.max(m.brewVulnUntil||0,w.t+dur);}
    if(atkCut){m.brewAtkCut=Math.min(.15,Math.max(m.brewAtkCutUntil>w.t?m.brewAtkCut||0:0,atkCut));m.brewAtkCutUntil=Math.max(m.brewAtkCutUntil||0,w.t+dur);}
  }
  function pedToss(p,w,h,s,toss,mult,hit=[]){
    const n=(p.lv|0)>=PD().toss.twoAt?2:1,all=targets(h,p,toss.r,24,true),rest=all.filter(m=>!hit.includes(m));   // 공이가 못 닿은 적부터
    for(const m of (rest.length?rest:all).slice(0,n))(s.brewThrows ||= []).push({arena:h,from:{x:p.x,y:p.y},x:m.x,y:m.y,at:w.t,land:w.t+.4,r:toss.splash*(pedWeapon(p).splashMul||1),mult:mult*toss.mult});
  }
  function pedZone(p,w,h,s,at,z){
    const list=s.brewZones ||= [];
    if(list.length>=3)list.shift();
    list.push({arena:h,x:at.x,y:at.y,r:z.r*(pedWeapon(p).splashMul||1),start:w.t,end:w.t+z.dur+(pedWeapon(p).zoneBonus||0),next:w.t+z.tick,tick:z.tick,dot:z.dot*(1+power(p,w,'ironPestle')),vuln:z.vuln||0,atkCut:z.atkCut||0,slow:power(p,w,'jadeCenser')});   // v2.45d 대공이 피해·향로봉 둔화
  }
  function pedCharge(p,w,n){
    p.brewCharge=(p.brewCharge||0)+n;
    if(p.brewCharge>=PD().brew.charge){p.brewCharge=0;p.freeBrews=1;}
  }
  // v2.45c 32부 5-2: 같은 파티(전경 동행·자동 사냥 따라가기·같은 파티장·같은 던전 방)만, 가장 다친 4명까지. 남남 손님은 빼고
  function pedMates(p,w,h,r){
    const lead=p.autoHunt?.follow,same=o=>o.autoHunt?.follow===p.id || lead!=null && (o.id===lead || o.autoHunt?.follow===lead) || p.caveId && o.caveId===p.caveId || w.viewParty && w.viewParty.has?.(o.id) && w.viewParty.has?.(p.id);
    const list=[...w.players.filter(o=>o!==p && same(o)),...(h?.party||[]).filter(a=>a.ownerId===p.id || a.ownerId===lead)];
    return list.filter(a=>a && !a.dead && a.hp>0 && distance(a,p)<=r).sort((a,b)=>a.hp/(a.maxhp||a.max)-b.hp/(b.maxhp||b.max)).slice(0,4);
  }
  function pedPartyHeal(p,w,h,pct,r=PD().scent.r){
    if(!pct)return;
    for(const a of pedMates(p,w,h,r)){const max=a.maxhp||a.max;if(max)a.hp=Math.min(max,a.hp+max*pct);}
  }
  function dropBrews(w,id){   // v2.45c 던전·채널을 나가면 그 행상의 장판·약병을 바로 지운다
    const a=w.players.find(o=>o.id===id);const s=a?.twoFight;if(s){s.brewZones=[];s.brewThrows=[];}
  }
  function pedTick(p,w,h,s,api){
    if(s.brewThrows?.length){
      for(const t of s.brewThrows)if(t.arena===h && t.land<=w.t+1e-8){
        let total=0;for(const m of targets(h,t,t.r,6,true))total+=spellHit(p,w,m,t.mult,api).dealt;
        twoFx(w,h,t,'blast_yellow',1,T.basic.life+.1,0,Math.max(.8,t.r*.7));
        if(total)emit(h,{type:'number',x:t.x,y:t.y,value:Math.round(total),crit:false});
        t.done=true;
      }
      s.brewThrows=s.brewThrows.filter(t=>!t.done && t.arena===h);
    }
    if(s.brewZones?.length){
      for(const z of s.brewZones){
        if(z.arena!==h){z.end=0;continue;}
        while(z.next<=w.t+1e-8 && z.next<=z.end+1e-8){
          let total=0;
          for(const m of targets(h,z,z.r,T.cap,true)){total+=spellHit(p,w,m,z.dot,api).dealt;brewMark(m,w,z.tick+.6,z.vuln,z.atkCut);if(z.slow)slow(m,w,z.tick+.6,1-z.slow);}
          if(total)emit(h,{type:'number',x:z.x,y:z.y,value:Math.round(total),crit:false});
          twoFx(w,h,z,'rune_circle',z.atkCut?3:1,z.tick,0,Math.max(.9,z.r*.62));   // 장판 보이기(비취·보라)
          z.next+=z.tick;
        }
      }
      s.brewZones=s.brewZones.filter(z=>w.t<z.end);
    }
  }
  function pedStep(p,w,h,s,step,foes,mult){
    if(step.toss)pedToss(p,w,h,s,step.toss,mult*(1+power(p,w,'ironPestle')),foes);   // v2.45d 무쇠테 대공이
    if(step.vuln)for(const m of foes)brewMark(m,w,step.vuln[0],step.vuln[1],0);
    if(step.brewCharge)pedCharge(p,w,step.brewCharge);
  }
  function pedFinish(p,w,h,s,k,center){
    if(k.brewZone)pedZone(p,w,h,s,center,k.brewZone);
    if(k.partyHealPct){p.hp=Math.min(p.maxhp,p.hp+p.maxhp*k.partyHealPct);pedPartyHeal(p,w,h,k.partyHealPct,k.r);}
    if(k.selfAspd){p.pedAspdUntil=w.t+k.selfAspd[0];p.pedAspd=k.selfAspd[1];}
  }
  function pedSkill(p,w,h,s,skill,red,center){
    if(skill.brewZone)pedZone(p,w,h,s,center,skill.brewZone);
    if(skill.partyHealPct){p.hp=Math.min(p.maxhp,p.hp+p.maxhp*skill.partyHealPct);pedPartyHeal(p,w,h,skill.partyHealPct,Math.max(skill.r||0,PD().scent.r));}
    if(red && skill.freeBrew)p.freeBrews=Math.max(p.freeBrews||0,skill.freeBrew);
  }
  function pedDrink(p,w,healed){
    const h=w.horde||w.fieldHorde;if(!h?.byId)return;
    const B=PD().brew.blast,api=h.twoApi||window.GAME?.hordeApi;
    const extra=power(p,w,'brewClub');   // v2.45d 약탕기 곤봉: 폭발 대상 +2/+4, 마실 때 약재 눈금 +1
    if(api)for(const m of targets(h,p,B.r,B.cap+extra,true)){spellHit(p,w,m,B.damage,api);brewMark(m,w,3,0,.12);}
    if(extra)pedCharge(p,w,1);
    twoFx(w,h,p,'pulse_ring',2,T.basic.life+.12,0,Math.max(1,B.r*.6));
    const W=pedWeapon(p),share=W.scentShare||PD().scent.share,r=W.scentR||PD().scent.r;
    if(healed>0 && !(p.scentAt>w.t)){
      p.scentAt=w.t+1.8;
      const plus=power(p,w,'jadeCenser')?4:0;   // v2.45d 비취 향로봉 향기 +4
      for(const a of pedMates(p,w,h,r)){const max=a.maxhp||a.max;if(max && a.hp<max)a.hp=Math.min(max,a.hp+healed*share+plus);}
    }
    p.pedAspdUntil=w.t+4;p.pedAspd=Math.max(p.pedAspd||1,1.2);   // 마신 뒤 4초 공속 +20%
    p.brewDrinks=(p.brewDrinks||0)+1;
    if(p.brewDrinks>=PD().cart.freeEvery[PD().cartTier(p.lv)]){p.brewDrinks=0;p.freeBrews=1;}
  }
  function afterDrink(p,w,healed=0) {
    if(pedActor(p))pedDrink(p,w,healed);   // v2.45b 32부 결정 ②·③
    window.GAME?.overheatDrink?.(p,w);   // v2.18 과열 증류기
    boneDrink(p,w);   // v2.35b
    if(w.horde?.cave?.abyss)window.Abyss.drink(w,p);   // v2.49b 끓는 약기운
    const time=power(p,w,'boil');
    if(time && (w.fieldHorde || w.horde?.escape || spellActor(p) && w.horde?.cave) && w.t>=(p.boilReady || 0)) {p.boilUntil=w.t+time;p.boilReady=w.t+K.boilCooldown;gearCall(p,w,'boil');}
  }
  function feed(p,w,kills) {
    const actor=p?.ally?w.players.find(o=>o.id===p.ownerId) || w.localActor:p;
    if(!actor) return;
    const heal=power(actor,w,'hunger');
    if(heal && kills>=K.hungerKills) {actor.hp=Math.min(actor.maxhp,actor.hp+actor.maxhp*heal);gearCall(actor,w,'hunger');}
  }
  const TAU=Math.PI*2;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  function create(options) {
    const settings={...defaults};
    for (const k in settings) if (Number.isInteger(options?.[k]) && choices[k][options[k]]!==undefined) settings[k]=options[k];
    return {on:true,settings,tick:0,serial:0,byId:new Map(),grid:new Map(),events:[],kills:[],damage:[],pots:[],
      skillReady:[0,0,0],autoSkills:false,zones:[],rings:[],skillKills:[],party:[],active:0,elites:0,totals:{kills:0,swings:0,hits:0,multi:0,frontPeak:0},wave:false,fill:false,nextWave:0};
  }
  function terrain(x,y) {
    if (x<1 || y<1 || x>=C.size-1 || y>=C.size-1) return 'water';
    if (y<2 || y>=C.size-2) return 'water';
    return x<2 || x>=C.size-2 ? 'wall':'grass';
  }
  const open=(x,y)=>terrain(x,y)==='grass';
  function move(m,dx,dy,passable=m.hordeOpen || open) {
    if(m.immobile)return;
    const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/.18);
    for(let i=0;i<n;i++) {
      const x=m.x+dx/n,y=m.y+dy/n;
      if (!passable(x,y) || !passable(x,m.y) || !passable(m.x,y)) {
        if(!m.prisonMove) break;
        if(passable(x,m.y)) m.x=x;
        else if(passable(m.x,y)) m.y=y;
        continue;
      }
      m.x=x;m.y=y;
    }
  }
  const cell=(x,y)=>Math.floor(x)*128+Math.floor(y);
  function index(h,m) {
    if(m.siege?.invasion || m.monolithAdd)return;
    const key=m.dead || m.asleep ? -1:cell(m.x,m.y);
    if (key===m.cell) return;
    if (m.cell!=null && m.cell!==-1) {
      const bucket=h.grid.get(m.cell);
      bucket.delete(m);if (!bucket.size) h.grid.delete(m.cell);
    }
    m.cell=key;
    if (key===-1) return;
    if (!h.grid.has(key)) h.grid.set(key,new Set());
    h.grid.get(key).add(m);
  }
  function nearby(h,x,y,r,found=[]) {
    found.length=0;
    if(!h.bossBattle) for(let i=Math.floor(x-r);i<=x+r;i++) for(let j=Math.floor(y-r);j<=y+r;j++) {
      const bucket=h.grid.get(i*128+j);
      if (bucket) for(const m of bucket) if ((m.x-x)**2+(m.y-y)**2<=r*r) found.push(m);
    }
    for(const m of h.invasionTargets?.() || [])if((m.x-x)**2+(m.y-y)**2<=r*r)found.push(m);
    return found;
  }
  function nearest(h,p,r) {
    return nearby(h,p.x,p.y,r).sort((a,b)=>Number(!!b.remnant)-Number(!!a.remnant) || distance(a,p)-distance(b,p)||a.serial-b.serial);
  }
  function emit(h,event,priority=false) {
    if(priority && h.events.length>=C.eventCap)h.events.shift();
    if(h.events.length<C.eventCap)h.events.push(event);
  }
  const biteDamage=heal=>heal*C.attackEvery/(C.biteFront*C.bottleSeconds);
  // v2.19 바깥 땅 몹(갈라지는 정예의 새끼)도 부를 수 있게 모든 몹 표에서 찾는다.
  const monsterDef=k=>DATA.MONSTERS[k] || DATA.MONSTERS[DATA.FIELD_RAID?.looks?.[k]] || DATA.STEPPE_MONSTERS?.[k] || DATA.ASH_MONSTERS?.[k] || DATA.SWAMP_MONSTERS?.[k] || DATA.TAIGA_MONSTERS?.[k] || DATA.WASTE_MONSTERS?.[k];
  function grade(base,level,elite,slot) {
    const knight=DATA.CLASSES.knight,atk=knight.base.atk+(level-1)*knight.grow.atk;
    return {...base,tier:elite?'elite':'minion',hp:Math.round(atk*(elite?C.eliteHp:C.hp[slot%2])*(base.hordeHp||1)),
      def:0,poiseMax:elite?DATA.MONSTERS.orc.poiseMax:0,xp:0,gold:0,lootP:0};
  }
  function spawn(p,w,count,elite=false,outside=0) {
    const h=w.horde,s=h.settings,kind=elite?'orc':C.kinds[s.kind],base=DATA.MONSTERS[kind];
    const n=Math.min(count,C.cap-h.active),angle=w.rng()*TAU;
    for(let i=0;i<n;i++) {
      const id=++h.serial,a=angle+i*2.399963,r=(outside || C.ringInner)+Math.sqrt(i)*C.ringStep;
      // Reflect the spawn ring back into the field near a boundary.
      const span=C.size-4.2;
      const fold=v=>2.1+span-Math.abs(((v-2.1+2*span)%(2*span))-span);
      let x=fold(p.x+Math.cos(a)*r),y=fold(p.y+Math.sin(a)*r);
      if(outside && Math.hypot(x-p.x,y-p.y)<outside) {
        // Choose the inward quadrant when the reflected point is inside the camera.
        x=p.x+(p.x<C.size/2?1:-1)*Math.abs(Math.cos(a))*r;
        y=p.y+(p.y<C.size/2?1:-1)*Math.abs(Math.sin(a))*r;
      }
      const d=grade(base,p.lv,elite,id),hp=d.hp;
      const m={id:'h:'+id,serial:id,kind,d,tier:d.tier,x,y,
        hp,max:hp,elite,face:1,bob:a,state:'chase',hitT:0,staggerUntil:0,breakUntil:-Infinity,poise:d.poiseMax,
        poiseHitAt:-Infinity,breakBonusUntil:0,ready:w.t+C.attackEvery*(id%13)/13,orbit:a};
      if(elite) {h.elites++;for(const o of w.monsters) o.flee=0;}
      w.monsters.push(m);h.byId.set(m.id,m);index(h,m);h.active++;
    }
  }
  function shove(h,m,dx,dy,length,t,depth=0,seen=new Set()) {
    seen.add(m);
    let transferred=false;
    const n=Math.ceil(length/.18);
    for(let i=0;i<n;i++) {
      move(m,dx*length/n,dy*length/n);index(h,m);
      if (transferred || m.d.tier!=='minion' || depth>=C.chainDepth) continue;
      const other=nearby(h,m.x,m.y,C.radius*2).find(o=>!seen.has(o) && o.d.tier==='minion' &&
        (o.x-m.x)*dx+(o.y-m.y)*dy>=0);
      if (other) {
        other.staggerUntil=t+C.chainStun;
        shove(h,other,dx,dy,C.chainPush,t,depth+1,seen);
        transferred=true;
      }
    }
  }
  function specialRing(h,w,m,radius,color,life){
    if(h.rings.length>=C.eventCap)h.rings.shift();
    h.rings.push({x:m.x,y:m.y,radius,color,end:w.t+life});
  }
  function companions(h,m,r){
    const group=h.groups?.[m.packId];
    const pool=group?group.members:nearby(h,m.x,m.y,r);
    return pool.filter(o=>!o.dead && !o.asleep && distance(o,m)<=r);
  }
  function summon(w,h,source,kinds,radius,hpMult=1,preview=false){
    const cap=Math.min(180,h.cave?.map.cap||180);
    if(h.active+(h.siegeCount||0)+kinds.length>cap)return false;
    const openTile=source.hordeOpen||h.open||open,positions=[];
    for(let i=0;i<kinds.length;i++){
      let pos;
      for(let j=0;j<32;j++){
        const angle=TAU*(i/kinds.length+j/32),x=source.x+Math.cos(angle)*radius,y=source.y+Math.sin(angle)*radius;
        if(openTile(x,y) && !(radius>=14 && (h.onRoad?.(x,y) || h.camps?.some(c=>Math.hypot(c.x-x,c.y-y)<6)))){pos={x,y};break;}
      }
      if(!pos)return false;
      positions.push(pos);
    }
    if((!h.shots || h.guardShotsOnly) && kinds.some(k=>monsterDef(k).shotColor)){
      h.guardShotsOnly=false;
      h.shots ??=Array.from({length:C.shot.slots},()=>({phase:null,last:-Infinity}));
      h.shotTile||=openTile;h.hurt||=hurt;
    }
    let group,packId;
    if(h.groups){
      packId=h.groups.findIndex(g=>g.type==='summon' && !g.members.length);
      if(packId<0)packId=h.groups.length;
      group=h.groups[packId]={id:'summon-'+(h.serial+1),type:'summon',state:'chase',x:positions[0].x,y:positions[0].y,members:[]};
    }
    for(const [i,kind] of kinds.entries()){
      const serial=++h.serial,d=grade(monsterDef(kind),w.localActor?.lv||1,false,i),pos=positions[i];
      d.hp=Math.max(1,Math.round(d.hp*hpMult));
      const m={...pos,d,kind,id:'extra:'+serial,serial,packId,homeX:pos.x,homeY:pos.y,hp:d.hp,max:d.hp,
        bob:i,face:1,orbit:i,ready:w.t+C.attackEvery,hitT:0,poise:0,breakUntil:0,staggerUntil:0,
        state:'chase',revived:true,preview,groupTag:source.groupTag,role:d.shotColor?'shooter':'front',hordeOpen:openTile,baseSpeed:d.hordeSpd||1,roomSpeed:d.hordeSpd||1};
      if(source.guard || source.guardSpawn)m.guardSpawn=true;
      group?.members.push(m);h.members?.push(m);w.monsters.push(m);h.byId.set(m.id,m);index(h,m);h.active++;
    }
    return true;
  }
  function monsterDeath(w,h,m,owner,self=false){
    if(m.deathTriggered)return;
    m.deathTriggered=true;
    const {chant,deathSplit,deathQuills,volatile}=m.d;
    if(chant){
      specialRing(h,w,m,chant.breakRadius,chant.color,.35);
      for(const o of companions(h,m,chant.breakRadius)){
        o.chantUntil=0;o.stunUntil=Math.max(o.stunUntil||0,w.t+chant.breakStun);
        o.castEnds=0;o.specialActUntil=0;o.vulnUntil=w.t+3;o.vuln=chant.breakVuln;
      }
    }
    if(deathSplit && (!m.revived || m.preview)){
      summon(w,h,m,Array(deathSplit.count).fill(deathSplit.kind),deathSplit.radius,deathSplit.hpMult);
      specialRing(h,w,m,deathSplit.radius,deathSplit.color,.35);
    }
    if(volatile && !self){
      (h.backfires||=[]).push({x:m.x,y:m.y,at:w.t+volatile.backfireDelay,ownerId:owner.id,max:m.max,rule:volatile});
      specialRing(h,w,m,volatile.backfireRadius,volatile.color,volatile.backfireDelay);
    }
    if(deathQuills){
      const p=w.players.filter(a=>!a.dead && a.hp>0 && (!h.cave || a.caveInput) && (!h.available || h.available(a,w))).sort((a,b)=>distance(a,m)-distance(b,m))[0];
      if(!p)return;
      const aim=Math.atan2(p.y-m.y,p.x-m.x),q=deathQuills;
      for(let i=0;i<q.count;i++){
        const angle=aim+(i/(q.count-1)-.5)*q.arcDeg*Math.PI/180;
        (h.quills||=[]).push({x:m.x,y:m.y,tx:m.x+q.range*Math.cos(angle),ty:m.y+q.range*Math.sin(angle),
          start:w.t+q.warn,flight:q.flight,source:m.id,packId:m.packId,mult:q.mult,hits:[]});
      }
    }
  }
  function advanceSpecials(w,h,api){
    if(h.backfires?.length){
      for(const e of h.backfires){
        if(e.at>w.t || e.done)continue;
        const p=w.players.find(a=>a.id===e.ownerId)||w.localActor||w.players[0];
        if(!p)continue;
        e.done=true;
        const rule=e.rule;
        specialRing(h,w,e,rule.backfireRadius,rule.color,.3);
        const victims=nearby(h,e.x,e.y,rule.backfireRadius);
        for(const o of victims){
          if(o.dead)continue;
          const d=distance(o,e)||1;
          const dmg=o.d.volatile?Math.max(o.hp,e.max*rule.backfireHpShare):e.max*rule.backfireHpShare;
          const before=h.backfires.length;
          hit(p,w,o,dmg,false,api,{backfire:true},true);
          if(h.backfires.length>before)h.backfires.at(-1).at=w.t;
          if(!o.dead){move(o,(o.x-e.x)/d*rule.push,(o.y-e.y)/d*rule.push);if(!o.siege)index(h,o);}
        }
      }
      h.backfires=h.backfires.filter(e=>!e.done);
    }
    if(h.quills?.length){
      for(const q of h.quills){
        if(w.t<q.start)continue;
        const t=Math.min(1,(w.t-q.start)/q.flight),prev=q.progress||0;
        for(const p of w.players){
          if(p.dead || p.hp<=0 || h.cave && !p.caveInput || q.hits.includes(p.id) || h.available && !h.available(p,w))continue;
          const dx=q.tx-q.x,dy=q.ty-q.y;
          const f=Math.max(prev,Math.min(t,((p.x-q.x)*dx+(p.y-q.y)*dy)/(dx*dx+dy*dy)));
          if(Math.hypot(p.x-q.x-dx*f,p.y-q.y-dy*f)<C.shot.radius){
            const source={id:q.source,x:q.x,y:q.y,packId:q.packId,dead:true};
            hurt(p,w,source,h.bite*q.mult);q.hits.push(p.id);
          }
        }
        q.progress=t;
      }
      h.quills=h.quills.filter(q=>q.progress!==1);
    }
  }
  function monsterAction(m,p,w,h,d,api){
    const {volatile,chant,shieldBash,hornCall}=m.d;
    const tombSlam=m.d.tombSlam || (m.central && DATA.MONSTERS.graveGiant.tombSlam);
    const rule=volatile||chant||tombSlam||shieldBash;
    if(!rule || shieldBash && m.shieldBroken)return false;
    if(p.ally || p.escortRed!=null){
      p=w.players.filter(a=>!a.dead && a.hp>0 && (!h.cave || a.caveInput) && (!h.available || h.available(a,w)))
        .sort((a,b)=>distance(a,m)-distance(b,m))[0];
      if(!p)return false;
      d=distance(p,m);
    }
    if(!m.castEnds){
      m.specialReady??=w.t+(hornCall?.afterSec||chant?.every||rule.cd||0);
      if(w.t<m.specialReady || d>(volatile?.triggerRange??tombSlam?.radius??shieldBash?.range??Infinity))return false;
      const wind=rule.fuseSec||rule.castSec||rule.tell;
      m.castEnds=m.specialActUntil=w.t+wind;m.specialAct=volatile?'atkA':'atkB';
      const radius=rule.selfRadius||rule.radius||rule.range;
      if(h)specialRing(h,w,m,radius,rule.color,wind);
      else api.ring(m.x,m.y,rule.color,radius,wind);
    }
    if(volatile && w.t>=m.castEnds-.6)m.specialAct='atkB';
    if(w.t+1e-9<m.castEnds)return true;
    m.castEnds=0;m.specialReady=w.t+(rule.every||rule.cd||0);
    if(chant){
      specialRing(h,w,m,chant.radius,chant.color,.4);
      for(const o of companions(h,m,chant.radius)){o.chantUntil=w.t+chant.dur;o.chantBoost=chant.boost;}
      const owner=h.groups?.[m.packId]||m.siege?.invasion||m;
      if(hornCall && !owner.hornUsed){
        owner.hornUsed=true;
        if(h.active+(h.siegeCount||0)<=hornCall.maxActive)
          summon(w,h,m,hornCall.mix.flatMap(([kind,n])=>Array(n).fill(kind)),hornCall.spawnDist);
      }
    }else{
      for(const a of h?.party?.length?[...w.players,...h.party.filter(o=>!(o.restUntil>w.t))]:w.players){
        if(a.dead || a.hp<=0 || h?.cave && !a.caveInput || distance(a,m)>(rule.selfRadius||rule.radius||rule.range) || (!a.ally && h?.available && !h.available(a,w)))continue;
        const mult=rule.selfMult||rule.mult||1;
        if(h)hurt(a,w,m,h.bite*mult);
        else api.bossAddHit(a,m,mult);
        if(shieldBash){const len=distance(a,m)||1;move(a,(a.x-m.x)/len*rule.push,(a.y-m.y)/len*rule.push,a.hordeOpen||m.hordeOpen||(h?h.open:api.allyOpen)||open);}
      }
      if(volatile && !m.dead){
        m.selfBlast=true;
        if(m.monolithAdd)api.selfDestruct(m);
        else hit(p,w,m,m.hp+1,false,api,{selfBlast:true},true);
      }
    }
    return true;
  }
  function hit(p,w,m,amount,finish,api,source,skill=false,capped=false) {
    if(m.dead) return;
    const owner=p?.ally?w.players.find(o=>o.id===p.ownerId) || w.localActor || p:p;
    if(p && !p.ally && p.escortRed==null) p.lastCombatAt=w.t;
    twoCombat(p,w);
    const h=w.horde || w.fieldHorde,d=distance(p,m)||1,dx=(m.x-p.x)/d,dy=(m.y-p.y)/d;
    const breaker=m.d.shieldBreak;
    if(!source?.backfire && !source?.selfBlast && m.vulnUntil>w.t)amount*=1+m.vuln;
    if(m.brewVulnUntil>w.t)amount*=1+Math.min(.15,m.brewVuln||0);   // v2.45b 행상 산성(겹쳐도 15%)
    if(m.innerBoss)amount=window.InnerSanctum.damage(w,m,amount);   // v2.46b 내성 쌍보스 감쇄·혈맹 결계막
    if(m.throneBoss)amount=window.DemonThrone.damage(w,m,amount);   // v2.47c 마왕 강행 감쇄·변신·약점·과열
    if(m.challenger)amount=window.DemonThrone.heroDamage(m,amount);   // v2.50c 왕좌 지키기: 마왕(나)의 공격 배율
    if(h?.cave?.abyss && !source?.abyss)amount=window.Abyss.dealt(w,h.cave,p,m,amount);   // v2.49b 공성 강타·선봉 합창·강철 맹약
    if(breaker && !m.shieldBroken && !source?.backfire){
      if(finish || source?.lv===3 || source?.skill || source?.finish || source?.swing && !source.swing.basic || skill && !source?.basicTap && !source?.bowBolt){
        m.shieldBroken=true;m.guardBreakAt=w.t;m.specialAct='hitH';m.specialActUntil=w.t+.35;m.castEnds=0;
        m.vulnUntil=w.t+breaker.vulnDur;m.vuln=breaker.vuln;
        move(m,dx*breaker.pushBack,dy*breaker.pushBack);if(!m.siege)index(h,m);
        specialRing(h,w,m,1,'#e9f1fb',.35);
      }else if(!source?.frontReduced && -dx*(m.facingX??(m.face||1))-dy*(m.facingY||0)>=0){
        amount*=1-m.d.frontReduce;specialRing(h,w,m,.55,'#ffd266',.15);
      }
    }
    // v2.22g 들판 무리 소속이 아닌 몹(넘침 무리·땅 보스와 졸개)은 게임 쪽 피해 처리로: 그래야 갑옷·부위·처치가 제대로 된다.
    if(m.siege?.invasion || p?.ally && m.siege || !h.cave && h.byId && h.byId.get(m.id)!==m){
      const before=m.hp;api.siegeHit(p,m,amount,{frontReduced:true,backfire:source?.backfire});
      if(m.dead)h.totals.kills++;
      return Math.min(before,Math.max(0,before-m.hp));
    }
    const cap=capped?amount:Infinity;
    if(m.boss && h.cave?.dungeon==='mine'){const d=DATA.HORDE_ROOM_DEVICES.powder;amount*=m.exposed>w.t?d.exposed:d.armor;}
    if(m.armor && !m.d.shieldBreak && !(m.shieldOff>w.t) && !skill && weaponOf(p,w)===0) amount*=1-CaveRooms.config[h.cave.dungeon].wideReduction;
    if(!source?.backfire && m.breakBonusUntil>w.t) amount=Math.round(amount*DATA.FEEL.react.breakDmg);
    if(!source?.backfire && !(m.vulnUntil>w.t) && m.d.tier==='minion' && m.stunUntil>w.t) {
      amount*=1+C.comboBonus;h.comboUntil=w.t+C.comboLabel;
    }
    if(h.loop && m.packId!=null) {
      const camp=h.groups?.[m.packId]?.camp;
      if(camp) camp.engagedAt ??= w.t;
    }
    if(m.strongholdId){
      const c=w.strongholds[m.strongholdId];
      if(w.players.includes(owner) && !c.contributors.includes(owner.id))c.contributors.push(owner.id);
    }
    if(h.groups?.[m.packId]?.type==='roadAnimal')h.groups[m.packId].state='chase';
    else if(p?.ally && h.groups?.[m.packId]?.state==='idle'){
      const grp=h.groups[m.packId];
      if(grp.route)grp.route.phase=patrolPhase(grp,w.t);
      grp.state='chase';if(grp.camp)grp.camp.engaged=true;
    }
    let isCrit=false;
    if(!capped && !source?.backfire && !source?.selfBlast && !source?.noCrit && !source?.reflect && !p?.ally && p?.escortRed==null && window.GAME?.rollCrit?.(p,w)){
      isCrit=true;
      amount*=DATA.STATS.crit.mult;
      if(source && typeof source==='object') source.crit=true;
    }
    amount=Math.min(amount,cap)*(m.frenzy && !source?.backfire?1.5:1);
    if(h.cave && !source?.selfBlast && !source?.backfire && amount>=m.hp){
      const captain=HordeCave.cover(w,m);
      if(captain){
        if(!h.cave.coverShown){owner.callout={text:'정예가 호위를 감싼다',until:w.t+C.calloutTime};h.cave.coverShown=true;}
        const through=amount-m.hp+1;
        m.hp=1;m.hitT=.12;
        hit(p,w,captain,through,false,api,{...(source||{}),noCrit:true},true);
        return amount;
      }
    }
    if(m.packId!=null && h.holds && amount>0 && !source?.selfBlast) {
      const hold=h.holds.get(h.groups[m.packId]?.holdId);
      if(hold && hold.state!=='cooldown' && w.players.includes(owner)) hold.contributors.add(owner.id);
    }
    if(m.boss && h.cave?.fight?.action?.type==='shield' && h.cave.bossId===m.id) amount=BOSS_PARTS.shieldHit(h.cave.fight,amount,window.FieldRaid?.bonus(owner,w,'west')?.shieldExtraHit);   // v2.30b 레이드 보스 방패: 반감, 맞을수록 깨짐
    else if(m.bossFight?.action?.type==='shield') amount=BOSS_PARTS.shieldHit(m.bossFight,amount,FieldRaid.bonus(owner,w,'west')?.shieldExtraHit);   // v2.35b 필드 레이드 수호자 방패
    if(m.ward) amount*=m.ward;   // v2.35b 사방 결속·강철 외피
    m.hp-=amount;m.hitT=.12;
    if(!skill && m.elite && m.hp>0 && m.breakUntil<=w.t) api.poise(m,finish?12:6);
    if(!skill) emit(h,{type:'number',x:m.x,y:m.y,value:amount,lethal:m.hp<=0,crit:isCrit});
    if(m.hp<=0) {
      if(m.packId!=null && !m.revived && !source?.selfBlast) api.kill(m,source,owner);
      m.dead=true;m.fell=w.t;index(h,m);h.active--;
      if(source?.selfBlast && !m.revived && m.packId!=null && (h.layoutVersion===200 || h.groups[m.packId]?.holdId))huntKill(owner,w,m);
      monsterDeath(w,h,m,owner,source?.selfBlast);
      if(!m.selfBlast && !m.alarm && !m.revived && !m.endlessSpawn){h.totals.kills++;h.kills.push(w.t);}
      if(!p?.ally && m.packId==null && !m.selfBlast && !m.alarm && !m.revived && !m.endlessSpawn) KnightGear.healKill(p,w.t,twoActive(p,w) && h.cave?.dungeon==='cave'?T.cave.killHeal:Infinity);
      if(h.cave?.altar && !m.guardian && !m.boss && !m.remnant && !m.selfBlast && owner.hp>0){
        const heal=FieldRaid.bonus(owner,w,'south')?.killHealAdd;
        if(heal)owner.hp=Math.min(owner.maxhp,owner.hp+heal);
      }
      h.onKill?.(owner,h.totals.kills,m);
      const length=m.elite?0:C.flight[m.serial%2];
      m.flightX=dx*length/C.flightTime;m.flightY=dy*length/C.flightTime;
      if(m.elite && (--h.elites===0 || m.packId!=null) && !(m.packId!=null && h.layoutVersion===200) && !bowActor(owner) && !spellActor(owner) && !h.escape && !h.cave && !twoActive(owner,w)) for(const o of nearby(h,m.x,m.y,C.scatterRadius)) if(!o.elite && o.packId===m.packId) o.flee=w.t+C.scatter;
      if(skill && !m.selfBlast && !m.revived && !m.endlessSpawn && !source?.bowBolt && !source?.basicTap) h.skillKills.push(w.t);
      else if(!source?.bowBolt) emit(h,{type:'death',x:m.x,y:m.y,kind:m.kind});
    } else if(!skill) {
      const length=m.boss || m.d.tier==='elite'?0:m.d.tier==='minion'?C.push[finish?2:h.settings.push]:C.normalPush;
      if(length && m.guardBreakAt!==w.t) {shove(h,m,dx,dy,length,w.t);m.staggerUntil=w.t+C.chainStun;}
    }
    return amount;
  }
  function hookMinion(p,w,h,m,amount) {
    if(!amount || m.dead || m.d.tier!=='minion') return;
    const d=distance(p,m)||1,step=Math.min(d,amount);
    move(m,(m.x-p.x)*amount/d,(m.y-p.y)*amount/d);index(h,m);gearCall(p,w,'hook'); // 갈고리 창: 더 밀침(2026-12-07)
  }
  function swing(p,w,target,api) {
    const h=w.horde || w.fieldHorde,s=h.settings,rule=basicRule(p,w),range=basicRange(p,w,api)*(api.reachScale||1);
    if(!rule && p.cls!=='archer') {if(target) api.basic(target);return;}
    const mode=s.mode,chain=w.t-(p.lastSwing ?? -Infinity)<=C.comboGap?(p.comboIndex||0)+1:1;
    p.comboIndex=chain;p.lastSwing=w.t;
    const counter=weaponOf(p,w)===2 && p.shieldHits>=C.shield.counterHits && w.t>=(p.counterAt || 0);
    if(counter) {p.shieldHits=0;p.counterAt=w.t+C.shield.counterGap;callout(p,w,'되받아치기');}
    const rage=weaponOf(p,w)===0 && p.rageUntil>w.t;
    const finish=counter || rage || rule && (mode===0 || mode===3) && chain%rule[3]===0;
    if(target) {const d=distance(p,target)||1;p.aimX=(target.x-p.x)/d;p.aimY=(target.y-p.y)/d;}
    const dx=p.aimX,dy=p.aimY;
    p.face=dx-dy>=0?1:-1;p.atkCd=1/(api.speed(p)*(p.caveInput?.hasteUntil>w.t?CaveRooms.config[h.cave.dungeon].haste:1));p.attackT=p.attackDur=Math.min(.4,p.atkCd*.8);
    p.trialFinisher=!!finish;p.swingKind=finish?'horiz':'over';p.lastHeavy=false;p.atkHitP=.42;p.tech.alt=!p.tech.alt;
    let targetIds;
    if(!counter && !rage && (!rule || mode===2)) targetIds=nearest(h,p,range).slice(0,rule?Math.min(3,rule[0])+KnightGear.bonus(p,'multi'):2).map(m=>m.id);
    else if(mode===3 && !finish && !KnightGear.bonus(p,'multi')) targetIds=[target?.id ?? nearest(h,p,range)[0]?.id];
    p.hordeSwing={at:w.t+p.attackDur*.42,targetId:target?.id,targetIds,dx,dy,mode,finish:!!finish,counter,rage,range};
    if(weaponOf(p,w)===1) p.tech.impactAt=p.hordeSwing.at;
    h.totals.swings++;
  }
  function combatMember(h,id){return h.byId.get(id) || (id!=null && h.invasionTargets?.().find(m=>m.id===id));}
  function impact(p,w,attack,api) {
    const h=w.horde || w.fieldHorde,rule=basicRule(p,w),{dx,dy,mode,finish,range}=attack;
    if(h.cave) HordeCave.ignite(w,p);
    const multi=mode===2 || !rule;
    let foes=attack.targetIds ? attack.targetIds.map(id=>combatMember(h,id)).filter(m=>m && !m.dead)
      : nearest(h,p,attack.counter?C.shield.counterRadius*(attack.reachScale||1):finish?C.finishRadius*(attack.rage?C.sword.rageRange:1)*(attack.reachScale||1):range);
    const target=combatMember(h,attack.targetId);
    if(target && foes.includes(target) && !multi) foes=[target,...foes.filter(m=>m!==target)];
    if(!finish && !multi && mode!==3) foes=foes.filter(m=>{
      const x=m.x-p.x,y=m.y-p.y,dot=x*dx+y*dy;
      return rule[1] ? dot>=Math.hypot(x,y)*Math.cos(rule[1]*Math.PI/360) : dot>=0 && Math.abs(x*dy-y*dx)<=C.lineWidth;
    });
    const max=attack.counter?C.shield.counterCap:finish?C.finishCap:!rule?2:multi?Math.min(3,rule[0]):mode===3?1:rule[0];
    const bare=weaponOf(p,w)===-2;
    const wideGain=power(p,w,'wide'),wide=wideGain>=1?wideGain:wideGain && !attack.counter?((p.wideSwing=(p.wideSwing|0)+1)%2===0?1:0):0; // +4는 2타마다
    const extra=KnightGear.bonus(p,'multi')+wide+(finish?0:power(p,w,'pierce'))+Number(p.boilUntil>w.t && !!power(p,w,'boil'));
    foes=foes.slice(0,bare?1:max+extra);
    if(attack.twoScale!=null && buff(p,w).leech)p.hp=Math.min(p.maxhp,p.hp+foes.length*buff(p,w).leech);
    const before=h.totals.kills,startEvent=h.events.length;
    const scale=w.horde || p.cls==='knight' || pedActor(p) ? aoeScale(w) : 1;
    for(const [i,m] of foes.entries()) {
      const share=(bare?K.bareDamage:attack.counter?C.shield.counterDamage*scale:finish?C.finishDamage*scale:i?(rule?.[2] ?? C.split):1)*(attack.twoScale??1);
      if(!rule) api.arrow(p,m,share,i);
      else if(api.strike && attack.twoScale==null) api.strike(p,m,share,finish,i===0,foes.length);
      else hit(p,w,m,api.damage(p,m,share),finish,api);
      if(m.d.tier==='minion' && !m.dead) {
        const frost=finish && power(p,w,'frost'),hook=power(p,w,'hook');
        if(frost) {slow(m,w,frost,K.frostSpeed[frost===K.recipes.frost[4][1]?1:0]);gearCall(p,w,'frost');}
        if(hook) hookMinion(p,w,h,m,hook);
      }
    }
    if(extra>KnightGear.bonus(p,'multi') && foes.length>max) gearCall(p,w,wide?'wide':power(p,w,'pierce')?'pierce':'boil');
    h.totals.hits+=foes.length;if(foes.length>=2) h.totals.multi++;
    const kills=h.totals.kills-before;
    feed(p,w,kills);
    if(attack.rage || attack.counter) for(let i=0;i<kills;i++) h.skillKills.push(w.t);
    if(kills>=3) for(let i=h.events.length-1;i>=startEvent;i--) if(h.events[i].lethal) h.events.splice(i,1);
    emit(h,{type:'swing',radius:attack.counter?C.shield.counterRadius:attack.rage?C.finishRadius*C.sword.rageRange:undefined,x:p.x,y:p.y,dx,dy,finish,range,angle:rule?.[1],hits:foes.length,material:foes[0]?.d.material,kills});
  }
  function shieldDamage(p,w,value) {
    if(twoActive(p,w)){value*=buff(p,w).taken||1;if(Object.values(twoState(p,w).holds).some(h=>!h.fired))value*=T.guardHold;}
    if(bowActor(p)){
      const two=twoActive(p,w);
      value*=1-(two?twoStage(twoState(p,w),'red')*T.jobs.crossbow.guard:(p.heat||0)*B.heat.guard);
      if(p.gear?.shield && bowWeapon(p)?.push) value*=B.shield;
      if(!two && value>0) addHeat(p,B.heat.hurt);
      return value;
    }
    if(boneActor(p) && p.gear?.shield && twoActive(p,w))value*=DATA.SKILL_MASTERY.shieldTaken(p.cls,p.gear.weapon?.kind);
    if(pedActor(p) && p.gear?.shield && KnightGear.oneHand(p.gear.weapon?.kind) && twoActive(p,w))value*=T.jobs.peddler.shieldTaken;   // v2.45c 곤봉+방패 -20%
    if(!p.ally && weaponOf(p,w)===2) {
      value*=twoActive(p,w)?T.jobs.knight.shieldTaken:C.shield.taken;p.shieldHits=Math.min(C.shield.counterHits,(p.shieldHits || 0)+1);
    }
    if(p.tauntingUntil>w.t && (w.horde || fieldKnight(p,w))) {
      value*=C.shield.tauntTaken;
      const call=power(p,w,'call');if(call) value*=K.callTaken[call===K.recipes.call[4][1]?1:0]; // 부르는 방패
    }
    return value;
  }
  function twoCounter(p,w,m,api){
    const k=buff(p,w);
    if(!k.reflect || !m?.d || m.dead || p.twoFight.counterAt>w.t)return;
    p.twoFight.counterAt=w.t+(k.gap||0);
    const h=w.horde||w.fieldHorde,wheelMult=window.GAME?.spiWheelMult?window.GAME.spiWheelMult(p):1;
    let total=0,crit=false;
    for(const foe of k.gap?targets(h,p,k.r,T.cap):[m]){
      const sh=spellHit(p,w,foe,k.reflect*wheelMult,api);
      total+=sh.dealt;if(sh.crit)crit=true;
      if(k.stun)stun(foe,w,k.stun,api);
    }
    if(total)emit(h,{type:'number',x:p.x,y:p.y,value:Math.round(total),crit});
    twoFx(w,h,p,'hit_spark',p.twoFight.buffLevel,T.visual.tap);
  }
  function hurt(p,w,m,value,cap) {
    if(p && !p.ally && p.escortRed==null) p.lastCombatAt=w.t;
    twoCombat(p,w);
    if(m?.brewAtkCutUntil>w.t)value*=1-Math.min(.15,m.brewAtkCut||0);   // v2.45b 행상 약 안개: 적 공격력 -12~15%
    if(m.packId!=null || m.siege?.invasion || m.monolithAdd) {m.attackAt=w.t;w.fieldHorde.hurt(p,w,m,value);return;}
    if(twoActive(p,w) && w.horde?.twoApi)twoCounter(p,w,m,w.horde.twoApi);
    if(m.role==='wraith' && p.caveInput)p.caveInput.slowUntil=w.t+CaveRooms.config.crypt.wraithDuration;
    if(m.boss && w.horde?.cave?.dungeon==='crypt')value*=1+DATA.HORDE_ROOM_DEVICES.stone.bonus*w.horde.cave.objects.filter(o=>o.kind==='stone' && o.hp).length;
    if(w.horde?.cave?.throne?.defend || w.horde?.cave?.keep)value=window.DemonThrone.heroTaken(w,value);   // v2.51a 침공 지휘도 마왕 배율   // v2.50c 마왕 체력 배율(받는 피해를 나눔)
    if(w.horde?.cave?.abyss)value=window.Abyss.taken(w,w.horde.cave,p,m,value);   // v2.49b 패턴 단 배율·동료 감쇄·한 방 상한 42%
    value=shieldDamage(p,w,value*(m.attackMul||1));
    const balanced=twoActive(p,w) && w.horde?.cave?.dungeon==='cave';
    if(balanced){
      let defense=KnightGear.bonus(p,'def');
      for(const slot of ['armor','shield','belt']){
        const it=p.gear?.[slot];
        if(it && (slot!=='shield' || KnightGear.oneHand(p.gear.weapon?.kind)))defense+=DATA.GEAR.armorBonus(it.lv);
      }
      const d=T.cave;
      value*=d.jobTaken[p.cls]*Math.max(d.minTaken,d.defK/(d.defK+defense)*(1-KnightGear.bonus(p,'reduce')/100));
    }else if(w.horde?.cave){
      let defense=KnightGear.bonus(p,'def');
      for(const slot of ['shield','armor','belt']){
        const it=p.gear?.[slot];
        if(it?.grade && (slot!=='shield' || KnightGear.oneHand(p.gear.weapon?.kind))) defense+=KnightGear.stat(it);
      }
      const steel=window.FieldRaid?.bonus(p,w,'west');
      if(steel)defense+=steel.defAdd;
      if(defense)value=Math.max(1,value-defense);
      if(steel)value*=1-steel.cutPct/100;
    }
    value=GAME.brewIncoming(p,w,value,balanced);
    if(cap!=null)value=Math.min(value,p.maxhp*cap);
    const reflected=KnightGear.bonus(p,'reflect');
    if(reflected && m.d && !m.dead) hit(p,w,m,reflected,false,{},{reflect:true,noCrit:true},true);
    const h=w.horde || w.fieldHorde,loss=Math.min(Math.max(0,p.hp-(m.nonlethal?1:h.escape || h.cave?0:1)),value);
    p.hp-=loss;p.hitT=.09;m.attackAt=w.t;
    if(loss>0 && !p.ally)boneHurt(p,w);   // v2.35b 혼백 공명
    if(p.ally) {
      if(loss>0) p.hurtAt=w.t;
      if(p.hp<=1) {p.restUntil=w.t+(p.restSec || C.partyRest);p.downAt=w.t;p.hp=1;}
      return;
    }
    h.damage.push([w.t,loss]);emit(h,{type:'hurt',x:p.x,y:p.y,value:loss});
  }
  function frontLimit(a,h) {
    return a.escortRed!=null ? 4 : a.ally ? a.role.front : C.front[h.settings.front]-(h.groups?KnightGear.power(a,'thick'):0);
  }
  function canBite(p,w,h) {
    const log=p.hordeBites || (p.hordeBites=[]);
    while(log.length && w.t-log[0]>=C.attackEvery) log.shift();
    if(log.length>=frontLimit(p,h)) return false;
    log.push(w.t);return true;
  }
  // Traverse every intersected cell, including both neighbours at a corner.
  function shotClear(h,x,y,tx,ty) {
    let i=Math.floor(x),j=Math.floor(y);
    const ex=Math.floor(tx),ey=Math.floor(ty),dx=tx-x,dy=ty-y,sx=Math.sign(dx),sy=Math.sign(dy);
    const stepX=dx?Math.abs(1/dx):Infinity,stepY=dy?Math.abs(1/dy):Infinity;
    let nextX=dx?((sx>0?i+1:i)-x)/dx:Infinity,nextY=dy?((sy>0?j+1:j)-y)/dy:Infinity;
    while(i!==ex || j!==ey) {
      if(Math.abs(nextX-nextY)<1e-10 && i!==ex && j!==ey) {
        if(!h.shotTile(i+sx,j) || !h.shotTile(i,j+sy)) return false;
        i+=sx;j+=sy;nextX+=stepX;nextY+=stepY;
      } else if(j===ey || (i!==ex && nextX<nextY)) {i+=sx;nextX+=stepX;}
      else {j+=sy;nextY+=stepY;}
      if(!h.shotTile(i,j)) return false;
    }
    return true;
  }
  function advanceShots(h,w,targets) {
    const b=C.shot;
    for(const s of h.shots) {
      if(!s.phase) continue;
      const p=targets.get(s.target),m=h.byId.get(s.source);
      if(!p || p.dead || p.hp<=0) {s.phase=null;continue;}
      if(s.phase==='aim') {
        if(!m || m.dead || m.packId!=null && h.groups?.[m.packId]?.state!=='chase' || m.stunUntil>w.t || m.staggerUntil>w.t ||
          m.breakUntil>w.t || m.flee>w.t || m.tauntUntil>w.t || distance(m,p)>(m.d?.shotColor?m.d.range:b.max) || distance(m,p)<b.min) {s.phase=null;continue;}
        s.x=m.x;s.y=m.y;s.tx=p.x;s.ty=p.y;
        if(w.t+1e-9<s.at) continue;
        if(!shotClear(h,s.x,s.y,s.tx,s.ty)) {s.phase=null;continue;}
        s.phase='flight';s.last=w.t;s.at=w.t+b.flight;m.attackAt=w.t;m.shotReady=w.t+b.cooldown/(m.chantUntil>w.t?1+m.chantBoost:1);
      } else if(w.t+1e-9>=s.at) {
        if(Math.hypot(p.x-s.tx,p.y-s.ty)<=b.radius && canBite(p,w,h))
          h.hurt(p,w,m || {id:s.source,x:s.x,y:s.y},h.bite*b.damage);
        s.phase=null;
      }
    }
  }
  function shooter(m,p,w,h,dt,dx,dy,d) {
    const b=C.shot;
    if(d<b.min) {m.rangeMove=0;return;} // 붙으면 도망가지 않고 그 자리에 선다
    else if(d>(m.d.shotColor?m.d.range:b.max)) m.rangeMove=1;
    else if(m.rangeMove===1 && d<=b.outer || m.rangeMove===-1 && d>=b.inner) m.rangeMove=0;
    if(m.rangeMove) {
      const step=C.speed*dt*(m.roomSpeed||1)*(h.cave?.brazier && !h.cave.lit?DATA.HORDE_CAVE.darkSpeed:1)*(m.slowUntil>w.t?m.slowMul:1)*m.rangeMove/d,x=m.x,y=m.y;
      move(m,dx*step,dy*step);
      if(m.x===x && m.y===y) {
        move(m,-dy*step,dx*step);
        if(m.x===x && m.y===y) move(m,dy*step,-dx*step);
      }
      index(h,m);return;
    }
    if(w.t<m.shotReady || w.t<m.ready) return;
    let free=null,used=0;
    for(const s of h.shots) {
      if(s.phase==='aim' && s.source===m.id) return;
      if(s.phase || w.t-s.last<b.window) {if(s.target===p.id) used++;}
      else free=s;
    }
    if(free && used<(p.escortRed!=null?b.perEscort:b.perActor) && shotClear(h,m.x,m.y,p.x,p.y))
      Object.assign(free,{phase:'aim',source:m.id,target:p.id,x:m.x,y:m.y,tx:p.x,ty:p.y,at:w.t+b.aim});
  }
  function steer(m,p,w,front,dt,api) {
    const h=w.horde || w.fieldHorde,dx=p.x-m.x,dy=p.y-m.y,d=Math.hypot(dx,dy)||.001;
    if((m.stunUntil>w.t) || w.t<m.staggerUntil || w.t<m.breakUntil) {
      if(m.castEnds){m.castEnds=m.specialActUntil=0;m.specialReady=w.t+(m.d.chant?.every||0);}
      m.tell=0;return;
    }
    m.facingX=dx/d;m.facingY=dy/d;
    const canShoot=h.shots && (!h.guardShotsOnly || m.guard);
    const group=h.groups?.[m.packId];
    if(m.wavePart===2 && !group?.released)return;
    if(monsterAction(m,p,w,h,d,api))return;
    const haste=m.chantUntil>w.t?1+m.chantBoost:1;
    const opening=group?w.t-group.chaseAt:Infinity;
    const speed=haste*(m.ambushBoostUntil>w.t?1.4:m.wavePart===2 && group?.rushUntil>w.t?1.25:
      group?.formation==='giant_retinue' && m.central ? .75:
      group?.formation==='giant_retinue' && opening<1.8 && m.role!=='shooter'?1.12:
      group?.formation==='shield_wall' && m.d.shield ? .85:1);
    dt*=speed;
    if(group?.formation==='warband_chanter' && m.d.chant){
      if(d<=2.6){
        if(m.d.shotColor && canShoot)shooter(m,p,w,h,0,dx,dy,d);
        return;
      }
    }
    if(h.cave?.map.freeRoam && d>1.5 && !shotClear(h,m.x,m.y,p.x,p.y)){
      const at=CaveGround.nextStep(h.cave,m,p);
      if(at){
        const length=distance(m,at)||1,step=Math.min(length,C.speed*dt*(m.roomSpeed||1));
        move(m,(at.x-m.x)*step/length,(at.y-m.y)*step/length);index(h,m);
      }
      return;
    }
    if(m.kind==='quillboar' && d<1.3 && w.t>=m.ready){
      m.specialAct='atkB';m.specialActUntil=w.t+.3;m.ready=w.t+C.attackEvery/haste;
      if(canBite(p,w,h))hurt(p,w,m,h.bite);return;
    }
    if((m.role==='shooter' || m.d.shotColor) && !(group?.formation==='warband_chanter' && m.d.chant) && canShoot && !m.frenzy && !(m.tauntUntil>w.t || m.flee>w.t)) {
      m.face=dx-dy>=0?1:-1;shooter(m,p,w,h,dt,dx,dy,d);return;
    }
    const lead=m.elite || front.has(m);
    if(m.midBoss && m.tell && w.t>=m.tell){
      for(const a of h.party?.length?[...w.players,...h.party.filter(o=>!(o.restUntil>w.t))]:w.players)if(!a.dead && distance(a,m)<=C.eliteRange && canBite(a,w,h))
        hurt(a,w,m,(a.maxhp ?? a.max)*C.eliteDamage);
      m.tell=0;m.ready=w.t+C.eliteGap;
    }
    if(m.elite && m.tell && w.t>=m.tell) {
      if(d<C.eliteRange && (m.packId==null || canBite(p,w,h))) {
        hurt(p,w,m,(p.maxhp ?? p.max)*(h.eliteDamage ?? C.eliteDamage));
        if(!h.cave || !p.lockT) p.lockT=h.cave?DATA.HORDE_CAVE.lockMax:C.eliteInterrupt;
        p.hordeSwing=null;if(p.tech) p.tech.pending=null;
      }
      m.tell=0;m.ready=w.t+C.eliteGap;
    }
    if(lead && !(m.flee>w.t) && d<=C.reach && w.t>=m.ready) {
      if(m.elite) {if(!m.tell) m.tell=w.t+C.eliteWind;}
      else {
        if(twoActive(p,w) && h.cave?.dungeon==='cave' && m.firstBiteAt==null)m.firstBiteAt=w.t+T.cave.firstBite;
        if(!(m.firstBiteAt>w.t) && canBite(p,w,h)) {hurt(p,w,m,h.bite);m.ready=w.t+C.attackEvery/haste;}
      }
    }
    if(m.tell) return;
    let vx=dx/d,vy=dy/d;
    // 가까운 무리는 매 틱, 먼 무리는 3틱에 한 번 이웃을 본다.
    const near=d<C.far && (d<C.packNear || (h.tick+m.serial)%3===0) ? nearby(h,m.x,m.y,C.radius*2.3,h.neighbors) : null;
    if(!m.elite && m.flee>w.t) {vx=-vx;vy=-vy;}
    else if(d<=C.holdRadius) {vx=0;vy=0;}
    else if(!m.elite) {
      // 뒷줄도 물러서 있지 않고 몸이 닿을 때까지 밀착한다. 앞이 막히면 밀고 들어가지 않고 옆으로 돌아 빈자리를 메운다.
      let blocked=false;
      if(near) for(const o of near) if(o!==m && !o.dead && (o.x-m.x)*vx+(o.y-m.y)*vy>C.radius*.8) {blocked=true;break;}
      const inward=blocked ? 0 : Math.min(1,(d-C.holdRadius)*4+.15),turn=blocked ? (m.serial&1 ? .6 : -.6) : 0;
      vx=vx*inward-dy/d*turn;vy=vy*inward+dx/d*turn;
    }
    if(m.flankSide && opening<1.6 && d>1){
      const side=m.flankSide*1.8,tx=dx-dy/d*side,ty=dy+dx/d*side,len=Math.hypot(tx,ty);
      vx=tx/len;vy=ty/len;
    }
    const step=C.speed*dt*(m.roomSpeed||1)*(h.cave?.brazier && !h.cave.lit?DATA.HORDE_CAVE.darkSpeed:1)*(m.slowUntil>w.t?m.slowMul:1)/Math.max(1,Math.hypot(vx,vy));
    move(m,vx*step,vy*step);
    // 걸은 뒤에 겹친 만큼 자리를 직접 되민다(속도에 더하기만 하면 수백 마리가 한 점에 포개진다).
    if(near) {
      let px=0,py=0;
      for(const o of near) if(o!==m) {
        const a=m.x-o.x,b=m.y-o.y,r=Math.hypot(a,b)||.001;
        if(r<C.radius*2) {const k=(C.radius*2-r)/r*C.pack;px+=a*k;py+=b*k;}
      }
      const e=Math.hypot(m.x-p.x,m.y-p.y)||.001;
      if(e<C.holdRadius) {px+=(m.x-p.x)/e*(C.holdRadius-e);py+=(m.y-p.y)/e*(C.holdRadius-e);}
      const n=Math.hypot(px,py);
      if(n>C.radius*2) {px*=C.radius*2/n;py*=C.radius*2/n;}
      if(n) move(m,px,py);
    }
    index(h,m);m.face=dx-dy>=0?1:-1;
  }
  function extraSiegeFoes(w,at,r,api) {
    if(w.horde || !w.sieges?.length) return [];
    const found=[];
    for(const sg of w.sieges) if(!sg.invasion) for(const m of sg.mons) {
      if(!m.dead && !m.gathering && (!api?.inTown?.(m.x,m.y) || m.outerIntruder || m.intruder) && (m.x-at.x)**2+(m.y-at.y)**2<=r*r) found.push(m);
    }
    return found;
  }
  function allyFoes(h,w,at,r,api) {
    const found=nearby(h,at.x,at.y,r).filter(m=>!m.dead);
    const extra=extraSiegeFoes(w,at,r,api);
    if(extra.length) for(const m of extra) if(!found.includes(m)) found.push(m);
    return found.sort((a,b)=>distance(a,at)-distance(b,at)||(a.serial||0)-(b.serial||0));
  }
  function pickAdvTarget(a,p,foes,ax,ay) {
    if(!foes.length) return null;
    const nat=a.nature || 'bold';
    if(nat==='focus') {
      if(p.target && !p.target.dead && foes.includes(p.target)) return p.target;
      const aimSpot={x:p.x+ax*2.2,y:p.y+ay*2.2};
      return foes.slice().sort((m,n)=>
        Number(!!(n.boss||n.midBoss||n.elite))-Number(!!(m.boss||m.midBoss||m.elite)) ||
        distance(aimSpot,m)-distance(aimSpot,n) ||
        m.hp-n.hp || (m.serial||0)-(n.serial||0))[0];
    }
    if(nat==='guard') {
      const rank=m=>distance(p,m)<=2.6?0:(m.role==='shooter' || m.d?.shotColor)?1:2;
      return foes.slice().sort((m,n)=>
        rank(m)-rank(n) || distance(p,m)-distance(p,n) || distance(a,m)-distance(a,n) || (m.serial||0)-(n.serial||0))[0];
    }
    const frontSpot={x:p.x+ax*1.5,y:p.y+ay*1.5};
    return foes.slice().sort((m,n)=>
      distance(a,m)-distance(a,n) || distance(frontSpot,m)-distance(frontSpot,n) || (m.serial||0)-(n.serial||0))[0];
  }
  function advNatureOffset(nature,idx) {
    const A=DATA.ADVENTURER;
    const base=A.natures[nature]?.slot || A.natures.bold.slot;
    const lateral=[-0.72,0.72,-1.32,1.32][idx%4];
    if(nature==='focus') return [base[0]-0.15*(idx>>1),(idx%2===0?1:-1)*(0.9+0.35*(idx>>1))];
    return [base[0],lateral];
  }
  function runAdventurerAttack(a,p,w,h,baseAtk,ax,ay,api) {
    const A=DATA.ADVENTURER;
    const wSpec=A.weapons[a.cls]?.[a.fieldWeapon] || A.weapons.knight[0];
    const inReach=allyFoes(h,w,a,wSpec.reach,api);
    if(!inReach.length) return false;
    const first=pickAdvTarget(a,p,inReach,ax,ay);
    if(!first) return false;
    const r=distance(a,first)||1,dx=(first.x-a.x)/r,dy=(first.y-a.y)/r;
    a.aimX=dx;a.aimY=dy;a.target=first;
    a.atkCd=wSpec.every;a.attackT=a.attackDur=.32;a.lastSwing=w.t;a.tech.alt=!a.tech.alt;
    const rawDmg=baseAtk*(wSpec.dmgMul||1)*(1+0.12*(a.gearTier||0));
    const deal=(m,mul=1)=>hit(a,w,m,Math.max(1,Math.round(rawDmg*mul)),false,api,{allyBasic:true,noCrit:true});
    if(a.cls==='knight') {
      if(a.fieldWeapon===1) {
        const line=inReach.filter(m=>{
          if(m===first) return true;
          const rx=m.x-a.x,ry=m.y-a.y,proj=rx*dx+ry*dy,perp=Math.abs(rx*dy-ry*dx);
          return proj>=-0.1 && proj<=wSpec.reach && perp<=(wSpec.lineWidth||0.55);
        });
        const list=[first,...line.filter(m=>m!==first)].slice(0,wSpec.targets);
        list.forEach((m,i)=>{
          deal(m,i?0.85:1);
          if(!m.dead && !m.siege) shove(h,m,dx,dy,wSpec.push||0.35,w.t);
        });
        a.advFx={kind:'line',x:a.x,y:a.y,tx:a.x+dx*wSpec.reach*.9,ty:a.y+dy*wSpec.reach*.9,color:'#dce8f5',t:w.t};
      } else {
        const cosHalf=Math.cos((wSpec.arc||130)*Math.PI/360);
        const cone=inReach.filter(m=>m===first || ((m.x-a.x)*dx+(m.y-a.y)*dy)>=(distance(a,m)||1)*cosHalf);
        const list=[first,...cone.filter(m=>m!==first)].slice(0,wSpec.targets);
        list.forEach((m,i)=>deal(m,i?0.85:1));
        a.advFx={kind:'arc',x:a.x,y:a.y,dx,dy,r:wSpec.reach*.75,arc:wSpec.arc||130,color:a.fieldWeapon===2?'#bfe6ff':'#dce8f5',t:w.t};
      }
    } else if(a.cls==='crossbow') {
      if(a.fieldWeapon===0) {
        const cosHalf=Math.cos((wSpec.arc||110)*Math.PI/360);
        const cone=[first,...inReach.filter(m=>m!==first && ((m.x-a.x)*dx+(m.y-a.y)*dy)>=(distance(a,m)||1)*cosHalf)];
        const counts=new Map();
        for(let k=0;k<(wSpec.pellets||3);k++) {
          const tgt=cone[k] || first;
          if(tgt.dead) continue;
          const prev=counts.get(tgt)||0;
          counts.set(tgt,prev+1);
          deal(tgt,prev?0.65:1);
        }
        a.advFx={kind:'fan',x:a.x,y:a.y,dx,dy,r:wSpec.reach*.7,color:'#f3e7b8',t:w.t};
      } else if(a.fieldWeapon===1) {
        const line=inReach.filter(m=>{
          if(m===first) return true;
          const rx=m.x-a.x,ry=m.y-a.y,proj=rx*dx+ry*dy,perp=Math.abs(rx*dy-ry*dx);
          return proj>=0 && proj<=wSpec.reach && perp<=(wSpec.lineWidth||0.5);
        }).sort((u,v)=>distance(a,u)-distance(a,v));
        const list=[first,...line.filter(m=>m!==first)].slice(0,wSpec.targets);
        list.forEach((m,i)=>deal(m,i?0.82:1));
        const endFoe=list[list.length-1];
        a.advFx={kind:'line',x:a.x,y:a.y,tx:endFoe.x,ty:endFoe.y,color:'#ffe599',t:w.t};
      } else {
        const second=inReach.find(m=>m!==first) || first;
        deal(first,1);
        if(!first.dead && !first.siege) shove(h,first,dx,dy,wSpec.push||0.25,w.t);
        if(!second.dead) {
          deal(second,second===first?0.85:1);
          if(second!==first && !second.dead && !second.siege) {
            const sr=distance(a,second)||1;
            shove(h,second,(second.x-a.x)/sr,(second.y-a.y)/sr,wSpec.push||0.25,w.t);
          }
        }
        a.advFx={kind:'double',x:a.x,y:a.y,tx:first.x,ty:first.y,color:'#bfe6ff',t:w.t};
      }
    } else {
      if(a.fieldWeapon===0) {
        const list=[first,...allyFoes(h,w,first,wSpec.area||1.6,api).filter(m=>m!==first)].slice(0,wSpec.targets);
        list.forEach((m,i)=>deal(m,i?0.72:1));
        a.advFx={kind:'ring',x:first.x,y:first.y,ax:a.x,ay:a.y,r:(wSpec.area||1.6)*.7,color:'#8be9fd',t:w.t};
      } else if(a.fieldWeapon===1) {
        const list=[first,...allyFoes(h,w,first,wSpec.area||1.7,api).filter(m=>m!==first)].slice(0,wSpec.targets);
        list.forEach((m,i)=>{
          deal(m,i?0.75:1);
          if(i>0 && !m.dead && !m.siege && !m.boss) {
            const px=first.x-m.x,py=first.y-m.y,pd=Math.hypot(px,py);
            if(pd>0.2) {
              const pullStep=Math.min(pd-0.18,wSpec.pull||0.38);
              move(m,px/pd*pullStep,py/pd*pullStep);index(h,m);
            }
          }
        });
        a.advFx={kind:'ring',x:first.x,y:first.y,ax:a.x,ay:a.y,r:(wSpec.area||1.7)*.7,color:'#c77dff',t:w.t};
      } else {
        const chain=[first],visited=new Set([first]);
        let cur=first;
        while(chain.length<wSpec.targets) {
          const hop=allyFoes(h,w,cur,wSpec.chainRange||2.4,api).find(m=>!visited.has(m));
          if(!hop) break;
          visited.add(hop);chain.push(hop);cur=hop;
        }
        chain.forEach((m,i)=>deal(m,Math.max(0.55,1-i*0.15)));
        a.advFx={kind:'chain',pts:[[a.x,a.y],...chain.map(m=>[m.x,m.y])],color:'#9be9ff',t:w.t};
      }
    }
    return true;
  }
  // 동료: 주인공이 보는 방향 기준 자리로 따라붙어 가까운 적을 친다. 체력이 바닥나면 잠깐 쉬었다 돌아온다.
  function party(p,w,dt,api) {
    if(!w.horde) {
      const h=w.fieldHorde;
      if(!h || h.layoutVersion!==200 && !h.partyField) return;   // v2.48v 새 성 1단계 분지도
      const fp=!p.dead && !p.interior && p.fieldParty;
      const rawSlots=fp && fp.enabled!==false
        ?(Array.isArray(fp.slots)?fp.slots:Array.isArray(fp.members)?fp.members.map(id=>({kind:'resident',id})):[])
        :[];
      const A=DATA.ADVENTURER;
      const rosterMap=p.adventurers?.length?new Map(p.adventurers.map(u=>[u.id,u])):null;
      const slots=rawSlots.filter(s=>s && (s.kind==='resident'?(Number.isInteger(s.id) && s.id>=0 && s.id<4):(s.kind==='adventurer' && rosterMap?.has(s.id)))).slice(0,A.partyCap);
      let mine=h.party.filter(a=>a.ownerId===p.id);
      if(!slots.length) {
        if(mine.length) h.party=h.party.filter(a=>a.ownerId!==p.id);
        return;
      }
      const slotKey=s=>s.kind==='adventurer'?'a:'+s.id:'r:'+s.id;
      const unitKey=a=>a.advId?'a:'+a.advId:'r:'+a.resident;
      const openTile=api?.allyOpen || h.open;
      if(mine.length!==slots.length || mine.some((a,i)=>unitKey(a)!==slotKey(slots[i]))) {
        const prev=new Map(mine.map(a=>[unitKey(a),a]));
        mine=slots.map((slot,idx)=>{
          const key=slotKey(slot),old=prev.get(key);
          const slotColor=A.slotColors[idx] || '#8fd0ff';
          if(old) {
            old.hordeOpen=openTile;old.slotIndex=idx;old.slotColor=slotColor;
            return old;
          }
          if(slot.kind==='adventurer') {
            const adv=rosterMap.get(slot.id);
            const wSpec=A.weapons[adv.cls]?.[adv.fieldWeapon] || A.weapons.knight[0];
            const hpMul=A.hp[adv.cls] || 1,maxhp=Math.max(10,Math.round(p.maxhp*hpMul));
            const cObj=adv.cls==='crossbow'?DATA.CROSSBOW.hero:adv.cls==='wizard'?DATA.WIZARD.hero:DATA.CLASSES.knight;
            const role={cls:adv.cls,name:adv.name,hp:hpMul,front:A.front[adv.cls]||4,every:wSpec.every,reach:wSpec.reach,slot:advNatureOffset(adv.nature,idx)};
            return {ownerId:p.id,hordeParty:true,advId:adv.id,resident:null,slotIndex:idx,slotColor,
              hordeOpen:openTile,prisonMove:true,id:adv.id,ally:true,role,
              cls:adv.cls,c:cObj,gender:adv.gender,name:adv.name,
              fieldWeapon:adv.fieldWeapon|0,weaponKind:wSpec.kind,look:adv.look,helmVariant:adv.helmVariant|0,
              nature:adv.nature || 'bold',gearTier:adv.gearTier|0,
              restSec:A.restSec,takenMul:wSpec.taken || 1,
              x:p.x,y:p.y,hp:maxhp,maxhp,aimX:p.aimX||1,aimY:p.aimY||0,face:1,
              hitT:0,lockT:0,atkCd:wSpec.every*idx/4,attackT:0,attackDur:.32,healCd:0,
              walkT:0,moving:false,restUntil:0,tech:{},up:p.up,lv:p.lv};
          }
          const resident=slot.id;
          const role=C.partyRoles[DATA.PRISON_ESCAPE.roleSlots[resident]],maxhp=Math.round(p.maxhp*role.hp);
          return {ownerId:p.id,hordeParty:true,resident,slotIndex:idx,slotColor,
            hordeOpen:openTile,prisonMove:true,
            rainAt:w.t+C.allies.rainCd,iceAt:w.t+C.allies.iceCd,meteorAt:w.t+C.allies.meteorCd,
            id:'ally:'+p.id+':'+resident,ally:true,role,cls:role.cls,c:DATA.CLASSES[role.cls],gender:p.gender,name:role.name,
            restSec:C.partyRest,takenMul:1,
            x:p.x,y:p.y,hp:maxhp,maxhp,aimX:p.aimX||1,aimY:p.aimY||0,face:1,hitT:0,lockT:0,atkCd:role.every*idx/4,attackT:0,attackDur:.3,
            healCd:role.healEvery||0,walkT:0,moving:false,restUntil:0,tech:{},up:p.up,lv:p.lv};
        });
        h.party=[...h.party.filter(a=>a.ownerId!==p.id),...mine];
      }
      if(fp.savedUnits) {
        for(const saved of fp.savedUnits) {
          const a=mine.find(u=>saved.advId?u.advId===saved.advId:u.resident===saved.resident);
          if(!a) continue;
          const hpMul=a.advId?(A.hp[a.cls]||1):a.role.hp;
          const maxhp=Math.max(1,Math.round(p.maxhp*hpMul));a.maxhp=maxhp;
          if(Number.isFinite(saved.x) && Number.isFinite(saved.y) && openTile(saved.x,saved.y)) {a.x=saved.x;a.y=saved.y;}
          if(Number.isFinite(saved.restUntil) && saved.restUntil>w.t) {a.restUntil=saved.restUntil;a.hp=1;a.downAt=w.t;}
          else {a.restUntil=0;a.hp=Number.isFinite(saved.hp)?Math.min(maxhp,Math.max(1,Math.round(saved.hp))):maxhp;}
          for(const k of ['atkCd','healCd']) if(Number.isFinite(saved[k])) a[k]=Math.max(0,saved[k]);
          if(!a.advId) for(const k of ['rainAt','iceAt','meteorAt']) if(Number.isFinite(saved[k])) a[k]=saved[k];
        }
        delete fp.savedUnits;
      }
      const safe=!!api?.safe?.(p),inSafeTown=safe && !!api?.inTown?.(p.x,p.y);
      // 여기 지켜: 파티가 주인공 대신 찍어 둔 자리를 기준으로 선다. 성안에 들어가거나 너무 멀어지면 저절로 따라와.
      const O=A.order;
      if(fp.order==='hold' && (!fp.holdAt || safe || Math.hypot(p.x-fp.holdAt.x,p.y-fp.holdAt.y)>O.leash)) {fp.order='follow';delete fp.holdAt;}
      const hold=fp.order==='hold'?fp.holdAt:null;
      const lead=hold?Object.assign(Object.create(p),{x:hold.x,y:hold.y}):p;
      const ax=hold?hold.ax:p.aimX||1,ay=hold?hold.ay:p.aimY||0;
      const atk=DATA.CLASSES.knight.base.atk+(p.lv-1)*DATA.CLASSES.knight.grow.atk;
      const advBaseAtk=Math.max(1,(p.atk || atk)*A.dmg);
      for(let idx=0;idx<mine.length;idx++) {
        const a=mine[idx];
        a.hordeOpen=openTile;a.lv=p.lv;a.up=p.up;a.lvScale=1;
        a.slotIndex=idx;a.slotColor=A.slotColors[idx] || '#8fd0ff';
        if(a.advId) {
          const adv=rosterMap?.get(a.advId);
          if(adv) {
            // v2.22 길드 파티원('g:')은 자기 레벨 그대로, 체력·공격은 레벨만큼(기사 공격 성장 비율)
            if(String(a.advId).startsWith('g:')) {const k=DATA.CLASSES.knight,f=l=>k.base.atk+(l-1)*k.grow.atk;a.lv=adv.lv;a.lvScale=f(adv.lv)/f(p.lv);}
            else adv.lv=p.lv;
            const wSpec=A.weapons[adv.cls]?.[adv.fieldWeapon] || A.weapons.knight[0];
            a.cls=adv.cls;a.c=adv.cls==='crossbow'?DATA.CROSSBOW.hero:adv.cls==='wizard'?DATA.WIZARD.hero:DATA.CLASSES.knight;
            a.gender=adv.gender;a.name=adv.name;a.look=adv.look;a.helmVariant=adv.helmVariant|0;
            a.fieldWeapon=adv.fieldWeapon|0;a.weaponKind=wSpec.kind;a.nature=adv.nature || 'bold';a.gearTier=adv.gearTier|0;
            a.takenMul=wSpec.taken || 1;a.restSec=A.restSec;
            a.role.hp=A.hp[adv.cls]||1;a.role.front=A.front[adv.cls]||4;a.role.every=wSpec.every;a.role.reach=wSpec.reach;
            a.role.slot=advNatureOffset(a.nature,idx);
          }
        }
        const nextMax=Math.max(1,Math.round(p.maxhp*a.role.hp*a.lvScale));
        if(nextMax!==a.maxhp) {
          a.hp=a.restUntil>w.t?1:Math.min(nextMax,Math.max(1,Math.round(a.hp*nextMax/a.maxhp)));
          a.maxhp=nextMax;
        }
        if(safe) {a.restUntil=0;a.hp=a.maxhp;}
        for(const k of ['atkCd','attackT','hitT','lockT','healCd']) a[k]=Math.max(0,a[k]-dt);
        if(a.restUntil && a.restUntil<=w.t) {a.hp=a.maxhp;a.restUntil=0;}
        if(a.restUntil>w.t) {a.moving=false;if(a.restUntil-w.t<=dt) a.hp=a.maxhp;continue;}
        const [f0,s]=a.role.slot;
        let tx=lead.x+ax*f0-ay*s,ty=lead.y+ay*f0+ax*s;
        if(a.advId && !safe) {
          const wSpec=A.weapons[a.cls]?.[a.fieldWeapon] || A.weapons.knight[0];
          const engageFoes=allyFoes(h,w,a,Math.max(wSpec.reach,4.4),api).filter(m=>distance(lead,m)<=(hold?O.engage:5.8));
          if(engageFoes.length) {
            const goal=pickAdvTarget(a,lead,engageFoes,ax,ay);
            const gd=goal?distance(a,goal):0;
            if(goal && gd>wSpec.reach*0.86) {
              const ux=(goal.x-a.x)/(gd||1),uy=(goal.y-a.y)/(gd||1);
              let gx=goal.x-ux*wSpec.reach*0.72,gy=goal.y-uy*wSpec.reach*0.72;
              const pd=Math.hypot(gx-lead.x,gy-lead.y),far=hold?O.radius:4.8;
              if(pd>far) {gx=lead.x+(gx-lead.x)/pd*far;gy=lead.y+(gy-lead.y)/pd*far;}
              tx=gx;ty=gy;
            }
          }
        }
        // v2.22 원거리 동료(석궁·마법)는 몹이 자기를 노리고 붙으면 살짝 뒤로 빠졌다가(0.6초) 다시 쏜다. 한 번 빠지면 3.5초는 안 빠짐(계속 도망 X).
        if(a.advId && !safe && a.cls!=='knight') {
          const B=A.backStep;
          if(a.backUntil>w.t) {tx=a.backX;ty=a.backY;}
          else if(!(a.backReady>w.t)) {
            const biter=nearby(h,a.x,a.y,B.r).find(m=>!m.dead && m.followId===a.id);
            if(biter) {
              const d=distance(a,biter)||1;
              let bx=a.x+(a.x-biter.x)/d*B.dist,by=a.y+(a.y-biter.y)/d*B.dist;
              if(!openTile(bx,by)) {bx=a.x-ax*B.dist;by=a.y-ay*B.dist;if(!openTile(bx,by)){bx=a.x;by=a.y;}}
              a.backX=bx;a.backY=by;a.backUntil=w.t+B.time;a.backReady=w.t+B.gap;tx=bx;ty=by;
            }
          }
        }
        if(inSafeTown && !api.inTown(tx,ty)) {
          const f1=-Math.abs(f0)*.5-.5;
          tx=p.x+ax*f1-ay*s*.6;ty=p.y+ay*f1+ax*s*.6;
          if(!api.inTown(tx,ty)) {tx=p.x;ty=p.y;}
        }
        if(!hold && Math.hypot(p.x-a.x,p.y-a.y)>14) {
          const [sx,sy]=openTile(tx,ty)?[tx,ty]:[p.x,p.y];
          a.x=sx;a.y=sy;a.moving=false;
        } else {
          const dx=tx-a.x,dy=ty-a.y,d=Math.hypot(dx,dy);
          a.moving=d>.12;
          if(a.moving && !a.lockT && dt>0) {const step=Math.min(d,C.partySpeed*dt);move(a,dx/d*step,dy/d*step);a.walkT+=dt*5;a.aimX=dx/d;a.aimY=dy/d;}
        }
      }
      // 동료 간 최소 간격(0.55칸) 부드러운 어깨 비켜 서기 (성안 입구 진입 중에는 성 밖으로 밀리지 않게 생략)
      if(dt>0 && !inSafeTown && mine.length>1) {
        const minGap=A.spacing || 0.55;
        for(let i=0;i<mine.length;i++) {
          const u=mine[i];
          if(u.restUntil>w.t) continue;
          for(let j=i+1;j<mine.length;j++) {
            const v=mine[j];
            if(v.restUntil>w.t) continue;
            let dx=v.x-u.x,dy=v.y-u.y,d=Math.hypot(dx,dy);
            if(d>=minGap) continue;
            if(d<1e-4) {const ang=(i*2+j)*1.1;dx=Math.cos(ang);dy=Math.sin(ang);d=1;}
            else {dx/=d;dy/=d;}
            const push=Math.min((minGap-d)*0.5,C.partySpeed*dt*0.55);
            move(u,-dx*push,-dy*push);
            move(v,dx*push,dy*push);
          }
        }
      }
      for(const a of mine) {
        if(a.restUntil>w.t) continue;
        if(safe || dt<=0) {a.face=a.aimX-a.aimY>=0?1:-1;continue;}
        if(a.advId) {
          if(!a.atkCd && !a.lockT) runAdventurerAttack(a,p,w,h,advBaseAtk*a.lvScale,ax,ay,api);
          a.face=a.aimX-a.aimY>=0?1:-1;
          continue;
        }
        if(a.role.heal && !a.healCd) {
          const hurtOne=[p,...mine].filter(o=>!(o.restUntil>w.t) && o.hp<o.maxhp*.75).sort((x,y)=>x.hp/x.maxhp-y.hp/y.maxhp)[0];
          if(hurtOne) {hurtOne.hp=Math.min(hurtOne.maxhp,hurtOne.hp+hurtOne.maxhp*a.role.heal);hurtOne.healedAt=w.t;a.healCd=a.role.healEvery;}
        }
        if(!a.lockT) allySkills(a,p,w,atk,api);
        if(a.atkCd || a.lockT) {a.face=a.aimX-a.aimY>=0?1:-1;continue;}
        let foes=allyFoes(h,w,a,a.role.reach,api).slice(0,a.role.targets);
        if(!foes.length) {a.face=a.aimX-a.aimY>=0?1:-1;continue;}
        const first=foes[0],r=distance(a,first)||1;
        if(a.role.area) foes=[first,...allyFoes(h,w,first,a.role.area,api).filter(m=>m!==first)].slice(0,a.role.targets);
        a.aimX=(first.x-a.x)/r;a.aimY=(first.y-a.y)/r;a.atkCd=a.role.every;a.attackT=a.attackDur=.3;a.tech.alt=!a.tech.alt;
        a.shotAt=a.role.shot ? {x:first.x,y:first.y,t:w.t,area:a.role.area||0} : null;
        foes.forEach((m,i)=>hit(a,w,m,Math.max(1,Math.round(atk*a.role.dmg*(i ? .6*(a.role.area?aoeScale(w):1) : 1))),false,api));
        a.face=a.aimX-a.aimY>=0?1:-1;
      }
      return;
    }
    const h=w.horde,want=h.residents?.length ?? C.partySizes[h.settings.party];
    while(h.party.length>want) h.party.pop();
    while(h.party.length<want) {
      const resident=h.residents?.[h.party.length];
      const role=C.partyRoles[resident==null?h.party.length:DATA.PRISON_ESCAPE.roleSlots[resident]],maxhp=Math.round(p.maxhp*role.hp);
      h.party.push({resident,hordeOpen:h.open,prisonMove:!!h.escape,rainAt:w.t+C.allies.rainCd,iceAt:w.t+C.allies.iceCd,meteorAt:w.t+C.allies.meteorCd,id:'ally:'+h.party.length,ally:true,role,cls:role.cls,c:DATA.CLASSES[role.cls],gender:p.gender,name:role.name,
        x:p.x,y:p.y,hp:maxhp,maxhp,aimX:p.aimX||1,aimY:p.aimY||0,face:1,hitT:0,lockT:0,atkCd:role.every*h.party.length/4,attackT:0,attackDur:.3,
        healCd:role.healEvery||0,walkT:0,moving:false,restUntil:0,tech:{},up:p.up,lv:p.lv});
    }
    if(h.savedParty) {
      for(const saved of h.savedParty) {
        const a=h.party.find(a=>a.resident===saved.resident);
        if(a) Object.assign(a,saved);
      }
      delete h.savedParty;
    }
    if(!want) return;
    const ax=p.aimX||1,ay=p.aimY||0,atk=DATA.CLASSES.knight.base.atk+(p.lv-1)*DATA.CLASSES.knight.grow.atk;
    for(const a of h.party) {
      for(const k of ['atkCd','attackT','hitT','lockT','healCd']) a[k]=Math.max(0,a[k]-dt);
      if(h.escape?.two && a.restUntil && a.restUntil<=w.t){a.hp=a.maxhp;a.restUntil=0;}
      if(a.restUntil>w.t) {a.moving=false;if(a.restUntil-w.t<=dt) a.hp=a.maxhp;continue;}
      const [f,s]=a.role.slot,tx=h.building?DATA.PRISON_ESCAPE.buildSite.x+s*.5:p.x+ax*f-ay*s,ty=h.building?DATA.PRISON_ESCAPE.buildSite.y+f*.5:p.y+ay*f+ax*s,dx=tx-a.x,dy=ty-a.y,d=Math.hypot(dx,dy);
      a.moving=d>.12;
      if(a.moving && !a.lockT) {const step=Math.min(d,C.partySpeed*dt);move(a,dx/d*step,dy/d*step);a.walkT+=dt*5;a.aimX=dx/d;a.aimY=dy/d;}
      if(h.building) {a.attackT=a.attackDur=.3;continue;}
      if(a.role.heal && !a.healCd) {
        const hurtOne=[p,...h.party].filter(o=>!(o.restUntil>w.t) && o.hp<o.maxhp*.75).sort((x,y)=>x.hp/x.maxhp-y.hp/y.maxhp)[0];
        if(hurtOne) {hurtOne.hp=Math.min(hurtOne.maxhp,hurtOne.hp+hurtOne.maxhp*a.role.heal);hurtOne.healedAt=w.t;a.healCd=a.role.healEvery;}
      }
      if(!a.lockT) allySkills(a,p,w,atk,api);
      if(a.atkCd || a.lockT) continue;
      let foes=nearest(h,a,a.role.reach).filter(m=>!m.dead).slice(0,a.role.targets);
      if(!foes.length) continue;
      const first=foes[0],r=distance(a,first)||1;
      // 범위 마법: 가장 가까운 적 둘레를 한꺼번에 친다.
      if(a.role.area) foes=[first,...nearby(h,first.x,first.y,a.role.area).filter(m=>!m.dead && m!==first)].slice(0,a.role.targets);
      a.aimX=(first.x-a.x)/r;a.aimY=(first.y-a.y)/r;a.atkCd=a.role.every;a.attackT=a.attackDur=.3;a.tech.alt=!a.tech.alt;
      a.shotAt=a.role.shot ? {x:first.x,y:first.y,t:w.t,area:a.role.area||0} : null;
      foes.forEach((m,i)=>hit(a,w,m,Math.max(1,Math.round(atk*a.role.dmg*(i ? .6*(a.role.area?aoeScale(w):1) : 1))),false,api));
    }
    for(const a of h.party) a.face=a.aimX-a.aimY>=0?1:-1;
  }
  function advanceMobs(w,h,monsters,players,dt,api) {
    advanceSpecials(w,h,api);
    const fronts=new Map(),survivors=new Map(players.map(a=>[a.id,a]));
    if(h.groups) h.targets=survivors;
    if(h.shots) advanceShots(h,w,survivors);
    for(const a of players) {
      let candidates;
      if(h.patrols) {
        candidates=nearby(h,a.x,a.y,C.frontRange).filter(m=>!m.elite && m.role!=='shooter');
        for(const m of candidates) m.frontDistance=distance(m,a);
        candidates.sort((m,n)=>m.frontDistance-n.frontDistance || m.serial-n.serial);
      } else candidates=nearest(h,a,C.frontRange).filter(m=>!m.elite && m.role!=='shooter');
      const front=new Set(candidates.slice(0,frontLimit(a,h)));
      fronts.set(a,front);if(!a.ally) h.totals.frontPeak=Math.max(h.totals.frontPeak,front.size);
    }
    for(const m of monsters) {
      if(m.dead) {
        if(m.packId!=null && w.t-m.fell>C.flightTime+dt) continue;
        const slice=Math.max(0,Math.min(dt,m.fell+C.flightTime-(w.t-dt)));
        move(m,m.flightX*slice,m.flightY*slice);
        if(!m.elite && !m.transferred) {
          const other=nearby(h,m.x,m.y,C.radius*2).find(o=>!o.elite && (o.x-m.x)*m.flightX+(o.y-m.y)*m.flightY>=0);
          if(other) {
            const speed=Math.hypot(m.flightX,m.flightY)||1;
            other.staggerUntil=w.t+C.chainStun;
            shove(h,other,m.flightX/speed,m.flightY/speed,C.chainPush,w.t,1);
            m.transferred=true;
          }
        }
        continue;
      }
      m.hitT=Math.max(0,m.hitT-dt);
      if(m.immobile)continue;
      if(h.cave && (m.boss || m.guardian)) continue;   // v2.35e 코덱스 검토 5: 필드 레이드 수호자는 보스 부품만 움직인다(정예 공격과 겹치던 것)
      if(h.groups && !fieldPursuit(h,m,w,dt)) continue;
      if(!players.length) continue;
      let a=survivors.get(m.followId) || players[0];
      const far=Math.abs(a.x-m.x)+Math.abs(a.y-m.y)>C.far*1.4;
      if(far && (h.tick+m.serial)%C.farTicks!==0) continue;
      if(m.tauntUntil>w.t && survivors.has(m.tauntBy)) a=survivors.get(m.tauntBy);
      else for(const candidate of players) if(candidate!==a && distance(m,candidate)<distance(m,a)) a=candidate;
      m.followId=a.id;
      steer(m,a,w,fronts.get(a),dt*(far?C.farTicks:1),api);
    }
  }
  const B=DATA.CROSSBOW;
  const boneActor=p=>p?.cls==='mage' && p.c===DATA.MAGE.hero;   // v2.35a 소환 법사(두 단추)
  const pedActor=p=>p?.cls==='peddler' && p.c===DATA.PEDDLER?.hero;   // v2.45a 행상(두 단추, 32부)
  const bowActor=p=>C.classes[p?.cls]?.attackMode==='projectile' && p.c===B.hero;
  const bowWeapon=p=>B.weapons[p.gear?.weapon?.kind];
  function addHeat(p,n){
    p.heat=p.heatLocked?B.heat.max:Math.min(B.heat.max,Math.max(0,(p.heat||0)+n));
    if(p.heat<B.heat.max) p.hotShots=0;
  }
  function visible(h,p,m){
    return shotClear(h.shotTile?h:{shotTile:h.open || open},p.x,p.y,m.x,m.y);
  }
  function bowTargets(h,p,r){
    return nearby(h,p.x,p.y,r).filter(m=>!m.dead && visible(h,p,m))
      .sort((a,b)=>Number(!!b.remnant)-Number(!!a.remnant) || distance(p,a)-distance(p,b) || Number(!!(b.elite||b.boss))-Number(!!(a.elite||a.boss)) || a.hp-b.hp || a.serial-b.serial);
  }
  function blast(p,w,h,center,r,damage,api){
    for(const m of bowTargets(h,center,r)) hit(p,w,m,api.damage(p,m,damage),false,api,null,true);
    floorRing(w,center,r);
  }
  function explodeBarrel(p,w,h,api){
    const barrel=h.barrels?.[p.id];
    if(!barrel) return;
    delete h.barrels[p.id];
    blast(p,w,h,barrel,barrel.radius,B.barrel.damage,api);
  }
  function bowCast(p,w,h,slot,api){
    const ready=p.caveInput?.ready || (w.horde?h.skillReady:p.fieldSkillReady);
    if(!bowWeapon(p) || p.dead || p.lockT>0 || ![0,1].includes(slot) || !p.freeSkills && ready[slot]>w.t) return false;
    const skill=slot?B.barrel:B.net,scale=KnightGear.bonus(p,'range')?1.2:1;
    const target=bowTargets(h,p,skill.range*scale)[0],d=target && distance(p,target);
    if(!slot && !target && !p.freeSkills) return false;
    const dx=d?(target.x-p.x)/d:p.aimX??1,dy=d?(target.y-p.y)/d:p.aimY??0;
    ready[slot]=w.t+(p.freeSkills?0:skill.cd);
    callout(p,w,skill.name);
    if(slot){
      const barrels=h.barrels ||= {};
      explodeBarrel(p,w,h,api);
      barrels[p.id]={x:p.x+dx*skill.offset,y:p.y+dy*skill.offset,at:w.t+skill.fuse,radius:skill.range*scale};
      addHeat(p,skill.heat);
    }else{
      for(const m of bowTargets(h,p,skill.range*scale)){
        const x=m.x-p.x,y=m.y-p.y,len=Math.hypot(x,y)||1;
        if(x*dx+y*dy<len*Math.cos(skill.arc*scale*Math.PI/360)) continue;
        hit(p,w,m,api.damage(p,m,skill.damage),false,api,null,true);
        if(!m.dead){shove(h,m,x/len,y/len,skill.push,w.t);slow(m,w,skill.time,skill.slow);}
      }
      (h.nets ||= []).push({x:p.x,y:p.y,angle:Math.atan2(dy,dx),arc:skill.arc*scale,range:skill.range*scale,at:w.t});
      h.nets=h.nets.filter(e=>w.t-e.at<C.ringLife);
    }
    return true;
  }
  function tickBow(p,w,h,dt,api,moving,shot){
    if(h.barrels?.[p.id]?.at<=w.t) explodeBarrel(p,w,h,api);
    const elapsed=p.bowMoveTime||0;
    p.bowMoveTime=moving?elapsed+dt:0;
    if(moving && !shot) addHeat(p,-B.heat.cooling*Math.min(dt,Math.max(0,p.bowMoveTime-B.heat.grace)));
    const boostSkill=shot && buff(p,w),baseWeapon=bowWeapon(p);
    const sc=K.specialCombat,wKind=p.gear?.weapon?.kind;
    const gale=wKind==='scatter'?power(p,w,'galeScatter'):0;
    const stake=wKind==='heavybow'?power(p,w,'stakeBow'):0;
    const frostB=wKind==='handbow'?power(p,w,'frostBow'):0;
    let weapon=boostSkill?.length && baseWeapon?{...baseWeapon,count:1,width:boostSkill.width/2,range:boostSkill.length,hits:boostSkill.cap}:boostSkill?.pierce?{...baseWeapon,width:boostSkill.width/2}:baseWeapon;
    if(weapon && gale && !boostSkill?.length)weapon={...weapon,count:weapon.count+gale,arc:weapon.arc+sc.galeScatter.arcBonus[gale===K.recipes.galeScatter[4][1]?1:0]};
    if(moving || !weapon || !shot && p.atkCd>0 || p.lockT>0 || p.dead) return;
    if(w.horde && !h.cave && !h.escape && !p.autoSwing && !p.manual) return;
    const manual=shot || p.manual;
    p.manual=false;
    const job=T.jobs.crossbow,s=shot?.state,reach=rangeScale(p,w)*(shot?twoArea(s,w):1);
    const foes=bowTargets(h,p,weapon.range*reach),target=foes[0];
    if(!target && !shot){
      if(manual && h.cave){HordeCave.ignite(w,p);p.atkCd=weapon.gap;}
      return;
    }
    const angle=target?Math.atan2(target.y-p.y,target.x-p.x):Math.atan2(p.aimY||0,p.aimX??1);
    p.aimX=Math.cos(angle);p.aimY=Math.sin(angle);p.face=p.aimX-p.aimY>=0?1:-1;
    const scale=KnightGear.bonus(p,'range')?1.2:1;
    const haste=api.speed(p)/p.aspd || 1;
    p.atkCd=shot?T.gap:weapon.gap/((1+(p.heat||0)*B.heat.speed)*haste*(1+KnightGear.bonus(p,'speed')/100));
    p.attackT=p.attackDur=Math.min(.4,p.atkCd);p.lastSwing=w.t;
    let damage=weapon.damage;
    if(shot){
      const walking=twoWalkBonus(p)<1,boost=shot.wet && s.powder>=job.powderCost;
      if(boost)s.powder-=job.powderCost;
      damage=(s.fever>w.t?T.feverPower:1)*(boostSkill.length?1:job.damage[p.gear.weapon.kind])*(shot.wet?1:job.dryHit)*
        (walking && !boostSkill.interval?job.moveHit:1)*(boostSkill.power||1)*(boost?job.powderBonus:1)*(s.redRapid>w.t?1+job.rapidPower*twoWalkBonus(p):1);
    }else addHeat(p,B.heat.shot);
    damage*=job.boost ?? 1;   // v2.25f 석궁 화력 임시 올림(옛 한 발 쏘기 길도 같게)
    const fragment=!shot && p.heat===B.heat.max && ((p.hotShots=(p.hotShots||0)+1)%B.heat.every===0);
    const bolts=h.bolts ||= [];
    let hits=0,firstHit,boltTotal=0,boltCrit=false;
    const before=h.totals.kills;
    for(let i=0;i<weapon.count;i++){
      const ray=angle+(weapon.count===1?0:i/(weapon.count-1)-.5)*weapon.arc*scale*Math.PI/180;
      const dx=Math.cos(ray),dy=Math.sin(ray);
      const victims=foes.filter(m=>{
        if(m.dead) return false;
        const x=m.x-p.x,y=m.y-p.y;
        return (m===target && distance(p,m)<=B.close) || x*dx+y*dy>=0 && Math.abs(x*dy-y*dx)<=weapon.width*scale;
      }).slice(0,boostSkill?.cap || weapon.hits+stake+(boostSkill?.pierce||0)+KnightGear.bonus(p,'multi')+Number(p.boilUntil>w.t));
      let length=weapon.range*reach;
      if(victims.length) length=distance(p,victims[victims.length-1]);
      while(length>.15 && !visible(h,p,{x:p.x+dx*length,y:p.y+dy*length})) length-=.15;
      const barrel=h.barrels?.[p.id];
      if(barrel){
        const x=barrel.x-p.x,y=barrel.y-p.y,t=Math.max(0,Math.min(length,x*dx+y*dy));
        if(Math.hypot(x-dx*t,y-dy*t)<=B.barrel.contact) explodeBarrel(p,w,h,api);
      }
      const fbTier=frostB===K.recipes.frostBow[4][1]?1:0;
      const stTier=stake===K.recipes.stakeBow[4][1]?1:0;
      for(const m of victims){
        if(m.dead) continue;
        if(shot)firstHit ||= {x:m.x,y:m.y};
        if(frostB && !m.boss)m.frostChilledUntil=Math.max(m.frostChilledUntil||0,w.t+frostB);
        const hp0=m.hp,info={ref:p,bowBolt:true};
        hit(p,w,m,api.damage(p,m,damage),false,api,info,true);hits++;
        boltTotal+=Math.min(hp0,Math.max(0,hp0-m.hp));if(info.crit)boltCrit=true;
        if(frostB){
          if(!m.dead)slow(m,w,frostB,sc.frostBow.slow[fbTier]);
          else if(fbTier===1 && m.frostChilledUntil>=w.t){
            if(s)s.powder=Math.min(powderMaxOf(p),s.powder+sc.frostBow.killPowder);
            else addHeat(p,sc.frostBow.killPowder);
          }
        }
        if(stake && !m.dead && !m.boss)shove(h,m,dx,dy,sc.stakeBow.push[stTier],w.t,C.chainDepth);
        else if(weapon.push && !m.dead && distance(p,m)<=B.close) shove(h,m,dx,dy,weapon.push,w.t);
      }
      if(stake && stTier===1 && i===0 && victims.length){
        const endTarget=victims.at(-1);
        for(const o of targets(h,endTarget,sc.stakeBow.shockRadius,T.cap)){
          const sh=spellHit(p,w,o,sc.stakeBow.shockDamage,api);
          boltTotal+=sh.dealt;if(sh.crit)boltCrit=true;
        }
        specialRing(h,w,endTarget,sc.stakeBow.shockRadius,sc.stakeBow.color,.34);
      }
      if(fragment && i===Math.floor(weapon.count/2) && victims.length)
        blast(p,w,h,victims[0],B.heat.radius*scale,B.heat.damage,api);
      if(!boostSkill?.pierce || i===0)bolts.push({level:s?.buffLevel,life:boostSkill?.beamLife,
        thick:boostSkill?.pierce || boostSkill?.length,x:p.x,y:p.y,dx,dy,
        length:boostSkill?.beamLength||boostSkill?.length||length,at:w.t,kind:p.gear.weapon.kind});
    }
    if(shot && firstHit){
      if(boostSkill.fragment)for(const m of targets(h,firstHit,boostSkill.r,T.cap)){
        const sh=spellHit(p,w,m,boostSkill.fragment*(window.GAME?.spiWheelMult?window.GAME.spiWheelMult(p):1),api);
        boltTotal+=sh.dealt;if(sh.crit)boltCrit=true;
      }

    }
    if(gale){
      const gt=gale===K.recipes.galeScatter[4][1]?1:0;
      p.galeBoostUntil=w.t+sc.galeScatter.dur[gt];p.galeBoostMove=sc.galeScatter.move[gt];
      specialRing(h,w,p,1.15,sc.galeScatter.color,.28);gearCall(p,w,'galeScatter');
    }
    if(stake && hits)gearCall(p,w,'stakeBow');
    if(frostB && hits && target){specialRing(h,w,target,sc.frostBow.ringRadius,sc.frostBow.color,.28);gearCall(p,w,'frostBow');}
    if(hits && target){
      if(boltTotal)emit(h,{type:'number',x:target.x,y:target.y,value:Math.round(boltTotal),crit:boltCrit});
      emit(h,{type:'bowImpact',x:target.x,y:target.y,material:target.d.material});
    }
    feed(p,w,h.totals.kills-before);
    h.bolts=bolts.filter(b=>w.t-b.at<(b.life||.24));   // v2.34n 화살 효과 조금 더 길게
    h.totals.swings++;h.totals.hits+=hits;if(hits>1) h.totals.multi++;
    if(h.cave) HordeCave.ignite(w,p);
  }
  const W=DATA.WIZARD;
  const spellActor=p=>C.classes[p?.cls]?.attackMode==='spell' && p.c===W.hero;
  const spellWeapon=p=>W.weapons[p.gear?.weapon?.kind];
  const spellScale=p=>KnightGear.bonus(p,'range')?W.rangeBonus:1;
  const spellRange=p=>(spellWeapon(p)?.range || 1)*(p.gear?.weapon?.kind==='waveStaff'?spellScale(p):1);
  const sq=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
  function targets(h,at,r,cap,sight=false,exclude=null){
    const found=[];
    function scan(bucket){
      for(const m of bucket){
        if(m.dead || exclude?.includes(m) || Math.abs(m.x-at.x)>r || Math.abs(m.y-at.y)>r || sq(at,m)>r*r)continue;
        if(!sight || visible(h,at,m))found.push(m);
      }
    }
    // 넓은 사거리 안에 빈 칸이 많으면 몹이 선 칸만 본다. 거리·동점 순서는 아래에서 정한다.
    if(!h.bossBattle && window.SIM_WORKER && h.grid.size<r*r){
      for(const bucket of h.grid.values())scan(bucket);
    }else if(!h.bossBattle){
      for(let x=Math.floor(at.x-r);x<=at.x+r;x++)for(let y=Math.floor(at.y-r);y<=at.y+r;y++){
        const bucket=h.grid.get(x*128+y);
        if(bucket)scan(bucket);
      }
    }
    for(const m of h.invasionTargets?.() || [])if(sq(at,m)<=r*r && !exclude?.includes(m) && (!sight || visible(h,at,m)))found.push(m);
    return found.sort((a,b)=>Number(!!b.remnant)-Number(!!a.remnant) || sq(a,at)-sq(b,at) || Number(!!(b.boss||b.elite))-Number(!!(a.boss||a.elite)) || a.hp-b.hp || a.serial-b.serial).slice(0,cap);
  }
  function cluster(h,p,r){
    if(targets(h,p,W.close,W.crowd).length===W.crowd) return p;
    const sample=targets(h,p,r,W.sample,true);
    let best,count=0;
    for(const m of sample){
      const n=sample.reduce((sum,o)=>sum+Number(sq(m,o)<=W.close**2),0);
      if(n>count){best=m;count=n;}
    }
    return best;
  }
  function spellFx(h,w,at,r,color,points,column=false){
    const effects=(h.spellFx || []).filter(e=>e.until>w.t);
    effects.push({x:at.x,y:at.y,r,color,points,column,at:w.t,until:w.t+(points?.length ? .24:.34)});   // v2.34n 주문 효과가 너무 짧아 안 보이던 것 → 조금 더 길게
    h.spellFx=effects.slice(-C.eventCap);
  }
  function spellHit(p,w,m,mult,api,kind){
    const damage=api.damage(p,m,mult),hp=m.hp,info={ref:p};
    hit(p,w,m,damage,false,api,info,true);
    const dealt=Math.min(hp,Math.max(0,hp-m.hp));
    if(p.spellMeter && kind) p.spellMeter.damage[kind]=(p.spellMeter.damage[kind]||0)+dealt;
    return {dealt,crit:!!info.crit};
  }
  function addCharge(p,n){
    p.charge=Math.max(0,Math.min(W.charge.max,(p.charge||0)+n));
    if(p.charge<W.charge.max) p.fullCasts=0;
  }
  function discharge(p,w,h,api){
    if(!h || p.charge!==W.charge.max || (p.dischargeAt||0)>w.t+1e-9) return;
    const c=W.charge,r=c.radius*spellScale(p);
    for(const m of targets(h,p,r,c.cap)) spellHit(p,w,m,c.damage,api);
    spellFx(h,w,p,r,'#B892FF');p.dischargeAt=w.t+c.gap;
  }
  function blueCharge(p,w,manual,api){
    addCharge(p,W.charge.drink);
    if(manual) discharge(p,w,w.horde || (fieldKnight(p,w) && w.fieldHorde),api);
  }
  function absorb(p,w,value){
    if(value<=0) return value;
    const c=W.charge,b=W.shield;
    const two=twoActive(p,w),s=two && twoState(p,w),job=T.jobs.wizard;
    const cost=(two?job.shieldCost:b.cost)*(two && buff(p,w).cost || 1);
    value*=two?(1-job.guard*twoStage(s,'blue'))*(1-job.redGuard*twoStage(s,'red'))*(s.redRapid>w.t?1-job.rapidGuard:1):1-(p.charge||0)*c.guard;
    if(p.gear?.shield && p.gear.weapon?.kind==='stormWand') value*=b.wand;
    const absorbed=p.mp>=1?Math.min(value*(two?job.shieldShare:b.share),p.mp/cost):0;
    p.mp=Math.max(0,p.mp-absorbed*cost);
    if(absorbed) p.shieldFlash=w.t+.12;
    p.spellCombat=w.t;if(!two)addCharge(p,c.hurt);
    return value-absorbed;
  }
  function spellSlow(m,w,time,mul){
    if(m.slowUntil>w.t && m.slowMul<(m.elite?1-(1-mul)*C.eliteSlowScale:mul)) return;
    slow(m,w,time,mul);
  }
  function spellCast(p,w,h,slot,api){
    if(![0,1].includes(slot) || !spellWeapon(p) || p.dead || p.lockT>0) return false;
    const ready=p.caveInput?.ready || (w.horde?h.skillReady:p.fieldSkillReady);
    if(!p.freeSkills && ready[slot]>w.t) return false;
    const skill=slot?W.storm:W.frost,at=slot?cluster(h,p,skill.range):p;
    if(!at) return false;
    const r=skill.radius*spellScale(p),bare=slot && p.mp<skill.mp;
    const foes=targets(h,at,r,bare?Math.ceil(skill.cap/2):skill.cap);
    if(!foes.length) return false;
    const origin={x:at.x,y:at.y};
    ready[slot]=w.t+(p.freeSkills?0:skill.cd);p.spellCombat=w.t;callout(p,w,skill.name);
    for(const m of foes){
      const d=distance(m,origin)||1,sign=slot?-1:1;
      if(!slot){spellHit(p,w,m,skill.damage,api);spellSlow(m,w,skill.time,skill.slow);}
      if(!m.dead) shove(h,m,sign*(m.x-origin.x)/d,sign*(m.y-origin.y)/d,slot?Math.min(d,skill.pull):skill.push,w.t,C.chainDepth);
    }
    if(slot){
      p.mp=Math.max(0,p.mp-skill.mp);addCharge(p,skill.charge);
      (h.storms ||= []).push({...origin,r,owner:p.id,foes,at:w.t+skill.delay,mult:skill.damage*(bare?W.mana.bareDamage:1)});
    }
    spellFx(h,w,origin,r,slot?'#B892FF':'#CAF0F8');
    return true;
  }
  function vortexTick(p,w,h,z,api){
    const beforeKills=h.totals.kills,rule=K.specialCombat.sinewBook;
    for(const m of targets(h,z,z.r,z.cap)){
      if(z.pull && !m.boss && !m.dead){
        const d=distance(m,z)||1,f=Math.min(1,rule.tickPull/d);
        move(m,(z.x-m.x)*f,(z.y-m.y)*f,h.open);index(h,m);
      }
      spellHit(p,w,m,z.damage,api,'vortexBook');
      if(z.echo && !m.dead)spellHit(p,w,m,z.echo,api);
      spellSlow(m,w,W.weapons.vortexBook.tick,W.weapons.vortexBook.slow);
    }
    if(z.pull)creditSinewKills(p,w,h,h.totals.kills-beforeKills);
  }
  function tickSpell(p,w,h,dt,api,moving,s){
    const two=!!s || twoActive(p,w),job=T.jobs.wizard;
    const book=W.weapons.vortexBook,c=W.charge;
    for(const z of h.vortices || []) if(z.owner===p.id){
      while(z.left && z.next<=w.t+1e-9){
        vortexTick(p,w,h,z,api);
        z.left--;z.next+=book.tick;
      }
    }
    if(h.vortices) h.vortices=h.vortices.filter(z=>z.left);
    if(h.storms) h.storms=h.storms.filter(s=>{
      if(s.owner!==p.id || s.at>w.t) return true;
      for(const m of s.foes) if(!m.dead && combatMember(h,m.id)===m) spellHit(p,w,m,s.mult,api);
      spellFx(h,w,s,s.r,'#FFE066',null,true);return false;
    });
    const elapsed=p.spellMove||0;
    p.spellMove=moving?elapsed+dt:0;
    if(!two && moving) addCharge(p,-c.cool*Math.min(dt,Math.max(0,p.spellMove-c.grace)));
    p.mp=Math.min(p.maxmp,p.mp+dt*(w.t-(p.spellCombat??-Infinity)<=W.mana.recent?W.mana.combat:W.mana.rest));
    if(!two && p.autoPot && p.mp<=p.maxmp*W.blue.auto && p.inv.blue && (p.autoBlueAt||0)<=w.t){
      if(GAME.drink('blue',true,false,p,w)) p.autoBlueAt=w.t+W.blue.every;
    }
    const weapon=spellWeapon(p),kind=p.gear?.weapon?.kind;
    if(!weapon || moving || p.dead || p.lockT>0 || (two?!s:p.atkCd>0)) return;
    const sc=K.specialCombat;
    const boneS=kind==='waveStaff'?power(p,w,'boneStaff'):0;
    const featherW=kind==='stormWand'?power(p,w,'featherWand'):0;
    const sinewB=kind==='vortexBook'?power(p,w,'sinewBook'):0;
    const cost=s?(buff(p,w).full?0:job.mana[kind]):weapon.mp;
    const scale=rangeScale(p,w)*spellScale(p)*(s?twoArea(s,w)*(buff(p,w).reach||1)*(s.blueRapid>w.t?T.rapidArea:1):1),r=(spellRange(p)*scale/spellScale(p))*(boneS?1+boneS:1),bare=p.mp<cost;
    const base=s?job.damage[kind]*(s.reflux?1+job.reflux:1)*(s.blueRapid>w.t?1+job.rapidPower:1):weapon.damage;
    const cap=(bare?Math.ceil(weapon.cap/2):weapon.cap)+featherW,mult=base*(bare?W.mana.bareDamage:1)*(1+W.multiPower*(KnightGear.bonus(p,'multi')+Number(p.boilUntil>w.t)));
    const at=kind==='vortexBook'?(cluster(h,p,r)||(s?p:null)):p;
    const foes=kind==='vortexBook'?[]:targets(h,p,r,kind==='stormWand'?1:cap,kind==='stormWand');
    if(!at || !s && kind!=='vortexBook' && !foes.length){
      if(p.manual && h.cave) HordeCave.ignite(w,p);
      p.manual=false;return;
    }
    p.manual=false;p.spellCombat=w.t;
    const focus=foes[0] || at,d=distance(p,focus);
    if(d){p.aimX=(focus.x-p.x)/d;p.aimY=(focus.y-p.y)/d;p.face=p.aimX-p.aimY>=0?1:-1;}
    const haste=(api.speed(p)/p.aspd || 1)*(1+KnightGear.bonus(p,'speed')/100);
    p.atkCd=s?T.gap:weapon.gap*(bare?W.mana.bareGap:1)/(haste*(1+(p.charge||0)*c.speed));
    p.lastSwing=w.t;p.attackT=p.attackDur=Math.min(.3,p.atkCd);
    p.mp=Math.max(0,p.mp-cost);
    if(s)s.reflux=false;
    if(bare && !(p.bareNotice>w.t)){callout(p,w,'맨마력');p.bareNotice=w.t+C.calloutTime;}
    if(p.spellMeter){p.spellMeter.casts++;if(p.inv.blue){p.spellMeter.stocked++;if(bare) p.spellMeter.bare++;}}
    if(kind==='vortexBook'){
      const zones=h.vortices ||= [],mine=zones.filter(z=>z.owner===p.id);
      if(mine.length>=book.zones){
        const old=mine[0];
        if(s)vortexTick(p,w,h,old,api);
        zones.splice(zones.indexOf(old),1);
      }
      const sbScale=sinewB?sinewB===K.recipes.sinewBook[4][1]?sc.sinewBook.awakenScale:1.1:1;
      zones.push({owner:p.id,x:at.x,y:at.y,r:book.radius*scale*sbScale,cap,damage:mult,echo:0,pull:!!sinewB,next:w.t+book.tick,left:book.ticks+(sinewB?sinewB-1:0)});
      if(sinewB)gearCall(p,w,'sinewBook');
    }else if(kind==='stormWand'){
      while(foes.length && foes.length<cap){
        const next=targets(h,foes[foes.length-1],weapon.jump*scale,1,false,foes)[0];
        if(!next) break;
        foes.push(next);
      }
      spellFx(h,w,p,0,'#FFE066',[p,...foes].map(o=>({x:o.x,y:o.y})));
      for(const m of foes) spellHit(p,w,m,mult*(!s && m===foes[0]?1+(cap-foes.length)*weapon.residual:1),api,kind);
      if(foes.length && sq(p,foes[0])<=W.close**2) foes[0].staggerUntil=w.t+weapon.stagger;
      if(featherW){
        if(featherW===K.recipes.featherWand[4][1] && ((p.featherSpellCasts=(p.featherSpellCasts||0)+1)%sc.featherWand.boltEvery===0) && foes[0] && !foes[0].dead){
          spellHit(p,w,foes[0],sc.featherWand.boltDamage,api,kind);
          stun(foes[0],w,sc.featherWand.boltStun,api);
          spellFx(h,w,foes[0],.9,sc.featherWand.color,null,true);
        }
        if(foes.length)gearCall(p,w,'featherWand');
      }
    }else{
      const bsTier=boneS===K.recipes.boneStaff[4][1]?1:0;
      for(const m of foes){
        spellHit(p,w,m,mult*(sq(m,p)<=W.close**2?weapon.inner:1),api,kind);
        if(boneS && !m.dead){
          spellSlow(m,w,sc.boneStaff.dur[bsTier],sc.boneStaff.slow[bsTier]);
          const d0=distance(m,p)||1;shove(h,m,(m.x-p.x)/d0,(m.y-p.y)/d0,sc.boneStaff.push[bsTier],w.t,C.chainDepth);
        }
      }
      spellFx(h,w,p,r,boneS?sc.boneStaff.color:'#5CE1E6');
      if(boneS && foes.length)gearCall(p,w,'boneStaff');
    }
    h.totals.swings++;h.totals.hits+=foes.length;
    if(foes.length>1) h.totals.multi++;
    if(s){
      if(s.blue<T.cells)s.casts=0;
      if(s.blue>=T.cells && ((s.casts=(s.casts||0)+1)%job.waveEvery===0)){
        for(const m of targets(h,p,c.radius,job.waveCap))spellHit(p,w,m,job.waveHit,api);
        spellFx(h,w,p,c.radius,'#B892FF');
      }
    }else addCharge(p,bare?c.bare:c.cast);
    if(!s && p.charge===c.max && ((p.fullCasts=(p.fullCasts||0)+1)%c.every===0)) discharge(p,w,h,api);
    if(h.cave) HordeCave.ignite(w,p);
  }
  function basicRule(p,w) {
    if(p.cls==='wizard') return null;
    if(p.cls==='knight') {
      const weapon=weaponOf(p,w);
      if(weapon===-2) return [1,100,0,Infinity];
      if(weapon===-3) return C.shieldRule;
      if(weapon===1) return C.classes.lancer;
      if(weapon===2) return C.shieldRule;
    }
    return C.classes[p.cls];
  }
  function basicRange(p,w,api) {
    if(weaponOf(p,w)===1) return DATA.CLASSES.lancer.range*rangeScale(p,w)*(1+KnightGear.bonus(p,'range')/100);
    return api.range(p)*(w.horde && p.rageUntil>w.t?C.sword.rageRange:1);
  }
  function stun(m,w,duration,api) {
    if(m.dead || m.boss || m.d.tier==='boss') return;
    if(m.elite) api.poise(m,C.stunPoise);
    else if(m.d.tier==='minion') m.stunUntil=Math.max(m.stunUntil || 0,w.t+duration);
  }
  function slow(m,w,duration,mul) {
    if(m.dead || m.boss || m.d.tier==='boss') return;
    m.slowUntil=Math.max(m.slowUntil || 0,w.t+duration);
    m.slowMul=m.elite?1-(1-mul)*C.eliteSlowScale:mul;
  }
  function floorRing(w,center,radius,time=C.ringLife,ice=false,ally=false) {
    const rings=(w.horde || w.fieldHorde).rings;
    if(rings.length>=C.eventCap) rings.shift();
    rings.push({x:center.x,y:center.y,radius,end:w.t+time,ice,ally});
  }
  function areaDamage(w,actor,center,foes,share,api,allyAtk) {
    const h=w.horde || w.fieldHorde,before=h.totals.kills;
    let total=0,crit=false;share*=aoeScale(w);
    for(const m of foes) {
      const damage=allyAtk==null?api.damage(actor,m,share):Math.max(1,Math.round(allyAtk*share));
      const info=allyAtk==null?{ref:actor}:null;
      total+=hit(actor,w,m,damage,false,api,info,true);
      if(info?.crit)crit=true;
    }
    feed(actor,w,h.totals.kills-before);
    if(total) emit(w.horde || w.fieldHorde,{type:'number',x:center.x,y:center.y,value:total,crit});
  }
  function cast(p,w,slot,api) {
    const h=w.horde || w.fieldHorde,weapon=weaponOf(p,w);
    if(spellActor(p)) return spellCast(p,w,h,slot,api);
    if(bowActor(p)) return bowCast(p,w,h,slot,api);
    if(weapon<0 || p.lockT>0 || !Number.isInteger(slot) || slot<0 || slot>=C.cooldowns.length) return false;
    const ready=h.cave?p.caveInput.ready:w.horde?h.skillReady:p.fieldSkillReady;
    if(ready[slot]>w.t) return false;
    ready[slot]=w.t+C.cooldowns[slot];
    callout(p,w,C.skillNames[weapon][slot]);
    const origin={x:p.x,y:p.y};
    const d=Math.hypot(p.aimX,p.aimY)||1,dx=p.aimX/d,dy=p.aimY/d;
    const forward=m=>(m.x-origin.x)*dx+(m.y-origin.y)*dy;
    const side=m=>(m.y-origin.y)*dx-(m.x-origin.x)*dy;
    const circle=r=>nearby(h,origin.x,origin.y,r);
    const damage=(foes,share)=>areaDamage(w,p,origin,foes,share,api);
    if(weapon===2) {
      const b=C.shield;
      if(slot===1) {
        const bonus=power(p,w,'call');
        p.tauntingUntil=w.t+b.tauntTime+(bonus===K.recipes.call[4][1]?K.callDuration:0);
        for(const m of circle(b.tauntRadius+bonus)) {
          if(h.groups) {
            const group=h.groups[m.packId];
            // 침공 행군대는 들판 분대에 속하지 않는다(v2.01).
            if(group){
              if(group.route && group.state==='idle') group.route.phase=patrolPhase(group,w.t);
              group.state='chase';group.tauntUntil=p.tauntingUntil;
            }
          }
          m.tauntBy=m.followId=p.id;m.tauntUntil=p.tauntingUntil;m.flee=0;
        }
        floorRing(w,p,b.tauntRadius+bonus);
      } else {
        const radius=slot===0?b.bashRadius:p.tauntingUntil>w.t?b.tauntedRadius:b.slamRadius;
        let foes=circle(radius);
        if(slot===0) foes=foes.filter(m=>forward(m)>=distance(p,m)*Math.cos(b.angle*Math.PI/360));
        damage(foes,slot===0?b.bashDamage:b.slamDamage);
        for(const m of foes) {
          stun(m,w,slot===0?b.stun+power(p,w,'ring'):b.slamStun,api);
          if(slot===0 && !m.dead && m.d.tier==='minion') {
            const r=distance(p,m);
            shove(h,m,r?(m.x-p.x)/r:dx,r?(m.y-p.y)/r:dy,b.push,w.t);
          }
        }
        floorRing(w,p,radius, C.ringLife,true);
      }
    } else if(weapon===0) {
      const b=C.sword;
      if(slot===0) {
        damage(nearest(h,p,b.radius).slice(0,b.cap),b.damage);floorRing(w,p,b.radius);
      } else if(slot===1) {
        move(p,dx*b.dash,dy*b.dash,h.open || open);
        const length=distance(origin,p),foes=circle(Math.hypot(length,b.dashWidth)).filter(m=>
          forward(m)>=0 && forward(m)<=length && Math.abs(side(m))<=b.dashWidth);
        damage(foes,b.dashDamage);
        for(const m of foes) if(!m.dead && m.d.tier==='minion') {
          const sign=Math.sign(side(m)) || (m.serial%2?1:-1);
          shove(h,m,-dy*sign,dx*sign,b.dashPush,w.t);
        }
        floorRing(w,p,b.dashWidth);
      } else {p.rageUntil=w.t+b.rageTime;floorRing(w,p,C.finishRadius*b.rageRange);}
    } else {
      const b=C.spear;
      if(slot===0) {
        const foes=circle(Math.hypot(b.line,b.width/2)).filter(m=>forward(m)>=0 && forward(m)<=b.line && Math.abs(side(m))<=b.width/2);
        damage(foes,b.pierceDamage+foes.length*b.perHit);
        const hook=power(p,w,'hook');
        if(hook) for(const m of foes) hookMinion(p,w,h,m,hook);
        floorRing(w,p,b.line);
      } else if(slot===1) {
        const foes=circle(b.sweep).filter(m=>forward(m)>=0);
        damage(foes,b.sweepDamage);
        for(const m of foes) {stun(m,w,b.stun,api);slow(m,w,b.slowTime,b.slowMul);}
        floorRing(w,p,b.sweep);
      } else {
        h.zones.push({...origin,kind:'well',actorId:p.id,start:w.t,end:w.t+b.wellTime});
        floorRing(w,p,b.wellRadius,b.wellTime,true);
      }
    }
    return true;
  }
  function crowdCenter(h) {
    let largest=0,key;
    for(const [cell,bucket] of h.grid) if(bucket.size>largest) {largest=bucket.size;key=cell;}
    return largest?{x:Math.floor(key/128)+.5,y:key%128+.5}:null;
  }
  function allyCluster(nearFoes) {
    let best=nearFoes[0],bestCount=-1;
    for(const m of nearFoes) {
      let n=0;
      for(const o of nearFoes) if((m.x-o.x)**2+(m.y-o.y)**2<=4.84) n++;
      if(n>bestCount) {bestCount=n;best=m;}
    }
    return best && {x:best.x,y:best.y};
  }
  function allySkills(a,p,w,atk,api) {
    const h=w.horde || w.fieldHorde,b=C.allies;
    let nearFoes=null;
    if(w.horde) {if(!h.active) return;}
    else {
      nearFoes=allyFoes(h,w,a,a.role.reach+1.5,api);
      if(!nearFoes.length) return;
    }
    const pickCenter=()=>w.horde?crowdCenter(h):allyCluster(nearFoes);
    if(a.cls==='archer' && w.t>=a.rainAt) {
      const center=pickCenter();
      if(center) {
        h.zones.push({x:center.x,y:center.y,kind:'rain',actorId:a.id,atk,ticks:0,start:w.t,end:w.t+b.rainTime});
        a.rainAt=w.t+b.rainCd;callout(a,w,C.allySkillNames.rain);floorRing(w,center,b.rainRadius,b.rainTime,true,true);
      }
    }
    if(a.cls!=='wizard') return;
    if(w.t>=a.iceAt) {
      const foes=w.horde?nearby(h,a.x,a.y,b.iceRadius):allyFoes(h,w,a,b.iceRadius,api);
      if(w.horde || foes.length) {
        for(const m of foes) stun(m,w,b.iceTime,api);
        a.iceAt=w.t+b.iceCd;callout(a,w,C.allySkillNames.ice);floorRing(w,a,b.iceRadius,C.ringLife,true,true);
      }
    }
    if(w.t>=a.meteorAt) {
      const center=p.tauntingUntil>w.t?p:pickCenter();
      if(center) {
        h.zones.push({x:center.x,y:center.y,kind:'meteor',actorId:a.id,atk,end:w.t+b.meteorDelay});
        a.meteorAt=w.t+b.meteorCd;callout(a,w,C.allySkillNames.meteor);floorRing(w,center,b.meteorRadius,b.meteorDelay,false,true);
      }
    }
  }
  function advanceZones(p,w,dt,api) {
    const h=w.horde || w.fieldHorde,b=C.allies;
    for(let i=h.zones.length-1;i>=0;i--) {
      const z=h.zones[i],ended=w.t+1e-9>=z.end;
      if(z.kind==='well') {
        const owner=w.horde && !h.cave?p:w.players.find(a=>a.id===z.actorId);
        if(!owner || (!w.horde && !fieldKnight(owner,w))) {h.zones.splice(i,1);continue;}
        const foes=nearby(h,z.x,z.y,C.spear.wellRadius);
        const step=C.spear.pull*Math.max(0,Math.min(z.end,w.t)-Math.max(z.start,w.t-dt));
        for(const m of foes) if(m.d.tier==='minion') {
          const r=distance(m,z),k=Math.min(1,step/(r||1));
          move(m,(z.x-m.x)*k,(z.y-m.y)*k);index(h,m);
        }
        if(ended) areaDamage(w,owner,z,foes,C.spear.burst,api);
      } else {
        const actor=h.party.find(u=>u.id===z.actorId) || z.actor || p || w.localActor;
        if(!actor) {h.zones.splice(i,1);continue;}
        if(z.kind==='rain') {
          while(z.ticks<b.rainTime/b.rainTick && w.t+1e-9>=z.start+(z.ticks+1)*b.rainTick) {
            const foes=w.horde?nearby(h,z.x,z.y,b.rainRadius):allyFoes(h,w,z,b.rainRadius,api);
            areaDamage(w,actor,z,foes,b.rainDamage,api,z.atk);
            for(const m of foes) slow(m,w,b.rainTick,b.rainSlow);
            z.ticks++;
          }
        } else if(ended) {
          const foes=w.horde?nearby(h,z.x,z.y,b.meteorRadius):allyFoes(h,w,z,b.meteorRadius,api);
          areaDamage(w,actor,z,foes,b.meteorDamage,api,z.atk);
        }
      }
      if(ended) h.zones.splice(i,1);
    }
  }
  function fieldPursuit(h,m,w,dt) {
    const group=h.groups[m.packId];
    if(!group)return true;
    if(m.frenzy){m.state=group.state='chase';return true;}
    if(m.warnUntil>w.t)return false;
    if(m.elite && group.camp?.engaged) {m.state='chase';return true;}
    m.state=group.state;
    if(group.state==='chase') return true;
    if(m.stunUntil>w.t || m.staggerUntil>w.t) return false;
    m.followId=null;m.tell=0;
    if((h.tick+m.serial)%C.farTicks) return false;
    if(group.id && group.state==='idle' && !(m.elite && Math.hypot(m.x-m.homeX,m.y-m.homeY)>.02)) return false;
    const idle=!group.id && group.state==='idle', phase=w.t*.45+m.orbit;
    const dx=m.homeX+(idle?.55*Math.cos(phase):0)-m.x;
    const dy=m.homeY+(idle?.55*Math.sin(phase):0)-m.y;
    const d=Math.hypot(dx,dy),step=Math.min(1,(idle?.5:C.speed)*(m.slowUntil>w.t?m.slowMul:1)*dt*C.farTicks/(d||1));
    move(m,dx*step,dy*step);index(h,m);
    if(!idle) m.hp=Math.min(m.max,m.hp+m.max*dt*C.farTicks);
    return false;
  }
  // One circuit contains four directed legs and a rest at each arrival.
  function patrolRoute(points,now) {
    const legs=[];
    let period=0;
    const forward=points.slice(1).map((_,i)=>[i,i+1]);
    for(const [from,to] of [...forward,...forward.slice().reverse().map(([a,b])=>[b,a])]) {
      const [tx,ty]=points[from],[nx,ny]=points[to],dx=nx-tx,dy=ny-ty;
      const walk=Math.hypot(dx,dy)/1.25;
      legs.push({x:tx+.5,y:ty+.5,dx,dy,walk,start:period});
      period+=walk+1.5;
    }
    return {legs,period,start:now,phase:0};
  }
  function patrolPhase(g,now) {
    const r=g.route;
    return (r.phase+(g.state==='idle'?Math.max(0,now-r.start):0))%r.period;
  }
  function placePatrol(h,g,now,placeMembers) {
    const t=patrolPhase(g,now),legs=g.route.legs;
    let leg=legs[0];
    for(let i=1;i<legs.length && legs[i].start<=t;i++) leg=legs[i];
    const f=Math.min(1,(t-leg.start)/leg.walk);
    g.x=leg.x+leg.dx*f;g.y=leg.y+leg.dy*f;
    if(placeMembers) for(let i=0;i<g.members.length;i++) {
      const m=g.members[i];
      m.homeX=g.x+(i%2?.4:-.4);m.homeY=g.y+(Math.floor(i/2)-(Math.ceil(g.members.length/2)-1)/2)*.4;
      if(!m.dead && g.state==='idle') {m.x=m.homeX;m.y=m.homeY;index(h,m);}
    }
  }
  function returnPatrol(h,g,now) {
    g.state='return';
    const live=g.members.filter(m=>!m.dead);
    if(!live.length) return;
    const x=live.reduce((sum,m)=>sum+m.x,0)/live.length,y=live.reduce((sum,m)=>sum+m.y,0)/live.length;
    let best=Infinity,phase=g.route.phase;
    // Project the survivors' centre onto the closest segment, retaining travel direction.
    const reverse=g.route.phase>=g.route.legs[g.route.legs.length/2].start;
    for(const leg of g.route.legs.slice(reverse?g.route.legs.length/2:0,reverse?g.route.legs.length:g.route.legs.length/2)) {
      const f=Math.min(1,Math.max(0,((x-leg.x)*leg.dx+(y-leg.y)*leg.dy)/(leg.dx**2+leg.dy**2)));
      const d=(x-leg.x-f*leg.dx)**2+(y-leg.y-f*leg.dy)**2;
      if(d<best) {best=d;phase=leg.start+leg.walk*f;}
    }
    g.route.phase=phase;placePatrol(h,g,now,true);
  }
  function strongholdAlarm(w,c){
    if(c.fallUntil!=null || c.alarmed)return false;
    c.alarmed=c.engaged=true;c.next=w.t;c.waveAt=w.t;
    w.events.push({kind:'strongholdAlarm',strongholdId:c.id,x:c.x,y:c.y});
    return true;
  }
  function fallStronghold(w,c,reward){
    if(c.fallUntil!=null)return false;
    c.pop=0;c.queuedInvasion=null;
    if(c.tier!=='hq'){
      const cfg=DATA.STRONGHOLD_FRONT;
      const siblings=w.fieldHorde.camps.filter(other=>other!==c && other.sector===c.sector && other.fallUntil==null);
      if(c.tier==='village')for(const other of siblings)other.pop*=1-cfg.relief.villageBossSibling;
      const source=siblings.find(other=>!other.queuedInvasion && other.pop>=cfg.tiers[other.tier].cap*cfg.triggers.revenge.minSourceRatio);
      if(source && w.requestRevenge)w.requestRevenge(source,c);
    }
    c.clearAt=c.fallUntil=w.t+c.peaceSec;c.fellAt=w.t;c.engaged=c.alarmed=false;   // v2.34q fellAt: 실제 토벌 시각
    for(const g of w.fieldHorde.groups)if(g.strongholdId===c.id)g.respawnAt=c.fallUntil;
    // v2.08b 들판 거점을 함락하면 기여자 전원에게 수성 쐐기돌(성 방어 +4~+7 강화 재료)
    const fort=DATA.DEFENSE.plus?.fortStone,stones=reward && fort?.camp?.[c.tier];
    if(stones)for(const actor of w.players)if(!actor.dead && c.contributors.includes(actor.id)){
      actor.res ||= {};actor.res.fortStone=(actor.res.fortStone||0)+stones;
      const notes=actor.gearNotes ||= [];
      if(notes.length>=4)notes.shift();
      notes.push({text:fort.name+' +'+stones,until:w.t+2.5});
    }
    // v2.29d 들판 거점 함락: 기여자마다 35%씩 쌓여 1이 되면 토벌 인장(난수를 안 써서 들판 재현 그대로, 평균은 같다)
    if(reward)for(const actor of w.players)if(!actor.dead && c.contributors.includes(actor.id) && KnightGear.supported(actor)){
      actor.sealProgress=(actor.sealProgress||0)+DATA.DUNGEON_SEAL.campChance;
      if(actor.sealProgress>=1-1e-9){actor.sealProgress-=1;KnightGear.giveSeal(actor,1,w,'거점 함락');}
    }
    if(reward && c.tier==='village'){
      for(const actor of w.players)if(!actor.dead && c.contributors.includes(actor.id)){
        actor.gold+=4;actor.inv.red+=2;actor.inv[c.sector]=(actor.inv[c.sector]||0)+1;
        KnightGear.award(actor,w,'camp',c,w.fieldHorde.gearMarks ||= []);
      }
      c.chest=true;
      for(const [key,nest] of Object.entries(DATA.NESTS))if(nest.side===c.sector){
        const st=w.nests[key] ||= {pressure:DATA.FRONT.initial,next:null,peace:0,rebuild:0};
        st.pressure=Math.max(0,st.pressure-35);
      }
    }
    return true;
  }
  function rebuildStronghold(w,c){
    if(c.fallUntil==null)return false;
    c.pop=DATA.STRONGHOLD_FRONT.tiers[c.tier].initial;
    delete c.fallUntil;delete c.clearAt;c.deployed=0;c.alarmed=c.engaged=c.warned=c.chest=false;c.contributors=[];
    const h=w.fieldHorde;
    for(const g of h.groups)if(g.strongholdId===c.id){
      g.respawnAt=null;g.hornUsed=false;g.state='idle';
      for(const m of g.members){
        if(!g.asleep && m.dead){h.active++;if(m.elite)h.elites++;}
        Object.assign(m,{hornUsed:false,deathTriggered:false,affixPaid:false,pulseAt:0,shieldBroken:false,selfBlast:false,specialReady:null,castEnds:0,vulnUntil:0,chantUntil:0,dead:false,hp:m.max,x:m.homeX,y:m.homeY,frenzy:false,roomSpeed:m.baseSpeed||1,tell:0,warnUntil:0,
          stunUntil:0,staggerUntil:0,breakUntil:-Infinity,poise:m.d.poiseMax,followId:null,ready:w.t+C.attackEvery});
        index(h,m);
      }
    }
    h.refreshGroups(true);return true;
  }
  function sentry(c,w,players,h) {
    if(c.fallUntil!=null || c.alarmed)return;
    const m=h.byId.get(c.sentryId);
    if(!m || m.dead || m.stunUntil>w.t){if(m)m.warnUntil=0;return;}
    const observer=players.find(a=>distance(a,m)<=7+1e-9 && shotClear(h,m.x,m.y,a.x,a.y));
    if(!observer){m.warnUntil=0;return;}
    if(!m.warnUntil){c.observerId=observer.id;m.warnUntil=w.t+1.2;fieldLesson(observer,w,'sentry');}
    else if(w.t+1e-9>=m.warnUntil){m.warnUntil=0;strongholdAlarm(w,c);}
  }
  function joinCamp(camp,w,players) {
    if(!players.length) {camp.engaged=false;return;}
    let fighting=false,nearest=null,best=Infinity;
    for(const g of camp.groups) {
      if(g.asleep || g.respawnAt!=null) continue;
      if(g.state==='chase') fighting=true;
      if(g.state!=='idle') continue;
      for(const p of players) {
        const d=distance(g,p);
        if(d<best) {best=d;nearest=g;}
      }
    }
    if(!camp.alarmed && !fighting && (!camp.engaged || !nearest || best>C.squad.leash)) camp.engaged=false;
    if(fighting && !camp.engaged) {camp.engaged=true;camp.next=w.t+C.squad.join;}
    if(camp.engaged && w.fieldHorde.active+(w.fieldHorde.siegeCount||0)>=160 && best>7)return;
    if(nearest && (camp.alarmed || best<=(camp.engaged?C.squad.leash:nearest.engageRadius||C.squad.engage)) && (!camp.engaged || w.t+1e-9>=camp.next)) {
      nearest.state='chase';camp.engaged=true;
      for(const m of nearest.members) m.ready=Math.max(m.ready,w.t+C.attackEvery);
      camp.next=w.t+C.squad.join;
    }
  }
  // Personal session history uses simulation time, including the part of a walk inside the window.
  function huntLog(p,w) {
    return p.huntLog ??= {since:w.t,events:[],kills:0,red:0,gold:0,drank:0,walks:[],lastCamp:null};
  }
  function huntEvent(p,w,kills,red,gold,drank) {
    if(!KnightGear.supported(p)) return;
    const r=huntLog(p,w);
    r.kills+=kills;r.red+=red;r.gold+=gold;r.drank+=drank;
    r.events.push({t:w.t,kills,red,gold,drank});
  }
  function fieldLesson(p,w,key) {
    if(p.cls!=='knight' || p.fieldLessons?.[key]) return;
    (p.fieldLessons ||= {})[key]=true;
    (p.lessonQueue ||= []).push(key);
  }
  function caveRelief(w,key){
    const owner=w.fieldHorde?.camps?.find(c=>c.linkedNest===key && c.tier==='hq');
    if(owner)owner.pop=Math.max(0,owner.pop-DATA.STRONGHOLD_FRONT.relief.caveMob);
  }
  function huntKill(p,w,m) {
    const h=w.fieldHorde,g=h.groups[m.packId],c=g.camp;
    const hold=g.holdId && h.holds.get(g.holdId);
    if(hold && hold.state!=='cooldown' && !m.selfBlast && w.players.includes(p)) hold.contributors.add(p.id);
    const owner=w.strongholds?.[m.strongholdId];
    if(owner){
      const relief=DATA.STRONGHOLD_FRONT.relief;
      owner.pop=Math.max(0,owner.pop-relief.fieldMob-(m.elite && owner.tier==='outpost'?relief.outpostBoss:0));
      if(w.sectorFront?.[owner.sector])Object.assign(w.sectorFront[owner.sector],{lastVisitAt:w.t,neglectStage:0,prodSent:false});
    }
    const sector=g.id.split('-')[0];
    if(c && w.players.includes(p) && !c.contributors.includes(p.id))c.contributors.push(p.id);
    if(g.type==='reserve' || g.type==='filler' || g.type==='roadAnimal'){
      huntEvent(p,w,m.selfBlast?0:1,0,0,0);return;
    }
    if(m.elite && c)for(const group of h.groups)if(group.strongholdId===c.id){
      for(const other of group.members)if(!other.dead){other.frenzy=true;other.roomSpeed=1.45*(other.baseSpeed||1);}
      if(!group.asleep)group.state='chase';
    }
    const cleared=g.type!=='patrol' && g.members.every(o=>o.dead) &&
      (!c || c.clearAt==null && c.groups.every(row=>row.members.every(o=>o.dead)));
    if(g.type==='hqGuard'){
      if(cleared) h.onGuardCleared(p,g,m);
      huntEvent(p,w,m.selfBlast?0:1,0,0,0);return;
    }
    if(m.elite) KnightGear.reward(p,w,sector,'elite',m);
    if(cleared) KnightGear.reward(p,w,sector,c?'camp':'squad',m);
    if(c && cleared)fallStronghold(w,c,true);
    if(!h.loop){
      if(cleared && g.holdId){g.respawnAt=w.t+g.respawnWait;h.onSquadCleared(p,g);}
      return;
    }
    if(c && cleared) fieldLesson(p,w,'camp');
    let red=0,gold=0;
    if(cleared) {
      if(c) {
        c.clearAt=c.fallUntil;
        for(const row of c.groups) row.respawnAt=c.clearAt;
        huntLog(p,w).lastCamp=w.t-(c.engagedAt??w.t);
        delete c.engagedAt;
      } else g.respawnAt=w.t+(g.respawnWait || C.squad.respawn);
      // v2.14 바깥 땅 약탈자 거점(전초·천막촌·본거지)은 분대 보상의 몇 배를 준다.
      red=c?h.loop.campRed+power(p,w,'dealer'):Math.round(h.loop.squadRed*(g.rewardMul || 1));gold=c?h.loop.campGold:Math.round(h.loop.squadGold*(g.rewardMul || 1));
      p.inv.red+=red;p.gold+=gold;
      h.notice={until:w.t+2,text:(c?c.name+' 군락':'분대')+' 정리! 물약 +'+red};
    }
    if(cleared && g.holdId)h.onSquadCleared(p,g);
    huntEvent(p,w,m.selfBlast?0:1,red,gold,0);
  }
  function huntTarget(p,h) {
    const supply=p.inv.red<h.loop.low;
    if(!supply && h.members.some(m=>!m.dead && distance(p,m)<=h.loop.quietRadius)) return null;
    let nearest=null,best=Infinity;
    for(const unit of supply?h.gates:h.hunts) {
      const d=distance(p,unit);
      if(d>=best || !supply && !(unit.groups||[unit]).some(g=>g.members.some(m=>!m.dead))) continue;
      best=d;nearest=unit;
    }
    return nearest && {x:nearest.x,y:nearest.y,id:nearest.id,supply};
  }
  function updateHunt(w,h,dt,api,observers) {
    const outside=h.outside || api.outside;
    for(const c of h.camps)if(c.fallUntil!=null && w.t>=c.fallUntil && outside(c.x,c.y,w) &&
      h.groups.filter(g=>g.strongholdId===c.id).every(g=>g.members.every(m=>outside(m.homeX,m.homeY,w))))rebuildStronghold(w,c);
    if(!h.loop) return;
    for(const p of observers) {
      if(p.dead || !KnightGear.supported(p)) continue;
      const r=huntLog(p,w);
      while(r.events.length && r.events[0].t<=w.t-300) {
        const e=r.events.shift();
        r.kills-=e.kills;r.red-=e.red;r.gold-=e.gold;r.drank-=e.drank;
      }
      while(r.walks.length && r.walks[0].end<=w.t-300) r.walks.shift();
      if(p.moving && !p.attackT && !p.hordeSwing && !p.hitT) {
        const last=r.walks.at(-1);
        if(last && w.t-last.end<=dt+.00001) last.end=w.t;
        else r.walks.push({start:w.t-dt,end:w.t});
      }
      if(w.t>=(r.nextGuide||0)) {r.guide=huntTarget(p,h);r.nextGuide=w.t+.25;}
    }
  }
  function reviveFieldGroup(w,h,group) {
    for(const m of group.members) {
      const wasDead=m.dead;
      Object.assign(m,{hornUsed:false,deathTriggered:false,affixPaid:false,pulseAt:0,shieldBroken:false,selfBlast:false,specialReady:null,castEnds:0,vulnUntil:0,chantUntil:0,x:m.homeX,y:m.homeY,hp:m.max,dead:false,tell:0,flee:0,transferred:false,
        breakUntil:-Infinity,breakBonusUntil:0,poise:m.d.poiseMax,staggerUntil:0,ready:w.t+C.attackEvery});
      if(!group.asleep) {index(h,m);if(wasDead){h.active++;if(m.elite) h.elites++;}}
    }
    if(group.route && group.state!=='idle') group.route.start=w.t;
    group.hornUsed=false;group.respawnAt=null;group.state='idle';
  }
  function fieldTick(w,h,dt,api) {
    h.tick++;
    if(h.refreshGroups && (h.tick%C.farTicks===1 || w.sieges?.length)) h.refreshGroups();
    const observers=w.players;
    for(const actor of observers)if(actor!==w.localActor && twoActive(actor,w)){
      if(actor.hordeSwing && actor.hordeSwing.at<=w.t){impact(actor,w,actor.hordeSwing,api);actor.hordeSwing=null;}
      twoTick(actor,w,api);
      if(spellActor(actor))tickSpell(actor,w,h,dt,api,actor.moving);
    }
    if(h.huntConfig || h.layoutVersion===200) updateHunt(w,h,dt,api,observers);
    const players=observers.filter(a=>!a.dead && !api.safe(a));
    for(const p of players) if(!twoActive(p,w) && p.fieldAutoSkills && fieldKnight(p,w) && p.fieldSkillReady.some(at=>at<=w.t) && nearby(h,p.x,p.y,C.far).length) {
      for(let i=0;i<3;i++) cast(p,w,i,api);
    }
    if(h.zones.length) advanceZones(null,w,dt,api);
    if(h.layoutVersion===200 || h.partyField) {
      const hasParty=p=>!p.dead && !p.interior && p.fieldParty?.enabled!==false && !!(p.fieldParty?.slots?.length || p.fieldParty?.members?.length);
      if(h.party.length) h.party=h.party.filter(a=>observers.some(p=>p.id===a.ownerId && hasParty(p)));
      for(const actor of observers) if(hasParty(actor)) party(actor,w,dt,api);
    } else if(h.party.length) h.party.length=0;
    if(h.rings.length) h.rings=h.rings.filter(r=>r.end>w.t);
    while(h.skillKills.length && h.skillKills[0]<=w.t-10) h.skillKills.shift();
    const canRebuild=g=>(!h.loop || !observers.some(p=>!p.dead && distance(p,g.camp||g)<=h.loop.protectRadius)) &&
      g.members.every(m=>api.outside(m.homeX,m.homeY,w));
    let siegeList=null;
    for(const group of h.groups) {
      if(group.type==='summon' && !group.asleep && group.members.every(m=>m.dead && w.t-m.fell>C.flightTime+.35)){
        h.refreshGroups?.(true);
        continue;
      }
      const owner=w.strongholds?.[group.strongholdId];
      if(owner?.fallUntil!=null || group.type==='reserve' && group.wave>owner.deployed)continue;
      if(group.asleep && group.respawnAt==null) continue;
      if(group.route && group.state==='idle') placePatrol(h,group,w.t,true);
      if(group.asleep || !group.members.some(m=>!m.dead)) {
        if(group.type==='camp' || group.type==='reserve' || group.type==='summon' || group.type==='hqGuard')continue;
        const hold=group.holdId && h.holds.get(group.holdId);
        if(hold?.state==='active')continue;
        if(hold?.state==='cooldown'){
          if(w.t<hold.cooldownUntil || h.groups[hold.basePackIds[0]]!==group)continue;
          const squads=hold.basePackIds.map(id=>h.groups[id]);
          if(squads.every(g=>canRebuild(g))){
            for(const g of squads) reviveFieldGroup(w,h,g);
            hold.state='ready';hold.contributors.clear();
          }
          continue;
        }
        group.respawnAt ??= w.t+(group.respawnWait || C.squad.respawn);
        if(w.t>=group.respawnAt && canRebuild(group)) reviveFieldGroup(w,h,group);
        continue;
      }
      let nearest=Infinity;
      for(const p of players)if(group.type!=='roadAnimal' || group.state==='chase' || !h.onRoad(p.x,p.y)) nearest=Math.min(nearest,distance(p,group));
      if(group.state==='return') {
        const live=group.members.filter(m=>!m.dead);
        if(live.every(m=>Math.hypot(m.x-m.homeX,m.y-m.homeY)<.25)) {
          if(group.route) group.route.start=w.t;
          group.state='idle';for(const m of live) if(!m.guard)m.hp=m.max;
        }
      } else if(group.type==='roadAnimal' && (siegeList??=w.monsters.filter(m=>m.siege && !m.dead)).some(m=>distance(m,group)<=5)){   // v2.22 최적화: 공성 몹 목록은 한 번만
        group.state='idle';
      } else if(group.state==='idle' && !group.camp && nearest<=(group.type==='roadAnimal'?2.2:group.engageRadius||C.squad.engage)) {
        if(group.route) {
          group.route.phase=patrolPhase(group,w.t);
          for(const p of players) if(distance(p,group)<=C.squad.engage) fieldLesson(p,w,'patrol');
        }
        group.state='chase';
        for(const m of group.members) if(!m.dead) m.ready=Math.max(m.ready,w.t+C.attackEvery);
      }
      else if(group.state==='chase' && h.layoutVersion!==200 && nearest>(group.leash || C.squad.leash) && !(group.tauntUntil>w.t || group.supportUntil>w.t)) {
        if(group.route) returnPatrol(h,group,w.t);
        else group.state='return';
      }
    }
    if(h.camps) for(const camp of h.activeCamps || h.camps) {
      if(camp.fallUntil!=null)continue;
      if(camp.tier==='hq' && players.some(p=>distance(p,camp)<3))strongholdAlarm(w,camp);
      if(camp.alarmed && camp.deployed<camp.waves && w.t>=camp.waveAt){
        const g=h.groups.find(g=>g.strongholdId===camp.id && g.wave===camp.deployed+1);
        const active=h.active+(h.siegeCount||0);
        if(camp.tier==='village' || active<160 && active+g.members.length<=180){
          camp.deployed++;camp.waveAt=w.t+4;g.state='chase';g.deploying=true;
          h.refreshGroups(true);g.deploying=false;
        }
      }
      if(camp.guardId) sentry(camp,w,players,h);
      joinCamp(camp,w,players);
    }
    for(const g of h.groups){
      if(g.state!=='chase' || g.asleep){
        if(g.chaseAt!=null)for(const m of g.members){m.specialReady=null;m.castEnds=m.specialActUntil=0;}
        g.chaseAt=null;continue;
      }
      if(g.chaseAt==null){
        g.chaseAt=w.t;
        for(const m of g.members)if(m.d.chant)m.specialReady=w.t+(m.d.hornCall?.afterSec||m.d.chant.every);
        if(g.formation==='ambush_ring')for(const m of g.members)m.ambushBoostUntil=w.t+1.5;
        if(g.formation==='wave_pack'){g.secondWaveAt=w.t+2;g.released=false;}
      }
      if(g.formation==='wave_pack' && !g.released){
        const first=g.members.filter(m=>m.wavePart===1);
        if(w.t>=g.secondWaveAt || first.filter(m=>m.dead).length*2>=first.length){
          g.released=true;g.rushUntil=w.t+1.5;specialRing(h,w,g,2,'#ffd266',.4);
        }
      }
    }
    bonesTick(w,dt,api);   // v2.35b 해골 군단
    const partyAllies=[...(h.party.length?h.party.filter(a=>!(a.restUntil>w.t) && !api.safe(a)):[]),...(h.bones||[]).filter(b=>!(b.restUntil>w.t) && !api.safe(b))];
    const allies=[...players.flatMap(a=>api.escorts(a).filter(e=>e.hp>0 && (!h.shots || h.guardShotsOnly || !api.safe(e)))),...partyAllies];
    advanceMobs(w,h,h.members,[...players,...allies],dt,api);
    while(h.kills.length && h.kills[0]<=w.t-5) h.kills.shift();
  }
  function tick(p,w,dt,api) {
    const h=w.horde;h.tick++;
    if(h.fill && h.active<C.counts[h.settings.count]) spawn(p,w,C.counts[h.settings.count]-h.active,false,h.outer);
    if(h.wave && w.t>=h.nextWave) {spawn(p,w,C.waveCount,false,h.outer);h.nextWave+=C.waveTime;}
    const fighters=h.cave?w.players.filter(a=>a.caveInput && a.hp>0 && !a.dead):[p];
    for(const actor of fighters) if(!twoActive(actor,w) && (h.cave?actor.caveInput.auto:h.autoSkills) && h.active && !actor.lockT)
      for(let i=0;i<3;i++) cast(actor,w,i,api);
    advanceZones(p,w,dt,api);
    party(p,w,dt,api);
    while(h.skillKills.length && h.skillKills[0]<=w.t-10) h.skillKills.shift();
    h.rings=h.rings.filter(r=>r.end>w.t);
    bonesTick(w,dt,api);legionTick(w,dt,api);
    const players=[...w.players.filter(o=>!o.dead && (!h.cave || o.hp>0 && o.caveInput)),...h.party.filter(a=>!(a.restUntil>w.t)),...(h.bones||[]).filter(b=>!(b.restUntil>w.t)),...(h.legion||[])];
    advanceMobs(w,h,w.monsters,players,dt,api);
    let keep=0;
    for(const m of w.monsters) {
      if(m.dead && w.t-m.fell>=C.flightTime+(m.d.hordeHp ? .35 : 0)) h.byId.delete(m.id);
      else w.monsters[keep++]=m;
    }
    w.monsters.length=keep;
    for(const actor of fighters) if(!h.cave || actor.hp>0) tickFighter(actor,w,dt,api);
    while(h.kills.length && h.kills[0]<=w.t-5) h.kills.shift();
    while(h.pots.length && h.pots[0]<=w.t-10) h.pots.shift();
    while(h.damage.length && h.damage[0][0]<=w.t-1) h.damage.shift();
  }
  function tickFighter(p,w,dt,api){
    const h=w.horde;
    for(const k of ['atkCd','attackT','drinkT','hitT','lockT','autoCd','skillCd','skill2Cd']) p[k]=Math.max(0,p[k]-dt);
    let target=h.byId.get(p.focusId);
    if(target?.dead) target=null;
    const dest=p.destination || (target && distance(p,target)>((spellActor(p)?spellRange(p):bowWeapon(p)?.range) ?? basicRange(p,w,api))?target:null);
    p.moving=false;
    if(dest && !p.lockT) {
      const d=distance(p,dest);
      if(d>.07) {
        p.aimX=(dest.x-p.x)/d;p.aimY=(dest.y-p.y)/d;p.face=p.aimX-p.aimY>=0?1:-1;
        const slow=p.caveInput?.slowUntil>w.t?CaveRooms.config.crypt.wraithSlow:1;
        const step=Math.min(d,p.c.spd*twoMove(p,w)*slow*(1+KnightGear.bonus(p,'move')/100)*(p.caveInput?.hasteUntil>w.t?CaveRooms.config[h.cave.dungeon].haste:1)*dt);move(p,p.aimX*step,p.aimY*step);p.walkT+=dt*5;p.moving=true;
      } else p.destination=null;
    }
    if(p.hordeSwing && w.t>=p.hordeSwing.at) {impact(p,w,p.hordeSwing,api);p.hordeSwing=null;}
    if(twoActive(p,w)){twoTick(p,w,api);if(spellActor(p))tickSpell(p,w,h,dt,api,p.moving);return;}
    if(spellActor(p)) tickSpell(p,w,h,dt,api,p.moving);
    if(bowActor(p)) tickBow(p,w,h,dt,api,p.moving);
    if(!spellActor(p) && !bowActor(p) && !target && p.autoSwing) target=nearest(h,p,basicRange(p,w,api))[0];
    if(!spellActor(p) && !bowActor(p) && !p.lockT && !p.atkCd && (p.manual || target && distance(target,p)<=basicRange(p,w,api))) {
      swing(p,w,target,api);p.manual=false;
    }
    GAME.autoSpecial(p,w);
    if(p.autoPot && !p.autoCd && (p.hp/p.maxhp<=DATA.AUTO_POT.at || p.cauldron && p.inv.orange && GAME.drinkChoice(p,w,true)==='orange') && api.drink(p,w,true)) p.autoCd=DATA.AUTO_POT.every;
  }
  function command(p,w,action,api) {
    const h=w.horde,s=h.settings,k=action.key;
    if(Object.hasOwn(choices,k)) {
      if(k==='weapon' && (bowActor(p) || spellActor(p))){
        if(KnightGear.cycle(p)!=='ok') return false;
        s.weapon=p.fieldWeapon;return true;
      }
      if(k==='weapon' && p.cls!=='knight') return false;
      const n=choices[k].length,step=action.step===-1?-1:1;
      s[k]=k==='count'?Math.max(0,Math.min(n-1,s[k]+step)):(s[k]+step+n)%n;
      if(k==='kind') for(const m of w.monsters) if(!m.elite && !m.dead) {
        m.kind=C.kinds[s.kind];
        m.d={...DATA.MONSTERS[m.kind],tier:m.tier,hp:m.max,def:0,poiseMax:0,xp:0,gold:0,lootP:0};
      }
      if(k==='weapon') {p.shieldHits=0;p.rageUntil=0;p.counterAt=0;}
      if(k==='mode' || k==='weapon') {p.comboIndex=0;p.hordeSwing=null;}
    } else switch(k) {
      case 'autoSkills':if(!KnightGear.supported(p)) return false;h.autoSkills=!h.autoSkills;break;
      case 'skill0':case 'skill1':case 'skill2':return cast(p,w,Number(k.slice(-1)),api);
      case 'spawn':spawn(p,w,C.counts[s.count]);break;
      case 'elite':spawn(p,w,1,true);break;
      case 'fill':h.fill=!h.fill;break;
      case 'wave':h.wave=!h.wave;h.nextWave=w.t;break;
      case 'clear':delete h.quills;delete h.backfires;h.zones.length=h.rings.length=0;p.rageUntil=p.tauntingUntil=p.shieldHits=0;w.monsters.length=0;h.byId.clear();h.grid.clear();h.active=h.elites=0;h.events.length=0;h.fill=h.wave=false;api.clear(p);break;
      case 'auto':p.autoSwing=!p.autoSwing;p.focusId=null;break;
      case 'attack':
        if(h.cave?.plan && CaveRooms.nearDevice(w,p)){
          p.focusId=p.destination=null;p.manual=true;break;
        }
        if((h.escape || h.cave) && (!h.byId.has(p.focusId) || h.byId.get(p.focusId).dead)) {
          p.focusId=nearest(h,p,C.far)[0]?.id;
          if(p.focusId) p.destination=null;
        }
        p.manual=true;break;
      case 'potion':return api.drink(p,w,false);
      case 'autoPot':p.autoPot=!p.autoPot;break;
      case 'point':{
        if(!Number.isFinite(action.x+action.y)) return false;
        const near=nearest(h,action,.7)[0];p.focusId=near?.id;
        p.destination=!near && (h.open || open)(action.x,action.y)?{x:action.x,y:action.y}:null;break;
      }
      default:return false;
    }
    return true;
  }
  return {pedActor,pedTick,brewMark,pedMates,dropBrews,pedTwoState:twoState,twoPotionOf:(p,w)=>twoPotion(p,w,twoState(p,w)),twoRedHeal,potionNow:(p,w)=>twoActive(p,w) && twoPotion(p,w,twoState(p,w)),comboOn,blueShare:p=>comboOn(p)?0:T.jobs[p.cls]?.blueShare||0,twoPer:per,twoCells:cellsOf,party,summon,monsterAction,monsterDeath,caveRelief,strongholdAlarm,fallStronghold,rebuildStronghold,targets,visible,basicLevel,twoSkill,addLap(p,w){if(!twoActive(p,w))return false;const s=twoState(p,w);for(const c of ['red','blue']){s[c]=Math.min(cellsOf(s,c),s[c]+per(s,c));s[c+'Locked']=s[c]>per(s,c);}return true;},escortAbsorb,saveTwo,loadTwo,escortTick,escortBuff,twoCounter,buff,twoEnabled,twoActive,twoMove,twoCombat,twoPress,twoTick,spellActor,boneActor,boneHurt,bonesOf,upgradeBones,dropBones,boneSpawn,boneSkill,boneDrink,boneCap,bonesTick,spellRange,tickSpell,absorb,blueCharge,bowActor,bowWeapon,tickBow,fieldLesson,hurt,afterDrink,weaponOf,huntTarget,huntEvent,huntKill,reviveFieldGroup,patrolRoute,patrolPhase,placePatrol,returnPatrol,cast,fieldKnight,shieldDamage,create,grade,monsterDef,biteDamage,tick,fieldTick,index,swing,impact,command,hit,spawn,open,terrain,defaults};
})();
