import assert from 'node:assert/strict';
import tracker from '../api/spotify.js';
import {test} from 'node:test';
test('tracker limits data, caches, refreshes and handles silence and rate limits',async()=>{
  delete process.env.SPOTIFY_REFRESH_TOKEN;
  delete process.env.LOCAL_TRACKER;
  async function query(key){
    let body,status=200;
    await tracker({method:'GET',url:'/api/spotify?range='+key},{setHeader(){},writeHead(n){status=n;return this;},end(s){body=s;}});
    assert(!body?.includes('private'));
    return body?JSON.parse(body):status;
  }
  assert.deepEqual(await query('now'),{available:false});
  assert.equal(await query('anything'),400);
  process.env.SPOTIFY_REFRESH_TOKEN='private';
  let tokens=0,calls=0,mode='playing';
  global.fetch=async(url,options)=>{
    if(url.includes('api/token')){
      tokens++;
      assert.equal(options.body.get('refresh_token'),tokens===2?'private-rotated':process.env.SPOTIFY_REFRESH_TOKEN);
      return Response.json({access_token:'private-access',expires_in:3600,refresh_token:'private-rotated'});
    }
    calls++;
    if(calls===1)return new Response(null,{status:401});
    if(mode==='silent')return new Response(null,{status:204});
    if(mode==='limited')return new Response(null,{status:429,headers:{'Retry-After':'60'}});
    const type=url.includes('top/artists')?'artist':'track';
    const item={id:'x',type,name:'Fixture',artists:[{name:'Artist'}],external_urls:{spotify:'https://open.spotify.com/'+type+'/x'},device:'private'};
    return Response.json({item,items:[item],is_playing:true,currently_playing_type:'track',context:'private'});
  };
  const [a,b]=await Promise.all([query('now'),query('now')]);
  assert.equal(a.track.name,'Fixture');assert.deepEqual(a,b);assert.equal(tokens,2);assert.equal(calls,2);
  assert.deepEqual(await query('now'),a);assert.equal(calls,2);
  assert.equal((await query('medium_term')).artists.length,1);
  process.env.SPOTIFY_REFRESH_TOKEN='private2';mode='silent';
  assert.equal((await query('now')).track,null);
  mode='limited';assert.equal((await query('short_term')).available,false);
  const before=calls;assert.equal((await query('long_term')).available,false);assert.equal(calls,before);
});
