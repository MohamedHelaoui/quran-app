// ---- اللوح: before repeating a new passage (huffaz mode), write it from memory with the stylus, then correct it ----
// Writing: pages of a drawing board (ruled / 15 lines like a mushaf page / blank). Correcting: your board next to the
// passage in the rasm of the Qalun mushaf; you tap the words you got wrong (as the sheikh does with the board) and they
// are recorded as mistakes. Then the repetition starts. The board is kept on this device (IndexedDB), and wiped
// («المحو») when the passage is done or comes back for a reminder.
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
        <button class="btn ghost sm" id="lwUndo" ${lwUndo.length?"":"disabled"}>↶ تراجع</button>
        <div class="seg-ctl" role="group" aria-label="سطور اللوح"><button data-lwbg="r" class="${lwBg==="r"?"on":""}">مسطّر</button><button data-lwbg="15" class="${lwBg==="15"?"on":""}">15 سطرًا</button><button data-lwbg="b" class="${lwBg==="b"?"on":""}">أبيض</button></div></div>`
     :`<p class="help" style="margin:0 0 8px">قارن لوحك بالمصحف، واضغط على كل كلمة أخطأت فيها أو نسيتها في النص. تُسجَّل خطأً وتظهر في التكرار. ويمكنك أن تصحّح على لوحك بالأحمر.</p>
       <div class="lw-bar"><div class="seg-ctl" role="group" aria-label="الأداة"><button data-lwt="red" class="lw-red${lwTool!=="er"?" on":""}">🖍️ أحمر</button><button data-lwt="er" class="${lwTool==="er"?"on":""}">🧽 ممحاة</button></div><button class="btn ghost sm" id="lwUndo" ${lwUndo.length?"":"disabled"}>↶ تراجع</button></div>`}
    <div class="lw-wrap${W?"":" lw-cmp"}"><div class="lw-pages">${lwDoc.p.map((_,i)=>`<canvas class="lw-c" data-lwp="${i}"></canvas>`).join("")}
      ${W?`<div class="bar-acts"><button class="btn ghost sm" id="lwAdd">＋ صفحة</button><button class="linkbtn sm" id="lwClear" style="color:var(--red)">امحُ اللوح</button></div>`:""}</div>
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
  on("lwUndo",()=>{const u=lwUndo.pop();if(!u)return;const pg=lwDoc.p[u.p];if(u.t==="add")pg.s.splice(pg.s.indexOf(u.s),1);else u.s.forEach(o=>pg.s.splice(Math.min(o.i,pg.s.length),0,o.s));lwSave();renderMushaf();});
  on("lwAdd",()=>{lwDoc.p.push({s:[]});lwSave();renderMushaf();setTimeout(()=>{const c=document.querySelectorAll(".lw-c");c[c.length-1].scrollIntoView({block:"center"});},50);});
  on("lwClear",ev=>{const b=ev.currentTarget;if(b.dataset.confirm){lwDoc={p:[{s:[]}]};lwUndo=[];lwSave();renderMushaf();}else{b.dataset.confirm="1";b.textContent="امحُ كل اللوح؟ اضغط مرة أخرى";}});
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
  const fit=()=>{const w=c.clientWidth||c.parentElement.clientWidth;const h=w*LW_H/LW_W;const r=window.devicePixelRatio||1;c.width=Math.round(w*r);c.height=Math.round(h*r);c.style.height=h+"px";lwDraw(c,pg);};
  fit(); if(!edit) return;
  if(lwPen) c.style.touchAction="pan-y";
  let cur=null;
  const pt=e=>{const b=c.getBoundingClientRect();return [Math.round((e.clientX-b.left)*LW_W/b.width),Math.round((e.clientY-b.top)*LW_W/b.width)];};
  c.onpointerdown=e=>{if(e.pointerType==="pen"&&!lwPen){lwPen=true;document.querySelectorAll(".lw-c").forEach(z=>z.style.touchAction="pan-y");}
    if(lwPen&&e.pointerType==="touch")return;  // with a stylus, the finger scrolls
    e.preventDefault();c.setPointerCapture(e.pointerId);const p=pt(e);
    if(lwTool==="er"){cur={er:[],p:pi};lwErase(pg,p,cur);lwDraw(c,pg);return;}
    cur={s:{w:e.pointerType==="pen"?Math.round(4+(e.pressure||.5)*6):6,d:[p[0],p[1]]},p:pi};if(lwTool==="red")cur.s.c="r";};
  c.onpointermove=e=>{if(!cur)return;e.preventDefault();const ev=e.getCoalescedEvents?e.getCoalescedEvents():[e];
    for(const q of ev){const p=pt(q);if(cur.er){lwErase(pg,p,cur);}else{const d=cur.s.d;const dx=p[0]-d[d.length-2],dy=p[1]-d[d.length-1];if(dx*dx+dy*dy>=4)d.push(p[0],p[1]);}}
    if(cur.er)lwDraw(c,pg);else lwDrawLive(c,cur.s);};
  const end=()=>{if(!cur)return;if(cur.er){if(cur.er.length){lwUndo.push({t:"er",p:pi,s:cur.er.reverse()});lwSave();}}else{pg.s.push(cur.s);lwUndo.push({t:"add",p:pi,s:cur.s});lwSave();lwDraw(c,pg);}
    cur=null;const u=document.getElementById("lwUndo");if(u)u.disabled=!lwUndo.length;};
  c.onpointerup=end;c.onpointercancel=end;c.onpointerleave=e=>{if(e.pointerType!=="mouse")end();};
  window.addEventListener("resize",fit,{once:true});}
function lwErase(pg,p,cur){for(let i=pg.s.length-1;i>=0;i--){const d=pg.s[i].d;for(let j=0;j<d.length;j+=2){const dx=d[j]-p[0],dy=d[j+1]-p[1];if(dx*dx+dy*dy<900){cur.er.push({i,s:pg.s[i]});pg.s.splice(i,1);break;}}}}
function lwLines(g,w,h){const k=w/LW_W;g.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue("--line")||"#ddd";g.lineWidth=1;
  if(lwBg==="b")return;const n=lwBg==="15"?15:18;const top=60*k,bot=h-50*k,step=(bot-top)/n;
  g.beginPath();for(let i=1;i<=n;i++){const y=Math.round(top+i*step)+.5;g.moveTo(30*k,y);g.lineTo(w-30*k,y);}g.stroke();
  if(lwBg==="15"){g.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue("--gold-leaf")||"#c9a24a";g.strokeRect(20*k,20*k,w-40*k,h-40*k);}}
const LW_RED="#c62828";
function lwStroke(g,s,k){const d=s.d;if(s.c==="r")g.strokeStyle=LW_RED;g.lineWidth=s.w*k;g.lineCap="round";g.lineJoin="round";g.beginPath();g.moveTo(d[0]*k,d[1]*k);
  if(d.length===2){g.lineTo(d[0]*k+.1,d[1]*k);}else for(let j=2;j<d.length-2;j+=2){const mx=(d[j]+d[j+2])/2,my=(d[j+1]+d[j+3])/2;g.quadraticCurveTo(d[j]*k,d[j+1]*k,mx*k,my*k);}
  if(d.length>2)g.lineTo(d[d.length-2]*k,d[d.length-1]*k);g.stroke();}
function lwDraw(c,pg){const g=c.getContext("2d");const w=c.width,h=c.height;g.clearRect(0,0,w,h);lwLines(g,w,h);const k=w/LW_W;
  const ink=getComputedStyle(document.documentElement).getPropertyValue("--ink")||"#111";pg.s.forEach(s=>{g.strokeStyle=ink;lwStroke(g,s,k);});}
function lwDrawLive(c,s){const g=c.getContext("2d");const k=c.width/LW_W;g.strokeStyle=s.c==="r"?LW_RED:(getComputedStyle(document.documentElement).getPropertyValue("--ink")||"#111");const d=s.d;if(d.length<4)return;
  const t={w:s.w,d:d.slice(-6),c:s.c};lwStroke(g,t,k);}
