import json,base64,math,numpy as np,requests,concurrent.futures as cf,subprocess
from shapely.geometry import shape,Point
from shapely.prepared import prep
P='/home/claude/probe/'; O='/home/claude/site/data/'
b64=lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
# admin1
d=json.load(open(P+'adm1pts.geojson'))
A=[[f['properties']['name'],f['properties']['admin'],round(f['geometry']['coordinates'][0],2),round(f['geometry']['coordinates'][1],2)] for f in d['features'] if f['properties'].get('name')]
json.dump(A,open(O+'admin1_points.json','w'),separators=(',',':'),ensure_ascii=False); print('admin1',len(A))
# marine
subprocess.run(['mapshaper','-i',P+'marine.geojson','-simplify','interval=25km','keep-shapes','-filter-fields','name,featurecla','-o','format=geojson','precision=0.01',O+'marine.json'],capture_output=True)
m=json.load(open(O+'marine.json')); print('marine',len(m['features']),m['features'][0]['properties'])
# eruptions
e=json.load(open(P+'erupt.json'))
E=sorted({(p['VolcanoName'],round(p['LongitudeDecimal'],2),round(p['LatitudeDecimal'],2),p['StartDate']) for p in (f['properties'] for f in e['features']) if p['ContinuingEruption']=='True'})
json.dump({'asof':'2026-12-06','e':[list(x) for x in E]},open(O+'erupting.json','w'),separators=(',',':'))
# boundaries with orogen flag
s=json.load(open(P+'steps.json'))['features']
lines=[];cur=None
for f in s:
    p=f['properties'];c=f['geometry']['coordinates'];key=(p['STEPCLASS'],p['PLATEBOUND'],p['OROGEN'])
    if cur and cur['k']==key and abs(cur['pts'][-1][0]-c[0][0])<1e-3 and abs(cur['pts'][-1][1]-c[0][1])<1e-3:
        cur['pts'].append(c[-1]);cur['v'].append(p['VELOCITYLE'])
    else: cur={'k':key,'pts':[c[0],c[-1]],'v':[p['VELOCITYLE']]};lines.append(cur)
B=[[l['k'][0],l['k'][1],round(float(np.mean(l['v'])),1),[[round(x,2),round(y,2)] for x,y in l['pts']],1 if l['k'][2]=='TRUE' else 0] for l in lines]
json.dump(B,open(O+'boundaries.json','w'),separators=(',',':')); print('bounds',len(B),sum(b[4] for b in B))
# Euler fits per PB2002 plate from velocity grid
pl=json.load(open(P+'plates.json'))['features']; V=json.load(open(O+'velocity.json'))
pts=[];vel=[]
for i in range(V['ny']):
    for j in range(V['nx']):
        v=V['v'][i*V['nx']+j]
        if v: pts.append((V['lon0']+j*V['step'],V['lat0']+i*V['step']));vel.append(v)
pts=np.array(pts);vel=np.array(vel)
def cart(lon,lat):
    l,f=np.radians(lon),np.radians(lat);return np.stack([np.cos(f)*np.cos(l),np.cos(f)*np.sin(l),np.sin(f)],-1)
R=6371e3
r=cart(pts[:,0],pts[:,1])
l,f=np.radians(pts[:,0]),np.radians(pts[:,1])
east=np.stack([-np.sin(l),np.cos(l),np.zeros_like(l)],-1); north=np.stack([-np.sin(f)*np.cos(l),-np.sin(f)*np.sin(l),np.cos(f)],-1)
vc=vel[:,0:1]*east+vel[:,1:2]*north   # mm/yr cartesian
E={}
for ft in pl:
    code=ft['properties']['Code']; g=shape(ft['geometry'])
    # handle antimeridian: shapely planar; plates polygons from fraxen are split at 180 so planar ok
    pg=prep(g); idx=[k for k,(x,y) in enumerate(pts) if pg.contains(Point(x,y))]
    if len(idx)<4: E[code]=None; continue
    # v = w x r  -> linear in w: [r]x^T ... v = -[r]_x w
    Ms=[];bs=[]
    for k in idx:
        rx=r[k]; M=np.array([[0,rx[2],-rx[1]],[-rx[2],0,rx[0]],[rx[1],-rx[0],0]]) # w x r = M w
        Ms.append(M);bs.append(vc[k])
    w,res,_,_=np.linalg.lstsq(np.vstack(Ms),np.concatenate(bs),rcond=None)
    pred=np.vstack(Ms)@w; err=np.sqrt(np.mean((pred-np.concatenate(bs))**2))
    E[code]=[round(x,4) for x in w]+[len(idx),round(float(err),1)]
json.dump(E,open(O+'euler.json','w'),separators=(',',':'))
print('euler',sum(1 for v in E.values() if v),'/',len(E), sorted([(k,v[4],v[3]) for k,v in E.items() if v],key=lambda x:-x[1])[:6])
