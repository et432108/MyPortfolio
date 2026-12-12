import http from 'node:http';
import {randomBytes,createHash} from 'node:crypto';
import {writeFile,mkdir,readFile} from 'node:fs/promises';
import {spotifyClientId} from '../src/lib/spotify-config.js';
import tracker from '../api/spotify.js';
const origin='http://127.0.0.1:4382',redirect=origin+'/callback';
const file=new URL('../.tool-cache/spotify-tracker-token',import.meta.url);
await mkdir(new URL('.',file),{recursive:true});
try{process.env.SPOTIFY_REFRESH_TOKEN=(await readFile(file,'utf8')).trim();}catch(e){if(e.code!=='ENOENT')throw e;}
let pending;
const nonce=randomBytes(24).toString('hex');
const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'; style-src 'unsafe-inline'");
  if(req.headers.host!==new URL(origin).host)return res.writeHead(403).end();
  const url=new URL(req.url,origin);
  const page=message=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(`<!doctype html><title>Spotify tracker</title><body style="background:#111;color:white;font:18px/1.6 Arial;max-width:620px;margin:10vh auto;padding:20px"><h1>Spotify tracker</h1><p>${message}</p><p>Register <b>${redirect}</b> in your <a style="color:cyan" href="https://developer.spotify.com/dashboard/${spotifyClientId}">Spotify app</a>. Connecting lets this local preview show your current track and top artists and tracks. Nothing is published.</p><form action="/connect?nonce=${nonce}" method="post"><button style="background:#ed001a;color:white;padding:16px;border:0;font-weight:bold">Connect Spotify</button></form><p><a style="color:cyan" href="http://127.0.0.1:4173/#soundtrack">Open local Soundtrack</a></p></body>`);};
  if(url.pathname==='/')return page(process.env.SPOTIFY_REFRESH_TOKEN?'Local credentials saved.':'Sign in on Spotify to enable automatic updates.');
  if(url.pathname==='/api/spotify')return tracker(req,res);
  if(url.pathname==='/connect'&&req.method==='POST'&&req.headers.origin===origin&&url.searchParams.get('nonce')===nonce){
    const verifier=randomBytes(48).toString('base64url'),state=randomBytes(24).toString('hex');
    pending={state,verifier,expires:Date.now()+600000};
    const query=new URLSearchParams({client_id:spotifyClientId,response_type:'code',scope:'user-top-read user-read-currently-playing',redirect_uri:redirect,state,code_challenge_method:'S256',code_challenge:createHash('sha256').update(verifier).digest('base64url')});
    return res.writeHead(303,{Location:'https://accounts.spotify.com/authorize?'+query}).end();
  }
  if(url.pathname!=='/callback')return res.writeHead(404).end();
  if(!pending||pending.expires<Date.now()||pending.state!==url.searchParams.get('state'))return page('Sign-in expired. Please reconnect.');
  const {verifier}=pending;pending=null;
  if(!url.searchParams.get('code'))return page('Connection cancelled.');
  try{
    const response=await fetch('https://accounts.spotify.com/api/token',{method:'POST',body:new URLSearchParams({client_id:spotifyClientId,grant_type:'authorization_code',redirect_uri:redirect,code:url.searchParams.get('code'),code_verifier:verifier}),signal:AbortSignal.timeout(12000)});
    const data=await response.json();
    if(!response.ok||!data.refresh_token)throw Error();
    await writeFile(file,data.refresh_token,{mode:0o600});
    process.env.SPOTIFY_REFRESH_TOKEN=data.refresh_token;
    res.writeHead(303,{Location:'/'}).end();
  }catch{page('Connection failed. Verify the redirect address and try again.');}
});
server.listen(4382,'127.0.0.1',()=>console.log(origin));
process.env.LOCAL_TRACKER='1';
