// Pick visible threats first, stock up inside visited cells and sweep the hall.
function prisonTarget(p,all) {
  const q=p.prologue,dist=o=>Math.hypot(p.x-o.x,p.y-o.y);
  const live=q.objects.filter(o=>!o.done);
  const near=list=>list.sort((a,b)=>dist(a)-dist(b))[0];
  const threat=near(live.filter(o=>o.kind==='enemy' && (o.awake || dist(o)<7)));
  if (threat) return threat;
  const chest=near(live.filter(o=>o.kind==='chest' && dist(o)<7 && !live.some(cell=>cell.kind==='cell' && cell.wing===o.wing)));
  if (chest) return chest;
  const patrol=near(live.filter(o=>o.patrol));
  if (patrol) return patrol;
  const cell=live.find(o=>o.id==='cell0') || all && near(live.filter(o=>o.kind==='cell'));
  return cell || live.find(o=>o.kind==='exit');
}
