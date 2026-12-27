import pandas as pd,numpy as np,zipfile,pathlib,json,gzip,base64
p=pathlib.Path('.demographic-work'); z=zipfile.ZipFile(p/'pums.zip')
columns=['STATE','PWGTP','AGEP','SEX','MAR','RAC1P','HISP','SCHL','SCH','PAOC']
parts=[]
for n in z.namelist():
 if not n.endswith('.csv'):continue
 for d in pd.read_csv(z.open(n),usecols=columns,chunksize=150000,low_memory=False):
  d=d[d.AGEP>=18].copy(); d['a']=np.digitize(d.AGEP,[25,35,45,55,65]);d['s']=d.SEX-1
  d['m']=d.MAR.map({5:0,1:1,4:2,2:3,3:4})
  # Hispanic origin is prioritized so group categories are mutually exclusive.
  d['r']=np.where(d.HISP!=1,0,d.RAC1P.map({1:1,2:2,3:3,4:3,5:3,6:4,7:5,8:6,9:7}))
  d['e']=np.digitize(d.SCHL,[16,18,20,21,22,23,24])
  d['t']=(d.SCH.isin([2,3])).astype(int)
  d['p']=np.select([d.PAOC.isin([1,2,3]),d.PAOC.eq(4)],[1,2],default=0)
  x=d.groupby(['STATE','s','a','m','r','e','t','p'],observed=True).PWGTP.agg(['sum','count']).reset_index()
  parts.append(x)
 print(n,'processed',flush=True)
x=pd.concat(parts).groupby(['STATE','s','a','m','r','e','t','p'],observed=True)[['sum','count']].sum().reset_index()
assert len(x.STATE.unique())==51
out={}
for state,g in x.groupby('STATE'):
 rows=g[['s','a','m','r','e','t','p','sum','count']].astype(int).values.tolist();out[f'{int(state):02}']=rows
# US is the sum of the same state samples.
us=x.groupby(['s','a','m','r','e','t','p'],observed=True)[['sum','count']].sum().reset_index()
out['00']=us.astype(int).values.tolist()
p.joinpath('pums_aggregate.json').write_text(json.dumps(out,separators=(',',':')))
q=p/'pums_shards';q.mkdir(exist_ok=True)
for k,rows in out.items():
 q.joinpath(k+'.txt').write_text(base64.b64encode(gzip.compress(json.dumps(rows,separators=(',',':')).encode(),mtime=0)).decode())
print('PUMS areas',len(out),'joint cells',len(x),'compressed bytes',sum(f.stat().st_size for f in q.iterdir()),flush=True)
