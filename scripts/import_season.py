"""Build the NBA regular-season baseline from ESPN final box scores."""
import concurrent.futures
import datetime as dt
import json
import sys
from import_2024 import CACHE, ROOT, read, box
end=dt.date.fromisoformat(sys.argv[1])
year=end.year+int(end.month>=10)
start=dt.date(year-1,10,1)
days=[(start+dt.timedelta(days=n)).strftime('%Y%m%d') for n in range((end-start).days+1)]
CACHE.mkdir(parents=True,exist_ok=True)
def games(day):
    return [e['id'] for e in read('scoreboard?dates='+day,day)['events'] if e['season']['year']==year and e['season']['type']==2 and e['status']['type']['name']=='STATUS_FINAL']
with concurrent.futures.ThreadPoolExecutor(16) as pool:
    ids=sorted({gid for items in pool.map(games,days) for gid in items})
    players={}
    for lines in pool.map(box,ids):
        assert len(set(p['team'] for p,g in lines))==2
        for p,g in lines:
            entry=players.setdefault(p['id'],{**p,'logs':[]})
            if not entry['logs'] or g['date']>=max(x['date'] for x in entry['logs']):entry.update(p)
            entry['logs'].append({**g,'team':p['team']})
for p in players.values():p['logs'].sort(key=lambda g:(g['date'],g['game']))
assert ids
data={'year':year,'latest':str(end),'season':f'Temporada regular {year-1}–{year%100:02d}','games':len(ids),'players':sorted(players.values(),key=lambda p:p['name'])}
(ROOT/'data'/'regular.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
print('Imported',len(ids),'games and',len(players),'players')
