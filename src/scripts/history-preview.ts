import { setupHistoryExercises } from './history-exercises';
import { projectRoof } from '../lib/preview-roof';

const clamp = (n: number) => Math.min(1, Math.max(0, n));
function ease(n: number) {
  const t=clamp(n);
  return t*t*(3-2*t);
}

function workbench(tour: HTMLElement, stops: HTMLElement[]) {
  const stage = tour.querySelector<HTMLElement>('.set')!;
  const actors = [...stage.querySelectorAll<HTMLElement>('.actor')];
  const cinematic = matchMedia('(min-width:900px) and (min-height:660px) and (prefers-reduced-motion:no-preference)');
  const colours = stops.slice(0,-1).map(stop => {
    const hex = stop.dataset.colour ?? '#f7c557';
    return [1,3,5].map(offset=>parseInt(hex.slice(offset,offset+2),16));
  });
  tour.querySelectorAll('.cast a').forEach((link,i)=>{
    for(const event of ['mouseenter','focus']) link.addEventListener(event,()=>actors[i].classList.add('lift'));
    for(const event of ['mouseleave','blur']) link.addEventListener(event,()=>actors[i].classList.remove('lift'));
  });
  return (position: number) => {
    tour.classList.toggle('rolling',cinematic.matches);
    if(!cinematic.matches) return;
    const w=stage.clientWidth, h=stage.clientHeight, size=actors[0].offsetWidth;
    const start=Math.min(5,Math.floor(position));
    const change=ease((position-start-.2)/.6);
    const zoom=ease((position-.15)/.65);
    const colour=colours[start].map((channel,i)=>Math.round(channel+(colours[start+1][i]-channel)*change));
    stage.style.setProperty('--wall', 'rgb('+colour.join(' ')+')');
    // Pull back to the entire cast on the cover, then travel between neighbouring tools.
    const camera=start===0 ? 0 : start-1+change;
    const scale=Math.min(.191*w,.317*h)/size;
    actors.forEach((actor,i)=>{
      const origin=(.1+i*.16)*w;
      const delta=i-camera;
      const destination=(.73 + delta*.55)*w;
      const x=origin+(destination-origin)*zoom;
      const bounce=Math.sin(change*Math.PI);
      const y=(.018*zoom-bounce*.046*Math.cos((i-start)*Math.PI))*h;
      const visible=1-ease((-delta-.12)/.5);
      actor.style.opacity=String(visible);
      actor.classList.toggle('speaking',Math.abs(delta)<.15 && zoom>.92);
      actor.style.transform=`translate3d(${x-size/2}px,${y}px,0) scale(${scale+(1-scale)*zoom}) rotate(${bounce*(i%2?3:-3)}deg)`;
    });
    stage.querySelector<HTMLElement>('.ruler')!.style.backgroundPositionX=-camera*190+'px';
  };
}

function drafting(tour: HTMLElement, stops: HTMLElement[]) {
  const model=tour.querySelector<HTMLElement>('.model')!;
  const angle=model.querySelector<HTMLInputElement>('input')!;
  const paths=[...model.querySelectorAll<SVGPathElement>('[data-path]')];
  const joints=[...model.querySelectorAll<SVGGElement>('[data-node]')];
  const dimension=model.querySelector('[data-dimension]')!;
  const links=tour.querySelectorAll('.scale a');
  let previous=-1;
  function draw(position:number) {
    previous=position;
    const width=20+4*ease((position-3.15)/.7);
    const spread=ease((position-4.1)/.75)-ease((position-5.1)/.75);
    const roof=projectRoof(width,angle.valueAsNumber*Math.PI/180,spread);
    paths.forEach(path=>path.setAttribute('d',roof.paths[path.dataset.path as keyof typeof roof.paths]));
    joints.forEach((node,i)=>node.setAttribute('transform',`translate(${roof.nodes[i].join(' ')})`));
    dimension.setAttribute('transform',`translate(${roof.label.join(' ')})`);
    dimension.querySelector('text')!.textContent=Math.round(width)+' m';
    const current=Math.round(position);
    model.dataset.era=stops[current].id;
    model.querySelector('b')!.textContent=current===6?'A + B':current>=4?'Rev B':'Rev A';
    links.forEach((link,i)=> i===current-1 ? link.setAttribute('aria-current','step') : link.removeAttribute('aria-current'));
  }
  angle.closest('label')!.hidden=false;
  angle.addEventListener('input',()=>draw(previous));
  return (position:number)=>{
    if(position!==previous) draw(position);
  };
}

export function setupPreview() {
  const root=document.querySelector<HTMLElement>('.history-trial')!;
  const tour=root.querySelector<HTMLElement>('.tour')!;
  const nav=document.querySelector<HTMLElement>('.trial-nav')!;
  const stops=[...root.querySelectorAll<HTMLElement>('[data-stop]')];
  const dark=root.classList.contains('drawing');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const watch=nav.querySelector<HTMLButtonElement>('[data-watch]')!;
  const dialog=root.querySelector<HTMLDialogElement>('dialog')!;
  const extras=root.querySelector<HTMLElement>('.extras')!;
  const draft=tour.querySelector<HTMLElement>('.draft');
  nav.querySelector<HTMLButtonElement>('[data-search-open]')!.hidden=false;
  setupHistoryExercises();
  const paint=dark ? drafting(tour,stops) : workbench(tour,stops);
  let active=-1, frame=0, timer=0;
  let camera=0, destination=-1, departure=0, started=0;
  let offsets:number[]=[];
  const cinematic=matchMedia('(min-width:900px) and (min-height:660px) and (prefers-reduced-motion:no-preference)');
  const copies=tour.querySelectorAll<HTMLElement>('.copy');
  // Measure only at layout changes. Section anchors remain ordinary browser destinations.
  function measure() {
    offsets=stops.map(stop=>scrollY+stop.getBoundingClientRect().top-parseFloat(getComputedStyle(stop).scrollMarginTop));
    update();
  }
  function update() {
    frame=0;
    const y=scrollY;
    const end=offsets.length-1;
    const i=Math.max(0,offsets.findLastIndex(top=>y>=top-1));
    const fraction=i===end?0:clamp((y-offsets[i])/(offsets[i+1]-offsets[i]));
    const position=i+fraction;
    const nearest=Math.round(position);
    // Finish each change of tool even if a wheel or trackpad stops between scenes.
    // Direct jumps across several eras cut straight to the requested illustration.
    const target=Math.min(end-1,nearest);
    if(target!==destination) {
      departure=camera;
      started=destination<0 || Math.abs(destination-target)>1 ? -Infinity : performance.now();
      destination=target;
    }
    const moving=!motion.matches && (dark || cinematic.matches);
    const elapsed=moving?clamp((performance.now()-started)/830):1;
    camera=departure+(target-departure)*elapsed;
    if(elapsed<1) queue();
    if(cinematic.matches) {
      copies.forEach((copy,index)=>{
        const distance=position-index;
        // Let each paragraph hold still for a moment before the camera changes tools.
        const exit=index===6 && distance>0;
        const opacity=index===target ? 1-ease((Math.abs(camera-index)-.19)/.31):0;
        copy.style.opacity=String(opacity);
        copy.style.pointerEvents=opacity<.3?'none':'';
        copy.style.translate=exit ? '' : '0 '+Math.max(-.5,Math.min(.5,distance)) * innerHeight*.91+'px';
      });
      if(!dark) {
        stops[0].style.setProperty('--fade',String(1-ease(position*4)));
      }
    } else {
      copies.forEach(copy=>{copy.style.opacity='';copy.style.pointerEvents='';copy.style.translate='';});
    }
    nav.dataset.theme=y>=offsets[end]+stops[end].offsetHeight-70 ? 'solid' : dark && position<6.94 ? 'dark':'light';
    if(nearest!==active){
      if(active>=0) stops[active].classList.remove('arrive');
      active=nearest;
      stops[active].classList.add('arrive');
      nav.querySelectorAll<HTMLAnchorElement>('.variants a').forEach(a=>a.hash=stops[active].id);
    }
    paint(camera);
  }
  function queue() { if(!frame) frame=requestAnimationFrame(update); }
  function pause() {
    clearTimeout(timer);
    timer=0;
    watch.textContent='Watch';
    watch.setAttribute('aria-pressed','false');
  }
  function play() {
    watch.textContent='Pause';
    watch.setAttribute('aria-pressed','true');
    const next=active===stops.length-1?0:active+1;
    window.scrollTo({top:offsets[next],behavior:'smooth'});
    if(next===stops.length-1) pause();
    else timer=window.setTimeout(play, next===0 ? 5400 : 11200);
  }
  watch.onclick=()=>timer?pause():play();
  const playback=()=>{
    pause();
    watch.hidden=motion.matches;
    queue();
  };
  playback();
  motion.addEventListener('change',playback);
  for(const event of ['wheel','pointerdown','keydown','touchstart']) {
    window.addEventListener(event,e=>{
      if(timer && !watch.contains(e.target as Node)) pause();
    },{passive:true});
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pause();});
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',measure);
  const observer=new ResizeObserver(measure);
  stops.forEach(stop=>observer.observe(stop));
  if(draft) observer.observe(draft);

  if(typeof dialog.showModal==='function') {
    extras.hidden=true;
    document.querySelectorAll<HTMLAnchorElement>('a[data-open]').forEach(link=>{
      const content=document.getElementById(link.hash.slice(1))!;
      link.setAttribute('aria-haspopup','dialog');
      link.addEventListener('click',e=>{
        if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        pause();
        dialog.append(content);
        content.querySelector('h2')!.id='panel-heading';
        dialog.showModal();
        dialog.scrollTop=0;
      });
    });
    dialog.addEventListener('click',e=>{
      if((e.target as Element).closest('a')) dialog.close();
      if(e.target===dialog) {
        const r=dialog.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close();
      }
    });
    dialog.addEventListener('close',()=>{
      const content=dialog.querySelector<HTMLElement>(':scope > article,:scope > nav');
      if(content) {
        content.querySelector('h2')!.removeAttribute('id');
        extras.append(content);
      }
    });
  }
  measure();
}
