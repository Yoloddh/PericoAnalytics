import {createClient} from '@libsql/client/web';
import {init,handle} from '../server/service.mjs';
let connection;
export default async function handler(req,res){
 try{
  if(!connection)connection=init(createClient({url:process.env.TURSO_DATABASE_URL,authToken:process.env.TURSO_AUTH_TOKEN})).catch(e=>{connection=undefined;throw e});
  const url=new URL(req.url,'https://localhost'),resource=url.searchParams.get('resource');
  const path=resource?'/api/'+resource:url.pathname,opts={method:req.method,headers:{'Content-Type':'application/json'}};
  if(req.method==='POST')opts.body=typeof req.body==='string'?req.body:JSON.stringify(req.body);
  const response=await handle(new Request('https://localhost'+path,opts),await connection);
  response.headers.forEach((v,k)=>res.setHeader(k,v));res.status(response.status).end(Buffer.from(await response.arrayBuffer()));
 }catch{res.status(503).json({error:'Verifica la conexión y la configuración de la base de datos.'})}
}
