// ---- اختبار سورة: every similar place of one surah, answered from memory, without choices ----
// Two kinds of question, built from the Qalun text by comparing an ayah with the ayat that resemble it:
//   c = the ayah stops right where it parts from the similar one, and you go on;
//   n = the ayah is shown whole (its end is like another's), and you give the ayah that follows.
// The similar ayat are the user's own groups, the books (mut.json, wath.json) and the ones computed from the text.
// A third source, «أخطائي»: the ayat of the surah marked as mistakes in the mushaf, and the questions missed in these tests.
// Missed questions are kept in state.ztm only: nothing is added to the mistakes or marked in the mushaf. A test left in the middle is kept on the device.
let ztT="b", ztN=20, ztO="r", zt=null, ztSaved, ztMemo=new Map();
// while a question is on screen the rest of the page is put away
function ztRun(){return mtTab==="zt"&&!!zt&&zt.i<zt.Q.length;}
const ZT_LS="qa-surah-test";
function ztLoad(){if(ztSaved!==undefined)return ztSaved;try{ztSaved=JSON.parse(localStorage.getItem(ZT_LS)||"null");}catch(e){ztSaved=null;}
  if(ztSaved&&!(Array.isArray(ztSaved.Q)&&ztSaved.i<ztSaved.Q.length))ztSaved=null;return ztSaved;}
function ztKeep(){ztSaved=zt&&zt.i<zt.Q.length?zt:null;try{if(ztSaved)localStorage.setItem(ZT_LS,JSON.stringify({s:zt.s,i:zt.i,Q:zt.Q}));else localStorage.removeItem(ZT_LS);}catch(e){}}
// words that count (without the marks standing alone), with their place in the ayah
function ztW(s,a){const N=normIndex()[s-1][a-1];const w=[],p=[];N.forEach((x,i)=>{if(x){w.push(x);p.push(i);}});return {w,p};}
function ztPartners(s,a){const o=[],seen=new Set([s*1000+a]);const add=(x,b,sure)=>{const id=x*1000+b;if(!seen.has(id)){seen.add(id);o.push([x,b,sure]);}};
  for(const g of state.mutash)if(g.items.some(it=>it.s===s&&it.a===a))g.items.forEach(it=>add(it.s,it.a,true));
  curAyat(s,a).forEach(x=>add(x.s,x.a,true)); simAyat(s,a).forEach(x=>add(x.s,x.a,false)); return o;}
// where ayah A parts from B: [{k:"c",i: first word to be found}] and/or [{k:"n"}]
function ztCompare(A,B,sure){const n=A.w.length,m=B.w.length;const runs=[];
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){if(A.w[i]!==B.w[j]||(i&&j&&A.w[i-1]===B.w[j-1]))continue;let l=1;while(i+l<n&&j+l<m&&A.w[i+l]===B.w[j+l])l++;
    if(l>=2&&A.w.slice(i,i+l).join("").length>=6)runs.push([l,i,j]);}
  if(!runs.length)return []; const top=Math.max(...runs.map(r=>r[0])); if(top<(sure?2:4))return [];
  const out=[];for(const [l,i,j] of runs){if(l<Math.min(3,top))continue; if(i+l<n){if(j+l<m||l>=3)out.push({k:"c",i:i+l,l});} else if(l>=3||l===n)out.push({k:"n",l});}
  return out;}
function ztItems(s){const key=s+"|"+state.mutash.length+"|"+!!MT+"|"+!!WK;if(ztMemo.has(key))return ztMemo.get(key);
  const out=[];const N=Q.t[s-1].length;
  for(let a=1;a<=N;a++){const A=ztW(s,a);if(A.w.length<2)continue;const cuts=new Map();let nx=null;
    for(const [x,b,sure] of ztPartners(s,a)){for(const r of ztCompare(A,ztW(x,b),sure)){
      if(r.k==="n"){if(a<N){nx=nx||{v:0,P:[]};nx.v=Math.max(nx.v,r.l);if(!nx.P.some(p=>p[0]===x&&p[1]===b))nx.P.push([x,b]);}}
      else{let c=cuts.get(r.i);if(!c){c={v:0,P:[]};cuts.set(r.i,c);}c.v=Math.max(c.v,r.l);if(!c.P.some(p=>p[0]===x&&p[1]===b))c.P.push([x,b]);}}}
    const C=[...cuts.entries()].sort((p,q)=>q[1].v+q[1].P.length-p[1].v-p[1].P.length);const pick=[];
    for(const [i,c] of C){if(pick.length===2)break;if(pick.every(p=>Math.abs(p[0]-i)>=4))pick.push([i,c]);}
    pick.sort((p,q)=>p[0]-q[0]).forEach(([i,c])=>out.push({k:"c",a,i:A.p[i],P:c.P.slice(0,6)}));
    if(nx)out.push({k:"n",a,P:nx.P.slice(0,6)});}
  ztMemo.set(key,out);return out;}
function ztKey(s,q){return s+":"+q.a+":"+q.k+":"+(q.k==="c"?q.i:0);}
function ztNote(s,q,ok){const k=ztKey(s,q);if(ok){if(!state.ztm[k])return;delete state.ztm[k];}else state.ztm[k]=(state.ztm[k]||0)+1;save();}
// questions on what was missed: from the wrong word on, or the whole ayah (i = 0) when the ayah itself is marked
function ztErr(s){const out=[],seen=new Set();const P=a=>ztPartners(s,a).slice(0,4).map(([x,b])=>[x,b]);
  const add=q=>{const k=ztKey(s,q);if(seen.has(k))return;seen.add(k);out.push(Object.assign(q,{e:1,P:P(q.a)}));};
  for(const [k,m] of Object.entries(state.mistakes)){const [x,a]=k.split(":").map(Number);if(x!==s||!(m.c>0))continue;const n=normIndex()[s-1][a-1].length;
    if(m.wa>0)add({k:"c",a,i:0});
    let last=-9;Object.keys(m.w||{}).map(Number).filter(i=>i>=0&&i<n).sort((p,q)=>p-q).forEach(i=>{if(i-last>3&&!(i<2&&m.wa>0))add({k:"c",a,i:i<2?0:i});last=i;});}
  for(const k of Object.keys(state.ztm)){const [x,a,kd,i]=k.split(":");if(+x===s)add(kd==="n"?{k:"n",a:+a}:{k:"c",a:+a,i:+i});}
  return out.filter(q=>q.k==="c"||q.a<Q.t[s-1].length).sort((p,q)=>p.a-q.a||(p.i??999)-(q.i??999));}
// surahs that have something to repeat, the most missed first
function ztErrSur(){const c=new Map();const n=k=>{const s=+k.split(":")[0];c.set(s,(c.get(s)||0)+1);};Object.keys(state.mistakes).forEach(n);Object.keys(state.ztm).forEach(n);return [...c.keys()].map(s=>[s,ztErr(s).length]).filter(x=>x[1]).sort((x,y)=>y[1]-x[1]);}
function ztPool(){return ztT==="e"?ztErr(mtSur):ztItems(mtSur).filter(q=>ztT==="b"||ztT===q.k);}
function ztCount(n){return n===1?"سؤال واحد":n===2?"سؤالان":n<=10?n+" أسئلة":n+" سؤالًا";}
function ztSectionHTML(){
  if(zt) return zt.i<zt.Q.length?ztAskHTML():ztEndHTML();
  loadMut();loadWath(); const sv=ztLoad();
  const res=sv?`<div class="card mt-due" style="margin-bottom:10px"><div class="grow"><b>اختبار لم يكتمل: سورة ${esc(SURAHS[sv.s-1][0])}</b><span>وصلت إلى السؤال ${sv.i+1} من ${sv.Q.length}</span></div><button class="mt-due-b" data-ztres="1">أكمل</button></div>`:"";
  const chips=(name,cur,L)=>`<div class="zt-row"><span class="meta">${name}</span><div class="chips">${L.map(([k,t])=>`<button class="chip ${cur===k?"on":""}" data-zt${name==="السؤال"?"t":name==="العدد"?"n":"o"}="${k}" aria-pressed="${cur===k}">${t}</button>`).join("")}</div></div>`;
  let body;
  if(!mtSur) body=`<p class="help" style="margin:0">اختر السورة من القائمة أعلاه، فيجمع التطبيق كل مواضع التشابه فيها ويختبرك فيها دون اقتراحات، أو يختبرك في الآيات التي أخطأت فيها.</p>${(()=>{const E=ztErrSur();return E.length?`<div class="meta" style="margin:10px 0 6px">سور فيها أخطاء لك:</div><div class="chips" style="margin:0">${E.slice(0,12).map(([s,n])=>`<button class="chip" data-ztsur="${s}">${esc(SURAHS[s-1][0])} (${n})</button>`).join("")}</div>`:"";})()}`;
  else{const all=ztItems(mtSur),c=all.filter(q=>q.k==="c").length,n=all.length-c;const er=ztErr(mtSur).length;if(ztT==="e"&&!er)ztT="b";const have=ztPool().length;
    body=!all.length&&!er?`<p class="meta" style="margin:0">لا مواضع متشابهة في سورة ${esc(SURAHS[mtSur-1][0])}.</p>`:`<b>سورة ${esc(SURAHS[mtSur-1][0])}</b><p class="meta" style="margin:2px 0 10px">${all.length?ztCount(all.length)+" في مواضع التشابه":"لا مواضع متشابهة فيها"}${er?" · "+ztCount(er)+" في ما أخطأت فيه":""}</p>
      ${chips("السؤال",ztT,[["b",`كل المتشابهات (${all.length})`],["c",`أكمل الآية (${c})`],["n",`الآية التالية (${n})`],...(er?[["e",`أخطائي (${er})`]]:[])])}
      ${chips("العدد",ztN,[[10,"10"],[20,"20"],[0,"كلها"]])}
      ${chips("الترتيب",ztO,[["r","عشوائي"],["m","ترتيب المصحف"]])}
      <button class="btn" data-ztgo="1" style="width:100%;margin-top:6px" ${have?"":"disabled"}>ابدأ الاختبار${have?" ("+ztCount(ztN?Math.min(ztN,have):have)+")":""}</button>`;}
  return res+`<div class="card">${body}</div><p class="help">«أكمل الآية»: تقف الآية عند الموضع الذي تفترق فيه عن شبيهتها، فتكملها من حفظك. «الآية التالية»: آية تشبه غيرها في آخرها، فتقرأ ما بعدها. «أخطائي»: الآيات التي علّمتها خطأً في المصحف، وما أخطأت فيه في هذه الاختبارات (يخرج من القائمة حين تصيب فيه، ولا يُعلَّم في المصحف). ثم تُظهر الجواب وتحكم بنفسك. وفي النهاية ترى ما أخطأت فيه وتعيده إن شئت.</p>`;}
function ztGo(){let L=ztPool();if(!L.length)return;L=ndShuf(L.slice());if(ztN)L=L.slice(0,ztN);if(ztO==="m")L.sort((x,y)=>x.a-y.a||(x.i??999)-(y.i??999));
  zt={s:mtSur,i:0,Q:L.map(q=>Object.assign({},q,{g:null})),sh:0};ztKeep();}
function ztCuts(s,a,from,to){return ayaParts(Q.t[s-1][a-1]).words.slice(from,to).map(ndCut).filter(Boolean).join(" ");}
function ztNum(s,a){return esc(ayaParts(Q.t[s-1][a-1]).num);}
// the words to be found: the rest of the ayah, or the whole next ayah
function ztAns(q,s){const a=q.k==="c"?q.a:q.a+1;return {a,W:ayaParts(Q.t[s-1][a-1]).words.slice(q.k==="c"?q.i:0).map(ndCut).filter(Boolean)};}
function ztAskHTML(){const s=zt.s,q=zt.Q[zt.i],n=zt.Q.length;const R=ztAns(q,s);const all=zt.sh<0||zt.sh>=R.W.length;const shown=all?R.W:R.W.slice(0,zt.sh);
  const pv=q.a>1?ayaParts(Q.t[s-1][q.a-2]).words.map(ndCut).filter(Boolean):null;
  return `<div class="card"><div class="mt-h"><span class="meta">السؤال ${zt.i+1} من ${n} · سورة ${esc(SURAHS[s-1][0])}</span><button class="linkbtn sm" data-ztstop="1">إيقاف</button></div>
    <div class="zt-k">${q.k==="n"?"ما الآية التالية؟":q.i?"أكمل الآية":q.a>1?"اقرأ الآية التالية":"ابدأ السورة"}${q.e?` <span class="meta" style="font-weight:400">· من أخطائك</span>`:""}</div>
    ${pv?`<div class="nd-t nd-prev">${esc((pv.length>8?"… ":"")+pv.slice(-8).join(" "))} ${ztNum(s,q.a-1)}</div>`:""}
    <div class="nd-t">${q.k==="c"?esc(ztCuts(s,q.a,0,q.i)):esc(ztCuts(s,q.a,0))+" "+ztNum(s,q.a)} ${shown.length?`<span class="nd-e">${esc(shown.join(" "))}</span>`:""} ${all?ztNum(s,R.a):`<span class="nd-gap">…</span>`}</div>
    ${all?`<div class="row-btns zt-g"><button class="btn ghost" data-ztg="0" style="border-color:var(--red);color:var(--red)">أخطأت</button><button class="btn" data-ztg="1" style="background:var(--green);color:#fff">أصبت</button></div>${ztLikeHTML(q,s)}`
      :`<div class="row-btns zt-g"><button class="btn ghost" data-ztw="1">أظهر كلمة</button><button class="btn" data-ztall="1">أظهر الجواب</button></div>`}</div>`;}
// after the answer: what it is confused with, and the rule if there is one
function ztLikeHTML(q,s){const me={s,a:q.a,w:null};const g=groupOf(me);
  if(!q.P.length&&!(g&&g.note))return "";
  return `<div class="zt-like">${q.P.length?`<div class="meta">${q.k==="c"?"تشبهها":"تشبهها في آخرها"}:</div>`:""}${q.P.slice(0,4).map(([x,b])=>{const it={s:x,a:b,w:null};const nx=q.k==="n"&&b<Q.t[x-1].length?ztCuts(x,b+1,0,8):"";
    return `<div class="mt-it"><div class="mt-h"><button class="linkbtn sm" data-goloc="${x}:${b}::">${esc(SURAHS[x-1][0])} ${b}</button></div><div class="mq">${diffHTML(it,[me],{full:true,noNext:true})}${nx?` <span class="zt-nx">بعدها: ${esc(nx)}${ayaParts(Q.t[x-1][b]).words.length>8?" …":""}</span>`:""}</div></div>`;}).join("")}
    ${wkPanelHTML(s,q.a)}${g&&g.note?`<div class="note">📝 ${esc(g.note)}</div>`:""}</div>`;}
function ztEndHTML(){const ok=zt.Q.filter(q=>q.g===1).length,bad=zt.Q.filter(q=>q.g===0),s=zt.s;
  return `<div class="card"><b>${ok} من ${zt.Q.length}</b><p class="meta" style="margin:4px 0 8px">سورة ${esc(SURAHS[s-1][0])} · ${bad.length?"راجع هذه المواضع:":"أحسنت، كلها صحيحة."}</p>
    ${bad.map(q=>{const R=ztAns(q,s);return `<div class="mt-it"><div class="mt-h"><button class="linkbtn sm" data-goloc="${s}:${R.a}::">${esc(SURAHS[s-1][0])} ${R.a}</button></div><div class="mq">${q.k==="c"?esc(ztCuts(s,q.a,Math.max(0,q.i-6),q.i))+" ":""}<span class="nd-e">${esc(R.W.slice(0,14).join(" "))}${R.W.length>14?" …":""}</span></div></div>`;}).join("")}
    <div class="bar-acts" style="margin-top:10px">${bad.length?`<button class="btn sm" data-ztbad="1">أعد ما أخطأت فيه (${bad.length})</button>`:""}<button class="btn ghost sm" data-ztback="1">اختبار آخر</button></div></div>`;}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-ztt],[data-ztn],[data-zto],[data-ztgo],[data-ztres],[data-ztstop],[data-ztw],[data-ztall],[data-ztg],[data-ztbad],[data-ztback],[data-ztsur]");if(!t)return;const d=t.dataset;let top=false;
  if(d.ztsur){mtSur=+d.ztsur;ztT="e";} else if(d.ztt)ztT=d.ztt; else if(d.ztn!==undefined)ztN=+d.ztn; else if(d.zto)ztO=d.zto;
  else if(d.ztgo){ztGo();top=true;} else if(d.ztres){const v=ztLoad();if(v){zt=Object.assign({},v,{sh:0});mtSur=v.s;}top=true;}
  else if(d.ztstop){ztKeep();zt=null;top=true;} else if(d.ztback){zt=null;top=true;}
  else if(d.ztbad){zt={s:zt.s,i:0,Q:zt.Q.filter(q=>q.g===0).map(q=>Object.assign({},q,{g:null})),sh:0};ztKeep();top=true;}
  else if(!zt||zt.i>=zt.Q.length)return;
  else if(d.ztw)zt.sh++; else if(d.ztall)zt.sh=-1;
  else if(d.ztg!==undefined){const q=zt.Q[zt.i];q.g=+d.ztg;ztNote(zt.s,q,!!q.g);zt.i++;zt.sh=0;ztKeep();top=true;}
  renderList(); if(top){const c=document.querySelector("#v-list .mt-tabs");if(c)c.scrollIntoView({block:"start"});}});
document.addEventListener("change",e=>{if(e.target&&e.target.id==="mtSur"&&zt){ztKeep();zt=null;}},true);
