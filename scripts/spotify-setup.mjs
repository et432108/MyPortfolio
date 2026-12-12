// One-time, local-only playlist setup. Never deploy this server.
// Tokens live only in process memory; PKCE needs no client secret.
import http from 'node:http';
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';

const port = 4381, origin = `http://127.0.0.1:${port}`, redirect = `${origin}/callback`;
const nonce = randomBytes(32).toString('hex');
let auth, token, expires = 0;
const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Phantom Frequencies · Spotify setup</title><style>body{max-width:700px;margin:8vh auto;padding:24px;background:#111;color:#fff;font:17px/1.6 system-ui}h1{color:#4eeddf}input,button{font:inherit;padding:12px}input{width:90%;margin:12px 0}button{background:#dc1226;color:white;border:0;cursor:pointer}a{color:#4eeddf}code{overflow-wrap:anywhere}</style><h1>Phantom Frequencies</h1><p>One-time Spotify playlist setup. Sign in only on Spotify’s website. This local page never asks for a password or client secret.</p><ol><li>Open the <a target="_blank" rel="noopener" href="https://developer.spotify.com/dashboard">Spotify Developer Dashboard</a> and create an app.</li><li>Set its Redirect URI to <code>${redirect}</code> and select Web API.</li><li>Copy its <strong>Client ID</strong> below. This is a public identifier, not the client secret.</li></ol><form method="post" action="/authorize"><input type="hidden" name="nonce" value="${nonce}"><label>Client ID<input name="client" required pattern="[a-fA-F0-9]{32}" autocomplete="off"></label><button>Continue to Spotify authorization</button></form><p id="status" role="status"></p><p>Authorization lasts only for this running setup session. Closing the server discards it. Nothing here changes the hosted portfolio.</p><script>fetch('/status').then(r=>r.json()).then(s=>{if(s.authorized)document.getElementById('status').textContent='Connected. You can return to the chat. The catalog can now be verified.'})</script></html>`;
const server = http.createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (req.headers.host !== `127.0.0.1:${port}`) { res.writeHead(403).end(); return; }
  const url = new URL(req.url, origin);
  const json = (data, status = 200) => { res.writeHead(status, {'Content-Type':'application/json'}); res.end(JSON.stringify(data)); };
  try {
    if (url.pathname === '/' && req.method === 'GET') { res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'}); res.end(html); return; }
    if (url.pathname === '/status') { json({authorized:!!token && Date.now() < expires}); return; }
    if (url.pathname === '/authorize' && req.method === 'POST') {
      if (req.headers.origin !== origin) { json({error:'Invalid origin'},403); return; }
      let body=''; for await (const chunk of req) { body+=chunk; if(body.length>4096) throw Error('Request too large'); }
      const form=new URLSearchParams(body), client=form.get('client');
      if(!same(form.get('nonce'),nonce)||!/^[a-f0-9]{32}$/i.test(client||'')) { json({error:'Invalid setup request'},400); return; }
      const verifier=randomBytes(64).toString('base64url'), state=randomBytes(32).toString('hex');
      auth={client,verifier,state,at:Date.now()};
      const params=new URLSearchParams({client_id:client,response_type:'code',redirect_uri:redirect,code_challenge_method:'S256',code_challenge:createHash('sha256').update(verifier).digest('base64url'),state,scope:'playlist-modify-public playlist-read-private'});
      res.writeHead(303,{Location:`https://accounts.spotify.com/authorize?${params}`}).end(); return;
    }
    if(url.pathname==='/callback') {
      const pending=auth; auth=null;
      if(!pending||Date.now()-pending.at>600000||!same(url.searchParams.get('state'),pending.state)) { json({error:'Expired or invalid authorization; restart from the setup page.'},400); return; }
      if(url.searchParams.has('error')) { json({error:'Spotify authorization was declined. No playlists changed.'},400); return; }
      const response=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:pending.client,grant_type:'authorization_code',code:url.searchParams.get('code')||'',redirect_uri:redirect,code_verifier:pending.verifier}),signal:AbortSignal.timeout(20000)});
      if(!response.ok) { json({error:`Spotify rejected authorization (${response.status}). Check app settings.`},400); return; }
      const result=await response.json(); token=result.access_token; expires=Date.now()+result.expires_in*1000;
      res.writeHead(303,{Location:'/'}).end(); return;
    }
    // Only local scripts with the session capability can call the proxy.
    // No token is returned or persisted. No CORS support.
    if(url.pathname==='/api' && req.method==='POST') {
      if(!same(req.headers['x-setup-key'],nonce)) { json({error:'Local setup capability required'},403); return; }
      if(!token||Date.now()>=expires) { json({error:'Authorize Spotify in the setup browser page first'},401); return; }
      let raw=''; for await(const chunk of req){raw+=chunk;if(raw.length>100000)throw Error('Request too large');}
      const {path,method='GET',body}=JSON.parse(raw);
      if(!/^\/(search\?|albums\/|artists\/|tracks\/|me\/playlists(?:\?|$)|playlists\/)/.test(path)||!['GET','POST','PUT'].includes(method)||path.includes('://')||path.includes('..')) { json({error:'Unsupported catalog/playlist operation'},400); return; }
      const response=await fetch('https://api.spotify.com/v1'+path,{method,headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(30000)});
      const value=await response.text(); res.writeHead(response.status,{'Content-Type':'application/json',...(response.headers.has('retry-after')?{'Retry-After':response.headers.get('retry-after')}:{})});res.end(value);return;
    }
    // Read the capability through a local file; it is not a Spotify credential.
    json({error:'Not found'},404);
  } catch { json({error:'Setup request failed. Check the network and try again.'},502); }
});
const {mkdir,writeFile,rm}=await import('node:fs/promises');
const cache=new URL('../.tool-cache/',import.meta.url);await mkdir(cache,{recursive:true});
const capability=new URL('spotify-setup-key',cache);await writeFile(capability,nonce,{mode:0o600});
server.listen(port,'127.0.0.1',()=>console.log(`Spotify setup: ${origin} — no account tokens are saved.`));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{token=null;auth=null;await rm(capability,{force:true});server.close(()=>process.exit());});
