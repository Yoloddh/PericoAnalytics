import test from 'node:test';
import assert from 'node:assert/strict';
import {createClient} from '@libsql/client';
import {init,handle} from '../server/service.mjs';
test('loads 2026–27, saves a frozen pair, and retrieves the 2024 example',async()=>{
 const client=createClient({url:'file::memory:'});
 try{
  const db=await init(client);
  const api=(path,opts={})=>handle(new Request('https://example.org/api/v2/'+path,opts),db,[Date.parse('2026-12-08T17:00Z'),async()=>({events:[]})]);
  const s=await(await api('temporada')).json();assert.equal(s.latest,'2026-12-07');assert.equal(s.games,340);assert.equal(s.players.length,492);
  const first=s.players[0].id,second=s.players[1].id;
  const snap=await(await api('comparaciones',{method:'POST',body:JSON.stringify({first,second,window:5})})).json();
  assert.equal(snap.season,s.season);assert.deepEqual(await(await api('comparaciones/'+snap.code)).json(),snap);
  assert.equal((await(await api('comparaciones/GUSWG7WH')).json()).season,'Playoffs 2024');
 }finally{client.close()}
});
