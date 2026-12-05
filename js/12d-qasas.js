// ---- القصص المتشابهة: one story told in several surahs (e.g. Hud in al-A'raf, Hud, ash-Shu'ara) ----
// Each part is a surah and a range of ayat. «النصوص» shows the parts one after another, the words found only in that
// telling coloured; «المشاهد» puts each ayah next to the ones that resemble it in the other parts, differences in red.
// Training: an ayah of the story is shown, and you say in which surah it is. Data: state.qs, schedule in state.qss.
// Ready stories: where each prophet's story is told (the parts listed in the appendix «متشابهات قصص الأنبياء»
// of «مصحف التبيان المفصل»), turned into Qalun numbering and checked against the Qalun text: [title, [[surah, from, to], ...]]
const QS_TPL=[["قصة آدم عليه السلام",[[2,33,35],[7,10,24],[15,28,43],[17,61,65],[18,49,49],[20,113,121],[38,70,83]]],["قصة نوح عليه السلام",[[7,58,63],[10,71,73],[11,25,49],[23,23,30],[21,75,76],[26,105,122],[71,1,4]]],["قصة هود عليه السلام",[[7,64,71],[11,50,59],[26,123,140],[46,20,25]]],["قصة صالح عليه السلام",[[7,72,78],[11,60,67],[15,80,84],[26,141,159],[27,47,55],[54,23,31]]],["قصة لوط عليه السلام",[[7,79,83],[11,76,82],[15,58,77],[26,160,175],[27,56,60],[29,27,35]]],["قصة شعيب عليه السلام",[[7,84,92],[11,83,95],[26,176,191],[29,36,37]]],["موسى عليه السلام مع فرعون والسحرة",[[7,102,125],[10,75,82],[20,55,72],[26,9,51]]],["موسى عليه السلام مع أهله (النار)",[[20,8,23],[27,7,14],[28,29,35]]],["إبراهيم عليه السلام وضيفه",[[11,68,75],[15,51,60],[51,24,37]]],["إبراهيم عليه السلام مع قومه",[[21,51,72],[26,69,89],[37,83,98]]],["قصة أيوب عليه السلام",[[21,82,83],[38,40,43]]],["قصة يونس عليه السلام",[[37,139,148],[68,48,50]]],["قصة داود عليه السلام",[[21,77,79],[34,10,11],[38,16,19]]],["قصة سليمان عليه السلام",[[21,80,81],[34,12,14]]],["قصة زكريا عليه السلام",[[3,38,41],[19,1,10]]]];
let qsOpen=null, qsF=null, qsView="m", qsEditR=null;
function qsAyat(p){const o=[];for(let a=p.a;a<=p.a2;a++)o.push(a);return o;}
function qsBig(s,a){const W=normIndex()[s-1][a-1];const B=new Set();for(let i=0;i+1<W.length;i++)B.add(W[i]+" "+W[i+1]);return B;}
function qsPartBig(p){const B=new Set();qsAyat(p).forEach(a=>qsBig(p.s,a).forEach(x=>B.add(x)));return B;}
function qsLbl(p){return SURAHS[p.s-1][0]+" "+p.a+"–"+p.a2;}
// for each ayah of the first part (or of any part), the most similar ayah in each other part (sharing at least 2 word pairs)
function qsRows(q){
  const P=q.parts; const rows=[]; const at=P.map(()=>new Map());  // part -> ayah -> row
  const STOP=new Set(["قال","قالو","الذين","الذي","انه","انا","لكم","منكم","الله","قوم","يقوم","ولا","فان","ومن","على","الي","هم","من","ما","ان","لا","في"].map(normAr));
  const ws=(s1,a1)=>new Set(normIndex()[s1-1][a1-1].filter(w=>w.length>=3&&!STOP.has(w)));
  // 2 points for each shared pair of words, 1 for each shared word of 3 letters or more; 3 or more = a match. Best pairs first.
  const score=(s1,a1,s2,a2)=>{const A=qsBig(s1,a1),B=qsBig(s2,a2);let n=0;A.forEach(x=>{if(B.has(x))n+=2;});const C=ws(s2,a2);ws(s1,a1).forEach(w=>{if(C.has(w))n++;});return n;};
  const pairs=[];
  for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++)qsAyat(P[i]).forEach(a=>qsAyat(P[j]).forEach(b=>{const sc=score(P[i].s,a,P[j].s,b);if(sc>=3)pairs.push([sc,i,a,j,b]);}));
  pairs.sort((x,y)=>y[0]-x[0]);
  for(const [,i,a,j,b] of pairs){const ra=at[i].get(a),rb=at[j].get(b);
    if(ra===undefined&&rb===undefined){const r=P.map(()=>null);r[i]=a;r[j]=b;rows.push(r);at[i].set(a,r);at[j].set(b,r);}
    else if(ra!==undefined&&rb===undefined&&ra[j]===null){ra[j]=b;at[j].set(b,ra);}
    else if(rb!==undefined&&ra===undefined&&rb[i]===null){rb[i]=a;at[i].set(a,rb);}}
  P.forEach((p,i)=>qsAyat(p).forEach(a=>{if(!at[i].has(a)){const r=P.map(()=>null);r[i]=a;rows.push(r);}}));
  // in the order of the story: each row by the mean place of its ayat within their parts
  const pos=r=>{let t=0,n=0;r.forEach((a,i)=>{if(a!==null){t+=(a-P[i].a+.5)/(P[i].a2-P[i].a+1);n++;}});return t/n;};
  return rows.sort((x,y)=>pos(x)-pos(y));}
function qsTextHTML(q,pi){const P=q.parts,p=P[pi];const other=new Set();P.forEach((o,oi)=>{if(oi!==pi)qsPartBig(o).forEach(x=>other.add(x));});
  return qsAyat(p).map(a=>{const W=ayaParts(Q.t[p.s-1][a-1]);const N=normIndex()[p.s-1][a-1];
    return W.words.map((w,j)=>{const sh=(j>0&&other.has(N[j-1]+" "+N[j]))||(j+1<N.length&&other.has(N[j]+" "+N[j+1]));return sh?esc(w):`<span class="qs-u">${esc(w)}</span>`;}).join(" ")+" "+esc(W.num);}).join(" ");}
function qsRowHTML(q,row){const P=q.parts;const its=row.map((a,i)=>a===null?null:{s:P[i].s,a,w:null});const live=its.filter(Boolean);
  return `<div class="qs-row">${its.map((it,i)=>it?`<div class="qs-c"><div class="qs-cl">${esc(SURAHS[it.s-1][0])} ${it.a}</div><div class="mq">${live.length>1?diffHTML(it,live.filter(o=>o!==it),{noNext:true}):esc(Q.t[it.s-1][it.a-1])}</div></div>`:"").join("")}
    ${live.length===1?`<div class="meta qs-only">تنفرد بها ${esc(SURAHS[live[0].s-1][0])} في هذه القصة</div>`:live.length<P.length?`<div class="meta qs-only">ليس لها مقابل في ${[...new Set(P.filter((_,i)=>row[i]===null).map(p=>SURAHS[p.s-1][0]))].map(esc).join("، ")}</div>`:""}</div>`;}
function qsDue(id){const d=state.qss[id];return !!d&&(d.due||"")<=today();}
function qsDueIds(){return (state.qs||[]).filter(q=>qsDue(q.id)).map(q=>q.id);}
function qsSectionHTML(){if(!Q)return "";const L=state.qs||[];const due=qsDueIds().length;
  return `<div class="section-t" style="margin-top:6px">📖 القصص المتشابهة <span>قصة واحدة في أكثر من سورة: ما يجمعها وما يميّز كل سورة</span></div>
  <div class="card dh-card">
    ${due?`<div class="dh-top"><span></span><button class="btn sm" data-qstrain="due">تدرّب على المستحق (${due})</button></div>`:""}
    ${!L.length&&!qsF?`<p class="help" style="margin:0 0 8px">اختر القصة ومواضعها (السورة ومن آية إلى آية)، فيعرضها التطبيق متقابلة: المشترك بينها، وما تنفرد به كل سورة.</p>`:""}
    ${L.map(q=>{const open=qsOpen===q.id;const d=state.qss[q.id];
      return `<div class="dh-e${open?" open":""}"><button class="dh-h" data-qsopen="${q.id}" aria-expanded="${open}"><span class="grow"><b>${esc(q.t)}</b><span class="meta" style="display:block">${q.parts.map(p=>esc(qsLbl(p))).join(" · ")}${d?" · "+(qsDue(q.id)?"مستحقة اليوم":"المراجعة "+tkWhen(d.due)):""}</span></span><span class="meta">${open?"▴":"▾"}</span></button>
      ${open?`<div class="dh-body">
        ${qsEditR===q.id?`<label class="meta">ملاحظاتك: ما يميّز كل سورة<textarea id="qsR" rows="3">${esc(q.r||"")}</textarea></label><div class="bar-acts"><button class="btn sm" data-qsrsave="${q.id}">حفظ</button><button class="linkbtn sm" data-qsr="">إلغاء</button></div>`
          :q.r?`<div class="dh-r">${esc(q.r).replace(/\n/g,"<br>")}</div>`:""}
        <div class="seg-ctl" role="group" aria-label="العرض" style="display:flex;margin:10px 0 6px"><button data-qsv="m" class="${qsView==="m"?"on":""}" style="flex:1">🔀 المشاهد متقابلة</button><button data-qsv="t" class="${qsView==="t"?"on":""}" style="flex:1">📜 كل سورة كاملة</button></div>
        <p class="help" style="margin:0 0 6px">${qsView==="m"?"كل آية مع ما يشبهها في السور الأخرى، والفرق بالأحمر.":"الكلمات الملوّنة لا تأتي في السور الأخرى من القصة."}</p>
        ${qsView==="m"?qsRows(q).map(r=>qsRowHTML(q,r)).join(""):q.parts.map((p,i)=>`<div class="qs-part"><div class="qs-cl">${esc(qsLbl(p))}</div><div class="mp-txt">${qsTextHTML(q,i)}</div></div>`).join("")}
        <div class="bar-acts"><button class="btn sm" data-qstrain="${q.id}">🎯 تدرّب: في أي سورة؟</button><button class="linkbtn sm" data-qsr="${q.id}">📝 ${q.r?"عدّل الملاحظات":"أضف ملاحظات"}</button><button class="linkbtn sm" data-qsedit="${q.id}">✎ المواضع</button><button class="linkbtn sm" data-qsdel="${q.id}" style="color:var(--red)">حذف</button></div>
      </div>`:""}</div>`;}).join("")}
    ${qsF?qsFormHTML():`<button class="btn ghost tk-msnew" data-qsnew="1">＋ قصة جديدة</button>`}
  </div>`;}
function qsFormHTML(){const f=qsF;
  const have=new Set((state.qs||[]).map(q=>q.t));
  return `<div class="dh-new"><b>${f.id?"تعديل القصة":"قصة جديدة"}</b>
    ${f.id?"":`<div class="meta">اختر قصة جاهزة (تُملأ مواضعها وتعدّلها كما تحب)، أو اكتب مواضعك:</div><div class="qs-tpl">${QS_TPL.map(([t,P],i)=>`<button class="chip${f.tpl===i?" on":""}" data-qstpl="${i}" title="${esc(P.map(([s,a,b])=>SURAHS[s-1][0]+" "+a+"–"+b).join("، "))}">${have.has(t)?"✓ ":""}${esc(t.replace(/^قصة /,"").replace(/ عليه السلام/,""))}</button>`).join("")}</div>`}
    <label class="meta">العنوان<input type="text" id="qsT" value="${esc(f.t||"")}" placeholder="مثلًا: قصة هود عليه السلام"></label>
    ${f.parts.map((p,i)=>`<div class="tk-row qs-fr" style="margin-top:0"><select data-qfs="${i}" aria-label="السورة">${surOpts(p.s)}</select><label class="meta">من <input type="number" data-qfa="${i}" min="1" value="${p.a||""}"></label><label class="meta">إلى <input type="number" data-qfb="${i}" min="1" value="${p.a2||""}"></label>${f.parts.length>2?`<button class="mt-x" data-qfdel="${i}" aria-label="أزل الموضع">✕</button>`:""}</div>`).join("")}
    ${f.parts.length<6?`<button class="linkbtn sm" data-qfadd="1">＋ موضع آخر</button>`:""}
    <div class="bar-acts"><button class="btn sm" id="qsSave">احفظ</button><button class="linkbtn sm" data-qsnew="0">إلغاء</button></div></div>`;}
function qsReadForm(){const f=qsF;const t=document.getElementById("qsT");if(t)f.t=t.value;
  f.parts.forEach((p,i)=>{const s=document.querySelector(`[data-qfs="${i}"]`),a=document.querySelector(`[data-qfa="${i}"]`),b=document.querySelector(`[data-qfb="${i}"]`);
    if(s)p.s=+s.value;if(a)p.a=Math.round(Number(a.value))||"";if(b)p.a2=Math.round(Number(b.value))||"";});}
function qsSave(){qsReadForm();const f=qsF;const P=[];
  for(const p of f.parts){const L=lastAya(p.s);if(!p.a){continue;}const a=p.a,a2=p.a2||p.a;
    if(!(a>=1&&a<=L&&a2>=a&&a2<=L)){toast("في سورة "+SURAHS[p.s-1][0]+" الآيات من 1 إلى "+L);return;}
    if(a2-a>80){toast("الموضع طويل جدًّا (أكثر من 80 آية)");return;}P.push({s:p.s,a,a2});}
  if(P.length<2){toast("أدخل موضعين على الأقل");return;}
  const t=(f.t||"").trim().slice(0,120)||P.map(qsLbl).join(" / ");
  if(f.id){const q=state.qs.find(x=>x.id===f.id);if(q){q.t=t;q.parts=P;}}else{const id="q"+Date.now().toString(36);state.qs.push({id,t,parts:P,r:""});qsOpen=id;}
  qsF=null;save();renderList();toast("حُفظت القصة");}
// ---- training: which surah? ----
function qsPicks(q,N){const rows=qsRows(q).filter(r=>r.filter(x=>x!==null).length>1);const miss=(state.qss[q.id]||{}).miss||{};
  let c=[];rows.forEach((r,ri)=>r.forEach((a,pi)=>{if(a!==null)c.push({ri,pi,a,m:miss[q.parts[pi].s+":"+a]||0});}));
  c.sort(()=>Math.random()-.5);c.sort((x,y)=>y.m-x.m);
  const out=[],usedRow=new Set();for(const x of c){if(out.length>=N)break;if(usedRow.has(x.ri)&&c.length>N*1.5)continue;usedRow.add(x.ri);out.push(x);}
  return {rows,picks:out.sort(()=>Math.random()-.5)};}
function qsStart(ids){loadQ().then(()=>{mq={ids:ids.map(id=>"q:"+id),i:0,k:0,shown:false};setView("mquiz");}).catch(()=>toast("تعذّر تحميل المصحف"));}
function renderQQ(el,id){const q=(state.qs||[]).find(x=>x.id===id);if(!q){mq.i++;renderMQ();return;}
  if(!mq.qq||mq.qid!==id){mq.qq=qsPicks(q,8);mq.qid=id;mq.k=0;mq.err=0;mq.ans=null;}
  const {rows,picks}=mq.qq; if(!picks.length){mq.i++;mq.qq=null;renderMQ();return;}
  const head=`<button class="linkbtn" data-mqexit="1">→ إنهاء</button><h2 class="page-t">مراجعة المتشابهات</h2><div class="meta" style="margin-bottom:8px">${mq.ids.length>1?`${mq.i+1} من ${mq.ids.length} · `:""}قصة: ${esc(q.t)}</div>`;
  if(mq.k>=picks.length){const n=picks.length;
    el.innerHTML=head+`<div class="card"><div class="name">أصبت ${n-mq.err} من ${n}</div>${mq.err&&q.r?`<div class="dh-r" style="margin-top:8px">${esc(q.r).replace(/\n/g,"<br>")}</div>`:""}<div class="row-btns"><button class="btn" id="qqNext">${mq.i+1<mq.ids.length?"التالي":"إنهاء"}</button></div></div>`;
    document.getElementById("qqNext").onclick=()=>{qsRate(q,mq.err,n);mq.i++;mq.qq=null;mq.k=0;renderMQ();window.scrollTo(0,0);};return;}
  const x=picks[mq.k];const p=q.parts[x.pi];const ans=mq.ans;const W=ayaParts(Q.t[p.s-1][x.a-1]);
  const choices=[...new Set(q.parts.map(o=>o.s))];
  el.innerHTML=head+`<div class="card"><div class="lbl" style="color:var(--muted)">في أي سورة؟ <span class="meta">· ${mq.k+1} من ${picks.length}</span></div>
    <div class="mq-ctx"><div class="mp-txt">${esc(W.words.join(" "))}</div></div>
    <div class="dq-ch">${choices.map(s=>`<button class="btn ${ans===null?"ghost":s===p.s?"ok":s===ans?"bad":"ghost"}" data-qqa="${s}" ${ans===null?"":"disabled"}>${esc(SURAHS[s-1][0])}</button>`).join("")}</div>
    ${ans!==null?`<p class="dq-res ${ans===p.s?"ok":"bad"}">${ans===p.s?"✓ صحيح":"✗ هي في سورة "+esc(SURAHS[p.s-1][0])} · الآية ${x.a}</p>${qsRowHTML(q,rows[x.ri])}<div class="row-btns"><button class="btn" id="qqGo">التالي</button></div>`:""}</div>`;
  el.querySelectorAll("[data-qqa]").forEach(b=>b.onclick=()=>{const s=+b.dataset.qqa;mq.ans=s;const k=p.s+":"+x.a;const d=state.qss[q.id]||(state.qss[q.id]={lv:0,due:today(),miss:{}});
    if(s!==p.s){mq.err++;d.miss[k]=(d.miss[k]||0)+1;}else if(d.miss[k]){d.miss[k]--;if(!d.miss[k])delete d.miss[k];}save();renderMQ();});
  const g=document.getElementById("qqGo");if(g)g.onclick=()=>{mq.k++;mq.ans=null;renderMQ();window.scrollTo(0,0);};}
function qsRate(q,err,n){const t=today();const d=state.qss[q.id]||(state.qss[q.id]={lv:0,due:t,miss:{}});const lv=d.lv||0;
  if(!err){d.lv=Math.min(lv+1,INTERVALS.length-1);d.due=addDays(t,INTERVALS[d.lv]);}
  else if(err===1&&n>=4){d.due=addDays(t,Math.max(1,Math.round(INTERVALS[Math.min(lv,INTERVALS.length-1)]/2)));}
  else{d.lv=0;d.due=addDays(t,1);}
  state.mlog=state.mlog||{};state.mlog[t]=(state.mlog[t]||0)+1;save();}
document.addEventListener("click",ev=>{const t=ev.target.closest&&ev.target.closest("[data-qsopen],[data-qsv],[data-qstrain],[data-qsr],[data-qsrsave],[data-qsedit],[data-qsdel],[data-qsnew],[data-qfadd],[data-qfdel],[data-qstpl],#qsSave");if(!t)return;const d=t.dataset;
  if(d.qsopen){qsOpen=qsOpen===d.qsopen?null:d.qsopen;qsEditR=null;renderList();return;}
  if(d.qsv){qsView=d.qsv;renderList();return;}
  if(d.qstrain){qsStart(d.qstrain==="due"?qsDueIds():[d.qstrain]);return;}
  if(d.qsr!==undefined){qsEditR=d.qsr||null;renderList();const r=document.getElementById("qsR");if(r)r.focus();return;}
  if(d.qsrsave){const q=state.qs.find(x=>x.id===d.qsrsave);if(q){q.r=document.getElementById("qsR").value.trim().slice(0,3000);save();toast("حُفظت الملاحظات");}qsEditR=null;renderList();return;}
  if(d.qsedit){const q=state.qs.find(x=>x.id===d.qsedit);if(q){qsF={id:q.id,t:q.t,parts:q.parts.map(p=>Object.assign({},p))};renderList();}return;}
  if(d.qsdel){if(t.dataset.confirm){state.qs=state.qs.filter(x=>x.id!==d.qsdel);delete state.qss[d.qsdel];qsOpen=null;save();renderList();toast("حُذفت القصة");}else{t.dataset.confirm="1";t.textContent="حذف؟ اضغط مرة أخرى";setTimeout(()=>{if(t.isConnected){delete t.dataset.confirm;t.textContent="حذف";}},3000);}return;}
  if(d.qsnew!==undefined){qsF=d.qsnew==="1"?{t:"",parts:[{s:mtSur||7,a:"",a2:""},{s:11,a:"",a2:""}]}:null;renderList();return;}
  if(d.qstpl!==undefined){const [tt,P]=QS_TPL[+d.qstpl];qsF={t:tt,tpl:+d.qstpl,parts:P.map(([s,a,a2])=>({s,a,a2}))};renderList();const b=document.getElementById("qsSave");if(b)b.scrollIntoView({block:"nearest"});return;}
  if(d.qfadd){qsReadForm();qsF.parts.push({s:qsF.parts[qsF.parts.length-1].s,a:"",a2:""});renderList();return;}
  if(d.qfdel!==undefined){qsReadForm();qsF.parts.splice(+d.qfdel,1);renderList();return;}
  if(t.id==="qsSave"){qsSave();return;}
});
