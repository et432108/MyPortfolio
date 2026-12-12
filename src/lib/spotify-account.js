// Browser-only PKCE. No client secret, persistent token, or backend.
let token=null,expires=0;
const key='phantom-spotify-pkce';
if(new URLSearchParams(location.search).get('spotify-setup')==='1')sessionStorage.setItem('phantom-owner-setup','1');
export const ownerSetup=()=>sessionStorage.getItem('phantom-owner-setup')==='1';
const base64=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
export const spotifyRedirect=()=>location.origin+'/';
export function spotifyConnected(){return !!token&&Date.now()<expires;}
export function disconnectSpotify(){token=null;expires=0;sessionStorage.removeItem(key);}
export async function connectSpotify(clientId){
  if(!/^[a-f0-9]{32}$/i.test(clientId))throw Error('Enter the public Client ID from your Spotify app, not an access key or secret.');
  const verifier=base64(crypto.getRandomValues(new Uint8Array(48))),state=base64(crypto.getRandomValues(new Uint8Array(24)));
  const challenge=base64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
  sessionStorage.setItem(key,JSON.stringify({verifier,state,clientId,redirect:spotifyRedirect(),created:Date.now()}));
  const query=new URLSearchParams({client_id:clientId,response_type:'code',redirect_uri:spotifyRedirect(),scope:'user-top-read',state,code_challenge_method:'S256',code_challenge:challenge});
  location.assign('https://accounts.spotify.com/authorize?'+query);
}
async function callback(){
  const query=new URLSearchParams(location.search);
  if(!query.has('code')&&!query.has('error'))return null;
  const code=query.get('code'),state=query.get('state'),denied=query.has('error');
  // Remove authorization parameters before the music player or other embeds mount.
  history.replaceState(null,'',location.pathname+'#soundtrack');
  let pending;
  try{pending=JSON.parse(sessionStorage.getItem(key)||'null');}catch{}
  sessionStorage.removeItem(key);
  if(!pending||!state||pending.state!==state||Date.now()-pending.created>600000||pending.redirect!==spotifyRedirect())return 'Spotify sign-in expired or could not be verified. Connect again.';
  if(denied)return 'Spotify connection cancelled. Nothing was changed.';
  try{
    const response=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'authorization_code',code,redirect_uri:pending.redirect,client_id:pending.clientId,code_verifier:pending.verifier}),signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw Error();
    const data=await response.json();if(!data.access_token||!Number.isFinite(data.expires_in))throw Error();
    token=data.access_token;expires=Date.now()+data.expires_in*1000;
    return null;
  }catch{return 'Spotify could not finish connecting. Check the app’s redirect URL and try again.';}
}
export const spotifyReady=callback();
export async function spotifyTop(range){
  if(!['short_term','medium_term','long_term'].includes(range))throw Error('Choose a valid time range.');
  if(!spotifyConnected())throw Error('Connect Spotify to load your listening recap. Sessions expire; connect again when needed.');
  async function request(type){
    const response=await fetch(`https://api.spotify.com/v1/me/top/${type}?time_range=${range}&limit=5`,{headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(15000)});
    if(response.status===401){disconnectSpotify();throw Error('Your Spotify session expired. Connect again.');}
    if(response.status===403)throw Error('Spotify denied access. Check your app’s tier, account access and user-top-read permission.');
    if(response.status===429)throw Error('Spotify is rate-limiting requests. Try again later.');
    if(!response.ok)throw Error('Spotify is unavailable. Try again.');
    return (await response.json()).items||[];
  }
  const [tracks,artists]=await Promise.all([request('tracks'),request('artists')]);
  return {tracks,artists};
}
