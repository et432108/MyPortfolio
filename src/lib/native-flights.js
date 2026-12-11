const $ = s => document.querySelector(s);

export class NativeFlightPlayer {
 constructor() {
  this.canvas = $('#flight-canvas');
  this.ctx = this.canvas.getContext('2d', {alpha:true,desynchronized:true});
  this.cache = new Map(); this.generation = 0; this.current = null;
  this.cacheBudget = (navigator.deviceMemory && navigator.deviceMemory<=2 ? 96 : navigator.deviceMemory>=8 ? 448 : 384)*1024*1024;
  this.manifest=this.fetchManifest();
  this.preparationGeneration=0;this.preparingImages=new Set();
  // Startup owns preparation so the menu cannot become interactive early.
  this.decodeScale=this.cacheBudget<128*1024*1024?.45:this.cacheBudget<400*1024*1024?.9:1;
  this.landingImages=new Map();
 }
 fetchManifest(){
  this.manifestController?.abort();this.manifestController=new AbortController();
  const task=fetch('assets/native/flights/manifest.json',{signal:this.manifestController.signal}).then(r=>{if(!r.ok)throw Error('Animation manifest unavailable');return r.json();});
  task.catch(()=>{});return task;
 }
 cancelPreparation(){
  this.preparationGeneration++;
  for(const [id,entry]of this.cache){if(!entry.value){entry.controller.abort();this.cache.delete(id);}}
  for(const image of this.preparingImages)image.src='';this.preparingImages.clear();
  this.manifestController?.abort();this.manifest=null;
 }
 async load(id, {prefetch=false}={}) {
  this.manifest??=this.fetchManifest();
  if (this.cache.has(id)) {
   const entry = this.cache.get(id);
   if(!prefetch)entry.prefetch=false;
   this.cache.delete(id); this.cache.set(id,entry); this.trim(id); return entry.promise;
  }
  const entry={controller:new AbortController(),prefetch,bytes:0,value:null};
  entry.ready=new Promise((resolve,reject)=>{entry.start=resolve;entry.fail=reject;});entry.ready.catch(()=>{});
  this.cache.set(id,entry);
  const job = (async () => {
   const manifest = await this.manifest;
   if (manifest.renderMode !== 'native-flight-matched' || manifest.faceReview?.status !== 'reviewed' || manifest.faceReview?.textureFlipY !== false)
    throw Error('Unverified animation frames are disabled');
   const source = manifest.clips.find(c => c.id === id);
   if (!source || source.terminal !== 'original-illustration' || source.handoff !== 'pose-cut') throw Error('Missing matching illustration');
   // Decode a 60 fps presentation, rather than loading 120 fps worth of large
   // bitmaps that a normal display cannot show. Retain original sample times.
   const count=Math.min(source.frames.length,Math.ceil((source.motionDuration??source.nativeDuration)*60)+1);
   const indices=Array.from({length:count},(_,i)=>Math.round(i*(source.frames.length-1)/(count-1)));
   const clip={...source,frames:indices.map(i=>source.frames[i]),frameRects:indices.map(i=>source.frameRects[i]),
    frameTimes:indices.map(i=>i/(source.frames.length-1)*(source.motionDuration??source.nativeDuration)*1000)};
   const images = new Array(clip.frames.length); let next = 0;
   const decode=async(url,options)=>{
    entry.controller.signal.throwIfAborted();
    const response=await fetch(url,{signal:entry.controller.signal});
    if(!response.ok)throw Error(`Animation asset unavailable: ${response.status}`);
    const bitmap=await createImageBitmap(await response.blob(),options);
    if(entry.controller.signal.aborted){bitmap.close();entry.controller.signal.throwIfAborted();}
    return bitmap;
   };
   // Landing art must download alongside the pack, not after it.
   const landing=decode(clip.artLayout.src,{resizeWidth:Math.round(clip.artLayout.width*this.decodeScale),resizeHeight:Math.round(clip.artLayout.height*this.decodeScale),resizeQuality:'high'});
   landing.catch(()=>{});
   // Fetch the selected frames together, avoiding a network round trip per frame.
   const pack=source.pack;
   const packed=pack&&pack.indices.length===indices.length&&pack.indices.every((v,i)=>v===indices[i]);
   let payload=null;
   if(packed){
    try{
     const response=await fetch(pack.url,{signal:entry.controller.signal});
     if(!response.ok)throw Error(`Animation pack unavailable: ${response.status}`);
     payload=await response.blob();
    }catch(error){entry.controller.abort();await landing.then(b=>b.close(),()=>{});throw error;}
   }
   const worker = async () => {
    while (next < images.length) {
     const index = next++;
     if(payload){
      entry.controller.signal.throwIfAborted();
      const [offset,size]=pack.ranges[index];
      const r=clip.frameRects[index],bitmap=await createImageBitmap(payload.slice(offset,offset+size,'image/webp'),{resizeWidth:Math.max(1,Math.round(r[2]*this.decodeScale)),resizeHeight:Math.max(1,Math.round(r[3]*this.decodeScale)),resizeQuality:'high'});
      if(entry.controller.signal.aborted){bitmap.close();entry.controller.signal.throwIfAborted();}
      images[index]=bitmap;
     }else images[index] = await decode(clip.frames[index]);
     if(images[0]&&images[1]&&images[2])entry.start({clip,images});
    }
   };
   const prepareLanding=async()=>{
    // Resize the landing once, while loading. Avoid resampling a 3K/4K PNG
    // synchronously at the start and end of every short flight.
    images.terminal=await landing;
   };
   const jobs=[...Array.from({length:3},worker),prepareLanding()];
   try{await Promise.all(jobs);}
   catch(error){
    images.failed=true;entry.controller.abort();await Promise.allSettled(jobs);
    for(const image of images)image?.close();images.terminal?.close();throw error;
   }
   entry.bytes=[...images,images.terminal].reduce((sum,image)=>sum+image.width*image.height*4,0);
   entry.value={clip,images};entry.start(entry.value);this.trim(id);return entry.value;
  })();
  entry.promise=job;
  try { return await job; }
  catch (error) { entry.fail(error);if (this.cache.get(id) === entry) this.cache.delete(id); throw error; }
 }
 async prepare(id){
  this.load(id).catch(()=>{});
  return this.cache.get(id).ready;
 }
 async prepareAll(onProgress=()=>{},reduced=false){
  const preparation=++this.preparationGeneration;
  this.manifest??=this.fetchManifest();
  const manifest=await this.manifest.catch(error=>{
   if(preparation!==this.preparationGeneration)throw error;
   this.manifest=this.fetchManifest();return this.manifest;
  }),clips=reduced?[]:manifest.clips;
  const urls=[...new Set([...manifest.clips.map(c=>c.artLayout.src),'assets/native/menu-atlas-3.png','assets/native/menu-atlas-5.png','assets/native/menu-atlas-7.png'])];
  let completed=0;const tasks=[...clips.map(c=>async()=>{await this.load(c.id);}),...urls.map(url=>async()=>{if(this.landingImages.has(url))return;const img=new Image();this.preparingImages.add(img);img.src=url;try{await img.decode();if(preparation===this.preparationGeneration)this.landingImages.set(url,img);}finally{this.preparingImages.delete(img);}})];
  const total=tasks.length;
  const worker=async()=>{while(tasks.length&&!this.destroyed&&preparation===this.preparationGeneration){const task=tasks.shift();await task();if(preparation===this.preparationGeneration)onProgress(++completed/total);}};
  await Promise.all([worker(),worker()]);
  if(this.destroyed||preparation!==this.preparationGeneration)throw Error('Preparation cancelled');
  if(!reduced&&clips.some(c=>!this.cache.get(c.id)?.value))throw Error('Animations were not retained');
 }
 warmMenu(){
  if(this.warming||this.destroyed||navigator.connection?.saveData)return;
  this.warming=true;
  const queue=[20,5,30,10,35,41];
  const step=async()=>{
   if(this.destroyed)return;
   if(document.hidden||document.body.classList.contains('motion-paused')||document.body.classList.contains('section-open')||this.activeId!==null&&this.activeId!==undefined||[...this.cache.values()].some(e=>!e.prefetch&&!e.value)){
    this.warmTimer=setTimeout(step,500);return;
   }
   const id=queue.shift();if(id===undefined){this.warming=false;return;}
   try{
    const manifest=await this.manifest,c=manifest.clips.find(c=>c.id===id);
    const bytes=c.pack.indices.reduce((n,i)=>n+c.frameRects[i][2]*c.frameRects[i][3]*4,0)+c.artLayout.width*c.artLayout.height*4;
    const used=[...this.cache.values()].reduce((n,e)=>n+e.bytes,0);
    if(this.cache.has(id)||used+bytes<=this.cacheBudget)await this.load(id,{prefetch:true});
    // On small-memory devices warm the browser cache without retaining bitmaps.
    else await fetch(c.pack.url,{priority:'low'});
   }catch{}
   if(!this.destroyed)this.warmTimer=setTimeout(step,100);
  };
  this.warmTimer=setTimeout(step,350);
 }
 prefetch(id){
  for(const [key,entry]of this.cache){
   if(key!==id&&entry.prefetch&&!entry.value&&key!==this.activeId){entry.controller.abort();this.cache.delete(key);}
  }
  this.load(id,{prefetch:true}).catch(()=>{});
 }
 trim(keep){
  let bytes=[...this.cache.values()].reduce((sum,e)=>sum+e.bytes,0);
  for(const [key,entry]of this.cache){
   if(bytes<=this.cacheBudget)break;
   if(key===0||key===keep||key===this.activeId||!entry.value)continue;
   for(const image of entry.value.images)image.close();entry.value.images.terminal.close();
   bytes-=entry.bytes;this.cache.delete(key);
  }
 }
 destroy(){
  this.destroyed=true;this.cancelPreparation();clearTimeout(this.warmTimer);this.cancel();
  for(const entry of this.cache.values()){
   entry.controller.abort();
   if(entry.value){for(const image of entry.value.images)image.close();entry.value.images.terminal.close();}
  }
  this.cache.clear();this.landingImages=new Map();
 }
 cancel() {
  this.generation++;
  if (this.raf) cancelAnimationFrame(this.raf);
  this.pending?.(false); this.pending = null; this.current = null; this.activeId=null;
  this.ctx.setTransform(1,0,0,1,0,0);
  this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
  document.body.classList.remove('native-flight','flight-settling');
 }
 layout(clip,art) {
  const frame = $('#game-frame'), style = getComputedStyle(art);
  // Canvas and DOM share the same image-content rectangle at every viewport.
  const width = parseFloat(style.width), height = parseFloat(style.height);
  const imageScale = style.objectFit === 'contain'
   ? Math.min(width/clip.artLayout.width,height/clip.artLayout.height) : width/clip.artLayout.width;
  const scale = imageScale;
  const raster=Math.min(1,960/frame.clientWidth);
  const w=Math.round(frame.clientWidth*raster),h=Math.round(frame.clientHeight*raster);
  if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
  this.canvas.style.opacity = style.opacity;
  return {scale:scale*raster,dx:(parseFloat(style.left)-clip.artLayout.left*scale)*raster,
   dy:(parseFloat(style.top)-clip.artLayout.top*scale)*raster};
 }
 draw(clip,images,art,elapsed,base=this.layout(clip,art)) {
  const nativeDuration = clip.nativeDuration*1000;
  let index=0;
  while(index+1<images.length&&elapsed>=(clip.frameTimes[index]+clip.frameTimes[index+1])/2)index++;
  while(index>0&&!images[index])index--;
  const ctx=this.ctx;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,this.canvas.width,this.canvas.height);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.setTransform(base.scale,0,0,base.scale,base.dx,base.dy);
  if(elapsed>=nativeDuration&&images.terminal){
   const l=clip.artLayout;ctx.drawImage(images.terminal,l.left,l.top,l.width,l.height);
  }else{
   const r=clip.frameRects[index];ctx.drawImage(images[index],r[0],r[1],r[2],r[3]);
  }
  ctx.setTransform(1,0,0,1,0,0);
  this.current={id:clip.id,index,frames:images.length,elapsed,fps:clip.fps};
 }

 async play(id) {
  this.cancel(); this.activeId=id;const generation = this.generation, art = $('#camp-art');
  const status = setTimeout(() => {
   if (generation === this.generation) $('#load-status').textContent = 'Loading animation…';
  },160);
  let loaded;
  try { loaded=await this.prepare(id); }
  catch (error) {
   clearTimeout(status);
   if (generation === this.generation) {
    this.cancel(); $('#load-status').textContent = 'Animation unavailable. Reload to retry.';
   }
   console.error(error); return false;
  }
  clearTimeout(status); if (generation !== this.generation) return false;
  $('#load-status').textContent = '';
  const {clip,images} = loaded; let start = null;
  let viewportWidth=innerWidth,viewportHeight=innerHeight,base=this.layout(clip,art);
  document.body.classList.add('native-flight');
  return new Promise(resolve => {
   this.pending = resolve;
   const tick = () => {
    if (generation !== this.generation) { resolve(false); return; }
    if(images.failed){this.cancel();resolve(false);return;}
    // A queued RAF timestamp can predate synchronous landing-image preparation.
    // Anchor and sample the clock at the actual draw so startup work cannot
    // make two adjacent draws skip tens of milliseconds of the native clip.
    const now = performance.now();
    start ??= now; const elapsed = now-start;
    // Avoid style/layout reads on every animation frame. Recalculate only
    // if the viewport changes during this flight.
    if (innerWidth!==viewportWidth || innerHeight!==viewportHeight) {
     viewportWidth=innerWidth;viewportHeight=innerHeight;base=this.layout(clip,art);
    }
    this.draw(clip,images,art,elapsed,base);
    if (elapsed < clip.duration*1000||!images.terminal||!art.complete||!art.naturalWidth) this.raf = requestAnimationFrame(tick);
    else {
     this.after = clip.id; this.current = null; this.pending = null;this.activeId=null;
     document.body.classList.remove('native-flight');
     this.ctx.clearRect(0,0,this.canvas.width,this.canvas.height); resolve(true);
    }
   };
   this.raf = requestAnimationFrame(tick);
  });
 }
}
