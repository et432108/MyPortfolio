// Optional Playwright regression check; no browser dependency is shipped to visitors.
import {fileURLToPath} from 'node:url';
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
try{for(const viewport of [{width:1280,height:720},{width:390,height:844},{width:360,height:640}]){
 const page=await browser.newPage({viewport});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('portfolio-motion','off'));
 await page.goto(`http://127.0.0.1:${server.address().port}`);await page.waitForFunction(()=>!document.body.classList.contains('boot-loading'));
 await page.screenshot({path:`${out}/home-${viewport.width}.png`});
 assert.equal(await page.locator('.command').count(),8);
 const originalStyle=await page.locator('.command').nth(5).evaluate(button=>({height:getComputedStyle(button).height,backing:getComputedStyle(button,'::before').backgroundImage,glyphZoom:getComputedStyle(button.querySelector('.glyphs')).zoom}));
 for(const index of [6,7]){
  const newStyle=await page.locator('.command').nth(index).evaluate(button=>({height:getComputedStyle(button).height,backing:getComputedStyle(button,'::before').backgroundImage,glyphZoom:getComputedStyle(button.querySelector('.glyphs')).zoom}));
  assert.deepEqual(newStyle,originalStyle,'New commands must inherit original geometry and lettering treatment');
 }
 assert.equal(await page.locator('.collection-command .fallback-letter').count(),0);
 if(viewport.width===1280){
  await page.getByRole('button',{name:'Contact',exact:true}).focus();await page.screenshot({path:`${out}/compare-original-selected.png`});
  await page.getByRole('button',{name:'My Music',exact:true}).focus();await page.screenshot({path:`${out}/compare-new-selected.png`});
 }
 for(const name of ['Profile','Projects','Experience','Skills','Résumé','Contact','My Music','My Top 5']){
  await page.getByRole('button',{name,exact:true}).click();await page.getByRole('heading',{name,exact:true,level:1}).waitFor();
  assert.equal(await page.locator('.music-dock,iframe').count(),0,'No embedded music player should occupy the screen');
  if(name==='My Top 5'){
   assert.equal(await page.locator('.collection-card').count(),5);
   await page.getByRole('button',{name:'Gaming',exact:true}).click();assert.equal(await page.locator('.collection-card').count(),5);assert.equal(await page.locator('.collection-copy h2').first().textContent(),'League of Legends');
   assert.equal(await page.locator('.collection-copy :is(details,summary,p:not(.rank-badge))').count(),0);
   assert.deepEqual(await page.locator('.personal-picks dd').allTextContents(),['Viego and Sylas','Deadman Danny and Drifter','Melee','Arthur Morgan','Joker']);
   await page.locator('.promotion img').evaluate(img=>{img.loading='eager';return img.decode()});
   await page.screenshot({path:out+'/gaming-'+viewport.width+'.png'});
   await page.getByRole('button',{name:'Anime',exact:true}).click();assert.equal(await page.locator('.collection-copy h2').first().textContent(),"JoJo's Bizarre Adventure");
   assert.equal(await page.locator('.collection-copy :is(details,summary,p:not(.rank-badge))').count(),0);
   assert.deepEqual(await page.locator('.personal-picks dd').allTextContents(),['Part 5 · Golden Wind','Johnny Joestar','Chimera Ant','Greed','Killer Bee','Levi']);
   await page.locator('.collection-art img').first().evaluate(img=>img.decode());
   await page.screenshot({path:`${out}/${name.replaceAll(' ','-')}-${viewport.width}.png`});
   assert.equal(await page.locator('.collection-actions button').count(),0);
  }
  if(name==='My Music'){
   await page.getByRole('button',{name:'Tracks',exact:true}).click();
   assert.equal(await page.getByRole('button',{name:/download recap/i}).count(),0);
   for(const label of ['4 weeks','About 1 year','6 months']){await page.getByRole('button',{name:label,exact:true}).click();assert.equal(await page.locator('.spotify-top-list li').count(),5);}
   await page.screenshot({path:`${out}/My Music-${viewport.width}.png`});
   assert.equal(await page.locator('#panel-content .eyebrow').first().textContent(),'All');
   assert.equal(await page.locator('a[href*="youtu"],.soundtrack-list,iframe').count(),0);
  }
  await page.getByRole('button',{name:'Close section',exact:true}).click();
 }
 await page.evaluate(()=>location.hash='watchlist');await page.getByRole('heading',{name:'My Top 5',exact:true}).waitFor();await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('dialog').open);
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(overflow,false);assert.deepEqual(errors,[]);result.push({viewport,allEightRoutes:true,filters:true,youtubeRemoved:true,hashAndEscape:true,errors});await page.close();
}console.log(JSON.stringify(result,null,2));fs.writeFileSync(`${out}/qa.json`,JSON.stringify(result,null,2));}finally{await browser.close();server.close();}
