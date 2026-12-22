from pathlib import Path
import json
root=Path(__file__).parent/'dist'
aliases={'Garfield Cadets':'The Cadets','Holy Name Cadets':'The Cadets','Vanguard Cadets':'Santa Clara Vanguard Cadets','North Star-MA':'North Star','Guardsmen-IL':'Guardsmen'}
index={}
for file in sorted((root/'years').glob('*.json')):
 y=file.stem
 for show in json.loads(file.read_text()):
  for r in show['results']:
   name=r['corps'];key=aliases.get(name,name)
   c=index.setdefault(key,dict(name=key,years={},finals=[],high=0,count=0))
   a=c['years'].setdefault(y,[])
   if name not in a:a.append(name)
   c['count']+=1
   c['high']=max(c['high'],r['score'])
   if show['name']=='Finals':c['finals'].append([y,r['place'],r['score']])
assert sum(c['count'] for c in index.values())==56745
assert sum(p==1 for c in index.values() for y,p,s in c['finals'])==56
(root/'profiles.json').write_text(json.dumps(list(index.values()),separators=(',',':')))
print(len(index),[(k,len(index[k]['finals']),sum(p==1 for _,p,_ in index[k]['finals'])) for k in ['The Cadets','Blue Devils','Bluecoats']])
