// A 64×36 walking landscape, deliberately distinct from the city street plans.
import { readFileSync, writeFileSync } from 'node:fs';
import { readVillage, canStand, clearLine } from '../../src/village/tiled.ts';
const template=JSON.parse(readFileSync('public/village/cities/derby.tmj','utf8'));
const W=64,H=36,C=1489;
const prop=(name,value)=>({name,type:typeof value==='number'?'float':typeof value==='boolean'?'bool':'string',value});
const layers={Ground:Array(W*H).fill(1),Detail:Array(W*H).fill(0),Above:Array(W*H).fill(0)};
const terrain=Array(W*H).fill('grass'), objects=[]; let next=1;
const at=(x,y)=>y*W+x;
const stamp=(layer,x,y,col,row,w,h,base=1)=>{for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++)layers[layer][at(x+dx,y+dy)]=base+(row+dy)*16+col+dx;};
const point=(name,x,y,properties=[])=>objects.push({id:next++,name,point:true,x:x*16+8,y:y*16+8,width:0,height:0,rotation:0,visible:true,properties});
const rect=(x0,y0,x1,y1,kind)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)terrain[at(x,y)]=kind;};
// Southern limestone dale, a northern moor and a broad central footpath.
rect(31,17,34,35,'water');
rect(0,19,63,20,'path'); rect(0,31,63,32,'path');
rect(22,0,23,35,'path'); rect(48,7,49,35,'path');
rect(17,11,49,12,'path'); rect(9,11,10,20,'path');
for(const y of [19,20,31,32])for(let x=31;x<=34;x++)terrain[at(x,y)]='stones';
const canonical=m=>{if(!(m&1&&m&4))m&=~2;if(!(m&4&&m&16))m&=~8;if(!(m&16&&m&64))m&=~32;if(!(m&64&&m&1))m&=~128;return m;};
const blobs=[...new Set(Array.from({length:256},(_,m)=>canonical(m)))];
const neighbours=[[0,-1,1],[1,-1,2],[1,0,4],[1,1,8],[0,1,16],[-1,1,32],[-1,0,64],[-1,-1,128]];
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const kind=terrain[at(x,y)]; let mask=0;
  for(const [dx,dy,b]of neighbours){const xx=x+dx,yy=y+dy;if(xx<0||xx>=W||yy<0||yy>=H||terrain[at(xx,yy)]===kind)mask|=b;}
  layers.Ground[at(x,y)]=kind==='water'?65+blobs.indexOf(canonical(mask)):kind==='stones'?C+1188:kind==='path'?17+blobs.indexOf(canonical(mask)):y<17?C+1184+(x*7+y*3)%2:1+(x+y)%4;
}
// Broken gritstone escarpment; the summit trail passes through its central gap.
for(let x=37;x<=61;x++)if(x<47||x>50){const y=3+Math.floor((x-37)/4)%3;layers.Detail[at(x,y)]=C+1186;layers.Detail[at(x,y+1)]=C+1186;}
layers.Detail[at(49,4)]=C+1189;
for (const [x,y] of [[18,10],[19,9],[20,8],[47,7],[50,9],[51,10]]) layers.Detail[at(x,y)]=C+1235;
// Dry stone enclosures have generous gates at the paths.
for(const y of [16,34])for(let x=2;x<62;x++)if(terrain[at(x,y)]==='grass'&&x%16>3)layers.Detail[at(x,y)]=C+1187;
for(let y=23;y<31;y++)for(const x of [1,28,60])if(y!==27&&y!==28)layers.Detail[at(x,y)]=C+1187;
// Stone hamlet and farm: familiar roofs, warm windows, laundry and produce.
for(const [x,y]of [[3,24],[11,24],[21,24]]){
  stamp('Detail',x,y,8,62,4,6,C);
  objects.push({id:next++,name:'Stone cottage',x:x*16,y:y*16,width:64,height:96,properties:[prop('scenery',true)]});
  point('Cottage window',x+1,y+4,[prop('light',22),prop('color','#ffbf79')]);
  point('Chimney',x+1,y,[prop('smoke',true)]);
}
stamp('Detail',25,22,2,75,2,2,C);
layers.Detail[at(5,22)]=C+1128;
layers.Detail[at(15,22)]=C+1135;
// Camping meadow and a picnic spot beside the dale.
for(const [x,y]of [[39,24],[44,26],[54,24]])stamp('Detail',x,y,0,75,2,2,C);
stamp('Detail',40,29,0,77,2,1,C);stamp('Detail',54,29,0,77,2,1,C);
for(const [x,y]of [[27,18],[46,10],[5,18],[51,30]])layers.Detail[at(x,y)]=C+1234;
// Trees frame the valley, keeping the paths and stone crossing open.
for(const [x,y]of [[1,1],[2,8],[27,1],[30,4],[27,8],[2,13],[36,13],[40,14],[53,12],[59,12],[58,17],[36,22],[56,21],[61,25],[36,31]]){
  stamp('Above',x,y,0,8,2,2);stamp('Detail',x,y+2,0,10,2,1);
}
objects.push({id:next++,name:'Mam Tor',x:7*16,y:16,width:160,height:156,properties:[prop('landmark','peak-district'),prop('city','Peak District'),prop('story','I spent lots of time in the Peak District. A place I kept coming back to.')]});
point('spawn',23,20);
for(const [name,x,y]of [['Mam Tor',12,12],['Stanage Edge',48,8],['Dovedale stepping stones',33,20],['Stone hamlet',14,31],['Camping meadow',44,30]])point(name,x,y,[prop('label',true)]);
const map={...template,nextobjectid:next,properties:[prop('city','Peak District')],layers:[...Object.entries(layers).map(([name,data],i)=>({id:i+1,name,type:'tilelayer',x:0,y:0,width:W,height:H,opacity:1,visible:true,data})),{id:4,name:'Objects',type:'objectgroup',objects}]};
const probe=readVillage(map);
for(const [i,[x,y,kind,name,line]]of [
  [19,12,'architect','Hill walker','I keep coming back for another day in the hills.'],
  [46,8,'mechanic','Climber','The gritstone edge is just up the path.'],
  [28,20,'kid','Walker by the river','A little pause before the stepping stones.'],
  [38,20,'gardener','Dale walker','Follow the river down to the camping meadow.'],
  [18,31,'vendor','Farm neighbour','The cottages have a sheltered spot below the moor.'],
  [43,30,'librarian','Camper','A picnic and a quiet afternoon out here.'],
  [54,10,'sheep','Moorland sheep','Baa.'],
  [58,32,'sheep','Meadow sheep','Baa!'],
  [4,20,'cat','Hamlet cat','Mrrp.'],
].entries()){
  const start=[x*16+8,y*16+8],end=[start[0]+24,start[1]];
  if(!canStand(probe,...start))throw Error(`${name} is obstructed`);
  point(name,x,y,[prop('npc',kind),prop('speed',clearLine(probe,start,end)?kind==='sheep'?5:9+i:0),prop('lines',line)]);
  if(clearLine(probe,start,end)){delete objects.at(-1).point;objects.at(-1).polyline=[{x:0,y:0},{x:24,y:0}];}
}
map.nextobjectid=next;
writeFileSync('public/village/cities/peak-district.tmj',JSON.stringify(map)+'\n');
console.log('Peak District: ridge, edge, dale, hamlet and camping meadow');
