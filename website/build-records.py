"""Regenerate after running build-corps.py."""
import json
from pathlib import Path
from collections import defaultdict
root=Path(__file__).parent/'dist'
profiles=json.loads((root/'profiles.json').read_text())
alias={(y,n):p['name'] for p in profiles for y,ns in p['years'].items() for n in ns}
years={f.stem:json.loads(f.read_text()) for f in sorted((root/'years').glob('*.json'))}
def points(v):return round(v*1000)
def build(ys):
 tables=defaultdict(list)
 history=defaultdict(list)
 for year in ys:
  events=years[year]
  final,=[e for e in events if e['name']=='Finals']
  top,second=final['results'][:2]
  gap=points(top['score'])-points(second['score'])
  assert gap>=0
  for key in ['close','wide']:
   if key=='close' or gap:tables[key].append([gap,top['corps'],year,second['corps'],top['score'],second['score']])
  season=defaultdict(list)
  for e in events:
   isfinal=e['name']=='Finals'
   for r in e['results']:
    n=r['corps'];c=alias[year,n]; place=r['place']
    if len(e['results'])>1:season[c].append(place)
    if isfinal:history[c].append((year,place))
    for k,v in dict(overall=r['score'],**r.get('captions',{})).items():
     row=[points(v),n,year,e['name'],e['date'],e['id'],e.get('division') or '',place]
     tables['all/'+k].append(row)
     if isfinal:
      tables['finals/'+k].append(row)
      if place>1 and k=='overall':tables['other'].append(row)
  for winner in final['results']:
   if winner['place']!=1:continue
   c=alias[year,winner['corps']];places=season[c]
   if len(places)>=10 and max(places)==1:tables['unbeaten'].append([len(places),c,year])
 for c,entries in history.items():
  ranks=dict(entries)
  for key,cut in [('titles',1),('medals',3),('appearances',100)]:
   hits=[y for y,p in entries if p<=cut]
   if hits:tables[key].append([len(hits),c,hits[-1],hits])
  for key,cut in [('run',1),('streak',100)]:
   run=[]
   for y in ys+[None]:
    if ranks.get(y,999)<=cut:run.append(y)
    else:
     if len(run)>=2:tables[key].append([len(run),c,run[-1],run[0]])
     run=[]
  for a,b in zip(ys,ys[1:]):
   if a in ranks and b in ranks and ranks[a]>ranks[b]:
    tables['jump'].append([ranks[a]-ranks[b],c,b,a,ranks[a],ranks[b]])
 clean=defaultdict(list)
 for n,c,y in tables.get("unbeaten",[]):clean[c].append(y)
 for c,hits in clean.items():tables["perfect"].append([len(hits),c,hits[-1],hits])
 result={}
 for k,rows in tables.items():
  rows.sort(key=lambda r:(r[0] if k=='close' else -r[0],-int(r[2]),r[1]))
  kept=[r for i,r in enumerate(rows) if i<25 or r[0]==rows[24][0]]
  result[k]=dict(total=len(rows),rows=kept)
 return result
for era in ['all']+sorted({y[:3]+'0s' for y in years}):
 ys=[y for y in years if era=='all' or y[:3]==era[:3]]
 data=build(ys)
 print(era,len(data),data.get('unbeaten',{}).get('rows',[])[:3])
 if era=='all':
  for k in ['jump','run','streak','wide','other','all/percussion','all/overall']: print(k,data[k]['rows'][0])
 (root/('records-'+era+'.json')).write_text(json.dumps(data,separators=(',',':')))
