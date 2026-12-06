// ---- اللوح: before repeating a new passage (huffaz mode), write it from memory with the stylus, then correct it ----
// Writing: pages of a drawing board (ruled / 15 lines like a mushaf page / blank). Correcting: your board next to the
// passage in the rasm of the Qalun mushaf; you tap the words you got wrong (as the sheikh does with the board) and they
// are recorded as mistakes. Then the repetition starts. The board is kept on this device (IndexedDB), and wiped
// («المحو») when the passage is done or comes back for a reminder.
let lwZ=(()=>{try{return Math.min(4,Math.max(1,+localStorage.getItem("quran-lwz")||1));}catch(e){return 1;}})(), lwPinch=null, lwCurCancel=null;
let tkLw=null, lwDoc=null, lwKey=null, lwTool="pen", lwUndo=[], lwPen=false, lwMarks=new Set(), lwBg=(()=>{try{return localStorage.getItem("quran-lwbg")||"r";}catch(e){return "r";}})();
const LW_W=1000, LW_H=1400;  // stored coordinates: a page is 1000 × 1400
function lwDB(){return new Promise((ok,no)=>{const r=indexedDB.open("quran-lawh",1);r.onupgradeneeded=()=>r.result.createObjectStore("l");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});}
function lwGet(k){return lwDB().then(db=>new Promise(ok=>{const q=db.transaction("l").objectStore("l").get(k);q.onsuccess=()=>ok(q.result||null);q.onerror=()=>ok(null);})).catch(()=>null);}
function lwPut(k,v){return lwDB().then(db=>new Promise(ok=>{const t=db.transaction("l","readwrite");t.objectStore("l").put(v,k);t.oncomplete=()=>ok();t.onerror=()=>ok();})).catch(()=>{});}
function lwDel(k){return lwDB().then(db=>new Promise(ok=>{const t=db.transaction("l","readwrite");t.objectStore("l").delete(k);t.oncomplete=()=>ok();t.onerror=()=>ok();})).catch(()=>{});}
let lwSaveT=null; function lwSave(){clearTimeout(lwSaveT);lwSaveT=setTimeout(()=>{if(lwKey&&lwDoc)lwPut(lwKey,lwDoc);},400);}
function lwStart(x){tkLw="w";lwKey=tkKey(x);lwDoc=null;lwUndo=[];lwMarks=new Set();}
function renderLawh(el){const x=tkItem();if(!x){tkLw=null;tkExit();return;}
  if(!lwDoc||lwKey!==tkKey(x)){lwKey=tkKey(x);el.innerHTML=`<p class="help">جارٍ فتح اللوح…</p>`;lwGet(lwKey).then(d=>{lwDoc=d||{p:[{s:[]}]};if(!lwDoc.p.length)lwDoc.p=[{s:[]}];renderLawh(el);});return;}
  const W=tkLw==="w";
  el.innerHTML=`<div class="tk-top"><button class="icon-nav" id="lwBack" aria-label="رجوع إلى مراجعتي">→</button><div class="grow"><div class="tk-t">${esc(tkTitle(x))}</div><div class="meta">${esc(tkSub(x))}</div></div></div>
    ${W?`<p class="help" style="margin:0 0 8px">اكتب المقطع من حفظك، ثم صحّحه على المصحف قبل أن تبدأ التكرار.</p>
      <div class="lw-bar"><div class="seg-ctl" role="group" aria-label="الأداة"><button data-lwt="pen" class="${lwTool==="pen"?"on":""}">✏️ قلم</button><button data-lwt="red" class="lw-red${lwTool==="red"?" on":""}">🖍️ أحمر</button><button data-lwt="er" class="${lwTool==="er"?"on":""}">🧽 ممحاة</button></div>
        <button class="btn ghost sm" id="lwUndo" ${lwUndo.length?"":"disabled"}>↶ تراجع</button>${lwZoomHTML()}
        <div class="seg-ctl" role="group" aria-label="سطور اللوح"><button data-lwbg="r" class="${lwBg==="r"?"on":""}">مسطّر</button><button data-lwbg="15" class="${lwBg==="15"?"on":""}">15 سطرًا</button><button data-lwbg="b" class="${lwBg==="b"?"on":""}">أبيض</button></div></div>`
     :`<p class="help" style="margin:0 0 8px">قارن لوحك بالمصحف، واضغط على كل كلمة أخطأت فيها أو نسيتها في النص. تُسجَّل خطأً وتظهر في التكرار. ويمكنك أن تصحّح على لوحك بالأحمر.</p>
       <div class="lw-bar"><div class="seg-ctl" role="group" aria-label="الأداة"><button data-lwt="red" class="lw-red${lwTool!=="er"?" on":""}">🖍️ أحمر</button><button data-lwt="er" class="${lwTool==="er"?"on":""}">🧽 ممحاة</button></div><button class="btn ghost sm" id="lwUndo" ${lwUndo.length?"":"disabled"}>↶ تراجع</button>${lwZoomHTML()}</div>`}
    <div class="lw-wrap${W?"":" lw-cmp"}"><div><div class="lw-scroll" id="lwScroll"><div class="lw-pages" style="width:${lwZ*100}%">${lwDoc.p.map((_,i)=>`<canvas class="lw-c" data-lwp="${i}"></canvas>`).join("")}</div></div>
      ${W?`<div class="bar-acts"><button class="btn ghost sm" id="lwAdd">＋ صفحة</button><label class="btn ghost sm" style="cursor:pointer">🖼️ من Samsung Notes أو صورة<input type="file" id="lwImg" accept="image/*" multiple hidden></label><button class="linkbtn sm" id="lwClear" style="color:var(--red)">امحُ اللوح</button></div>`:""}</div>
      ${W?"":lwTextHTML(x)}</div>
    <div class="lw-foot">${W?`<button class="linkbtn sm" id="lwSkip">تخطَّ اللوح</button><button class="btn" id="lwDone">✓ كتبت، صحّح</button>`
      :`<button class="btn ghost" id="lwBackW">↩ ارجع إلى اللوح</button><button class="btn" id="lwGo">${lwMarks.size?"صحّحت ("+lwMarks.size+")":"لا أخطاء"}، ابدأ التكرار</button>`}</div>`;
  lwBind(el,x);}
function lwTextHTML(x){let h="",last=0;
  tkAyat(x).forEach(([s,a])=>{const P=ayaParts(Q.t[s-1][a-1]);if(a===1||s!==last)h+=`<div class="lw-sh">سورة ${esc(SURAHS[s-1][0])}</div>`;last=s;
    h+=P.words.map((w,i)=>{const k=s+":"+a+":"+i;const on=lwMarks.has(k);const old=!on&&mistCount(s,a,i)>0;return `<span class="lw-w${on?" on":""}${old?" old":""}" data-lwm="${k}">${esc(w)}</span>`;}).join(" ")+` <span class="lw-n">${esc(P.num)}</span> `;});
  return `<div class="lw-txt mp-txt">${h}</div>`;}
function lwBind(el,x){
  if(tkLw==="c"&&lwTool==="pen")lwTool="red";
  const cs=[...el.querySelectorAll(".lw-c")];cs.forEach(c=>lwSetup(c,true));
  const on=(id,f)=>{const b=document.getElementById(id);if(b)b.onclick=f;};
  on("lwBack",()=>{tkLw=null;tkExit();});
  on("lwZo",()=>lwSetZoom(lwZ-.5));on("lwZi",()=>lwSetZoom(lwZ+.5));on("lwZv",()=>lwSetZoom(1));
  lwPinchBind(document.getElementById("lwScroll"));
  on("lwUndo",()=>{const u=lwUndo.pop();if(!u)return;const pg=lwDoc.p[u.p];if(u.t==="add")pg.s.splice(pg.s.indexOf(u.s),1);else u.s.forEach(o=>pg.s.splice(Math.min(o.i,pg.s.length),0,o.s));lwSave();renderMushaf();});
  on("lwAdd",()=>{lwDoc.p.push({s:[]});lwSave();renderMushaf();setTimeout(()=>{const c=document.querySelectorAll(".lw-c");c[c.length-1].scrollIntoView({block:"center"});},50);});
  on("lwClear",ev=>{const b=ev.currentTarget;if(b.dataset.confirm){lwDoc={p:[{s:[]}]};lwUndo=[];lwSave();renderMushaf();}else{b.dataset.confirm="1";b.textContent="امحُ كل اللوح؟ اضغط مرة أخرى";}});
  const fi=document.getElementById("lwImg");if(fi)fi.onchange=()=>{lwImport(fi.files);fi.value="";};
  on("lwSkip",()=>{tkLw=null;renderMushaf();});
  on("lwDone",()=>{tkLw="c";lwSave();renderMushaf();window.scrollTo(0,0);});
  on("lwBackW",()=>{tkLw="w";renderMushaf();});
  on("lwGo",()=>{x.lw=1;save();tkLw=null;renderMushaf();window.scrollTo(0,0);toast(lwMarks.size?"سُجّلت "+(lwMarks.size===1?"كلمة واحدة":lwMarks.size+" كلمات")+" خطأً. بسم الله، كرّر":"ما شاء الله، بلا أخطاء. بسم الله، كرّر");});
  el.querySelectorAll("[data-lwt]").forEach(b=>b.onclick=()=>{lwTool=b.dataset.lwt;el.querySelectorAll("[data-lwt]").forEach(y=>y.classList.toggle("on",y===b));});
  el.querySelectorAll("[data-lwbg]").forEach(b=>b.onclick=()=>{lwBg=b.dataset.lwbg;try{localStorage.setItem("quran-lwbg",lwBg);}catch(_){}renderMushaf();});
  el.querySelectorAll("[data-lwm]").forEach(b=>b.onclick=()=>{const k=b.dataset.lwm;const [s,a,i]=k.split(":").map(Number);
    if(lwMarks.has(k)){lwMarks.delete(k);decMistake(s,a,i);b.classList.remove("on");}else{lwMarks.add(k);addMistake(s,a,i);b.classList.add("on");b.classList.remove("old");}
    const g=document.getElementById("lwGo");if(g)g.textContent=(lwMarks.size?"صحّحت ("+lwMarks.size+")":"لا أخطاء")+"، ابدأ التكرار";});
}
function lwSetup(c,edit){const pi=+c.dataset.lwp;const pg=lwDoc.p[pi];
  // low-latency canvas (drawn straight to the screen where the browser allows it)
  let g=null;try{g=c.getContext("2d",{desynchronized:true,alpha:true});}catch(_){}if(!g)g=c.getContext("2d");
  const fit=c._fit=()=>{const w=c.clientWidth||c.parentElement.clientWidth;const h=w*(pg.h||LW_H)/LW_W;const r=window.devicePixelRatio||1;c.width=Math.round(w*r);c.height=Math.round(h*r);c.style.height=h+"px";lwDraw(c,pg);};
  fit(); if(!edit) return;
  if(lwPen) c.style.touchAction="pan-x pan-y";
  let cur=null, ink=lwInk(), rect=null;
  const pt=e=>{const b=rect||c.getBoundingClientRect();const f=LW_W/b.width;return [Math.round((e.clientX-b.left)*f*10)/10,Math.round((e.clientY-b.top)*f*10)/10];};
  const prs=e=>e.pointerType==="pen"?Math.round(Math.min(1,Math.max(.05,e.pressure||.5))*100):60;
  c.onpointerdown=e=>{if(e.pointerType==="pen"&&!lwPen){lwPen=true;document.querySelectorAll(".lw-c").forEach(z=>z.style.touchAction="pan-x pan-y");}
    if(lwPen&&e.pointerType==="touch")return;  // with a stylus, the finger scrolls
    if(lwPinch)return;
    e.preventDefault();c.setPointerCapture(e.pointerId);rect=c.getBoundingClientRect();ink=lwInk();const p=pt(e);
    if(lwTool==="er"){cur={er:[],p:pi};lwErase(pg,p,cur);lwDraw(c,pg);return;}
    cur={s:{w:Math.round(70/Math.sqrt(lwZ))/10,d:[p[0],p[1]],p:[prs(e)]},n:0,p:pi};if(lwTool==="red")cur.s.c="r";
    lwCurCancel=()=>{if(cur&&!cur.er){cur=null;lwDraw(c,pg);}};};
  c.onpointermove=e=>{if(!cur)return;if(lwPinch){lwCurCancel&&lwCurCancel();return;}e.preventDefault();const ev=e.getCoalescedEvents?e.getCoalescedEvents():[e];
    for(const q of ev){const p=pt(q);if(cur.er){lwErase(pg,p,cur);}else{const d=cur.s.d;const dx=p[0]-d[d.length-2],dy=p[1]-d[d.length-1];if(dx*dx+dy*dy>=.6){d.push(p[0],p[1]);cur.s.p.push(prs(q));}}}
    if(cur.er)lwDraw(c,pg);else{const k=c.width/LW_W;g.strokeStyle=cur.s.c==="r"?LW_RED:ink;cur.n=lwSegs(g,cur.s,k,cur.n,false);}};
  const end=()=>{if(!cur)return;rect=null;if(cur.er){if(cur.er.length){lwUndo.push({t:"er",p:pi,s:cur.er.reverse()});lwSave();}}else{pg.s.push(cur.s);lwUndo.push({t:"add",p:pi,s:cur.s});lwSave();lwDraw(c,pg);}
    cur=null;const u=document.getElementById("lwUndo");if(u)u.disabled=!lwUndo.length;};
  c.onpointerup=end;c.onpointercancel=end;c.onpointerleave=e=>{if(e.pointerType!=="mouse")end();};
  window.addEventListener("resize",fit,{once:true});}
function lwInk(){return (getComputedStyle(document.documentElement).getPropertyValue("--ink")||"#111").trim()||"#111";}
function lwErase(pg,p,cur){for(let i=pg.s.length-1;i>=0;i--){const d=pg.s[i].d;for(let j=0;j<d.length;j+=2){const dx=d[j]-p[0],dy=d[j+1]-p[1];if(dx*dx+dy*dy<900){cur.er.push({i,s:pg.s[i]});pg.s.splice(i,1);break;}}}}
function lwLines(g,w,h,pg){if(pg&&pg.img)return;const k=w/LW_W;g.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue("--line")||"#ddd";g.lineWidth=1;
  if(lwBg==="b")return;const n=lwBg==="15"?15:18;const top=60*k,bot=h-50*k,step=(bot-top)/n;
  g.beginPath();for(let i=1;i<=n;i++){const y=Math.round(top+i*step)+.5;g.moveTo(30*k,y);g.lineTo(w-30*k,y);}g.stroke();
  if(lwBg==="15"){g.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue("--gold-leaf")||"#c9a24a";g.strokeRect(20*k,20*k,w-40*k,h-40*k);}}
const LW_RED="#c62828";
// a stroke is drawn piece by piece: each piece is a curve through the middle points (smooth), its width following the pen pressure
function lwSegs(g,s,k,from,all){const d=s.d,n=d.length/2,P=s.p;if(!P)return lwOld(g,s,k);
  const W=i=>Math.max(.6,s.w*(.35+.95*(P[i]||60)/100))*k;g.lineCap="round";g.lineJoin="round";
  if(n===1){g.fillStyle=g.strokeStyle;g.beginPath();g.arc(d[0]*k,d[1]*k,W(0)/2,0,7);g.fill();return 1;}
  const last=all?n-1:n-2;let i=Math.max(from,0);
  for(;i<last;i++){const x0=i===0?d[0]:(d[2*i-2]+d[2*i])/2, y0=i===0?d[1]:(d[2*i-1]+d[2*i+1])/2;
    const x1=(d[2*i]+d[2*i+2])/2, y1=(d[2*i+1]+d[2*i+3])/2;
    g.lineWidth=(W(i)+W(i+1))/2;g.beginPath();g.moveTo(x0*k,y0*k);g.quadraticCurveTo(d[2*i]*k,d[2*i+1]*k,x1*k,y1*k);g.stroke();}
  if(all&&n>1){const x0=(d[2*n-4]+d[2*n-2])/2,y0=(d[2*n-3]+d[2*n-1])/2;g.lineWidth=W(n-1);g.beginPath();g.moveTo(x0*k,y0*k);g.lineTo(d[2*n-2]*k,d[2*n-1]*k);g.stroke();}
  return i;}
function lwOld(g,s,k){const d=s.d;g.lineWidth=s.w*k;g.lineCap="round";g.lineJoin="round";g.beginPath();g.moveTo(d[0]*k,d[1]*k);
  if(d.length===2){g.lineTo(d[0]*k+.1,d[1]*k);}else for(let j=2;j<d.length-2;j+=2){const mx=(d[j]+d[j+2])/2,my=(d[j+1]+d[j+3])/2;g.quadraticCurveTo(d[j]*k,d[j+1]*k,mx*k,my*k);}
  if(d.length>2)g.lineTo(d[d.length-2]*k,d[d.length-1]*k);g.stroke();return 0;}
const lwImgs=new WeakMap();
function lwDraw(c,pg){const g=c.getContext("2d");const w=c.width,h=c.height;g.clearRect(0,0,w,h);
  if(pg.img){let im=lwImgs.get(pg);if(!im){im=new Image();im.onload=()=>lwDraw(c,pg);im.src=pg.img;lwImgs.set(pg,im);}if(im.complete&&im.naturalWidth)g.drawImage(im,0,0,w,h);}
  lwLines(g,w,h,pg);const k=w/LW_W;const ink=lwInk();pg.s.forEach(s=>{g.strokeStyle=s.c==="r"?LW_RED:ink;lwSegs(g,s,k,0,true);});}
// ---- a page written in Samsung Notes (or a photo of a paper or wooden board): shared as an image, it becomes a page of the board ----
function lwImport(files){const L=[...files].filter(f=>/^image\//.test(f.type));if(!L.length){toast("اختر صورة (احفظ الصفحة من Samsung Notes كصورة)");return;}
  Promise.all(L.map(f=>new Promise(ok=>{const u=URL.createObjectURL(f);const im=new Image();im.onload=()=>{const W=Math.min(1600,im.naturalWidth),H=Math.round(im.naturalHeight*W/im.naturalWidth);
    const c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,W,H);g.drawImage(im,0,0,W,H);URL.revokeObjectURL(u);
    ok({img:c.toDataURL("image/jpeg",.85),h:Math.round(LW_W*H/W),s:[]});};im.onerror=()=>{URL.revokeObjectURL(u);ok(null);};im.src=u;}))).then(P=>{P=P.filter(Boolean);if(!P.length){toast("تعذّر فتح الصورة");return;}
    if(lwDoc.p.length===1&&!lwDoc.p[0].s.length&&!lwDoc.p[0].img)lwDoc.p=[];lwDoc.p.push(...P);lwSave();renderMushaf();toast(P.length===1?"أُضيفت الصفحة":"أُضيفت "+P.length+" صفحات");});}

// ---- zoom: the − / ＋ buttons, or two fingers (pinch), as in note-taking apps; the stylus keeps writing ----
function lwZoomHTML(){return `<div class="lw-zoom" role="group" aria-label="التكبير"><button class="btn ghost sm" id="lwZo" ${lwZ<=1?"disabled":""} aria-label="تصغير">−</button><button class="linkbtn sm" id="lwZv" title="رجوع إلى 100%">${Math.round(lwZ*100)}%</button><button class="btn ghost sm" id="lwZi" ${lwZ>=4?"disabled":""} aria-label="تكبير">＋</button></div>`;}
function lwSetZoom(z,cx,cy){z=Math.min(4,Math.max(1,Math.round(z*20)/20));const sc=document.getElementById("lwScroll");if(!sc)return;const pages=sc.firstElementChild;const old=lwZ;if(z===old)return;
  const r=pages.getBoundingClientRect();const sr=sc.getBoundingClientRect();
  const ax=cx===undefined?sr.left+sr.width/2:cx, ay=cy===undefined?window.innerHeight/2:cy;
  const fx=(ax-r.left)/r.width, fy=(ay-r.top)/r.height;   // the point under the fingers, as a fraction of the pages
  lwZ=z;try{localStorage.setItem("quran-lwz",z);}catch(_){}
  pages.style.width=(z*100)+"%";sc.querySelectorAll(".lw-c").forEach(c=>c._fit&&c._fit());
  const r2=pages.getBoundingClientRect();
  sc.scrollLeft+= (r2.left+fx*r2.width)-ax; window.scrollBy(0,(r2.top+fy*r2.height)-ay);
  const v=document.getElementById("lwZv");if(v)v.textContent=Math.round(z*100)+"%";const zo=document.getElementById("lwZo"),zi=document.getElementById("lwZi");if(zo)zo.disabled=z<=1;if(zi)zi.disabled=z>=4;}
function lwPinchBind(sc){if(!sc)return;let raf=0;
  const d=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  sc.addEventListener("touchstart",e=>{if(e.touches.length===2){lwPinch={d0:d(e.touches),z0:lwZ};lwCurCancel&&lwCurCancel();}},{passive:true});
  sc.addEventListener("touchmove",e=>{if(!lwPinch||e.touches.length!==2)return;e.preventDefault();const t=e.touches;const z=lwPinch.z0*d(t)/lwPinch.d0;const cx=(t[0].clientX+t[1].clientX)/2,cy=(t[0].clientY+t[1].clientY)/2;
    cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>lwSetZoom(z,cx,cy));},{passive:false});
  const end=e=>{if(lwPinch&&e.touches.length<2)setTimeout(()=>{lwPinch=null;},80);};
  sc.addEventListener("touchend",end);sc.addEventListener("touchcancel",end);}
