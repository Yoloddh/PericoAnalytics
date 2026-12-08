const dayFmt=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});
const next=d=>new Date(Date.parse(d+'T12:00Z')+86400000).toISOString().slice(0,10);
const base='https://site.api.espn.com/apis/site/v2/sports/basketball/nba/';
async function get(path){
 const res=await fetch(base+path,{signal:AbortSignal.timeout(7000)});
 if(!res.ok)throw new Error('ESPN unavailable');return res.json();
}
export async function getDay(day,year,load=get){
 const board=await load('scoreboard?dates='+day.replaceAll('-',''));
 const finals=board.events.filter(e=>e.season.year===year && e.season.type===2 && e.status.type.name==='STATUS_FINAL');
 const lines=[];
 for(let i=0;i<finals.length;i+=5){
  const boxes=await Promise.all(finals.slice(i,i+5).map(e=>load('summary?event='+e.id)));
  for(const box of boxes){
   const game=box.header.competitions[0];
   if(!game.status.type.completed||box.boxscore.players.length!==2)throw new Error('Incomplete box score');
   for(const group of box.boxscore.players){
    const t=group.team.abbreviation,side=game.competitors.find(c=>c.team.abbreviation===t),opp=game.competitors.find(c=>c!==side).team.abbreviation;
    const table=group.statistics[0];
    for(const row of table.athletes){
     if(row.didNotPlay||!row.stats?.length)continue;
     const vals=['PTS','REB','AST'].map(k=>row.stats[table.labels.indexOf(k)]);
     if(vals.some(v=>!/^\d+$/.test(v)))throw new Error('Incomplete statistics');
     const a=row.athlete;
     lines.push({id:a.id,name:a.displayName,team:t,position:a.position?.abbreviation||'',number:a.jersey||'',log:{game:game.id,date:day,team:t,opp,home:side.homeAway==='home',won:side.winner===true,pts:+vals[0],reb:+vals[1],ast:+vals[2]}});
    }
   }
  }
 }
 return lines;
}
export async function season(seed,db,now=Date.now(),load=get){
 const today=dayFmt.format(new Date(now)),year=+today.slice(0,4)+Number(today.slice(5,7)>='10');
 const same=year===seed.year,start=same?next(seed.latest):(year-1)+'-10-01';
 const prior=(await db.execute({sql:'SELECT * FROM nba_days WHERE season=? AND day>=? AND day<=? ORDER BY day',args:[year,start,today]})).rows;
 const days=new Map(prior.map(r=>[r.day,r]));
 const missing=[];
 for(let d=start;d<=today;d=next(d))if(!days.has(d))missing.push(d);
 const yesterday=new Date(Date.parse(today+'T12:00Z')-86400000).toISOString().slice(0,10);
 const recent=[yesterday,today].filter(d=>d>=start&&now-(days.get(d)?.checked||0)>900000);
 const targets=[...new Set([...missing.slice(0,1),...recent,...missing])].slice(0,2);
 const checks=await Promise.allSettled(targets.map(async day=>{
  const payload=JSON.stringify(await getDay(day,year,load));
  await db.execute({sql:'INSERT INTO nba_days VALUES(?,?,?,?) ON CONFLICT(season,day) DO UPDATE SET checked=excluded.checked,payload=excluded.payload WHERE excluded.checked>=nba_days.checked',args:[year,day,now,payload]});
  days.set(day,{day,payload,checked:now});
 }));
 const players=new Map((same?seed.players:[]).map(p=>[p.id,{...p,logs:[...p.logs]}]));
 const added=new Set();let latest=same?seed.latest:null;
 for(const d of [...days.keys()].sort())for(const {log,...p} of JSON.parse(days.get(d).payload)){
  const entry=players.get(p.id)||{logs:[]};Object.assign(entry,p);entry.logs.push(log);players.set(p.id,entry);added.add(log.game);if(!latest||latest<log.date)latest=log.date;
 }
 return {season:'Temporada regular '+(year-1)+'–'+String(year).slice(-2),latest,games:(same?seed.games:0)+added.size,players:[...players.values()].sort((a,b)=>a.name.localeCompare(b.name)),pending:missing.some(d=>!days.has(d)),unavailable:checks.some(c=>c.status==='rejected')};
}
