import http from 'node:http';
import {mkdirSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {createClient} from '@libsql/client';
import {init,handle} from '../server/service.mjs';
import './build.mjs';
mkdirSync('.cache',{recursive:true});
const db=await init(createClient({url:'file:.cache/perico.sqlite'}));
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname.startsWith('/api/')){
   const chunks=[];for await(const part of req)chunks.push(part);
   const opts={method:req.method,headers:req.headers};if(chunks.length)opts.body=Buffer.concat(chunks);
   const r=await handle(new Request(url,opts),db);res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));return;
  }
  const file=url.pathname==='/'?'index.html':url.pathname.slice(1);
  if(!/^(?:index\.html|app\.(?:js|css)|media\/[\w.-]+)$/.test(file)){res.writeHead(404);res.end();return}
  const bytes=await readFile('bundle/client/'+file);res.writeHead(200,{'Content-Type':types[extname(file)]||'text/plain'});res.end(bytes);
 }catch{res.writeHead(500);res.end('Servicio no disponible')}
}).listen(5173,'127.0.0.1',()=>console.log('http://localhost:5173'));
