import csv,json,re,pathlib,gzip,base64,collections
p=pathlib.Path('.demographic-work')
labels=json.load(open(p/'labels.json'))['variables']
mapping={}
for var,meta in labels.items():
 if not re.fullmatch(r'B12002_\d{3}E',var):continue
 parts=meta['label'].split('!!')
 if len(parts)<5 or not re.search(r'\d',parts[-1]):continue
 age=int(re.search(r'\d+',parts[-1]).group())
 if age<18:continue
 a=0 if age<25 else 1 if age<35 else 2 if age<45 else 3 if age<55 else 4 if age<65 else 5
 s={'Male:':0,'Female:':1}[parts[2]]
 m={'Never married:':0,'Widowed:':3,'Divorced:':4}.get(parts[3])
 if parts[3]=='Now married:':m=2 if 'Separated:' in parts else 1
 mapping['B12002_E'+var[7:10]]=s*30+m*6+a
assert len(mapping)==156
names={}
with open(p/'geo.txt') as f:
 for r in csv.DictReader(f,delimiter='|'):
  if r['SUMLEVEL']=='160' and r['COMPONENT']=='00' and r['STATE']!='72':names[r['GEO_ID']]=[r['STATE'],r['NAME']]
chunks=collections.defaultdict(list)
with open(p/'local.dat') as f:
 r=csv.reader(f,delimiter='|'); head=next(r); cols=[(head.index(k),a) for k,a in mapping.items()]
 for v in r:
  key=v[0]
  if key in names:state,name=names[key];kind='city';id=key[-7:]
  elif key.startswith('860Z200US') and len(key)==14:state='zip';name=key[-5:];kind='zip';id=name
  else:continue
  try:
   a=[0]*60
   for j,k in cols:
    n=int(v[j])
    if n<0:raise ValueError()
    a[k]+=n
  except (ValueError,IndexError):continue
  if sum(a)==0:continue
  # all population-bearing ZIP approximations; cities are searchable by name.
  chunks[state].append([id,name,a])
# shard cities by state; ZIPs by first two digits. No raw ACS files published.
for row in chunks.pop('zip',[]):chunks['z'+row[0][:2]].append(row)
q=p/'local_shards';q.mkdir(exist_ok=True)
for k,rows in chunks.items():
 q.joinpath(k+'.txt').write_text(base64.b64encode(gzip.compress(json.dumps(rows,separators=(',',':'),ensure_ascii=False).encode(),mtime=0)).decode())
print('local areas',sum(map(len,chunks.values())),'shards',len(chunks),'base64 bytes',sum(f.stat().st_size for f in q.iterdir()),flush=True)
