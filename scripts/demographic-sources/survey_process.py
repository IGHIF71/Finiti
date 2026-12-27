import re,html,zipfile,collections,json,pandas as pd,numpy as np,pathlib
p=pathlib.Path('.demographic-work'); positions={}
for row in re.findall(r'<tr[^>]*>(.*?)</tr>',(p/'layout.html').read_text(),re.S):
 a=[html.unescape(re.sub('<[^>]+>','',x)).strip() for x in re.findall('<td[^>]*>(.*?)</td>',row,re.S)]
 if len(a)==3 and a[0].isdigit():positions[a[1]]=(int(a[0])-1,int(a[0])-1+int(a[2]))
def get(row,k):
 a,b=positions[k]
 try:return int(row[a:b])
 except ValueError:return 0
counts=collections.defaultdict(lambda:collections.defaultdict(lambda:collections.defaultdict(lambda:[0,0])))
sizes=collections.Counter()
z=zipfile.ZipFile(p/'brfss.zip')
for row in z.open(z.namelist()[0]):
 st=f'{get(row,"_STATE"):02}';w=float(row[1748:1758] or 0)
 if int(st)>56 or not w:continue
 sizes[st]+=1
 cig={1:'daily',2:'some',3:'former',4:'never'}.get(get(row,'_SMOKER3'))
 vape={1:'never',2:'daily',3:'some',4:'notnow'}.get(get(row,'ECIGNOW3'))
 a=get(row,'ALCDAY4');al='none' if a==888 else 'daily' if a in [107,230] else 'weekly' if 101<=a<=106 or 204<=a<=229 else 'less' if 201<=a<=203 else None
 exercise={1:'yes',2:'no'}.get(get(row,'EXERANY2'))
 m=get(row,'MARIJAN1'); cannabis='none' if m==88 else 'daily' if m==30 else 'some' if 1<=m<30 else None
 o=get(row,'SOMALE') or get(row,'SOFEMALE'); orientation={1:'gay',2:'straight',3:'bi',4:'other'}.get(o)
 for k,v in [('cigarettes',cig),('vaping',vape),('drinking',al),('fitness',exercise),('cannabis',cannabis),('orientation',orientation)]:
  if v:
   for s in [st,'00']:
    q=counts[s][k][v];q[0]+=w;q[1]+=1
out={}
for st,fields in counts.items():
 size=sum(sizes.values()) if st=='00' else sizes[st]
 out[st]={}
 for k,vs in fields.items():
  n=sum(x[1] for x in vs.values());total=sum(x[0] for x in vs.values())
  # Require broad state coverage; optional modules on a subset of questionnaire versions are not used.
  if n<500 or n/size<.85:continue
  if st=='00' and k in ['cannabis','orientation']:continue
  out[st][k]={v:[round(x[0]/total*100,2),x[1],n] for v,x in vs.items() if x[1]>=50}
d=pd.read_sas(p/'nhanes_demo.xpt',format='xport'); b=pd.read_sas(p/'nhanes_bmx.xpt',format='xport')
d=d.merge(b[['SEQN','BMXHT']],on='SEQN');d=d[(d.RIDAGEYR>=18)&d.BMXHT.notna()&(d.WTMEC2YR>0)]
# NHANES 2021–2023: measured standing height, national sample.
for sex in ['all','male','female']:
 q=d if sex=='all' else d[d.RIAGENDR==(1 if sex=='male' else 2)]
 h=np.digitize(q.BMXHT/2.54,[60,64,68,72,76]);tot=q.WTMEC2YR.sum()
 out['00']['height_'+sex]={str(i):[round(q.WTMEC2YR[h==i].sum()/tot*100,2),int((h==i).sum()),len(q)] for i in range(6) if (h==i).sum()>=30}
out['00']['politics']={k:[v,None,None] for k,v in [('conservative',37),('moderate',34),('liberal',25)]}
(p/'survey.json').write_text(json.dumps(out,separators=(',',':')))
for k in ['cigarettes','vaping','drinking','fitness','cannabis','orientation']:print(k,len([s for s,v in out.items() if k in v]),[s for s,v in out.items() if k in v][:60])
print('NHANES N',len(d),'BRFSS state sizes',len(sizes),'data size', (p/'survey.json').stat().st_size)
