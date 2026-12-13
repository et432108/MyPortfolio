import {spotifyClientId} from '../src/lib/spotify-config.js';

const cache=new Map(),pending=new Map();
let source,access,expires=0,refreshing,rotated,backoff=0;
async function token(){
  if(access&&Date.now()<expires)return access;
  if(!refreshing)refreshing=(async()=>{
    const response=await fetch('https://accounts.spotify.com/api/token',{
      method:'POST',signal:AbortSignal.timeout(6000),
      body:new URLSearchParams({client_id:spotifyClientId,grant_type:'refresh_token',refresh_token:rotated||process.env.SPOTIFY_REFRESH_TOKEN})
    });
    check(response);
    const result=await response.json();
    if(!result.access_token)throw Error();
    if(result.refresh_token){
      rotated=result.refresh_token;
      if(process.env.LOCAL_TRACKER==='1'){
        const {writeFile}=await import('node:fs/promises');
        await writeFile(new URL('../.tool-cache/spotify-tracker-token',import.meta.url),rotated,{mode:0o600});
      }
    }
    expires=Date.now()+(result.expires_in-60)*1000;
    return access=result.access_token;
  })().finally(()=>{refreshing=null;});
  return refreshing;
}
function check(response){
  if(response.status===429)backoff=Date.now()+1000*Math.max(30,Number(response.headers.get('retry-after'))||60);
  if(!response.ok)throw Error();
}
async function get(path,retry=true){
  const current=await token();
  const response=await fetch('https://api.spotify.com/v1/me/'+path,{headers:{Authorization:'Bearer '+current},signal:AbortSignal.timeout(6000)});
  if(response.status===401&&retry){
    if(access===current)expires=0;
    return get(path,false);
  }
  check(response);
  return response.status===204?null:response.json();
}
function clean(item,type){
  if(!item?.name||!item.id||item.is_local||item.type!==type)return null;
  const url=item.external_urls?.spotify;
  if(url!=='https://open.spotify.com/'+type+'/'+item.id)return null;
  const images=item.album?.images||[];
  const cover=(images.find(i=>i.width===300)||images[0])?.url;
  const artwork=type==='track'&&/^https:\/\/(?:i\.scdn\.co|image-cdn-[a-z]+\.spotifycdn\.com)\/image\/[a-f0-9]+$/.test(cover)?{cover}:{};
  return {...artwork,id:item.id,name:item.name,external_urls:{spotify:url},...(type==='track'?{artists:item.artists.map(a=>({name:a.name}))}:{})};
}
async function load(key){
  if(key==='now'){
    const state=await get('player/currently-playing');
    return {track:state?.is_playing&&state.currently_playing_type==='track'?clean(state.item,'track'):null};
  }
  const list=async type=>(await get('top/'+type+'s?limit=5&time_range='+key)).items.slice(0,5).map(item=>clean(item,type)).filter(Boolean);
  const [tracks,artists]=await Promise.all([list('track'),list('artist')]);
  return {tracks,artists};
}
export default async function tracker(req,res){
  res.setHeader('Cache-Control','no-store');
  const key=new URL(req.url,'http://localhost').searchParams.get('range');
  if(req.method!=='GET')return res.writeHead(405).end();
  if(!['now','short_term','medium_term','long_term'].includes(key))return res.writeHead(400).end();
  res.setHeader('Content-Type','application/json');
  if(!process.env.SPOTIFY_REFRESH_TOKEN)return res.end('{"available":false}');
  if(source!==process.env.SPOTIFY_REFRESH_TOKEN){source=process.env.SPOTIFY_REFRESH_TOKEN;access=rotated=null;cache.clear();backoff=0;}
  const ttl=key==='now'?30:3600;
  try{
    let result=cache.get(key);
    if(!result||Date.now()-result.checkedAt>=ttl*1000){
      if(Date.now()<backoff)throw Error();
      if(!pending.has(key))pending.set(key,load(key).then(data=>{
        const value={...data,checkedAt:Date.now(),available:true};
        cache.set(key,value);return value;
      }).finally(()=>pending.delete(key)));
      result=await pending.get(key);
    }
    res.setHeader('Vercel-CDN-Cache-Control','public, s-maxage='+Math.max(1,ttl-Math.ceil((Date.now()-result.checkedAt)/1000)));
    res.end(JSON.stringify(result));
  }catch{
    backoff=Math.max(backoff,Date.now()+15000);
    res.end('{"available":false}');
  }
}

