const {app,BrowserWindow,protocol,net,Menu}=require('electron');
const fs=require('node:fs/promises');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
protocol.registerSchemesAsPrivileged([{scheme:'perico',privileges:{standard:true,secure:true,supportFetchAPI:true}}]);
async function start(){
 const origin=(await fs.readFile(path.join(__dirname,'origin.txt'),'utf8')).trim();
 protocol.handle('perico',async req=>{
  const url=new URL(req.url);
  if(url.hostname!=='app')return new Response(null,{status:404});
  if(url.pathname.startsWith('/api/')){
   const opts={method:req.method,redirect:'follow'};
   if(req.method==='POST'){opts.body=await req.text();opts.headers={'Content-Type':'application/json'}}
   return net.fetch(origin+url.pathname,opts);
  }
  const relative=url.pathname==='/'?'index.html':url.pathname.slice(1);
  if(!/^(?:index\.html|app\.(?:css|js)|media\/[\w.-]+)$/.test(relative))return new Response(null,{status:404});
  return net.fetch(pathToFileURL(path.join(__dirname,'client',relative)).href);
 });
 const win=new BrowserWindow({title:'PericoAnalytics',width:1180,height:850,minWidth:480,minHeight:520,backgroundColor:'#121619',icon:path.join(__dirname,'icon.ico'),webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}});
 Menu.setApplicationMenu(null);
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 win.webContents.on('will-navigate',(event,url)=>{if(!url.startsWith('perico://app/'))event.preventDefault()});
 await win.loadURL('perico://app/');
}
app.whenReady().then(start);
app.on('window-all-closed',()=>app.quit());
