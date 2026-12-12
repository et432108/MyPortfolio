import { useState } from 'react';
import { anime, games, categories, playlistGroups } from '../lib/collections.js';
import { tracksFor, youtubeTracks } from '../lib/youtube-catalog.js';
import {SpotifyRecap} from './SpotifyRecap.jsx';

function CollectionRecap({onPlaylist}) {
  const [slide,setSlide]=useState(0);
  const featured=[{label:'YOUR COLLECTION, REMIXED',title:'Phantom Frequencies',copy:`${youtubeTracks.length} official uploads across ${new Set(youtubeTracks.map(t=>t.group)).size} anime and game collections.`,group:'all'},
    {label:'ANIME SPOTLIGHT / YOUR #1',title:anime[0].title,copy:'From your Watchlist favorites to the sound of Golden Wind.',group:anime[0].id},
    {label:'GAMING SPOTLIGHT / YOUR #1',title:games[0].title,copy:'League of Legends. Grandmaster. Jungle.',group:games[0].id},
    {label:'THE SOUND OF THE METAVERSE',title:'Persona 5 Royal',copy:'Take Over by Lyn leads this collection’s opening queue.',group:'persona'}];
  const item=featured[slide];
  return <section className="collection-recap" aria-label="Wrapped-style collection recap">
    <p className="eyebrow">COLLECTION RECAP / {slide+1} OF {featured.length}</p>
    <div aria-live="polite" aria-atomic="true"><p className="recap-label">{item.label}</p><h2>{item.title}</h2><p>{item.copy}</p></div>
    <div className="recap-actions"><button className="action" onClick={()=>onPlaylist(item.group)}>Play this collection →</button><button aria-label="Previous recap card" onClick={()=>setSlide((slide+featured.length-1)%featured.length)}>←</button><button aria-label="Next recap card" onClick={()=>setSlide((slide+1)%featured.length)}>→</button></div>
    <small>Inspired by Wrapped. Based on your selected favorites and this site’s starter catalog, not Spotify listening history.</small>
  </section>;
}

export function TopFive({initialCategory='anime',onPlaylist}){
  const [category,setCategory]=useState(initialCategory);
  function choose(value){setCategory(value);history.replaceState(null,'',location.pathname+location.search+'#top-five/'+value);}
  return <><p className="eyebrow">PERSONAL FAVORITES</p><h1 id="panel-title">My Top 5</h1>
    <div className="filters" role="group" aria-label="Top five category">{['anime','gaming'].map(value=><button className="filter" aria-pressed={category===value} key={value} onClick={()=>choose(value)}>Top 5 {value==='anime'?'Anime':'Gaming'}</button>)}</div>
    <RankedCollection type={category==='anime'?'anime':'games'} onPlaylist={onPlaylist}/></>;
}
export function RankedCollection({type,onPlaylist}) {
  const watch=type==='anime',items=watch?anime:games;
  return <><h2 className="section-heading">{watch?'Top 5 Anime':'Top 5 Gaming'}</h2>
    <p className="lede">{watch?'My five favorite anime, ranked from #1 to #5.':'The games at the top of my list.'}</p>
    <ol className="ranked-collection">{items.map((item,index)=><li key={item.id} className="collection-card">
      <div className="collection-art"><img src={`assets/collections/${item.id}.webp`} alt={`${item.title} official artwork`} width="640" height="360" loading="lazy" decoding="async"/><span className="collection-rank" aria-label={`Rank ${index+1}`}>{String(index+1).padStart(2,'0')}</span></div>
      <div className="collection-copy"><h2>{item.title}</h2>{item.genre&&<p className="collection-meta">{item.genre} / {item.developer}</p>}
        {item.achievement&&<p className="rank-badge">{item.achievement}</p>}<p>{item.description}</p>
        {item.scope&&<p className="collection-scope">{item.scope}</p>}
        <div className="collection-actions"><button className="action" onClick={()=>onPlaylist(item.id)}>{watch?'Music playlist':'Soundtrack'} →</button><a href={item.source} target="_blank" rel="noopener noreferrer">Official site ↗</a></div>
      </div>
    </li>)}</ol><p className="muted collection-credit">Official promotional artwork belongs to its respective publishers and rights holders.</p></>;
}

export function Soundtrack({onPlaylist,active}) {
  const [category,setCategory]=useState('ALL TRACKS');
  const groups=playlistGroups.filter(group=>category==='ALL TRACKS'||group.category===category||(category==='GAMING'&&group.category==='PERSONA'));
  return <><p className="eyebrow">PHANTOM FREQUENCIES</p><h1 id="panel-title">Soundtrack</h1><p className="lede">Anime themes. Game scores. The sound of the Metaverse.</p>
    <SpotifyRecap/>
    <details className="collection-recap-details"><summary>Explore the soundtrack collection</summary><CollectionRecap onPlaylist={onPlaylist}/></details>
    <div className="filters" role="group" aria-label="Music categories">{categories.map(name=><button key={name} className="filter" aria-pressed={category===name} onClick={()=>setCategory(name)}>{name}</button>)}</div>
    <div className="soundtrack-list">{groups.map(group=><button key={group.id} className="soundtrack-row" aria-pressed={active===group.id} onClick={()=>onPlaylist(group.id)}><span className="soundtrack-symbol" aria-hidden="true">♪</span><span><strong>{group.title}</strong><small>{tracksFor(group.id).length?`${tracksFor(group.id).length} official YouTube uploads`:'No official upload confirmed yet'}</small></span><span aria-hidden="true">↗</span></button>)}</div>
    <p className="muted">A starter selection of official soundtrack uploads, not the complete OST collections. Music stays in the YouTube player while you explore—no Spotify account required. If playback is blocked, press Play or open YouTube.</p>
  </>;
}
