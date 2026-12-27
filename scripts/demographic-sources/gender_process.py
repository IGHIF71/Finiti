import re,json,pathlib
p=pathlib.Path('.demographic-work');s=(p/'trans.txt').read_text()
start=s.index('Table 4. Gender identity of adults')
end=s.index('Table 5.',start)
a=s[start:end];b=s[end:]
areas=json.load(open('data/demographics.json'))['areas'];out=json.load(open(p/'survey.json'))
for k,v in areas.items():
 name=v['name'];line1=re.search(r'^\s*'+re.escape(name)+r'\s+([\d.]+)%[^\n]+',a,re.M);line2=re.search(r'^\s*'+re.escape(name)+r'\s+([\d.]+)%[^\n]+',b,re.M)
 if not line1 or not line2:raise ValueError(name)
 split=list(map(float,re.findall(r'([\d.]+)%',line1.group(0))));rates=list(map(float,re.findall(r'([\d.]+)%',line2.group(0))))
 if len(split)!=3 or len(rates)!=6:raise ValueError(name)
 share=rates[-1];out.setdefault(k,{})['genderIdentity']={'transgender':[share,None,None],**{x:[round(share*y/100,3),None,None] for x,y in zip(['transwomen','transmen','transnonbinary'],split)}}
assert sum('genderIdentity' in v for v in out.values())==52
(p/'survey.json').write_text(json.dumps(out,separators=(',',':')))
