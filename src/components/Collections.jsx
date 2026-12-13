import { useState } from 'react';
import { anime, games } from '../lib/collections.js';
import {SpotifyRecap} from './SpotifyRecap.jsx';

export function TopFive({initialCategory='anime'}){
  const [category,setCategory]=useState(initialCategory);
  function choose(value){setCategory(value);history.replaceState(null,'',location.pathname+location.search+'#top-five/'+value);}
  return <><h1 className="ranking-title" id="panel-title">My Top 5</h1>
    <div className="filters" role="group" aria-label="Top five category">{['anime','gaming'].map(value=><button className="filter" aria-pressed={category===value} key={value} onClick={()=>choose(value)}>{value==='anime'?'Anime':'Gaming'}</button>)}</div>
    <RankedCollection type={category==='anime'?'anime':'games'}/></>;
}
export function RankedCollection({type}) {
  const watch=type==='anime',items=watch?anime:games;
  return <><ol className="ranked-collection" aria-label={watch?"Top 5 Anime":"Top 5 Gaming"}>{items.map((item,index)=><li key={item.id} className="collection-card">
      <div className="collection-art"><img src={`assets/collections/${item.id}.webp`} alt={`${item.title} official artwork`} width="640" height="360" loading="lazy" decoding="async"/><span className="collection-rank" aria-label={`Rank ${index+1}`}>{String(index+1).padStart(2,'0')}</span></div>
      <div className="collection-copy"><h2>{item.title}</h2>{item.genre&&<p className="collection-meta">{item.genre} / {item.developer}</p>}
        {item.picks&&<dl className="personal-picks">{item.picks.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
        {item.achievement&&<p className="rank-badge">{item.achievement}</p>}
        {item.promotion&&<a className="promotion" href={item.promotion} target="_blank" rel="noopener noreferrer"><img src={item.promotion} alt="Kry0 #NA1 promoted to Grandmaster in League of Legends Ranked Solo/Duo. Open full screenshot." width="1239" height="698" decoding="async" loading="lazy"/></a>}
        {item.scope&&<details className="collection-scope"><summary>Series details</summary><p>{item.scope}</p></details>}
        <div className="collection-actions"><a href={item.source} target="_blank" rel="noopener noreferrer">Official site ↗</a></div>
      </div>
    </li>)}</ol><p className="muted collection-credit">Official promotional artwork belongs to its respective publishers and rights holders.</p></>;
}

export function Soundtrack() {
  return <><p className="eyebrow">All</p><h1 id="panel-title">My Music</h1>
    <SpotifyRecap/>
  </>;
}
