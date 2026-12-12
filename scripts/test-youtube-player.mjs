// Optional Playwright regression check; no browser dependency is shipped to visitors.
import {fileURLToPath} from 'node:url';
import {installYouTubeFixture} from './youtube-fixture.mjs';
const repo=fileURLToPath(new URL('../',import.meta.url));
import assert from 'node:assert/strict';
import fs from 'node:fs';import http from 'node:http';import path from 'node:path';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.join(repo,'dist'),out=path.join(repo,'.tool-cache/qa');
fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));if(!f.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(f,(e,b)=>{res.writeHead(e?404:200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(e?'missing':b);});});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--enable-gpu','--use-angle=d3d11']});
const result=[];

try {
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 await p.addInitScript(()=>localStorage.setItem('portfolio-motion','off'));
 const real=process.env.REAL_YOUTUBE==='1';
 if(!real)await p.addInitScript(installYouTubeFixture);
 await p.goto('http://127.0.0.1:'+server.address().port);
 await p.waitForFunction(()=>!document.body.classList.contains('boot-loading'));
 await p.locator('.youtube-host iframe').waitFor({timeout:20000});
 await p.getByRole('button',{name:'Profile',exact:true}).click();
 await p.locator('.youtube-host iframe').waitFor({timeout:20000});
 if(real){
  await p.waitForTimeout(12000);
  await p.screenshot({path:out+'/youtube-live.png'});
  console.log(JSON.stringify({live:true,status:await p.locator('.music-dock').innerText(),frames:p.frames().map(f=>f.url())}));
 }else{
  await p.getByRole('button',{name:'Pause music',exact:true}).waitFor();
  assert.equal(await p.evaluate(()=>window.__music.loop),true);
  assert.equal(await p.getByRole('slider',{name:'Music volume'}).isVisible(),true);
  const frame=await p.locator('.youtube-host iframe').elementHandle();
  assert((await frame.boundingBox()).height>=200);
  await p.getByRole('button',{name:'Close section',exact:true}).click();
  await p.getByRole('button',{name:'Soundtrack',exact:true}).click();
  assert(await frame.evaluate(el=>el===document.querySelector('.youtube-host iframe')));
  assert.equal(await p.evaluate(()=>window.__music.loads),1);
  await p.getByText('Explore the soundtrack collection',{exact:true}).click();await p.getByRole('button',{name:'Next recap card'}).click();
  await p.getByRole('button',{name:'Play this collection →'}).click();
  await p.waitForFunction(()=>window.__music.loads===2);
  await p.locator('.music-select select').selectOption('all');
  await p.getByRole('button',{name:'Next',exact:true}).click();
  assert.equal(await p.evaluate(()=>window.__music.instance.index),1);
  await p.locator('input[type=range]').fill('65');
  assert.equal(await p.evaluate(()=>window.__music.volume),65);
  await p.evaluate(()=>window.__music.instance.events.onAutoplayBlocked());
  await p.getByText('Press Play to start music.',{exact:true}).waitFor();
  await p.getByRole('button',{name:'Play music',exact:true}).click();
  await p.getByRole('button',{name:'Pause music',exact:true}).waitFor();
  await p.locator('.music-select select').selectOption('deadlock');
  await p.getByText('No official soundtrack upload confirmed for this title yet.',{exact:true}).waitFor();
  assert.equal(await p.evaluate(()=>window.__music.stopped),true);
  assert.equal(await p.evaluate(()=>window.__music.created),1);
  console.log('PASS: launch queue, looping, visible volume slider, persistent iframe, no route restart, recap selection, queue switching, blocked autoplay, empty collection.');
 }
}finally{await browser.close();server.close();}
