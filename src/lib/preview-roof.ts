// Orthographic illustration of repeated hall frames. Only the front triangle
// is part of the three-member calculation in the exercises.
export function projectRoof(span: number, angle: number, spread: number) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const half = span / 2;
  const eaves = 6 + spread * 3;
  const ridge = eaves + 5;
  const depth = 13 + 2 * spread;
  function point(x: number, y: number, z: number) {
    return [390 + 18 * (c*x + s*y), 390 + 8 * (s*x - c*y) - 16*z].map(n => +n.toFixed(2));
  }
  const p = (x: number, y: number, z: number) => point(x,y,z).join(' ');
  let grid = '', steel = '', lattice = '', roof = '', feet = '', ghost = '';
  for (let i=-16; i<=16; i+=2) {
    grid += `M${p(i,-16,0)}L${p(i,16,0)}M${p(-16,i,0)}L${p(16,i,0)}`;
  }
  function triangle(w:number, y:number) {
    return `M${p(-w,y,eaves)}L${p(0,y,ridge)} ${p(w,y,eaves)}Z`;
  }
  for (let i=0; i<=6; i++) {
    const y = depth*(1-i/3);
    if (i!==6) roof += triangle(half,y);
    ghost += triangle(10,y);
    for (const sign of [-1,1]) {
      const x=sign*half;
      steel += `M${p(x,y,0)}L${p(x,y,6)}M${p(x-.22,y,0)}L${p(x-.22,y,6)}`;
      feet += `M${p(x-.45,y-.45,0)}L${p(x+.45,y-.45,0)} ${p(x+.45,y+.45,0)} ${p(x-.45,y+.45,0)}Z`;
      if(i===0||i===5) {
        const y2=y-depth/3;
        lattice += `M${p(x,y,0)}L${p(x,y2,6)}M${p(x,y,6)}L${p(x,y2,0)}`;
      }
      if(i<6) lattice += `M${p(x,y,eaves)}L${p(0,y,ridge-.38)} ${p(-x,y,eaves)}`;
    }
  }
  for(let i=-5;i<=5;i++) {
    const x = i*half/5, z = ridge-Math.abs(i)+spread*1.5;
    const run = `M${p(x,-depth,z)}L${p(x,depth,z)}`;
    if (i%5===0) roof += run;
    else lattice += run;
  }
  const nodes = [point(-half,-depth,eaves),point(0,-depth,ridge),point(half,-depth,eaves)];
  const dimension = `M${p(-half,-depth-1,0)}L${p(-half,-depth-4,0)}M${p(half,-depth-1,0)}L${p(half,-depth-4,0)}M${p(-half,-depth-3,0)}L${p(half,-depth-3,0)}`;
  const rafter = `M${p(-half,-depth,eaves)}L${p(0,-depth,ridge)}`;
  // Forces on the front frame. Lengths show direction only; the numbers come from hall.ts.
  const y = -depth;
  const arrow = (x:number, from:number, to:number) => {
    const [ax,ay]=point(x,y,from), [bx,by]=point(x,y,to), way=Math.sign(by-ay);
    return `M${ax} ${ay}L${bx} ${by}M${bx-7} ${by-9*way}L${bx} ${by} ${bx+7} ${by-9*way}`;
  };
  const forces = arrow(0,ridge+4.6,ridge+.7)+arrow(-half,eaves-4.6,eaves-.7)+arrow(half,eaves-4.6,eaves-.7);
  const centre = `M${p(0,y,ridge+2)}L${p(0,y,0)}`;
  const rafter2 = `M${p(0,y,ridge)}L${p(half,y,eaves)}`;
  const tie = `M${p(-half,y,eaves)}L${p(half,y,eaves)}`;
  return {
    paths: {grid,feet,lattice,steel,roof,ghost,front:triangle(half,-depth),rafter,rafter2,tie,dimension,forces,centre},nodes, label:point(0,-depth-3,0),
    // Screen direction of one metre of span, used to drag the wall along its own axis.
    axis: [18*c, 8*s] as const,
    marks: { load: point(0,y,ridge+4.6), left: point(-half,y,eaves-4.6), right: point(half,y,eaves-4.6), tie: point(0,y,eaves), rafter: point(-half/2,y,(eaves+ridge)/2) },
  };
}
