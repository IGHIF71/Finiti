import urllib.request, concurrent.futures, pathlib, time
p=pathlib.Path('.demographic-work')
urls={
'brfss.zip':'https://www.cdc.gov/brfss/annual_data/2024/files/LLCP2024ASC.zip',
'nhanes_bmx.xpt':'https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/2021/DataFiles/BMX_L.xpt',
'nhanes_demo.xpt':'https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/2021/DataFiles/DEMO_L.xpt',
'pums.zip':'https://www2.census.gov/programs-surveys/acs/data/pums/2024/1-Year/csv_pus.zip',
'local.dat':'https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/acsdt5y2024-b12002.dat'}
def f(item):
 name,url=item
 try:
  t=time.time();req=urllib.request.Request(url,headers={'User-Agent':'finiti aggregate statistics research/1.0'})
  with urllib.request.urlopen(req,timeout=60) as r,open(p/(name+'.part'),'wb') as o:
   while True:
    chunk=r.read(1024*1024)
    if not chunk:break
    o.write(chunk)
  (p/(name+'.part')).rename(p/name);print(name,(p/name).stat().st_size,round(time.time()-t,1),flush=True)
 except Exception as e:print(name,e,flush=True)
with concurrent.futures.ThreadPoolExecutor() as ex:list(ex.map(f,urls.items()))
