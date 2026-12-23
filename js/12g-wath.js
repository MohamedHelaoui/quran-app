// ---- كتاب «واذكروا» في المتشابهات اللفظية, moved from Hafs to the Qalun text and numbering ----
// wath.json: {g:[[number in the book, [[surah, ayah], ...], rule?], ...]}. In a rule, a quote is {surah:ayah:first word:last word},
// so every word of the Quran shown here is read from the Qalun mushaf of the app. Only what was checked is in the file (tools/check_wath.py).
let WK=null, wkLoading=null, wkErr=false, wkI=null, wkAll=false, wkN=15;
function loadWath(){if(WK||wkLoading)return;wkErr=false;
  wkLoading=fetch("wath.json").then(r=>{if(!r.ok)throw new Error("http");return r.json();}).then(d=>{WK=d.g;wkI=new Map();
    WK.forEach((g,i)=>g[1].forEach(([s,a])=>{const k=s*1000+a;const l=wkI.get(k);if(l)l.push(i);else wkI.set(k,[i]);}));
    if(view==="mushaf")renderMushaf();else if(view==="list")renderList();}).catch(()=>{wkLoading=null;wkErr=true;if(view==="list"&&mtTab==="wk")renderList();});}
// ayat the book puts beside this one
function wkAyat(sn,a){loadWath();const o=[],me=sn*1000+a;if(!wkI)return o;
  (wkI.get(me)||[]).forEach(i=>WK[i][1].forEach(([s,b])=>{const id=s*1000+b;if(id!==me&&!o.includes(id))o.push(id);}));return o;}
function wkWords(s,a,i,j){return ayaParts(Q.t[s-1][a-1]).words.slice(+i,+j+1).join(" ").replace(/\u06DE\s*/g,"").replace(/[\u06D6-\u06DB]+$/,"").trim();}
const WK_RE=/\{(\d+):(\d+):(\d+):(\d+)\}/g;
function wkRuleHTML(r){return esc(r).replace(WK_RE,(_,s,a,i,j)=>`<span class="wk-q">${esc(wkWords(s,a,i,j))}</span>`);}
function wkRuleTxt(r){return r.replace(WK_RE,(_,s,a,i,j)=>uiAr(wkWords(s,a,i,j)));}
function wkItems(g){return g[1].map(([s,a])=>({s,a,w:null}));}
function wkLinked(its){const x=groupOf(its[0]);return !!x&&its.every(o=>x.items.some(y=>sameLoc(y,o)));}
function wkCard(i){const g=WK[i],its=wkItems(g);
  return `<div class="card mt-g">${g[2]?`<div class="dh-r wk-r">${wkRuleHTML(g[2])}</div>`:""}
    ${its.map(it=>`<div class="mt-it"><div class="mt-h"><button class="linkbtn sm" data-goloc="${it.s}:${it.a}::">${esc(SURAHS[it.s-1][0])} ${it.a}</button></div><div class="mq">${diffHTML(it,its.filter(o=>o!==it),{full:true,noNext:true})}</div></div>`).join("")}
    <div class="bar-acts" style="margin-top:8px">${wkLinked(its)?`<span class="meta">✓ في متشابهاتك</span>`:`<button class="btn sm" data-wkadd="${i}">＋ لمتشابهاتي</button>`}</div></div>`;}
function wkSectionHTML(){
  loadWath();
  if(!WK) return wkErr?`<div class="card empty"><p class="meta">تعذّر تحميل الكتاب. تحتاج إلى الإنترنت في المرة الأولى.</p><button class="btn sm" data-wkretry="1">أعد المحاولة</button></div>`:`<div class="card empty"><p class="meta">جارٍ التحميل…</p></div>`;
  const inS=WK.map((g,i)=>i).filter(i=>!mtSur||WK[i][1].some(([s])=>s===mtSur)); const ruled=inS.filter(i=>WK[i][2]); const L=wkAll?inS:ruled;
  return `<div class="chips" style="margin:0 0 10px"><button class="chip ${wkAll?"":"on"}" data-wkall="0">لها ضابط (${ruled.length})</button><button class="chip ${wkAll?"on":""}" data-wkall="1">كل المجموعات (${inS.length})</button></div>
    ${L.length?L.slice(0,wkN).map(wkCard).join("")+(L.length>wkN?`<button class="linkbtn" data-wkmore="1" style="padding:6px 0">المزيد (${L.length-wkN})</button>`:""):`<p class="meta">لا شيء في هذه السورة${wkAll?"":" له ضابط"}.</p>`}
    <p class="help">من كتاب «واذكروا — المتشابهات اللفظية في القرآن الكريم». الكتاب على رواية حفص؛ فنُقلت المواضع إلى ترقيم قالون، والآيات هنا من نصّ مصحف قالون، ولم يُدرَج من الضوابط إلا ما وافق هذه الرواية في المقابلة.</p>`;}
// the rules about one ayah, for the mushaf panel
function wkPanelHTML(sn,a){if(!wkI)return "";const R=(wkI.get(sn*1000+a)||[]).filter(i=>WK[i][2]);
  return R.length?`<div class="wk-p">${R.map(i=>`<div class="dh-r wk-r">${wkRuleHTML(WK[i][2])}</div>`).join("")}<div class="meta">📗 من كتاب «واذكروا»</div></div>`:"";}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-wkadd],[data-wkall],[data-wkmore],[data-wkretry]");if(!t)return;const d=t.dataset;
  if(d.wkadd!==undefined){const g=WK[+d.wkadd],its=wkItems(g);for(let i=1;i<its.length;i++)linkLocs(its[0],its[i]);
    if(g[2]){const x=groupOf(its[0]),n=wkRuleTxt(g[2]);if(x&&!(x.note||"").includes(n))x.note=[x.note,n].filter(Boolean).join(" | ");}
    save();renderList();toast("أُضيفت إلى متشابهاتك");return;}
  if(d.wkall!==undefined){wkAll=d.wkall==="1";wkN=15;}
  else if(d.wkmore)wkN+=15;
  renderList();});
document.addEventListener("change",e=>{if(e.target&&e.target.id==="mtSur")wkN=15;},true);
