/* Tectonica app. Plain script, no build step. Loaded after vendor/d3, vendor/topojson and js/lib.js. */
if(window.d3&&window.topojson){
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const R_KM=6371,DEG=180/Math.PI,RAD=Math.PI/180;
const cv=$('cv'),stage=$('stage'),ctx=cv.getContext('2d'),fx=$('fx'),fctx=fx.getContext('2d');
let W=0,H=0,DPR=Math.min(3,window.devicePixelRatio||1),base=1;
const proj=d3.geoOrthographic().clipAngle(90).precision(0.6).rotate([20,-15]);
const path=d3.geoPath(proj,ctx);
const store={get(k,d){try{const v=localStorage.getItem('pe_'+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem('pe_'+k,JSON.stringify(v));}catch(e){}}};
const S={view:'earth',k:1,busy:false,spin:true,sel:null,slice:null,sliceMode:false,sliceA:null,drag:null,t:0,units:store.get('units','km'),a11y:store.get('a11y',false),
  layers:{night:true,nightP:false,cities:true,quakes:false,volcanoes:false,bounds:false,age:false,arrows:true}};
const D={};
const MAXK=25;
/* colour-blind-safe (Okabe-Ito based) */
const BST={SUB:{c:'#ff6a3d',d:[],n:'Subduction (plate sinks)'},OCB:{c:'#ff6a3d',d:[],n:'Converging'},CCB:{c:'#d98ad1',d:[2,3],n:'Collision (mountains rise)'},
  OSR:{c:'#56b4e9',d:[],n:'Spreading ridge (new seafloor)'},CRB:{c:'#56b4e9',d:[8,3],n:'Rift (land pulling apart)'},OTF:{c:'#f0e442',d:[6,4],n:'Transform (plates slide past)'},CTF:{c:'#f0e442',d:[6,4],n:'Transform fault on land'}};
const PST={SubductionZone:{c:'#ff6a3d',d:[]},MidOceanRidge:{c:'#56b4e9',d:[]},Transform:{c:'#f0e442',d:[6,4]}};
const QC=d=>d<70?'#ffe14d':d<300?'#ff9f43':'#c77dff';
const LANDC=['#ddd2a6','#cbd3a0','#e3c9a3','#c9c6b0','#d9bf98','#bfcfae'];
const PAL=['#8f88e0','#6cd0ad','#f2a585','#ee9fbe','#93bfee','#a5cc6a','#f2b04a','#c9c6bd'];
const SHORT={'United States of America':'United States','Dem. Rep. Congo':'DR Congo','Central African Rep.':'Central African Republic','Bosnia and Herz.':'Bosnia and Herzegovina','Dominican Rep.':'Dominican Republic','Eq. Guinea':'Equatorial Guinea','S. Sudan':'South Sudan','W. Sahara':'Western Sahara','Solomon Is.':'Solomon Islands','Falkland Is.':'Falkland Islands','Fr. S. Antarctic Lands':'French Southern Lands','N. Cyprus':'Northern Cyprus',"Côte d'Ivoire":"Côte d'Ivoire",'Macedonia':'North Macedonia','eSwatini':'Eswatini','Timor-Leste':'Timor-Leste','Br. Indian Ocean Ter.':'British Indian Ocean Territory','Antigua and Barb.':'Antigua and Barbuda','St. Vin. and Gren.':'St Vincent and the Grenadines','Cayman Is.':'Cayman Islands','Faeroe Is.':'Faroe Islands','Marshall Is.':'Marshall Islands','N. Mariana Is.':'Northern Mariana Islands','Turks and Caicos Is.':'Turks and Caicos','U.S. Virgin Is.':'US Virgin Islands','British Virgin Is.':'British Virgin Islands','Heard I. and McDonald Is.':'Heard and McDonald Islands','S. Geo. and the Is.':'South Georgia','Fr. Polynesia':'French Polynesia','Wallis and Futuna Is.':'Wallis and Futuna','Cook Is.':'Cook Islands','St. Pierre and Miquelon':'St Pierre and Miquelon','São Tomé and Principe':'São Tomé and Príncipe'};
const ERAS={0:'Today: the map you know.',20:'The Himalayas are rising as India keeps pushing into Asia.',40:'India has just hit Asia; Australia breaks away from Antarctica.',60:'Just after the dinosaurs died out (66 million years ago). India is an island racing north.',80:'The South Atlantic is wide open; India and Madagascar split.',100:'South America and Africa are pulling apart.',120:'The South Atlantic is just starting to open.',140:'Gondwana, the southern half, is starting to break up.',160:'The Atlantic is opening between North America and Africa.',180:'Pangaea is cracking; the first Atlantic seafloor forms.',200:'Pangaea is still one supercontinent, about to split.',220:'Pangaea: almost all land in one piece.',240:'Pangaea: one supercontinent surrounded by one ocean.'};
const PRESETS={japan:[[128,38],[150,36]],andes:[[-90,-22],[-58,-20]],atl:[[-75,25],[-10,25]]};

/* ---------- units ---------- */
const mi=()=>S.units==='mi';
const fDist=k=>{const v=mi()?k*0.621371:k,u=mi()?' mi':' km';return(v<10?v.toFixed(1):Math.round(v).toLocaleString())+u;};
const fSpeed=mm=>mi()?(mm/25.4).toFixed(mm/25.4<1?2:1)+' in per year':Math.round(mm)+' mm per year';
const fElev=m=>{const v=mi()?Math.round(m*3.28084):Math.round(m),u=mi()?' ft':' m';return Math.abs(v).toLocaleString()+u;};
const fLife=mm=>mi()?(mm*80/304.8).toFixed(1)+' ft':(mm*80/1000).toFixed(1)+' m';

/* ---------- sizing ---------- */
function size(){const r=stage.getBoundingClientRect();W=r.width;H=r.height;cv.width=fx.width=Math.round(W*DPR);cv.height=fx.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);fctx.setTransform(DPR,0,0,DPR,0,0);base=Math.min(W,H)/2-10;proj.translate([W/2,H/2]);proj.scale(base*S.k);draw();}
const center=()=>{const r=proj.rotate();return[-r[0],-r[1]];};
const vis=(p,m=0.02)=>d3.geoDistance(p,center())<Math.PI/2-m;
const limbA=p=>Math.max(0,Math.min(1,(Math.PI/2-d3.geoDistance(p,center()))/0.22));

/* ---------- loading ---------- */
function toast(msg,retry){banner(msg,retry?'Retry':'OK',retry?()=>{banner('');retry();}:null);}
async function getJSON(u){const r=await fetch(u);if(!r.ok)throw new Error(u);return r.json();}
const lazy={};
function need(name,url,after,label){if(!lazy[name])lazy[name]=getJSON(url).then(x=>{D[name]=after?after(x):x;draw();return D[name];}).catch(e=>{delete lazy[name];toast(`Couldn't load ${label||name}. Check your connection.`,()=>need(name,url,after,label));throw e;});return lazy[name];}
const b64=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);};
function rewind(f){if(d3.geoArea(f)>2*Math.PI){const g=f.geometry,rv=r=>r.slice().reverse();g.coordinates=g.type==='Polygon'?g.coordinates.map(rv):g.coordinates.map(p=>p.map(rv));}return f;}
function bigPart(f){const g=f.geometry;if(g.type!=='MultiPolygon')return d3.geoCentroid(f);let best=null,ba=-1;for(const p of g.coordinates){const a=d3.geoArea({type:'Polygon',coordinates:p});if(a<2*Math.PI&&a>ba){ba=a;best=p;}}return best?d3.geoCentroid({type:'Polygon',coordinates:best}):d3.geoCentroid(f);}
async function loadCore(){
  $('status').textContent='Loading the globe…';
  const c110=await need('c110raw','data/countries-110m.json',null,'the map');
  D.land110=topojson.feature(c110,c110.objects.land);D.borders110=topojson.mesh(c110,c110.objects.countries,(a,b)=>a!==b);draw();
  $('status').textContent='Adding detail…';
  const [c50,pl,bd,eu,pg,ve]=await Promise.all([need('c50raw','data/countries-50m.json',null,'country borders'),need('plraw','data/plates.json',null,'plates'),need('bdraw','data/boundaries.json',null,'plate edges'),need('euler','data/euler.json',null,'plate motions'),need('pgrid','data/plategrid.json',null,'plate grid'),need('vel','data/velocity.json',null,'plate motions')]);
  D.land50=topojson.feature(c50,c50.objects.land);D.c50=topojson.feature(c50,c50.objects.countries);D.borders50=topojson.mesh(c50,c50.objects.countries,(a,b)=>a!==b);
  {const geo=c50.objects.countries.geometries,nb=topojson.neighbors(geo),col=new Array(geo.length).fill(-1);
   geo.map((g,i)=>i).sort((a,b)=>nb[b].length-nb[a].length).forEach(i=>{const used=new Set(nb[i].map(j=>col[j]));let c=0;while(used.has(c))c++;col[i]=c%LANDC.length;});
   D.cgroups=LANDC.map(()=>[]);D.c50.features.forEach((f,i)=>D.cgroups[col[i]].push(f));}
  D.countries=D.c50.features.filter(f=>f.properties.name).map(f=>({name:SHORT[f.properties.name]||f.properties.name,f,c:bigPart(f),a:d3.geoArea(f)})).sort((a,b)=>b.a-a.a);
  D.bounds=bd.map(([cls,pb,v,pts,orog])=>({cls,pb,v,pts,orog}));
  D.byCls={};D.bounds.forEach(b=>{const k=b.cls+(b.orog?'_o':'');(D.byCls[k]=D.byCls[k]||[]).push(b.pts);});
  D.plates=pl.features.map(f=>{rewind(f);return{f,name:f.properties.PlateName||f.properties.Code,code:f.properties.Code,a:d3.geoArea(f)*R_KM*R_KM,c:bigPart(f)};});
  D.platesBySize=D.plates.slice().sort((a,b)=>a.a-b.a);D.plateByCode=Object.fromEntries(D.plates.map(p=>[p.code,p]));
  {const nb={};D.bounds.forEach(b=>{const [x,y]=b.pb.split(/[-\/\\]/);if(!x||!y)return;(nb[x]=nb[x]||new Set()).add(y);(nb[y]=nb[y]||new Set()).add(x);});
   D.plates.slice().sort((a,b)=>b.a-a.a).forEach(p=>{const used=new Set([...(nb[p.code]||[])].map(c=>D.plateByCode[c]&&D.plateByCode[c].ci));let c=0;while(used.has(c))c++;p.ci=c;p.col=PAL[c%PAL.length];});}
  $('status').style.display='none';window.__tecReady=true;draw();
  need('cities','data/cities.json',null,'cities');
}

/* ---------- motion ---------- */
function eulerVel(code,lon,lat){const w=D.euler&&D.euler[code];if(!w)return null;const l=lon*RAD,f=lat*RAD,r=[Math.cos(f)*Math.cos(l),Math.cos(f)*Math.sin(l),Math.sin(f)];
  const v=[w[1]*r[2]-w[2]*r[1],w[2]*r[0]-w[0]*r[2],w[0]*r[1]-w[1]*r[0]];return[-Math.sin(l)*v[0]+Math.cos(l)*v[1],-Math.sin(f)*Math.cos(l)*v[0]-Math.sin(f)*Math.sin(l)*v[1]+Math.cos(f)*v[2]];}
function gridVel(lon,lat){const v=D.vel;if(!v)return null;const j0=Math.round((lon-v.lon0)/v.step),i0=Math.round((lat-v.lat0)/v.step);
  for(let r=0;r<4;r++)for(let di=-r;di<=r;di++)for(let dj=-r;dj<=r;dj++){const i=Math.min(v.ny-1,Math.max(0,i0+di)),j=((j0+dj)%v.nx+v.nx)%v.nx,x=v.v[i*v.nx+j];if(x)return x;}return null;}
function velAt(p,plate){return(plate&&eulerVel(plate.code,p[0],p[1]))||gridVel(p[0],p[1]);}
function gridCode(lon,lat){const g=D.pgrid;if(!g)return null;const j=Math.round((lon-g.lon0)/g.step),i=Math.round((lat-g.lat0)/g.step);if(i<0||i>=g.ny)return null;return g.codes[g.g.charCodeAt(i*g.nx+((j%g.nx)+g.nx)%g.nx)-48];}
function plateAt(p){return D.platesBySize&&D.platesBySize.find(q=>d3.geoContains(q.f,p));}
/* point to great-circle segment distance (radians) */
function v3(p){const l=p[0]*RAD,f=p[1]*RAD;return[Math.cos(f)*Math.cos(l),Math.cos(f)*Math.sin(l),Math.sin(f)];}
const cr=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],dt=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
function segDist(p,a,b){const P=v3(p),A=v3(a),B=v3(b);let n=cr(A,B);const nl=Math.hypot(...n);if(nl<1e-12)return d3.geoDistance(p,a);n=n.map(x=>x/nl);
  const xt=Math.asin(Math.max(-1,Math.min(1,dt(P,n))));const proj3=[P[0]-n[0]*Math.sin(xt),P[1]-n[1]*Math.sin(xt),P[2]-n[2]*Math.sin(xt)];
  if(dt(cr(A,proj3),n)>=0&&dt(cr(proj3,B),n)>=0)return Math.abs(xt);return Math.min(d3.geoDistance(p,a),d3.geoDistance(p,b));}
function nearestBound(p,skipOrog){let best=null,bd=1e9;for(const b of D.bounds){if(skipOrog&&b.orog)continue;const pts=b.pts;
  let near=false;for(let i=0;i<pts.length;i+=4)if(Math.abs(pts[i][1]-p[1])<25){near=true;break;}if(!near&&bd<1)continue;
  for(let i=0;i<pts.length-1;i++){const d=segDist(p,pts[i],pts[i+1]);if(d<bd){bd=d;best=b;}}}return best&&{b:best,km:bd*R_KM};}
function nearestCity(p,maxKm=400){if(!D.cities)return null;let best=null,bd=maxKm/R_KM,bi=-1;D.cities.forEach((c,i)=>{if(Math.abs(c[3]-p[1])>maxKm/100)return;const d=d3.geoDistance(p,[c[2],c[3]]);if(d<bd){bd=d;best=c;bi=i;}});return best&&{c:best,km:bd*R_KM,i:bi};}
const compass=a=>['north','north-east','east','south-east','south','south-west','west','north-west'][Math.round(((a%360)+360)%360/45)%8];
function gridAt(g,lon,lat){if(!g)return null;const c=Math.round((lon-g.x0)/g.step),r=Math.round((lat-g.y0)/g.step);if(r<0||r>=g.h)return null;return g.a[r*g.w+((c%g.w)+g.w)%g.w];}
function needElev(){return need('elev','data/elev.json',j=>({...j,a:b64(j.b64,Int16Array)}),'elevation');}
function needAgeGrid(){return need('ageg','data/age.json',j=>({...j,a:b64(j.b64,Uint8Array)}),'seafloor ages');}

/* ---------- sun ---------- */
function sunPos(d){const jd=d/864e5+2440587.5,n=jd-2451545,L=(280.46+0.9856474*n)%360,g=(357.528+0.9856003*n)*RAD,lam=(L+1.915*Math.sin(g)+0.02*Math.sin(2*g))*RAD,eps=(23.439-4e-7*n)*RAD;
  const dec=Math.asin(Math.sin(eps)*Math.sin(lam))*DEG,ra=Math.atan2(Math.cos(eps)*Math.sin(lam),Math.cos(lam))*DEG,eot=(((L-ra)%360+540)%360-180)*4;
  const utcMin=d.getUTCHours()*60+d.getUTCMinutes()+d.getUTCSeconds()/60;return[-(utcMin+eot-720)/4,dec];}

/* ---------- seafloor age: vector bands ----------
   Built once from the age grid with d3.contours (bands every 10 million years), then drawn as ordinary map shapes, so
   the layer stays sharp at every zoom and while the globe spins. A coarser set is used while the globe is moving. */
const AGE_TH=d3.range(0,180,10),ageCol=a=>d3.interpolateViridis(1-Math.min(1,(a+5)/180));
function ageSample(G,lon,lat){const x=(lon-G.x0)/G.step,y=(lat-G.y0)/G.step,x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0;let s=0,w=0;
  for(const [dx,dy,ww] of [[0,0,(1-fx)*(1-fy)],[1,0,fx*(1-fy)],[0,1,(1-fx)*fy],[1,1,fx*fy]]){const r=y0+dy;if(r<0||r>=G.h)continue;const v=G.a[r*G.w+(((x0+dx)%G.w)+G.w)%G.w];if(v!==255){s+=v*ww;w+=ww;}}return w>0.5?s/w:-1;}
/* f = keep every f-th grid point, averaging the 3x3 block around it. Empty cells (land, no data) are then filled from
   their neighbours so band edges don't crowd together at coasts, and the bands are clipped to the real data edge. */
function ageBands(G,f){const n=G.w-1,w=Math.floor(n/f)+1,h=Math.floor((G.h-1)/f)+1,v=new Float64Array(w*h),ok=new Float64Array(w*h),st=G.step*f;
  for(let r=0;r<h;r++)for(let c=0;c<w;c++){let s=0,k=0,m=0;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const R=r*f+dr;if(R<0||R>=G.h)continue;m++;const x=G.a[R*G.w+((c*f+dc)%n+n)%n];if(x!==255){s+=x;k++;}}
    const i=r*w+c;if(k*2>=m){v[i]=s/k;ok[i]=1;}else v[i]=NaN;}
  for(let pass=0;pass<3;pass++){const u=v.slice();for(let r=0;r<h;r++)for(let c=0;c<w;c++){const i=r*w+c;if(!isNaN(v[i]))continue;let s=0,k=0;
    for(const [dr,dc] of [[-1,0],[1,0],[0,-1],[0,1]]){const R=r+dr;if(R<0||R>=h)continue;const x=v[R*w+((c+dc)%(w-1)+(w-1))%(w-1)];if(!isNaN(x)){s+=x;k++;}}if(k)u[i]=s/k;}v.set(u);}
  for(let i=0;i<v.length;i++)if(isNaN(v[i]))v[i]=-1;
  const ll=([x,y])=>[Math.max(-180,Math.min(180,G.x0+(x-.5)*st)),Math.max(-90,Math.min(90,G.y0+(y-.5)*st))],geo=c=>({type:'MultiPolygon',coordinates:c.coordinates.map(p=>p.map(r=>r.map(ll)))});
  return{mask:geo(d3.contours().size([w,h]).contour(ok,.5)),bands:d3.contours().size([w,h]).thresholds(AGE_TH)(v).map(c=>({col:ageCol(c.value),g:geo(c)}))};}
function ageDraw(fast){const G=D.ageg;if(!G){needAgeGrid();return;}
  if(!D.ageB)D.ageB={fine:ageBands(G,2),fast:ageBands(G,4)};const B=D.ageB[fast||(S.spin&&!S.sel)?'fast':'fine'];
  ctx.save();ctx.beginPath();path(B.mask);ctx.clip();for(const b of B.bands){ctx.beginPath();path(b.g);ctx.fillStyle=b.col;ctx.fill();}ctx.restore();}

/* ---------- drawing ---------- */
let pastData=null,cityHits=[];
function label(boxes,txt,x,y,font,fill,halo,alpha=1){if(alpha<=0.05)return false;ctx.font=font;const w=ctx.measureText(txt).width,h=parseInt(font.match(/(\d+)px/)[1])+2,b=[x-w/2-3,y-h/2-2,w+6,h+4];
  if(b[0]<2||b[0]+b[2]>W-2||b[1]<2||b[1]+b[3]>H-2)return false;
  for(const o of boxes)if(b[0]<o[0]+o[2]&&b[0]+b[2]>o[0]&&b[1]<o[1]+o[3]&&b[1]+b[3]>o[1])return false;
  boxes.push(b);ctx.globalAlpha=alpha;ctx.lineJoin='round';ctx.lineWidth=S.a11y?5:3.5;ctx.strokeStyle=halo||'rgba(7,13,24,.9)';ctx.strokeText(txt,x,y);ctx.fillStyle=fill;ctx.fillText(txt,x,y);ctx.globalAlpha=1;return true;}
const LF=(w,px)=>`${w} ${S.a11y?px+3:px}px Inter`;
function arrow(p,v,col,lw){const lat=p[1]*RAD,L=0.05;const q=[p[0]+v[0]*L/Math.max(.2,Math.cos(lat)),p[1]+v[1]*L];const a=proj(p),b=proj(q);if(!a||!b)return;const ang=Math.atan2(b[1]-a[1],b[0]-a[0]),hl=4.5;
  ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(b[0]-hl*Math.cos(ang-.5),b[1]-hl*Math.sin(ang-.5));ctx.moveTo(b[0],b[1]);ctx.lineTo(b[0]-hl*Math.cos(ang+.5),b[1]-hl*Math.sin(ang+.5));ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.stroke();}
function strokeBounds(sel,widthBase){for(const key in D.byCls){const cls=key.replace('_o',''),st=BST[cls]||{c:'#fff',d:[]},orog=key.endsWith('_o');ctx.beginPath();path({type:'MultiLineString',coordinates:D.byCls[key]});
  ctx.setLineDash(st.d);ctx.strokeStyle=st.c;ctx.globalAlpha=orog?0.45:1;ctx.lineWidth=(orog?0.8:widthBase)*(S.a11y?1.6:1);ctx.stroke();}ctx.setLineDash([]);ctx.globalAlpha=1;}
function draw(fast){
  if(!W)return;fast=fast||S.busy;ctx.clearRect(0,0,W,H);const v=S.view,narrow=W<=600,boxes=narrow?[]:[[W-Math.max(3*W/100,10)-52,0,60,210]];cityHits=[];
  ctx.beginPath();path({type:'Sphere'});ctx.fillStyle=v==='past'?'#0d2d4a':v==='plates'?'#0c2238':'#10406a';ctx.fill();
  const gstep=S.k>=6?5:S.k>=3?10:15;ctx.beginPath();path(d3.geoGraticule().step([gstep,gstep])());ctx.strokeStyle='rgba(255,255,255,.08)';ctx.lineWidth=.5;ctx.stroke();
  const L=(fast||!D.land50)?D.land110:D.land50;
  if(v!=='past'&&S.layers.age)ageDraw(fast);
  if(v==='earth'&&L){if(fast||!D.cgroups){ctx.beginPath();path(L);ctx.fillStyle='#d8cfa8';ctx.fill();}else D.cgroups.forEach((g,i)=>{ctx.beginPath();for(const f of g)path(f);ctx.fillStyle=LANDC[i];ctx.fill();});}
  if(v==='plates'&&D.plates){for(const p of D.plates){ctx.beginPath();path(p.f);ctx.fillStyle=p.col;ctx.globalAlpha=S.layers.age?0.22:(S.sel&&S.sel.plate===p?0.95:0.68);ctx.fill();}ctx.globalAlpha=1;
    if(L){ctx.beginPath();path(L);ctx.fillStyle='rgba(255,255,255,.12)';ctx.fill();ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=.6;ctx.stroke();}}
  if(v==='past')drawPast(fast);
  const night=v==='earth'?S.layers.night:v==='plates'?S.layers.nightP:false;
  if(night&&!S.a11y){const s=sunPos(new Date()),c=[s[0]+180,-s[1]];ctx.beginPath();path(d3.geoCircle().center(c).radius(90)());ctx.fillStyle='rgba(2,6,22,.26)';ctx.fill();ctx.beginPath();path(d3.geoCircle().center(c).radius(96)());ctx.fillStyle='rgba(2,6,22,.1)';ctx.fill();}
  if(v==='earth'&&L){if(S.k>=2.5&&!fast){if(!D.admin1)need('admin1','data/admin1.json',j=>topojson.mesh(j,j.objects.adm1l),'province borders');else{ctx.beginPath();path(D.admin1);ctx.strokeStyle='rgba(255,255,255,.38)';ctx.lineWidth=.6;ctx.setLineDash([3,3]);ctx.stroke();ctx.setLineDash([]);}}
    ctx.beginPath();path(fast||!D.borders50?D.borders110:D.borders50);ctx.strokeStyle='rgba(20,14,4,.55)';ctx.lineWidth=S.a11y?3:2.2;ctx.stroke();ctx.strokeStyle='rgba(255,255,255,.88)';ctx.lineWidth=S.a11y?1.4:.9;ctx.stroke();}
  if(D.bounds&&(v==='plates'||(v==='earth'&&S.layers.bounds)))strokeBounds(null,v==='plates'?2:1.4);
  if(v==='plates'&&S.layers.arrows&&D.pgrid){const g=D.pgrid,st=Math.max(1,Math.round((S.k<1.6?15:S.k<3?9:S.k<7?4.5:1.5)*(fast?2:1)/g.step));
    for(let i=0;i<g.ny;i+=st){const lat=g.lat0+i*g.step;const sj=Math.max(1,Math.round(st/Math.max(.25,Math.cos(lat*RAD))));
      for(let j=0;j<g.nx;j+=sj){const lon=g.lon0+j*g.step,p=[lon,lat];if(!vis(p,.08))continue;const code=g.codes[g.g.charCodeAt(i*g.nx+j)-48];const ve=eulerVel(code,lon,lat)||gridVel(lon,lat);if(ve)arrow(p,ve,'rgba(255,255,255,.9)',S.a11y?1.8:1.2);}}
    if(!fast){const px=0.05*50*RAD*proj.scale();boxes.push([8,H-50,px+130,36]);S._key=1;}else S._key=0;}else S._key=0;
  if(v!=='past'){
    if(S.layers.volcanoes&&D.volcanoes){const s=Math.min(6,(S.a11y?4:3)+S.k*.25);ctx.lineWidth=1;
      for(const o of D.volcanoes){const p=[o[5],o[6]];if(!vis(p))continue;const [x,y]=proj(p);ctx.beginPath();ctx.moveTo(x,y-s);ctx.lineTo(x+s,y+s*.8);ctx.lineTo(x-s,y+s*.8);ctx.closePath();ctx.fillStyle='#ff4060';ctx.fill();ctx.strokeStyle='#fff';ctx.stroke();}
}
    if(S.layers.quakes&&D.quakes){for(const q of D.quakes){const p=[q[0],q[1]];if(!vis(p))continue;const [x,y]=proj(p);ctx.beginPath();ctx.arc(x,y,Math.max(2,(q[3]-3.5)*2.2),0,7);ctx.fillStyle=QC(q[2]);ctx.globalAlpha=.85;ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=.7;ctx.stroke();}}
  }
  if(S.sel&&v!=='past'&&vis(S.sel.p)){const [x,y]=proj(S.sel.p);ctx.beginPath();ctx.arc(x,y,8,0,7);ctx.strokeStyle='#fff';ctx.lineWidth=2.5;ctx.stroke();ctx.beginPath();ctx.arc(x,y,3,0,7);ctx.fillStyle='#ff7a3d';ctx.fill();}
  ctx.textAlign='center';ctx.textBaseline='middle';
  if(!fast){
    if(S.sel&&S.sel.name&&v!=='past'&&vis(S.sel.p)){const xy=proj(S.sel.p);label(boxes,S.sel.name,xy[0],xy[1]-17,LF(700,14),'#ffa36b');}
    if(v==='past')pastLabels(boxes);
    if(v==='plates'&&D.plates){for(const p of D.plates.slice().sort((a,b)=>b.a-a.a)){if(p.a<4e6/(S.k*S.k)||!vis(p.c,.1))continue;const xy=proj(p.c);label(boxes,p.name,xy[0],xy[1],LF(600,13),'#fff',null,limbA(p.c));}}
    if(v==='earth'&&D.countries){const thr=0.004/(S.k*S.k);for(const c of D.countries){if(c.a<thr)break;if(!vis(c.c,.05))continue;const xy=proj(c.c);label(boxes,c.name.toUpperCase(),xy[0],xy[1],LF(600,11),'#fff','rgba(40,30,10,.9)',limbA(c.c));}}
    if(v!=='past'&&S.layers.cities&&D.cities){const lim=S.k<1.5?0:S.k<2.5?1:S.k<4?2:S.k<7?3:S.k<12?4:S.k<18?5:6;let n=0;
      for(const c of D.cities){if(c[5]>lim)break;const p=[c[2],c[3]];if(!vis(p,.02))continue;const [x,y]=proj(p),a=limbA(p);
        if(label(boxes,c[0],x,y-11,LF(c[6]?600:500,12),'#fff',null,a)){ctx.globalAlpha=a;ctx.beginPath();ctx.arc(x,y,c[6]?3.2:2.4,0,7);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#0a1220';ctx.lineWidth=1;ctx.stroke();ctx.globalAlpha=1;cityHits.push([x,y,c]);if(++n>160)break;}}}
    if(S.k>=3)gratLabels(gstep,boxes);
  }
  if(S.slice){ctx.beginPath();path({type:'LineString',coordinates:S.slice});ctx.strokeStyle='#fff';ctx.lineWidth=2.5;ctx.setLineDash([6,4]);ctx.stroke();ctx.setLineDash([]);
    S.slice.forEach((p,i)=>{if(!vis(p))return;const [x,y]=proj(p);ctx.beginPath();ctx.arc(x,y,11,0,7);ctx.fillStyle=S.drag===i?'#ff7a3d':'#fff';ctx.fill();ctx.strokeStyle='#0a1220';ctx.lineWidth=1.5;ctx.stroke();ctx.fillStyle='#0a1220';ctx.font='700 12px Inter';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(i?'B':'A',x,y+.5);});}
  if(S.sliceA&&vis(S.sliceA)){const [x,y]=proj(S.sliceA);
    ctx.beginPath();ctx.arc(x,y,11,0,7);ctx.fillStyle='#ff7a3d';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#1a0d05';ctx.font='700 12px Inter';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('A',x,y+.5);}
  ctx.beginPath();path({type:'Sphere'});ctx.strokeStyle='rgba(140,190,255,.35)';ctx.lineWidth=1;ctx.stroke();
  if(S._key&&v==='plates')arrowKey();
  fxKick();describeView();saveState();
}
/* Pulsing rings (current eruptions, the first point of a cut) are drawn on a light overlay canvas,
   so animating them never redraws the globe itself. About 30 frames a second, and only while the globe is on screen. */
let fxRAF=0,fxT=0,stageVisible=true;
function fxKick(){if(!fxRAF)fxRAF=requestAnimationFrame(fxFrame);}
function fxFrame(){fxRAF=0;fctx.clearRect(0,0,W,H);
  const er=S.view!=='past'&&S.layers.volcanoes&&D.volcanoes&&D.erupting&&eruptFresh(),sa=S.sliceA&&vis(S.sliceA);if(!er&&!sa)return;
  const anim=!S.a11y&&!reduced,now=performance.now();
  if(er){const s=Math.min(6,(S.a11y?4:3)+S.k*.25),ph=anim?(now/1100)%1:.25;fctx.lineWidth=2;
    for(const e of D.erupting.e){const p=[e[1],e[2]];if(!vis(p))continue;const [x,y]=proj(p);fctx.beginPath();fctx.arc(x,y,s+3+ph*10,0,7);fctx.strokeStyle=`rgba(255,64,96,${1-ph})`;fctx.stroke();}}
  if(sa){const [x,y]=proj(S.sliceA),ph=anim?(now/900)%1:.25;fctx.beginPath();fctx.arc(x,y,10+ph*14,0,7);fctx.strokeStyle=`rgba(255,122,61,${1-ph})`;fctx.lineWidth=2;fctx.stroke();}
  if(anim&&stageVisible&&!document.hidden){clearTimeout(fxT);fxT=setTimeout(()=>{fxT=0;fxKick();},33);}}
/* Text alternative for the canvas (read by screen readers with the globe's label), updated after the view settles. */
let dvT=0;function describeView(){if(dvT)return;dvT=setTimeout(()=>{dvT=0;if(S.spin){$('srView').textContent=`${NAMES[S.view]} view. The globe is turning slowly; pause it with the pause button to explore.`;return;}const c=center(),cn=S.view!=='past'?countryAt(c):null,on=CHIPS[S.view].filter(([k])=>S.layers[k]).map(([,n])=>n.toLowerCase());
  let t=`${NAMES[S.view]} view, centred on ${coordStr(c)}${cn?' ('+cn+')':''}, zoom ${S.k.toFixed(1)}.`;
  if(S.view==='past')t+=` Showing ${Math.round(S.t)?Math.round(S.t)+' million years ago':'today'}.`;
  if(on.length)t+=` Layers on: ${on.join(', ')}.`;
  if(S.view!=='past'&&S.layers.quakes&&D.quakes){const vq=D.quakes.filter(q=>{if(!vis([q[0],q[1]]))return false;const xy=proj([q[0],q[1]]);return xy[0]>=0&&xy[0]<=W&&xy[1]>=0&&xy[1]<=H;});t+=` ${vq.length} recent earthquakes on screen${vq.length?', the largest magnitude '+d3.max(vq,q=>q[3]).toFixed(1):''}.`;}
  if(S.sel)t+=` Selected: ${S.sel.name||coordStr(S.sel.p)}.`;
  $('srView').textContent=t;},800);}
new IntersectionObserver(es=>{stageVisible=es[es.length-1].isIntersecting;if(stageVisible)draw();}).observe(stage);
function arrowKey(){const px=0.05*50*RAD*proj.scale(),x=16,y=H-32;ctx.fillStyle='rgba(7,13,24,.88)';ctx.fillRect(x-8,y-16,px+124,32);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+px,y);ctx.lineTo(x+px-5,y-3);ctx.moveTo(x+px,y);ctx.lineTo(x+px-5,y+3);ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle='#fff';ctx.font=LF(500,12);ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText('= '+fSpeed(50).replace(' per year','/yr'),x+px+6,y);}
function gratLabels(st,boxes){const c=center();ctx.font=LF(500,11);for(let lat=-80;lat<=80;lat+=st){const p=[c[0],lat];if(!vis(p,.1))continue;const xy=proj(p);label(boxes,Math.abs(lat)+'°'+(lat>0?'N':lat<0?'S':''),xy[0]+18,xy[1]-7,LF(500,11),'#bcd0ea',null,limbA(p)*.9);}
  for(let lon=-180;lon<180;lon+=st){const p=[lon,c[1]];if(!vis(p,.1))continue;const xy=proj(p);label(boxes,Math.abs(lon)+'°'+(lon>0?'E':lon<0?'W':''),xy[0],xy[1]+12,LF(500,11),'#bcd0ea',null,limbA(p)*.9);}}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let fullT;function settle(){clearTimeout(fullT);fullT=setTimeout(()=>{S.busy=false;draw();},140);}

/* ---------- interaction ---------- */
let lastT=d3.zoomIdentity,prog=false;
function hitMarker(xy){if(!S.slice)return -1;for(let i=0;i<2;i++){const p=S.slice[i];if(!vis(p))continue;const q=proj(p);if(Math.hypot(q[0]-xy[0],q[1]-xy[1])<22)return i;}return -1;}
const zoom=d3.zoom().scaleExtent([0.8,MAXK]).clickDistance(6)
 .filter(e=>{if(e.type==='wheel')return true;if(e.button)return false;const r=cv.getBoundingClientRect(),t=e.touches?e.touches[0]:e;if(!t)return true;return !(e.touches&&e.touches.length>1)&&hitMarker([t.clientX-r.left,t.clientY-r.top])>=0?false:true;})
 .on('start',e=>{if(e.sourceEvent){setSpin(false);hideHint();}S.busy=true;})
 .on('zoom',e=>{const t=e.transform;if(prog){lastT=t;S.k=t.k;proj.scale(base*S.k);draw(true);return;}
   if(Math.abs(t.k-lastT.k)<1e-9){const sc=proj.scale(),r=proj.rotate();proj.rotate([r[0]+(t.x-lastT.x)/sc*DEG,Math.max(-89,Math.min(89,r[1]-(t.y-lastT.y)/sc*DEG)),r[2]]);}
   else{let pt=null;const se=e.sourceEvent;if(se){const r=cv.getBoundingClientRect();if(se.touches&&se.touches.length>1)pt=[(se.touches[0].clientX+se.touches[1].clientX)/2-r.left,(se.touches[0].clientY+se.touches[1].clientY)/2-r.top];else if(se.clientX!=null)pt=[se.clientX-r.left,se.clientY-r.top];}
     const g0=pt&&Math.hypot(pt[0]-W/2,pt[1]-H/2)<proj.scale()?proj.invert(pt):null;S.k=t.k;proj.scale(base*S.k);
     if(g0){const q=proj(g0);if(q){const sc=proj.scale(),r=proj.rotate();proj.rotate([r[0]+(pt[0]-q[0])/sc*DEG,Math.max(-89,Math.min(89,r[1]-(pt[1]-q[1])/sc*DEG)),r[2]]);}}}
   lastT=t;draw(true);})
 .on('end',()=>{settle();});
d3.select(cv).call(zoom).on('dblclick.zoom',null);
/* marker dragging */
cv.addEventListener('pointerdown',e=>{const r=cv.getBoundingClientRect(),i=hitMarker([e.clientX-r.left,e.clientY-r.top]);if(i<0)return;S.drag=i;cv.setPointerCapture(e.pointerId);e.preventDefault();e.stopPropagation();draw();});
cv.addEventListener('pointermove',e=>{if(S.drag==null)return;const r=cv.getBoundingClientRect(),p=proj.invert([e.clientX-r.left,e.clientY-r.top]);if(p){S.slice[S.drag]=p;draw(true);}});
cv.addEventListener('pointerup',e=>{if(S.drag==null)return;const i=S.drag;S.drag=null;suppressClick=true;setTimeout(()=>suppressClick=false,50);setSlice(S.slice[0],S.slice[1],'drag');});
let suppressClick=false;
function setSpin(v){S.spin=v&&!S.a11y;$('zspin').textContent=S.spin?'❚❚':'▶';$('zspin').setAttribute('aria-label',S.spin?'Pause spinning':'Spin the globe');}
$('zspin').onclick=()=>setSpin(!S.spin);
$('zin').onclick=()=>{setSpin(false);d3.select(cv).transition().duration(300).call(zoom.scaleBy,1.8);};
$('zout').onclick=()=>{setSpin(false);d3.select(cv).transition().duration(300).call(zoom.scaleBy,1/1.8);};
$('zreset').onclick=()=>{clearSel();flyTo([center()[0],15],1,true);};
function flyTo(p,k,thenSpin){setSpin(false);k=Math.min(MAXK,k);const r0=proj.rotate(),k0=S.k,r1=[-p[0],-p[1]];let dl=r1[0]-r0[0];dl=((dl+540)%360)-180;const ir=d3.interpolate([r0[0],r0[1]],[r0[0]+dl,r1[1]]),ik=d3.interpolate(k0,k);
  const dur=reduced||S.a11y?1:1100;S.busy=true;const tm=d3.timer(el=>{const t=Math.min(1,el/dur),e=d3.easeCubicInOut(t),out=Math.sin(Math.PI*t)*Math.min(.6,Math.abs(dl)/180);
    const r=ir(e);proj.rotate([r[0],r[1],0]);S.k=ik(e)*(1-out*0.6);proj.scale(base*S.k);draw(true);if(t>=1){tm.stop();S.k=k;prog=true;d3.select(cv).call(zoom.transform,d3.zoomIdentity.scale(k));prog=false;S.busy=false;if(thenSpin)setSpin(true);draw();}});}
cv.addEventListener('click',e=>{if(suppressClick)return;const r=cv.getBoundingClientRect(),xy=[e.clientX-r.left,e.clientY-r.top];const dx=xy[0]-W/2,dy=xy[1]-H/2;if(dx*dx+dy*dy>proj.scale()**2)return;const p=proj.invert(xy);if(!p)return;setSpin(false);
  if(S.sliceMode){if(!S.sliceA){S.sliceA=p;banner('Point A placed. Step 2 of 2: tap where the cut ends.','Cancel',cancelSlice);pulse();}else setSlice(S.sliceA,p,'own');return;}
  if(S.view==='past')return pastTap(p);
  const hit=hitTest(xy);if(hit)return hit();inspect(p);});
function hitTest(xy){const near=(p,rad)=>{if(!vis(p))return false;const q=proj(p);return Math.hypot(q[0]-xy[0],q[1]-xy[1])<rad;};
  if(S.view!=='past'&&S.layers.quakes&&D.quakes){let best=null,bm=-1;for(const q of D.quakes)if(near([q[0],q[1]],13)&&q[3]>bm){bm=q[3];best=q;}if(best)return()=>showQuake(best);}
  if(S.view!=='past'&&S.layers.volcanoes&&D.volcanoes){for(const o of D.volcanoes)if(near([o[5],o[6]],13))return()=>showVolcano(o);}
  for(const [x,y,c] of cityHits)if(Math.hypot(x-xy[0],y-xy[1])<18)return()=>inspect([c[2],c[3]],c);return null;}
/* keyboard */
cv.addEventListener('keydown',e=>{const r=proj.rotate(),st=10/S.k;let used=true;
  if(e.key==='ArrowLeft')proj.rotate([r[0]+st,r[1]]);else if(e.key==='ArrowRight')proj.rotate([r[0]-st,r[1]]);else if(e.key==='ArrowUp')proj.rotate([r[0],Math.max(-89,r[1]-st)]);else if(e.key==='ArrowDown')proj.rotate([r[0],Math.min(89,r[1]+st)]);
  else if(e.key==='+'||e.key==='=')$('zin').click();else if(e.key==='-')$('zout').click();else if(e.key==='Enter'){S.view==='past'?pastTap(center()):inspect(center());}else used=false;
  if(used){e.preventDefault();setSpin(false);draw();}});
let lastSpin=0;
d3.timer(t=>{if(!S.spin||S.busy||document.hidden||!stageVisible||!D.land110)return;if(t-lastSpin<66)return;const dtt=Math.min(150,t-lastSpin);lastSpin=t;const r=proj.rotate();proj.rotate([r[0]+.0036*dtt,r[1]]);draw(!D.land50);});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw();});
function hideHint(){$('hint').style.opacity=0;}
setTimeout(hideHint,4500);

/* ---------- info card ---------- */
function clearSel(){S.sel=null;$('iTitle').textContent='Tap anywhere on the globe';$('iSub').textContent='See which plate it sits on, how fast it moves, and how close the nearest plate edge is. Tap an earthquake or volcano for its details.';$('iFacts').innerHTML='';$('iClose').hidden=true;$('iActs').hidden=true;$('iOff').innerHTML='';pastCity();draw();}
$('iClose').onclick=clearSel;
function slots(n){$('iFacts').innerHTML=Array.from({length:n},(_,i)=>`<div class="fact wait" id="f${i}"><b>Loading place</b><span>details are on their way</span></div>`).join('');}
function fill(i,b,s){const el=$('f'+i);if(!el)return;el.classList.remove('wait');el.innerHTML=`<b>${esc(b)}</b><span>${esc(s)}</span>`;}
function hide(i){const el=$('f'+i);if(el)el.remove();}
function coordStr(p){return`${Math.abs(p[1]).toFixed(2)}°${p[1]>=0?'N':'S'}, ${Math.abs(p[0]).toFixed(2)}°${p[0]>=0?'E':'W'}`;}
async function oceanName(p){const m=await need('marine','data/marine.json',j=>{j.features=j.features.filter(f=>f.geometry);j.features.forEach(f=>{const n=f.properties.name||'';if(n===n.toUpperCase())f.properties.name=n.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());const g=f.geometry,fix=poly=>d3.geoArea({type:'Polygon',coordinates:poly})>2*Math.PI?poly.map(r=>r.slice().reverse()):poly;if(g.type==='Polygon')g.coordinates=fix(g.coordinates);else if(g.type==='MultiPolygon')g.coordinates=g.coordinates.map(fix);});return j.features.sort((a,b)=>d3.geoArea(a)-d3.geoArea(b));},'sea names').catch(()=>null);
  if(!m)return null;const f=m.find(f=>d3.geoContains(f,p));return f&&f.properties.name;}
async function inspect(p,city,title){
  const pl=plateAt(p);S.sel={kind:'place',p,plate:pl,name:city?city[0]:title||null,city:city||null,title:title||null};$('iClose').hidden=false;$('iActs').hidden=false;draw();pastCity();
  $('iOff').innerHTML=officialLinks(p,null,'This page shows long-term patterns, not current danger.');$('iTitle').textContent=city?`${city[0]}, ${city[7]?city[7]+', ':''}${city[1]}`:title||'Loading place…';$('iSub').textContent=coordStr(p);slots(7);
  weatherAt(p).then(w=>{if(S.sel&&S.sel.p===p)fill(6,w[0],localTime(w[2])+w[1]);}).catch(()=>hide(6));
  const ve=velAt(p,pl),sp=ve?Math.hypot(ve[0],ve[1]):null,dir=ve?compass(Math.atan2(ve[0],ve[1])*DEG):'';
  if(pl)fill(0,pl.name+' plate',`${mi()?(pl.a*0.386102/1e6).toFixed(1)+' million sq mi':(pl.a/1e6).toFixed(1)+' million km²'} · ${(pl.a/510e6*100).toFixed(1)}% of Earth`);else hide(0);
  const nb=nearestBound(p);
  if(sp!=null)fill(1,fSpeed(sp)+' vs the mantle',`heading ${dir}. In 80 years that's about ${fLife(sp)}.${nb?` Against the neighbouring plate at the nearest edge: ${fSpeed(nb.b.v)}.`:''} ${TecLib.speedConfidence(pl&&D.euler?D.euler[pl.code]:null,sp,fSpeed).text}`);else hide(1);
  if(nb)fill(2,fDist(nb.km)+' to the nearest plate edge',`${(BST[nb.b.cls]||{n:'Plate boundary'}).n}${nb.b.orog?', inside a wide mountain belt':''}`);else hide(2);
  await needElev();const el=gridAt(D.elev,p[0],p[1]);
  $('iSub').textContent=coordStr(p)+(el!=null?` · ${el<0?fElev(el)+' below sea level':fElev(el)+' above sea level'}`:'');
  if(!city&&!title){const nc=nearestCity(p);let t;if(el!=null&&el<0){const o=await oceanName(p);t=o?(nc&&nc.km<80?`${o}, near ${nc.c[0]}`:o):'Open ocean';}else t=nc?(nc.km<25?`${nc.c[0]}, ${nc.c[1]}`:`${fDist(nc.km)} from ${nc.c[0]}, ${nc.c[1]}`):'Remote area';
    if(S.sel&&S.sel.p===p){$('iTitle').textContent=t;if(nc&&nc.km<25){S.sel.name=nc.c[0];S.sel.city=nc.c;}}}
  needM5().then(j=>{let n=0,big=0;for(const q of j.q){if(Math.abs(q[1]-p[1])>3)continue;if(d3.geoDistance(p,[q[0],q[1]])*R_KM<250){n++;big=Math.max(big,q[3]);}}
    fill(3,n?`${n} big earthquake${n>1?'s':''} nearby`:'No big earthquakes nearby',`${n?'magnitude 5+ within '+fDist(250)+', largest M'+big.toFixed(1):'none of magnitude 5+ within '+fDist(250)} from ${j.from.slice(0,4)} to ${new Date(j.to).toLocaleDateString(undefined,{month:'short',year:'numeric'})}`);}).catch(()=>hide(3));
  need('volcanoes','data/volcanoes.json',null,'volcanoes').then(vs=>{let b=null,bd=1e9;for(const o of vs){const d=d3.geoDistance(p,[o[5],o[6]]);if(d<bd){bd=d;b=o;}}
    if(b)fill(4,fDist(bd*R_KM)+' to the nearest volcano',`${b[0]} (${b[1]}), ${String(b[2]).toLowerCase()}${b[3]&&b[3]!=='Unknown'?', last erupted '+(b[3]<0?Math.abs(b[3])+' BCE':b[3]):''}`);}).catch(()=>hide(4));
  if(el!=null&&el<-200){needAgeGrid().then(G=>{const a=ageSample(G,p[0],p[1]);if(a>=0)fill(5,`Seafloor about ${Math.max(1,Math.round(a))} million years old`,a<10?'very young: close to a spreading ridge':a>150?'some of the oldest seafloor on Earth':'formed at a ridge and slowly carried here');else hide(5);}).catch(()=>hide(5));}else hide(5);
}
/* Weather for the tapped place: current conditions and the next 3 days from Open-Meteo (free for non-commercial use,
   CC BY 4.0, readable from the browser, no key). Asked only when a place is tapped; the answer is kept for 10 minutes. */
const WX='https://api.open-meteo.com/v1/forecast',wxCache=new Map();
const WMO=c=>c===0?'clear sky':c<=1?'mainly clear':c===2?'partly cloudy':c===3?'overcast':c<=48?'fog':c<=55?'drizzle':c<=57?'freezing drizzle':c<=65?'rain':c<=67?'freezing rain':c<=77?'snow':c<=82?'rain showers':c<=86?'snow showers':c===95?'thunderstorm':'thunderstorm with hail';
// The place's clock, worked out when the card opens (not when the weather was cached).
function localTime(tz){if(!tz||tz==='GMT'||tz==='UTC')return'';try{return`Local time ${new Date().toLocaleString(undefined,{timeZone:tz,weekday:'short',hour:'numeric',minute:'2-digit'})}. `;}catch(e){return'';}}
function weatherAt(p){const f=mi(),key=p[1].toFixed(1)+','+p[0].toFixed(1)+f,hit=wxCache.get(key);if(hit&&Date.now()-hit.t<6e5)return hit.v;
  const u=`${WX}?latitude=${p[1].toFixed(3)}&longitude=${p[0].toFixed(3)}&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=4${f?'&temperature_unit=fahrenheit&wind_speed_unit=mph':''}`;
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),12000);
  const v=fetch(u,{signal:ac.signal}).then(r=>{if(!r.ok)throw 0;return r.json();}).then(j=>{const c=j.current,d=j.daily,T=x=>Math.round(x)+(f?' °F':' °C');
    if(!c||typeof c.temperature_2m!=='number'||!d||!Array.isArray(d.time))throw 0;
    const days=d.time.slice(1,4).map((t,i)=>`${new Date(t+'T12:00:00').toLocaleDateString(undefined,{weekday:'short'})} ${Math.round(d.temperature_2m_min[i+1])}–${T(d.temperature_2m_max[i+1])} ${WMO(d.weather_code[i+1])}`);
    return[`${T(c.temperature_2m)} now, ${WMO(c.weather_code)}`,`Wind ${Math.round(c.wind_speed_10m)} ${f?'mph':'km/h'}. Next days: ${days.join(' · ')}. Weather: Open-Meteo.com`,j.timezone];}).finally(()=>clearTimeout(to));
  wxCache.set(key,{t:Date.now(),v});v.catch(()=>wxCache.delete(key));return v;}
function countryAt(p){if(D.c50){const f=D.c50.features.find(f=>d3.geoContains(f,p));if(f&&f.properties.name)return SHORT[f.properties.name]||f.properties.name;}const nc=nearestCity(p,400);return nc?nc.c[1]:null;}
function officialLinks(p,extra,lead){const c=countryAt(p),L=(extra||[]).concat(TecLib.agenciesFor(c));
  return`<p class="note official"><b>Not a warning service.</b> ${lead||'Locations and magnitudes can be revised.'} For official information${c&&TecLib.national(c)?' in '+esc(c):''}: ${L.map(a=>`<a href="${esc(a.url)}" rel="noopener" target="_blank">${esc(a.name)}</a>`).join(' · ')}.</p>`;}
function showQuake(q){S.sel={kind:'quake',q,p:[q[0],q[1]],name:'M'+q[3].toFixed(1)};$('iClose').hidden=false;$('iActs').hidden=false;draw();
  $('iTitle').textContent=`Magnitude ${q[3].toFixed(1)} earthquake`;$('iSub').textContent=`${q[5]||coordStr([q[0],q[1]])} · ${new Date(q[4]).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})}`;
  $('iFacts').innerHTML=`<div class="fact"><b>${esc(fDist(q[2]))} deep</b><span>${q[2]<70?'shallow: inside the plate or at its edge':q[2]<300?'intermediate: inside a sinking plate':'deep: far down a sinking plate'}</span></div><div class="fact"><b>${esc(coordStr([q[0],q[1]]))}</b><span>Source: USGS${D.qLive?'':' (saved copy)'}</span></div>`;$('iOff').innerHTML=officialLinks([q[0],q[1]],q[6]&&/^https:\/\/earthquake\.usgs\.gov\//.test(q[6])?[{name:'USGS page for this earthquake',url:q[6]}]:[]);}
function showVolcano(o){S.sel={kind:'volcano',o,p:[o[5],o[6]],name:o[0]};$('iClose').hidden=false;$('iActs').hidden=false;draw();const er=D.erupting&&D.erupting.e.find(e=>e[0]===o[0]||(Math.abs(e[1]-o[5])<.05&&Math.abs(e[2]-o[6])<.05));
  $('iTitle').textContent=o[0];$('iSub').textContent=`${o[1]} · ${coordStr([o[5],o[6]])}`;
  const asof=D.erupting?fmtDay(D.erupting.asof):'',fresh=eruptFresh(),since=er&&er[3]?' since '+esc(String(er[3]).slice(0,4)):'';
  const eb=!D.erupting?'Eruption status not loaded':er?(fresh?'Erupting, as of '+asof:'Was erupting on '+asof):(fresh?'Not on the current eruption list':'Not erupting on '+asof);
  const es=!D.erupting?'':fresh?`Smithsonian list of continuing eruptions, updated ${esc(asof)}${er?'; eruption going on'+since:''}`:`The saved eruption list is more than ${ERUPT_STALE_DAYS} days old, so this may be out of date. Check volcano.si.edu.`;
  $('iFacts').innerHTML=`<div class="fact"><b>${esc(eb)}</b><span>${es}</span></div><div class="fact"><b>${esc(o[2])}</b><span>${esc(o[4]!=null?fElev(o[4])+' high':'')}${o[3]&&o[3]!=='Unknown'?' · last eruption '+esc(o[3]<0?Math.abs(o[3])+' BCE':o[3]):''}</span></div>`;$('iOff').innerHTML=officialLinks([o[5],o[6]],[{name:'Smithsonian Global Volcanism Program',url:'https://volcano.si.edu/'}],'Eruption status can change within hours.');}
function onLayers(){return TecLib.LAYERS.filter(k=>S.layers[k]&&CHIPS[S.view].some(([c])=>c===k));}
function shareLink(what){const st={view:S.view,layers:onLayers(),z:S.k};
  if(what==='place'&&S.sel)st.place=S.sel.p;
  if(what==='place'&&S.sel&&S.sel.city)st.place=[S.sel.city[2],S.sel.city[3]];
  if(what==='cut'&&S.slice){st.view=S.view==='past'?'earth':S.view;st.cut=S.slice;}
  /* follow the city itself, not the tapped point near it, so the link reopens the same city */
  if(what==='time'){st.view='past';st.t=S.t;st.layers=null;if(S.sel&&S.sel.city)st.place=[S.sel.city[2],S.sel.city[3]];}
  return TecLib.buildLink(location.href,st);}
async function copyText(u,okMsg){try{await navigator.clipboard.writeText(u);banner(okMsg||'Link copied.','OK',null,3000);}catch(e){banner('Copying was blocked here. The link: '+u,'OK');}}
$('copyLink').onclick=()=>{if(S.sel)copyText(shareLink('place'));};
$('copyCut').onclick=()=>{if(S.slice)copyText(shareLink('cut'),'Link to this cross-section copied.');};
$('copyTime').onclick=()=>copyText(shareLink('time'),'Link to this moment copied.');

/* ---------- cross-section ---------- */
function pulse(){fxKick();}
let bTimer;function banner(t,lbl,fn,ms){clearTimeout(bTimer);const b=$('banner');if(!t){b.classList.remove('show');return;}$('bText').textContent=t;$('bBtn').textContent=lbl||'OK';$('bBtn').onclick=fn||(()=>banner(''));b.classList.remove('show');void b.offsetWidth;b.classList.add('show');hideHint();if(ms)bTimer=setTimeout(()=>banner(''),ms);}
function cancelSlice(){S.sliceMode=false;S.sliceA=null;$('sliceBtn').textContent='Draw your own';$('sliceBtn').classList.remove('acc');banner('Cut cancelled.','OK',null,2500);draw();}
$('sliceBtn').onclick=()=>{if(S.sliceMode)return cancelSlice();if(S.view==='past')setView('earth',true);S.sliceMode=true;S.sliceA=null;S.slice=null;setSpin(false);$('sliceBtn').textContent='Cancel drawing';$('sliceBtn').classList.add('acc');
  stage.scrollIntoView({behavior:reduced?'auto':'smooth',block:'center'});banner('Step 1 of 2: tap where the cut starts.','Cancel',cancelSlice);draw();};
document.querySelectorAll('[data-pre]').forEach(b=>b.onclick=()=>{if(S.view==='past')setView('earth',true);const [a,c]=PRESETS[b.dataset.pre];setSlice(a,c);flyTo(d3.geoInterpolate(a,c)(.5),2.2);});
async function setSlice(a,b,how){S.sliceMode=false;S.sliceA=null;$('sliceBtn').textContent='Draw your own';$('sliceBtn').classList.remove('acc');
  const len=d3.geoDistance(a,b)*R_KM;if(len>18900){S.slice=null;banner('That cut is too long: its ends are almost opposite each other on the globe. Pick ends closer together.','OK');draw();return;}if(len<50){if(how==='drag'){draw();return;}S.sliceMode=true;S.sliceA=a;pulse();banner('Point B is too close to A. Tap somewhere farther away.','Cancel',cancelSlice);return;}
  if(how==='own')banner('Cut drawn from A to B. Working out what is underneath…','OK');
  S.slice=[a,b];draw();$('sliceCard').hidden=false;$('sTitle').textContent='Cross-section, '+fDist(len)+' long';$('sSub').textContent='Working it out…';
  let cat;try{[cat]=await Promise.all([needM5(),needElev()]);}catch(e){$('sSub').textContent="Couldn't load the data for this cut.";return;}
  const N=240,ip=d3.geoInterpolate(a,b),samp=d3.range(N+1).map(i=>ip(i/N)),elev=samp.map(p=>gridAt(D.elev,p[0],p[1])||0);
  const A=v3(a),B=v3(b);let n=cr(A,B);const nl=Math.hypot(...n);n=n.map(x=>x/nl);const T=cr(n,A),ang=d3.geoDistance(a,b);
  const qs=[];for(const q of cat.q){const Q=v3(q),xt=Math.asin(Math.max(-1,Math.min(1,dt(Q,n))))*R_KM;if(Math.abs(xt)>150)continue;const at=Math.atan2(dt(Q,T),dt(Q,A));if(at<0||at>ang)continue;qs.push([at/ang*len,q[2],q[3],q[0],q[1],xt]);}
  const marks=[];samp.forEach((p,i)=>{let bb=null,bd=60/R_KM;for(const bo of D.bounds){if(bo.orog)continue;for(let k=0;k<bo.pts.length-1;k++){if(Math.abs(bo.pts[k][1]-p[1])>3)continue;const d=segDist(p,bo.pts[k],bo.pts[k+1]);if(d<bd){bd=d;bb=bo;}}}if(bb){const x=i/N*len;if(!marks.some(m=>Math.abs(m.x-x)<len*0.08))marks.push({x,cls:bb.cls,i});}});
  const segs=[];let cur=null;samp.forEach((p,i)=>{if(i%4)return;const pl=plateAt(p),nm=pl?pl.name:'';if(!cur||cur.n!==nm){cur={n:nm,x0:i/N*len,x1:i/N*len};segs.push(cur);}else cur.x1=i/N*len;});
  const names=segs.map(s=>s.n).filter((x,i,a)=>x&&a.indexOf(x)===i);
  $('sSub').textContent=`Crosses the ${names.join(', ')} plate${names.length>1?'s':''} · ${qs.length} earthquakes plotted (${cat.from.slice(0,4)}–${cat.to.slice(0,4)})`;
  D.sliceData={len,elev,qs,marks,segs,a,b,from:cat.from,to:cat.to};drawSlice();interpret(samp,marks,qs,len,N);
  const go=()=>{banner('');$('sliceCard').scrollIntoView({behavior:reduced?'auto':'smooth',block:'start'});};if(how==='own')banner('Done! Your cross-section is ready below.','See it ↓',go);else if(!how)setTimeout(go,1200);}
function interpret(samp,marks,qs,len,N){const el=$('sInterp');const deep=qs.filter(q=>q[1]>=70);const sub=marks.find(m=>m.cls==='SUB'||m.cls==='OCB');
  let txt='';if(sub&&deep.length>=4){const mx=d3.mean(deep,q=>q[0]),dirB=mx>sub.x;const side=Math.max(0,Math.min(N,sub.i+(dirB?-6:6))),other=Math.max(0,Math.min(N,sub.i+(dirB?8:-8)));
      const big=(from,to,not)=>{let best=null;for(let k=Math.min(from,to);k<=Math.max(from,to);k+=2){const q=plateAt(samp[Math.max(0,Math.min(N,k))]);if(q&&q!==not&&(!best||q.a>best.a))best=q;}return best;};
      /* the sinking plate is the biggest one on the ocean side of the trench; the overriding plate is the biggest *other* plate on the far side */
      const pa=big(sub.i,sub.i+(dirB?-40:40)),pb=big(sub.i,sub.i+(dirB?40:-40),pa);txt=`The earthquakes slope down from the trench toward ${dirB?'B':'A'}: that slanting band is the ${pa?pa.name:'ocean'} plate sinking under the ${pb?pb.name:'neighbouring'} plate, down to about ${fDist(d3.max(deep,q=>q[1]))}.`;}
  else if(marks.some(m=>m.cls==='OSR'))txt='This cut crosses a spreading ridge: new seafloor forms there, so earthquakes are few and shallow.';
  else if(marks.some(m=>m.cls==='CCB'))txt='This cut crosses a collision zone, where crust crumples and thickens into mountains.';
  else if(!qs.length)txt='This cut runs through quiet plate interiors, so there are no big earthquakes to show.';
  el.textContent=txt;el.hidden=!txt;}
function drawSlice(){const sd=D.sliceData;if(!sd)return;const box=$('sFig'),w=box.clientWidth||600,ml=50,mr=12,pw=w-ml-mr,h1=110,top=38,gap=24;
  const maxD=Math.min(700,Math.max(100,Math.ceil((d3.max(sd.qs,q=>q[1])||0)/100)*100+50)),h2=Math.max(110,Math.min(220,maxD/700*220)),H2=top+h1+gap+h2+74;
  const x=d=>ml+d/sd.len*pw,emin=Math.min(-6000,d3.min(sd.elev)),emax=Math.max(3000,d3.max(sd.elev)),ye=e=>top+h1-(e-emin)/(emax-emin)*h1,y0=ye(0),yd=d=>top+h1+gap+d/maxD*h2;
  const ve=Math.round((h1/((emax-emin)/1000))/(pw/sd.len));
  const pts=sd.elev.map((e,i)=>`${x(i/(sd.elev.length-1)*sd.len).toFixed(1)},${ye(e).toFixed(1)}`).join(' ');
  let s=`<svg viewBox="0 0 ${w} ${H2}" height="${H2}" role="img" aria-label="Cross-section of ground height and earthquake depths">`;
  s+=`<rect x="${ml}" y="${y0}" width="${pw}" height="${top+h1-y0}" fill="#14456f"/><polygon points="${ml},${top+h1} ${pts} ${ml+pw},${top+h1}" fill="#c8b98a"/>`;
  s+=`<line x1="${ml}" x2="${ml+pw}" y1="${y0}" y2="${y0}" stroke="#56b4e9" stroke-width=".8"/>`;
  s+=`<text x="${ml-6}" y="${y0+4}" text-anchor="end" font-size="11" fill="#9aabc2">0</text><text x="${ml-6}" y="${top+8}" text-anchor="end" font-size="11" fill="#9aabc2">${esc(fElev(emax).replace(/ (m|ft)$/,''))}</text><text x="${ml-6}" y="${top+h1}" text-anchor="end" font-size="11" fill="#9aabc2">−${esc(fElev(emin).replace(/ (m|ft)$/,''))}</text>`;
  sd.segs.forEach(g=>{if(!g.n||x(g.x1)-x(g.x0)<56)return;s+=`<text x="${(x(g.x0)+x(g.x1))/2}" y="${top+h1+16}" text-anchor="middle" font-size="11" fill="#e8eef7">${esc(g.n)}</text>`;});
  let lastX=-1e9,lvl=0;sd.marks.sort((a,b)=>a.x-b.x).forEach(m=>{lvl=x(m.x)-lastX<70?1-lvl:0;lastX=x(m.x);m.ly=top-8-lvl*13;});
  sd.marks.forEach(m=>{const st=BST[m.cls]||{c:'#fff'};s+=`<line x1="${x(m.x)}" x2="${x(m.x)}" y1="${top-4}" y2="${top+h1+gap+h2}" stroke="${st.c}" stroke-dasharray="3 3"/>`;
    const short={SUB:'Trench',OCB:'Converging',CCB:'Collision',OSR:'Ridge',CRB:'Rift',OTF:'Transform',CTF:'Transform'}[m.cls]||'Edge';s+=`<text x="${x(m.x)}" y="${m.ly}" text-anchor="middle" font-size="11" fill="${st.c}">${short}</text>`;});
  s+=`<rect x="${ml}" y="${top+h1+gap}" width="${pw}" height="${h2}" fill="#1c1410" stroke="#3a2a1e"/>`;
  const step=maxD<=200?50:100;for(let d=0;d<=maxD;d+=step){s+=`<line x1="${ml}" x2="${ml+pw}" y1="${yd(d)}" y2="${yd(d)}" stroke="rgba(255,255,255,.06)"/>`;if(d%(step*2)===0||d===maxD)s+=`<text x="${ml-6}" y="${yd(d)+4}" text-anchor="end" font-size="11" fill="#9aabc2">${Math.round(mi()?d*0.621371:d)}</text>`;}
  s+=`<text x="${ml+4}" y="${top+h1+gap+14}" font-size="11" fill="#9aabc2">depth, ${mi()?'mi':'km'}</text>`;
  const rr=m=>Math.max(1.8,(m-4.5)*2.4);sd.qs.forEach(q=>{if(q[1]>maxD)return;s+=`<circle cx="${x(q[0]).toFixed(1)}" cy="${yd(q[1]).toFixed(1)}" r="${rr(q[2]).toFixed(1)}" fill="${QC(q[1])}" fill-opacity=".75" stroke="#fff" stroke-width=".4"/>`;});
  const ky=H2-50;s+=`<text x="${ml}" y="${ky+4}" font-size="11" fill="#9aabc2">A</text><text x="${ml+pw}" y="${ky+4}" text-anchor="end" font-size="11" fill="#9aabc2">B · ${esc(fDist(sd.len))}</text>`;
  let kx=ml+24;s+=`<text x="${kx}" y="${ky+22}" font-size="11" fill="#9aabc2">Dot size:</text>`;kx+=56;[5,6,7,8].forEach(m=>{s+=`<circle cx="${kx+rr(m)}" cy="${ky+18}" r="${rr(m)}" fill="none" stroke="#e8eef7"/><text x="${kx+2*rr(m)+4}" y="${ky+22}" font-size="11" fill="#9aabc2">M${m}</text>`;kx+=2*rr(m)+30;});
  s+=`<text x="${ml}" y="${H2-8}" font-size="10" fill="#9aabc2">Tectonica · ${esc(coordStr(sd.a))} to ${esc(coordStr(sd.b))} · earthquakes M5+ ${esc(String(sd.from).slice(0,4))}–${esc(String(sd.to).slice(0,10))}: USGS ANSS ComCat · ground: SRTM15+ · plate edges: Bird 2002</text>`;
  box.innerHTML=s+'</svg>';$('sNote').textContent=`Top: the ground along your line, in ${mi()?'feet':'metres'}, with height exaggerated ×${ve} so it is visible. Bottom: every magnitude 5+ earthquake within 150 km of the line, by depth and size. Colours: yellow shallow, orange 70–300 km, purple deeper.`;}
new ResizeObserver(()=>drawSlice()).observe($('sFig'));
function download(name,type,text){const u=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);}
const stamp=()=>new Date().toISOString().slice(0,10);
$('dlSvg').onclick=()=>{const svg=$('sFig').querySelector('svg');if(!svg)return;const c=svg.cloneNode(true),vb=svg.viewBox.baseVal;c.setAttribute('xmlns','http://www.w3.org/2000/svg');c.setAttribute('width',vb.width);c.setAttribute('font-family','Inter, Arial, sans-serif');
  /* a real background shape, so the light text stays readable in editors that ignore CSS */
  const bg=document.createElementNS('http://www.w3.org/2000/svg','rect');bg.setAttribute('width',vb.width);bg.setAttribute('height',vb.height);bg.setAttribute('fill','#0f1a2b');c.insertBefore(bg,c.firstChild);
  download(`tectonica-cross-section-${stamp()}.svg`,'image/svg+xml','<?xml version="1.0" encoding="UTF-8"?>\n'+c.outerHTML);};
$('dlCsv').onclick=()=>{const sd=D.sliceData;if(!sd)return;const k=mi()?0.621371:1,u=mi()?'mi':'km';
  /* header first so spreadsheets and data tools read it directly; provenance goes in the last two columns */
  const src=`USGS ANSS ComCat, magnitude 5+, ${sd.from} to ${String(sd.to).slice(0,10)}, within ${fDist(150)} of the line; downloaded ${new Date().toISOString().slice(0,10)}`,link=shareLink('cut');
  const rows=sd.qs.slice().sort((x,y)=>x[0]-y[0]).map(q=>[+(q[0]*k).toFixed(1),+(q[5]*k).toFixed(1),q[4],q[3],+(q[1]*k).toFixed(1),q[2],src,link]);
  download(`tectonica-cross-section-${stamp()}.csv`,'text/csv',TecLib.toCSV([`distance_from_A_${u}`,`offset_from_line_${u}`,'latitude','longitude',`depth_${u}`,'magnitude','source','tectonica_link'],rows));};
$('dlQuakes').onclick=()=>{if(!D.quakes)return;/* USGS, public domain; locations and magnitudes can be revised after the fact */
  const rows=D.quakes.slice().sort((x,y)=>y[4]-x[4]).map(q=>[new Date(q[4]).toISOString(),q[1],q[0],q[2],q[3],q[5]||'',q[6]||'']);
  download(`tectonica-earthquakes-${stamp()}.csv`,'text/csv',TecLib.toCSV(['time_utc','latitude','longitude','depth_km','magnitude','place','usgs_page'],rows));};

/* ---------- time machine ---------- */
function needPaleo(t){return need('pb'+t,`data/paleo/b${t}.json`,null,'ancient plate edges');}
function needCoast(){if(lazy.coast)return lazy.coast;lazy.coast=Promise.all([getJSON('data/paleo/coast.json'),getJSON('data/paleo/labels.json')]).then(([j,lb])=>{D.plabels=lb;
  const fr={};const len={};j.base.forEach(([id,rl])=>len[id]=rl.reduce((x,y)=>x+y,0));for(const t in j.frames){const a=b64(j.frames[t].xy,Int16Array),off={};let o=0;for(const id of j.frames[t].ids){off[id]=o;o+=len[id]*2;}fr[t]={a,off};}
  const rings={};j.base.forEach(([id,rl])=>rings[id]=rl);const f0=fr['0'],rev={};
  j.base.forEach(([id,rl])=>{let o=f0.off[id];rev[id]=rl.map(n=>{const ring=[];for(let k=0;k<n;k++)ring.push([f0.a[o+2*k]/100,f0.a[o+2*k+1]/100]);o+=n*2;return d3.geoArea({type:'Polygon',coordinates:[ring]})>2*Math.PI;});});
  D.coast={fr,rings,rev};return D.coast;}).catch(e=>{delete lazy.coast;toast("Couldn't load the ancient maps.",()=>setTime(S.t));throw e;});return lazy.coast;}
function coastAt(t){const C=D.coast;if(!C)return null;const t0=Math.min(230,Math.floor(t/10)*10),t1=t0+10,f=(t-t0)/10,A=C.fr[t0],B=C.fr[t1],full=[],fade=[];
  for(const id in C.rings){const ia=A.off[id],ib=B.off[id];let mode,alpha=1;if(ia!==undefined&&ib!==undefined)mode=2;else if(ia!==undefined){mode=0;alpha=1-f;}else if(ib!==undefined){mode=1;alpha=f;}else continue;
    let oa=ia,ob=ib;const poly=C.rings[id].map((n,ri)=>{const ring=new Array(n);for(let k=0;k<n;k++){let x,y;
      if(mode===2){const ax=A.a[oa+2*k]/100,ay=A.a[oa+2*k+1]/100,bx=B.a[ob+2*k]/100,by=B.a[ob+2*k+1]/100;let dx=bx-ax;if(dx>180)dx-=360;else if(dx<-180)dx+=360;x=ax+dx*f;y=ay+(by-ay)*f;}
      else if(mode===0){x=A.a[oa+2*k]/100;y=A.a[oa+2*k+1]/100;}else{x=B.a[ob+2*k]/100;y=B.a[ob+2*k+1]/100;}ring[k]=[x,y];}
      if(oa!==undefined)oa+=n*2;if(ob!==undefined)ob+=n*2;return C.rev[id][ri]?ring.reverse():ring;});
    if(mode===2)full.push(poly);else if(alpha>0.03)fade.push([poly,alpha]);}
  return{full:{type:'MultiPolygon',coordinates:full},fade};}
const lerpP=(a,b,f)=>{let dx=b[0]-a[0];if(dx>180)dx-=360;else if(dx<-180)dx+=360;return[a[0]+dx*f,a[1]+(b[1]-a[1])*f];};
function labelsAt(t){const L=D.plabels;if(!L)return[];const t0=Math.min(230,Math.floor(t/10)*10),f=(t-t0)/10,A=L.frames[t0],B=L.frames[t0+10];return L.names.map((n,i)=>A[i]&&B[i]?[n,lerpP(A[i],B[i],f)]:null).filter(Boolean);}
function mid(ps){ps=ps.filter(Boolean);const v=ps.reduce((s,p)=>{const q=v3(p);s[0]+=q[0];s[1]+=q[1];s[2]+=q[2];return s;},[0,0,0]);return[Math.atan2(v[1],v[0])*DEG,Math.atan2(v[2],Math.hypot(v[0],v[1]))*DEG];}
function drawPast(fast){if(!pastData)return;const c=pastData.c;ctx.beginPath();path(c.full);ctx.fillStyle='#d8c79a';ctx.fill();for(const [poly,a] of c.fade){ctx.globalAlpha=a;ctx.beginPath();path({type:'Polygon',coordinates:poly});ctx.fill();}ctx.globalAlpha=1;
  for(const [b,a] of pastData.bs){if(!b||a<0.03)continue;for(const f of b.features){const st=PST[f.properties.type];if(!st)continue;ctx.globalAlpha=a;ctx.setLineDash(st.d);ctx.beginPath();path(f);ctx.strokeStyle=st.c;ctx.lineWidth=S.a11y?2.6:1.6;ctx.stroke();}}ctx.globalAlpha=1;ctx.setLineDash([]);
  const cp=pastCityPos();if(cp&&vis(cp)){const [x,y]=proj(cp);ctx.beginPath();ctx.arc(x,y,8,0,7);ctx.strokeStyle='#fff';ctx.lineWidth=2.5;ctx.stroke();ctx.beginPath();ctx.arc(x,y,3,0,7);ctx.fillStyle='#ff7a3d';ctx.fill();}}
function pastLabels(boxes){if(!pastData)return;const lb=Object.fromEntries(labelsAt(S.t)),t=S.t,sup=[];
  const cp=pastCityPos();if(cp&&vis(cp)){const xy=proj(cp);label(boxes,S.sel.city[0]+' (where it was)',xy[0],xy[1]-17,LF(700,13),'#ffa36b');}
  if(t>=175){const pg=mid([lb['Africa'],lb['North America'],lb['South America'],lb['Europe'],lb['Asia'],lb['Antarctica'],lb['Australia'],lb['India']]);sup.push(['PANGAEA',mid([lb['Africa'],lb['North America'],lb['South America'],lb['Europe']])],['PANTHALASSA OCEAN',[pg[0]+180,-pg[1]]]);}
  else if(t>=110)sup.push(['GONDWANA',mid([lb['Africa'],lb['South America'],lb['Antarctica'],lb['India']])],['LAURASIA',mid([lb['North America'],lb['Europe'],lb['Asia']])]);
  const oc=[];if(t>=30)oc.push(['Tethys Ocean',mid([lb['India'],lb['China'],lb['Arabia']])]);if(t<=150)oc.push(['Atlantic Ocean',mid([lb['Africa'],lb['South America'],lb['North America'],lb['Europe']])]);if(t<=100)oc.push(['Indian Ocean',mid([lb['Africa'],lb['India'],lb['Australia'],lb['Antarctica']])]);if(t<175)oc.push(['Pacific Ocean',(m=>[m[0]+180,-m[1]])(mid([lb['Africa'],lb['India'],lb['Europe']]))]);
  for(const [n,p] of sup)if(vis(p,.1)){const xy=proj(p);label(boxes,n,xy[0],xy[1],`700 ${S.a11y?19:16}px Archivo`,n.includes('OCEAN')?'#9cc6ff':'#ffb27a',null,limbA(p));}
  for(const [n,p] of oc)if(vis(p,.1)){const xy=proj(p);label(boxes,n,xy[0],xy[1],LF(600,12),'#9cc6ff',null,limbA(p));}
  for(const [n,p] of Object.entries(lb))if(vis(p,.08)){const xy=proj(p);label(boxes,n,xy[0],xy[1],LF(600,12),'#fff','rgba(40,30,10,.9)',limbA(p));}}
function pastCityPos(){const sc=S.sel&&S.sel.city;if(!sc||!D.pcity||!D.cities)return null;if(!D.cityIndex)D.cityIndex=new Map(D.cities.map((c,i)=>[c,i]));const i=D.cityIndex.get(sc);if(i==null)return null;const t=S.t,t0=Math.min(230,Math.floor(t/10)*10),f=(t-t0)/10,A=D.pcity[t0],B=D.pcity[t0+10];
  const a=[A[2*i]/100,A[2*i+1]/100],b=[B[2*i]/100,B[2*i+1]/100];if(A[2*i]===32767||B[2*i]===32767)return null;return lerpP(a,b,f);}
function pastCity(){const el=$('pastCity');const sc=S.sel&&S.sel.city;el.textContent=sc?`Following ${sc[0]}: the orange ring and label show where that land was at this time. Drag the slider and watch it travel.`:'Tip: search or tap a city first, then come here to see where it was in the past.';}
function pastTap(p){banner('In the past view you can follow a city: search or tap one in Earth view first, then come back here.','OK',null,5000);}
let playT=null;
async function setTime(t,fromSlider){S.t=t;if(!fromSlider)$('tr').value=240-t;const r=Math.round(t);$('tLabel').innerHTML=r?`${r} <small>million years ago</small>`:'Today';$('tText').textContent=ERAS[Math.round(t/20)*20]||'';
  try{await needCoast();if(S.sel&&S.sel.city&&!D.pcity)await need('pcityraw','data/paleo/cities.json',j=>{D.pcity={};for(const k in j.frames)D.pcity[k]=b64(j.frames[k],Int16Array);return j;},'ancient city positions');}catch(e){return;}
  const b0=Math.min(230,Math.floor(t/10)*10),f=(t-b0)/10;let bA,bB;try{[bA,bB]=await Promise.all([needPaleo(b0),needPaleo(Math.min(240,b0+10))]);}catch(e){return;}
  if(S.t!==t)return;pastData={c:coastAt(t),bs:[[bA,1-f],[bB,f]]};draw();}
$('tr').oninput=e=>{stopPlay();setSpin(false);setTime(240-e.target.value,true);};
function stopPlay(){if(playT){playT.stop();playT=null;$('play').textContent='Play from Pangaea';}}
$('play').onclick=async()=>{if(playT)return stopPlay();setSpin(false);try{await needCoast();}catch(e){return;}for(let x=0;x<=240;x+=10)needPaleo(x);$('play').textContent='Pause';const t0=S.t>=235||S.t<=0?240:S.t;let last=null;
  playT=d3.timer(el=>{const t=Math.max(0,t0-el/1000*12);if(Math.abs((last??999)-t)>=0.25||t===0){last=t;setTime(t);}if(t<=0)stopPlay();});};

/* ---------- views, layers, settings ---------- */
const NAMES={earth:'Earth',plates:'Plates',past:'Time machine'};
const CHIPS={earth:[['night','Day and night'],['cities','Cities'],['quakes','Earthquakes'],['volcanoes','Volcanoes'],['bounds','Plate edges'],['age','Seafloor age']],plates:[['nightP','Day and night'],['arrows','Motion arrows'],['cities','Cities'],['quakes','Earthquakes'],['volcanoes','Volcanoes'],['age','Seafloor age']],past:[]};
function openMode(o){$('mode').classList.toggle('open',o);$('modeBtn').setAttribute('aria-expanded',o);}
function openLayers(o){$('lpanel').classList.toggle('open',o);$('layBtn').setAttribute('aria-expanded',o);}
$('modeBtn').onclick=()=>{const o=!$('mode').classList.contains('open');openMode(o);if(o)openLayers(false);};
$('layBtn').onclick=()=>{const o=!$('lpanel').classList.contains('open');openLayers(o);if(o)openMode(false);};
/* Live earthquakes: USGS M4.5+ feed, re-checked every 5 minutes while the page is visible (USGS updates it every minute or so). */
const LIVE_QUAKES='https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_month.geojson',QUAKE_REFRESH_MS=5*60e3;
const fmtWhen=d=>new Date(d).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}),fmtDay=d=>new Date(d).toLocaleDateString(undefined,{dateStyle:'medium'});
function fetchLiveQuakes(){const ac=new AbortController(),to=setTimeout(()=>ac.abort(),15000);return fetch(LIVE_QUAKES,{cache:'no-cache',signal:ac.signal}).then(r=>{if(!r.ok)throw 0;return r.json();}).finally(()=>clearTimeout(to))
  .then(j=>{D.quakes=j.features.map(f=>[f.geometry.coordinates[0],f.geometry.coordinates[1],f.geometry.coordinates[2],f.properties.mag,f.properties.time,f.properties.place,f.properties.url,f.properties.tsunami?1:0]);D.qLive=true;D.qFetched=Date.now();
    D.qNote=`Earthquakes are live from USGS: magnitude 4.5+ in the past 30 days (${D.quakes.length}), updated ${fmtWhen(j.metadata.generated)}; checked again every 5 minutes.`;});}
function needQuakes(){if(lazy.quakes)return lazy.quakes;
  lazy.quakes=fetchLiveQuakes()
   .catch(()=>getJSON('data/quakes_month.json').then(j=>{D.quakes=j.q;D.qLive=false;D.qFetched=Date.now();D.qNote=`Earthquakes: magnitude 4.5+ from the 30 days before ${fmtWhen(j.generated)} (a saved copy, because the live USGS feed could not be reached; trying again every 5 minutes).`;}))
   .then(()=>{legend();dnote();draw();liveQuakes();}).catch(()=>{delete lazy.quakes;liveQuakes();if(S.layers.quakes)toast("Couldn't load earthquakes.",needQuakes);});return lazy.quakes;}
function refreshQuakes(){if(document.hidden||!D.quakes)return;fetchLiveQuakes().then(()=>{legend();dnote();draw();liveQuakes();}).catch(()=>{});}
setInterval(refreshQuakes,QUAKE_REFRESH_MS);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&D.quakes&&Date.now()-(D.qFetched||0)>QUAKE_REFRESH_MS)refreshQuakes();});
/* Big-earthquake record (M5+ since 2016) = the saved USGS catalogue plus any newer M5+ events from the live feed, so counts run up to the latest event. */
function needM5(){return Promise.all([need('m5','data/quakes_m5.json',null,'the earthquake record'),needQuakes().catch(()=>null)]).then(([j])=>{
  const cut=j.to_ms||Date.parse(j.to+'T23:59:59Z'),extra=(D.quakes||[]).filter(q=>q[3]>=5&&q[4]>cut);
  const last=extra.reduce((m,q)=>Math.max(m,q[4]),cut);return{from:j.from,to:new Date(last).toISOString(),q:extra.length?j.q.concat(extra.map(q=>[q[0],q[1],q[2],q[3]])):j.q,added:extra.length};});}
/* Eruptions come from the Smithsonian list saved with the site (their server can't be read from a browser). Refreshed by a scheduled job; treated as stale after 21 days. */
const ERUPT_STALE_DAYS=21,eruptFresh=()=>!!D.erupting&&(Date.now()-Date.parse(D.erupting.asof))/864e5<=ERUPT_STALE_DAYS;
function needVolc(){need('volcanoes','data/volcanoes.json',null,'volcanoes');need('erupting','data/erupting.json',null,'current eruptions').then(()=>{dnote();legend();}).catch(()=>{});}
/* ---------- Happening now ----------
   Newest earthquakes (the same USGS feed as the map layer), the Smithsonian list of continuing eruptions, and USGS
   alert levels for US volcanoes (HANS, which allows browser requests). Loads when the panel comes into view, then keeps
   itself current: earthquakes every 5 minutes, US volcano alerts every 15, the "how long ago" times every 30 seconds.
   There is no tsunami feed a browser may read, so the panel links to the official warning centres instead. */
const HANS='https://volcanoes.usgs.gov/hans-public/api/volcano/getElevatedVolcanoes',HANS_MS=15*60e3,HANS_OK=/^https:\/\/volcanoes\.usgs\.gov\//;
const ago=t=>{const s=Math.max(0,(Date.now()-t)/1000);if(s<90)return'just now';const m=s/60;if(m<60)return Math.round(m)+' min ago';const h=m/60;if(h<36)return Math.round(h)+' h ago';return Math.round(h/24)+' days ago';};
const magCol=m=>m>=7?'#ff5a5f':m>=6?'#ff9f43':m>=5?'#ffe14d':'#c9d3e0';
const ALERT={RED:'#ff5a5f',ORANGE:'#ff9f43',YELLOW:'#ffe14d',GREEN:'#7bd88f'};
let liveOn=false,seenQ=null;
const qKey=q=>q[4]+'|'+q[0]+'|'+q[1];
function liveTick(){document.querySelectorAll('#live time[data-t]').forEach(t=>{t.textContent=ago(+t.dataset.t);});
  if(D.qFetched)$('lqWhen').textContent=(D.qLive?'USGS live, checked ':'saved copy, loaded ')+ago(D.qFetched);}
function liveQuakes(){if(!liveOn)return;const sum=$('lqSum'),list=$('lqList');
  if(!D.quakes){sum.textContent="Couldn't reach USGS just now. Trying again every 5 minutes.";list.innerHTML='';return;}
  const now=Date.now(),qs=D.quakes.slice().sort((a,b)=>b[4]-a[4]),day=qs.filter(q=>now-q[4]<864e5),wk=qs.filter(q=>now-q[4]<7*864e5),
    big=wk.reduce((m,q)=>!m||q[3]>m[3]?q:m,null),fresh=seenQ?qs.filter(q=>!seenQ.has(qKey(q))):[];
  sum.textContent=`${day.length} of magnitude 4.5+ in the past 24 hours, ${wk.length} in the past week${big?`. Strongest this week: M${big[3].toFixed(1)}, ${big[5]||coordStr([big[0],big[1]])}`:''}.`;
  list.innerHTML=qs.slice(0,6).map((q,i)=>`<li><button class="lrow" data-q="${i}"><span class="m" style="background:${magCol(q[3])}">M${q[3].toFixed(1)}</span><span>${esc(q[5]||coordStr([q[0],q[1]]))}${fresh.includes(q)?'<span class="nw">New</span>':''}</span><small><time data-t="${q[4]}" datetime="${new Date(q[4]).toISOString()}">${ago(q[4])}</time></small></button></li>`).join('');
  list.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>liveGoQuake(qs[+b.dataset.q]));
  if(fresh.length){const f=fresh[0];$('liveSay').textContent=`${fresh.length} new earthquake${fresh.length>1?'s':''}. Latest: magnitude ${f[3].toFixed(1)}, ${f[5]||''}.`;}
  if(!seenQ)seenQ=new Set();qs.forEach(q=>seenQ.add(qKey(q)));
  const ts=wk.filter(q=>q[7]);$('ltFlag').hidden=!ts.length;
  if(ts.length)$('ltFlag').innerHTML=`USGS marks ${ts.length===1?'one earthquake':ts.length+' earthquakes'} this week as large and in an ocean area where a tsunami is possible (latest: M${ts[0][3].toFixed(1)}, ${esc(ts[0][5]||'')}). <b>That flag is not a warning</b>: it does not mean a tsunami happened.`;
  liveTick();}
function liveGoQuake(q){if(S.view==='past')setView('earth',true);if(!S.layers.quakes){S.layers.quakes=true;chips();legend();}flyTo([q[0],q[1]],4);showQuake(q);if(W<=600||innerWidth<1100)$('info').scrollIntoView({behavior:reduced?'auto':'smooth',block:'nearest'});}
function findVolc(name,lon,lat){if(!D.volcanoes)return null;const n=norm(name).replace(/ (seamount|volcano|volcanic field)$/,'');
  return D.volcanoes.find(o=>lon!=null?Math.abs(o[5]-lon)<.05&&Math.abs(o[6]-lat)<.05:norm(o[0])===n)||D.volcanoes.find(o=>norm(o[0]).startsWith(n));}
function liveGoVolc(o){if(!o)return;if(S.view==='past')setView('earth',true);if(!S.layers.volcanoes){S.layers.volcanoes=true;needVolc();chips();legend();}flyTo([o[5],o[6]],4);showVolcano(o);if(innerWidth<1100)$('info').scrollIntoView({behavior:reduced?'auto':'smooth',block:'nearest'});}
const ymd=s=>{s=String(s||'');return s.length>=8?new Date(Date.UTC(+s.slice(0,4),+s.slice(4,6)-1,+s.slice(6,8))):s.length>=4?new Date(Date.UTC(+s.slice(0,4),0,1)):null;};
function liveVolc(){if(!liveOn)return;const us=$('lvUS'),sum=$('lvSum'),list=$('lvList');
  const H=D.hans||[];us.innerHTML=H.length?H.map((h,i)=>{const c=String(h.color_code||'').toUpperCase(),t=(h.sent_unixtime||0)*1000,o=findVolc(h.volcano_name||'');
    return`<li><${o?'button':'div'} class="lrow" ${o?`data-h="${i}"`:''}><span class="badge" style="background:${ALERT[c]||'#c9d3e0'}">${esc((h.alert_level||c||'').toLowerCase())}</span><span>${esc(h.volcano_name)} <small>(${esc((h.obs_abbr||'').toUpperCase())}, USGS)</small></span><small>${t?`<time data-t="${t}">${ago(t)}</time>`:''}</small></${o?'button':'div'}></li>`;}).join(''):'';
  us.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>liveGoVolc(findVolc(H[+b.dataset.h].volcano_name)));
  $('lvUSn').textContent=D.hans?(H.length?'US volcanoes on raised alert (USGS volcano observatories):':'No US volcano is on raised alert right now (USGS).'):'';
  if(!D.erupting){sum.textContent='Loading the list of continuing eruptions…';list.innerHTML='';return;}
  if(!eruptFresh()){sum.textContent=`The saved eruption list dates from ${fmtDay(D.erupting.asof)}, too old to show as current. See volcano.si.edu.`;list.innerHTML='';return;}
  const es=D.erupting.e.slice().sort((a,b)=>String(b[3]||'0').localeCompare(String(a[3]||'0')));
  sum.innerHTML=`${es.length} volcanoes erupting worldwide (<a href="https://volcano.si.edu/" rel="noopener" target="_blank">Smithsonian</a> list, updated ${esc(fmtDay(D.erupting.asof))}). Most recently started:`;
  list.innerHTML=es.slice(0,5).map((e,i)=>{const d=ymd(e[3]);return`<li><button class="lrow" data-e="${i}"><span class="m" style="background:#ff4060;color:#fff">▲</span><span>${esc(e[0])}</span><small>${d?'since '+esc(d.toLocaleDateString(undefined,String(e[3]).length>=8?{dateStyle:'medium',timeZone:'UTC'}:{year:'numeric',timeZone:'UTC'})):''}</small></button></li>`;}).join('');
  list.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{const e=es[+b.dataset.e];need('volcanoes','data/volcanoes.json',null,'volcanoes').then(()=>liveGoVolc(findVolc(e[0],e[1],e[2]))).catch(()=>{});});
  liveTick();}
function fetchHans(){if(document.hidden&&D.hans)return;const ac=new AbortController(),to=setTimeout(()=>ac.abort(),15000);
  fetch(HANS,{cache:'no-cache',signal:ac.signal}).then(r=>{if(!r.ok)throw 0;return r.json();}).then(j=>{if(!Array.isArray(j))throw 0;
    D.hans=j.filter(h=>h&&h.volcano_name&&(!h.notice_url||HANS_OK.test(h.notice_url))).sort((a,b)=>(b.sent_unixtime||0)-(a.sent_unixtime||0)).slice(0,8);liveVolc();}).catch(()=>{}).finally(()=>clearTimeout(to));}
function liveStart(){if(liveOn)return;liveOn=true;needQuakes().catch(()=>{});
  Promise.all([need('erupting','data/erupting.json',null,'current eruptions'),need('volcanoes','data/volcanoes.json',null,'volcanoes')]).then(liveVolc,liveVolc);
  fetchHans();setInterval(fetchHans,HANS_MS);setInterval(liveTick,30e3);liveVolc();}
new IntersectionObserver((es,o)=>{if(es.some(e=>e.isIntersecting)){o.disconnect();liveStart();}},{rootMargin:'300px'}).observe($('live'));
function dnote(){const now=new Date().toLocaleString(undefined,{weekday:'short',hour:'numeric',minute:'2-digit'});
  const parts=[`Day and night shading is for right now (${now}, your time).`,D.qNote||'Earthquakes load from USGS when you turn the layer on.',D.erupting?(eruptFresh()?`Volcanoes erupting: the Smithsonian list of continuing eruptions, updated ${fmtDay(D.erupting.asof)} (${D.erupting.e.length} volcanoes).`:`The saved eruption list dates from ${fmtDay(D.erupting.asof)}, which is too old to show as current, so erupting volcanoes aren't highlighted.`):'','Plates, seafloor ages, cities and borders are reference datasets listed at the bottom of the page.'];
  $('dnote').textContent=parts.filter(Boolean).join(' ');$('qActs').hidden=!(S.view!=='past'&&S.layers.quakes&&D.quakes);$('layN').textContent=CHIPS[S.view].filter(([k])=>S.layers[k]).length;}
function chips(){$('chips').innerHTML=CHIPS[S.view].map(([k,n])=>`<button class="chip" data-l="${k}" aria-pressed="${S.layers[k]}">${n}</button>`).join('');
  $('chips').querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{const k=b.dataset.l;S.layers[k]=!S.layers[k];b.setAttribute('aria-pressed',S.layers[k]);
    if(k==='quakes'&&S.layers.quakes)needQuakes();if(k==='volcanoes'&&S.layers.volcanoes)needVolc();if(k==='age'&&S.layers.age)needAgeGrid();legend();dnote();draw();});
  dnote();$('layBtn').style.display=CHIPS[S.view].length?'':'none';if(!CHIPS[S.view].length)openLayers(false);}
function setUnits(u){S.units=u;store.set('units',u);$('uKm').setAttribute('aria-pressed',u==='km');$('uMi').setAttribute('aria-pressed',u==='mi');draw();legend();
  /* redraw the open card in the new units; each selection knows what kind it is */
  if(S.sel){if(S.sel.kind==='quake')showQuake(S.sel.q);else if(S.sel.kind==='volcano')showVolcano(S.sel.o);else inspect(S.sel.p,S.sel.city,S.sel.title);}if(S.slice)setSlice(S.slice[0],S.slice[1],'drag');}
$('uKm').onclick=()=>setUnits('km');$('uMi').onclick=()=>setUnits('mi');
function setA11y(on){S.a11y=on;store.set('a11y',on);document.body.classList.toggle('a11y',on);$('a11yBtn').setAttribute('aria-pressed',on);if(on)setSpin(false);size();legend();
  if(on)banner('Accessible mode: larger text and buttons, thicker patterned lines, no night shading or spinning. Arrow keys turn the globe, + and − zoom, Enter inspects the centre.','OK',null,7000);}
$('a11yBtn').onclick=()=>setA11y(!S.a11y);
function legend(){const L=[],ln=(st,n)=>`<span><i style="border-top-color:${st.c};border-top-style:${st.d&&st.d.length?(st.d[0]<4?'dotted':'dashed'):'solid'}"></i>${n}</span>`;
  if(S.view==='plates'||(S.view==='earth'&&S.layers.bounds)){L.push(ln(BST.SUB,'Subduction / trench'),ln(BST.CCB,'Collision'),ln(BST.OSR,'Spreading ridge'),ln(BST.CRB,'Rift'),ln(BST.OTF,'Transform'),'<span>Faint lines: edges inside wide mountain belts</span>');}
  if(S.view==='plates'&&S.layers.arrows)L.push('<span>Arrows: how each spot moves against the deep mantle (key at bottom-left of the globe)</span>');
  if(S.view==='past'){L.push(ln(PST.SubductionZone,'Subduction'),ln(PST.MidOceanRidge,'Ridge'),ln(PST.Transform,'Transform'));}
  if(S.view!=='past'&&S.layers.quakes){L.push(`<span><i class="dot" style="background:${QC(10)}"></i>Quake 0–70 km deep</span><span><i class="dot" style="background:${QC(100)}"></i>70–300 km</span><span><i class="dot" style="background:${QC(400)}"></i>300+ km · bigger dot = stronger</span>`);}
  if(S.view!=='past'&&S.layers.volcanoes)L.push('<span><i class="dot" style="background:#ff4060;border-radius:0;clip-path:polygon(50% 0,100% 100%,0 100%)"></i>Volcano active in the last 12,000 years · pulsing ring = on the Smithsonian&rsquo;s current eruption list</span>');
  if(S.view!=='past'&&S.layers.age)L.push(`<span style="flex-basis:100%"><i style="width:140px;height:10px;border:0;background:linear-gradient(90deg,${AGE_TH.map((a,i)=>`${ageCol(a)} ${(i/AGE_TH.length*100).toFixed(1)}% ${((i+1)/AGE_TH.length*100).toFixed(1)}%`).join(',')})"></i>Seafloor age: 0 (new, at ridges) to 180+ million years, in steps of 10 million</span>`);
  $('legend').innerHTML=L.join('')||'<span>Tap the globe to explore. Switch View to Plates to see the pieces of Earth\'s shell.</span>';}
function setView(v,push){S.view=v;$('modeLbl').textContent=NAMES[v];document.querySelectorAll('#opts button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));
  $('pastCard').hidden=v!=='past';$('info').hidden=v==='past';$('cutCard').hidden=v==='past';$('sliceCard').hidden=v==='past'||!D.sliceData;
  if(v==='past'){setSpin(false);pastCity();setTime(S.t).then(()=>{const cp=pastCityPos();if(cp)flyTo(cp,Math.min(S.k,1.6));});}chips();legend();if(push&&location.hash!=='#'+v)history.replaceState(null,'','#'+v);draw();}
document.querySelectorAll('#opts button').forEach(b=>b.onclick=()=>{setView(b.dataset.v,true);openMode(false);});
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(CHIPS[h])setView(h);if(h==='credits'){document.querySelector('#credits details').open=true;$('credits').scrollIntoView();}});

/* ---------- search ---------- */
const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
function lev1(a,b){if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,e=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue;}if(++e>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++;}}return e+(a.length-i)+(b.length-j)<=1;}
const res=$('res');let hits=[];
function showRes(on,n){res.style.display=on?'block':'none';$('q').setAttribute('aria-expanded',on);if(on)$('resN').textContent=n?`${n} result${n>1?'s':''}. Use the down arrow to choose.`:'No matches.';}
function searchIdx(){if(D.sidx||!D.cities||!D.countries)return;D.cityIndex=new Map(D.cities.map((c,i)=>[c,i]));D.sidx=[...D.countries.map(c=>({t:'country',n:c.name,k:norm(c.name),sub:'Country',p:c.c,w:9e7*c.a+5e7,z:Math.max(1.5,Math.min(10,0.9/Math.sqrt(c.a)))})),
  ...D.cities.map(c=>({t:'city',n:c[0],k:norm(c[0]),k2:norm(c[8]||''),sub:(c[7]?c[7]+', ':'')+c[1],p:[c[2],c[3]],w:c[4],z:9,c}))];}
$('q').addEventListener('focus',()=>{need('admin1pts','data/admin1_points.json',j=>j,'provinces').then(j=>{if(D.sidx&&!D.sidxA){D.sidxA=1;const seen=new Set();D.sidx.push(...j.filter(a=>{const k=a[0]+'|'+a[1];if(seen.has(k))return false;seen.add(k);return true;}).map(a=>({t:'state',n:a[0],k:norm(a[0]),sub:'Province or state, '+(SHORT[a[1]]||a[1]),p:[a[2],a[3]],w:3e6,z:5})));}}).catch(()=>{});});
$('q').addEventListener('input',e=>{const raw=e.target.value.trim(),s=norm(raw);if(s.length<2){showRes(false);return;}
  const m=raw.match(/^\s*(-?\d+(?:\.\d+)?)\s*°?\s*([NSns])?\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*°?\s*([EWew])?\s*$/);
  hits=[];if(m){let lat=+m[1],lon=+m[3];if(/s/i.test(m[2]||''))lat=-lat;if(/w/i.test(m[4]||''))lon=-lon;if(Math.abs(lat)<=90&&Math.abs(lon)<=180)hits.push({t:'coord',n:coordStr([lon,lat]),sub:'Coordinates',p:[lon,lat],z:6,score:1e12});}
  searchIdx();if(D.sidx){for(const it of D.sidx){let sc=0;if(it.k===s||it.k2===s)sc=4;else if(it.k.startsWith(s)||(it.k2&&it.k2.startsWith(s)))sc=3;else if(s.length>3&&(it.k.includes(' '+s)||it.k.includes(s)))sc=2;else if(s.length>3&&(lev1(it.k,s)||(it.k.length>s.length&&lev1(it.k.slice(0,s.length),s))))sc=1;
      if(sc)hits.push({...it,score:sc*1e10+Math.log10(1+it.w)*1e8});}}
  hits.sort((a,b)=>b.score-a.score);hits=hits.slice(0,8);
  res.innerHTML=hits.length?hits.map((h,i)=>`<button role="option" aria-selected="false" data-i="${i}"><span>${esc(h.n)}</span><small>${esc(h.sub)}</small></button>`).join(''):`<div style="padding:12px 14px;color:var(--mute)">${D.cities?'No matches. Try another spelling, or type coordinates like 43.7, -79.4':'Still loading places…'}</div>`;showRes(true,hits.length);
  res.querySelectorAll('button').forEach(b=>b.onclick=()=>pick(hits[+b.dataset.i]));});
$('q').addEventListener('keydown',e=>{if(e.key==='Enter'&&hits[0]){e.preventDefault();pick(hits[0]);}if(e.key==='Escape')showRes(false);if(e.key==='ArrowDown'){const f=res.querySelector('button');if(f){e.preventDefault();f.focus();}}});
res.addEventListener('focusin',e=>{res.querySelectorAll('[role=option]').forEach(b=>b.setAttribute('aria-selected',b===e.target));});
res.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();showRes(false);$('q').focus();return;}if(e.key==='ArrowDown'&&e.target.nextElementSibling){e.preventDefault();e.target.nextElementSibling.focus();}if(e.key==='ArrowUp'){e.preventDefault();(e.target.previousElementSibling||$('q')).focus();}});
document.addEventListener('click',e=>{if(!e.target.closest('.srch'))showRes(false);});
function pick(h){showRes(false);$('q').value=h.n;$('q').blur();if(S.view==='past')setView('earth',true);flyTo(h.p,h.z);inspect(h.p,h.t==='city'?h.c:null,h.t==='city'?null:h.n+(h.t==='state'?', '+h.sub.replace('Province or state, ',''):''));$('info').scrollIntoView({behavior:reduced?'auto':'smooth',block:'nearest'});}

function restore(st){const k=Number.isFinite(st.k)?Math.max(0.8,Math.min(MAXK,st.k)):1,sel=st.sel,done=()=>{booted=true;};
  flyTo(st.c,k,!!st.spin&&!sel);
  try{if(sel&&sel.kind==='quake'&&Array.isArray(sel.q)&&okLL(sel.q)&&Number.isFinite(sel.q[3]))showQuake(sel.q);
    else if(sel&&sel.kind==='volcano'&&typeof sel.n==='string')need('volcanoes','data/volcanoes.json',null,'volcanoes').then(vs=>{const o=vs.find(o=>o[0]===sel.n);if(o)showVolcano(o);}).catch(()=>{});
    else if(sel&&sel.kind==='place'&&okLL(sel.p))need('cities','data/cities.json',null,'cities').then(cs=>{const nc=sel.city?nearestCity(sel.p,3):null;inspect(sel.p,nc&&nc.c[0]===sel.city?nc.c:null,sel.title||undefined);if(S.view==='past')setTime(S.t);}).catch(()=>{});
  }catch(e){}
  setTimeout(done,1300);}
/* ---------- boot ---------- */
new ResizeObserver(()=>size()).observe(stage);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>draw());
if(S.a11y){document.body.classList.add('a11y');$('a11yBtn').setAttribute('aria-pressed','true');setSpin(false);}
$('uKm').setAttribute('aria-pressed',S.units==='km');$('uMi').setAttribute('aria-pressed',S.units==='mi');
/* Coming back to where you were: view, position, zoom, layers, time and the selected place are kept in this browser's own
   storage (never sent anywhere) and restored on reload. A shared link or a #view in the address wins. "Start fresh" clears it. */
let booted=false,svT=0;
function saveState(){if(!booted||svT)return;svT=setTimeout(()=>{svT=0;if(!booted)return;const s=S.sel;
  store.set('state',{v:S.view,c:center().map(x=>+x.toFixed(3)),k:+S.k.toFixed(2),t:Math.round(S.t),spin:S.spin,l:Object.keys(S.layers).filter(k=>S.layers[k]),
    sel:!s?null:s.kind==='quake'?{kind:'quake',q:s.q}:s.kind==='volcano'?{kind:'volcano',n:s.o[0]}:{kind:'place',p:s.p.map(x=>+x.toFixed(4)),city:s.city?s.city[0]:null,title:s.title||null}});},800);}
const okLL=p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite)&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90;
const SAVED=(()=>{const h=location.hash.slice(1);if(location.search||(h&&!['earth','plates','past'].includes(h)))return null;const st=store.get('state',null);return st&&typeof st==='object'&&okLL(st.c)?st:null;})();
$('freshBtn').onclick=()=>{booted=false;store.set('state',null);location.replace(location.pathname);};
const LINK=TecLib.parseLink(location.search),h0=location.hash.slice(1);
/* the link has been read: take its parameters out of the address bar, so later reloads and copies reflect what is on screen
   (the copy buttons build fresh links from the current state) */
if(location.search)history.replaceState(null,'',location.pathname+(LINK.view?'#'+LINK.view:location.hash));
if(LINK.layers){for(const k of TecLib.LAYERS)S.layers[k]=LINK.layers.includes(k);}
if(LINK.t!=null)S.t=LINK.t;
if(SAVED){if(Array.isArray(SAVED.l))for(const k in S.layers)S.layers[k]=SAVED.l.includes(k);if(Number.isFinite(SAVED.t))S.t=Math.max(0,Math.min(240,SAVED.t));setSpin(false);}
setView(LINK.view||(CHIPS[h0]?h0:SAVED&&CHIPS[SAVED.v]?SAVED.v:'earth'));
if(SAVED){if(S.layers.quakes)needQuakes();if(S.layers.volcanoes)needVolc();if(S.layers.age)needAgeGrid();legend();dnote();}
if(LINK.layers){if(S.layers.quakes)needQuakes();if(S.layers.volcanoes)needVolc();if(S.layers.age)needAgeGrid();legend();dnote();}
/* shareable links: ?v= &lat= &lon= &z= &t= &a=lon,lat &b=lon,lat &l=layers. Anything malformed is ignored (see js/lib.js). */
loadCore().then(()=>{const z=LINK.z!=null?LINK.z:4;
  if(SAVED)restore(SAVED);else booted=true;
  if(LINK.cut){if(S.view==='past')setView('earth');setSlice(LINK.cut[0],LINK.cut[1],'link');if(!LINK.place)flyTo(d3.geoInterpolate(LINK.cut[0],LINK.cut[1])(.5),LINK.z!=null?LINK.z:2.2);}
  if(LINK.place){flyTo(LINK.place,z);need('cities','data/cities.json').then(()=>{const nc=nearestCity(LINK.place,2);inspect(LINK.place,nc&&nc.km<1?nc.c:null);if(S.view==='past')setTime(S.t);});}
  if(LINK.bad.includes('place'))banner("That link's map position isn't valid, so the globe opened normally.",'OK',null,6000);
  else if(LINK.bad.length)banner("Part of that link wasn't valid, so it was ignored.",'OK',null,6000);}).catch(()=>{booted=true;$('status').textContent='Could not load the map. Check your connection and reload.';});
need('cities','data/cities.json',null,'cities').then(()=>{searchIdx();}).catch(()=>{});
}else{const s=document.getElementById('status');s.style.display='';s.textContent="Tectonica couldn't start because its drawing library didn't load. Reload the page, or try another browser or network.";}
