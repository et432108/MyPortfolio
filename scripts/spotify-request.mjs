// Local maintenance client. Reads only a loopback capability, never an OAuth token.
import { readFile } from 'node:fs/promises';
export async function spotify(path, method='GET', body) {
  const key=await readFile(new URL('../.tool-cache/spotify-setup-key',import.meta.url),'utf8');
  const response=await fetch('http://127.0.0.1:4381/api',{method:'POST',headers:{'Content-Type':'application/json','X-Setup-Key':key},body:JSON.stringify({path,method,body}),signal:AbortSignal.timeout(40000)});
  if(!response.ok)throw Error(`Spotify setup request failed (${response.status}). ${response.status===429?'Wait '+response.headers.get('retry-after')+' seconds before retrying.':'Check authorization and app access.'}`);
  const text=await response.text();return text?JSON.parse(text):null;
}
if(process.argv[1]&&new URL(import.meta.url).pathname.replace(/^\//,'').toLowerCase()===process.argv[1].replaceAll('\\','/').toLowerCase()){
  const [command,...words]=process.argv.slice(2);
  if(command!=='search')throw Error('Usage: node scripts/spotify-request.mjs search <query>');
  const result=await spotify('/search?'+new URLSearchParams({q:words.join(' '),type:'track,album',limit:'10'}));
  console.log(JSON.stringify(result,null,2));
}
