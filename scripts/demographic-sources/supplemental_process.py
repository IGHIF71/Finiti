# 2023–2024 SAMHSA NSDUH Table 3, adult (18+) past-month marijuana use percentages
# Source: https://www.samhsa.gov/data/sites/default/files/reports/rpt56962/2024-nsduh-sae-change-meth-tabs/2024-nsduh-sae-change-tables.htm
# National sexual orientation: CDC NHIS 2024 adult sample, weighted valid responses.
import json,pandas as pd,zipfile,pathlib,urllib.request
p=pathlib.Path('.demographic-work');f=p/'survey.json';out=json.load(open(f))
rates=json.loads('{"10":17.21,"11":21.86,"12":14.62,"13":15.96,"15":12.39,"16":14.74,"17":19.02,"18":16.54,"19":12.53,"20":14.28,"21":13.44,"22":16.87,"23":26.71,"24":15.65,"25":21.31,"26":21.55,"27":18.99,"28":12.63,"29":23.06,"30":24.78,"31":12.51,"32":21.2,"33":18.75,"34":15.24,"35":23.79,"36":16.9,"37":12.4,"38":14.22,"39":17.19,"40":22.36,"41":23.23,"42":15.08,"44":21.07,"45":13.04,"46":12.43,"47":15.05,"48":10.66,"49":11.3,"50":26.47,"51":14.32,"53":19.01,"54":11.92,"55":14.66,"56":12.52,"00":16.31,"01":10.73,"02":22.95,"04":18.14,"05":18.11,"06":16.41,"08":25.13,"09":19.9}')
for code,rate in rates.items():
 x=out.setdefault(code,{}).setdefault('cannabis',{})
 x['any']=[rate,None,None,'SAMHSA NSDUH 2023–24']
 x['none']=[round(100-rate,2),None,None,'SAMHSA NSDUH 2023–24']
zpath=p/'adult24csv.zip'
if not zpath.exists():urllib.request.urlretrieve('https://ftp.cdc.gov/pub/Health_Statistics/NCHS/Datasets/NHIS/2024/adult24csv.zip',zpath)
z=zipfile.ZipFile(zpath);d=pd.read_csv(z.open('adult24.csv'),usecols=['ORIENT_A','WTFA_A']);s=d[d.ORIENT_A.isin([1,2,3,4])]
out['00']['orientation']={}
for k,v in [(1,'gay'),(2,'straight'),(3,'bi'),(4,'other')]:
 q=s[s.ORIENT_A==k];out['00']['orientation'][v]=[round(float(q.WTFA_A.sum()/s.WTFA_A.sum()*100),2),len(q),len(s),'CDC NHIS 2024']
f.write_text(json.dumps(out,separators=(',',':')))
