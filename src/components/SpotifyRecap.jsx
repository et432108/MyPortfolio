import {useEffect,useRef,useState} from 'react';
import {connectSpotify,disconnectSpotify,spotifyConnected,spotifyReady,spotifyRedirect,spotifyTop,ownerSetup} from '../lib/spotify-account.js';
import {spotifyClientId} from '../lib/spotify-config.js';
import showcase from '../lib/spotify-showcase.json';

function SpotifyList({title,items}){
  return <section><h3>{title}</h3>{!items.length?<p>Spotify has no results for this time range yet.</p>:<ol className="spotify-top-list">{items.map((item,index)=>{
    const url=item.external_urls?.spotify,link=typeof url==='string'&&url.startsWith('https://open.spotify.com/')?url:null;
    return <li key={item.id||index}><strong>{String(index+1).padStart(2,'0')}</strong><span>{link?<a href={link} target="_blank" rel="noopener noreferrer">{item.name} ↗</a>:item.name}{item.artists&&<small>{item.artists.map(a=>a.name).join(', ')}</small>}</span></li>;
  })}</ol>}</section>;
}
export function SpotifyRecap(){
  return ownerSetup()?<SpotifyOwnerSetup/>:<PublicSpotifyRecap/>;
}
function PublicSpotifyRecap(){
  const [range,setRange]=useState('medium_term');
  const data=showcase.ranges[range];
  return <section className="spotify-recap" aria-label="Ethan’s Spotify recap"><p className="eyebrow">ETHAN’S SPOTIFY / LISTENING RECAP</p><h2>Ethan, on repeat.</h2><p>My top tracks and artists, in a Wrapped-inspired snapshot.</p>
    {data?<><div className="filters" role="group" aria-label="Listening time range">{[['short_term','4 weeks'],['medium_term','6 months'],['long_term','About 1 year']].map(([value,label])=><button className="filter" key={value} aria-pressed={range===value} onClick={()=>setRange(value)}>{label}</button>)}</div><div className="spotify-recap-grid"><SpotifyList title="Top 5 tracks" items={data.tracks}/><SpotifyList title="Top 5 artists" items={data.artists}/></div><small>Snapshot updated {new Date(showcase.generatedAt).toLocaleDateString('en-US')}. Based on Spotify affinity rankings, not play counts or official annual Wrapped.</small></>:<p className="muted">My listening recap is being prepared. Explore my soundtrack collection below in the meantime.</p>}
  </section>;
}
function SpotifyOwnerSetup(){
  const [connected,setConnected]=useState(spotifyConnected),[range,setRange]=useState('medium_term'),[data,setData]=useState(null),[error,setError]=useState(''),[loading,setLoading]=useState(false);
  const version=useRef(0);
  useEffect(()=>{let active=true;spotifyReady.then(message=>{if(active){setError(message||'');setConnected(spotifyConnected());}});return()=>{active=false;version.current++;};},[]);
  async function refresh(value=range){const request=++version.current;setLoading(true);setError('');setData(null);try{const result=await spotifyTop(value);if(request===version.current)setData(result);}catch(e){if(request===version.current){setError(e.message);setConnected(spotifyConnected());}}finally{if(request===version.current)setLoading(false);}}
  useEffect(()=>{if(connected)refresh(range);},[connected,range]);
  async function connect(event){event.preventDefault();setError('');try{await connectSpotify(spotifyClientId);}catch(e){setError(e.message);}}
  function disconnect(){version.current++;disconnectSpotify();setConnected(false);setData(null);setLoading(false);setError('');}
  async function exportRecap(){
    const request=++version.current;setLoading(true);setError('');
    try{
      const clean=item=>({id:item.id,name:item.name,external_urls:{spotify:item.external_urls?.spotify||''},...(item.artists?{artists:item.artists.map(a=>({name:a.name}))}:{})});
      const ranges={};for(const value of ['short_term','medium_term','long_term']){const result=await spotifyTop(value);ranges[value]={tracks:result.tracks.map(clean),artists:result.artists.map(clean)};}
      if(request!==version.current)return;
      const file=JSON.stringify({version:1,generatedAt:new Date().toISOString(),ranges},null,2);
      const url=URL.createObjectURL(new Blob([file],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='ethan-spotify-recap.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
    }catch(e){if(request===version.current)setError(e.message);}finally{if(request===version.current)setLoading(false);}
  }
  return <section className="spotify-recap" aria-label="Spotify listening recap">
    <p className="eyebrow">OWNER SETUP / SPOTIFY</p><h2>Your music, wrapped.</h2>
    <p>A Wrapped-inspired look at your top artists and tracks, straight from Spotify.</p>
    <p className="muted">This is a personal listening snapshot, not Spotify’s official annual Wrapped. No listening minutes or play counts are estimated.</p>
    {!connected?<form onSubmit={connect}><button className="action" type="submit">Connect my Spotify →</button>
      <details><summary>Connection help</summary><p>Sign in only on Spotify’s own website. Your account must be allowed by this personal app.</p><p>App owner: the <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noopener noreferrer">Spotify dashboard</a> must include this exact Redirect URI: <code>{spotifyRedirect()}</code>.</p></details></form>:<><label className="recap-range">Time range<select aria-label="Time range" value={range} onChange={e=>setRange(e.target.value)}><option value="short_term">Last 4 weeks</option><option value="medium_term">Last 6 months</option><option value="long_term">About 1 year</option></select></label><div className="recap-actions"><button onClick={()=>refresh()} disabled={loading}>Refresh recap</button><button onClick={disconnect}>Disconnect</button></div></>}
    {loading&&<p role="status">Loading your Spotify recap…</p>}{error&&<p role="alert">{error}</p>}
    {data&&<div className="spotify-recap-grid"><SpotifyList title="Top 5 tracks" items={data.tracks}/><SpotifyList title="Top 5 artists" items={data.artists}/></div>}
    {connected&&<button className="action" disabled={loading} onClick={exportRecap}>Download recap for publishing</button>}
    <p className="muted">Download your verified recap and send the JSON file to update the public showcase. The export contains track/artist names and Spotify links, never account tokens. Visitors never need to connect.</p>
    <button className="detail-back" onClick={()=>{disconnectSpotify();sessionStorage.removeItem('phantom-owner-setup');location.replace(location.origin+'/#soundtrack');}}>Exit setup → Public music page</button>
    <small>Your connection and listening data stay in this browser session; they are not published to other visitors. Disconnect or reload to clear the session. <a href="https://www.spotify.com/account/apps/" target="_blank" rel="noopener noreferrer">Manage Spotify permissions ↗</a></small>
  </section>;
}
