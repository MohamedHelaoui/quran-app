// ---- «التكرار» (huffaz mode): repeat one passage many times until it settles ----
// A passage is a quarter hizb, some pages, or ayat; it is kept in «مراجعتي» (k:"t") until the count is reached.
// The repetition screen shows only that passage (in the mushaf view, with its own bar), with the display modes,
// and mistakes and mutashabihat recorded there go to the same lists as in the mushaf.
// Start of each quarter hizb, in Qalun numbering (from the standard 240 quarters, aligned to the ۞ signs of the Qalun mushaf)
const RUB=[[1,1],[2,25],[2,43],[2,59],[2,75],[2,91],[2,105],[2,123],[2,141],[2,157],[2,176],[2,188],[2,201],[2,217],[2,231],[2,241],[2,251],[2,262],[2,271],[2,282],[3,15],[3,33],[3,51],[3,74],[3,91],[3,113],[3,133],[3,153],[3,171],[3,186],[4,1],[4,11],[4,24],[4,36],[4,57],[4,73],[4,86],[4,99],[4,113],[4,134],[4,147],[4,165],[5,1],[5,13],[5,29],[5,43],[5,51],[5,69],[5,84],[5,99],[5,113],[6,14],[6,37],[6,60],[6,75],[6,96],[6,112],[6,128],[6,141],[6,152],[7,1],[7,30],[7,46],[7,64],[7,87],[7,116],[7,142],[7,156],[7,171],[7,188],[8,1],[8,22],[8,41],[8,61],[9,1],[9,19],[9,34],[9,46],[9,61],[9,76],[9,94],[9,112],[9,124],[10,11],[10,26],[10,53],[10,71],[10,93],[11,6],[11,24],[11,41],[11,61],[11,83],[11,105],[12,10],[12,33],[12,53],[12,77],[12,101],[13,5],[13,21],[13,36],[14,13],[14,30],[15,1],[15,49],[16,1],[16,30],[16,51],[16,75],[16,90],[16,111],[17,1],[17,23],[17,50],[17,70],[17,99],[18,17],[18,30],[18,49],[18,74],[18,98],[19,21],[19,59],[20,1],[20,54],[20,81],[20,108],[21,1],[21,30],[21,51],[21,82],[22,1],[22,19],[22,36],[22,58],[23,1],[23,39],[23,76],[24,1],[24,21],[24,35],[24,51],[25,1],[25,21],[25,53],[26,1],[26,50],[26,111],[26,181],[27,1],[27,27],[27,58],[27,84],[28,11],[28,29],[28,51],[28,76],[29,1],[29,25],[29,46],[30,1],[30,29],[30,53],[31,21],[32,11],[33,1],[33,18],[33,31],[33,49],[33,60],[34,10],[34,24],[34,46],[35,15],[35,41],[36,27],[36,59],[37,22],[37,83],[37,145],[38,20],[38,51],[39,9],[39,31],[39,51],[40,1],[40,21],[40,41],[40,66],[41,8],[41,24],[41,46],[42,11],[42,25],[42,48],[43,23],[43,57],[44,16],[45,13],[46,1],[46,20],[47,11],[47,34],[48,18],[49,1],[49,14],[50,27],[51,31],[52,22],[53,26],[54,10],[55,1],[56,1],[56,78],[57,15],[58,1],[58,14],[59,11],[60,7],[62,1],[63,4],[65,1],[66,1],[67,1],[68,1],[69,1],[70,19],[72,1],[73,18],[75,1],[76,19],[78,1],[80,1],[82,1],[84,1],[87,1],[90,1],[94,1],[100,9]];
let tkTfOpen=(()=>{try{return localStorage.getItem("quran-tktf")==="1";}catch(e){return false;}})(), tkTfTab="j";
let tkMsOpen=(()=>{try{return localStorage.getItem("quran-tkms")==="1";}catch(e){return false;}})(), tkMsTab="all";
let tkMsList=[], tkMsNew=false, tkMsFrom=null, tkMsNote=null;
let tk15=(()=>{try{return localStorage.getItem("quran-tk15")!=="0";}catch(e){return true;}})(), tkHistAll=false, tkUpOpen=false, tkFocus=false, tkFocusN=0;
let mTk=null, mTkBack=null, tkAddTy="q", tkEditKey=null, tkDoneOpen=false;
function tkKey(x){return "t"+x.s+":"+x.a+"-"+x.s2+":"+x.a2;}
function tkItem(){return mTk?state.rv.find(x=>x.k==="t"&&tkKey(x)===mTk)||null:null;}
function lastAya(s){return SURAHS[s-1][1];}
function prevAya(s,a){return a>1?[s,a-1]:[s-1,lastAya(s-1)];}
function rubRange(h,q){const i=(h-1)*4+(q-1);const [s,a]=RUB[i];const [s2,a2]=i+1<RUB.length?prevAya(...RUB[i+1]):[114,lastAya(114)];return {s,a,s2,a2};}
function tkAyat(x){const o=[];for(let s=x.s;s<=x.s2;s++){const f=s===x.s?x.a:1,t=s===x.s2?x.a2:lastAya(s);for(let a=f;a<=t;a++)o.push([s,a]);}return o;}
function tkList(){const x=tkItem();if(!x)return [];const all=tkAyat(x);if(tkFocus){const w=all.filter(([s,a])=>state.mistakes[s+":"+a]);if(w.length)return w;tkFocus=false;}return all;}
function tkWeakN(x){return tkAyat(x).filter(([s,a])=>state.mistakes[s+":"+a]).length;}
function tkDue(x){return !x.due||x.due<=today();}
function tkRemTxt(x){return x.r===undefined?"":"تذكير "+(x.r+1)+" من "+state.tk.ri.length;}
function tkRangeTxt(x){const n1=SURAHS[x.s-1][0],n2=SURAHS[x.s2-1][0];
  if(x.s===x.s2) return x.a===1&&x.a2===lastAya(x.s)?"سورة "+n1+" كاملة":"سورة "+n1+" "+x.a+"–"+x.a2;
  return "من "+n1+" "+x.a+" إلى "+n2+" "+x.a2;}
function tkTitle(x){if(x.ty==="q")return "الحزب "+x.h+" · الربع "+x.q;if(x.ty==="p")return x.p===x.p2?"صفحة "+x.p:"من صفحة "+x.p+" إلى صفحة "+x.p2;return tkRangeTxt(x);}
function tkSub(x){return (x.ty==="a"?"":tkRangeTxt(x)+" · ")+ayatTxt(tkAyat(x).length)+(x.r!==undefined?" · "+tkRemTxt(x):"");}
function tkMistKeys(x){const o=[];tkAyat(x).forEach(([s,a])=>{if(state.mistakes[s+":"+a])o.push(s+":"+a);});return o;}
function tkAdd(r,extra){
  const x=normTk(Object.assign({k:"t",n:state.tk.n,c:0},r,extra||{})); if(!x){toast("المقطع غير صحيح");return false;}
  if(state.rv.some(y=>y.k==="t"&&tkKey(y)===tkKey(x))){toast("هذا المقطع في التكرار من قبل");return false;}
  state.tk.n=x.n; state.rv.push(x); save(); render(); toast(tkTitle(x)+" أُضيف للتكرار ("+x.n+" مرة)"); return true;}
function tkItemHTML(x,i,L,hero){const ks=tkMistKeys(x);const k=tkKey(x);const pct=Math.round(100*x.c/x.n);const done=x.c>=x.n;const ed=tkEditKey===k;
  if(hero) return `<div class="tk-hero"><div class="tk-hh"><div class="grow"><span class="tk-kind">تكرار${x.ty==="q"?" · ربع حزب":x.ty==="p"?" · صفحات":""}</span><div class="tk-ht">${esc(tkTitle(x))}</div><div class="meta">${esc(tkSub(x))}</div></div>
    <div class="rv-ord"><button data-rvup="${i}" ${i===0?"disabled":""} aria-label="إلى الأعلى">▲</button><button data-rvdn="${i}" ${i===L.length-1?"disabled":""} aria-label="إلى الأسفل">▼</button></div></div>
    ${x.n<=14?`<div class="tk-segs" role="img" aria-label="${x.c} من ${x.n} مرات" style="grid-template-columns:repeat(${x.n},minmax(0,1fr))">${Array.from({length:x.n},(_,j)=>`<span class="${j<x.c?"d":j===x.c?"c":""}">${j<=x.c?j+1:""}</span>`).join("")}</div>`:`<div class="tk-prog"><div class="progress"><i style="width:${pct}%"></i></div><span>${x.c} / ${x.n}</span></div>`}
    ${ks.length?mistBtnHTML("rt"+k,ks):""}
    ${ed?tkEditHTML(x):""}
    <button class="tk-go" data-tkopen="${i}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v4h-4"/></svg>${x.c?"المرّة "+tkOrd(x.c+1):"ابدأ التكرار"}</button>
    <div class="links"><button class="linkbtn" data-tkedit="${i}">${ed?"إغلاق التعديل":"⚙ تعديل"}</button><button class="linkbtn" data-rvdel="${i}" style="color:var(--red)">✕ إزالة</button></div></div>`;
  return `<div class="item rv tk${done?" rv-done":""}"><div class="top"><div class="num tk-num" aria-hidden="true">↻</div>
    <div class="grow"><div class="name">${esc(tkTitle(x))}</div><div class="meta">${esc(tkSub(x))}</div></div>
    <div class="rv-ord"><button data-rvup="${i}" ${i===0?"disabled":""} aria-label="إلى الأعلى">▲</button><button data-rvdn="${i}" ${i===L.length-1?"disabled":""} aria-label="إلى الأسفل">▼</button></div></div>
    <div class="tk-prog"><div class="progress"><i style="width:${pct}%"></i></div><span>${x.c} / ${x.n}</span></div>
    ${ks.length?mistBtnHTML("rt"+k,ks):""}
    ${ed?tkEditHTML(x):""}
    <div class="links"><button class="linkbtn" data-tkedit="${i}">${ed?"إغلاق التعديل":"⚙ تعديل"}</button><button class="linkbtn" data-rvdel="${i}" style="color:var(--red)">✕ إزالة</button></div>
    <button class="btn rv-chk" data-tkopen="${i}">${done?"✓ أتممت · افتح":x.c?"↻ واصل التكرار":"↻ ابدأ التكرار"}</button></div>`;}
function tkOrd(n){return ["","الأولى","الثانية","الثالثة","الرابعة","الخامسة","السادسة","السابعة","الثامنة","التاسعة","العاشرة"][n]||("رقم "+n);}
function surOpts(sel){return SURAHS.map((s,j)=>`<option value="${j+1}" ${j+1===sel?"selected":""}>${j+1}. ${s[0]}</option>`).join("");}
function tkEditHTML(x){
  return `<div class="editor tk-ed">
    <div class="tk-row"><span class="meta">من</span><select id="tkeS">${surOpts(x.s)}</select><label class="meta">آية <input type="number" id="tkeA" min="1" value="${x.a}"></label></div>
    <div class="tk-row"><span class="meta">إلى</span><select id="tkeS2">${surOpts(x.s2)}</select><label class="meta">آية <input type="number" id="tkeA2" min="1" value="${x.a2}"></label></div>
    <div class="tk-row"><label class="meta">العدد المطلوب <input type="number" id="tkeN" min="1" max="10000" value="${x.n}"></label><label class="meta">كرّرت <input type="number" id="tkeC" min="0" value="${x.c}"></label></div>
    <div class="row-btns" style="justify-content:flex-start;margin-top:8px"><button class="btn" id="tkeSave">حفظ</button><button class="btn ghost" id="tkeReset">تصفير العدّ</button></div></div>`;}
function tkAddHTML(){
  const T=tkAddTy; const hz=Array.from({length:60},(_,j)=>`<option value="${j+1}">الحزب ${j+1}</option>`).join("");
  return `<div class="card tk-add" style="margin-top:14px"><div style="font-weight:600">تكرار مقطع</div>
    <p class="help" style="margin-top:2px">مقطع تكرّره عددًا من المرات حتى يرسخ. يبقى هنا حتى تتمّ العدد${state.tk.auto?"، ثم يُزال وحده":""}.</p>
    <div class="seg-ctl tk-ty" role="group" aria-label="نوع المقطع">${[["q","ربع حزب"],["p","صفحات"],["a","من آية إلى آية"]].map(([k,n])=>`<button data-tkty="${k}" class="${T===k?"on":""}">${n}</button>`).join("")}</div>
    ${T==="q"?`<div class="tk-row"><select id="tkH" aria-label="الحزب">${hz}</select><select id="tkQ" aria-label="الربع">${[1,2,3,4].map(q=>`<option value="${q}">الربع ${q}</option>`).join("")}</select></div><p class="meta" id="tkQtxt" style="margin:6px 2px 0"></p>`:
      T==="p"?`<div class="tk-row"><label class="meta">من صفحة <input type="number" id="tkP" min="1" max="604" placeholder="50"></label><label class="meta">إلى صفحة <input type="number" id="tkP2" min="1" max="604" placeholder="اختياري"></label></div>`:
      `<div class="tk-row"><select id="tkS" aria-label="السورة">${surOpts(2)}</select></div><div class="tk-row"><label class="meta">من آية <input type="number" id="tkA" min="1" value="1"></label><label class="meta">إلى آية <input type="number" id="tkA2" min="1" placeholder="آخر السورة"></label></div>`}
    <div class="tk-row"><label class="meta">عدد المرات <input type="number" id="tkN" min="1" max="10000" value="${state.tk.n}"></label><button class="btn" id="tkAddBtn">＋ أضف للتكرار</button></div>
    <label class="setting" style="cursor:pointer;margin-top:12px"><span class="meta" style="color:var(--ink)">أزِل المقطع وحده حين أتمّ العدد</span><input type="checkbox" id="tkAuto" ${state.tk.auto?"checked":""} style="width:22px;height:22px;flex:none"></label>
    <label class="setting" style="cursor:pointer"><span class="meta" style="color:var(--ink)">📝 أكتب المقطع على اللوح من حفظي قبل أن أكرّره</span><input type="checkbox" id="tkLwOpt" ${state.tk.lw!==false?"checked":""} style="width:22px;height:22px;flex:none"></label>
    <label class="setting" style="cursor:pointer"><span class="meta" style="color:var(--ink)">بعد الإتمام، يعود المقطع لتكرار قصير</span><input type="checkbox" id="tkRem" ${state.tk.rem?"checked":""} style="width:22px;height:22px;flex:none"></label>
    ${state.tk.rem?`<div class="tk-row"><label class="meta">بعد (أيام) <input type="text" inputmode="numeric" id="tkRi" value="${state.tk.ri.join("، ")}" style="width:110px;text-align:center"></label><label class="meta">مرات <input type="number" id="tkRn" min="1" max="1000" value="${state.tk.rn}"></label></div>`:""}
    ${state.tkDone.length?`<details class="tk-hist" ${tkDoneOpen?"open":""} id="tkHist"><summary class="meta">ما أتممت تكراره (${state.tkDone.length})</summary><ul class="tk-ul">${state.tkDone.map((d,j)=>[d,j]).reverse().slice(0,tkHistAll?200:30).map(([d,j])=>`<li><div class="grow"><div>${esc(d.l)}</div><div class="meta">${d.n} مرة · ${esc(fmtDayAr(d.d))}</div></div><button class="linkbtn sm" data-tkhdel="${j}" style="color:var(--red)" aria-label="حذف">✕</button></li>`).join("")}</ul>
      ${state.tkDone.length>30&&!tkHistAll?`<button class="linkbtn sm" id="tkHistAll">عرض الكل (${state.tkDone.length})</button>`:""}
      <div style="text-align:left;margin-top:6px"><button class="linkbtn sm" id="tkHistClr" style="color:var(--red)">حذف الكل</button></div></details>`:""}
  </div>`;}
function fmtDayAr(d){const [y,m,dd]=d.split("-").map(Number);try{return new Date(y,m-1,dd).toLocaleDateString("ar-u-nu-latn",{day:"numeric",month:"long"});}catch(e){return d;}}
function tkBindAdd(){
  const q=document.getElementById("tkH");
  const upd=()=>{const t=document.getElementById("tkQtxt");if(t&&q){const r=rubRange(+q.value,+document.getElementById("tkQ").value);t.textContent=tkRangeTxt(r)+" · "+ayatTxt(tkAyat(r).length);}};
  if(q){q.onchange=upd;document.getElementById("tkQ").onchange=upd;upd();}
  const ri=document.getElementById("tkRi"); if(ri) ri.onchange=()=>{const v=ri.value.replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).split(/[^0-9]+/).map(Number).filter(n=>n>=1&&n<=365).slice(0,8);if(!v.length){toast("اكتب عدد الأيام، مثلًا: 3، 7، 30");ri.value=state.tk.ri.join("، ");return;}state.tk.ri=v;save();ri.value=v.join("، ");toast("التذكير بعد "+v.map(daysTxt).join(" ثم "));};
  const rn=document.getElementById("tkRn"); if(rn) rn.onchange=()=>{const n=Math.round(Number(rn.value));if(!(n>=1&&n<=1000)){rn.value=state.tk.rn;return;}state.tk.rn=n;save();};
  const ab=document.getElementById("tkAddBtn"); if(!ab) return;
  ab.onclick=()=>{const n=Math.round(Number(document.getElementById("tkN").value));if(!(n>=1&&n<=10000)){toast("أدخل عدد المرات (من 1 إلى 10000)");return;}
    if(tkAddTy==="q"){const h=+q.value,qq=+document.getElementById("tkQ").value;tkAdd(rubRange(h,qq),{ty:"q",h,q:qq,n});}
    else if(tkAddTy==="p"){const p=Math.round(Number(document.getElementById("tkP").value));const v2=document.getElementById("tkP2").value;const p2=v2===""?p:Math.round(Number(v2));
      if(!(p>=1&&p<=604&&p2>=1&&p2<=604)){toast("أدخل رقم صفحة بين 1 و604");return;}
      const a=Math.min(p,p2),b=Math.max(p,p2);
      loadQ().then(()=>{const f=PAGE_IDX[a][0],l=PAGE_IDX[b][PAGE_IDX[b].length-1];tkAdd({s:f[0],a:f[1],s2:l[0],a2:l[1]},{ty:"p",p:a,p2:b,n});}).catch(()=>toast("تعذّر تحميل المصحف"));}
    else {const s=+document.getElementById("tkS").value,L=lastAya(s);const a=Math.round(Number(document.getElementById("tkA").value))||1;const v2=document.getElementById("tkA2").value;const a2=v2===""?L:Math.round(Number(v2));
      if(!(a>=1&&a<=L&&a2>=a&&a2<=L)){toast("الآيات من 1 إلى "+L+" في سورة "+SURAHS[s-1][0]);return;}
      tkAdd({s,a,s2:s,a2},{ty:"a",n});}};
}
function tkBindEdit(){
  const sv=document.getElementById("tkeSave"); if(!sv) return; const x=state.rv.find(y=>y.k==="t"&&tkKey(y)===tkEditKey); if(!x) return;
  sv.onclick=()=>{const g=id=>Math.round(Number(document.getElementById(id).value));
    const r={s:g("tkeS"),a:g("tkeA"),s2:g("tkeS2"),a2:g("tkeA2")}; const n=g("tkeN"), c=g("tkeC");
    if(!(r.a>=1&&r.a<=lastAya(r.s)&&r.a2>=1&&r.a2<=lastAya(r.s2))||r.s2<r.s||(r.s2===r.s&&r.a2<r.a)){toast("تحقّق من بداية المقطع ونهايته");return;}
    if(!(n>=1&&n<=10000)){toast("أدخل عدد المرات (من 1 إلى 10000)");return;}
    const moved=r.s!==x.s||r.a!==x.a||r.s2!==x.s2||r.a2!==x.a2;
    const y=normTk(Object.assign({},x,r,{n,c:Math.max(0,Math.min(n,c||0))},moved?{ty:"a"}:{}));
    if(moved&&state.rv.some(z=>z!==x&&z.k==="t"&&tkKey(z)===tkKey(y))){toast("هذا المقطع في التكرار من قبل");return;}
    Object.keys(x).forEach(k=>delete x[k]); Object.assign(x,y); tkEditKey=null; save(); render(); toast("حُفظ");};
  document.getElementById("tkeReset").onclick=()=>{document.getElementById("tkeC").value=0;};
}
function tkOpen(x){
  loadQ().then(()=>{mTk=tkKey(x);tkLw=null;if(state.tk.lw!==false&&!x.lw)lwStart(x);tkFocus=false;tkFocusN=0;mTkBack=null;mSel=null;selAnchor=null;linkFrom=null;linkTo=null;mHi=null;tfOpen=false;mtOpen=false;clearRev();setView("mushaf");tkTabs();window.scrollTo(0,0);}).catch(()=>toast("تعذّر تحميل المصحف"));}
function tkTabs(){document.querySelectorAll(".tabbar button").forEach(b=>b.classList.toggle("on",b.dataset.v==="today"));}
function tkExit(){mTk=null;mTkBack=null;mSel=null;clearRev();setView("today");}
function tkTopHTML(){const x=tkItem(); if(!x) return "";
  const done=x.c>=x.n;
  return `<div class="tk-top"><button class="icon-nav" id="tkBack" aria-label="رجوع إلى مراجعتي">→</button><div class="grow"><div class="tk-t">${esc(tkTitle(x))}</div><div class="meta">${esc(tkSub(x))}</div></div></div>
    <div class="tk-modes"><div class="seg-ctl" role="group" aria-label="طريقة العرض">${["عرض","أول كلمة","إخفاء"].map((t,i)=>`<button data-mmode="${i}" class="${mMode===i?"on":""}">${t}</button>`).join("")}</div>
      <button class="icon-nav ${tk15?"on":""}" id="tk15Btn" aria-label="${tk15?"أسطر المصحف (اضغط للنص المتصل)":"نص متصل (اضغط لأسطر المصحف)"}" title="${tk15?"أسطر المصحف":"نص متصل"}" style="font:600 12px 'Readex Pro',sans-serif">١٥</button>
      <button class="icon-nav" id="tkLawh" aria-label="اللوح" title="اللوح" style="font-size:15px">📝</button>
      ${x.s===x.s2?`<button class="icon-nav" id="tkTasmi" aria-label="سمّع المقطع" title="سمّع المقطع" style="font-size:15px">🎙</button>`:""}
      <button class="linkbtn sm" id="tkSettled" style="color:var(--red)">رسخ، أزِله</button></div>
    ${(()=>{const w=tkWeakN(x);return w||tkFocus?`<button class="chip tk-fchip${tkFocus?" on":""}" id="tkFocus">${tkFocus?"↩ المقطع كاملًا":"⚠️ كرّر ما أخطأت فيه فقط ("+ayatTxt(w)+")"}</button>`:"";})()}
    <p class="help" style="margin:2px 0 8px">${segMode()?"اضغط على الآية لتظهر جملة جملة، ومطوّلًا على كلمة لتسجيل خطأ أو متشابه.":mMode===1?"اضغط على الآية لتظهر كاملة. بعد كل مرة تختفي من جديد.":"اضغط على كلمة أو على رقم الآية لتسجيل خطأ أو ربط متشابه."}</p>
    ${mSel?"":tkFocus?`<div class="tk-bar tk-fbar"><button class="tk-dec" id="tkFocus2">المقطع كاملًا</button><button class="tk-inc" id="tkFInc"><span class="tk-c">${tkFocusN}</span><span class="tk-l">كرّرت الآيات الضعيفة مرة</span></button></div>`:`<div class="tk-bar">${done?`<div class="tk-done"><b>✓ أتممت ${x.n} مرة</b><div class="tk-acts"><button class="btn ghost" id="tkMore">＋10 مرات</button><button class="btn" id="tkRemove">أزِله من مراجعتي</button></div></div>`
      :`<button class="tk-dec" id="tkDec" ${x.c?"":"disabled"} aria-label="إنقاص واحدة">−1</button><button class="tk-inc" id="tkInc"><span class="tk-c">${x.c} <small>/ ${x.n}</small></span><span class="tk-l">أتممت مرة</span></button>`}
      <div class="tk-pg"><i style="width:${Math.round(100*x.c/x.n)}%"></i></div></div>`}`;}
// done: kept in the history; with spaced reminders on, the passage comes back later for a short repetition (state.tk.ri days, state.tk.rn times)
function tkFinish(x,noRem){
  state.tkDone.push({l:tkTitle(x)+(x.ty==="a"?"":" ("+tkRangeTxt(x)+")")+(x.r!==undefined?" · "+tkRemTxt(x):""),n:x.c||x.n,d:today()}); if(state.tkDone.length>200)state.tkDone=state.tkDone.slice(-200);
  const nx=x.r===undefined?0:x.r+1;
  delete x.lw;lwDel(tkKey(x));  // «المحو»: the board is wiped
  if(!noRem&&state.tk.rem&&nx<state.tk.ri.length){x.r=nx;x.due=addDays(today(),state.tk.ri[nx]);x.c=0;x.n=state.tk.rn;delete x.d;return state.tk.ri[nx];}
  state.rv=state.rv.filter(y=>y!==x);return 0;}
function tkDoneMsg(x,k,pre){return pre+(k?" · يعود للتكرار ("+state.tk.rn+" مرات) بعد "+daysTxt(k):"");}
function tkBind(){
  const x=tkItem(); if(!x){tkExit();return;}
  document.getElementById("tkBack").onclick=tkExit;
  {const b=document.getElementById("tkTasmi");if(b)b.onclick=()=>{const x=tkItem();if(!x)return;tsBackTk=tkKey(x);tsOpen(x.s,x.a,x.a2);};}
  document.getElementById("tkLawh").onclick=()=>{tkLw="w";lwKey=null;lwDoc=null;lwUndo=[];lwMarks=new Set();renderMushaf();window.scrollTo(0,0);};
  const st=document.getElementById("tkSettled"); st.onclick=()=>{if(st.dataset.confirm){const t0=tkTitle(x);const k=tkFinish(x);save();tkExit();toast(tkDoneMsg(x,k,t0+" أُزيل من مراجعتي"));}else{st.dataset.confirm="1";st.textContent="أزِله؟ اضغط مرة أخرى";setTimeout(()=>{if(st.isConnected){delete st.dataset.confirm;st.textContent="رسخ، أزِله";}},3000);}};
  const inc=document.getElementById("tkInc"); if(inc) inc.onclick=()=>{const t=today();x.c=Math.min(x.n,x.c+1);x.d=t;state.tkl[t]=(state.tkl[t]||0)+1;
    clearRev();
    if(x.c>=x.n&&state.tk.auto){const t0=tkTitle(x),n0=x.n;const k=tkFinish(x);save();tkExit();toast(tkDoneMsg(x,k,"أتممت تكرار "+t0+" "+n0+" مرة ✓"));return;}
    save();renderMushaf();if(mMode)window.scrollTo(0,0);};
  const dec=document.getElementById("tkDec"); if(dec) dec.onclick=()=>{if(!x.c)return;const t=today();x.c--;if(state.tkl[t]){state.tkl[t]--;if(!state.tkl[t])delete state.tkl[t];}save();renderMushaf();};
  const mo=document.getElementById("tkMore"); if(mo) mo.onclick=()=>{x.n=Math.min(10000,x.n+10);save();renderMushaf();};
  const rm=document.getElementById("tkRemove"); if(rm) rm.onclick=()=>{const t0=tkTitle(x);const k=tkFinish(x);save();tkExit();toast(tkDoneMsg(x,k,t0+" أُزيل من مراجعتي"));};
  document.getElementById("tk15Btn").onclick=()=>{tk15=!tk15;try{localStorage.setItem("quran-tk15",tk15?"1":"0");}catch(_){}renderMushaf();toast(tk15?"أسطر المصحف":"نص متصل");};
  const fb=document.getElementById("tkFocus"); if(fb) fb.onclick=()=>{tkFocus=!tkFocus;tkFocusN=0;clearRev();mSel=null;renderMushaf();window.scrollTo(0,0);};
  const fi=document.getElementById("tkFInc"); if(fi) fi.onclick=()=>{tkFocusN++;clearRev();renderMushaf();if(mMode)window.scrollTo(0,0);};
}
function tkBackHTML(){return mTkBack?`<div class="tk-return"><span class="meta">أنت في المصحف</span><button class="btn sm" id="tkReturn">↩ العودة إلى التكرار</button></div>`:"";}
// leave the repetition screen for the whole mushaf (to link a mutashabih elsewhere, or to open a linked place); it can be resumed
function tkPause(){if(mTk){mTkBack=mTk;mTk=null;}}
function tkResume(){if(mTkBack){mTk=mTkBack;mTkBack=null;mSel=null;selAnchor=null;noteEdit=false;clearRev();tkTabs();}}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-tkty],[data-tkopen],[data-tkedit],[data-tkrdel],#tkReturn,#tkAuto,#tkRem,#tkLwOpt,#tkHist>summary,#tkUp>summary,#tkFocus2,[data-tkhdel],#tkHistAll,#tkHistClr");if(!t)return;const d=t.dataset;
  if(d.tkhdel!==undefined){const j=Number(d.tkhdel);if(state.tkDone[j]){state.tkDone.splice(j,1);tkDoneOpen=true;save();render();toast("حُذف من القائمة");}return;}
  if(t.id==="tkHistAll"){tkHistAll=true;tkDoneOpen=true;render();return;}
  if(t.id==="tkHistClr"){if(t.dataset.confirm){state.tkDone=[];tkDoneOpen=false;save();render();toast("حُذفت القائمة");}else{t.dataset.confirm="1";t.textContent="حذف الكل؟ اضغط مرة أخرى";setTimeout(()=>{if(t.isConnected){delete t.dataset.confirm;t.textContent="حذف الكل";}},3000);}return;}
  if(t.id==="tkFocus2"){tkFocus=false;tkFocusN=0;clearRev();renderMushaf();return;}
  if(t.id==="tkLwOpt"){state.tk.lw=t.checked;save();return;}
  if(t.id==="tkRem"){state.tk.rem=t.checked;save();render();return;}
  if(t.id==="tkUp"||t.parentElement&&t.parentElement.id==="tkUp"){tkUpOpen=!document.getElementById("tkUp").open;return;}
  if(d.tkrdel!==undefined){const x=state.rv[Number(d.tkrdel)];if(x&&x.k==="t"){state.rv=state.rv.filter(y=>y!==x);save();render();toast("أُلغي تكرار "+tkTitle(x));}return;}
  if(t.id==="tkReturn"){tkResume();renderMushaf();window.scrollTo(0,0);return;}
  if(t.id==="tkAuto"){state.tk.auto=t.checked;save();toast(t.checked?"يُزال المقطع وحده حين تتمّ العدد":"يبقى المقطع بعد إتمام العدد حتى تزيله");return;}
  if(t.tagName==="SUMMARY"){tkDoneOpen=!document.getElementById("tkHist").open;return;}
  if(d.tkty){tkAddTy=d.tkty;render();return;}
  const i=Number(d.tkopen??d.tkedit);const x=state.rv[i];if(!x||x.k!=="t")return;
  if(d.tkopen!==undefined)tkOpen(x);
  else if(d.tkedit!==undefined){tkEditKey=tkEditKey===tkKey(x)?null:tkKey(x);render();}
});
// tabs leave the repetition screen
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest(".tabbar button")){mTk=null;mTkBack=null;}},true);

// tafsir of the passage, by topic as in «ورد التفسير»: meanings of words, i'rab, al-Jalalayn
function tkSecs(x){loadThemes();const all=(typeof twSecs==="function"&&twSecs())||null;const out=[];
  for(let sn=x.s;sn<=x.s2;sn++){const f=sn===x.s?x.a:1,t=sn===x.s2?x.a2:lastAya(sn);
    const L=all?all.filter(c=>c.s===sn&&c.to>=f&&c.from<=t):[];
    if(!L.length){out.push({s:sn,from:f,to:t,t:""});continue;}
    L.forEach(c=>out.push({s:sn,from:Math.max(f,c.from),to:Math.min(t,c.to),t:c.t||""}));}
  return out;}
function tkSecHTML(sec){
  const d=TF.get(sec.s); tfLoad(sec.s);
  if(d==="loading"||d===undefined) return `<p class="help">جارٍ تحميل التفسير…</p>`;
  if(d===null) return `<p class="help">تعذّر تحميل التفسير، ويحتاج اتصالًا بالإنترنت في المرة الأولى.</p>`;
  let h="";
  for(let a=sec.from;a<=sec.to;a++){
    const r=d[String(a)]||{}; let txt=r[tkTfTab], note="";
    if(!txt&&tkTfTab==="j"&&r.jp){if(r.jp>=sec.from&&r.jp<a)txt="";else if(d[String(r.jp)]&&d[String(r.jp)].j){txt=d[String(r.jp)].j;note=`<p class="tf-note">مع تفسير الآية ${r.jp}.</p>`;}}
    if(!txt&&tkTfTab==="m") continue;
    h+=`<div class="tw-aya">${mMode===0?`<div class="tw-q">${esc(Q.t[sec.s-1][a-1])}</div>`:`<div class="tk-an">الآية ${a}</div>`}${txt?note+`<div class="tf-txt tw-t">${tfFmt(txt)}</div>`:""}</div>`;
  }
  return h||`<p class="help">لا توجد كلمات غريبة في هذه الآيات.</p>`;
}
function tkTafsirHTML(){const x=tkItem(); if(!x) return "";
  const head=`<button class="tk-tf-h" id="tkTfTog" aria-expanded="${tkTfOpen}"><span>📖 تفسير المقطع</span><span class="meta">${tkTfOpen?"إخفاء ▴":"إظهار ▾"}</span></button>`;
  if(!tkTfOpen) return `<div class="card tk-tf">${head}</div>`;
  const tabs=[["m","معاني المفردات"],["i","الإعراب"],["j","الجلالين"]];
  const S=tkSecs(x); const multi=new Set(S.map(c=>c.s)).size>1;
  return `<div class="card tk-tf">${head}
    <div class="seg-ctl" role="group" aria-label="التفسير" style="display:flex;margin:10px 0 4px">${tabs.map(([k,n])=>`<button data-tktft="${k}" class="${tkTfTab===k?"on":""}" style="flex:1">${n}</button>`).join("")}</div>
    ${S.map(c=>`<div class="tk-sec"><div class="tk-sec-t">${c.t?`<span dir="auto">${esc(c.t)}</span>`:"آيات"}<i>${multi?esc(SURAHS[c.s-1][0])+" ":""}${c.from===c.to?c.from:c.from+"–"+c.to}</i></div>${tkSecHTML(c)}</div>`).join("")}
    <p class="src" style="margin-top:8px">المفردات: الميسر في الغريب · الإعراب: الإعراب الميسر · تفسير الجلالين</p></div>`;}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("#tkTfTog,[data-tktft]");if(!t||!mTk)return;
  if(t.id==="tkTfTog"){tkTfOpen=!tkTfOpen;try{localStorage.setItem("quran-tktf",tkTfOpen?"1":"0");}catch(_){}renderMushaf();if(tkTfOpen){const c=document.querySelector(".tk-tf");if(c)c.scrollIntoView({block:"start",behavior:"smooth"});}}
  else{tkTfTab=t.dataset.tktft;renderMushaf();}});

// passages done that come back later (spaced reminders), folded under the list until their day
function tkUpcomingHTML(){const L=state.rv;const up=L.map((x,i)=>[x,i]).filter(([x])=>x.k==="t"&&!tkDue(x)).sort((a,b)=>a[0].due.localeCompare(b[0].due));
  if(!up.length) return "";
  return `<details class="card tk-up" id="tkUp" ${tkUpOpen?"open":""}><summary><b>تكرار قادم</b> <span class="meta">(${up.length}) · أقربه ${tkWhen(up[0][0].due)}</span></summary>
    <ul class="tk-ul">${up.map(([x,i])=>`<li><div class="grow"><div>${esc(tkTitle(x))}</div><div class="meta">${tkWhen(x.due)} · ${x.n} مرات · ${tkRemTxt(x)}</div></div><button class="linkbtn sm" data-tkopen="${i}">كرّر الآن</button><button class="linkbtn sm" data-tkrdel="${i}" style="color:var(--red)" aria-label="إلغاء">✕</button></li>`).join("")}</ul></details>`;}
function tkWhen(d){const k=diffDays(d,today());return k<=0?"اليوم":k===1?"غدًا":"بعد "+daysTxt(k);}

// the passage drawn with the lines of the printed mushaf, page after page, one long column (the page number marks where a page ends)
function tkPagesHTML(list,ayaC,ayaCls,thKey){
  const keep=new Set(list.map(([s,a])=>s+":"+a)); const inR=(s,a)=>keep.has(s+":"+a);
  const pages=[...new Set(list.map(([s,a])=>Q.p[s-1][a-1]))];
  return pages.map((pg,i)=>page15HTML(pg,ayaC,ayaCls,thKey,inR)+`<div class="tk-pgn"><span>${pg}</span></div>`).join("");
}

// mutashabihat of the passage: the groups you linked, then those from the books (mut.json), each with its differences highlighted
function tkMutEntries(x){
  const inR=new Set(tkAyat(x).map(([s,a])=>s+":"+a)); const out=[], seen=new Set();
  const keyOf=L=>L.map(it=>it.s+":"+it.a).sort().join(",");
  if(tkMsTab==="all"||tkMsTab==="mine") for(const g of state.mutash){if(!g.items.some(it=>inR.has(it.s+":"+it.a)))continue;
    const k=keyOf(g.items); seen.add(k); out.push({mine:true,g,items:g.items,first:Math.min(...g.items.filter(it=>inR.has(it.s+":"+it.a)).map(it=>it.s*1000+it.a))});}
  if(tkMsTab==="all"||tkMsTab==="book"){loadMut(); for(const [s,a] of tkAyat(x)){const c=curAyat(s,a); if(!c.length) continue;
    const items=[{s,a,w:null}].concat(c.map(o=>({s:o.s,a:o.a,w:null}))); const k=keyOf(items);
    if(seen.has(k)) continue; seen.add(k);
    const g=groupOf({s,a,w:null}); if(g&&items.every(it=>g.items.some(o=>o.s===it.s&&o.a===it.a))) continue;  // already linked by you
    out.push({mine:false,items,first:s*1000+a});}}
  // found by the app (same runs of words), for what the books and your links do not already have
  if(tkMsTab==="all"||tkMsTab==="app") for(const [s,a] of tkAyat(x)){
    const g=groupOf({s,a,w:null}); const cur=curAyat(s,a);
    const c=simAyat(s,a).filter(o=>!cur.some(y=>y.s===o.s&&y.a===o.a)&&!(g&&g.items.some(it=>it.s===o.s&&it.a===o.a))).slice(0,4);
    if(!c.length) continue;
    const items=[{s,a,w:null}].concat(c.map(o=>({s:o.s,a:o.a,w:null}))); const k=keyOf(items);
    if(seen.has(k)) continue; seen.add(k); out.push({mine:false,app:true,items,first:s*1000+a});}
  return {list:out.sort((p,q)=>p.first-q.first||(p.mine?-1:q.mine?1:p.app?1:-1)),inR};
}
function tkMutHTML(){const x=tkItem(); if(!x) return "";
  const {list,inR}=tkMutEntries(x); const hide=mMode!==0; tkMsList=list;
  const head=`<button class="tk-tf-h" id="tkMsTog" aria-expanded="${tkMsOpen}"><span>🔀 متشابهات المقطع${tkMsTab==="all"&&MT?" ("+list.length+")":""}</span><span class="meta">${tkMsOpen?"إخفاء ▴":"إظهار ▾"}</span></button>`;
  if(!tkMsOpen) return `<div class="card tk-tf tk-ms">${head}</div>`;
  const tabs=[["all","الكل"],["mine","ربطتُها"],["book","📚 الكتب"],["app","🔎 التطبيق"]];
  const body=!list.length?`<p class="help" style="margin-top:10px">${(tkMsTab==="all"||tkMsTab==="book")&&!MT?"جارٍ التحميل…":tkMsTab==="mine"?"لم تربط متشابهات في هذا المقطع بعد. اضغط على رقم آية ثم «≈ متشابه» لتربطها.":"لا متشابهات معروفة في هذا المقطع."}</p>`
    :list.map(e=>`<div class="tk-msg${e.mine?" mine":""}">${e.mine?`<div class="tk-msb">ربطتُها</div>`:(e.app?`<div class="tk-msb bk">🔎 وجدها التطبيق</div>`:`<div class="tk-msb bk">📚 من الكتب</div>`)}${e.items.map(it=>{const here=inR.has(it.s+":"+it.a);
      return `<div class="mt-it${here?" here":""}"><div class="mt-h"><button class="linkbtn sm" data-goloc="${it.s}:${it.a}:${it.w??""}:${it.we??""}">${esc(SURAHS[it.s-1][0])} ${it.a}</button><span class="grow"></span>${here?`<span class="tk-here">في المقطع</span>`:""}${e.mine?`<button class="mt-x" data-tkmsrm="${e.g.id}|${e.g.items.indexOf(it)}" aria-label="أزل هذا الموضع من المجموعة" title="أزل هذا الموضع">✕</button>`:""}</div>
        ${here&&hide?"":`<div class="mq">${diffHTML(it,e.items.filter(o=>o!==it))}</div>`}</div>`;}).join("")}${e.mine?(tkMsNote===e.g.id?`<textarea id="tkMsNoteT" rows="2" placeholder="كيف تفرّق بينها؟">${esc(e.g.note||"")}</textarea><div class="bar-acts"><button class="btn sm" data-tkmsnotesave="${e.g.id}">حفظ الملاحظة</button><button class="linkbtn sm" data-tkmsnote="">إلغاء</button></div>`
      :`${e.g.note?`<div class="note">📝 ${esc(e.g.note)}</div>`:""}<div class="bar-acts"><button class="linkbtn sm" data-tkmsnote="${e.g.id}">📝 ${e.g.note?"عدّل الملاحظة":"أضف ملاحظة"}</button></div>`)
      :`<div class="bar-acts"><button class="btn sm" data-tkmsadd="${list.indexOf(e)}">＋ أضفها لمتشابهاتي</button></div>`}</div>`).join("");
  return `<div class="card tk-tf tk-ms">${head}
    <div class="seg-ctl" role="group" aria-label="المتشابهات" style="display:flex;margin:10px 0 4px">${tabs.map(([k,n])=>`<button data-tkmst="${k}" class="${tkMsTab===k?"on":""}" style="flex:1">${n}</button>`).join("")}</div>
    ${hide?`<p class="help" style="margin:4px 0 0">نصّ الآيات التي في المقطع مخفيّ ما دمت في «${mMode===1?"أول كلمة":"إخفاء"}».</p>`:""}
    ${tkMsNewHTML(x)}
    ${state.mutash.some(g=>g.items.some(it=>inR.has(it.s+":"+it.a)))?`<button class="btn ghost tk-msnew" id="tkMsPdf">⬇️ صدّر ما ربطتُه في المقطع PDF</button>`:""}
    ${body}</div>`;}
// link a new mutashabih from here: pick an ayah of the passage, then a suggested place or any surah and ayah
function tkMsNewHTML(x){
  if(!tkMsNew) return `<button class="btn ghost tk-msnew" id="tkMsNewBtn">＋ ربط متشابه جديد</button>`;
  const A=tkAyat(x); if(!tkMsFrom||!A.some(([s,a])=>s+":"+a===tkMsFrom)) tkMsFrom=A[0][0]+":"+A[0][1];
  const [fs,fa]=tkMsFrom.split(":").map(Number); const from={s:fs,a:fa,w:null}; const g=groupOf(from);
  const sug=simAll(fs,fa).filter(o=>!(g&&g.items.some(it=>it.s===o.s&&it.a===o.a))).slice(0,6);
  const first=(s,a)=>locWords({s,a}).slice(0,4).join(" ");
  return `<div class="tk-msform">
    <div class="tk-row" style="margin-top:0"><label class="meta" style="flex:1">الآية من المقطع<select id="tkMsA" style="width:100%;margin-top:4px">${A.map(([s,a])=>`<option value="${s}:${a}" ${s+":"+a===tkMsFrom?"selected":""}>${esc(SURAHS[s-1][0])} ${a}: ${esc(first(s,a))}…</option>`).join("")}</select></label></div>
    ${sug.length?`<p class="meta" style="margin:10px 2px 2px">مواضع تشبهها:</p>${sug.map(o=>`<div class="mt-it"><div class="mt-h"><span class="linkbtn sm" style="cursor:default">${esc(SURAHS[o.s-1][0])} ${o.a}${o.c?" · 📚":""}</span><button class="btn sm" data-tkmslink="${o.s}:${o.a}">＋ اربط</button></div><div class="mq">${diffHTML({s:o.s,a:o.a,w:null},[from],{noNext:true})}</div></div>`).join("")}`:`<p class="meta" style="margin:10px 2px 2px">لا مواضع مقترحة لهذه الآية. اختر الموضع بنفسك:</p>`}
    <div class="tk-row"><select id="tkMsS" aria-label="السورة">${surOpts(fs)}</select><label class="meta">آية <input type="number" id="tkMsN" min="1"></label><button class="btn sm" id="tkMsMan">اربط</button></div>
    <div class="bar-acts"><button class="linkbtn sm" id="tkMsNewX">إغلاق</button></div></div>`;}
function tkMsLink(from,to){
  if(from.s===to.s&&from.a===to.a){toast("اختر موضعًا آخر");return;}
  const gx=groupOf(from); if(gx&&gx.items.some(it=>it.s===to.s&&it.a===to.a)){toast("مربوطة من قبل");return;}
  linkLocs(cleanLoc(from),cleanLoc(to)); tkMsTab="all"; renderMushaf(); toast("رُبطت "+SURAHS[from.s-1][0]+" "+from.a+" بـ"+SURAHS[to.s-1][0]+" "+to.a);}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("#tkMsNewBtn,#tkMsNewX,#tkMsMan,[data-tkmslink],[data-tkmsadd],[data-tkmsrm],[data-tkmsnote],[data-tkmsnotesave]");if(!t||!mTk)return;const d=t.dataset;
  const from=()=>{const [s,a]=(tkMsFrom||"").split(":").map(Number);return {s,a,w:null};};
  if(t.id==="tkMsNewBtn"){tkMsNew=true;renderMushaf();return;}
  if(t.id==="tkMsNewX"){tkMsNew=false;renderMushaf();return;}
  if(d.tkmslink){const [s,a]=d.tkmslink.split(":").map(Number);tkMsLink(from(),{s,a,w:null});return;}
  if(t.id==="tkMsMan"){const s=+document.getElementById("tkMsS").value,a=Math.round(Number(document.getElementById("tkMsN").value));
    if(!(a>=1&&a<=lastAya(s))){toast("الآيات من 1 إلى "+lastAya(s)+" في سورة "+SURAHS[s-1][0]);return;}tkMsLink(from(),{s,a,w:null});return;}
  if(d.tkmsadd!==undefined){const en=tkMsList[Number(d.tkmsadd)];if(!en)return;const [h,...rest]=en.items;rest.forEach(o=>linkLocs(cleanLoc(h),cleanLoc(o)));renderMushaf();toast("أُضيفت إلى متشابهاتك");return;}
  if(d.tkmsrm){const [id,i]=d.tkmsrm.split("|");const g=state.mutash.find(x=>x.id===id);if(g&&g.items[Number(i)]){const left=g.items.length-1;unlinkLoc(g.items[Number(i)]);toast(left<2?"حُذف الربط":"أُزيل الموضع");}renderMushaf();return;}
  if(d.tkmsnote!==undefined){tkMsNote=d.tkmsnote||null;renderMushaf();const ta=document.getElementById("tkMsNoteT");if(ta)ta.focus();return;}
  if(d.tkmsnotesave){const g=state.mutash.find(x=>x.id===d.tkmsnotesave);if(g){g.note=document.getElementById("tkMsNoteT").value.trim().slice(0,500);save();toast("حُفظت الملاحظة");}tkMsNote=null;renderMushaf();return;}
});
document.addEventListener("change",e=>{if(e.target&&e.target.id==="tkMsA"){tkMsFrom=e.target.value;renderMushaf();}});
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("#tkMsTog,[data-tkmst]");if(!t||!mTk)return;
  if(t.id==="tkMsTog"){tkMsOpen=!tkMsOpen;try{localStorage.setItem("quran-tkms",tkMsOpen?"1":"0");}catch(_){}renderMushaf();if(tkMsOpen){const c=document.querySelector(".tk-ms");if(c)c.scrollIntoView({block:"start",behavior:"smooth"});}}
  else{tkMsTab=t.dataset.tkmst;renderMushaf();}});
