const json = (value,status=200) => Response.json(value,{status,headers:{
 'Access-Control-Allow-Origin':'*','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'
}});
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newCode(){return Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>alphabet[n%alphabet.length]).join('')}
const select='SELECT code, first_id AS first, second_id AS second, window_size AS window FROM comparisons';
export function makeApi(archive){
 const ids=new Set(archive.players.map(p=>p.id));
 const archiveText=JSON.stringify(archive);
 return async function handle(request,db){
  const path=new URL(request.url).pathname;
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'3600'}});
  if(path==='/api/archivo' && request.method==='GET')return new Response(archiveText,{headers:{'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':'*','Cache-Control':'public, max-age=3600'}});
  if(path==='/api/comparaciones' && request.method==='POST'){
   if(!request.headers.get('content-type')?.includes('application/json'))return json({error:'Se requiere JSON'},415);
   let body;try{body=await request.json()}catch{return json({error:'JSON inválido'},400)}
   if(!body||!ids.has(body.first)||!ids.has(body.second)||body.first===body.second||![0,5,10,20].includes(body.window))return json({error:'Selección inválida'},400);
   for(let attempt=0;attempt<3;attempt++){
    await db.prepare('INSERT OR IGNORE INTO comparisons (code,first_id,second_id,window_size) VALUES (?,?,?,?)').bind(newCode(),body.first,body.second,body.window).run();
    const result=await db.prepare(select+' WHERE first_id=? AND second_id=? AND window_size=?').bind(body.first,body.second,body.window).first();
    if(result)return json(result);
   }
   return json({error:'Intenta nuevamente'},503);
  }
  if(/^\/api\/comparaciones\/[A-Z2-9]{8}$/.test(path)&&request.method==='GET'){
   const result=await db.prepare(select+' WHERE code=?').bind(path.split('/').pop()).first();
   return result?json(result):json({error:'Código no encontrado'},404);
  }
  return json({error:'Ruta no encontrada'},404);
 }
}
