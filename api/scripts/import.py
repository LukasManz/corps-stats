import json,base64,gzip,sys,pathlib
root=pathlib.Path(sys.argv[1])
def pack(s):return base64.b64encode(gzip.compress(s,mtime=0)).decode()
data={f.stem:pack(f.read_bytes()) for f in sorted((root/'years').glob('*.json'))}
licenses={f.name:pack(f.read_bytes()) for f in root.glob('*') if f.name in ['MIT-LICENSE.txt','Apache-LICENSE.txt','NOTES.md']}
assert len(data)==53 and len(licenses)==3
pathlib.Path('worker/index.js').write_text(pathlib.Path('worker/api.txt').read_text()+'\nconst seasons='+json.dumps(data)+', files='+json.dumps(licenses)+';\n')
