// Small canvas silhouettes for the period before an optional PNG has loaded.
window.MAZE_PAINT = (() => {
  function draw(g,folder,name,x,y,face=1) { // doorFace
    const key='maze/'+folder+'/'+name;
    if (PIXEL_ENV.has(key)) {
      const wall=/^(gate_bars|peek_grate|crack_wall|seal_door)/.test(name);
      PIXEL_ENV.draw(g,key,x,y,1,face,null,wall?16:0);return;
    }
    g.save();g.translate(x,y);
    const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
    const oval=(x,y,rx,ry,color)=>{
      g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=color;g.fill();
    };
    const line=(points,color,width)=>{
      g.beginPath();g.moveTo(...points[0]);for (const p of points.slice(1)) g.lineTo(...p);
      g.strokeStyle=color;g.lineWidth=width;g.stroke();
    };
    const stone='#928c96',iron='#595962',gold='#efc47b',wood='#99623e',dark='#322b37';
    const awake=name.endsWith('_1'),dir=name.endsWith('nw')?1:-1;
    if (/^(rail|chain)_/.test(name)) {
      const rail=name.startsWith('rail');
      if (rail) for (const t of [-12,0,12]) line([[t-6,dir*t/2+3],[t+6,dir*t/2-3]],wood,4);
      for (const delta of rail?[-4,4]:[0]) {
        line([[-16,-dir*8+delta],[16,dir*8+delta]],iron,rail?3:4);
        for (const t of [-12,-4,4,12]) rect(t-1,t*dir/2+delta-1,3,2,rail?'#b7b1aa':gold);
      }
    } else if (name==='paw_trail') {
      for (const [u,v] of [[-5,2],[5,-4]]) {
        oval(u,v,3,2,'#806c5e'); for (let j=-1;j<2;j++) oval(u+j*2,v-3,1,1,'#978472');
      }
    } else if (name==='glass_light') {
      line([[-17,4],[-2,-4],[10,1]],'#9987b983',6);line([[-9,8],[6,0],[16,4]],'#81afbf73',4);
    } else if (name.startsWith('floor_hole')) {
      if (awake) oval(0,-1,19,9,dark);
      else {oval(0,-1,17,7,'#8f8070');line([[-15,0],[-6,1],[-2,-4],[2,2],[10,-2]],dark,2);}
    } else if (/^(gate_bars|peek_grate|seal_door|ward_wall|crack_wall)/.test(name)) {
      const glow=name.startsWith('ward'),crack=name.startsWith('crack'),peek=name.startsWith('peek');
      g.transform(1,dir*.5,0,1,0,0);
      if (crack || peek || glow) rect(-16,-27,32,27,glow?'#9d8aff77':stone);
      if (crack) line([[-5,-26],[0,-19],[-4,-14],[4,-8],[1,0]],dark,3);
      else if (peek) {
        rect(-11,-22,22,11,dark);for(let i=-8;i<10;i+=6)rect(i,-22,2,11,'#bec0b6');
      } else if (!name.includes('open')) {
        for (let i=-14;i<16;i+=7) rect(i,-26,3,26,glow?'#c9bdff':iron);
        rect(-16,-23,32,3,glow?'#f2e6ff':stone);
        if (name.startsWith('seal')) {oval(-5,-14,3,3,'#74b2ce');oval(5,-14,3,3,'#74b2ce');}
      } else {rect(-15,-23,4,22,stone);rect(11,-23,4,22,stone);}
    } else if (name.startsWith('bolt_door') || name==='barricade') {
      const h=name==='barricade'?14:27,wid=awake?6:24;
      rect(-12,-h,wid,h,wood); rect(-12,-h+4,wid,3,iron);rect(-12,-6,wid,3,gold);
    } else if (name==='herb_red') {
      for(const s of [-1,0,1]) {line([[0,0],[s*6,-8]],'#659557',3);oval(s*5,-8-Math.abs(s),3,4,'#f54d59');}
    } else if (name==='oil_jar' || name==='bomb_barrel') {
      oval(0,-7,9,8,'#84503c');rect(-5,-17,10,5,iron);line([[2,-18],[6,-22]],gold,2);
      oval(-3,-8,3,4,'#e9a854');
    } else if (/pillar|crack_rubble/.test(name)) {
      const h=awake || name==='crack_rubble'?4:24;
      rect(-7,-h,14,h,stone);rect(-10,-h,20,4,'#b8aeb5');
      if (name.startsWith('ward') && !awake) oval(0,-h-3,5,7,'#aa8aff');
      else if (h>4) line([[-3,-h+3],[1,-13],[-2,-9],[3,-5]],dark,2);
    } else if (name.startsWith('lever')) {
      rect(-8,-5,16,5,iron);line([[0,-4],[awake?9:-7,-18]],stone,4);oval(awake?9:-7,-18,4,4,gold);
    } else if (name.startsWith('rune_stand')) {
      oval(0,0,12,5,iron);line([[-6,-3],[0,-8],[6,-3],[0,0],[-6,-3]],awake?'#aef4ff':'#748fa6',2);
    } else if (name==='mine_cart') {
      rect(-13,-14,26,11,iron);oval(-7,-2,4,4,dark);oval(8,-2,4,4,dark);oval(0,-14,10,5,stone);
    } else if (name==='war_drum') {
      rect(-12,-16,24,15,wood);oval(0,-16,12,5,'#d9b888');line([[-9,-12],[-5,-4],[0,-12],[5,-4],[9,-12]],gold,2);
    } else if (name.startsWith('coffin')) {
      rect(-16,-8,32,9,stone);rect(-14,-10,28,4,dark);rect(-16+(awake?9:0),-14,32,6,'#b2a5a2');
    } else if (name.startsWith('brazier')) {
      rect(-5,-9,10,9,stone);oval(0,-10,9,4,iron);
      if (awake) {oval(0,-14,5,6,'#ee8439');oval(-1,-15,2,4,'#ffdb81');}
    } else if (/flag|banner|trophy|rack|stand|arch|beam|post/.test(name)) {
      rect(-2,-23,4,23,wood);rect(-8,-22,16,3,gold);rect(0,-19,8,10,folder==='spire'?'#6e78aa':'#9a6058');
    } else {
      const colors={crypt:'#a4a3af',cave:'#ad8152',watch:'#8f9680',fort:'#85808c',den:'#b5a591',lookout:'#9d8c79',mine:'#8d93a1'};
      oval(-4,-4,8,5,colors[folder] || stone);oval(5,-6,6,6,colors[folder] || wood);
      line([[-9,-5],[-6,-8],[-3,-8]],'#cab89a',2);
    }
    g.restore();
  }
  function device(o,done) {
    const n=Number(done),dir=o.dir;
    switch(o.type) {
      case 'jar': return !done && ['common','oil_jar'];
      case 'stone': return ['common','cracked_pillar_'+n];
      case 'herb': return !done && ['common','herb_red'];
      case 'bolt': return ['common','bolt_door_'+n];
      case 'bars': return !done && ['common','gate_bars_'+dir];
      case 'crack': return ['cave',done?'crack_rubble':'crack_wall_'+dir];
      case 'fence': return !done && ['lookout','barricade'];
      case 'hole': return ['watch','floor_hole_'+n];
      case 'cart': return !done && ['mine','mine_cart'];
      case 'lever': return ['fort','lever_'+n];
      case 'drum': return !done && ['fort','war_drum'];
      case 'rune': return ['crypt','rune_stand_'+n];
      case 'seal': return ['crypt','seal_door_'+(done?'open_':'')+dir];
      case 'ward': return !done && ['spire','ward_wall_'+dir];
      case 'pillar': return ['spire','ward_pillar_'+n];
    }
  }
  return {draw,device};
})();
