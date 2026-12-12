// Run only after the recording-level audit is complete. No fuzzy matching/imports.
// Input: provenance/spotify-verified-tracks.json {tracks:[{uri,groups,source,originalArtistConfirmed,fullLengthConfirmed}]}
import {readFile,writeFile} from 'node:fs/promises';
import {spotify} from './spotify-request.mjs';
import {playlistGroups} from '../src/lib/collections.js';
const file=name=>new URL('../'+name,import.meta.url);
const read=async name=>JSON.parse(await readFile(file(name),'utf8'));
const save=async(name,value)=>writeFile(file(name),JSON.stringify(value,null,2)+'\n');
if(!process.argv.includes('--create'))throw Error('Explicit --create required; first complete the track audit.');
const input=await read('provenance/spotify-verified-tracks.json');
if(!input.auditComplete||!input.tracks?.length)throw Error('A completed, nonempty recording audit is required.');
const tracks=[],seen=new Map();
for(const row of input.tracks){
  if(!/^spotify:track:[a-zA-Z0-9]{22}$/.test(row.uri)||!row.originalArtistConfirmed||!row.fullLengthConfirmed||!row.source||!Array.isArray(row.groups)||!row.groups.length||row.groups.some(id=>!playlistGroups.some(g=>g.id===id&&id!=='all')))throw Error('Track audit contains incomplete or invalid records.');
  const track=await spotify('/tracks/'+row.uri.split(':')[2]);
  if(track.is_playable===false||track.restrictions||track.is_local)throw Error(`Unavailable recording: ${row.uri}. Document and exclude it before continuing.`);
  const identity=track.external_ids?.isrc||track.uri;
  if(seen.has(identity)){const existing=seen.get(identity);existing.groups=[...new Set([...existing.groups,...row.groups])];continue;}
  const record={uri:track.uri,title:track.name,artists:track.artists.map(a=>a.name),isrc:track.external_ids?.isrc||null,groups:row.groups,source:row.source,verifiedAt:new Date().toISOString()};
  tracks.push(record);seen.set(identity,record);
}
let checkpoint={};try{checkpoint=await read('provenance/spotify-created-playlists.json');}catch(e){if(e.code!=='ENOENT')throw e;}
const playlists={};
for(const group of playlistGroups){
  const uris=tracks.filter(t=>group.id==='all'||t.groups.includes(group.id)).map(t=>t.uri);
  if(!uris.length)continue; // No empty or fake playlist for an unavailable soundtrack.
  let entry=checkpoint[group.id];
  if(!entry){
    const created=await spotify('/me/playlists','POST',{name:group.id==='all'?'Phantom Frequencies':`Phantom Frequencies — ${group.title}`,public:true,description:'Official recordings selected for Ethan Pacheco’s portfolio. Availability varies by region.'});
    entry={id:created.id,uri:created.uri,url:created.external_urls.spotify};checkpoint[group.id]=entry;
    await save('provenance/spotify-created-playlists.json',checkpoint);
  }
  const existing=[];let next=`/playlists/${entry.id}/items?limit=100`;
  while(next){const data=await spotify(next);existing.push(...data.items.map(item=>(item.item||item.track)?.uri).filter(Boolean));next=data.next?data.next.replace('https://api.spotify.com/v1',''):null;}
  const missing=uris.filter(uri=>!existing.includes(uri));
  for(let i=0;i<missing.length;i+=100)await spotify(`/playlists/${entry.id}/items`,'POST',{uris:missing.slice(i,i+100)});
  playlists[group.id]=entry;
}
await save('src/lib/spotify-catalog.json',{updated:new Date().toISOString(),status:'verified',playlists,tracks});
console.log(`Saved ${Object.keys(playlists).length} public playlist links and ${tracks.length} verified recordings. Build locally; deployment still needs approval.`);
