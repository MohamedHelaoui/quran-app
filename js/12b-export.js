// ---- Export the linked mutashabihat of a passage as a PDF (the print dialog: «Save as PDF») ----
// The page is drawn into #printArea; while printing, only it is shown (see @media print in style.css).
function mtGroupsIn(r){const A=tkAyat(r);const inR=new Set(A.map(([s,a])=>s+":"+a));const ord=new Map(A.map(([s,a],i)=>[s+":"+a,i]));
  const first=g=>Math.min(...g.items.filter(it=>inR.has(it.s+":"+it.a)).map(it=>ord.get(it.s+":"+it.a)));
  return {inR,groups:state.mutash.filter(g=>g.items.some(it=>inR.has(it.s+":"+it.a))).sort((x,y)=>first(x)-first(y))};}
function mtExport(title,sub,r){
  loadQ().then(()=>{
    const {inR,groups}=r?mtGroupsIn(r):{inR:new Set(),groups:mtSorted(state.mutash.slice())};
    if(!groups.length){toast("لا متشابهات مربوطة في "+title);return;}
    let el=document.getElementById("printArea"); if(!el){el=document.createElement("div");el.id="printArea";document.body.appendChild(el);}
    const d=new Date().toLocaleDateString("ar-u-nu-latn",{day:"numeric",month:"long",year:"numeric"});
    el.innerHTML=`<div class="pr-h"><div class="pr-t">متشابهات ${esc(title)}</div><p>${sub?esc(sub)+" · ":""}${groups.length===1?"مجموعة واحدة":groups.length+" مجموعات"} · ${d} · رواية قالون عن نافع</p></div>
      ${groups.map((g,i)=>{const its=r?g.items.slice().sort((x,y)=>(inR.has(y.s+":"+y.a)-inR.has(x.s+":"+x.a))||(x.s*1000+x.a)-(y.s*1000+y.a)):g.items;
        return `<section class="pr-g"><div class="pr-n">${i+1}</div>${its.map(it=>`<div class="pr-it"><div class="pr-l">${esc(SURAHS[it.s-1][0])} ${it.a}${r&&inR.has(it.s+":"+it.a)?` <span class="pr-here">في المقطع</span>`:""}</div><div class="pr-q">${diffHTML(it,g.items.filter(o=>o!==it))}</div></div>`).join("")}${g.note?`<div class="pr-note">📝 ${esc(g.note)}</div>`:""}</section>`;}).join("")}
      <div class="pr-f">الكلمات بالأحمر هي ما يختلف بين المواضع · «ثم» بداية الآية التي بعدها</div>`;
    const done=()=>{document.body.classList.remove("printing");window.removeEventListener("afterprint",done);};
    document.body.classList.add("printing"); window.addEventListener("afterprint",done);
    const go=()=>setTimeout(()=>{try{window.print();}catch(e){done();toast("تعذّر فتح نافذة الطباعة");}},60);
    (document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(go,go);
  }).catch(()=>toast("تعذّر تحميل المصحف"));
}
// the export card in the «المتشابهات» tab
let mxTy="q";
function mtExportHTML(){if(!state.mutash.length)return "";const T=mxTy;
  const hz=Array.from({length:60},(_,j)=>`<option value="${j+1}">الحزب ${j+1}</option>`).join("");
  return `<details class="card mx-card"><summary><b>⬇️ تصدير PDF</b> <span class="meta">متشابهاتك في جزء تختاره</span></summary>
    <div class="seg-ctl" role="group" aria-label="الجزء" style="display:flex;margin-top:10px">${[["q","ربع"],["h","حزب"],["s","سورة"],["p","صفحات"],["all","الكل"]].map(([k,n])=>`<button data-mxty="${k}" class="${T===k?"on":""}" style="flex:1">${n}</button>`).join("")}</div>
    ${T==="q"?`<div class="tk-row"><select id="mxH">${hz}</select><select id="mxQ">${[1,2,3,4].map(q=>`<option value="${q}">الربع ${q}</option>`).join("")}</select></div>`
     :T==="h"?`<div class="tk-row"><select id="mxH">${hz}</select></div>`
     :T==="s"?`<div class="tk-row"><select id="mxS">${surOpts(mtSur||2)}</select></div>`
     :T==="p"?`<div class="tk-row"><label class="meta">من صفحة <input type="number" id="mxP" min="1" max="604"></label><label class="meta">إلى <input type="number" id="mxP2" min="1" max="604" placeholder="اختياري"></label></div>`:""}
    <div class="tk-row"><button class="btn" id="mxGo">⬇️ صدّر PDF</button></div>
    <p class="help" style="margin-top:6px">تفتح نافذة الطباعة: اختر «حفظ كـ PDF».</p></details>`;}
function mtExportGo(){const g=id=>+document.getElementById(id).value;
  if(mxTy==="all") return mtExport("المصحف كاملًا","",null);
  if(mxTy==="q"){const h=g("mxH"),q=g("mxQ");const r=rubRange(h,q);return mtExport("الحزب "+h+" · الربع "+q,tkRangeTxt(r),r);}
  if(mxTy==="h"){const h=g("mxH");const a=rubRange(h,1),b=rubRange(h,4);const r={s:a.s,a:a.a,s2:b.s2,a2:b.a2};return mtExport("الحزب "+h,tkRangeTxt(r),r);}
  if(mxTy==="s"){const s=g("mxS");return mtExport("سورة "+SURAHS[s-1][0],"",{s,a:1,s2:s,a2:lastAya(s)});}
  const p=Math.round(g("mxP")),v=document.getElementById("mxP2").value,p2=v===""?p:Math.round(Number(v));
  if(!(p>=1&&p<=604&&p2>=1&&p2<=604)){toast("أدخل رقم صفحة بين 1 و604");return;}
  const a=Math.min(p,p2),b=Math.max(p,p2);
  loadQ().then(()=>{const f=PAGE_IDX[a][0],l=PAGE_IDX[b][PAGE_IDX[b].length-1];const r={s:f[0],a:f[1],s2:l[0],a2:l[1]};mtExport(a===b?"صفحة "+a:"الصفحات "+a+"–"+b,tkRangeTxt(r),r);});}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-mxty],#mxGo,#tkMsPdf");if(!t)return;
  if(t.id==="tkMsPdf"){const x=tkItem();if(x)mtExport(tkTitle(x),x.ty==="a"?"":tkRangeTxt(x),x);return;}
  if(t.id==="mxGo"){mtExportGo();return;}
  mxTy=t.dataset.mxty;const d=t.closest("details");renderList();const n=document.querySelector(".mx-card");if(n&&d)n.open=true;});
