import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {database} from './local-db.mjs';
import {makeApi} from '../server/api.mjs';
const archive=JSON.parse(readFileSync('data/archive.json','utf8'));
const handle=makeApi(archive),db=database(':memory:');
const request=(path,opts)=>handle(new Request('https://example.org/api/'+path,opts),db);
test('82 games, correct finals averages and no duplicate player-game pairs',()=>{
 const games=new Set();for(const p of archive.players){const seen=new Set();for(const g of p.logs){assert(!seen.has(g.game));seen.add(g.game);games.add(g.game);for(const k of ['pts','ast','reb'])assert(Number.isInteger(g[k])&&g[k]>=0)}}
 assert.equal(games.size,82);
 const finals=archive.players.find(p=>p.id==='3917376').logs.filter(g=>g.opp==='DAL');assert.equal(finals.length,5);
 assert.deepEqual(['pts','reb','ast'].map(k=>finals.reduce((a,g)=>a+g[k],0)/5),[20.8,5.4,5]);
});
test('comparisons persist, deduplicate, reject invalid data and support cross-origin access',async()=>{
 const pair={first:'3945274',second:'4065648',window:5};
 const save=b=>request('comparaciones',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});
 const a=await (await save(pair)).json(),b=await(await save(pair)).json();assert.equal(a.code,b.code);assert.match(a.code,/^[A-Z2-9]{8}$/);
 const response=await request('comparaciones/'+a.code);assert.equal(response.headers.get('access-control-allow-origin'),'*');assert.deepEqual(await response.json(),{code:a.code,...pair});
 assert.equal((await save({...pair,second:pair.first})).status,400);assert.equal((await request('comparaciones/AAAAAAAA')).status,404);
});
