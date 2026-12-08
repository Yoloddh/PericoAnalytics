"""Import played games from ESPN's dated scoreboard and NBA box scores."""
import concurrent.futures
import datetime as dt
import json
from pathlib import Path
import os
import time
import urllib.request
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
CACHE = Path(os.environ.get("NBA_IMPORT_CACHE", str(ROOT / ".cache")))
BASE = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/"
START = dt.date(2024, 4, 20)
END = dt.date(2024, 6, 17)

def read(endpoint, key):
    target = CACHE / (key + ".json")
    if target.exists():
        return json.loads(target.read_bytes())
    for attempt in range(4):
        try:
            req = urllib.request.Request(BASE + endpoint, headers={"User-Agent":"PericoAnalytics/1.0"})
            with urllib.request.urlopen(req, timeout=30) as response:
                data = json.load(response)
            target.write_text(json.dumps(data))
            return data
        except Exception:
            if attempt == 3:
                raise
            time.sleep(1 + attempt)

def scoreboard(date):
    return read("scoreboard?dates=" + date, date)["events"]

def box(event_id):
    data = read("summary?event=" + event_id, event_id)
    game = data["header"]["competitions"][0]
    day = dt.datetime.fromisoformat(game["date"].replace("Z", "+00:00")).astimezone(ZoneInfo("America/New_York")).date()
    teams = {side["team"]["abbreviation"]:side for side in game["competitors"]}
    players = []
    for team in data["boxscore"]["players"]:
        abbr = team["team"]["abbreviation"]
        other = next(side for side in teams if side != abbr)
        for group in team["statistics"][:1]:
            for entry in group["athletes"]:
                if entry.get("didNotPlay") or not entry.get("stats"):
                    continue
                athlete = entry["athlete"]
                stats = dict(zip(group["labels"], entry["stats"]))
                if stats.get("PTS","--") in ("--","-",""):continue
                player = dict(id=athlete["id"],name=athlete["displayName"],team=abbr,
                              position=athlete.get("position",{}).get("abbreviation",""),number=athlete.get("jersey",""))
                line = dict(game=event_id,date=str(day),opp=other,home=teams[abbr]["homeAway"]=="home",
                            won=bool(teams[abbr]["winner"]),pts=int(stats["PTS"]),reb=int(stats["REB"]),ast=int(stats["AST"]))
                players.append((player,line))
    return players

def main():
    CACHE.mkdir(parents=True, exist_ok=True)
    dates = [(START + dt.timedelta(days=i)).strftime("%Y%m%d") for i in range((END-START).days+1)]
    with concurrent.futures.ThreadPoolExecutor(8) as pool:
        events = {e["id"] for day in pool.map(scoreboard,dates) for e in day if e["status"]["type"]["completed"] and e["season"]["type"]==3}
        print("Completed playoff games:",len(events),flush=True)
        if len(events)!=82:raise ValueError("Incomplete 2024 playoff archive")
        players = {}
        for lines in pool.map(box,sorted(events)):
            for player,line in lines:
                item=players.setdefault(player["id"],dict(**player,logs=[]))
                item["logs"].append(line)
    for p in players.values():
        p["logs"].sort(key=lambda g:(g["date"],g["game"]))
    out={"season":"Playoffs 2024","games":len(events),"players":sorted(players.values(),key=lambda p:p["name"])}
    (ROOT/"data"/"archive.json").write_text(json.dumps(out,ensure_ascii=False,separators=(",",":")))
    print("Players:",len(players),flush=True)

if __name__=="__main__":
    main()
