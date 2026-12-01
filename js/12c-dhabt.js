// ---- ضوابط المتشابهات (رواية قالون) ----
// Each «ضابط» gathers the variants of one confusable phrase (e.g. تعملون / يعملون), finds every place of each variant
// in the Qalun text, and gives the rule that tells them apart (a short rule and a mnemonic verse), with its exceptions.
// The places are trained in the mutashabihat review: the differing words are blanked and you pick the variant.
// Built-in rules (DHB) were worked out from the Qalun text of this app; yours are in state.dhu, your edits in state.dhn,
// your marked exceptions in state.dhx, and the spaced schedule and missed places in state.dhs.
const DHB=[{"id":"tm","t":"تعملون / يعملون — مع «خبير» و«بصير»","v":[{"l":"تعملون","k":"تعملون","p":["بما تعملون خبير","بما تعملون بصير","خبير بما تعملون","بصير بما تعملون"]},{"l":"يعملون","k":"يعملون","p":["بما يعملون خبير","بما يعملون بصير","خبير بما يعملون","بصير بما يعملون"]}],"r":"إن كان الكلام خطابًا (يا أيها الذين آمنوا، افعلوا، لكم) فهي «تعملون»، وإن كان عن غائبين (هم، يفعلون) فهي «يعملون». و«يعملون» خمسة مواضع فقط: البقرة 95، آل عمران 163، المائدة 73، الأنفال 39، هود 111.","b":"إن خاطبَ الآيُ فقُلْ «تعملونْ» … وإن يغِبْ فالياءُ «يعملونْ»\nفي خمسةٍ بالياءِ: هودُ الأنفالْ … وبقرةٌ، عمرانُ، والمائدةُ تُقالْ","x":["3:180","2:264"]},{"id":"kh","t":"«بما تعملون خبير» أم «خبير بما تعملون»؟","v":[{"l":"بما تعملون خبير","p":["بما تعملون خبير","بما يعملون خبير"]},{"l":"خبير بما تعملون","p":["خبير بما تعملون"]}],"r":"الأكثر تأخير «خبير» (14 موضعًا). وقُدّم «خبير بما تعملون» في سبعة: آل عمران 153، المائدة 9، التوبة 16، النور 51، المجادلة 13، الحشر 18، المنافقون 11. وفي ثلاثة منها جاء قبلها أمر بالتقوى أو الطاعة: المائدة 9، المجادلة 13، الحشر 18.","b":"«خبيرٌ» قُدِّمَ في عمرانَ … والمائدهْ، والتوبةِ، النورِ معًا\nمجادلهْ، والحشرِ، والمنافقونْ … وغيرُها «بما تعملونَ» تُتَّبَعا","x":[]},{"id":"bs","t":"«بما تعملون بصير» أم «بصير بما تعملون»؟","v":[{"l":"بما تعملون بصير","p":["بما تعملون بصير","بما يعملون بصير"]},{"l":"بصير بما …","p":["بصير بما تعملون","بصير بما يعملون"]}],"r":"الأكثر تأخير «بصير» (15 موضعًا). وقُدّم «بصير» في أربعة: «والله بصير بما يعملون» في البقرة 95 وآل عمران 163 والمائدة 73 (كلها عن غائبين)، و«والله بصير بما تعملون» في الحجرات 18.","b":"قدِّمْ «بصيرٌ» في ثلاثٍ بالياءْ … بقرةٍ، عمرانَ، والمائدهْ\nوبالتاءِ في الحجراتِ، والباقي أتى … «بما تعملون بصيرٌ» واردهْ","x":[]},{"id":"ah","t":"«عليم حكيم» أم «حكيم عليم»؟","v":[{"l":"عليم حكيم","p":["عليم حكيم"]},{"l":"حكيم عليم","p":["حكيم عليم"]}],"r":"الأصل تقديم «عليم» (25 موضعًا). وقُدّم «حكيم عليم» في خمسة: الأنعام 84 و129 و140، الحجر 25، النمل 6؛ وكلها بعد «ربك» أو ضميره، أو «من لدن». ومع «ربك» جاء «عليم حكيم» في يوسف 6.","b":"«حكيمٌ عليمٌ» في الأنعامِ ثلاثُ … والحِجْرِ والنملِ، وغيرُها «عليمٌ» أوّلًا","x":["12:6"]},{"id":"qd","t":"«…على كل شيء قدير»: والله، إن الله، وهو، إنه، إنك","v":[{"l":"والله","k":"والله","p":["والله على كل شيء قدير"]},{"l":"إن الله","k":"ان الله","p":["ان الله على كل شيء قدير"]},{"l":"وهو","k":"وهو","p":["وهو على كل شيء قدير"]},{"l":"إنه","k":"انه","p":["انه على كل شيء قدير"]},{"l":"إنك","k":"انك","p":["انك على كل شيء قدير"]}],"r":"«إنك» في الدعاء: آل عمران 26، التحريم 8. «وهو» بعد ذكر المُلك أو إحياء الموتى (المائدة 122، الروم 49، الشورى 7، الحديد 2، التغابن 1، الملك 1) إلا هود 4. «إنه» بعد «لمحيي الموتى»: فصلت 38، الأحقاف 32. و«والله» تسعة: البقرة 283، آل عمران 29 و189، المائدة 19 و21 و42، الأنفال 41، التوبة 39، الحشر 6. والباقي «إن الله».","b":"«إنك» في الدعاءِ، «وهو» بعدَ المُلْكِ … أو بعدَ إحياءٍ، و«إنه» مع «لَمُحْيي»","x":["11:4"]},{"id":"fz","t":"«ذلك الفوز العظيم»: بالواو أم بدونها؟ و«هو» أم لا؟","v":[{"l":"ذلك الفوز","p":["ذلك الفوز العظيم"]},{"l":"وذلك الفوز","p":["وذلك الفوز العظيم"]},{"l":"ذلك هو الفوز","p":["ذلك هو الفوز العظيم"]},{"l":"وذلك هو الفوز","p":["وذلك هو الفوز العظيم"]}],"r":"بالواو في ثلاثة: النساء 13، التوبة 112، غافر 8. وبـ«هو» في ستة: التوبة 73 و112، يونس 64، غافر 8، الدخان 54، الحديد 12. فالتوبة 112 وغافر 8 فيهما الاثنان.","b":"بالواوِ: نساءٌ، وبيعُ توبةٍ، وغافرُ … وفيهما «هوَ»، ويونسٌ، دخانٌ، حديدُ، ورضوانُ","x":[]},{"id":"gf","t":"«وما الله بغافل…» / «وما ربك بغافل…»: تعملون أم يعملون؟","v":[{"l":"الله … تعملون","p":["وما الله بغافل عما تعملون"]},{"l":"الله … يعملون","p":["وما الله بغافل عما يعملون"]},{"l":"ربك … تعملون","p":["وما ربك بغافل عما تعملون"]},{"l":"ربك … يعملون","p":["وما ربك بغافل عما يعملون"]}],"r":"التاء مع الخطاب والياء مع الغائبين، بلا استثناء هنا. و«ربك» في ثلاثة: الأنعام 133 (يعملون)، هود 121 والنمل 95 (تعملون). والباقي «وما الله».","b":"خاطِبْ بتاءٍ، وغِبْ بياءٍ … و«ربُّكَ» في الأنعامِ، هودٍ، نملِ","x":[]},{"id":"th","t":"«تجري من تحتها الأنهار» أم «تجري تحتها»؟","v":[{"l":"من تحتها","p":["تجري من تحتها الانهار"]},{"l":"تحتها","p":["تجري تحتها الانهار"]}],"r":"كلها «من تحتها» (34 موضعًا) إلا التوبة 101: «وأعدّ لهم جنات تجري تحتها الأنهار».","b":"«من تحتِها» في الكلِّ إلا توبةً … في «وأعدَّ لهم»، فبلا «مِنْ» أتتْ","x":[]}];
let dhShow=new Set(), dhAllTxt=new Set();
let DNORM=null, dhCache=new Map(), dhOpen=null, dhNew=false, dhEdit=null, dhMark=null, dhOpenAll=false;
function dNorm(w){return normAr(String(w).replace(/ے/g,"ي"));}
function dIdx(){if(DNORM)return DNORM;DNORM=Q.t.map(sur=>sur.map(t=>ayaParts(t).words.map(dNorm)));return DNORM;}
function dhAll(){const H=new Set(state.dhh||[]);return DHB.filter(e=>!H.has(e.id)).map(e=>Object.assign({},e,state.dhn[e.id]||{})).concat(state.dhu.map(e=>Object.assign({mine:true},e)));}
function dhGet(id){return dhAll().find(e=>e.id===id);}
function dhExc(e){return state.dhx[e.id]||e.x||[];}
function dhOcc(e){const key=e.id+"|"+JSON.stringify(e.v);if(dhCache.has(key))return dhCache.get(key);
  const N=dIdx(); const res=[];
  e.v.forEach((v,vi)=>v.p.forEach(p=>{const seq=p.split(/\s+/).map(dNorm).filter(Boolean);if(!seq.length)return;
    for(let s=0;s<N.length;s++)for(let a=0;a<N[s].length;a++){const W=N[s][a];for(let i=0;i+seq.length<=W.length;i++){let ok=true;for(let j=0;j<seq.length;j++)if(W[i+j]!==seq[j]){ok=false;break;}if(ok)res.push({s:s+1,a:a+1,i,n:seq.length,v:vi});}}}));
  res.sort((x,y)=>y.n-x.n); const out=[];
  for(const r of res){if(out.some(o=>o.s===r.s&&o.a===r.a&&!(r.i+r.n<=o.i||o.i+o.n<=r.i)))continue;out.push(r);}
  out.sort((x,y)=>x.s-y.s||x.a-y.a||x.i-y.i); dhCache.set(key,out); return out;}
// which words of a place are hidden in the quiz: the key word(s) of its variant, or the whole phrase
function dhBlank(e,o){const v=e.v[o.v];const W=dIdx()[o.s-1][o.a-1];
  if(v.k){const K=v.k.split(/\s+/).map(dNorm);for(let i=o.i;i+K.length<=o.i+o.n;i++){if(K.every((k,j)=>W[i+j]===k))return [i,i+K.length-1];}}
  return [o.i,o.i+o.n-1];}
function dhDue(id){const d=state.dhs[id];return !!d&&(d.due||"")<=today();}
function dhDueIds(){return dhAll().filter(e=>dhDue(e.id)).map(e=>e.id);}
function placeTxt(o){return esc(SURAHS[o.s-1][0])+" "+o.a;}
function dhRuleHTML(e){const st=state.dhSt||"rb";
  const r=(st!=="b"&&e.r)?`<div class="dh-r">${esc(e.r)}</div>`:""; const b=(st!=="r"&&e.b)?`<div class="dh-b">${esc(e.b).replace(/\n/g,"<br>")}</div>`:"";
  return r+b||`<p class="help">لا قاعدة بعد. اكتبها من «✎ القاعدة».</p>`;}
function dhSectionHTML(){
  if(!Q) return "";
  const L=dhAll(); const st=state.dhSt||"rb"; const due=dhDueIds().length;
  const shown=dhOpenAll?L:L.slice(0,6);
  return `<div class="section-t" style="margin-top:6px">📐 ضوابط المتشابهات <span>برواية قالون · كل المواضع من نصّ التطبيق</span></div>
  <div class="card dh-card">
    <div class="dh-top"><span class="meta">أظهر:</span><div class="seg-ctl" role="group" aria-label="طريقة عرض الضابط">${[["r","القاعدة"],["b","النظم"],["rb","الاثنان"]].map(([k,n])=>`<button data-dhst="${k}" class="${st===k?"on":""}">${n}</button>`).join("")}</div>
      ${due?`<button class="btn sm" data-dhtrain="due">تدرّب على المستحق (${due})</button>`:""}</div>
    ${shown.map(e=>{const o=dhOcc(e);const open=dhOpen===e.id;const exc=new Set(dhExc(e));const ds=state.dhs[e.id];
      return `<div class="dh-e${open?" open":""}"><button class="dh-h" data-dhopen="${e.id}" aria-expanded="${open}"><span class="grow"><b>${esc(e.t)}</b><span class="meta" style="display:block">${e.v.map((v,i)=>esc(v.l)+" "+o.filter(x=>x.v===i).length).join(" · ")}${ds?" · "+(dhDue(e.id)?"مستحق اليوم":"المراجعة "+tkWhen(ds.due)):""}${e.mine?" · من وضعك":""}</span></span><span class="meta">${open?"▴":"▾"}</span></button>
      ${open?`<div class="dh-body">
        ${dhEdit===e.id?`<label class="meta">القاعدة<textarea id="dhR" rows="3">${esc(e.r||"")}</textarea></label><label class="meta">النظم<textarea id="dhB" rows="2">${esc(e.b||"")}</textarea></label>
          <div class="bar-acts"><button class="btn sm" data-dhsave="${e.id}">حفظ</button>${!e.mine&&state.dhn[e.id]?`<button class="linkbtn sm" data-dhreset="${e.id}">أرجع قاعدة التطبيق</button>`:""}<button class="linkbtn sm" data-dhedit="">إلغاء</button></div>`
        :dhRuleHTML(e)+(e.mine?"":`<p class="src">قاعدة استنتجها التطبيق من نصّ رواية قالون، والنظم مقترح. راجعهما وعدّلهما كما ترى.</p>`)}
        ${e.v.map((v,i)=>{const L2=o.filter(x=>x.v===i);return `<div class="dh-v"><div class="dh-vl">${esc(v.l)} <span class="meta">(${L2.length})</span></div><div class="dh-pl">${L2.map(x=>{const k=x.s+":"+x.a;const ex=exc.has(k);return `<button class="dh-p${ex?" ex":""}${dhShow.has(e.id+"|"+k+"|"+x.i)||dhAllTxt.has(e.id+"|"+i)?" on":""}" ${dhMark===e.id?`data-dhx="${e.id}|${k}"`:`data-dhsh="${e.id}|${k}|${x.i}"`} title="${ex?"مخالف للقاعدة":""}">${ex?"⚠️ ":""}${placeTxt(x)}</button>`;}).join("")||`<span class="meta">لا مواضع</span>`}</div>
          ${L2.length>1?`<button class="linkbtn sm" data-dhallt="${e.id}|${i}">${dhAllTxt.has(e.id+"|"+i)?"أخفِ النصوص":"اعرض نصوص الكل"}</button>`:""}
          ${L2.filter(x=>dhAllTxt.has(e.id+"|"+i)||dhShow.has(e.id+"|"+x.s+":"+x.a+"|"+x.i)).map(x=>dhAyaHTML(e,x,exc)).join("")}</div>`;}).join("")}
        ${dhMark===e.id?`<p class="help">اضغط على موضع لتعلّمه «مخالفًا للقاعدة» أو تزيل العلامة.</p>`:""}
        <div class="bar-acts"><button class="btn sm" data-dhtrain="${e.id}">🎯 تدرّب</button><button class="linkbtn sm" data-dhedit="${e.id}">✎ القاعدة</button><button class="linkbtn sm" data-dhmark="${dhMark===e.id?"":e.id}">${dhMark===e.id?"✓ انتهيت":"⚠️ علّم المخالفات"}</button><button class="linkbtn sm" data-dhdel="${e.id}" style="color:var(--red)">حذف</button></div>
      </div>`:""}</div>`;}).join("")}
    ${(state.dhh||[]).length?`<details class="dh-hid"><summary class="meta">ضوابط حذفتها (${state.dhh.length})</summary>${state.dhh.map(id=>{const e=DHB.find(x=>x.id===id);return e?`<div class="dh-hr"><span class="grow">${esc(e.t)}</span><button class="linkbtn sm" data-dhres="${id}">↩ استرجاع</button></div>`:"";}).join("")}</details>`:""}
    ${L.length>6?`<button class="linkbtn sm" data-dhall="1">${dhOpenAll?"أقل":"كل الضوابط ("+L.length+")"}</button>`:""}
    ${dhNew?`<div class="dh-new"><label class="meta">العنوان<input type="text" id="dhT" placeholder="مثلًا: غفور رحيم / رحيم غفور"></label>
      <label class="meta">الصيغ المتشابهة، كل صيغة في سطر<textarea id="dhV" rows="3" placeholder="والله بما تعملون خبير&#10;والله بما يعملون خبير"></textarea></label>
      <p class="help">يبحث التطبيق عن كل صيغة في نصّ قالون، ثم تكتب القاعدة التي تفرّق بينها.</p>
      <div class="bar-acts"><button class="btn sm" id="dhAdd">ابحث وأضف</button><button class="linkbtn sm" data-dhnew="0">إلغاء</button></div></div>`
     :`<button class="btn ghost tk-msnew" data-dhnew="1">＋ ضابط جديد</button>`}
  </div>`;}
// the ayah of a place, its phrase marked and the words that tell the variants apart in red (as in the linked groups)
function dhAyaHTML(e,o,exc){const W=ayaParts(Q.t[o.s-1][o.a-1]);const [b0,b1]=dhBlank(e,o);
  const t=W.words.map((w,i)=>i>=b0&&i<=b1?`<span class="dif">${esc(w)}</span>`:i>=o.i&&i<o.i+o.n?`<mark>${esc(w)}</mark>`:esc(w)).join(" ")+" "+esc(W.num);
  const k=o.s+":"+o.a;
  return `<div class="mt-it dh-aya"><div class="mt-h"><b class="dh-al">${placeTxt(o)}${exc.has(k)?` <span class="dh-exb">⚠️ مخالف للقاعدة</span>`:""}</b><span class="grow"></span><button class="linkbtn sm" data-goloc="${o.s}:${o.a}::">📖 في المصحف</button>${dhAllTxt.has(e.id+"|"+o.v)?"":`<button class="mt-x" data-dhsh="${e.id}|${k}|${o.i}" aria-label="إخفاء">✕</button>`}</div><div class="mq">${t}</div></div>`;}
// ---- training: places of one or more rules, the differing words blanked ----
function dhPicks(e,N){const o=dhOcc(e);const miss=(state.dhs[e.id]||{}).miss||{};
  const by=e.v.map((_,i)=>o.filter(x=>x.v===i).sort(()=>Math.random()-.5));
  const first=o.filter(x=>miss[x.s+":"+x.a]).sort((x,y)=>miss[y.s+":"+y.a]-miss[x.s+":"+x.a]);
  const out=first.slice(0,N); const has=x=>out.some(y=>y.s===x.s&&y.a===x.a&&y.i===x.i);
  let r=0; while(out.length<Math.min(N,o.length)){let added=false;for(const L of by){const x=L[r];if(x&&!has(x)&&out.length<N){out.push(x);added=true;}}if(!added&&by.every(L=>r>=L.length))break;r++;}
  return out.sort(()=>Math.random()-.5);}
function dhStart(ids){loadQ().then(()=>{mq={ids:ids.map(id=>"d:"+id),i:0,k:0,shown:false};setView("mquiz");}).catch(()=>toast("تعذّر تحميل المصحف"));}
function renderDQ(el,id){
  const e=dhGet(id); if(!e){mq.i++;mq.k=0;renderMQ();return;}
  if(!mq.dq||mq.did!==id){mq.dq=dhPicks(e,8);mq.did=id;mq.k=0;mq.err=0;mq.ans=null;}
  if(!mq.dq.length){mq.i++;mq.dq=null;renderMQ();return;}
  const fin=mq.k>=mq.dq.length;
  const head=`<button class="linkbtn" data-mqexit="1">→ إنهاء</button><h2 class="page-t">مراجعة المتشابهات</h2>
    <div class="meta" style="margin-bottom:8px">${mq.ids.length>1?`${mq.i+1} من ${mq.ids.length} · `:""}ضابط: ${esc(e.t)}</div>`;
  if(fin){const n=mq.dq.length,ok=n-mq.err;
    el.innerHTML=head+`<div class="card"><div class="name">أصبت ${ok} من ${n}</div>${mq.err?`<div style="margin-top:8px">${dhRuleHTML(e)}</div>`:""}<div class="row-btns"><button class="btn" id="dqNext">${mq.i+1<mq.ids.length?"التالي":"إنهاء"}</button></div></div>`;
    document.getElementById("dqNext").onclick=()=>{dhRate(e,mq.err,n);mq.i++;mq.dq=null;mq.k=0;mq.shown=false;renderMQ();window.scrollTo(0,0);};return;}
  const o=mq.dq[mq.k]; const W=ayaParts(Q.t[o.s-1][o.a-1]).words; const [b0,b1]=dhBlank(e,o);
  const x0=Math.max(0,o.i-10), x1=Math.min(W.length-1,o.i+o.n+3); const ans=mq.ans;
  const txt=W.slice(x0,x1+1).map((w,j)=>{const i=x0+j;if(i<b0||i>b1)return esc(w);if(ans===null)return i===b0?`<span class="q-gap">؟</span>`:"";return `<span class="${ans===o.v?"dq-ok":"dif"}">${esc(w)}</span>`;}).filter(Boolean).join(" ");
  el.innerHTML=head+`<div class="card"><div class="lbl" style="color:var(--muted)">سورة ${esc(SURAHS[o.s-1][0])}، الآية ${o.a} <span class="meta">· ${mq.k+1} من ${mq.dq.length}</span></div>
    ${mqOpt.prev?`<div class="mq-ctx"><span class="mq-k">قبلها</span>${mqPrev(o)}</div>`:""}
    <div class="mq-ctx"><span class="mq-k">الآية</span><div class="mp-txt">${x0>0?"… ":""}${txt}${x1<W.length-1?" …":""}</div></div>
    <div class="dq-ch">${e.v.map((v,i)=>`<button class="btn ${ans===null?"ghost":i===o.v?"ok":i===ans?"bad":"ghost"}" data-dqa="${i}" ${ans===null?"":"disabled"}>${esc(v.l)}</button>`).join("")}</div>
    ${ans!==null?`<p class="dq-res ${ans===o.v?"ok":"bad"}">${ans===o.v?"✓ صحيح":"✗ الصواب: «"+esc(e.v[o.v].l)+"»"}${dhExc(e).includes(o.s+":"+o.a)?" · هذا الموضع مخالف للقاعدة":""}</p>${ans!==o.v?`<div style="margin-top:6px">${dhRuleHTML(e)}</div>`:""}<div class="row-btns"><button class="btn" id="dqGo">التالي</button></div>`:""}
  </div>`;
  el.querySelectorAll("[data-dqa]").forEach(b=>b.onclick=()=>{const i=+b.dataset.dqa;mq.ans=i;if(i!==o.v){mq.err++;const d=state.dhs[e.id]||(state.dhs[e.id]={lv:0,due:today(),miss:{}});d.miss[o.s+":"+o.a]=(d.miss[o.s+":"+o.a]||0)+1;save();}
    else{const d=state.dhs[e.id];if(d&&d.miss[o.s+":"+o.a]){d.miss[o.s+":"+o.a]--;if(!d.miss[o.s+":"+o.a])delete d.miss[o.s+":"+o.a];save();}}renderMQ();});
  const g=document.getElementById("dqGo"); if(g) g.onclick=()=>{mq.k++;mq.ans=null;renderMQ();window.scrollTo(0,0);};
}
function dhRate(e,err,n){const t=today();const d=state.dhs[e.id]||(state.dhs[e.id]={lv:0,due:t,miss:{}});const lv=d.lv||0;
  if(!err){d.lv=Math.min(lv+1,INTERVALS.length-1);d.due=addDays(t,INTERVALS[d.lv]);}
  else if(err===1&&n>=4){d.due=addDays(t,Math.max(1,Math.round(INTERVALS[Math.min(lv,INTERVALS.length-1)]/2)));}
  else{d.lv=0;d.due=addDays(t,1);}
  state.mlog=state.mlog||{};state.mlog[t]=(state.mlog[t]||0)+1;save();}
document.addEventListener("click",ev=>{const t=ev.target.closest&&ev.target.closest("[data-dhst],[data-dhopen],[data-dhtrain],[data-dhedit],[data-dhsave],[data-dhreset],[data-dhmark],[data-dhx],[data-dhdel],[data-dhnew],[data-dhall],[data-dhsh],[data-dhallt],[data-dhres],#dhAdd");if(!t)return;const d=t.dataset;
  if(d.dhst){state.dhSt=d.dhst;save();renderList();return;}
  if(d.dhopen){dhOpen=dhOpen===d.dhopen?null:d.dhopen;dhEdit=null;dhMark=null;renderList();return;}
  if(d.dhsh){dhShow.has(d.dhsh)?dhShow.delete(d.dhsh):dhShow.add(d.dhsh);renderList();return;}
  if(d.dhallt){dhAllTxt.has(d.dhallt)?dhAllTxt.delete(d.dhallt):dhAllTxt.add(d.dhallt);renderList();return;}
  if(d.dhall){dhOpenAll=!dhOpenAll;renderList();return;}
  if(d.dhtrain){dhStart(d.dhtrain==="due"?dhDueIds():[d.dhtrain]);return;}
  if(d.dhedit!==undefined){dhEdit=d.dhedit||null;renderList();return;}
  if(d.dhsave){const id=d.dhsave;const r=document.getElementById("dhR").value.trim().slice(0,1500),b=document.getElementById("dhB").value.trim().slice(0,800);
    const u=state.dhu.find(x=>x.id===id);if(u){u.r=r;u.b=b;}else state.dhn[id]={r,b};dhEdit=null;save();renderList();toast("حُفظت القاعدة");return;}
  if(d.dhreset){delete state.dhn[d.dhreset];dhEdit=null;save();renderList();toast("رجعت قاعدة التطبيق");return;}
  if(d.dhmark!==undefined){dhMark=d.dhmark||null;renderList();return;}
  if(d.dhx){const [id,k]=d.dhx.split("|");const e=dhGet(id);const L=new Set(dhExc(e));if(L.has(k))L.delete(k);else L.add(k);state.dhx[id]=[...L];save();renderList();return;}
  if(d.dhdel){if(t.dataset.confirm){const id=d.dhdel;const built=DHB.some(x=>x.id===id);
      if(built){state.dhh=[...new Set((state.dhh||[]).concat(id))];}else{state.dhu=state.dhu.filter(x=>x.id!==id);delete state.dhx[id];}
      delete state.dhs[id];dhOpen=null;save();renderList();toast(built?"حُذف الضابط، ويمكنك استرجاعه من «ضوابط حذفتها»":"حُذف الضابط");}
    else{t.dataset.confirm="1";t.textContent="حذف؟ اضغط مرة أخرى";setTimeout(()=>{if(t.isConnected){delete t.dataset.confirm;t.textContent="حذف";}},3000);}return;}
  if(d.dhres){state.dhh=(state.dhh||[]).filter(x=>x!==d.dhres);dhOpen=d.dhres;save();renderList();toast("رجع الضابط");return;}
  if(d.dhnew!==undefined){dhNew=d.dhnew==="1";renderList();return;}
  if(t.id==="dhAdd"){const title=document.getElementById("dhT").value.trim().slice(0,120);
    const lines=[...new Set(document.getElementById("dhV").value.split(/\n+/).map(x=>x.trim().replace(/\s+/g," ")).filter(Boolean))].slice(0,8);
    if(lines.length<2){toast("اكتب صيغتين على الأقل، كل صيغة في سطر");return;}
    const e={id:"u"+Date.now().toString(36),t:title||lines.join(" / "),v:lines.map(l=>({l,p:[l]})),r:"",b:""};
    const o=dhOcc(e);const none=e.v.filter((_,i)=>!o.some(x=>x.v===i)).map(v=>v.l);
    if(none.length===e.v.length){toast("لم أجد أيّ صيغة في نصّ قالون. تحقّق من الكتابة");return;}
    state.dhu.push(e);dhNew=false;dhOpen=e.id;dhEdit=e.id;save();renderList();
    toast(none.length?"لم أجد: «"+none.join("»، «")+"» في نصّ قالون":"وجدت "+o.length+" موضعًا. اكتب الآن القاعدة");return;}
});
