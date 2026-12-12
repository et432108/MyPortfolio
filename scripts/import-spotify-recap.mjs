// Import only an owner-reviewed export. Never accept or publish tokens/API keys.
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const input=process.argv[2];assert(input,'Usage: node scripts/import-spotify-recap.mjs path/to/ethan-spotify-recap.json');
const data=JSON.parse(await readFile(input,'utf8'));
assert.equal(data.version,1);assert(Number.isFinite(Date.parse(data.generatedAt)),'Invalid snapshot date');
const name=value=>{assert(typeof value==='string'&&value.length>0&&value.length<=500,'Invalid name');return value;};
function items(list,type){assert(Array.isArray(list)&&list.length<=5);return list.map(item=>{
  assert(typeof item.id==='string'&&/^[a-zA-Z0-9]{22}$/.test(item.id),'Invalid Spotify ID');
  const url=item.external_urls?.spotify;assert.equal(url,`https://open.spotify.com/${type}/${item.id}`,'Invalid Spotify link');
  const value={id:item.id,name:name(item.name),external_urls:{spotify:url}};
  if(type==='track'){assert(Array.isArray(item.artists));value.artists=item.artists.map(a=>({name:name(a.name)}));}
  return value;
});}
const ranges={};for(const key of ['short_term','medium_term','long_term']){assert(data.ranges?.[key]);ranges[key]={tracks:items(data.ranges[key].tracks,'track'),artists:items(data.ranges[key].artists,'artist')};}
await writeFile(new URL('../src/lib/spotify-showcase.json',import.meta.url),JSON.stringify({version:1,generatedAt:new Date(data.generatedAt).toISOString(),ranges},null,2)+'\n');
console.log('Imported verified-shape recap. Review the names and links, then rebuild before publishing. No account credentials imported.');
