import { readdir, readFile, access } from 'node:fs/promises';
import { transform } from 'esbuild';
import assert from 'node:assert/strict';
import { sections } from '../src/sections.js';
import { anime,games,playlistGroups } from '../src/lib/collections.js';
import {youtubeTracks} from '../src/lib/youtube-catalog.js';
const root=new URL('../',import.meta.url);
let count=0;
async function check(directory){
  for(const item of await readdir(new URL(directory,root),{withFileTypes:true})){
    const file=directory+item.name;
    if(item.isDirectory())await check(file+'/');
    else if(/\.(?:jsx?|mjs)$/.test(file)){
      await transform(await readFile(new URL(file,root),'utf8'),{loader:file.endsWith('.jsx')?'jsx':'js',sourcefile:file,target:'es2022'});count++;
    }
  }
}
await check('src/');await check('scripts/');
assert.equal(new Set(sections.map(s=>s.slug)).size,sections.length,'Duplicate route');
assert.equal(anime.length,5);assert.equal(games.length,5);
assert.equal(new Set(youtubeTracks.map(t=>t.id)).size,youtubeTracks.length);
for(const track of youtubeTracks){assert.match(track.id,/^[\w-]{11}$/);assert(playlistGroups.some(g=>g.id===track.group));assert(track.title&&track.artist);}
for(const item of [...anime,...games])await access(new URL(`dist/assets/collections/${item.id}.webp`,root));
const catalog=JSON.parse(await readFile(new URL('src/lib/spotify-catalog.json',root),'utf8'));
for(const [id,record] of Object.entries(catalog.playlists)){
  assert(playlistGroups.some(g=>g.id===id),`Unknown playlist group ${id}`);
  assert.match(record.uri,/^spotify:playlist:[a-zA-Z0-9]{22}$/);
  assert.equal(record.url,`https://open.spotify.com/playlist/${record.uri.split(':')[2]}`);
}
assert.equal(new Set(catalog.tracks.map(t=>t.uri)).size,catalog.tracks.length,'Duplicate catalog recording');
console.log(`Validated syntax for ${count} modules, routes, official artwork files, and catalog link integrity.`);
console.log(`Active YouTube starter catalog: ${youtubeTracks.length} uploads. Legacy Spotify catalog is inactive.`);
