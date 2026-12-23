// ---- خواتيم الآيات وأوائل السور ----
// How ayat end (the last two words, or the last one) and how surahs begin, computed on the device from the Qalun text:
// nothing is typed by hand here, so counts and places are those of the app's own mushaf.
// Forms of one ending are kept together: عزيز حكيم / العزيز الحكيم / عزيزا حكيما.
let ndV="2", ndOpen=null, ndForm=null, ndQ="", ndN=30, ndP=30, ndX=null, ndZ=null;
const ndCut=w=>w.replace(/\u06DE\s*|\u06E9/g,"").replace(/[\u06D6-\u06DB]+$/,"").trim();
// letters of a word; the article and the alif of tanween are dropped so that the forms of one word meet
function ndKey(w){
  const art=/^ا[\u064B-\u0652]?\u06EC/.test(w), tan=/[\u064B\u0657]ا$|ا[\u064B\u0657]|ا\u064E\u06E2/.test(w);
  let k=w.replace(/[أإآٱ]/g,"ا").replace(/\u0670/g,"ا").replace(/[ىے]/g,"ي").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/[^\u0621-\u063A\u0641-\u064A]/g,"").replace(/ء/g,"");
  if(tan)k=k.replace(/ا$/,""); if(art&&/^ال.{2,}/.test(k)&&!/^الله$/.test(k))k=k.slice(2);
  return k;}
function ndIdx(){if(ndX)return ndX;
  const mk=n=>{const m=new Map();
    Q.t.forEach((S,s)=>S.forEach((t,a)=>{const W=ayaParts(t).words;const I=[];for(let i=W.length-1;i>=0&&I.length<n;i--)if(ndKey(W[i]))I.unshift(i);
      if(I.length<n)return;const key=I.map(i=>ndKey(W[i])).join(" ");let e=m.get(key);if(!e){e={k:key,L:[]};m.set(key,e);}
      e.L.push({s:s+1,a:a+1,i:I[0],f:I.map(i=>ndCut(W[i])).join(" ")});}));
    const L=[...m.values()].filter(e=>e.L.length>=3);
    L.forEach(e=>{const c=new Map();e.L.forEach(o=>{o.g=ndForms(o.f);c.set(o.g,(c.get(o.g)||0)+1);});e.F=[...c.entries()].sort((x,y)=>y[1]-x[1]);e.t=e.F[0][0];});
    return L.sort((x,y)=>y.L.length-x.L.length);};
  ndX={2:mk(2),1:mk(1)};return ndX;}
// a form is written in plain letters, so that it is the same ending whatever the vowel of the wasl, the last vowel or an idgham
function ndForms(f){return f.split(" ").map(w=>w.replace(/و\u0670/g,"ا").replace(/ى\u0670/g,"ى").replace(/\u0670/g,"ا").replace(/([ـيىوا])[\u064B-\u0652]*([\u0654\u0655])/g,(_,c,h)=>c==="و"?"ؤ":c==="ا"?(h==="\u0655"?"إ":"أ"):"ئ").replace(/[^\u0621-\u063A\u0641-\u064Aے]/g,"").replace(/ے/g,"ي").replace(/ءا/g,"آ").replace(/اءي/g,"ائي").replace(/^ياأ/,"يا أ")).join(" ");}
function ndCnt(n){return n===1?"موضع":n===2?"موضعان":n<=10?n+" مواضع":n+" موضعًا";}
function ndText(o,hide){const W=ayaParts(Q.t[o.s-1][o.a-1]);const w=W.words.map(ndCut);const from=Math.max(0,o.i-(hide?40:9));
  return `${from?"… ":""}${esc(w.slice(from,o.i).join(" "))} ${hide?`<span class="nd-gap">؟</span>`:`<span class="nd-e">${esc(w.slice(o.i).join(" "))}</span> ${esc(W.num)}`}`;}
function ndSectionHTML(){
  const seg=`<div class="chips" style="margin:0 0 10px">${[["2","آخر كلمتين"],["1","آخر كلمة"],["o","أوائل السور"]].map(([k,t])=>`<button class="chip ${ndV===k?"on":""}" data-ndv="${k}">${t}</button>`).join("")}</div>`;
  if(ndZ) return ndQuizHTML();
  if(ndV==="o") return seg+ndOpenHTML();
  const q=ndKeyQ(ndQ); const inS=o=>!mtSur||o.s===mtSur;
  const L=ndIdx()[ndV].map(e=>({e,n:mtSur?e.L.filter(inS).length:e.L.length})).filter(x=>x.n&&(!q||x.e.k.includes(q))).sort((x,y)=>y.n-x.n);
  return seg+`<div class="card mt-due" style="margin-bottom:10px"><div class="grow"><b>كيف تنتهي الآية؟</b><span>10 أسئلة${mtSur?" من سورة "+esc(SURAHS[mtSur-1][0]):" من القرآن كله"}</span></div><button class="mt-due-b" data-ndquiz="1">اختبرني</button></div>
    <input id="ndQ" type="search" class="nd-in" placeholder="ابحث: غفور رحيم، يعقلون…" value="${esc(ndQ)}" aria-label="ابحث في الخواتيم">
    <div class="card" style="padding:4px 12px">${L.length?L.slice(0,ndN).map(({e,n})=>{const op=ndOpen===e.k;
      return `<div class="dh-e${op?" open":""}"><button class="dh-h" data-ndopen="${esc(e.k)}" aria-expanded="${op}"><span class="grow"><b>${esc(e.t)}</b><span class="meta" style="display:block">${ndCnt(n)}${mtSur&&n<e.L.length?" هنا، و"+e.L.length+" في القرآن":""}</span></span><span class="meta">${op?"▴":"▾"}</span></button>${op?ndBodyHTML(e,inS):""}</div>`;}).join(""):`<p class="meta">لا خاتمة بهذا اللفظ${mtSur?" في هذه السورة":""}.</p>`}</div>
    ${L.length>ndN?`<button class="linkbtn" data-ndmore="1" style="padding:6px 0">المزيد (${L.length-ndN})</button>`:""}
    <p class="help">الخواتيم التي تتكرر ثلاث مرات أو أكثر، محسوبة من نصّ مصحف قالون. تُجمع صيغ الخاتمة الواحدة معًا (عزيز حكيم، العزيز الحكيم، عزيزا حكيما).</p>`;}
function ndKeyQ(t){return String(t).trim().split(/\s+/).map(w=>ndKey(w).replace(/^ال(?=.{3})/,"")).filter(Boolean).join(" ");}
function ndBodyHTML(e,inS){const all=e.L.filter(inS);const F=e.F.filter(([f])=>all.some(o=>o.g===f));const P=ndForm?all.filter(o=>o.g===ndForm):all;
  return `<div class="dh-body">${F.length>1?`<div class="chips" style="margin:0 0 6px"><button class="chip ${ndForm?"":"on"}" data-ndform="">الكل (${all.length})</button>${F.map(([f])=>`<button class="chip ${ndForm===f?"on":""}" data-ndform="${esc(f)}">${esc(f)} (${all.filter(o=>o.g===f).length})</button>`).join("")}</div>`:""}
    ${P.slice(0,ndP).map(o=>`<div class="mt-it"><div class="mt-h"><button class="linkbtn sm" data-goloc="${o.s}:${o.a}::">${esc(SURAHS[o.s-1][0])} ${o.a}</button></div><div class="mq">${ndText(o)}</div></div>`).join("")}
    ${P.length>ndP?`<button class="linkbtn" data-ndpmore="1" style="padding:6px 0">المزيد (${P.length-ndP})</button>`:""}</div>`;}
// surahs that begin with the same word; those of التسبيح (سبّح، يسبّح، سبحان) are one group
function ndOpenHTML(){const m=new Map();
  Q.t.forEach((S,s)=>{const w=ayaParts(S[0]).words.map(ndCut).filter(x=>ndKey(x));let k=ndKey(w[0]);if(/^ي?سبح/.test(k))k="سبح";let l=m.get(k);if(!l){l=[];m.set(k,l);}l.push({s:s+1,w});});
  const G=[...m.values()].filter(l=>l.length>1&&(!mtSur||l.some(x=>x.s===mtSur))).sort((x,y)=>y.length-x.length||x[0].s-y[0].s);
  return (G.length?G.map(l=>{const names=[...new Set(l.map(x=>ndForms(x.w[0])))];return `<div class="card mt-g"><b>${esc(names.join("، "))}</b> <span class="meta">${l.length===2?"سورتان":l.length<=10?l.length+" سور":l.length+" سورة"}</span>
    ${l.map(x=>`<div class="mt-it"><div class="mt-h"><button class="linkbtn sm" data-goloc="${x.s}:1::">${esc(SURAHS[x.s-1][0])}</button></div><div class="mq">${x.w.slice(0,10).map((y,i)=>i?esc(y):`<span class="nd-e">${esc(y)}</span>`).join(" ")}${x.w.length>10?" …":""}</div></div>`).join("")}</div>`;}).join(""):`<p class="meta">لا سورة أخرى تبدأ بمثل ما تبدأ به هذه السورة.</p>`)+
    `<p class="help">السور التي تبدأ بالكلمة نفسها، من نصّ مصحف قالون.</p>`;}
// ---- quiz: an ayah without its end, four endings that are easily confused ----
function ndShuf(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
let ndAllF=null;
function ndFormsAll(){if(ndAllF)return ndAllF;const m=new Map();ndIdx()[2].forEach(e=>e.L.forEach(o=>{const x=m.get(o.g);if(x)x.n++;else m.set(o.g,{g:o.g,n:1,k:e.k,p:e.k.split(" ")});}));return ndAllF=[...m.values()];}
function ndAsk(o,e){const p=e.k.split(" "),z=p[1];
  const sc=x=>(x.k===e.k?3:0)+(x.p[1]===z?3:0)+(x.p[0]===p[0]?2:0)+(x.p[1].slice(-2)===z.slice(-2)?2:0)+(x.p[1][0]===z[0]&&/ون$/.test(z)?1:0)+Math.min(1,x.n/20)+Math.random()*1.5;
  const S=ndFormsAll().filter(x=>x.g!==o.g).map(x=>[sc(x),x]).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
  const D=[];let same=0;for(const x of S){if(x.k===e.k&&++same>1)continue;D.push(x.g);if(D.length===3)break;}
  return {o,ok:o.g,opts:ndShuf([o.g,...D]),pick:null};}
function ndStart(){const pool=[];ndIdx()[2].forEach(e=>e.L.forEach(o=>{if((!mtSur||o.s===mtSur)&&o.i>=3)pool.push([o,e]);}));
  if(pool.length<3){toast("لا توجد في هذه السورة خواتيم متكررة تكفي للاختبار");return;}
  ndZ={i:0,Q:ndShuf(pool).slice(0,10).map(([o,e])=>ndAsk(o,e))};}
function ndQuizHTML(){const n=ndZ.Q.length,good=ndZ.Q.filter(q=>q.pick===q.ok).length;
  if(ndZ.i>=n){const bad=ndZ.Q.filter(q=>q.pick!==q.ok);
    return `<div class="card"><b>${good} من ${n}</b><p class="meta" style="margin:4px 0 8px">${bad.length?"راجع هذه المواضع:":"أحسنت، كلها صحيحة."}</p>${bad.map(q=>`<div class="mt-it"><div class="mt-h"><button class="linkbtn sm" data-goloc="${q.o.s}:${q.o.a}::">${esc(SURAHS[q.o.s-1][0])} ${q.o.a}</button></div><div class="mq">${ndText(q.o)}</div><div class="meta">اخترت: ${esc(q.pick)}</div></div>`).join("")}
      <div class="bar-acts" style="margin-top:10px"><button class="btn sm" data-ndquiz="1">10 أسئلة أخرى</button><button class="btn ghost sm" data-ndquiz="0">رجوع</button></div></div>`;}
  const q=ndZ.Q[ndZ.i],o=q.o;const prev=o.a>1?ayaParts(Q.t[o.s-1][o.a-2]):null;
  return `<div class="card"><div class="mt-h"><span class="meta">السؤال ${ndZ.i+1} من ${n} · سورة ${esc(SURAHS[o.s-1][0])}</span><button class="linkbtn sm" data-ndquiz="0">إنهاء</button></div>
    ${prev?`<div class="mq nd-t nd-prev">${esc((prev.words.length>8?"… ":"")+prev.words.slice(-8).map(ndCut).join(" "))} ${esc(prev.num)}</div>`:""}
    <div class="mq nd-t">${ndText(o,!q.pick)}</div>
    <div class="nd-opts">${q.opts.map((x,i)=>`<button class="nd-o${q.pick?(x===q.ok?" ok":x===q.pick?" no":""):""}" data-ndpick="${i}" ${q.pick?"disabled":""}>${esc(x)}</button>`).join("")}</div>
    ${q.pick?`<p class="meta" role="status" style="margin:8px 0">${q.pick===q.ok?"✓ صحيح":"✗ الصحيح: "+esc(q.ok)} · الآية ${o.a}</p><button class="btn sm" data-ndnext="1">${ndZ.i+1<n?"التالي":"النتيجة"}</button>`:""}</div>`;}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-ndv],[data-ndopen],[data-ndform],[data-ndmore],[data-ndpmore],[data-ndquiz],[data-ndpick],[data-ndnext]");if(!t)return;const d=t.dataset;
  if(d.ndv){ndV=d.ndv;ndOpen=null;ndForm=null;ndN=30;}
  else if(d.ndopen!==undefined){ndOpen=ndOpen===d.ndopen?null:d.ndopen;ndForm=null;ndP=30;}
  else if(d.ndform!==undefined){ndForm=d.ndform||null;ndP=30;}
  else if(d.ndmore)ndN+=30; else if(d.ndpmore)ndP+=30;
  else if(d.ndquiz!==undefined){ndZ=null;if(d.ndquiz==="1")ndStart();}
  else if(d.ndpick!==undefined){const q=ndZ&&ndZ.Q[ndZ.i];if(!q||q.pick)return;q.pick=q.opts[+d.ndpick];ztNote(q.o.s,{k:"c",a:q.o.a,i:q.o.i},q.pick===q.ok);}
  else if(d.ndnext&&ndZ)ndZ.i++;
  renderList();});
document.addEventListener("input",e=>{if(!e.target||e.target.id!=="ndQ")return;ndQ=e.target.value;ndN=30;ndOpen=null;const p=e.target.selectionStart;renderList();const n=document.getElementById("ndQ");if(n){n.focus();try{n.setSelectionRange(p,p);}catch(_){}}});
document.addEventListener("change",e=>{if(e.target&&e.target.id==="mtSur"){ndZ=null;ndOpen=null;ndForm=null;ndN=30;}},true);
