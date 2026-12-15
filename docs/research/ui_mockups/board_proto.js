const R=[
 {id:'b1',name:'로웬 레이드',where:'화산 칼데라 · 2층',tag:'보스 64%',tc:'#c9a6ff',land:'volcano',act:'boss',cave:true,cls:'knight',party:['wizard','archer','crossbow'],hp:[82,70,91,38],names:['로웬','이브','미르','한'],kills:212,extra:'+6명'},
 {id:'b2',name:'루나 팀',where:'밀림 · 전리품',tag:'위험',tc:'#ffd98c',land:'jungle',act:'fight',cls:'wizard',party:['knight','archer'],hp:[31,72,80],names:['루나','세라','바론'],kills:88,alert:1},
 {id:'b3',name:'핀 팀',where:'사막 들판 · 경험치',tag:'사냥',tc:'#9be37a',land:'desert',act:'fight',cls:'archer',party:['crossbow'],hp:[88,64],names:['핀','타오'],kills:143},
 {id:'b4',name:'카이 팀',where:'얼음 들판 · 재료',tag:'이동',tc:'#9be37a',land:'ice',act:'walk',cls:'knight',party:['wizard'],hp:[95,83],names:['카이','노아'],kills:57},
 {id:'b5',name:'유나',where:'붉은샘 분지 · 채비',tag:'마을',tc:'#cfc4ad',land:'basin',act:'town',town:true,cls:'crossbow',party:[],hp:[100],names:['유나'],kills:0},
];
document.querySelectorAll('.overlay').forEach(e=>e.classList.add('hidden'));
const css=`#bd{position:fixed;inset:0;z-index:99;background:#0b0c0e;font-family:Galmuri11,sans-serif;color:#e5dfd3;overflow:hidden}
#bd .top{height:60px;padding:9px 12px 0;background:linear-gradient(#2a1f17,#1d1610);border-bottom:3px solid #000;position:relative}
#bd .top b{font-size:20px;color:#ffd98c;text-shadow:2px 2px 0 #000}#bd .top small{display:block;font-size:11px;color:#cfc4ad;margin-top:3px}
#bd .coin{position:absolute;right:10px;top:12px;font-size:13px;color:#ffd98c;background:rgba(0,0,0,.55);padding:4px 8px;border:2px solid #000}
#bd .alert{display:flex;align-items:center;gap:8px;margin:7px 8px 2px;padding:6px 8px;background:#2e2414;border:2px solid #000;box-shadow:inset 0 0 0 1px #c9a14a;font-size:12px;color:#ffd98c}
#bd .alert i{width:8px;height:8px;background:#ffd98c;border:1px solid #000}#bd .alert span{margin-left:auto;color:#cfc4ad;text-decoration:underline}
#bd .row{margin:6px 8px 0;border:2px solid #000;background:#1d1610;box-shadow:0 0 0 1px #4a3826}
#bd .row.warn{box-shadow:0 0 0 2px #c9a14a}
#bd .hd{display:flex;align-items:baseline;gap:6px;padding:4px 6px 3px;font-size:12px}#bd .hd b{color:#e5dfd3}#bd .hd small{color:#9a9283;font-size:10px}
#bd .hd em{margin-left:auto;font-style:normal;font-size:11px;padding:0 5px;background:#000a;border:1px solid #000}
#bd .cv canvas{display:block;width:100%;height:auto;image-rendering:pixelated}
#bd .crew{display:flex;gap:5px;padding:4px 6px 5px}#bd .m{flex:1;font-size:10px;color:#cfc4ad}#bd .m u{display:block;height:4px;margin-top:2px;background:#2a2a2a;border:1px solid #000}#bd .m u b{display:block;height:100%}
#bd .rooms{position:absolute;left:0;right:0;bottom:0;height:60px;display:flex;background:#1a120c;border-top:3px solid #000}
#bd .room{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:12px;color:#9a9283;gap:3px}#bd .room svg{width:20px;height:20px}
#bd .room.on{color:#ffd98c;box-shadow:inset 0 3px 0 #e0bf7a;background:linear-gradient(#2e2218,#1a120c)}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const ic=d=>'<svg viewBox="0 0 16 16"><path fill="currentColor" d="'+d+'"/></svg>';
const bd=document.createElement('div');bd.id='bd';
bd.innerHTML='<div class="top"><b>현황판</b><small>5팀 · 18명 · 시간당 약 1,240 G</small><div class="coin">금고 12,480</div></div>'+
 '<div class="alert"><i></i>루나 팀 · 루나 체력 31% · 물약 4병<span>보러 가기</span></div>'+
 R.map(r=>'<div class="row'+(r.alert?' warn':'')+'"><div class="hd"><b>'+r.name+'</b><small>'+r.where+'</small><em style="color:'+r.tc+'">'+r.tag+'</em></div><div class="cv" data-live="'+r.id+'"></div><div class="crew">'+
   r.names.map((n,i)=>'<div class="m">'+n+'<u><b style="width:'+r.hp[i]+'%;background:'+(r.hp[i]<40?'#e0bf7a':'#7fbf5a')+'"></b></u></div>').join('')+(r.extra?'<div class="m">'+r.extra+'</div>':'')+'</div></div>').join('')+
 '<div class="rooms"><div class="room on">'+ic('M1 2h6v6H1zM9 2h6v6H9zM1 10h6v5H1zM9 10h6v5H9z')+'현황판</div><div class="room">'+ic('M3 1h10v14H3zM5 3v2h6V3zM5 7v1h6V7zM5 10v1h4v-1z')+'명부</div><div class="room">'+ic('M2 2h12v9H2zM7 11h2v4H7zM4 4h5v1H4zM4 6h7v1H4z')+'모집</div><div class="room">'+ic('M1 6l7-4 7 4v9H1zM4 9h8v5H4z')+'창고</div><div class="room">'+ic('M2 14V6l3-3 3 3 3-3 3 3v8zM6 9h4v5H6z')+'시설</div></div>';
document.body.appendChild(bd);
HQLive.mount(bd);
window.__info=id=>{const r=R.find(x=>x.id===id);if(!r)return null;return {cls:r.cls,gender:'female',land:r.land,mode:r.town?'town':'hunt',live:{act:r.act,foes:[],n:r.act==='fight'?5:1,cave:!!r.cave,town:!!r.town,land:r.land},kills:r.kills,hp:r.hp[0],maxhp:100,label:'',party:r.party.map(c=>({cls:c,gender:'male'}))};};
return R.length;
