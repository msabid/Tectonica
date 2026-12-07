import json, csv, base64, math, numpy as np, h5py, tifffile, requests, os
from PIL import Image
P='/home/claude/probe/'; O='/home/claude/site/data/'
def r(x,n=2): return round(x,n)
# cities
d=json.load(open(P+'places.geojson'))
cities=[]
for f in d['features']:
    p=f['properties']
    cities.append([p['name'],p['adm0name'],r(p['longitude']),r(p['latitude']),int(p['pop_max'] or 0),int(p['scalerank']),1 if 'Admin-0 capital' in (p['featurecla'] or '') else 0])
cities.sort(key=lambda c:(c[5],-c[4]))
json.dump(cities,open(O+'cities.json','w'),separators=(',',':'),ensure_ascii=False)
# volcanoes
v=json.load(open(P+'volc.json'))
vol=[[p['Volcano_Name'],p['Country'],p['Primary_Volcano_Type'],p['Last_Eruption_Year'],p['Elevation'],r(p['Longitude']),r(p['Latitude'])] for p in (f['properties'] for f in v['features'])]
json.dump(vol,open(O+'volcanoes.json','w'),separators=(',',':'),ensure_ascii=False)
# quakes snapshot (month M4.5+) and catalog M5+ since 2016
q=json.load(open(P+'q_month.json'))
qs=[[r(f['geometry']['coordinates'][0]),r(f['geometry']['coordinates'][1]),round(f['geometry']['coordinates'][2] or 0),f['properties']['mag'],f['properties']['time'],f['properties']['place']] for f in q['features']]
json.dump({'generated':q['metadata']['generated'],'q':qs},open(O+'quakes_month.json','w'),separators=(',',':'),ensure_ascii=False)
cat=[]
for row in csv.DictReader(open(P+'q_cat.csv')):
    if row['type']!='earthquake': continue
    cat.append([r(float(row['longitude'])),r(float(row['latitude'])),round(float(row['depth'] or 0)),float(row['mag'])])
json.dump(cat,open(O+'quakes_m5.json','w'),separators=(',',':'))
# boundaries from steps
s=json.load(open(P+'steps.json'))['features']
lines=[]; cur=None
for f in s:
    p=f['properties']; c=f['geometry']['coordinates']
    key=(p['STEPCLASS'],p['PLATEBOUND'])
    if cur and cur['k']==key and abs(cur['pts'][-1][0]-c[0][0])<1e-3 and abs(cur['pts'][-1][1]-c[0][1])<1e-3:
        cur['pts'].append(c[-1]); cur['v'].append(p['VELOCITYLE']); cur['ag'].append(p['SEAFLOORAG'])
    else:
        cur={'k':key,'pts':[c[0],c[-1]],'v':[p['VELOCITYLE']],'ag':[p['SEAFLOORAG']]}; lines.append(cur)
B=[[l['k'][0],l['k'][1],round(float(np.mean(l['v'])),1),[[r(x),r(y)] for x,y in l['pts']]] for l in lines]
json.dump(B,open(O+'boundaries.json','w'),separators=(',',':'))
print('cities',len(cities),'vol',len(vol),'qs',len(qs),'cat',len(cat),'blines',len(B))
# elevation grid 0.5deg
h=h5py.File(P+'topo.nc','r'); z=h['z'][:]; x=h['x'][:]; y=h['y'][:]
print('topo x',x[0],x[-1],'y',y[0],y[-1])
zz=z[::5,::5]; zz=np.nan_to_num(zz,nan=0).astype('<i2')
json.dump({'w':zz.shape[1],'h':zz.shape[0],'x0':float(x[0]),'y0':float(y[0]),'step':0.5,'b64':base64.b64encode(zz.tobytes()).decode()},open(O+'elev.json','w'))
# age texture
a=tifffile.imread(P+'agegrid.tiff')
im=np.array(Image.fromarray(a).resize((2048,1024),Image.NEAREST)).astype(int)
R,G,Bc=im[...,0],im[...,1],im[...,2]
cream=(R>235)&(G>235)&(Bc>195)&(Bc<240)
grey=(abs(R-G)<8)&(abs(G-Bc)<8)
alpha=np.where(cream|grey,0,255).astype(np.uint8)
Image.fromarray(np.dstack([im.astype(np.uint8),alpha])).save(O+'seafloor_age.png',optimize=True)
