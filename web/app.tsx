import React, {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';

type Key = 'pts'|'reb'|'ast';
type Game = {game:string;date:string;home:boolean;opp:string;won:boolean;pts:number;reb:number;ast:number};
type Player = {id:string;name:string;team:string;position:string;number:string;logs:Game[]};
type Archive = {season:string;games:number;players:Player[];latest:string|null;unavailable:boolean;pending:boolean};
type Comparison = {first:string;second:string;window:number;code:string;season:string;latest:string;players:Player[]};
const keys:Key[] = ['pts','reb','ast'];
const labels = {pts:'Puntos',reb:'Rebotes',ast:'Asistencias'};
const terms = {pts:'PTS',reb:'REB',ast:'AST'};
const clubs:Record<string,string>={ATL:'Atlanta Hawks',BKN:'Brooklyn Nets',CHA:'Charlotte Hornets',CHI:'Chicago Bulls',DET:'Detroit Pistons',GS:'Golden State Warriors',HOU:'Houston Rockets',MEM:'Memphis Grizzlies',POR:'Portland Trail Blazers',SAC:'Sacramento Kings',SA:'San Antonio Spurs',TOR:'Toronto Raptors',UTAH:'Utah Jazz',WSH:'Washington Wizards',BOS:'Boston Celtics',DAL:'Dallas Mavericks',OKC:'Oklahoma City Thunder',NY:'New York Knicks',DEN:'Denver Nuggets',MIN:'Minnesota Timberwolves',IND:'Indiana Pacers',CLE:'Cleveland Cavaliers',MIL:'Milwaukee Bucks',PHI:'Philadelphia 76ers',PHX:'Phoenix Suns',LAC:'LA Clippers',LAL:'Los Angeles Lakers',ORL:'Orlando Magic',MIA:'Miami Heat',NO:'New Orleans Pelicans'};
const photos=new Set(['3917376','4065648','3945274','6442','3112335','4278073','4594268','3934672','3136776']);
const apiBase=(window as Window & {PERICO_API?:string}).PERICO_API || '';
const fmt=(v:number)=>v.toLocaleString('es-MX',{minimumFractionDigits:1,maximumFractionDigits:1});
const mean=(rows:Game[],k:Key)=>rows.length?rows.reduce((s,g)=>s+g[k],0)/rows.length:0;
const games=(p:Player,n:number)=>n?p.logs.slice(-n):p.logs;
const date=(s:string)=>new Date(s+'T12:00:00Z').toLocaleDateString('es-MX',{day:'numeric',month:'short',timeZone:'UTC'});
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const go=(route:string)=>{location.hash=route};
async function api<T>(path:string,options?:RequestInit):Promise<T>{
 const r=await fetch(apiBase+'/api/'+path,{...options,signal:AbortSignal.timeout(55000)});
 if(!r.ok)throw new Error(r.status===404?'Código no encontrado. Revisa los ocho caracteres.':'No se pudo contactar el servicio. Vuelve a intentar.');
 return r.json();
}
function Icon({name,size=20}:{name:string,size?:number}){
 const paths:Record<string,React.ReactNode>={search:<><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></>,trend:<><path d="M3 19h18M4 15l5-5 4 3 7-8"/></>,compare:<><path d="M4 6h11l-3-3m3 3-3 3M20 18H9l3 3m-3-3 3-3"/></>,players:<><circle cx="9" cy="8" r="3"/><path d="M3 20v-2c0-6 12-6 12 0v2m1-15c4 0 4 6 0 6m1 3c3 0 4 2 4 5"/></>,ball:<><circle cx="12" cy="12" r="9"/><path d="m5 5 14 14M5 19 19 5M3 11c5 1 9 5 10 10M11 3c1 5 5 9 10 10"/></>,chev:<path d="m9 5 7 7-7 7"/>,share:<><circle cx="6" cy="12" r="2"/><circle cx="18" cy="5" r="2"/><circle cx="18" cy="19" r="2"/><path d="m8 11 8-5m-8 7 8 5"/></>};
 return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
function WindowSelect({n,set}:{n:number,set:(v:number)=>void}){return <label className="field">Periodo<select value={n} onChange={e=>set(+e.target.value)}>{[0,5,10,20].map(v=><option key={v} value={v}>{v?'Últimos '+v+' jugados':'Todos los jugados'}</option>)}</select></label>}
function Choose({players,id,set,label}:{players:Player[],id:string,set:(v:string)=>void,label:string}){return <label className="field">{label}<select value={id} onChange={e=>set(e.target.value)}>{players.map(p=><option key={p.id} value={p.id}>{p.name} · {p.team}</option>)}</select></label>}
function Avatar({p}:{p:Player}){return <span className={'avatar '+(p.team==='BOS'?'green':'')}>{photos.has(p.id)?<img loading="lazy" src={'./media/'+p.id+'.webp'} alt=""/>:<span>{p.name.split(' ').slice(0,2).map(x=>x[0]).join('')}</span>}</span>}
function Explore({data}:{data:Archive}){
 const [q,Q]=useState(''),[team,T]=useState(''),[sort,S]=useState<Key>('pts'),[count,C]=useState(12);
 const rows=data.players.filter(p=>(!team||team===p.team)&&norm(p.name).includes(norm(q.trim()))).sort((a,b)=>mean(b.logs,sort)-mean(a.logs,sort)||a.name.localeCompare(b.name));
 const featured=data.players.find(p=>p.id==='3917376')||data.players[0];
 const name=featured.name.split(' ');
 return <><section className="hero"><div className="hero-text"><div className="eyebrow"><i/> {data.season.toUpperCase()}</div><h1>{name[0]} <em>{name.slice(1).join(' ')}</em></h1><p>{clubs[featured.team]||featured.team} <span>·</span> {featured.logs.length} partidos</p><div className="hero-metrics">{keys.map(k=><div key={k}><b>{fmt(mean(featured.logs,k))}</b><small>{terms[k]} / partido</small></div>)}</div><button className="primary" onClick={()=>go('perfil/'+featured.id)}>Explorar perfil</button></div><div className="hero-art" aria-hidden="true"><div className="rings"/><strong>{featured.number}</strong>{photos.has(featured.id)&&<img src={'./media/'+featured.id+'.webp'} alt=""/>}</div></section>
 <section className="panel"><div className="section-head"><div><div className="eyebrow subdued">{data.season.toUpperCase()}</div><h2>Explorar jugadores</h2></div><span className="summary">{data.games} partidos · {data.players.length} jugadores</span></div>
 <div className="filters"><label className="search"><Icon name="search"/><input aria-label="Buscar jugador" placeholder="Buscar jugador" value={q} onChange={e=>{Q(e.target.value);C(12)}}/></label><select aria-label="Filtrar por equipo" value={team} onChange={e=>{T(e.target.value);C(12)}}><option value="">Todos los equipos</option>{[...new Set(data.players.map(p=>p.team))].sort().map(t=><option key={t} value={t}>{clubs[t]||t}</option>)}</select><select aria-label="Ordenar jugadores" value={sort} onChange={e=>{S(e.target.value as Key);C(12)}}>{keys.map(k=><option key={k} value={k}>Ordenar por {labels[k].toLowerCase()}</option>)}</select></div>
 <div className="list-head player-grid"><span>Jugador</span>{keys.map(k=><span key={k}>{terms[k]}</span>)}<span/></div>{rows.slice(0,count).map(p=><button key={p.id} className="player-grid row" onClick={()=>go('perfil/'+p.id)}><span className="person"><Avatar p={p}/><span><b>{p.name}</b><small>{p.team} · {p.logs.length} PJ</small></span></span>{keys.map(k=><span className={k===sort?'highlight':''} key={k}>{fmt(mean(p.logs,k))}</span>)}<Icon name="chev" size={15}/></button>)}
 {!rows.length&&<p className="empty">Ningún jugador coincide con esos filtros.</p>}{rows.length>count&&<button className="more" onClick={()=>C(count+20)}>Ver más jugadores ({rows.length-count})</button>}</section></>
}
function Profile({p,players,season}:{p:Player,players:Player[],season:string}){
 const [n,N]=useState(0),[key,K]=useState<Key>('pts'),[selection,select]=useState('');const rows=games(p,n),active=rows.find(g=>g.game===selection)||rows[rows.length-1],max=Math.max(1,...rows.map(g=>g[key]));
 return <><section className="page-heading"><div className="eyebrow"><i/> PERFIL DE JUGADOR</div><h1>{p.name}</h1><p>{clubs[p.team]||p.team} · {season}</p></section><div className="panel controls"><Choose players={players} id={p.id} set={id=>go('perfil/'+id)} label="Jugador"/><WindowSelect n={n} set={N}/></div>
 <div className="tiles">{keys.map(k=><div className="tile" key={k}><span>{labels[k]} por partido</span><b>{fmt(mean(rows,k))}</b><small>{rows.length} partidos jugados</small></div>)}</div>
 <section className="panel"><div className="section-head"><h2>Tendencia por partido</h2><div className="segment">{keys.map(k=><button key={k} aria-pressed={key===k} className={key===k?'selected':''} onClick={()=>K(k)}>{terms[k]}</button>)}</div></div><div className="plot" aria-label={'Gráfica de '+labels[key]}>{rows.map(g=><button key={g.game} className={g.game===active.game?'bar active':'bar'} style={{height:(5+g[key]/max*91)+'%'}} aria-label={date(g.date)+', '+g[key]+' '+labels[key]} onClick={()=>select(g.game)} />)}</div><div className="axis"><span>{date(rows[0].date)}</span><span>{date(rows[rows.length-1].date)}</span></div><p className="picked" aria-live="polite">{date(active.date)} · {active.home?'vs.':'@'} {active.opp} <b>{active[key]} {labels[key].toLowerCase()}</b></p></section>
 <section className="panel"><div className="section-head"><h2>Historial de partidos</h2><span className="summary">{rows.length} PJ</span></div><div className="table-scroll"><table><thead><tr>{['Fecha','Rival','Resultado','PTS','REB','AST'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{[...rows].reverse().map(g=><tr key={g.game}><td>{date(g.date)}</td><td>{g.home?'vs.':'@'} {g.opp}</td><td>{g.won?'Victoria':'Derrota'}</td>{keys.map(k=><td key={k}>{g[k]}</td>)}</tr>)}</tbody></table></div></section></>
}
function Compare({data}:{data:Archive}){
 const players=data.players;
 const first=players.find(p=>p.id==='3945274')||players[0];
 const second=players.find(p=>p.id==='4065648'&&p.id!==first.id)||players.find(p=>p.id!==first.id)!;
 const [a,A]=useState(first.id),[b,B]=useState(second.id),[n,N]=useState(5),[snap,S]=useState<Comparison|null>(null),[input,I]=useState(''),[msg,M]=useState(''),[busy,Y]=useState(false);
 const source=snap?.players||players,period=snap?.window??n;
 const p=source.find(x=>x.id===(snap?.first||a))!,q=source.find(x=>x.id===(snap?.second||b))!;
 const left=games(p,period),right=games(q,period);
 function reset(){S(null);M('')}
 async function save(){Y(true);M('');try{const r=await api<Comparison>('v2/comparaciones',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({first:a,second:b,window:n})});S(r)}catch(e){M((e as Error).message)}finally{Y(false)}}
 async function open(){Y(true);M('');try{const r=await api<Comparison>('v2/comparaciones/'+encodeURIComponent(input.trim().toUpperCase()));S(r);I('')}catch(e){M((e as Error).message)}finally{Y(false)}}
 return <><section className="page-heading"><div className="eyebrow"><i/> ANÁLISIS CARA A CARA</div><h1>Comparar jugadores</h1><p>Promedios calculados sobre los partidos que jugó cada uno.</p></section><section className="panel">{snap?<div className="section-head"><span>{snap.season} · Corte {snap.latest} · {period?'Últimos '+period:'Todos los jugados'}</span><button className="secondary" onClick={reset}>Nueva comparación</button></div>:<fieldset disabled={busy} className="compare-fields"><Choose players={players.filter(x=>x.id!==b)} id={a} set={x=>{A(x);reset()}} label="Primer jugador"/><Choose players={players.filter(x=>x.id!==a)} id={b} set={x=>{B(x);reset()}} label="Segundo jugador"/><WindowSelect n={n} set={x=>{N(x);reset()}}/></fieldset>}
 <div className="match"><div><Avatar p={p}/><b>{p.name}</b><small>{p.team} · {left.length} PJ</small></div><em>VS</em><div><Avatar p={q}/><b>{q.name}</b><small>{q.team} · {right.length} PJ</small></div></div>{keys.map(k=>{const l=mean(left,k),r=mean(right,k);return <div className="duel" key={k}><div><b>{fmt(l)}</b><span>{labels[k]} por partido</span><b>{fmt(r)}</b></div><div className="rail"><i style={{width:(l+r?l/(l+r)*100:50)+'%'}}/></div></div>})}</section>
 <section className="panel"><div className="section-head"><h2>Compartir comparación</h2><Icon name="share"/></div><p className="note">Guarda la selección y abre su código en cualquiera de las tres plataformas.</p><div className="share"><button className="primary" disabled={busy||!!snap} onClick={save}>Guardar comparación</button>{snap&&<output className="code" aria-live="polite">{snap.code}</output>}</div><form className="load" onSubmit={e=>{e.preventDefault();open()}}><label className="field">Abrir una comparación<input required pattern="[A-Za-z0-9]{8}" minLength={8} maxLength={8} placeholder="Código de 8 caracteres" value={input} onChange={e=>I(e.target.value.toUpperCase())}/></label><button className="secondary" disabled={busy||input.trim().length!==8}>Abrir</button></form><div aria-live="polite">{busy?'Conectando…':msg}</div></section></>
}
function App(){
 const [data,D]=useState<Archive>(),[err,E]=useState(''),[attempt,R]=useState(0),[route,U]=useState(location.hash.slice(1));
 useEffect(()=>{let active=true;E('');api<Archive>('v2/temporada').then(s=>{if(active)D(s)}).catch(()=>{if(active)E('No pudimos cargar las estadísticas. Revisa tu conexión y vuelve a intentar.')});return()=>{active=false}},[attempt]);
 useEffect(()=>{const handle=()=>{U(location.hash.slice(1));window.scrollTo(0,0)};addEventListener('hashchange',handle);return()=>removeEventListener('hashchange',handle)},[]);
 useEffect(()=>{const timer=setInterval(()=>{if(document.visibilityState==='visible')R(v=>v+1)},900000);return()=>clearInterval(timer)},[]);
 const [page,id]=route.split('/');const section=page==='perfil'?'perfil':page==='comparar'?'comparar':'explorar';
 return <><header><div className="navbar"><a className="brand" href="#explorar"><span className="brand-icon"><Icon name="ball" size={27}/></span>Perico<span>Analytics</span></a><nav aria-label="Navegación principal">{[['explorar','players','Explorar'],['perfil','trend','Tendencias'],['comparar','compare','Comparar']].map(([path,icon,title])=><a key={path} href={'#'+path} aria-current={section===path?'page':undefined}><Icon name={icon} size={18}/>{title}</a>)}</nav></div></header><main>{data&&<div className="season-status"><span>{data.season} · Último partido incluido: <b>{data.latest||'Pendiente'}</b>{(err||data.unavailable)?' · No se pudo actualizar.':data.pending?' · Recuperando jornadas pendientes.':''}</span><button className="secondary" onClick={()=>R(v=>v+1)}>Actualizar</button></div>}{!data?<section className="panel load-state" role="status"><h2>{err?'Servicio sin conexión':'Cargando la temporada NBA…'}</h2>{err&&<><p>{err}</p><button className="primary" onClick={()=>R(a=>a+1)}>Reintentar</button></>}</section>:!data.players.length?<section className="panel">Sin partidos finalizados disponibles.</section>:section==='explorar'?<Explore data={data}/>:section==='perfil'?<Profile key={id} p={data.players.find(p=>p.id===(id||'3917376'))||data.players[0]} players={data.players} season={data.season}/>:<Compare data={data}/>}</main><footer><b>PericoAnalytics</b><span>NBA · Partidos finalizados · ESPN</span></footer></>
}
createRoot(document.getElementById('root')!).render(<App/>);
