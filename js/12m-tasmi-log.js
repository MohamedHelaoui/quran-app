// ---- «السابقة»: the recitations kept on this device (IndexedDB) ----
// Kept: the sounds that were heard (as in «ملف التشخيص»), never the voice. Opened again, a recitation is judged by the judge of today,
// then the answers given to its notes («ليس خطأ», «سجّله») are put back. m = a line of the list, d = the sounds, zipped where the browser can.
const TL_MAX=40;let tlL=null,tlBusy="",tlAsk=0;
function tlDB(){return new Promise((ok,no)=>{const r=indexedDB.open("quran-tasmi",1);r.onupgradeneeded=()=>{r.result.createObjectStore("m",{keyPath:"id"});r.result.createObjectStore("d");};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});}
function tlTx(mode,f){return tlDB().then(db=>new Promise((ok,no)=>{const t=db.transaction(["m","d"],mode);let r;const q=f(t.objectStore("m"),t.objectStore("d"));if(q)q.onsuccess=()=>{r=q.result;};t.oncomplete=()=>{db.close();ok(r);};t.onerror=t.onabort=()=>{db.close();no(t.error);};}));}
const tlPipe=(x,s)=>new Response(new Blob([x]).stream().pipeThrough(s));
async function tlZip(s){return typeof CompressionStream==="undefined"?s:tlPipe(s,new CompressionStream("gzip")).arrayBuffer();}
async function tlUnzip(x){return typeof x==="string"?x:tlPipe(x,new DecompressionStream("gzip")).text();}
const tlWho=()=>sbUser?sbUser.id:"";   // each account sees its own recitations
function tlMeta(T,at){return {id:at,r:T.r,n:T.seq.length,h:T.seen.size,t:tsSpent(T),c:tsNotes(T).length,mb:!!T.mb,u:tlWho(),log:[...T.log],no:T.no||[],pk:[...(T.pk||[])]};}
async function tlPut(m,str){const z=await tlZip(str);await tlTx("readwrite",(M,D)=>{M.put(m);D.put(z,m.id);});
  const L=(await tlTx("readonly",M=>M.getAll())).sort((a,b)=>b.id-a.id);if(L.length>TL_MAX)await tlTx("readwrite",(M,D)=>{L.slice(TL_MAX).forEach(x=>{M.delete(x.id);D.delete(x.id);});});tlL=null;}
function tlSave(T){if(!T.seen.size||!T.ev||!T.ev.length)return;const s=tsDiag(T);T.id=Date.now();const old=[T.from,T.snap];T.from=T.snap=0;tsMark(T,T.id);tslPut(tlMeta(T,T.id));tlPut(tlMeta(T,T.id),s).then(()=>tsDrop(old)).catch(e=>{T.id=0;console.error("tasmi",e);toast("تعذّر حفظ التسميع على هذا الجهاز");});}
// an answer to a note
function tlMark(T){if(!T.id)return;tlL=null;const m=tlMeta(T,T.id);tslPut(m);tlTx("readwrite",M=>{const q=M.get(T.id);q.onsuccess=()=>{if(q.result)M.put({...m,mb:q.result.mb});};}).catch(e=>console.error("tasmi",e));}
function tlRun(d,m){const words=tjWords(tsRef,tsMapD,Q.t[d.r.s-1],d.r.s,d.r.a,d.r.a2),seq=words.map(w=>w.k);
  const ev=d.ev.map(e=>({frameMs:e.ms,phonemes:e.ph.map(([p,start,end,conf])=>({p,start,end,conf})),posteriors:e.k?{k:e.k,startFrame:e.s,nFrames:e.nf,ids:e.ids,probs:e.pr}:undefined}));
  const T={id:m.id,words,r:{...d.r},st:"done",seq,idx:new Map(seq.map((k,i)=>[k,i])),seen:new Set(),bad:new Map(),ext:[],pos:-1,peek:-1,log:new Set(m.log||[]),no:[...(m.no||[])],hint:0,dur:m.t||0,pk:new Set((m.pk||d.pk||[]).filter(k=>seq.includes(k))),ses:{evidence:()=>ev}};
  tsFinal(T);T.ses=null;T.no.forEach(x=>{if(/^[xc]/.test(x))T.ext=T.ext.filter(e=>e.t+e.k!==x);else if(T.idx.has(x)){T.seen.add(x);T.bad.delete(x);}});return T;}
async function tlOpen(id){if(tlBusy)return;tlBusy="جارٍ الفتح…";renderTasmi();
  try{const [m,z]=[await tlTx("readonly",M=>M.get(id)),await tlTx("readonly",(M,D)=>D.get(id))];const d=JSON.parse(await tlUnzip(z));await tsData();await new Promise(r=>setTimeout(r,30));const T=tlRun(d,m);
    tlBusy="";if(view!=="tasmi"||tsTab!=="old"||ts)return;ts=T;renderTasmi();window.scrollTo(0,0);}
  catch(e){tlBusy="";console.error("tasmi",e);toast("تعذّر فتح هذا التسميع");if(view==="tasmi")renderTasmi();}}
// a «ملف التشخيص» saved earlier comes into the list
async function tlFile(f){if(tlBusy)return;tlBusy="جارٍ قراءة الملف…";renderTasmi();
  try{const s=await f.text(),d=JSON.parse(s),r=d.r,L=await tlTx("readonly",M=>M.getAll());if(d.f!=="tasmi-diag"||!Array.isArray(d.ev)||!r||!Q.t[r.s-1]||!(r.a>=1&&r.a<=r.a2&&r.a2<=Q.t[r.s-1].length))throw new Error("not a tasmi file");
    const id=Date.parse(d.date)||Date.now();if(!L.some(x=>x.id===id)){await tsData();await new Promise(r=>setTimeout(r,30));const T=tlRun(d,{id,no:d.no});await tlPut(tlMeta(T,id),s);}tlBusy="";tlOpen(id);}
  catch(e){tlBusy="";console.error("tasmi",e);toast("هذا الملف ليس ملف تشخيص صالحًا");if(view==="tasmi")renderTasmi();}}
function tlWhen(id){try{return new Date(id).toLocaleString("ar-u-nu-latn",{day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"});}catch(e){return "";}}
function tlRender(el){if(!tlL&&!tlBusy)tlTx("readonly",M=>M.getAll()).then(L=>{tlL=tlAll(L.filter(x=>(x.u||"")===tlWho())).sort((a,b)=>b.id-a.id);}).catch(e=>{console.error("tasmi",e);tlL=[];}).then(()=>{if(view==="tasmi"&&tsTab==="old"&&!ts)renderTasmi();});
  el.innerHTML=`<div class="tk-top"><button class="icon-nav" id="tsBack" aria-label="رجوع">→</button><div class="grow"><div class="tk-t">التسميع <span class="ts-beta">تجريبي</span></div><div class="meta">التسميعات السابقة</div></div></div>${tsTabsHTML()}
    ${tlBusy?`<div class="card" role="status">${tlBusy}</div>`:!tlL?`<p class="help">جارٍ التحميل…</p>`:!tlL.length?`<div class="card"><b>لا تسميعات محفوظة بعد</b><p class="help" style="margin:4px 0 0">كل تسميع تُنهيه يُحفظ هنا مع ملاحظاته.</p></div>`
      :`<div class="card">${tlL.map(m=>`<div class="ts-it tl-it"><button class="tl-o grow" data-tlo="${m.id}"><b>${esc(SURAHS[m.r.s-1][0])} ${m.r.a}–${m.r.a2}</b><span class="meta">${esc(tlWhen(m.id))}${m.t?" · ⏱ "+tsTime(m.t):""}${m.mb?" · مسابقة":""}${m.far?" · على جهاز آخر":""}</span><span class="meta">سُمع ${m.h} من ${m.n} كلمة · ${m.c?"ملاحظات: "+m.c:"دون ملاحظات"}</span></button><button class="btn ghost sm" data-tlx="${m.id}">${tlAsk===m.id?"تأكيد الحذف":"احذف"}</button></div>`).join("")}</div>`}
    ${tlBusy?"":`<p class="help">على كل أجهزتك: سطر قصير لكل تسميع (المقطع، الوقت، ما سُمع، عدد الملاحظات). أما الحروف التي سُمعت فتبقى على الجهاز الذي سمّعت فيه (آخر ${TL_MAX})، وبها يُفتح التسميع. صوتك لا يُحفظ أبدًا.</p><label class="btn ghost sm tl-f">افتح ملف تشخيص<input type="file" id="tlF" accept=".json,application/json"></label>`}`;
  document.getElementById("tsBack").onclick=()=>{tsTab="p";setView("mushaf");};
  el.querySelectorAll("[data-tlo]").forEach(b=>b.onclick=()=>{tlAsk=0;const id=+b.dataset.tlo,m=(tlL||[]).find(x=>x.id===id);if(m&&m.far){toast("هذا التسميع على جهاز آخر: يُفتح هناك بملاحظاته");return;}tlOpen(id);});
  el.querySelectorAll("[data-tlx]").forEach(b=>b.onclick=()=>{const id=+b.dataset.tlx;if(tlAsk!==id){tlAsk=id;renderTasmi();return;}tlAsk=0;tslDel(id);tlTx("readwrite",(M,D)=>{M.delete(id);D.delete(id);}).catch(e=>{console.error("tasmi",e);toast("تعذّر الحذف");}).then(()=>{tlL=null;renderTasmi();});});
  const f=document.getElementById("tlF");if(f)f.onchange=()=>{if(f.files[0])tlFile(f.files[0]);};
  tsBind(el);}
// the short line goes with the account (synced): passage, time, words heard, notes. Not the sounds, not the voice.
function tslPut(m){if(!state)return;const L=(state.tsl||[]).filter(x=>x.id!==m.id);L.push({id:m.id,r:{...m.r},n:m.n,h:m.h,t:Math.round(m.t||0),c:m.c,nn:(m.no||[]).length,mb:!!m.mb});state.tsl=normTsl(L);save();}
function tslDel(id){if(!state||!state.tsl)return;const n=state.tsl.length;state.tsl=state.tsl.filter(x=>x.id!==id);if(state.tsl.length!==n)save();}
// the lines of this device and those of the account, once each (this device's first: they can be opened)
function tlAll(L){const have=new Set((L||[]).map(x=>x.id));return (L||[]).concat((state.tsl||[]).filter(x=>!have.has(x.id)).map(x=>({...x,far:true,no:Array(x.nn||0).fill("")})));}
