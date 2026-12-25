// ---- «مسابقة»: a test answered with the voice. The app gives the opening of an ayah from the chosen range, the user goes on from memory ----
// It lives in the «التسميع» screen and uses its engine, its judge and its live colours (js/12j-tasmi.js, js/12k-tasmi-judge.js).
// The passage stays in one surah. Nothing enters the mistakes unless the user presses «سجّله».
let tsTab="p", mb=null, mbOn=false;   // tsTab: "p" = a passage, "mb" = the test. mb = {i, Q:[{s,a,a2,sh:[a,w] last word given, nm: surah name asked for, res}]}
const MB_LS="quran-mb", MB_LEN={k:["قصير",35],n:["نصف وجه",70],w:["وجه",140]};
let mbC=(()=>{const d={sc:HUF()?"q":"m",s:2,j:30,n:5,len:"k"};try{return Object.assign(d,JSON.parse(localStorage.getItem(MB_LS)||"{}"));}catch(e){return d;}})();
function mbKeep(){try{localStorage.setItem(MB_LS,JSON.stringify(mbC));}catch(e){}}
function mbOpen(){tsStop(true);ts=null;tsTab="mb";setView("tasmi");}
function mbIn(s,a){if(!isMem(s,a))return false;if(mbC.sc==="s")return s===mbC.s;if(mbC.sc!=="j")return true;
  const A=RUB[(mbC.j-1)*8],B=RUB[mbC.j*8];const v=s*1000+a;return v>=A[0]*1000+A[1]&&(!B||v<B[0]*1000+B[1]);}
// the opening: at least four words, and more until no other place of the Quran goes the same way
let mbFlat=null;
function mbAll(){if(mbFlat)return mbFlat;const w=[],at=new Map();normIndex().forEach((S,s)=>{S.forEach((A,a)=>{at.set((s+1)*1000+a+1,w.length);A.forEach(x=>{if(x)w.push(x);});});w.push("|");});
  const by=new Map();w.forEach((x,i)=>{const l=by.get(x);if(l)l.push(i);else by.set(x,[i]);});return mbFlat={w,at,by};}
function mbHead(s,a,a2){const F=mbAll(),p=F.at.get(s*1000+a);let L=F.by.get(F.w[p])||[],n=1;
  while(n<4||L.length>1){if(n>=14||F.w[p+n]==="|")break;const x=F.w[p+n];L=L.filter(i=>F.w[i+n]===x);n++;}
  if(L.length>1)return null;let c=0;for(let b=a;b<=a2;b++){const N=normIndex()[s-1][b-1];for(let i=0;i<N.length;i++)if(N[i]&&++c===n)return [b,i,n];}return null;}
function mbPassage(s,a){const W=MB_LEN[mbC.len][1],N=Q.t[s-1].length;let n=0,b=a-1;while(b<N&&n<W&&mbIn(s,b+1)){b++;n+=normIndex()[s-1][b-1].filter(Boolean).length;}return {s,a,a2:b,w:n};}
function mbPick(k,used){const pool=[];for(let s=1;s<=114;s++)for(let a=1;a<=Q.t[s-1].length;a++)if(mbIn(s,a))pool.push([s,a]);ndShuf(pool);
  const W=MB_LEN[mbC.len][1],out=[],rest=[];const free=p=>![...used,...out].some(q=>q.s===p.s&&q.a<=p.a2&&q.a2>=p.a);
  const put=p=>{const h=mbHead(p.s,p.a,p.a2);if(!h||h[2]*2>p.w)return;out.push({s:p.s,a:p.a,a2:p.a2,sh:h.slice(0,2),nm:false,res:null});};
  for(const [s,a] of pool){if(out.length>=k)break;const p=mbPassage(s,a);if(p.w<W*.6){rest.push(p);continue;}if(free(p))put(p);}
  rest.sort((x,y)=>y.w-x.w);for(const p of rest){if(out.length>=k)break;if(p.w>=8&&free(p))put(p);}   // short surahs: the longest that can be had
  return out;}
function mbGo(){const L=mbPick(mbC.n,[]);if(!L.length){toast("لا توجد في هذا النطاق آيات تكفي للاختبار");return;}mb={i:0,Q:L};mbOn=true;ts=null;}
// 100, less what was wrong, what was put right, each word asked for, and the part not read. «ربما» costs nothing.
function mbScore(T,q){const i0=(T.idx.get(q.sh.join(":"))??-1)+1,n=T.seq.length-i0;const I=T.seq.map((k,i)=>T.seen.has(k)||T.bad.has(k)?i:-1).filter(i=>i>=0);const L=tsNotes();
  const e=L.filter(b=>"whorx".includes(b.t)).length,c=L.filter(b=>b.t==="c").length,h=T.hint||0;
  if(!T.seen.size)return {sc:0,e:0,c:0,h,left:n,n};const left=Math.max(0,I[0]-i0)+Math.max(0,T.seq.length-1-Math.max(I[I.length-1],i0-1));
  return {sc:Math.max(0,Math.round(100*(n-left)/n)-5*e-2*c-3*h),e,c,h,left,n};}
function mbLine(r){const o=[];if(r.e)o.push(r.e===1?"خطأ واحد":r.e===2?"خطآن":r.e<=10?r.e+" أخطاء":r.e+" خطأً");if(r.c)o.push(r.c===1?"تصحيح ذاتي":"تصحيح ذاتي ×"+r.c);if(r.h)o.push(r.h===1?"تذكير واحد":"تذكير ×"+r.h);if(r.left)o.push(r.left>=r.n?"لم يُقرأ":"بقي "+r.left+" من "+r.n+" كلمة");return o.join(" · ")||"دون خطأ";}
function mbHeadHTML(q){const [b,w]=q.sh;let h="";for(let a=q.a;a<=b;a++){const {words,num}=ayaParts(Q.t[q.s-1][a-1]);h+=esc((a<b?words:words.slice(0,w+1)).join(" "))+(a<b||w===words.length-1?`<span class="anum">${esc(num)}</span>`:"")+" ";}return h;}
function mbSetHTML(){const chips=(name,at,cur,L)=>`<div class="zt-row"><span class="meta">${name}</span><div class="chips">${L.map(([k,t])=>`<button class="chip ${cur===k?"on":""}" data-mb${at}="${k}" aria-pressed="${cur===k}">${t}</button>`).join("")}</div></div>`;
  const all=HUF()?["q","القرآن كله"]:["m","محفوظي"];
  return `${mb&&mb.i<mb.Q.length?`<div class="card mt-due" style="margin-bottom:10px"><div class="grow"><b>مسابقة لم تكتمل</b><span>السؤال ${mb.i+1} من ${mb.Q.length}</span></div><button class="mt-due-b" id="mbRes">أكمل</button></div>`:""}
    <div class="card">${chips("من","sc",mbC.sc==="m"||mbC.sc==="q"?all[0]:mbC.sc,[all,["j","جزء"],["s","سورة"]])}
    ${mbC.sc==="s"?`<div class="tk-row"><select id="mbS" aria-label="السورة">${surOpts(mbC.s)}</select></div>`:mbC.sc==="j"?`<div class="tk-row"><select id="mbJ" aria-label="الجزء">${Array.from({length:30},(_,i)=>`<option value="${i+1}" ${i+1===mbC.j?"selected":""}>الجزء ${i+1}</option>`).join("")}</select></div>`:""}
    ${chips("العدد","n",mbC.n,[[3,"3 أسئلة"],[5,"5"],[10,"10"]])}${chips("الطول","len",mbC.len,Object.entries(MB_LEN).map(([k,v])=>[k,v[0]]))}
    <p class="help" style="margin:4px 0 0">يعطيك التطبيق أول الآية، فتقرؤها وتكمل من حفظك حتى نهاية المقطع، ويُنبَّه إلى الخطأ وأنت تقرأ. لكل سؤال 100: ينقص الخطأ 5، والتصحيح الذاتي 2، وكل كلمة تطلبها 3، وينقص ما لم تقرأه بقدره.</p></div>`;}
function mbEndHTML(){const n=mb.Q.length,avg=Math.round(mb.Q.reduce((x,q)=>x+(q.res?q.res.sc:0),0)/n),bad=mb.Q.filter(q=>!q.res||q.res.sc<90);
  return `<div class="card mb-end"><div class="mb-sc">${avg}<small> / 100</small></div>
    ${mb.Q.map((q,i)=>`<div class="ts-it"><div class="grow"><button class="linkbtn sm" data-goloc="${q.s}:${q.a}::">${esc(SURAHS[q.s-1][0])} ${q.a}–${q.a2}</button><div class="meta">${q.res?mbLine(q.res):"تخطّيته"}</div></div><b>${q.res?q.res.sc:"—"}</b></div>`).join("")}
    <div class="bar-acts" style="margin-top:12px">${bad.length?`<button class="btn sm" id="mbBad">أعد ما دون 90 (${bad.length})</button>`:""}<button class="btn ghost sm" id="mbNew">مسابقة أخرى</button></div></div>`;}
function mbRender(el){const q=mbOn&&mb&&mb.Q[mb.i],end=mbOn&&mb&&!q,run=ts&&ts.st!=="done",done=ts&&ts.st==="done";
  if(done&&q)q.res=mbScore(ts,q);
  const last=mb&&mb.i===mb.Q.length-1,nxt=last?"النتيجة":"السؤال التالي";
  el.innerHTML=`<div class="tk-top"><button class="icon-nav" id="tsBack" aria-label="رجوع">→</button><div class="grow"><div class="tk-t">${q||end?"المسابقة":"التسميع"} <span class="ts-beta">تجريبي</span></div><div class="meta">${q?`السؤال ${mb.i+1} من ${mb.Q.length}${mbC.sc==="s"||q.nm||done||q.res?` · سورة ${esc(SURAHS[q.s-1][0])}`:""}`:end?"النتيجة":"قالون"}</div></div></div>
    ${q||end?"":tsTabsHTML()}
    ${tsErr?`<p class="ts-err" role="alert">${esc(tsErr)}</p>`:""}${tsLoadHTML()}
    ${end?mbEndHTML():!q?mbSetHTML():run?tsTextHTML()
      :(q.res?`<div class="card mb-r"><b class="mb-sc">${q.res.sc}<small> / 100</small></b><span class="meta">${mbLine(q.res)}</span></div>`:"")+(done?tsResHTML()+tsTextHTML()
      :`<div class="card"><div class="zt-k">اقرأ من قوله تعالى:</div><div class="mb-q">${mbHeadHTML(q)}…</div><p class="help" style="margin:4px 0 0">أعد قراءة هذه الكلمات ثم أكمل. ينتهي السؤال وحده حين تبلغ نهاية المقطع.</p>
        <div class="bar-acts" style="margin-top:8px">${mbC.sc==="s"||q.nm||q.res?"":`<button class="btn ghost sm" id="mbNm">في أي سورة؟</button>`}${q.res?"":`<button class="btn ghost sm" id="mbSw">بدّل السؤال</button><button class="btn ghost sm" id="mbSk">تخطَّه</button>`}</div></div>`)}
    ${!tsEng||end?"":`<div class="tk-bar ts-bar">${run?tsRunHTML():!q?`<button class="tk-inc" id="mbGo"><span class="tk-l">ابدأ المسابقة</span></button>`
      :q.res?`<button class="tk-dec" id="mbAgain">أعد السؤال</button><button class="tk-inc" id="mbNx"><span class="tk-l">${nxt}</span></button>`
      :`<button class="tk-inc" id="tsGo"><span class="tk-l">🎙 ابدأ القراءة</span></button>`}</div>`}`;
  const on=(i,f)=>{const b=document.getElementById(i);if(b)b.onclick=f;},re=()=>{tsErr="";renderTasmi();window.scrollTo(0,0);};
  tsBind(el);
  on("tsBack",()=>{tsStop(true);ts=null;if(mbOn){mbOn=false;if(mb&&mb.i>=mb.Q.length)mb=null;re();}else setView("more");});
  on("mbRes",()=>{mbOn=true;re();}); on("mbGo",()=>{mbGo();re();}); on("mbNew",()=>{mb=null;mbOn=false;re();});
  on("mbBad",()=>{mb={i:0,Q:mb.Q.filter(x=>!x.res||x.res.sc<90).map(x=>({...x,nm:false,res:null}))};re();});
  on("mbNm",()=>{q.nm=true;renderTasmi();}); on("mbSk",()=>{mb.i++;re();}); on("mbNx",()=>{ts=null;mb.i++;re();}); on("mbAgain",()=>{ts=null;q.res=null;re();});
  on("mbSw",()=>{const x=mbPick(1,mb.Q)[0];if(!x){toast("لا يوجد سؤال آخر في هذا النطاق");return;}mb.Q[mb.i]=x;re();});
  on("tsGo",()=>{tsErr="";tsR={s:q.s,a:q.a,a2:q.a2};tsStart(q);});
  const S=document.getElementById("mbS");if(S)S.onchange=()=>{mbC.s=+S.value;mbKeep();};const J=document.getElementById("mbJ");if(J)J.onchange=()=>{mbC.j=+J.value;mbKeep();};
  el.querySelectorAll("[data-mbsc],[data-mbn],[data-mblen]").forEach(b=>b.onclick=()=>{const d=b.dataset;if(d.mbsc)mbC.sc=d.mbsc;else if(d.mbn)mbC.n=+d.mbn;else mbC.len=d.mblen;mbKeep();renderTasmi();});}
