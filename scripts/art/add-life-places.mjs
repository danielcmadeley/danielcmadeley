// Full-sized, independently explorable districts. Preserves the original Cotswolds map.
// Each district is laid out as terraced streets: houses face a pavement, ginnels run
// between them to back gardens and alleys, and local landmarks and props set the place.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const save = (path, value) => writeFileSync(path, JSON.stringify(value, null, 1) + '\n');
const places = read('src/village/landmarks.json');
const villagePath = 'public/village/village.tmj';
const original = read(villagePath);
// Remove only the superseded landmark extension, keeping the original 64×36 village.
original.height = 36;
for (const layer of original.layers) {
  if (layer.data) { layer.height = 36; layer.data = layer.data.slice(0, 64 * 36); }
  if (layer.objects) layer.objects = layer.objects.filter(o => o.y < 576);
}
original.properties = original.properties.filter(p => p.name !== 'city');
original.properties.push({ name: 'city', type: 'string', value: 'Cotswolds' });
save(villagePath, original);
const W = 64, H = 36, C = 1489;
const prop = (name, value) => ({ name, type: typeof value === 'number' ? 'float' : typeof value === 'boolean' ? 'bool' : 'string', value });
const canonical = m => {
  if (!(m & 1 && m & 4)) m &= ~2;
  if (!(m & 4 && m & 16)) m &= ~8;
  if (!(m & 16 && m & 64)) m &= ~32;
  if (!(m & 64 && m & 1)) m &= ~128;
  return m;
};
const blob = [...new Set(Array.from({ length: 256 }, (_, m) => canonical(m)))];
const neighbours = [[0,-1,1],[1,-1,2],[1,0,4],[1,1,8],[0,1,16],[-1,1,32],[-1,0,64],[-1,-1,128]];
// Catmull–Rom through the control points, sampled every quarter tile.
const smooth = points => {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    const n = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 4));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(points.at(-1));
  return out;
};
const hash = (x, y, seed = 0) => {
  let n = (x * 374761393 + y * 668265263 + seed * 982451653) >>> 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177) >>> 0;
  return (n ^ (n >>> 16)) >>> 0;
};

// City atlas tiles (local ids). See scripts/art/city-tiles.lua and city-streets.lua.
const T = {
  road: 768, roadEdge: 769, pave: 770, rail: 772, mark: 775, pot: 800, deck: 803,
  cobble: 1120, flags: 1121, veg: 1122, hedge: 1123, railing: 1124, wall: 1125, bed: 1126,
  washing: 1128, bins: 1129, lawn: 1131, zebra: 1132, planter: 1133, cycles: 1134, crates: 1135,
  bollards: 1118, bikes: 1119,
};
// Two-tall props: [col,row] of the top tile; the lower tile is solid.
const tall = { phone: [6,68], tube: [7,68], stop: [8,68], statue: [9,68] };
const cars = { red: 1088, blue: 1090, cab: 1092 };
// House keys: numbers are the 6-wide buildings, N0–N7 the 4-wide terraced houses.
const house = key => typeof key === 'number'
  ? { w: 6, col: key % 2 * 6, row: Math.floor(key / 2) * 6, wide: true, chimney: key !== 9 && key !== 11 }
  : { w: 4, col: (+key[1] % 4) * 4, row: 56 + Math.floor(+key[1] / 4) * 6, wide: false, chimney: true };

// Frontages are [x0, x1, pavementRow, mix?]: houses fill rows pavementRow-6..pavementRow-1.
const specs = {
  derby: {
    landmark: [26,3], spawn: [31,16],
    rivers: [{ path: [[47,-3],[46.5,8],[47.5,18],[46.5,28],[47,38]], width: 5, banks: 'quay' }], bridges: [[44,14,50,17],[44,28,50,30]],
    roads: [[0,13,44,16],[18,0,21,35],[0,24,44,26],[50,0,52,35]],
    plazas: [[23,12,40,20]],
    mix: ['N0','N1','N0','N7','N1','N0',0,'N1'],
    frontages: [[0,17,12],[0,17,23],[0,44,34],[53,63,12,[1]],[53,63,23,[1]],[53,63,34,[1]]],
    parks: [[25,21,42,23]], allotments: [],
    labels: [[31,21,'Cathedral Quarter'],[51,8,'Riverside mills'],[8,25,'Brick terraces']],
    cars: ['red','blue','red'],
    props: [['statue',38,18],['stop',10,12],['stop',30,34],['boat',46,21],['boat',46,6]],
    locals: ['The market streets lead down to the river.','The cathedral rises above the brick rooftops.','The old silk mills still line the Derwent.'],
    description: 'Cathedral Quarter · brick terraces · riverside mills',
  },
  // Old Market Square and the Council House at the centre, Castle Rock to the south-west, the
  // Lace Market to the east and the Nottingham Canal below. The Trent runs just south of town.
  nottingham: {
    landmark: [26,2], spawn: [31,16],
    rivers: [{ path: [[-3,27],[16,27],[30,26.6],[46,27],[67,27]], width: 2, banks: 'quay' }],
    roads: [[19,0,22,35],[41,0,44,35],[0,13,63,15],[0,23,63,24]],
    plazas: [[23,11,40,22]],
    mix: ['N1','N0','N7','N1',3,'N0','N1',2],
    frontages: [[0,18,12],[45,63,12,[2,'N1','N7',2]],[45,63,22,[2,'N1',2,'N7']],[0,18,35],[23,40,35,['N1','N0',3]],[45,63,35,[2,'N7']]],
    parks: [[0,16,18,22]], allotments: [],
    labels: [[31,21,'Old Market Square'],[53,22,'Lace Market'],[9,19,'Castle Rock'],[32,25,'Canal towpath']],
    cars: ['blue','red'],
    props: [['tram',48,23],['tram',6,23],['statue',24,21],['statue',39,21],['stop',30,25],['stop',10,12]],
    locals: ['The square is a good place to pause between the little lanes.','Look for the tall windows in the lace warehouses.','The trams run right through the middle of town.'],
    description: 'Old Market Square · Lace Market · Castle Rock',
  },
  leeds: {
    landmark: [27,2], spawn: [32,16],
    rivers: [{ path: [[-3,25.6],[12,25.9],[28,25.3],[44,25.9],[67,25.5]], width: 4, banks: 'quay' }], bridges: [[18,23,21,28],[44,23,47,28]],
    roads: [[0,13,63,16],[18,0,21,23],[44,0,47,23]],
    lanes: [[0,23,63,23],[0,28,63,28]],
    plazas: [[24,11,41,20]],
    mix: ['N0','N1',4,'N0','N7','N1',4],
    frontages: [[0,17,12,[5,'N7',5]],[48,63,12],[0,17,23,[4]],[48,63,23,[4]],[22,43,23,[4]],[0,63,35]],
    parks: [[22,0,25,10]], allotments: [],
    labels: [[9,14,'University quarter'],[32,19,'Civic square'],[32,28,'Canal wharf']],
    cars: ['red','blue'],
    props: [['boat',29,25],['boat',6,25],['boat',52,25],['statue',39,19],['bikes',4,13],['stop',55,12]],
    locals: ['There is always another book to read in the university quarter.','The old red-brick warehouses line the canal.','Narrowboats tie up all along the wharf.'],
    description: 'University quarter · civic square · canal wharves',
  },
  // The castle at the centre with Bute Park beside it, the Taff winding south past it, the
  // painted Pontcanna terraces across the river, and Cardiff Bay opening up to the south.
  cardiff: {
    landmark: [26,3], spawn: [31,16],
    rivers: [
      { path: [[14,-3],[13.5,8],[15.5,18],[14,26],[16,32],[19,38]], width: 4, banks: 'grass' },
      { path: [[38,37],[46,35.2],[56,34.8],[67,35]], width: 3, banks: 'quay' },
    ],
    roads: [[0,19,63,21],[41,0,44,35],[0,29,63,31],[0,10,11,12]],
    plazas: [[23,12,38,17]],
    mix: ['N2','N3','N2','N7','N3','N2',6,'N3'],
    frontages: [[0,10,9],[0,10,18],[0,10,28],[45,63,9,[7,'N3',7]],[45,63,18],[19,40,28],[45,63,28]],
    parks: [[18,0,24,11],[36,0,40,11],[20,32,38,35]], allotments: [[0,32,10,35]],
    labels: [[31,20,'Castle quarter'],[21,9,'Bute Park'],[5,20,'Pontcanna terraces'],[52,31,'Cardiff Bay']],
    cars: ['blue','red','blue'],
    props: [['statue',37,16],['stop',30,28],['stop',58,18],['bikes',25,18],['boat',50,34]],
    locals: ['Bute Park runs right along the river from the castle.','The castle, the city and a quiet patch of green.','Every terrace in Pontcanna is painted a different colour.'],
    description: 'Castle quarter · Bute Park · Cardiff Bay',
  },
  // North to south: the Thames with Caversham opposite, the railway and station, Friar Street
  // and Broad Street, then the Kennet winding east past the Abbey ruins to meet the Thames.
  reading: {
    landmark: [50,8], spawn: [51,20],
    rivers: [
      { path: [[5,-3],[7,1.5],[14,3],[30,3.5],[46,3],[58,3.5],[67,3.5]], width: 4, banks: 'grass' },
      { path: [[-3,26.5],[12,26],[24,26.8],[36,26.3],[44,25.5],[52,24.5],[58,23],[61.5,18],[62,10],[62.5,3]], width: 3, banks: 'quay' },
    ],
    rails: [[0,7,63,7]],
    roads: [[17,0,19,35],[0,16,41,17],[42,0,44,35]],
    plazas: [[45,19,57,21]],
    mix: ['N0','N1','N7','N0',8,'N1','N0'],
    frontages: [[0,16,15,['N0','N7','N1']],[20,41,15,[14,'N1',8]],[0,16,24],[20,41,24,[8,'N1','N7',9]],[0,16,35,['N1','N0','N7']],[20,41,35],[45,58,35,['N0','N1','N7']]],
    parks: [[45,8,49,18]], allotments: [],
    labels: [[30,8,'Railway quarter'],[47,22,'Abbey ruins'],[30,24,'Broad Street'],[28,0,'Caversham']],
    cars: ['red','blue','red'],
    props: [['stop',30,17],['stop',10,17],['bikes',3,16],['boat',30,2],['boat',6,2]],
    locals: ['The abbey ruins sit right beside the Kennet.','Home in Reading, work in London: two parts of the same chapter.','The trains to London leave from just up the road.'],
    description: 'Abbey ruins · railway quarter · Broad Street',
  },
  // The Thames runs west to east. Westminster and Parliament Square sit on the north bank at the
  // west end, the Strand runs east towards the City's towers, and the South Bank faces them.
  london: {
    landmark: [9,0], spawn: [14,15],
    rivers: [{ path: [[-3,25],[8,25.5],[20,24.5],[32,23.5],[44,24],[54,25.5],[67,26]], width: 5, banks: 'quay' }],
    roads: [[22,0,24,35],[25,10,63,11],[40,12,42,35],[56,12,58,35]],
    roadPaths: [{ path: [[21,20],[32,20],[44,20.5],[54,21.5],[67,22]], width: 2 }],
    plazas: [[6,10,21,21]],
    mix: ['N4','N4','N5','N4','N7','N5','N4'],
    frontages: [[25,39,9,['N4','N5','N7','N4']],[43,55,9,[10,'N5']],[59,63,9,['N4']],[25,39,18,['N5','N4','N7']],[43,55,18,[11,11]],[0,21,35,['N4','N5','N4','N7','N4']],[25,39,35,['N4','N7','N5']],[43,55,35,[10,10]],[59,63,35,['N5']]],
    parks: [[0,0,5,9]], allotments: [],
    labels: [[14,19,'Westminster'],[49,11,'The City'],[32,11,'The Strand'],[30,28,'South Bank']],
    cars: ['cab','cab','red','cab'],
    props: [['bus',30,10],['phone',7,12],['tube',20,12],['tube',39,12],['phone',44,28],['stop',27,12],['statue',9,14],['statue',18,14],['boat',26,23],['boat',47,24]],
    locals: ['The Thames opens up the view between the city blocks.','A busy working chapter, with Reading waiting at the other end of the journey.','Mind the gap — the Tube is just around the corner.'],
    description: 'Westminster · the Strand · South Bank',
  },
  // Radcliffe Square among the colleges, the High Street running east over Magdalen Bridge, the
  // Cherwell down the east side, and Christ Church Meadow above the Thames (the Isis) to the south.
  oxford: {
    landmark: [27,5], spawn: [32,19],
    rivers: [
      { path: [[-3,33.5],[12,33],[26,34],[40,33.5],[50,33.8],[57,35],[60,38]], width: 3, banks: 'grass' },
      { path: [[53.5,-3],[53,8],[54.5,17],[53.5,26],[51,31],[48,34]], width: 3, banks: 'grass' },
    ],
    roads: [[19,0,22,35],[0,13,25,16],[0,24,63,26],[39,0,42,26]],
    plazas: [[23,13,38,23]],
    mix: [12,'N6','N6','N7','N6',13,'N6'],
    frontages: [[0,18,12],[0,18,23],[43,50,9,[12]],[43,50,23,[13,'N6']],[57,63,9,['N6']],[57,63,23,['N6']]],
    parks: [[23,0,38,4],[0,27,50,31],[57,27,63,31]], allotments: [],
    labels: [[31,23,'Radcliffe Square'],[10,22,'College lanes'],[30,29,'Christ Church Meadow'],[60,26,'Magdalen Bridge']],
    cars: [],
    props: [['punt',52,6],['punt',53,20],['punt',30,33],['punt',8,33],['cycles',24,23],['cycles',36,23],['cycles',10,13],['cycles',3,24],['bikes',44,24],['statue',30,23]],
    locals: ['There are quiet college lanes just beyond the square.','Oxford for work, the Cotswolds for home.','Everyone cycles here — mind the bikes.'],
    description: 'Radcliffe Square · college lanes · Christ Church Meadow',
  },
};

// Shared city atlas metadata. Building bases, trees, vehicles and furniture block movement.
const solid = new Set();
for (let i=0;i<16;i++) for(let y=1;y<6;y++) for(let x=0;x<6;x++) solid.add((Math.floor(i/2)*6+y)*16+(i%2)*6+x);
for (const top of [56,62]) for(let y=1;y<6;y++) for(let x=0;x<16;x++) solid.add((top+y)*16+x);
for (let y=49;y<51;y++) for(let x=0;x<8;x++) solid.add(y*16+x);
solid.add(800); solid.add(801);
for (let id=1088;id<1094;id++) solid.add(id);
for (let id=1110;id<1120;id++) solid.add(id);
for (const id of [T.veg,T.hedge,T.railing,T.wall,T.bed,T.washing,T.bins,T.planter,T.cycles,T.crates]) solid.add(id);
for (const id of [1152,1153,1154,1155]) solid.add(id);
for (const id of [1186,1187,1189,1200,1201,1216,1217,1202,1203,1218,1219,1232,1233,1234]) solid.add(id);
const cityTiles = { firstgid:C, name:'city', image:'../city-tiles.png', imagewidth:256, imageheight:1280, tilewidth:16, tileheight:16, tilecount:1280, columns:16, margin:0, spacing:0,
  tiles:[...solid].map(id=>({id,properties:[prop('collides',true)]})).concat([{id:T.deck,properties:[prop('walkable',true)]},{id:1188,properties:[prop('walkable',true)]}]) };
mkdirSync('public/village/cities',{recursive:true});

for (const [id,s] of Object.entries(specs)) {
  const layers={Ground:Array(W*H).fill(1),Detail:Array(W*H).fill(0),Above:Array(W*H).fill(0)};
  const terrain=Array(W*H).fill('grass'); const reserved=new Uint8Array(W*H); const objects=[]; let next=1;
  const at=(x,y)=>y*W+x;
  const inside=(x,y)=>x>=0&&x<W&&y>=0&&y<H;
  const rect=(x0,y0,x1,y1,kind)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(inside(x,y))terrain[at(x,y)]=kind;};
  const reserve=(x0,y0,x1,y1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(inside(x,y))reserved[at(x,y)]=1;};
  const stamp=(layer,x,y,col,row,w,h,base=1)=>{for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++){
    if(!inside(x+dx,y+dy))throw Error(`${id}: stamp outside map`);
    layers[layer][at(x+dx,y+dy)]=base+(row+dy)*16+col+dx;
  }};
  const city=(layer,x,y,tile)=>{layers[layer][at(x,y)]=C+tile;};
  const ground=(x,y,tile,kind)=>{layers.Ground[at(x,y)]=C+tile;if(kind)terrain[at(x,y)]=kind;};
  const object=(name,x,y,w,h,properties=[])=>objects.push({id:next++,name,x,y,width:w,height:h,rotation:0,visible:true,properties});
  const point=(name,x,y,props=[])=>{object(name,x,y,0,0,props);objects.at(-1).point=true;};
  const free=(x0,y0,x1,y1,kinds=['grass'])=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)
    if(!inside(x,y)||reserved[at(x,y)]||!kinds.includes(terrain[at(x,y)])||layers.Detail[at(x,y)])return false;return true;};

  // Rivers and curved roads follow smooth centrelines: [[x,y],…] in tiles, extended past the edge.
  const brush=(path,width,paint)=>{
    for(const [cx,cy] of smooth(path)){
      const r=width/2;
      for(let y=Math.floor(cy-r)-1;y<=Math.ceil(cy+r);y++)for(let x=Math.floor(cx-r)-1;x<=Math.ceil(cx+r);x++)
        if(inside(x,y)&&(x+.5-cx)**2+(y+.5-cy)**2<=r*r)paint(x,y);
    }
  };
  if(s.river)rect(...s.river,'water');
  for(const river of s.rivers??[])brush(river.path,river.width,(x,y)=>{terrain[at(x,y)]='water';});
  // A road that meets water becomes a bridge.
  const road=(x,y)=>{terrain[at(x,y)]=terrain[at(x,y)]==='water'||terrain[at(x,y)]==='bridge'?'bridge':'road';};
  for(const [x0,y0,x1,y1] of s.roads)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(inside(x,y))road(x,y);
  for(const r of s.roadPaths??[])brush(r.path,r.width,road);
  for(const [x0,y0,x1,y1] of s.rails??[])for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(inside(x,y)&&terrain[at(x,y)]!=='road')terrain[at(x,y)]='rail';
  for(const r of s.plazas)rect(...r,'plaza');
  for(const [x0,y0,x1,y1] of s.lanes??[])for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(terrain[at(x,y)]==='grass')terrain[at(x,y)]='pave';
  for(const [x0,y0,x1,y1] of s.bridges??[])rect(x0,y0,x1,y1,'bridge');
  // Keep the landmark, its reading spot, the arrival and parks clear. Signposts sit on roads and squares.
  const [lx,ly]=s.landmark;
  reserve(lx-1,ly-1,lx+10,ly+11);
  reserve(s.spawn[0]-2,s.spawn[1]-2,s.spawn[0]+2,s.spawn[1]+2);
  for(const r of [...s.parks,...s.allotments])reserve(...r);
  // Embanked rivers get a paved walk along the water; natural banks stay grass.
  for(const river of s.rivers??[])if(river.banks==='quay')for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    if(terrain[at(x,y)]!=='grass')continue;
    if(neighbours.some(([dx,dy])=>inside(x+dx,y+dy)&&terrain[at(x+dx,y+dy)]==='water'))terrain[at(x,y)]='pave';
  }
  // Paved quays define the river edge; the banks remain freely walkable.
  if(s.river) {
    const [x0,y0,x1,y1]=s.river;
    if(y1-y0>x1-x0) for(let y=0;y<H;y++)for(const x of [x0-1,x1+1]) {
      if(inside(x,y)&&terrain[at(x,y)]==='grass')terrain[at(x,y)]='pave';
    } else for(let x=0;x<W;x++)for(const y of [y0-1,y1+1]) {
      if(inside(x,y)&&terrain[at(x,y)]==='grass')terrain[at(x,y)]='pave';
    }
  }

  // Terraced frontages: contiguous houses with a ginnel every two to four doors.
  const houses=[];
  s.frontages.forEach(([x0,x1,f,mix=s.mix],n)=>{
    let x=x0,k=n*3,run=0;
    const ginnelAfter=[3,2,4];
    while(x<=x1){
      const h=house(mix[k%mix.length]);
      const fits=x+h.w-1<=x1&&free(x,f-6,x+h.w-1,f-1)&&free(x,f,x+h.w-1,f,['grass','pave','plaza']);
      if(!fits){x++;run=0;continue;}
      houses.push({...h,x,y:f-6,f});
      for(let yy=f-6;yy<f;yy++)for(let xx=x;xx<x+h.w;xx++)terrain[at(xx,yy)]='built';
      for(let xx=x;xx<x+h.w;xx++)if(terrain[at(xx,f)]==='grass')terrain[at(xx,f)]='pave';
      x+=h.w;k++;run++;
      if(run>=ginnelAfter[k%3]&&x<=x1&&free(x,f-6,x,f,['grass','pave'])){
        for(let yy=f-6;yy<=f;yy++)terrain[at(x,yy)]='pave';
        x++;run=0;
      }
    }
  });

  // Back gardens and yards behind each house, with a cobbled alley where there is room.
  for(const [i,h] of houses.entries()){
    let depth=0;
    while(depth<3&&free(h.x,h.y-depth-1,h.x+h.w-1,h.y-depth-1))depth++;
    if(!depth)continue;
    const top=h.y-depth;
    for(let yy=top;yy<h.y;yy++)for(let xx=h.x;xx<h.x+h.w;xx++){
      terrain[at(xx,yy)]='yard';
      ground(xx,yy,yy===h.y-1||h.wide?T.flags:T.lawn);
    }
    const r=hash(h.x,h.y,i)%6;
    if(h.wide){
      city('Detail',h.x+1,h.y-1,T.crates);city('Detail',h.x+h.w-2,h.y-1,T.bins);
      if(depth>=2)city('Detail',h.x+3,h.y-2,T.crates);
    }else{
      city('Detail',h.x+h.w-1,h.y-1,T.bins);
      if(r===0&&depth>=2)city('Detail',h.x+1,h.y-2,T.washing);
      if(r===1&&depth>=2){city('Detail',h.x+1,h.y-2,T.veg);city('Detail',h.x+2,h.y-2,T.veg);}
      if(r===2&&depth>=3){stamp('Above',h.x+1,top,0,71,2,1,C);stamp('Detail',h.x+1,top+1,0,72,2,1,C);}
      if(r===3&&depth>=2){city('Detail',h.x+1,h.y-2,T.bed);city('Detail',h.x+2,h.y-2,T.bed);}
      if(r===4&&depth>=3){stamp('Above',h.x+1,top,2,71,2,1,C);stamp('Detail',h.x+1,top+1,2,72,2,1,C);}
      if(r===5&&depth>=2)city('Detail',h.x+2,h.y-2,T.washing);
      // A low wall separates neighbouring gardens.
      for(let yy=top;yy<h.y;yy++)if(!layers.Detail[at(h.x,yy)])city('Detail',h.x,yy,T.wall);
    }
    const alley=top-1;
    if(alley>=0)for(let xx=h.x-1;xx<=h.x+h.w;xx++)if(inside(xx,alley)&&!reserved[at(xx,alley)]&&terrain[at(xx,alley)]==='grass')terrain[at(xx,alley)]='alley';
  }

  // Allotments: rows of vegetable beds with sheds, paths between.
  for(const [x0,y0,x1,y1] of s.allotments){
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      if(terrain[at(x,y)]!=='grass')continue;
      terrain[at(x,y)]='yard';
      const bedRow=(y-y0)%3!==0&&x%5!==0;
      ground(x,y,bedRow?T.lawn:T.flags);
      if(bedRow&&x>x0&&x<x1)city('Detail',x,y,T.veg);
    }
    if(y1-y0>=3)stamp('Above',x1-2,y0,0,71,2,1,C),stamp('Detail',x1-2,y0+1,0,72,2,1,C);
  }

  // Paint the ground.
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const kind=terrain[at(x,y)];
    if(kind==='water'){
      let mask=0;for(const [dx,dy,bit]of neighbours){const xx=x+dx,yy=y+dy;if(!inside(xx,yy)||terrain[at(xx,yy)]==='water')mask|=bit;}
      layers.Ground[at(x,y)]=65+blob.indexOf(canonical(mask));
    }else if(kind==='road'){
      const edge=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>inside(x+dx,y+dy)&&terrain[at(x+dx,y+dy)]!=='road');
      layers.Ground[at(x,y)]=C+(edge?T.roadEdge:T.road);
    }else if(kind==='plaza')layers.Ground[at(x,y)]=737+(x+y)%2;
    else if(kind==='pave'||kind==='built')layers.Ground[at(x,y)]=C+T.pave;
    else if(kind==='alley')layers.Ground[at(x,y)]=C+T.cobble;
    else if(kind==='bridge')layers.Ground[at(x,y)]=C+T.pave;
    else if(kind==='rail')layers.Ground[at(x,y)]=C+T.rail;
    else if(kind==='grass')layers.Ground[at(x,y)]=1+(x*7+y*3)%4;
  }
  if(id==='london'||id==='reading')for(const [x0,y0,x1,y1]of s.roads)if(x1-x0>y1-y0)for(let x=x0+2;x<x1;x+=3)if(terrain[at(x,y0+1)]==='road')layers.Ground[at(x,y0+1)]=C+T.mark;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(terrain[at(x,y)]==='bridge')stamp('Detail',x,y,3,50,1,1,C);
  // Zebra crossings where a vertical road meets the plaza or a frontage.
  for(const [x0,y0,x1,y1] of s.roads)if(y1-y0>x1-x0)for(const y of [y0+2,y1-2])
    if(y>0&&y<H-1&&[...Array(x1-x0+1)].every((_,i)=>terrain[at(x0+i,y)]==='road'&&terrain[at(x0+i,y-1)]==='road'&&terrain[at(x0+i,y+1)]==='road'))
      for(let x=x0;x<=x1;x++)layers.Ground[at(x,y)]=C+T.zebra;

  // Houses, their lit windows and a few smoking chimneys.
  let chimneys=0;
  for(const [i,h] of houses.entries()){
    stamp('Detail',h.x,h.y,h.col,h.row,h.w,6,C);
    object('Street building',h.x*16,h.y*16,h.w*16,96,[prop('scenery',true)]);
    for(const wx of h.wide?[22,70]:[22])point('Window',h.x*16+wx,h.y*16+(h.wide?65:46),[prop('light',h.wide?20:16),prop('color','#ffb86c')]);
    if(h.chimney&&i%4===1&&chimneys++<12)point('Chimney',h.x*16+(h.wide?16:47),h.y*16+5,[prop('smoke',true)]);
  }

  // Civic squares have market stalls, fountains and seating, rather than empty paving.
  const civic = {
    derby: [[24,18,'stall'],[27,18,'stall'],[38,15,'fountain'],[33,19,'bench']],
    nottingham: [[24,17,'stall'],[24,19,'stall'],[27,19,'stall'],[37,17,'fountain'],[33,21,'bench']],
    leeds: [[25,18,'bench'],[38,16,'fountain'],[29,18,'stall']],
    cardiff: [[24,16,'bench'],[34,16,'bench'],[27,15,'stall']],
    reading: [[46,20,'bench'],[55,20,'bench']],
    london: [[8,18,'bench'],[17,18,'bench'],[12,16,'bench']],
    oxford: [[24,21,'bench'],[36,21,'bench'],[24,16,'stall']],
  };
  for(const [x,y,kind] of civic[id]) {
    if(kind==='stall')stamp('Detail',x,y,2,47,3,2);
    if(kind==='fountain')stamp('Detail',x,y,0,47,2,2);
    if(kind==='bench')stamp('Detail',x,y,5,7,2,1);
  }
  // The familiar landmark sits inside a complete neighbourhood.
  const place=places.find(p=>p.id===id);
  place.x=lx*16;place.y=ly*16;place.area=id;place.description=s.description;
  object(place.name,place.x,place.y,160,156,[prop('landmark',id),prop('city',place.city),prop('story',place.story)]);
  point('Landmark floodlights',place.x+80,place.y+100,[prop('light',105),prop('color','#ffce89')]);
  point('spawn',s.spawn[0]*16+8,s.spawn[1]*16+8);
  for(const [x,y,label]of s.labels)point(label,x*16+8,y*16+8,[prop('label',true)]);
  const occupied=(x,y,w=2,h=3)=>objects.some(o=>o.width&&x*16<o.x+o.width&& (x+w)*16>o.x&&y*16<o.y+o.height+16&&(y+h)*16>o.y);

  // Planting: parks and the open edges of the district.
  const tree=(x,y)=>{if(x<0||x+1>=W||y<0||y+2>=H||occupied(x,y)||[0,1,2].some(d=>terrain[at(x,y+d)]!=='grass'||terrain[at(x+1,y+d)]!=='grass'||layers.Detail[at(x,y+d)]||layers.Detail[at(x+1,y+d)]))return false;
    stamp('Above',x,y,0,8,2,2);stamp('Detail',x,y+2,0,10,2,1);return true;
  };
  for(const [x0,y0,x1,y1]of s.parks)for(let y=y0;y<y1-1;y+=4)for(let x=x0+((y-y0)/4%2)*2;x<x1;x+=4)tree(x,y);
  // Any remaining lawn gets a scattering of trees and flowerbeds rather than bare grass.
  for(let y=0;y<H-2;y+=3)for(let x=0;x<W-1;x+=3){
    if(reserved[at(x,y)]||hash(x,y,7)%3)continue;
    if(!tree(x,y)&&terrain[at(x,y)]==='grass'&&!layers.Detail[at(x,y)]&&hash(x,y,9)%2)city('Detail',x,y,hash(x,y,3)%2?T.bed:T.planter);
  }
  for(const [x0,,x1,y1]of s.parks){const x=x0+1,y=y1;if(x+2<x1&&!layers.Detail[at(x,y)]&&!layers.Detail[at(x+1,y)]&&terrain[at(x,y)]==='grass')stamp('Detail',x,y,5,7,2,1);}

  // Street lamps on the pavement in front of the terraces.
  for(const [x0,x1,f] of s.frontages)for(let x=x0+2;x<=x1;x+=8)
    if(inside(x,f)&&terrain[at(x,f)]==='pave'&&!layers.Detail[at(x,f)]&&terrain[at(x,f-1)]==='built'&&!layers.Above[at(x,f-1)]){
      stamp('Above',x,f-1,14,11,1,1);stamp('Detail',x,f,14,12,1,1);
    }
  // Parked cars along the kerb, away from junctions, bridges and the arrival point.
  let carIndex=0;
  if(s.cars.length)for(const [x0,y0,x1,y1] of s.roads){
    if(x1-x0<=y1-y0||y1-y0<2)continue;
    for(let x=x0+3;x+1<=x1;x+=7){
      const clear=[x-1,x,x+1,x+2].every(xx=>inside(xx,y0)&&terrain[at(xx,y0)]==='road'&&(y0===0||terrain[at(xx,y0-1)]!=='road')&&terrain[at(xx,y1+1)]!=='road'&&layers.Ground[at(xx,y0)]!==C+T.zebra);
      if(!clear||Math.abs(x-s.spawn[0])<4&&Math.abs(y0-s.spawn[1])<4||hash(x,y0,5)%4===0)continue;
      const kind=s.cars[carIndex++%s.cars.length];
      city('Detail',x,y0,cars[kind]);city('Detail',x+1,y0,cars[kind]+1);
    }
  }
  // Local landmarks of everyday life: trams, phone boxes, Tube signs, punts and bikes.
  const spot=(hx,hy,w,h,kinds)=>{for(let r=0;r<8;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
    if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
    const x=hx+dx,y=hy+dy;
    if(free(x,y,x+w-1,y+h-1,kinds)&&!occupied(x,y,w,h))return [x,y];
  }};
  for(const [kind,hx,hy] of s.props){
    if(kind==='tram'){if(free(hx,hy,hx+3,hy+1,['road'])){stamp('Above',hx,hy,10,68,4,1,C);stamp('Detail',hx,hy+1,10,69,4,1,C);}continue;}
    if(kind==='bus'){if(free(hx,hy,hx+3,hy+1,['road'])){stamp('Detail',hx,hy,0,49,4,2,C);}continue;}
    if(kind==='boat'){stamp('Above',hx,hy,4,49,4,2,C);continue;}
    if(kind==='punt'){stamp('Detail',hx,hy,14,68,2,1,C);continue;}
    if(tall[kind]){
      const p=spot(hx,hy,1,2,['grass','pave','plaza']);
      if(p){const [c,r]=tall[kind];stamp('Above',p[0],p[1],c,r,1,1,C);stamp('Detail',p[0],p[1]+1,c,r+1,1,1,C);}
      continue;
    }
    const p=spot(hx,hy,1,1,['grass','pave','plaza']);
    if(p)city('Detail',p[0],p[1],T[kind]);
  }

  // People stroll the pavements and squares; stationary readers and cats add local life.
  const candidates=[];
  const open=(x,y)=>x>0&&x<W-1&&y>0&&y<H-1&&!['water','built'].includes(terrain[at(x,y)])&&!layers.Detail[at(x,y)]&&!occupied(x,y,1,1);
  for(let y=3;y<34;y+=3)for(let x=3;x<62;x+=4)if(open(x,y)&&['road','plaza','pave'].includes(terrain[at(x,y)]))candidates.push([x,y]);
  const count=Math.min(12,candidates.length);
  for(let i=0;i<count;i++){
    const [x,y]=candidates[Math.floor(i*candidates.length/count)];
    const kind=['architect','vendor','kid','librarian','gardener','mechanic','cat'][i%7];
    const name=kind==='cat'?'Neighbourhood cat':['Local walker','Market trader','Student','Reader','Gardener','Commuter'][i%6];
    point(name,x*16+8,y*16+10,[prop('npc',kind),prop('speed',0),prop('lines',kind==='cat'?'Mrrp.':s.locals[i%s.locals.length])]);
    // Only use a short, wholly clear pavement route.
    if(open(x+1,y)&&open(x+2,y)) {const o=objects.at(-1);delete o.point;o.polyline=[{x:0,y:0},{x:32,y:0}];o.properties.find(p=>p.name==='speed').value=10+i;}
  }
  const map={...original,width:W,height:H,nextobjectid:next,properties:[prop('city',place.city)],
    layers:[...Object.entries(layers).map(([name,data],i)=>({id:i+1,name,type:'tilelayer',x:0,y:0,width:W,height:H,opacity:1,visible:true,data})),{id:4,name:'Objects',type:'objectgroup',draworder:'topdown',x:0,y:0,opacity:1,visible:true,objects}],
    tilesets:[{...original.tilesets[0],image:'../tiles.png'},cityTiles]};
  save(`public/village/cities/${id}.tmj`,map);
  console.log(`${id}: ${houses.length} houses`);
}
const cotswolds=places.find(p=>p.id==='cotswolds');
Object.assign(cotswolds,{area:'village',x:48,y:416,name:'Cotswolds village',description:'Stone cottages · village green · church · orchard'});
save('src/village/landmarks.json',places);
