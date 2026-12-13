import {useEffect,useRef,useState} from 'react';
import {connectSpotify,disconnectSpotify,spotifyConnected,spotifyReady,spotifyRedirect,spotifyTop,ownerSetup} from '../lib/spotify-account.js';
import {spotifyClientId} from '../lib/spotify-config.js';
import showcase from '../lib/spotify-showcase.json';

function Cover({item,size}){
  const src=item.cover||item.album?.images?.[0]?.url;
  const [failed,setFailed]=useState(null);
  if(!src||src===failed)return null;
  return <img className="track-cover" src={src} alt="" width={size} height={size} decoding="async" onError={()=>setFailed(src)}/>;
}

function SpotifyList({title,items}){
  return <section><h3>{title}</h3>{!items.length?<p>Spotify has no results for this time range yet.</p>:<ol className="spotify-top-list">{items.map((item,index)=>{
    const url=item.external_urls?.spotify,link=typeof url==='string'&&url.startsWith('https://open.spotify.com/')?url:null;
    return <li key={item.id||index}><strong>{String(index+1).padStart(2,'0')}</strong><Cover item={item} size={48}/><span>{link?<a href={link} target="_blank" rel="noopener noreferrer">{item.name} ↗</a>:item.name}{item.artists&&<small>{item.artists.map(a=>a.name).join(', ')}</small>}</span></li>;
  })}</ol>}</section>;
}
export function SpotifyRecap(){
  return ownerSetup()?<SpotifyOwnerSetup/>:<PublicSpotifyRecap/>;
}
function useTracker(key,interval){
  const [result,setResult]=useState(null);
  useEffect(()=>{
    let alive=true,timer,controller;
    async function update(){
      clearTimeout(timer);
      controller?.abort();
      if(document.hidden)return;
      const request=controller=new AbortController();
      try{
        const response=await fetch('/api/spotify?range='+key,{signal:AbortSignal.any([request.signal,AbortSignal.timeout(15000)])});
        const data=response.ok?await response.json():null;
        if(alive&&!request.signal.aborted)setResult(data?.available?{key,...data}:null);
      }catch{if(alive&&!request.signal.aborted)setResult(null);}
      finally{if(alive&&!request.signal.aborted)timer=setTimeout(update,interval);}
    }
    update();document.addEventListener('visibilitychange',update);
    return()=>{alive=false;controller?.abort();clearTimeout(timer);document.removeEventListener('visibilitychange',update);};
  },[key,interval]);
  return result?.key===key?result:null;
}
function PublicSpotifyRecap(){
  const [range,setRange]=useState('medium_term'),[slide,setSlide]=useState(0);
  const start=useRef(null),now=useTracker('now',30000),ranking=useTracker(range,3600000);
  const data=ranking||showcase.ranges[range];
  const track=now?.track,featured=track||data?.tracks[0];
  const move=step=>setSlide(n=>(n+step+3)%3);
  return <section className="spotify-recap listening-story" aria-label="Ethan’s Spotify recap">
    <p className="eyebrow">ETHAN’S SPOTIFY / ON REPEAT</p>
    <div className="filters" role="group" aria-label="Listening time range">{[['short_term','4 weeks'],['medium_term','6 months'],['long_term','About 1 year']].map(([value,label])=><button className="filter" key={value} aria-pressed={range===value} onClick={()=>setRange(value)}>{label}</button>)}</div>
    <div className="story-nav"><button aria-label="Previous listening card" onClick={()=>move(-1)}>←</button>
      {['Highlight','Tracks','Artists'].map((label,i)=><button key={label} aria-pressed={slide===i} onClick={()=>setSlide(i)}>{label}</button>)}
      <button aria-label="Next listening card" onClick={()=>move(1)}>→</button></div>
    <div className="story-page" data-page={slide} key={slide} aria-live="polite"
      onTouchStart={e=>start.current=e.touches[0]}
      onTouchEnd={e=>{if(!start.current)return;const end=e.changedTouches[0],dx=end.clientX-start.current.clientX;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(end.clientY-start.current.clientY))move(dx<0?1:-1);start.current=null;}}>
      {slide===0?<><p className="story-label">{track?'● NOW PLAYING':now?'NOT PLAYING · TOP TRACK':'TOP TRACK'}</p>
      {featured?<><Cover item={featured} size={124}/><h2>{featured.name}</h2><p>{featured.artists.map(a=>a.name).join(', ')}</p><a href={featured.external_urls.spotify} target="_blank" rel="noopener noreferrer">Open in Spotify ↗</a></>:<h2>No tracks yet</h2>}</>:
      <SpotifyList title={slide===1?'Top 5 tracks':'Top 5 artists'} items={(slide===1?data?.tracks:data?.artists)||[]}/>}
    </div>
    <small>{slide===0&&track?'Playback checked '+new Date(now.checkedAt).toLocaleTimeString():(ranking?'Rankings refreshed ':'Saved rankings · ')+new Date(ranking?.checkedAt||showcase.generatedAt).toLocaleDateString('en-US')}</small>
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
  return <section className="spotify-recap" aria-label="Spotify listening recap">
    <p className="eyebrow">OWNER SETUP / SPOTIFY</p><h2>Your music, wrapped.</h2>
    <p>A Wrapped-inspired look at your top artists and tracks, straight from Spotify.</p>
    <p className="muted">This is a personal listening snapshot, not Spotify’s official annual Wrapped. No listening minutes or play counts are estimated.</p>
    {!connected?<form onSubmit={connect}><button className="action" type="submit">Connect my Spotify →</button>
      <details><summary>Connection help</summary><p>Sign in only on Spotify’s own website. Your account must be allowed by this personal app.</p><p>App owner: the <a href="https://developer.spotify.com/dashboard" target="_blank" rel="noopener noreferrer">Spotify dashboard</a> must include this exact Redirect URI: <code>{spotifyRedirect()}</code>.</p></details></form>:<><label className="recap-range">Time range<select aria-label="Time range" value={range} onChange={e=>setRange(e.target.value)}><option value="short_term">Last 4 weeks</option><option value="medium_term">Last 6 months</option><option value="long_term">About 1 year</option></select></label><div className="recap-actions"><button onClick={()=>refresh()} disabled={loading}>Refresh recap</button><button onClick={disconnect}>Disconnect</button></div></>}
    {loading&&<p role="status">Loading your Spotify recap…</p>}{error&&<p role="alert">{error}</p>}
    {data&&<div className="spotify-recap-grid"><SpotifyList title="Top 5 tracks" items={data.tracks}/><SpotifyList title="Top 5 artists" items={data.artists}/></div>}

    <p className="muted">This setup view previews your connected account. The public page displays the imported recap without asking visitors to sign in.</p>
    <button className="detail-back" onClick={()=>{disconnectSpotify();sessionStorage.removeItem('phantom-owner-setup');location.replace(location.origin+'/#soundtrack');}}>Exit setup → Public music page</button>
    <small>Your connection and listening data stay in this browser session; they are not published to other visitors. Disconnect or reload to clear the session. <a href="https://www.spotify.com/account/apps/" target="_blank" rel="noopener noreferrer">Manage Spotify permissions ↗</a></small>
  </section>;
}

