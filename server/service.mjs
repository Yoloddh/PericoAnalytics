import {readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {makeApi} from './api.mjs';
import {season} from './season.mjs';
const read=name=>JSON.parse(readFileSync(new URL('../data/'+name+'.json',import.meta.url),'utf8'));
const seed=read('regular'),archive=read('archive'),legacy=makeApi(archive);
const json=(v,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store'}});
export async function init(db){
 for(const name of ['0000_comparisons','0001_season']){
  const sql=readFileSync(new URL('../drizzle/'+name+'.sql',import.meta.url),'utf8').replace(/CREATE TABLE (?!IF NOT EXISTS)/g,'CREATE TABLE IF NOT EXISTS ');
  await db.executeMultiple(sql);
 }
 await db.execute("INSERT OR IGNORE INTO comparisons VALUES('GUSWG7WH','3945274','4065648',5)");
 return db;
}
export async function handle(req,db,options=[]){
 const path=new URL(req.url).pathname;
 const load=()=>season(seed,db,...options);
 if(path==='/api/v2/temporada'&&req.method==='GET')return json(await load());
 const adapter={prepare(sql){return {bind(...args){const exec=()=>db.execute({sql,args});return {run:exec,first:async()=>(await exec()).rows[0]}}}}};
 if(!path.startsWith('/api/v2/'))return legacy(req,adapter);
 if(path==='/api/v2/comparaciones'&&req.method==='POST'){
  let b;try{b=await req.json()}catch{return json({},400)}
  if(!b||!b.first||b.first===b.second||![0,5,10,20].includes(b.window))return json({},400);
  const s=await load(),players=[b.first,b.second].map(id=>s.players.find(p=>p.id===id));
  if(players.some(p=>!p))return json({},400);
  const payload=JSON.stringify({first:b.first,second:b.second,window:b.window,season:s.season,latest:s.latest,players:players.map(p=>({...p,logs:b.window?p.logs.slice(-b.window):p.logs}))});
  for(let i=0;i<3;i++){
   const code='0'+randomBytes(5).toString('hex').toUpperCase().slice(0,7);
   await db.execute({sql:'INSERT OR IGNORE INTO saved_pairs VALUES(?,?)',args:[code,payload]});
   const row=(await db.execute({sql:'SELECT code FROM saved_pairs WHERE payload=?',args:[payload]})).rows[0];
   if(row)return json({...JSON.parse(payload),code:row.code});
  }return json({},503);
 }
 if(/^\/api\/v2\/comparaciones\/[A-Z0-9]{8}$/.test(path)&&req.method==='GET'){
  const code=path.split('/').pop();
  if(code.startsWith('0')){
   const row=(await db.execute({sql:'SELECT payload FROM saved_pairs WHERE code=?',args:[code]})).rows[0];return row?json({...JSON.parse(row.payload),code}):json({},404);
  }
  const res=await legacy(new Request('https://local/api/comparaciones/'+code),adapter);
  if(!res.ok)return res;const old=await res.json();return json({...old,season:archive.season,latest:'2024-06-17',players:[old.first,old.second].map(id=>archive.players.find(p=>p.id===id))});
 }return json({},404);
}
