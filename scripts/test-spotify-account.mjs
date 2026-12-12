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
try {
 const origin='http://127.0.0.1:'+server.address().port;
 const p=await browser.newPage({acceptDownloads:true});await p.addInitScript(installYouTubeFixture);await p.addInitScript(()=>localStorage.setItem('portfolio-motion','off'));
 await p.goto(origin+'/#soundtrack');await p.getByRole('region',{name:'Ethan’s Spotify recap'}).waitFor();assert.equal(await p.getByRole('button',{name:'Connect my Spotify →'}).count(),0);
 await p.goto(origin+'/?spotify-setup=1#soundtrack');await p.getByRole('button',{name:'Connect my Spotify →'}).waitFor();
 let auth;
 await p.route('https://accounts.spotify.com/authorize?*',async route=>{auth=new URL(route.request().url());await route.fulfill({contentType:'text/html',body:'Spotify sign-in test fixture'});});
 await p.getByRole('button',{name:'Connect my Spotify →'}).click();await p.waitForURL('https://accounts.spotify.com/authorize?*');
 assert.equal(auth.searchParams.get('scope'),'user-top-read');assert.equal(auth.searchParams.get('code_challenge_method'),'S256');assert.equal(auth.searchParams.get('redirect_uri'),origin+'/');
 let exchange=0;
 await p.route('https://accounts.spotify.com/api/token',async route=>{exchange++;const params=new URLSearchParams(route.request().postData());assert.equal(params.get('grant_type'),'authorization_code');assert(params.get('code_verifier').length>=43);assert.equal(params.has('client_secret'),false);await route.fulfill({json:{access_token:'TEST_ONLY_TOKEN',expires_in:3600}});});
 await p.route('https://api.spotify.com/v1/me/top/*',route=>{assert.equal(route.request().headers().authorization,'Bearer TEST_ONLY_TOKEN');const isTrack=route.request().url().includes('/tracks');return route.fulfill({json:{items:[{id:'fixture',name:isTrack?'Fixture track':'Fixture artist',...(isTrack?{artists:[{name:'Fixture artist'}]}:{})}]}});});
 await p.goto(origin+'/?code=test-code&state='+auth.searchParams.get('state'));
 await p.getByRole('heading',{name:'Top 5 tracks'}).waitFor();assert.equal(new URL(p.url()).search,'');assert.equal(exchange,1);
 assert.equal(await p.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}).includes('TEST_ONLY_TOKEN')),false);
 assert.equal(await p.evaluate(()=>sessionStorage.getItem('phantom-spotify-pkce')),null);
 await p.getByLabel('Time range',{exact:true}).selectOption('short_term');await p.locator('.spotify-top-list li').first().waitFor();assert((await p.locator('.spotify-top-list li').first().textContent()).includes('Fixture track'));
 const downloadTask=p.waitForEvent('download');await p.getByRole('button',{name:'Download recap for publishing'}).click();const download=await downloadTask;
 const file=path.join(out,'fixture-spotify-recap.json');await download.saveAs(file);const exported=fs.readFileSync(file,'utf8');assert(!exported.includes('TEST_ONLY_TOKEN'));assert.deepEqual(Object.keys(JSON.parse(exported).ranges),['short_term','medium_term','long_term']);
 await p.getByRole('button',{name:'Disconnect',exact:true}).click();await p.getByRole('button',{name:'Connect my Spotify →'}).waitFor();assert.equal(await p.getByText('Fixture track',{exact:true}).count(),0);
 await p.goto(origin+'/?code=untrusted-code&state=invalid');await p.getByRole('alert').waitFor();assert.equal(exchange,1);
 console.log('PASS: PKCE challenge, minimum scope, callback validation, query cleanup, real-response rendering fixture, range selection, memory-only token, disconnect, rejected invalid state.');
}finally{await browser.close();server.close();}
