import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {playlistGroups} from '../lib/collections.js';
import {tracksFor,youtubeTracks,youtubeURL} from '../lib/youtube-catalog.js';

let apiTask;
function youtubeAPI(){
  if(window.YT?.Player)return Promise.resolve(window.YT);
  if(apiTask)return apiTask;
  apiTask=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    const timer=setTimeout(fail,12000);
    function fail(){clearTimeout(timer);script.remove();apiTask=null;reject(Error('YouTube unavailable'));}
    window.onYouTubeIframeAPIReady=()=>{clearTimeout(timer);resolve(window.YT);};
    script.src='https://www.youtube.com/iframe_api';script.async=true;script.onerror=fail;document.head.append(script);
  });
  return apiTask;
}

export function YouTubePlayer({active,expanded,onExpanded,onSelect,available}){
  const dock=useRef(null);
  const host=useRef(null),instanceRef=useRef(null),player=useRef(null),alive=useRef(true),connecting=useRef(false),generation=useRef(0),timer=useRef(null),loaded=useRef('');
  const queue=tracksFor(active),queueKey=queue.map(t=>t.id).join(',');
  const latest=useRef(queue);latest.current=queue;
  const [state,setState]=useState('idle'),[playing,setPlaying]=useState(false),[current,setCurrent]=useState(null),[volume,setVolume]=useState(35),[attempt,setAttempt]=useState(0);
  const volumeRef=useRef(volume);volumeRef.current=volume;
  const group=playlistGroups.find(g=>g.id===active);
  useEffect(()=>{
    if(state!=='blocked')return;
    const start=()=>player.current?.playVideo();
    document.addEventListener('click',start,{once:true});
    return()=>document.removeEventListener('click',start);
  },[state]);
  function loadQueue(value){
    const tracks=latest.current,key=tracks.map(t=>t.id).join(',');
    if(!tracks.length){loaded.current='';setPlaying(false);setCurrent(null);setState('idle');value.stopVideo();return;}
    if(key===loaded.current)return;
    loaded.current=key;setPlaying(false);setCurrent(tracks[0]||null);
    setState('ready');value.loadPlaylist(tracks.map(t=>t.id),0,0);value.setLoop(true);
  }
  useEffect(()=>{
    document.body.classList.toggle('music-active',!!active&&available);
    document.body.classList.toggle('music-expanded',!!active&&available&&expanded);
    return()=>{document.body.classList.remove('music-active','music-expanded');};
  },[active,available,expanded]);
  useLayoutEffect(()=>{
    if(!active||!available)return;
    function reserveSpace(){
      const height=Math.ceil(dock.current.getBoundingClientRect().height)+24;
      document.documentElement.style.setProperty('--music-reserve',`${height}px`);
      window.dispatchEvent(new Event('resize'));
    }
    reserveSpace();
    const observer=new ResizeObserver(reserveSpace);observer.observe(dock.current);
    return()=>{observer.disconnect();document.documentElement.style.removeProperty('--music-reserve');window.dispatchEvent(new Event('resize'));};
  },[active,available]);
  useEffect(()=>{
    if(player.current){loadQueue(player.current);return;}
    if(!queueKey||!available||connecting.current)return;
    connecting.current=true;setState('loading');
    const version=++generation.current,valid=()=>alive.current&&version===generation.current;
    youtubeAPI().then(YT=>{
      if(!valid())return;
      const target=document.createElement('div');host.current.replaceChildren(target);
      timer.current=setTimeout(()=>{if(valid())setState('error');},15000);
      const instance=new YT.Player(target,{
        width:'100%',height:203,
        playerVars:{autoplay:0,controls:1,playsinline:1,origin:location.origin,rel:0},
        events:{
          onReady:event=>{
            if(!valid()){event.target.destroy();return;}
            clearTimeout(timer.current);connecting.current=false;player.current=event.target;
            const iframe=event.target.getIframe();iframe.title='Phantom Frequencies YouTube music player';iframe.setAttribute('allow','autoplay; encrypted-media; fullscreen; picture-in-picture');
            event.target.setVolume(volumeRef.current);loadQueue(event.target);
          },
          onStateChange:event=>{
            if(!valid())return;
            setPlaying(event.data===1);
            if(event.data===1||event.data===2){setState('ready');const id=event.target.getVideoData()?.video_id;setCurrent(youtubeTracks.find(t=>t.id===id)||latest.current[event.target.getPlaylistIndex()]||null);}
          },
          onAutoplayBlocked:()=>{if(valid()){setPlaying(false);setState('blocked');}},
          onError:()=>{if(valid()){clearTimeout(timer.current);setPlaying(false);setState('error');}},
        },
      });
      // Keep the instance for teardown even if its ready event never arrives.
      instanceRef.current=instance;
    }).catch(()=>{if(valid()){connecting.current=false;setState('error');}});
  },[queueKey,available,attempt]);
  useEffect(()=>()=>{alive.current=false;generation.current++;clearTimeout(timer.current);instanceRef.current?.destroy();},[]);
  function retry(){generation.current++;clearTimeout(timer.current);instanceRef.current?.destroy();instanceRef.current=null;player.current=null;connecting.current=false;loaded.current='';setAttempt(n=>n+1);}
  function toggle(){if(!player.current)return;if(playing)player.current.pauseVideo();else player.current.playVideo();}
  if(!active||!available)return null;
  return <aside ref={dock} className={`music-dock youtube-dock ${expanded?'is-expanded':'is-minimized'}`} aria-label="Persistent music player">
    <div className="music-bar"><button className="music-expand" aria-expanded={expanded} aria-controls="music-details" onClick={()=>onExpanded(!expanded)}><span aria-hidden="true">♪</span><span>PHANTOM FREQUENCIES<small>{current?.title||group?.title}</small></span><span aria-hidden="true">{expanded?'−':'+'}</span></button>
      <label className="music-volume">Volume<input aria-label="Music volume" type="range" min="0" max="100" value={volume} onChange={e=>{const value=Number(e.target.value);setVolume(value);player.current?.setVolume(value);}}/></label>
      {!!queue.length&&<button className="music-play" disabled={!player.current} onClick={toggle} aria-label={playing?'Pause music':'Play music'}>{playing?'Ⅱ':'▶'}</button>}</div>
    {/* YouTube video remains visible even in compact mode; never an audio-only hidden embed. */}
    <div ref={host} className="youtube-host" hidden={!queue.length}/>
    {state==='loading'&&<p className="music-message" role="status">Connecting to YouTube…</p>}
    {state==='blocked'&&<p className="music-message" role="status">Press Play to start music.</p>}
    {state==='error'&&<p className="music-message" role="status">This video couldn’t play here. Try another track, <button onClick={retry}>Retry</button>, or open YouTube.</p>}
    {!queue.length&&<p className="music-message" role="status">No official soundtrack upload confirmed for this title yet.</p>}
    <div id="music-details" className="music-details" inert={!expanded} aria-hidden={!expanded}>
      <label className="music-select">Collection<select value={active} onChange={e=>onSelect(e.target.value)}>{playlistGroups.map(g=><option key={g.id} value={g.id}>{g.title}</option>)}</select></label>
      <div className="youtube-controls"><button disabled={!player.current||queue.length<2} onClick={()=>{setState('ready');player.current.previousVideo();}}>Previous</button><button disabled={!player.current||queue.length<2} onClick={()=>{setState('ready');player.current.nextVideo();}}>Next</button></div>
      {!!queue.length&&<ol className="youtube-tracks">{queue.map((track,index)=><li key={track.id}><button aria-current={current?.id===track.id?'true':undefined} disabled={!player.current} onClick={()=>{setCurrent(track);setState('ready');player.current.playVideoAt(index);}}>{track.title}<small>{track.artist}</small></button></li>)}</ol>}
    </div>
    {!!queue.length&&<a className="spotify-fallback" href={youtubeURL(current?.id||queue[0].id)} target="_blank" rel="noopener noreferrer">Open in YouTube ↗</a>}
  </aside>;
}
