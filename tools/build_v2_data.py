import json,csv,base64,math,numpy as np,h5py,requests,concurrent.futures as cf,collections
from scipy.io import netcdf_file
from shapely.geometry import shape,Point
from shapely.prepared import prep
P='/home/claude/probe/'; O='/home/claude/site/data/'
b64=lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
# 1 quakes month
q=json.load(open(P+'q_month_new.json'))
qs=[[round(f['geometry']['coordinates'][0],2),round(f['geometry']['coordinates'][1],2),round(f['geometry']['coordinates'][2] or 0),f['properties']['mag'],f['properties']['time'],f['properties']['place']] for f in q['features']]
json.dump({'generated':q['metadata']['generated'],'q':qs},open(O+'quakes_month.json','w'),separators=(',',':'),ensure_ascii=False)
# 2 catalog
r=requests.get('https://earthquake.usgs.gov/fdsnws/event/1/query',params={'format':'csv','starttime':'2016-01-01','minmagnitude':5,'orderby':'time-asc'},timeout=300); open(P+'q_cat.csv','w').write(r.text)
cat=[];last=None
for row in csv.DictReader(open(P+'q_cat.csv')):
    if row['type']!='earthquake': continue
    cat.append([round(float(row['longitude']),2),round(float(row['latitude']),2),round(float(row['depth'] or 0)),float(row['mag'])]); last=row['time'][:10]
json.dump({'from':'2016-01-01','to':last,'q':cat},open(O+'quakes_m5.json','w'),separators=(',',':'))
print('cat',len(cat),last)
# 3 age grid 0.3deg
f=netcdf_file(P+'age_pd.nc','r',mmap=False); z=np.array(f.variables['z'][:],dtype=float)[::3,::3]
a=np.where(np.isnan(z),255,np.clip(np.round(z),0,254)).astype(np.uint8)
json.dump({'w':a.shape[1],'h':a.shape[0],'x0':-180,'y0':-90,'step':0.3,'b64':b64(a)},open(O+'age.json','w'))
# 4 elevation 0.3
h=h5py.File(P+'topo.nc','r'); e=np.nan_to_num(h['z'][:][::3,::3]).astype('<i2')
json.dump({'w':e.shape[1],'h':e.shape[0],'x0':-180,'y0':-90,'step':0.3,'b64':b64(e)},open(O+'elev.json','w'))
# 5 cities geonames
cn={};
for line in open(P+'countryInfo.txt',encoding='utf8'):
    if line.startswith('#'): continue
    p=line.rstrip('\n').split('\t'); cn[p[0]]=p[4]
a1={}
for line in open(P+'admin1.txt',encoding='utf8'):
    p=line.rstrip('\n').split('\t'); a1[p[0]]=p[1]
cities=[]
for line in open(P+'cities15000.txt',encoding='utf8'):
    p=line.rstrip('\n').split('\t'); pop=int(p[14] or 0); code=p[7]
    cap=1 if code=='PPLC' else 0
    if pop<40000 and not cap: continue
    rank=0 if pop>=1e7 else 1 if pop>=3e6 else 2 if pop>=1e6 else 3 if pop>=5e5 else 4 if pop>=2.5e5 else 5 if pop>=1e5 else 6
    if cap: rank=max(0,rank-2)
    cities.append([p[1],cn.get(p[8],p[8]),round(float(p[5]),3),round(float(p[4]),3),pop,rank,cap,a1.get(p[8]+'.'+p[10],''),p[2]])
cities.sort(key=lambda c:(c[5],-c[4]))
json.dump(cities,open(O+'cities.json','w'),separators=(',',':'),ensure_ascii=False)
print('cities',len(cities))
# 6 admin1 search points
d=json.load(open(P+'adm1pts.geojson'))
print(list(d['features'][0]['properties'].keys())[:20])
