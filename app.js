const $=id=>document.getElementById(id);
const canvas=$("canvas"),ctx=canvas.getContext("2d"),map=$("map");
let world,manifest,worldData,countries=[],byColor=new Map(),byId=new Map(),bounds=new Map(),layers=[],scale=1,minScale=1,tx=0,ty=0,w=1,h=1,dpr=1,selected="",selectedRegion="",worldOnly=false,ready=false;
const img=src=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error("画像を取得できません: "+src));i.src=src;});
const key=(r,g,b)=>(r<<16)|(g<<8)|b, hexKey=s=>parseInt(s.slice(1),16), rgbAt=(d,i)=>key(d[i],d[i+1],d[i+2]);
function pixels(image){const c=document.createElement("canvas");c.width=image.naturalWidth;c.height=image.naturalHeight;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(image,0,0);return {c,x,data:x.getImageData(0,0,c.width,c.height)}}
function parseCsv(s){const lines=s.replace(/^\uFEFF/,"").trim().split(/\r?\n/);const headers=lines.shift().split(",");return lines.filter(Boolean).map(line=>{const vals=line.split(",");if(vals.length!==headers.length)throw Error("CSV列数不正");return Object.fromEntries(headers.map((k,i)=>[k,vals[i]]));});}
function scanBounds(){const d=worldData.data,W=world.width,H=world.height;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(d[i+3]!==255)continue;const c=byColor.get(rgbAt(d,i));if(!c)continue;const b=bounds.get(c.country_no);if(!b)bounds.set(c.country_no,[x,y,x+1,y+1]);else{if(x<b[0])b[0]=x;if(y<b[1])b[1]=y;if(x+1>b[2])b[2]=x+1;if(y+1>b[3])b[3]=y+1;}}}
function countryAt(x,y){x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=world.width||y>=world.height)return null;const i=(y*world.width+x)*4,d=worldData.data;return d[i+3]===255?byColor.get(rgbAt(d,i))||null:null;}
function clipFor(id){const p=new Path2D(),b=bounds.get(id),c=byId.get(id);if(!b||!c)return p;const k=hexKey(c.color_hex),d=worldData.data,W=world.width;for(let y=b[1];y<b[3];y++){let start=-1;for(let x=b[0];x<=b[2];x++){const i=(y*W+x)*4,ok=x<b[2]&&d[i+3]===255&&rgbAt(d,i)===k;if(ok&&start<0)start=x;if(!ok&&start>=0){p.rect(start,y,x-start,1);start=-1;}}}return p;}
function eligible(l){if(worldOnly)return false;const b=bounds.get(l.countryId);if(!b)return false;return (b[2]-b[0])*scale>=l.minScreenWidth&&tx+b[2]*scale>0&&ty+b[3]*scale>0&&tx+b[0]*scale<w&&ty+b[1]*scale<h;}
const hitContext=document.createElement("canvas").getContext("2d");
async function loadLayer(l){
 if(l.state)return;l.state="loading";
 try{
  const res=await fetch(l.geometry);if(!res.ok)throw Error("県境データ取得失敗");
  const g=await res.json();if(g.schemaVersion!==1||g.countryId!==l.countryId||g.level!==l.level||!(g.unitsPerWorldPixel>0)||g.regions.length!==l.regions.length)throw Error("県境データ規格不一致");
  const byRegion=new Map(l.regions.map(r=>[r.id,r]));const seen=new Set();
  l.vector=g.regions.map(r=>{const region=byRegion.get(r.id);if(!region||seen.has(r.id)||!r.path||!r.label.every(Number.isFinite))throw Error("県境ID不一致");seen.add(r.id);return {...region,path:new Path2D(r.path),label:r.label,area:r.area};});
  l.geometryData=g;l.clip=clipFor(l.countryId);l.state="ready";
 }catch(e){l.state="error";l.error=e.message;console.error(e);}
 render();updatePanel();
}
function drawVectorLayer(l){
 const g=l.geometryData,u=g.unitsPerWorldPixel;
 ctx.save();ctx.clip(l.clip);ctx.translate(...g.origin);ctx.scale(1/u,1/u);
 ctx.lineJoin="round";ctx.lineCap="round";
 for(const r of l.vector){ctx.fillStyle=r.color;ctx.fill(r.path,"evenodd");}
 ctx.strokeStyle="#435363";ctx.lineWidth=.95*u/scale;
 for(const r of l.vector)ctx.stroke(r.path);
 const active=l.vector.find(r=>r.id===selectedRegion);
 if(active){ctx.strokeStyle="#12283b";ctx.lineWidth=2.2*u/scale;ctx.stroke(active.path);}
 ctx.restore();
}
function drawLabels(visible){
 const placed=[];
 ctx.setTransform(dpr,0,0,dpr,0,0);
 const fs=Math.max(10,Math.min(13,9+scale*.6));
 ctx.font=fs+"px system-ui, sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.lineJoin="round";
 for(const l of visible){
  const g=l.geometryData,b=bounds.get(l.countryId);
  if((b[2]-b[0])*scale<(l.minLabelScreenWidth||340))continue;
  const rs=[...l.vector].sort((a,b)=>Number(b.id===selectedRegion)-Number(a.id===selectedRegion)||b.area-a.area);
  for(const r of rs){
   const x=tx+(g.origin[0]+r.label[0]/g.unitsPerWorldPixel)*scale,y=ty+(g.origin[1]+r.label[1]/g.unitsPerWorldPixel)*scale;
   const half=ctx.measureText(r.name).width/2+4,box=[x-half,y-fs/2-3,x+half,y+fs/2+3];
   if(box[0]<0||box[1]<0||box[2]>w||box[3]>h||placed.some(a=>box[0]<a[2]&&box[2]>a[0]&&box[1]<a[3]&&box[3]>a[1]))continue;
   ctx.strokeStyle="#ffffff";ctx.lineWidth=3;ctx.strokeText(r.name,x,y);
   ctx.fillStyle="#172e40";ctx.fillText(r.name,x,y);placed.push(box);
  }
 }
}
function render(){
 if(!ready)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.fillStyle="#edf4f7";ctx.fillRect(0,0,w,h);
 ctx.setTransform(dpr*scale,0,0,dpr*scale,dpr*tx,dpr*ty);ctx.imageSmoothingEnabled=false;ctx.drawImage(world,0,0);
 const visible=[];let loading=0,failed=0;
 for(const l of layers){if(!eligible(l))continue;if(!l.state)loadLayer(l);if(l.state==="loading"){loading++;continue;}if(l.state==="error"){failed++;continue;}if(l.state!=="ready")continue;drawVectorLayer(l);visible.push(l);}
 drawLabels(visible);
 $("scale").textContent="倍率 "+(scale/minScale).toFixed(1)+"×";
 $("status").textContent=failed?"県境データの読み込み失敗：国家地図を表示":loading?"県境データを読み込み中…":visible.length?"県境ベクター表示中（暫定校正）":worldOnly?"国家レイヤー固定":"国家レイヤー";
}
function clamp(){const mw=world.width*scale,mh=world.height*scale;tx=mw<=w?(w-mw)/2:Math.max(w-mw,Math.min(0,tx));ty=mh<=h?(h-mh)/2:Math.max(h-mh,Math.min(0,ty));}
function reset(){if(!ready)return;scale=minScale;tx=(w-world.width*scale)/2;ty=(h-world.height*scale)/2;selected="";selectedRegion="";$("country").value="";updatePanel();render();}
function resize(){const cx=(w/2-tx)/scale,cy=(h/2-ty)/scale;w=Math.max(1,map.clientWidth);h=Math.max(1,map.clientHeight);dpr=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);if(!world)return;const oldMin=minScale;minScale=Math.min(w/world.width,h/world.height);if(!ready)return;scale=Math.max(minScale,scale/minScale*minScale);if(Math.abs(scale-oldMin)<0.00001)scale=minScale;tx=w/2-cx*scale;ty=h/2-cy*scale;clamp();render();}
function zoom(f,x=w/2,y=h/2){if(!ready)return;const nx=Math.max(minScale,Math.min(80,scale*f)),r=nx/scale;tx=x-(x-tx)*r;ty=y-(y-ty)*r;scale=nx;clamp();render();}
function focus(id){const b=bounds.get(id);if(!b)return;const bw=b[2]-b[0],bh=b[3]-b[1];scale=Math.min(80,Math.max(minScale,Math.min(w*.78/bw,h*.78/bh)));tx=w/2-(b[0]+b[2])/2*scale;ty=h/2-(b[1]+b[3])/2*scale;clamp();render();}
function select(id,move=true){selected=id;selectedRegion="";$("country").value=id;updatePanel();if(move&&id)focus(id);else render();}
function provinceAt(l,x,y){const g=l.geometryData,px=(x-g.origin[0])*g.unitsPerWorldPixel,py=(y-g.origin[1])*g.unitsPerWorldPixel;hitContext.setTransform(1,0,0,1,0,0);return l.vector.find(r=>hitContext.isPointInPath(r.path,px,py,"evenodd"))||null;}
function hit(sx,sy){if(!ready)return;const x=(sx-tx)/scale,y=(sy-ty)/scale,c=countryAt(x,y);if(!c)return;const l=layers.find(a=>a.countryId===c.country_no&&a.state==="ready"&&eligible(a));if(l){const r=provinceAt(l,x,y);select(c.country_no,false);selectedRegion=r?.id||"";updatePanel(r?"選択："+r.name+"（"+r.color+"）":"境界上です。");render();}else select(c.country_no,true);}
function updatePanel(note=null){const info=$("info"),list=$("regions"),c=byId.get(selected);list.replaceChildren();info.replaceChildren();if(!c){info.textContent="地図上の国家を選択してください。";$("regionTitle").textContent="行政区分";return;}const name=document.createElement("strong");name.textContent=c.country_no+" — "+c.country_name;info.append(name,document.createElement("br"),document.createTextNode(c.continent_name+" / "+c.color_hex+" / "+c.status));const l=layers.find(a=>a.countryId===selected);if(!l){$("regionTitle").textContent="行政区分未整備";return;}$("regionTitle").textContent=l.kind+"（"+l.regions.length+"）";const msg=document.createElement("p");msg.textContent=note||"独立した県境ベクターで再描画。沿岸・島嶼の割当と県名は校正待ちです。";info.append(msg);for(const r of l.regions){const el=document.createElement("button");el.type="button";el.className="region"+(r.id===selectedRegion?" active":"");const color=document.createElement("span");color.className="swatch";color.style.backgroundColor=r.color;el.append(color,document.createTextNode(r.name));el.addEventListener("click",()=>{selectedRegion=r.id;updatePanel("選択："+r.name+"（"+r.color+"）");render();});list.append(el);}if(l.state==="error"){const p=document.createElement("p");p.textContent=l.error;info.append(p);}}
const pointers=new Map();let moved=false,gesture=false,start=null;
function pos(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
canvas.addEventListener("pointerdown",e=>{if(!ready)return;canvas.setPointerCapture(e.pointerId);const p=pos(e);if(!pointers.size){moved=false;gesture=false;start=p;}pointers.set(e.pointerId,p);if(pointers.size>1){gesture=true;moved=true;}});
canvas.addEventListener("pointermove",e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId),p=pos(e);if(pointers.size===2){const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1],a=Math.hypot(old.x-other.x,old.y-other.y),b=Math.hypot(p.x-other.x,p.y-other.y),ox=(old.x+other.x)/2,oy=(old.y+other.y)/2;tx+=(p.x-old.x)/2;ty+=(p.y-old.y)/2;if(a>1&&b>1)zoom(b/a,(p.x+other.x)/2,(p.y+other.y)/2);gesture=true;moved=true;}else if(pointers.size===1){if(start&&Math.hypot(p.x-start.x,p.y-start.y)>4)moved=true;if(moved||gesture){tx+=p.x-old.x;ty+=p.y-old.y;clamp();render();}}pointers.set(e.pointerId,p);});
canvas.addEventListener("pointerup",e=>{if(!pointers.has(e.pointerId))return;const p=pos(e);pointers.delete(e.pointerId);if(!pointers.size&&!moved&&!gesture)hit(p.x,p.y);});
canvas.addEventListener("pointercancel",e=>{pointers.delete(e.pointerId);moved=true;gesture=true;});
canvas.addEventListener("wheel",e=>{e.preventDefault();const p=pos(e);zoom(Math.exp(-Math.max(-100,Math.min(100,e.deltaY))*0.005),p.x,p.y);},{passive:false});
canvas.addEventListener("keydown",e=>{if(["+","=","-","Home","ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))e.preventDefault();if(e.key==="+"||e.key==="=")zoom(1.4);else if(e.key==="-")zoom(1/1.4);else if(e.key==="Home")reset();else{const delta={ArrowLeft:[60,0],ArrowRight:[-60,0],ArrowUp:[0,60],ArrowDown:[0,-60]}[e.key];if(delta){tx+=delta[0];ty+=delta[1];clamp();render();}}});
$("plus").onclick=()=>zoom(1.5);$("minus").onclick=()=>zoom(1/1.5);$("reset").onclick=reset;$("mode").onclick=()=>{worldOnly=!worldOnly;$("mode").setAttribute("aria-pressed",String(worldOnly));$("mode").textContent=worldOnly?"県境を自動表示":"国家のみ";render();};$("country").onchange=e=>e.target.value?select(e.target.value):reset();$("togglePanel").onclick=()=>{const p=$("panel");p.hidden=!p.hidden;$("togglePanel").setAttribute("aria-expanded",String(!p.hidden));};
new ResizeObserver(resize).observe(map);
async function main(){try{const [csv,j]=await Promise.all([fetch("data/countries.csv").then(r=>{if(!r.ok)throw Error("国家台帳取得失敗");return r.text();}),fetch("data/layers.json").then(r=>{if(!r.ok)throw Error("レイヤー定義取得失敗");return r.json();})]);manifest=j;countries=parseCsv(csv);for(const c of countries){if(byId.has(c.country_no)||byColor.has(hexKey(c.color_hex)))throw Error("国家IDまたは色の重複");byId.set(c.country_no,c);byColor.set(hexKey(c.color_hex),c);const o=document.createElement("option");o.value=c.country_no;o.textContent=c.country_no+" "+c.country_name;$("country").append(o);}layers=j.layers;world=await img(j.coordinateSystem.worldImage);if(world.width!==j.coordinateSystem.width||world.height!==j.coordinateSystem.height)throw Error("世界地図の寸法不一致");worldData=pixels(world).data;scanBounds();resize();ready=true;reset();}catch(e){$("status").textContent="初期化失敗："+e.message;console.error(e);}}
main();