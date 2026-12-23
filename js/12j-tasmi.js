// ---- «التسميع» (experimental): recite from memory, the app listens on the device and shows what was wrong or left out ----
// Engine: @tilawa/core (MIT), bundled in vendor/tilawa. Its Hafs reference was moved to Qalun by tools/build_tasmi.py (tasmi/ref.json);
// tasmi/map.json gives the place of each word in qaloon.json, negative where the two riwayat differ (pronunciation not judged there).
// The voice never leaves the device. Nothing enters the mistakes unless the user presses «سجّله».
const TS_WASM="https://cdn.jsdelivr.net/npm/onnxruntime-web@1.30.0/dist/";
let tsEng=null, tsLib=null, tsMap=null, tsLd=null, tsPct="", tsErr="", tsR=null, tsHide=(()=>{try{return localStorage.getItem("quran-tshide")!=="0";}catch(e){return true;}})();
// the run: st = "wait" (opening the microphone) | "rec" | "end" (last words) | "done"; seen = words heard; bad = id -> mistake
let ts=null, tsBackTk=null, tsLock=null;
function tsReadyBefore(){try{return localStorage.getItem("quran-ts")==="1";}catch(e){return false;}}
const tsU=p=>new URL(p,document.baseURI).href;
function tsLoad(){
  if(tsEng) return Promise.resolve(tsEng); if(tsLd) return tsLd; tsErr="";tsPct="";
  const J=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u+" "+r.status);return r.json();});
  tsLd=Promise.all([import(tsU("vendor/tilawa/tilawa.mjs")),J("tasmi/ref.json"),J("tasmi/map.json"),loadQ()]).then(([lib,ref,map])=>{tsLib=lib;tsMap=map.m;
    return lib.createTilawa({reference:ref,telemetry:false,wordVerifier:false,wasmPaths:TS_WASM,
      onProgress:p=>{const t=p.stage==="model"?Math.round(100*p.fraction)+"%":"";if(t!==tsPct){tsPct=t;const e=document.getElementById("tsPct");if(e)e.textContent=t;}}});
  }).then(e=>{tsEng=e;tsLd=null;try{localStorage.setItem("quran-ts","1");}catch(_){}if(view==="tasmi")renderTasmi();return e;})
  .catch(e=>{tsLd=null;tsErr=navigator.onLine===false?"لا يوجد اتصال بالإنترنت.":"تعذّر تحميل محرّك التسميع.";console.error("tasmi",e);if(view==="tasmi")renderTasmi();});
  return tsLd;}
function tsOpen(s,a,a2){tsStop(true);ts=null;tsR={s,a,a2};setView("tasmi");}
// the ayat of the mushaf page: only one surah at a time (the one with most ayat on the page)
function tsPage(pg){const g={};(PAGE_IDX[pg]||[]).forEach(([s,a])=>(g[s]=g[s]||[]).push(a));const e=Object.entries(g).sort((x,y)=>y[1].length-x[1].length)[0];return e?[+e[0],e[1][0],e[1][e[1].length-1]]:[1,1,7];}
// Qalun ayat -> ayat of the reference that hold their words
function tsPassage(r){let lo=0,hi=0;tsMap[r.s-1].forEach((W,h)=>{if(W.some(v=>{const q=Math.floor(Math.abs(v)/1000);return v&&q>=r.a&&q<=r.a2;})){lo=lo||h+1;hi=h+1;}});return {surah:r.s,fromAyah:lo,toAyah:hi};}
function tsW(l){const v=((tsMap[l.surah-1]||[])[l.ayah-1]||[])[l.word-1];if(!v)return null;const n=Math.abs(v);return {a:Math.floor(n/1000),w:n%1000-1,diff:v<0};}
function tsSeq(r){const o=[];for(let a=r.a;a<=r.a2;a++)ayaParts(Q.t[r.s-1][a-1]).words.forEach((x,w)=>{if(/[\u0621-\u064a\u066e-\u06d3]/.test(x))o.push(a+":"+w);});return o;}
function tsKeys(sp){const o=[];const M=tsMap[sp.start.surah-1];for(let h=sp.start.ayah;h<=sp.end.ayah;h++){const n=M[h-1].length;for(let w=h===sp.start.ayah?sp.start.word:1;w<=(h===sp.end.ayah?sp.end.word:n);w++){const x=tsW({surah:sp.start.surah,ayah:h,word:w});if(x)o.push(x.a+":"+x.w);}}return o;}
function tsEvent(e){const T=ts;if(!T)return;const r=T.r;
  if(e.type==="position"){
    (e.withdrawn||[]).forEach(l=>{const x=tsW(l);if(x)T.seen.delete(x.a+":"+x.w);});
    const o=e.observed[0];if(e.state!=="locked"||!o||o.span.start.surah!==r.s)return;
    const K=tsKeys(o.span).filter(k=>T.idx.has(k));K.forEach(k=>T.seen.add(k));if(K.length)T.pos=T.idx.get(K[K.length-1]);
    tsPaint();return;}
  if(e.type!=="checker")return;
  if(e.state==="resolved"||e.state==="uncertain"){if(T.bad.delete(e.id))tsPaint();return;}
  if(e.state!=="confirmed"||e.location.surah!==r.s)return;
  const x=tsW(e.location);if(!x)return;const k=x.a+":"+x.w;if(!T.idx.has(k))return;
  const om=e.errorClass==="omitted_word"||e.errorClass==="skipped_passage";
  if(!om&&!["wrong_word","added_word"].includes(e.errorClass))return;
  if(x.diff&&!om)return;                                   // Qalun and Hafs differ on this word: the engine is no judge here
  let ks=[k];
  if(e.errorClass==="skipped_passage"){let i=T.idx.get(k)+1;while(i<T.seq.length&&i<T.pos&&!T.seen.has(T.seq[i]))ks.push(T.seq[i++]);}
  if([...T.bad.values()].some(b=>b.ks.includes(k)))return;
  T.bad.set(e.id,{ks,t:e.errorClass==="skipped_passage"?"s":om?"o":e.errorClass==="added_word"?"a":"w"});if(navigator.vibrate)try{navigator.vibrate(60);}catch(_){}
  tsPaint();}
function tsStart(){
  const r=tsR;if(!tsEng||!r)return;let prep;try{prep=tsLib.prepareMicrophone();}catch(e){tsMicErr(e);return;}   // inside the tap (iPhone/iPad)
  const seq=tsSeq(r);const T=ts={r:{...r},st:"wait",seq,idx:new Map(seq.map((k,i)=>[k,i])),seen:new Set(),bad:new Map(),pos:-1,peek:-1,lv:0,mic:null,ses:null,log:new Set()};
  renderTasmi();
  try{T.ses=tsEng.startMemorization(tsPassage(r));}catch(e){prep.release();tsMicErr(e);return;}
  T.ses.subscribe(e=>{if(ts===T)tsEvent(e);});
  tsEng.listen(T.ses,{prepared:prep,onLevel:db=>{T.lv=Math.max(0,Math.min(1,(db+60)/45));const m=document.getElementById("tsLv");if(m)m.style.transform="scaleX("+T.lv.toFixed(2)+")";},
    onError:e=>{console.error("tasmi",e);if(ts===T&&T.st==="rec"){toast("توقّف التسميع بسبب خطأ");tsStop();}}})
  .then(m=>{T.mic=m;if(ts!==T||T.st!=="wait"){m.stop().catch(()=>{});return;}T.st="rec";tsWake(true);renderTasmi();}).catch(e=>{if(ts===T)tsMicErr(e);});}
function tsMicErr(e){ts=null;tsWake(false);console.error("tasmi",e);tsErr=e&&e.reason==="denied"?"لم يُسمح للتطبيق بالميكروفون. اسمح به من إعدادات المتصفح ثم أعد المحاولة.":"تعذّر تشغيل الميكروفون.";renderTasmi();}
function tsStop(quiet){const T=ts;tsWake(false);if(!T||T.st==="end"||T.st==="done")return;
  if(quiet){T.st="done";if(ts===T)ts=null;if(T.mic)T.mic.stop().then(()=>T.ses.dispose()).catch(()=>{});return;}
  T.st="end";renderTasmi();const fin=()=>{if(T.ses)T.ses.dispose();if(ts!==T)return;T.st="done";renderTasmi();window.scrollTo(0,0);};
  (T.mic?T.mic.stop():Promise.resolve()).then(fin,fin);}
function tsWake(on){try{if(on&&navigator.wakeLock)navigator.wakeLock.request("screen").then(l=>{if(ts&&ts.st==="rec")tsLock=l;else l.release();}).catch(()=>{});else if(!on&&tsLock){tsLock.release().catch(()=>{});tsLock=null;}}catch(e){}}
function tsBadAt(){const m=new Map();if(ts)ts.bad.forEach((b,id)=>b.ks.forEach(k=>m.set(k,b.t)));return m;}
function tsCls(k,B){const t=B.get(k);const i=ts.idx.get(k);if(t)return t==="o"||t==="s"?"ts-o":"ts-w";if(ts.seen.has(k))return "ts-ok";return tsHide&&ts.st!=="done"&&i>ts.peek?"ts-h":"";}
function tsTextHTML(){const r=ts?ts.r:tsR;const B=tsBadAt();let h="";
  for(let a=r.a;a<=r.a2;a++){const {words,num}=ayaParts(Q.t[r.s-1][a-1]);h+=words.map((x,w)=>`<span class="tsw ${ts&&ts.idx.has(a+":"+w)?tsCls(a+":"+w,B):""}" data-ts="${a}:${w}">${esc(x)}</span>`).join(" ")+`<span class="anum">${esc(num)}</span> `;}
  return `<div class="mushaf m-box ts-box"><div class="m-text">${h}</div></div>`;}
function tsPaint(){if(!ts||view!=="tasmi")return;const B=tsBadAt();document.querySelectorAll("#v-tasmi [data-ts]").forEach(s=>{if(ts.idx.has(s.dataset.ts))s.className="tsw "+tsCls(s.dataset.ts,B);});
  const n=document.getElementById("tsN");if(n)n.textContent=tsCount();
  const cur=ts.seq[ts.pos];if(cur&&ts.st==="rec"){const el=document.querySelector(`#v-tasmi [data-ts="${cur}"]`);if(el){const y=el.getBoundingClientRect();if(y.bottom>window.innerHeight*.68||y.top<60)window.scrollBy({top:y.top-window.innerHeight*.35,behavior:"smooth"});}}}
function tsCount(){const n=ts.bad.size;return ts.seen.size+" من "+ts.seq.length+" كلمة"+(n?" · ملاحظات: "+n:"");}
function tsResHTML(){const L=[...ts.bad.entries()].sort((x,y)=>ts.idx.get(x[1].ks[0])-ts.idx.get(y[1].ks[0]));const N={w:"كلمة مختلفة",o:"كلمة متروكة",s:"موضع متروك",a:"زيادة عند"};
  const heard=ts.seen.size;
  return `<div class="card ts-res"><b>${!heard?"لم أتعرّف على تلاوتك":L.length?"مواضع تحتاج إلى مراجعة: "+L.length:"لم ألاحظ خطأً"}</b>
    <p class="help" style="margin:4px 0 0">${!heard?"قرّب الجهاز واقرأ بصوت واضح من بداية المقطع.":"سُمع "+heard+" من "+ts.seq.length+" كلمة. راجع كل ملاحظة بنفسك، فقد يخطئ التطبيق."}</p>
    ${L.map(([id,b])=>{const [a,w]=b.ks[0].split(":").map(Number);const W=ayaParts(Q.t[ts.r.s-1][a-1]).words;const same=b.ks.filter(k=>+k.split(":")[0]===a).map(k=>+k.split(":")[1]);const e=Math.max(...same);
      return `<div class="ts-it"><div class="grow"><span class="meta">آية ${a} · ${N[b.t]}${b.ks.length>1?" ("+b.ks.length+" كلمات)":""}</span><div class="ts-q">${W.slice(Math.max(0,w-2),w).map(esc).join(" ")} <mark>${W.slice(w,Math.min(e+1,w+8)).map(esc).join(" ")}${e+1>w+8?" …":""}</mark> ${W.slice(e+1,e+3).map(esc).join(" ")}</div></div>
        ${ts.log.has(id)?`<span class="meta">✓ سُجّل</span>`:`<div class="ts-acts"><button class="btn sm" data-tslog="${esc(id)}">سجّله</button><button class="btn ghost sm" data-tsno="${esc(id)}">ليس خطأ</button></div>`}</div>`;}).join("")}
  </div>`;}
function renderTasmi(){const el=document.getElementById("v-tasmi");
  if(!Q){el.innerHTML=`<p class="help">جارٍ التحميل…</p>`;loadQ().then(()=>{if(view==="tasmi")renderTasmi();}).catch(()=>{el.innerHTML=`<p class="help">تعذّر تحميل المصحف.</p>`;});return;}
  if(!tsR){const [s,a,a2]=tsPage(mPage);tsR={s,a,a2};}
  if(!tsEng&&!tsLd&&!tsErr&&tsReadyBefore())tsLoad();
  const r=ts?ts.r:tsR,L=lastAya(r.s),run=ts&&ts.st!=="done";
  el.innerHTML=`<div class="tk-top"><button class="icon-nav" id="tsBack" aria-label="رجوع">→</button><div class="grow"><div class="tk-t">التسميع <span class="ts-beta">تجريبي</span></div><div class="meta">سورة ${esc(SURAHS[r.s-1][0])} ${r.a}–${r.a2} · قالون</div></div></div>
    ${run?"":`<div class="card ts-set"><div class="tk-row"><select id="tsS" aria-label="السورة">${surOpts(r.s)}</select></div><div class="tk-row"><label class="meta">من آية <input type="number" id="tsA" min="1" max="${L}" value="${r.a}"></label><label class="meta">إلى آية <input type="number" id="tsA2" min="1" max="${L}" value="${r.a2}"></label></div>
      <label class="setting" style="cursor:pointer;margin-top:8px"><span class="meta" style="color:var(--ink)">أخفِ الآيات، وتظهر الكلمات حين أقرؤها</span><input type="checkbox" id="tsHide" ${tsHide?"checked":""} style="width:22px;height:22px;flex:none"></label></div>`}
    ${ts&&ts.st==="done"?tsResHTML():""}
    ${tsErr?`<p class="ts-err" role="alert">${esc(tsErr)}</p>`:""}
    ${tsEng?"":tsLd?`<div class="card" role="status">جارٍ تحضير التسميع… <b id="tsPct">${tsPct}</b></div>`:`<div class="card"><b>تحميل التسميع</b><p class="help">يُحمَّل مرة واحدة (نحو 45 ميغابايت على الهاتف، و90 على الحاسوب) ثم يبقى على جهازك. صوتك لا يخرج من الجهاز.</p><button class="btn" id="tsDl">⬇️ حمّل</button></div>`}
    ${tsEng&&!ts?`<p class="help">اقرأ من حفظك بصوت واضح وترتيل متوسط. يُنبَّه إلى الكلمة الخاطئة والمتروكة والآية المتخطّاة، لا إلى أحكام التجويد، وقد يفوته خطأ في الحركات. والكلمات التي تختلف فيها قالون عن حفص لا يُحكم على نطقها.</p>`:""}
    ${tsTextHTML()}
    ${tsEng?`<div class="tk-bar ts-bar">${run?`<button class="tk-dec" id="tsPeek" ${ts.st!=="rec"?"disabled":""}>ذكّرني</button><button class="tk-inc ts-stop" id="tsEnd" ${ts.st==="end"?"disabled":""}><span class="tk-l">${ts.st==="wait"?"جارٍ فتح الميكروفون…":ts.st==="end"?"جارٍ إنهاء التصحيح…":"⏹ أنهيت"}</span><span class="ts-n" id="tsN">${tsCount()}</span><i class="ts-lv"><i id="tsLv"></i></i></button>`
      :`<button class="tk-inc" id="tsGo"><span class="tk-l">🎙 ${ts?"أعد التسميع":"ابدأ التسميع"}</span></button>`}</div>`:""}`;
  const on=(i,f)=>{const b=document.getElementById(i);if(b)b.onclick=f;};
  on("tsBack",()=>{const k=tsBackTk;tsBackTk=null;tsStop(true);ts=null;const x=k&&state.rv.find(y=>y.k==="t"&&tkKey(y)===k);if(x)tkOpen(x);else setView("mushaf");});
  on("tsDl",()=>{tsLoad();renderTasmi();}); on("tsGo",()=>{tsErr="";tsStart();}); on("tsEnd",()=>tsStop());
  on("tsPeek",()=>{ts.peek=Math.max(ts.peek,ts.pos)+1;tsPaint();});
  const hd=document.getElementById("tsHide");if(hd)hd.onchange=()=>{tsHide=hd.checked;try{localStorage.setItem("quran-tshide",tsHide?"1":"0");}catch(e){}};
  const S=document.getElementById("tsS");if(S){const A=document.getElementById("tsA"),B=document.getElementById("tsA2");
    S.onchange=()=>{const s=+S.value;tsR={s,a:1,a2:Math.min(lastAya(s),10)};ts=null;tsErr="";renderTasmi();};
    const up=f=>{const c=v=>Math.min(L,Math.max(1,Math.round(Number(v))||1));let a=c(A.value),b=c(B.value);if(b<a){if(f)b=a;else a=b;}tsR={s:r.s,a,a2:b};ts=null;tsErr="";renderTasmi();};A.onchange=()=>up(true);B.onchange=()=>up(false);}
  el.querySelectorAll("[data-tslog]").forEach(b=>b.onclick=()=>{const id=b.dataset.tslog,m=ts.bad.get(id);if(!m)return;
    if(m.ks.length>5)[...new Set(m.ks.map(k=>+k.split(":")[0]))].forEach(a=>addMistake(ts.r.s,a,null));else m.ks.forEach(k=>{const [a,w]=k.split(":").map(Number);addMistake(ts.r.s,a,w);});
    ts.log.add(id);renderTasmi();toast("سُجّل في الأخطاء");});
  el.querySelectorAll("[data-tsno]").forEach(b=>b.onclick=()=>{const m=ts.bad.get(b.dataset.tsno);if(m)m.ks.forEach(k=>ts.seen.add(k));ts.bad.delete(b.dataset.tsno);renderTasmi();});}
document.addEventListener("visibilitychange",()=>{if(document.hidden&&ts&&ts.st==="rec")tsStop();});
