// ---- متشابهات السورة مع نفسها: phrases that come back in the same surah with a small difference (computed from the Qalun text) ----
// Pairs of ayat of one surah sharing runs of 4 words (simAyat) and at least half of their words are grouped;
// each place shows its differences in red, its order in the surah, and can become one of your linked groups or a surah rule.
let ssSur=null, ssCache=new Map(), ssOpen=false;
const ORD=["الأولى","الثانية","الثالثة","الرابعة","الخامسة","السادسة","السابعة","الثامنة","التاسعة","العاشرة"];
function ssGroups(s){if(ssCache.has(s))return ssCache.get(s);
  const N=normIndex()[s-1]; const par=new Map(); const f=x=>{while(par.get(x)!==x){par.set(x,par.get(par.get(x)));x=par.get(x);}return x;};
  const add=x=>{if(!par.has(x))par.set(x,x);};
  for(let a=1;a<=N.length;a++){
    const near=simAyat(s,a).filter(o=>o.s===s).concat((typeof curAyat==="function"&&MT?curAyat(s,a):[]).filter(o=>o.s===s));
    for(const o of near){if(o.a===a)continue;const A=N[a-1].filter(Boolean),B=N[o.a-1].filter(Boolean);
      const m=lcsMatch(A,B).filter(Boolean).length; if(m<3||m/Math.min(A.length,B.length)<0.5)continue;
      add(a);add(o.a);par.set(f(a),f(o.a));}}
  const G=new Map();[...par.keys()].forEach(a=>{const r=f(a);if(!G.has(r))G.set(r,[]);G.get(r).push(a);});
  const out=[...G.values()].filter(g=>g.length>1&&g.length<=10).map(g=>g.sort((x,y)=>x-y)).sort((x,y)=>x[0]-y[0]);
  ssCache.set(s,out);return out;}
// the differing words of each ayah of a group: [from, to] (word indices), or null when the ayah is the same as the others
function ssDiff(s,g){const N=normIndex()[s-1];return g.map(a=>{const A=N[a-1];const ok=new Array(A.length).fill(false);
  g.forEach(b=>{if(b!==a)lcsMatch(A,N[b-1]).forEach((v,i)=>{if(v)ok[i]=true;});});
  const idx=A.map((w,i)=>w&&!ok[i]?i:-1).filter(i=>i>=0);return idx.length?[idx[0],idx[idx.length-1]]:null;});}
function ssHasRule(s,g){const k=g.join(",");return (state.dhu||[]).some(e=>e.sc===s&&e.oc&&[...new Set(e.oc.map(o=>o.a))].sort((x,y)=>x-y).join(",")===k);}
function ssSectionHTML(){if(!Q)return "";const s=ssSur||mtSur||2;
  const head=`<div class="section-t" style="margin-top:6px">🔁 متشابهات السورة مع نفسها <span>ما يتكرر في السورة نفسها بفرق يسير، من نصّ قالون</span></div>`;
  if(!ssOpen) return head+`<div class="card"><button class="btn ghost tk-msnew" data-ssopen="1" style="margin:0">اعرض متشابهات سورة…</button></div>`;
  const G=ssGroups(s);
  return head+`<div class="card dh-card">
    <div class="tk-row" style="margin-top:0"><select id="ssS" aria-label="السورة">${surOpts(s)}</select><button class="linkbtn sm" data-ssopen="0">إخفاء</button></div>
    <p class="meta" style="margin:8px 0 0">${G.length?(G.length===1?"مجموعة واحدة":G.length+" مجموعات")+" في سورة "+esc(SURAHS[s-1][0]):"لم أجد في سورة "+esc(SURAHS[s-1][0])+" آيات تتكرر بفرق يسير."}</p>
    ${G.map((g,gi)=>{const D=ssDiff(s,g);const its=g.map(a=>({s,a,w:null}));const linked=its.every(it=>{const x=groupOf(it);return x&&its.every(o=>x.items.some(y=>y.s===o.s&&y.a===o.a));});const ruled=ssHasRule(s,g);
      return `<div class="tk-msg"><div class="tk-msb bk">${g.length===2?"موضعان":g.length+" مواضع"}${D.some(x=>!x)?" · فيها آيات متطابقة":""}</div>
        ${g.map((a,i)=>`<div class="mt-it"><div class="mt-h"><b class="dh-al">${ORD[i]||"الموضع "+(i+1)} · ${a}</b><span class="grow"></span><button class="linkbtn sm" data-goloc="${s}:${a}::">📖</button></div><div class="mq">${diffHTML(its[i],its.filter((_,j)=>j!==i),{noNext:D.some(x=>x)})}</div></div>`).join("")}
        <div class="bar-acts">${linked?`<span class="meta">✓ في متشابهاتك</span>`:`<button class="btn sm ghost" data-sslink="${gi}">＋ لمتشابهاتي</button>`}${ruled?`<span class="meta">✓ لها ضابط</span>`:D.every(x=>x)?`<button class="btn sm" data-ssrule="${gi}">📐 اكتب لها ضابطًا</button>`:""}</div></div>`;}).join("")}
  </div>`;}
function ssMakeRule(s,g){const D=ssDiff(s,g);const N=normIndex()[s-1];
  const lab=(a,[x,y])=>plainAr(ayaParts(Q.t[s-1][a-1]).words.slice(x,y+1).join(" "));
  const v=[],oc=[];g.forEach((a,i)=>{const l=lab(a,D[i]);let vi=v.findIndex(z=>z.l===l);if(vi<0){vi=v.length;v.push({l,p:[]});}oc.push({a,i:D[i][0],n:D[i][1]-D[i][0]+1,v:vi});});
  if(v.length<2){toast("الفرق واحد في المواضع كلها، فلا يُبنى عليه ضابط");return;}
  const e={id:"u"+Date.now().toString(36),sc:s,q:"",t:SURAHS[s-1][0]+": "+v.map(x=>x.l).join(" / ").slice(0,100),v,oc,r:"",b:""};
  state.dhu.push(e);dhOpen=e.id;dhEdit=e.id;save();renderList();toast("أُضيف الضابط. اكتب القاعدة، وانظر «💡 اقتراحات الربط»");
  setTimeout(()=>{const el=document.querySelector(".dh-e.open");if(el)el.scrollIntoView({block:"start",behavior:"smooth"});},60);}
document.addEventListener("click",ev=>{const t=ev.target.closest&&ev.target.closest("[data-ssopen],[data-sslink],[data-ssrule]");if(!t)return;const d=t.dataset;const s=ssSur||mtSur||2;
  if(d.ssopen!==undefined){ssOpen=d.ssopen==="1";renderList();return;}
  const g=ssGroups(s)[Number(d.sslink??d.ssrule)];if(!g)return;
  if(d.sslink!==undefined){const its=g.map(a=>({s,a,w:null}));its.slice(1).forEach(o=>linkLocs(cleanLoc(its[0]),cleanLoc(o)));renderList();toast("أُضيفت إلى متشابهاتك");return;}
  ssMakeRule(s,g);});
document.addEventListener("change",e=>{if(e.target&&e.target.id==="ssS"){ssSur=+e.target.value;renderList();}});

// ---- 💡 linking suggestions for a rule (the way «مصحف التبيان» ties a variant to something easy to recall) ----
// a letter shared by the differing word and the name of the surah where it comes (and not in the names of the others);
// in one surah: a letter of the word shared with «أول» or «ثاني»; and where one variant has more words: is it in the longer surah?
// letters of a word: hamza in any seat counts as «ء»; a bare alif and the lam of «ال» are left out of the matching below
function lettersOf(w){return new Set(plainAr(w).replace(/^ال/,"").replace(/ٱ/g,"ا").replace(/[أإؤئآ]/g,"ء").replace(/ة/g,"ه").replace(/ى/g,"ي").replace(/[^\u0621-\u064A]/g,""));}
const QALQ=new Set(["ق","ط","ب","ج","د"]);
function surLetters(s){return lettersOf(SURAHS[s-1][0].replace(/^ال/,""));}
const LN={"ا":"الألف","ب":"الباء","ت":"التاء","ث":"الثاء","ج":"الجيم","ح":"الحاء","خ":"الخاء","د":"الدال","ذ":"الذال","ر":"الراء","ز":"الزاي","س":"السين","ش":"الشين","ص":"الصاد","ض":"الضاد","ط":"الطاء","ظ":"الظاء","ع":"العين","غ":"الغين","ف":"الفاء","ق":"القاف","ك":"الكاف","ل":"اللام","م":"الميم","ن":"النون","ه":"الهاء","و":"الواو","ي":"الياء","ء":"الهمزة","أ":"الهمزة","ئ":"الهمزة","ؤ":"الهمزة"};
function dhSuggest(e){const o=dhOcc(e);if(!o.length)return [];const out=[];
  // the words of each variant as they are in the mushaf (first place), and those not found in the other variants
  const txt=e.v.map((v,i)=>{const x=o.find(y=>y.v===i);return x?ayaParts(Q.t[x.s-1][x.a-1]).words.slice(x.i,x.i+x.n).map(plainAr):[];});
  const words=txt.map((own,i)=>{const other=new Set(txt.flatMap((u,j)=>j===i?[]:u.map(dNorm)));const d=own.filter(w=>!other.has(dNorm(w)));return d.length?d:own;});
  e.v.forEach((v,i)=>{const mine=o.filter(x=>x.v===i);if(!mine.length)return;const surs=[...new Set(mine.map(x=>x.s))];const others=[...new Set(o.filter(x=>x.v!==i).map(x=>x.s))].filter(s=>!surs.includes(s));
    // letter with the surah name (only when the variant comes in other surahs than its fellows)
    if(!e.sc&&surs.length<=3){const common=surs.map(surLetters).reduce((a,b)=>new Set([...a].filter(x=>b.has(x))));const oth=new Set(others.flatMap(s=>[...surLetters(s)]));
      const nm=surs.map(s=>SURAHS[s-1][0]).join("» و«");
      for(const w of words[i]){const L=[...lettersOf(w)].filter(c=>common.has(c)&&c!=="ا"&&c!=="ل");const best=L.filter(c=>!oth.has(c));const c=best[0]||L[0];
        if(c)out.push(`${LN[c]||c} في «${w}» ↔ ${LN[c]||c} في «${nm}»`+(best.length?(others.length?` (وليست في ${[...new Set(others.map(s=>SURAHS[s-1][0]))].join("، ")})`:""):` (وهي أيضًا في ${[...new Set(others.filter(s=>surLetters(s).has(c)).map(s=>SURAHS[s-1][0]))].join("، ")})`));
        const q=[...lettersOf(w)].find(c=>QALQ.has(c));const qs=[...common].find(c=>QALQ.has(c));
        if(q&&qs&&!c)out.push(`حرف القلقلة في «${w}» (${LN[q]}) ↔ حرف القلقلة في «${nm}» (${LN[qs]})`);}}
    // first / second in the same surah
    if(new Set(o.map(x=>x.s)).size===1&&mine.length===1&&o.length<=3){const k=o.indexOf(mine[0]);const tag=["أول","ثاني","ثالث"][k];
      const T={"أول":["و","ل"],"ثاني":["ث","ن","ي"],"ثالث":["ث","ل"]}[tag].filter(c=>!["أول","ثاني","ثالث"].filter(x=>x!==tag).some(x=>lettersOf(x).has(c)));
      for(const w of words[i]){const c=[...lettersOf(w)].find(c=>T.includes(c));if(c){out.push(`${LN[c]} في «${w}» ↔ ${LN[c]} في «${tag}»: هي ${["الأولى","الثانية","الثالثة"][k]} في السورة`);break;}}}});
  // the longer surah has the longer wording
  if(!e.sc&&e.v.length===2){const len=i=>Math.max(...o.filter(x=>x.v===i).map(x=>x.n),0);const [a,b]=[len(0),len(1)];
    if(a!==b){const lo=a>b?0:1;const S=i=>[...new Set(o.filter(x=>x.v===i).map(x=>x.s))];const ayat=s=>SURAHS[s-1][1];
      const ok=S(lo).every(s=>S(1-lo).every(t=>ayat(s)>ayat(t)));if(ok)out.push(`الصيغة الأطول «${plainAr(e.v[lo].l)}» في السورة الأطول (${S(lo).map(s=>SURAHS[s-1][0]).join("، ")})`);}}
  return [...new Set(out)].slice(0,8);}
function dhSuggestHTML(e){const L=dhSuggest(e);if(!L.length)return "";
  return `<details class="dh-sg"><summary class="meta">💡 اقتراحات الربط (${L.length})</summary>${L.map((x,i)=>`<div class="dh-sgi"><span class="grow">${esc(x)}</span><button class="linkbtn sm" data-dhsg="${e.id}|${i}">＋ إلى القاعدة</button></div>`).join("")}</details>`;}
document.addEventListener("click",ev=>{const t=ev.target.closest&&ev.target.closest("[data-dhsg]");if(!t)return;const [id,i]=t.dataset.dhsg.split("|");const e=dhGet(id);if(!e)return;const x=dhSuggest(e)[+i];if(!x)return;
  const r=(e.r?e.r+"\n":"")+"اربط: "+x;const u=state.dhu.find(z=>z.id===id);if(u)u.r=r;else state.dhn[id]=Object.assign({},state.dhn[id]||{},{r,b:e.b||""});save();renderList();toast("أُضيف إلى القاعدة");});
