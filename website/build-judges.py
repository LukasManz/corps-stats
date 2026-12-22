from pathlib import Path
from collections import Counter
import json
root=Path(__file__).parent/'dist'
codes=dict(GE1='ge1',GE2='ge2',CG='color_guard',MB='brass',MP='percussion',VA='visual_analysis',VP='visual_proficiency',MA='music_analysis')
events=[]
names={}
def label(n):
 if n in ['UNKNOWN. Unknown','J. Missing','']:return ''
 if n=='Greg Llacer':n='G. Llacer'
 k=n.casefold()
 if k not in names or sum(c.isupper() for c in n)>sum(c.isupper() for c in names[k]):names[k]=n
 return k
for f in sorted((root/'years').glob('*.json')):
 for e in json.loads(f.read_text()):
  rows=e['results']
  panel=[]
  if e.get('judges'):
   large=len(e['judges'])==11
   keys=(['GE1','GE1','GE2','GE2'] if large else ['GE1','GE2'])+['VP','VA','CG','MB','MA']+(['MA'] if large else [])+['MP']
   assert len(keys)==len(e['judges']) and all(len(r['marks'])==len(keys) for r in rows)
   for i,(n,k) in enumerate(zip(e['judges'],keys)):
    peer=next((j for j,key in enumerate(keys) if key==k and j!=i),None)
    panel.append([label(n),k,'j'+str(i),'direct',[r['marks'][i] for r in rows],peer])
  elif e.get('assignments'):
   counts=Counter(a['key'] for a in e['assignments'])
   for a in e['assignments']:
    k=a['key'];key=codes[k];solo=counts[k]==1 and all(key in r['captions'] for r in rows)
    panel.append([label(a['judge']),k,key,'solo' if solo else 'shared',[r['captions'][key] for r in rows] if solo else [],None])
  if panel:
   events.append([e['id'],e['slug'],e['date'],e['name'],e['location'],e.get('division'),[r['corps'] for r in rows],panel])
print(len(names),len(events),len(set(e[1] for e in events)),Counter(p[3] for e in events for p in e[-1] if p[0]))
print([k for k in names if 'missing' in k or 'tba' in k or 'n/a' in k])
(root/'judges.json').write_text(json.dumps(dict(names=names,events=events),separators=(',',':')))
