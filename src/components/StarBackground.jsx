import { memo, useLayoutEffect, useRef } from 'react';

// A seamless tile made from nested five-point polygons. Color is authored here,
// so the browser never needs to filter the moving background.
const points = radius => Array.from({ length:10 }, (_, i) => {
  const angle = -Math.PI/2+i*Math.PI/5, r = radius*(i%2 ? .43 : 1);
  return `${(Math.cos(angle)*r).toFixed(2)},${(Math.sin(angle)*r).toFixed(2)}`;
}).join(' ');
// Reference menu frames use neutral gray paper and near-black ink.
const paper = '#d0d0d0', ink = '#030303';
const rings = [1,.88,.77,.66,.55,.44,.33,.22].map((r,i) =>
  `<polygon points="${points(100*r)}" fill="${i%2 ? paper : ink}"/>`).join('');
const stars = [[66,78,1.12,-14],[292,56,.82,18],[199,265,1.62,-9],[416,365,1.12,15],[25,383,.68,24]];
const copies = stars.flatMap(([x,y,s,a]) => [-440,0,440].flatMap(dx => [-440,0,440].map(dy =>
  `<use href="#star" transform="translate(${x+dx} ${y+dy}) rotate(${a}) scale(${s})"/>`))).join('');
const tile = `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="440" viewBox="0 0 440 440"><defs><g id="star">${rings}</g></defs><path fill="${paper}" d="M0 0h440v440H0z"/>${copies}</svg>`;

// Boundaries are expressed in the *illustration's* coordinate system, rather
// than viewport percentages. They follow its responsive placement and scaling.
const regions = {
  // camp-top's raised hand divides the composition along an 18-degree line:
  // x=1536 at y=0 in the 3072px Steam illustration. Continue that same edge
  // behind the wrist, rather than exposing a separate corner beside the finger.
  main: [[.5,0],[1,0],[1,1],[.5-Math.tan(Math.PI/10),1]],
  0: [[.20,0],[1,0],[1,.55],[.70,.55],[.48,.28],[.20,.10]],
  1: [[0,0],[.72,0],[.64,.20],[.38,.70],[0,.70]],
  2: [[.58,0],[1,0],[1,.68],[.79,.68],[.38,.34]],
};

// Straight panel edges measured against the reference's Skills, System and
// Request compositions. Anchors follow the artwork; the panel fills the stage,
// even when the character PNG starts partway down the screen (Résumé).
const panels = {
  3: { anchor:[.75,0], angle:-32, side:'left' },
  4: { anchor:[.665,0], angle:-20, side:'right' },
  5: { anchor:[.4145,.0029], angle:23, side:'left' },
};
function panelPolygon(panel, left, top, width, height, stage) {
  const anchorX=left+panel.anchor[0]*width, anchorY=top+panel.anchor[1]*height;
  const slope=Math.tan(panel.angle*Math.PI/180);
  const distance=([x,y])=>(x-anchorX-(y-anchorY)*slope)*(panel.side==='right'?1:-1);
  const corners=[[0,0],[stage.clientWidth,0],[stage.clientWidth,stage.clientHeight],[0,stage.clientHeight]];
  const polygon=[];
  for(let i=0;i<corners.length;i++){
    const a=corners[i], b=corners[(i+1)%corners.length], da=distance(a), db=distance(b);
    if(da>=0)polygon.push(a);
    if((da>=0)!==(db>=0)){
      const t=da/(da-db);polygon.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
    }
  }
  return polygon;
}

export const StarBackground = memo(function StarBackground() {
  const host = useRef(null);
  useLayoutEffect(() => {
    const element = host.current, art = document.querySelector('#camp-art');
    const stage = document.querySelector('#game-frame');
    let scheduled=0, animation=0, disposed=false, drawing=null, last=0, previous=0, phase=0;
    const source=new Image();source.src=`data:image/svg+xml,${encodeURIComponent(tile)}`;
    source.onload=()=>{if(!disposed)align();};
    const canvas=element.firstElementChild, ctx=canvas.getContext('2d',{desynchronized:true});
    function paint(time){
      if(drawing&&source.complete&&source.naturalWidth){
        const {polygon,x,y,w,h,tileSize,left,top,pattern}=drawing;
        ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);ctx.clearRect(0,0,w,h);ctx.save();ctx.beginPath();
        polygon.forEach((p,i)=>i?ctx.lineTo(p[0]-x,p[1]-y):ctx.moveTo(p[0]-x,p[1]-y));ctx.closePath();ctx.clip();
        const drift=(phase%16000)/16000*tileSize;
        const ox=((left-x+drift)%tileSize+tileSize)%tileSize-tileSize;
        const oy=((top-y-drift)%tileSize+tileSize)%tileSize-tileSize;
        if(pattern){ctx.translate(ox,oy);ctx.fillStyle=pattern;ctx.fillRect(-ox,-oy,w,h);}
        ctx.restore();
      }
    }
    function tick(time){
      if(disposed)return;
      const paused=document.hidden||document.body.classList.contains('boot-loading')||document.body.classList.contains('motion-paused');
      if(!paused){
        phase+=previous?Math.min(time-previous,100):0;
        if(time-last>=15){paint(time);last=time;}
      }
      previous=time;
      animation=requestAnimationFrame(tick);
    }
    animation=requestAnimationFrame(tick);
    function align() {
      scheduled = 0;
      if (disposed || !art.naturalWidth || !art.naturalHeight) return;
      const css = getComputedStyle(art);
      const boxW = parseFloat(css.width), boxH = parseFloat(css.height);
      const scale = css.objectFit==='contain'
        ? Math.min(boxW/art.naturalWidth,boxH/art.naturalHeight) : boxW/art.naturalWidth;
      const width = art.naturalWidth*scale, height = art.naturalHeight*scale;
      const left = parseFloat(css.left), top = parseFloat(css.top);
      const scene = document.body.dataset.section ?? 'main';
      const polygon = panels[scene]
        ? panelPolygon(panels[scene],left,top,width,height,stage)
        : (regions[scene] || regions.main).map(([x,y]) => [left+x*width,top+y*height]);
      if(!polygon.length){element.style.width='0px';element.style.height='0px';element.dataset.scene=scene;return;}
      // Crop the layer to its visible footprint before allocating the moving tile.
      const x = Math.max(0,Math.min(...polygon.map(p=>p[0])));
      const y = Math.max(0,Math.min(...polygon.map(p=>p[1])));
      const w = Math.max(0,Math.min(stage.clientWidth,Math.max(...polygon.map(p=>p[0])))-x);
      const h = Math.max(0,Math.min(stage.clientHeight,Math.max(...polygon.map(p=>p[1])))-y);
      const tileSize = Math.round(440*Math.min(width/1024,1.35));
      Object.assign(element.style, {
        left:`${x}px`, top:`${y}px`, width:`${w}px`, height:`${h}px`,
        clipPath:'none', background:'transparent',
      });
      const stamp=document.createElement('canvas');stamp.width=stamp.height=tileSize;
      if(source.complete&&source.naturalWidth)stamp.getContext('2d').drawImage(source,0,0,tileSize,tileSize);
      drawing={polygon,x,y,w,h,tileSize,left,top,pattern:ctx.createPattern(stamp,'repeat')};const resolution=Math.min(1,640/Math.max(w,h));canvas.width=Math.max(1,Math.ceil(w*resolution));canvas.height=Math.max(1,Math.ceil(h*resolution));paint(performance.now());
      element.dataset.scene = scene;
    }
    function schedule() {
      if (!scheduled) scheduled = requestAnimationFrame(align);
    }
    const poseObserver = new MutationObserver(schedule);
    poseObserver.observe(art,{attributes:true,attributeFilter:['src']});
    poseObserver.observe(document.body,{attributes:true,attributeFilter:['data-section']});
    const resizeObserver = new ResizeObserver(schedule);
    resizeObserver.observe(art); resizeObserver.observe(stage);
    art.addEventListener('load',align);
    window.addEventListener('resize',schedule);
    align();
    return () => {
      disposed=true;source.onload=null;cancelAnimationFrame(animation);
      cancelAnimationFrame(scheduled);
      poseObserver.disconnect(); resizeObserver.disconnect();
      art.removeEventListener('load',align);
      window.removeEventListener('resize',schedule);
    };
  }, []);
  return <div id="native-background" ref={host} aria-hidden="true">
    <canvas style={{display:'block',width:'100%',height:'100%'}} />
  </div>;
});
