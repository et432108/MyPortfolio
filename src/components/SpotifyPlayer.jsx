import { useEffect, useRef, useState } from 'react';
import { playlistGroups } from '../lib/collections.js';
import catalog from '../lib/spotify-catalog.json';

let apiTask;
export function spotifyAPI() {
  if(apiTask)return apiTask;
  apiTask=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    const timer=setTimeout(()=>fail(),12000);
    function fail(){clearTimeout(timer);script.remove();apiTask=null;reject(Error('Spotify could not load'));}
    window.onSpotifyIframeApiReady=api=>{clearTimeout(timer);resolve(api);};
    script.src='https://open.spotify.com/embed/iframe-api/v1';script.async=true;script.onerror=fail;document.head.append(script);
  });
  return apiTask;
}

export function SpotifyPlayer({active,expanded,onExpanded,onSelect,available}) {
  const host=useRef(null),controller=useRef(null),loaded=useRef(null),requested=useRef(null);
  const alive=useRef(true),connecting=useRef(false),connection=useRef(0),readyTimer=useRef(null);
  const [state,setState]=useState('idle'),[paused,setPaused]=useState(true),[attempt,setAttempt]=useState(0);
  const group=playlistGroups.find(item=>item.id===active),record=catalog.playlists[active];
  const uri=record?.uri;
  requested.current=uri;
  useEffect(()=>{
    document.body.classList.toggle('music-expanded',expanded&&!!active);
    return()=>document.body.classList.remove('music-expanded');
  },[expanded,active]);
  useEffect(()=>{
    if(!uri){controller.current?.pause();setPaused(true);return;}
    if(controller.current){
      if(loaded.current!==uri){controller.current.pause();controller.current.loadUri(uri);loaded.current=uri;setPaused(true);controller.current.play();}
      return;
    }
    if(connecting.current)return;
    connecting.current=true;
    const generation=++connection.current;
    const current=()=>alive.current&&generation===connection.current;
    setState('loading');
    spotifyAPI().then(api=>{
      if(!current())return;
      const target=document.createElement('div');host.current.replaceChildren(target);
      readyTimer.current=setTimeout(()=>{if(current())setState('error');},12000);
      const creatingUri=requested.current;
      api.createController(target,{uri:creatingUri,width:'100%',height:352},value=>{
        if(!current()){value.destroy();return;}
        connecting.current=false;
        controller.current=value;loaded.current=creatingUri;
        if(requested.current&&requested.current!==creatingUri){value.pause();value.loadUri(requested.current);loaded.current=requested.current;}
        if(!requested.current)value.pause();
        const iframe=host.current.querySelector('iframe');if(iframe)iframe.title='Phantom Frequencies Spotify music player';
        value.addListener('ready',()=>{
          clearTimeout(readyTimer.current);
          if(current()){setState('ready');if(requested.current)value.play();}
        });
        value.addListener('playback_update',event=>{if(current())setPaused(!!event.data.isPaused);});
      });
    }).catch(()=>{if(current()){connecting.current=false;setState('error');}});
  },[uri,attempt]);
  useEffect(()=>()=>{alive.current=false;connection.current++;clearTimeout(readyTimer.current);controller.current?.destroy();controller.current=null;},[]);
  if(!active||!available)return null;
  return <aside className={`music-dock ${expanded?'is-expanded':'is-minimized'}`} aria-label="Persistent music player">
    <div className="music-bar"><button className="music-expand" aria-expanded={expanded} aria-controls="music-details" onClick={()=>onExpanded(!expanded)}><span aria-hidden="true">♪</span> <span>PHANTOM FREQUENCIES<small>{group?.title}</small></span><span aria-hidden="true">{expanded?'−':'+'}</span></button>
      {uri&&state==='ready'&&<button className="music-play" onClick={()=>controller.current?.togglePlay()} aria-label={paused?'Play music':'Pause music'}>{paused?'▶':'Ⅱ'}</button>}</div>
    <div id="music-details" className="music-details" inert={!expanded} aria-hidden={!expanded}>
      <label className="music-select">Playlist<select value={active} onChange={e=>onSelect(e.target.value)}>{playlistGroups.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
      {!uri&&<p className="music-message" role="status">This playlist is being prepared. Come back soon.</p>}
      {uri&&state==='loading'&&<p className="music-message" role="status">Connecting to Spotify…</p>}
      {uri&&state==='error'&&<p className="music-message" role="status">Spotify couldn’t load. <button onClick={()=>{connection.current++;connecting.current=false;clearTimeout(readyTimer.current);controller.current?.destroy();controller.current=null;setAttempt(n=>n+1);}}>Retry</button> or use the link below.</p>}
      <div ref={host} className="spotify-host" hidden={!uri}/>
      {record?.url&&<a className="spotify-fallback" href={record.url} target="_blank" rel="noopener noreferrer">Open in Spotify ↗</a>}
      {uri&&<p className="music-help">Music continues in the background. If your browser blocks the start, press Play. Use your device or Spotify app for volume. Playback may be limited to previews.</p>}
    </div>
  </aside>;
}
