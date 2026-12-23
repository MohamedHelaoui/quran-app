let Q=null, qLoading=null, PAGE_IDX=null, mPage=1, mHi=null, mMode=0, revealed=new Map(), revSeg=new Map(), mScroll=false, mUnit="aya", linkFrom=null, linkTo=null, selAnchor=null, noteEdit=false;
function loadQ(){
  if(Q) return Promise.resolve(Q);
  if(!qLoading) qLoading=fetch("qaloon.json").then(r=>{if(!r.ok)throw new Error("http");return r.json();}).then(d=>{
    Q=d; PAGE_IDX=Array.from({length:605},()=>[]);
    d.p.forEach((arr,si)=>arr.forEach((pg,ai)=>PAGE_IDX[pg].push([si+1,ai+1])));
    loadThemes();
    return d;
  }).catch(e=>{qLoading=null;throw e;});
  return qLoading;
}
// ---- Optional Hafs mushaf (huffaz mode only): for reading and review; mistakes, links and «مراجعتي» stay on the Qalun text ----
let RIW=(()=>{try{return localStorage.getItem("quran-riw")==="h"?"h":"q";}catch(e){return "q";}})(), QH=null, QHI=null, qhLoading=null;
function wantH(){return RIW==="h"&&HUF()&&!mTk;}
function isH(){return wantH()&&!!QH;}
function loadQH(){
  if(QH) return Promise.resolve(QH);
  if(!qhLoading) qhLoading=fetch("hafs.json").then(r=>{if(!r.ok)throw new Error("http");return r.json();}).then(d=>{
    QHI=Array.from({length:605},()=>[]); d.p.forEach((arr,si)=>arr.forEach((pg,ai)=>QHI[pg].push([si+1,ai+1])));
    d.h=d.q.map(L=>{const m=[];L.forEach((qa,i)=>{(m[qa-1]=m[qa-1]||[]).push(i+1);});return m;});   // Qalun ayah -> Hafs ayat
    QH=d; return d;
  }).catch(e=>{qhLoading=null;throw e;});
  return qhLoading;
}
function MD(){return isH()?QH:Q;}            // text of the mushaf being shown
function MPI(){return isH()?QHI:PAGE_IDX;}   // its page index
function h2q(sn,a){return QH.q[sn-1][a-1];}
function q2h(sn,a){const M=QH.h[sn-1];for(let k=a;k>=1;k--){const l=M[k-1];if(l)return k===a?l[0]:l[l.length-1];}return 1;}
// page of a Qalun location in the mushaf being shown
function pageOfQ(sn,a){return isH()?QH.p[sn-1][q2h(sn,a)-1]:Q.p[sn-1][a-1];}
function afterQ(){return loadQ().then(()=>wantH()?loadQH().catch(()=>{RIW="q";}):null);}
function setRiw(r){
  if(r===RIW) return;
  const L=MPI()&&MPI()[mPage]&&MPI()[mPage][0]; const qloc=L?(isH()?{s:L[0],a:h2q(L[0],L[1])}:{s:L[0],a:L[1]}):null;
  RIW=r; try{localStorage.setItem("quran-riw",r);}catch(e){}
  mSel=null;selAnchor=null;linkFrom=null;linkTo=null;mHi=null;tfOpen=false;mtOpen=false;clearRev();
  afterQ().then(()=>{if(qloc)mPage=pageOfQ(qloc.s,qloc.a);renderMushaf();mushafTop();toast(isH()?"مصحف حفص: للقراءة والمراجعة فقط":"مصحف قالون");});
}
// ---- Where Qalun differs from Hafs (huffaz mode, Qalun mushaf): a small dot on the word, both readings in the ayah panel ----
let QHD=null, qhdLoading=null, qhShow=(()=>{try{return localStorage.getItem("quran-qh")!=="0";}catch(e){return true;}})();
function qhOn(){return qhShow&&HUF()&&!isH();}
function qhLoad(){
  if(QHD||qhdLoading) return;
  qhdLoading=fetch("qh.json").then(r=>{if(!r.ok)throw new Error("http");return r.json();}).then(d=>{
    QHD=new Map(); for(const e of d.d){const k=e[0]+":"+e[1];if(!QHD.has(k))QHD.set(k,[]);QHD.get(k).push(e);}
    if(view==="mushaf")renderMushaf();
  }).catch(()=>{qhdLoading=null;});
}
function qhAt(sn,a){if(!qhOn())return [];if(!QHD){qhLoad();return [];}return QHD.get(sn+":"+a)||[];}
const QH_KIND={"حركة الإعراب":"اختلاف في حركة آخر الكلمة (رفع أو نصب أو جر)، والحروف واحدة: قالون يقرؤها بحركة وحفص بأخرى.","فرش الحروف":"اختلاف في حروف الكلمة أو حركاتها.","الهمز":"اختلاف في الهمز: تحقيقه أو تسهيله أو إبداله أو حذفه، أو إدخال ألف بين الهمزتين.","إسكان الهاء وضمّها":"قالون يسكّن الهاء بعد الواو والفاء واللام (وَهْوَ، فَهْيَ)، وحفص يحرّكها.","ياء الإضافة":"اختلاف في فتح ياء الإضافة وإسكانها."};
function qhBoxHTML(L){
  const es=qhAt(L.s,L.a).filter(e=>L.w===null||(e[2]<=(L.we??L.w)&&e[3]>=L.w)); if(!es.length) return "";
  const W=ayaParts(Q.t[L.s-1][L.a-1]).words;
  return `<div class="qh-box"><div class="qh-t">الخلاف مع رواية حفص${L.w===null&&es.length>1?" ("+es.length+")":""}</div>${es.map(e=>`<div class="qh-it">
    <div class="qh-row"><span class="qh-l">قالون</span><span class="qh-q">${esc(W.slice(e[2],e[3]+1).join(" "))}</span></div>
    <div class="qh-row"><span class="qh-l">حفص</span><span class="qh-h">${esc(e[4])}</span></div>
    <div class="qh-k"><b>${esc(e[5])}</b> · ${esc(QH_KIND[e[5]]||"")}</div></div>`).join("")}
    <p class="help" style="margin:4px 0 0">مقارنة آلية بين نصَّي مجمع الملك فهد للروايتين.</p></div>`;
}
const MORE_V=["more","khatma","adhkar","maps","week","qada","tasmi"];
function setView(v){const changed=view!==v;if(v!=="tasmi"&&ts){tsStop(true);ts=null;}if(v!=="mushaf"){mTk=null;mTkBack=null;}view=v;document.body.classList.toggle("m-read",v==="mushaf"&&mRead&&!mTk);if(v!=="mushaf")document.body.classList.remove("m-spread");document.querySelectorAll(".tabbar button").forEach(x=>x.classList.toggle("on",x.dataset.v===v||(x.dataset.v==="more"&&MORE_V.includes(v))));document.querySelectorAll(".icon-btn[data-go=settings]").forEach(x=>x.classList.toggle("on",v==="settings"));render();if(changed)window.scrollTo(0,0);}
function openMushaf(sn,from,to){
  afterQ().then(()=>{mPage=pageOfQ(sn,from);mHi=isH()?{s:sn,from:q2h(sn,from),to:q2h(sn,to)}:{s:sn,from,to};clearRev();mScroll=true;setView("mushaf");window.scrollTo(0,0);})
  .catch(()=>toast("تعذّر تحميل المصحف"));
}
function goLoc(loc){tkPause();afterQ().then(()=>{mPage=pageOfQ(loc.s,loc.a);mHi=null;mSel=isH()?{s:loc.s,a:q2h(loc.s,loc.a),w:null}:loc;noteEdit=false;clearRev();mScroll=true;setView("mushaf");}).catch(()=>toast("تعذّر تحميل المصحف"));}
function goPage(pg){pg=Math.min(604,Math.max(1,Math.round(Number(pg)||1)));if(pg!==mPage){mPage=pg;clearRev();mSel=null;selAnchor=null;}renderMushaf();}
function clearRev(){revealed.clear();revSeg.clear();}
// Review-only mode + hide view: an ayah is revealed one phrase at a time, each phrase ending at a waqf sign (U+06D6) or at the end of the ayah
function segMode(){return mMode===2;}
function waqfSegs(sn,a){const words=ayaParts(MD().t[sn-1][a-1]).words;const out=[];let st=0;const re=isH()?/[\u06D6\u06D7\u06D8\u06DA]/:/\u06D6/;words.forEach((w,i)=>{if(re.test(w)||i===words.length-1){out.push([st,i]);st=i+1;}});return out;}
function segTap(sn,a,w){
  const k=sn+":"+a; const sa=waqfSegs(sn,a); let set=revSeg.get(k); if(!set){set=new Set();revSeg.set(k,set);}
  const idx=w===null?-1:sa.findIndex(([x,y])=>w>=x&&w<=y);
  if(idx>=0&&set.has(idx)) set.delete(idx);                       // a visible phrase: hide it again
  else {const nx=sa.findIndex((_,i)=>!set.has(i)); if(nx>=0) set.add(nx);}  // otherwise: show the next phrase
  renderMushaf();
}
// reading view + hide mode: ▼ shows the next phrase of the page, ▲ hides the last shown one (works across ayat)
function stepPhrase(dir){
  if(!segMode()||!Q) return;
  const order=spreadPages().flatMap(pg=>MPI()[pg]); let target=null;
  if(dir>0){
    for(const [sn,a] of order){const n=waqfSegs(sn,a).length,set=revSeg.get(sn+":"+a);if(!set||set.size<n){target={sn,a};break;}}
    if(!target){ if(spreadPages().slice(-1)[0]<604){goPage(spreadPages()[0]+pgStep());} return; }
    const sa=waqfSegs(target.sn,target.a); let set=revSeg.get(target.sn+":"+target.a); if(!set){set=new Set();revSeg.set(target.sn+":"+target.a,set);}
    const nx=sa.findIndex((_,i)=>!set.has(i)); if(nx>=0) set.add(nx);
  } else {
    for(let i=order.length-1;i>=0;i--){const [sn,a]=order[i],set=revSeg.get(sn+":"+a);if(set&&set.size){target={sn,a};break;}}
    if(!target) return;
    const set=revSeg.get(target.sn+":"+target.a); set.delete(Math.max(...set)); 
  }
  renderMushaf();
  const sp=document.querySelectorAll('.aya[data-aya="'+target.sn+':'+target.a+'"]'); const e=sp[sp.length-1];
  if(e){const r=e.getBoundingClientRect(); if(r.bottom>window.innerHeight-70||r.top<0) e.scrollIntoView({block:"center"});}
}
// long press on a word: show its phrase and select the word (panel: error, similar places)
function lpSelect(sn,a,w){
  const k=sn+":"+a; const sa=waqfSegs(sn,a); let set=revSeg.get(k); if(!set){set=new Set();revSeg.set(k,set);}
  const idx=sa.findIndex(([x,y])=>w>=x&&w<=y); if(idx>=0) set.add(idx);
  const cur=mSel; let n;
  if(cur&&cur.s===sn&&cur.a===a&&cur.w!==null&&selAnchor!==null){
    if(w===selAnchor&&(cur.we??cur.w)===cur.w) n=null;
    else if(w===selAnchor) n={s:sn,a,w};
    else {const lo=Math.min(selAnchor,w),hi=Math.max(selAnchor,w); n={s:sn,a,w:lo,we:hi};}
  } else {selAnchor=w; n={s:sn,a,w};}
  mSel=n; if(!n) selAnchor=null; noteEdit=false; sugAll=false; renderMushaf();
}
let lpT=null,lpX=0,lpY=0,suppressClick=false;
document.addEventListener("pointerdown",e=>{
  if(!segMode()||linkFrom||!e.target.closest) return;
  const w=e.target.closest("[data-w]"), ay=e.target.closest("[data-aya]"); if(!w||!ay) return;
  lpX=e.clientX; lpY=e.clientY; clearTimeout(lpT);
  const [sn,a]=ay.dataset.aya.split(":").map(Number), wi=Number(w.dataset.w);
  lpT=setTimeout(()=>{lpT=null;suppressClick=true;try{navigator.vibrate&&navigator.vibrate(15);}catch(_){}lpSelect(sn,a,wi);},450);
});
document.addEventListener("pointermove",e=>{if(lpT&&Math.hypot(e.clientX-lpX,e.clientY-lpY)>10){clearTimeout(lpT);lpT=null;}});
["pointerup","pointercancel"].forEach(ev=>document.addEventListener(ev,()=>{clearTimeout(lpT);lpT=null;if(suppressClick)setTimeout(()=>{suppressClick=false;},400);}));
document.addEventListener("scroll",()=>{clearTimeout(lpT);lpT=null;},true);
document.addEventListener("contextmenu",e=>{if(e.target.closest&&e.target.closest(".seg-mode"))e.preventDefault();});
// swipe on the page to turn it, like a printed mushaf: drag to the right = next page, to the left = previous
let swX=null,swY=0,swT=0;
document.addEventListener("touchstart",e=>{
  if(view!=="mushaf"||mTk||e.touches.length!==1||!e.target.closest||!e.target.closest(".mushaf")){swX=null;return;}
  swX=e.touches[0].clientX; swY=e.touches[0].clientY; swT=Date.now();
},{passive:true});
document.addEventListener("touchend",e=>{
  if(swX===null) return; const t=e.changedTouches[0]; const dx=t.clientX-swX, dy=t.clientY-swY; swX=null;
  if(Date.now()-swT>700||Math.abs(dx)<60||Math.abs(dx)<1.8*Math.abs(dy)) return;
  const to=dx>0?spreadPages()[0]+pgStep():spreadPages()[0]-pgStep(); if(to<1||to>604) return;
  clearTimeout(lpT); lpT=null; suppressClick=true; setTimeout(()=>{suppressClick=false;},400);
  goPage(to); mushafTop();
  const m=document.querySelector("#v-mushaf .mushaf"); if(m){m.classList.add(dx>0?"pg-in-l":"pg-in-r");}
},{passive:true});
// ayah numbers are shown with ordinary digits (1 2 3) inside a drawn circle
let numLat=(()=>{try{return localStorage.getItem("quran-num")!=="a";}catch(e){return true;}})();
function latNum(n){return n.replace(/[\u0660-\u0669]/g,d=>String(d.charCodeAt(0)-1632)).replace(/\u00a0/g,"");}
function ayaParts(txt){const m=txt.match(/^([\s\S]*?)(\u00a0[\u0660-\u0669]+)$/);const body=m?m[1]:txt;return {words:body.split(" "),num:m?m[2]:""};}
// how many words of an ayah are shown in the current mode
function shownWords(sn,a,len){const k=sn+":"+a;if(revealed.has(k))return Math.min(len,revealed.get(k));return mMode===2?0:mMode===1?1:len;}
function ayaHTML(sn,a){
  const H=isH(); const {words,num}=ayaParts(MD().t[sn-1][a-1]); const shown=shownWords(sn,a,words.length);
  const SG=segMode(); let vis=null; if(SG){const sa=waqfSegs(sn,a),rs=revSeg.get(sn+":"+a)||new Set();vis=new Array(words.length).fill(false);sa.forEach(([x,y],j)=>{if(rs.has(j))for(let i=x;i<=y;i++)vis[i]=true;});}
  const DQ=H?[]:qhAt(sn,a); const m=H?null:state.mistakes[sn+":"+a]; const ms=H?{aya:false,words:new Set()}:mshOnAya(sn,a); const hiding=SG?vis.some(v=>!v):shown<words.length;
  const ws=words.map((w,i)=>{const cls=["w"];if(SG?!vis[i]:i>=shown)cls.push("hw");else{if(m&&m.w[i])cls.push(m.w[i]>=3?"werr2":"werr");if(ms.words.has(i))cls.push("wmsh");if(DQ.length&&DQ.some(e=>i>=e[2]&&i<=e[3]))cls.push("wqh");const inR=(l)=>l&&l.s===sn&&l.a===a&&l.w!==null&&i>=l.w&&i<=(l.we??l.w);if(inR(mSel))cls.push("wsel");if(inR(linkFrom))cls.push("wlink");if(inR(linkTo))cls.push("wsel");}
    return `<span class="${cls.join(" ")}" data-w="${i}">${esc(w)}</span>`;});
  const hasM=ms.aya||ms.words.size;
  const tail=`<span class="anum" data-anum="1">${numLat?`\u00a0<span class="ao">${esc(latNum(num))}</span>`:esc(num)}</span>`+(hasM?`<button class="msh-mark" data-mshaya="${sn}:${a}" aria-label="متشابهات هذه الآية">≈</button>`:"");
  const parts=ws.slice(); parts[parts.length-1]+=tail;   // word by word, for the 15-line page
  return {html:ws.join(" ")+tail,parts,hiding};
}
function firstWordHTML(txt){
  const m=txt.match(/^([\s\S]*?)(\u00a0[\u0660-\u0669]+)$/); const body=m?m[1]:txt, num=m?m[2]:"";
  const i=body.indexOf(" "); if(i<0) return esc(txt);
  return esc(body.slice(0,i))+`<span class="hidw"> ${esc(body.slice(i+1))}</span>`+esc(num);
}
// "full page" view: the font is sized so the whole page fits on the screen above the tab bar, no scrolling.
// The size is kept per page and screen size, so tapping or revealing words never changes it (hidden words keep their space).
let mFit=(()=>{try{return localStorage.getItem("quran-fit")!=="0";}catch(e){return true;}})();
// reading view: only the page (and its topics) on the screen, everything else hidden; full-page fit is always on there
let mRead=(()=>{try{return localStorage.getItem("quran-read")==="1";}catch(e){return false;}})();
// a phone on its side is too short for a whole page: there the page keeps its normal size and scrolls
function lowLand(){return window.innerWidth>window.innerHeight&&window.innerHeight<560;}
function fitOn(){return (mFit||mRead)&&!lowLand()&&!mTk;}
// two pages side by side, like an open mushaf, on a wide screen (tablet or computer held sideways); a phone on its side keeps one page
function isSpread(){return !mTk&&window.innerWidth>window.innerHeight&&window.innerWidth>=900&&window.innerHeight>=560;}
function spreadPages(){if(!isSpread())return [mPage];const r=mPage%2?mPage:mPage-1;return r+1<=604?[r,r+1]:[r];}
function pgStep(){return isSpread()?2:1;}
function fitKey(){return [RIW,(typeof on15==="function"&&on15())?15:0,mRead?1:0,spreadPages().join("-"),window.innerWidth,window.innerHeight,thOn?1:0,document.fonts&&document.fonts.status].join("|");}
function setRead(on){mRead=on;try{localStorage.setItem("quran-read",on?"1":"0");}catch(e){}renderMushaf();mushafTop();}
const fitCache=new Map();
function fitAvail(){const tb=document.querySelector(".tabbar");const r=tb&&tb.getBoundingClientRect();return window.innerHeight-(r&&r.width>window.innerWidth/2?r.height:0)-10;}
function fitMushaf(){
  const card=document.querySelector("#v-mushaf .m-box"); if(!card) return;
  if(card.classList.contains("mushaf")) card.classList.toggle("fit",fitOn());
  const L15c=[...document.querySelectorAll("#v-mushaf .m15")];
  if(!fitOn()&&!L15c.length){card.style.removeProperty("--mfs");return;}
  const key=fitKey();
  let fs=fitCache.get(key);
  let wf=40;
  if(fs===undefined&&L15c.length){
    // largest size at which every line still fits across the page
    card.style.setProperty("--mfs","20px");
    for(const c of L15c){c.classList.add("msr");const box=c.querySelector(".m15-lines");const cw=box.clientWidth;
      let mx=1;c.querySelectorAll(".m15-lines .ln").forEach(l=>{mx=Math.max(mx,l.getBoundingClientRect().width);});
      c.classList.remove("msr"); wf=Math.min(wf,Math.floor(20*cw/mx*0.985*2)/2);}
    if(!fitOn()) fs=wf;
  }
  if(fs===undefined){
    const lg=document.querySelector("#v-mushaf .th-leg");
    const avail=fitAvail()-(lg?Math.max(0,card.getBoundingClientRect().top-lg.getBoundingClientRect().top):0); let lo=13,hi=Math.min(40,Math.max(24,Math.round(window.innerWidth/(isSpread()?28:14))));
    if(L15c.length){hi=wf;lo=Math.min(lo,wf);}
    const fits=v=>{card.style.setProperty("--mfs",v+"px");return card.getBoundingClientRect().height<=avail;};
    if(fits(hi)) fs=hi; else { while(hi-lo>0.5){const mid=(lo+hi)/2; if(fits(mid)) lo=mid; else hi=mid;} fs=Math.floor(lo*2)/2; }
    fitCache.set(key,fs);
  }
  card.style.setProperty("--mfs",fs+"px");
}
// after turning a page: in full-page view bring the page itself to the top of the screen
function mushafTop(){if(!fitOn()){window.scrollTo(0,0);return;}const c=document.querySelector("#v-mushaf .th-leg")||document.querySelector("#v-mushaf .mushaf");if(c)window.scrollTo(0,Math.max(0,c.getBoundingClientRect().top+window.scrollY-6));}
let lastSpread=isSpread(), lastLow=lowLand();
window.addEventListener("resize",()=>{if(view!=="mushaf")return;if(isSpread()!==lastSpread||lowLand()!==lastLow){lastLow=lowLand();renderMushaf();mushafTop();}else if(fitOn())fitMushaf();});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(view==="mushaf"&&fitOn())fitMushaf();});
let mToolsOpen=false;
function renderMushaf(){
  const el=document.getElementById("v-mushaf"); const keepY=window.scrollY;
  if(mTk&&tkLw&&Q){document.body.classList.remove("m-read");renderLawh(el);return;}
  document.body.classList.toggle("m-read",mRead&&view==="mushaf"&&!mTk);
  if(!Q){
    el.innerHTML=`<div class="card empty"><p class="meta">جارٍ تحميل المصحف…</p></div>`;
    loadQ().then(()=>{if(view==="mushaf")renderMushaf();}).catch(()=>{el.innerHTML=`<div class="card empty"><p class="meta">تعذّر تحميل المصحف. أعد المحاولة لاحقًا.</p><div class="row-btns"><button class="btn" id="mRetry">إعادة المحاولة</button></div></div>`;document.getElementById("mRetry").onclick=renderMushaf;});
    return;
  }
  if(wantH()&&!QH){
    el.innerHTML=`<div class="card empty"><p class="meta">جارٍ تحميل مصحف حفص…</p></div>`;
    loadQH().then(()=>{if(view==="mushaf")renderMushaf();}).catch(()=>{RIW="q";toast("تعذّر تحميل مصحف حفص");if(view==="mushaf")renderMushaf();});
    return;
  }
  const H=isH(); const qa=(sn,a)=>H?h2q(sn,a):a;
  const SP=spreadPages(), spread=SP.length>1; lastSpread=isSpread();
  document.body.classList.toggle("m-spread",lastSpread);
  const list=mTk?tkList():SP.flatMap(pg=>MPI()[pg]); const first=mTk?list[0]:MPI()[SP[0]][0];
  if(mTk&&!list.length){tkExit();return;}
  const thOnNow=!!(THM&&thOn);
  const AC=new Map(); const ayaC=(sn,a)=>{const k=sn+":"+a;if(!AC.has(k))AC.set(k,ayaHTML(sn,a));return AC.get(k);};
  const ayaCls=(sn,a,A)=>{const inHi=mHi&&mHi.s===sn&&a>=mHi.from&&a<=mHi.to; const wa=H?0:((state.mistakes[sn+":"+a]||{}).wa||0); const msA=H?false:mshOnAya(sn,a).aya;
    const isSel=(mSel&&mSel.s===sn&&mSel.a===a&&mSel.w===null)||(linkTo&&linkTo.s===sn&&linkTo.a===a&&linkTo.w===null); const isLink=linkFrom&&linkFrom.s===sn&&linkFrom.a===a&&linkFrom.w===null;
    return `${inHi?" hi":""}${A.hiding?" hiding":""}${!A.hiding&&wa?" err":""}${!A.hiding&&wa>=3?" err2":""}${!A.hiding&&msA?" amsh":""}${isSel?" sel":""}${isLink?" alink":""}`;};
  const thKey=(sn,a)=>{if(!thOnNow)return -1;const tq=sn+":"+qa(sn,a);return THM.at.has(tq)?THM.at.get(tq):-1;};
  const L15on=on15();
  const pageBody=(plist,pg)=>L15on?page15HTML(pg,ayaC,ayaCls,thKey):(()=>{
  let body="", curTh=-1, prevA=null;
  const thClose=()=>{if(curTh>=0){body+=`</span>`;curTh=-1;}};
  for(const [sn,a] of plist){
    if(a===1){ thClose(); body+=`</div><div class="s-head">سورة ${SURAHS[sn-1][0]}</div>${sn!==9&&!(H&&sn===1)?`<div class="basmala">${MD().b}</div>`:""}<div class="m-text">`; }
    if(mTk&&tkFocus&&prevA&&a!==1&&!(prevA[0]===sn&&prevA[1]===a-1)){thClose();body+=`</div><div class="tk-gap" aria-hidden="true">· · ·</div><div class="m-text">`;} prevA=[sn,a];
    const tq=sn+":"+qa(sn,a); const tk=thOnNow?(THM.at.has(tq)?THM.at.get(tq):-1):-1;
    if(tk!==curTh){thClose();if(tk>=0){body+=`<span class="thsec" data-th="${tk%8}">`;curTh=tk;}}
    const A=ayaC(sn,a);
    body+=`<span class="aya${ayaCls(sn,a,A)}" data-aya="${sn}:${a}">${A.html}</span> `;
  }
  thClose();
  return (`<div class="m-text">`+body+`</div>`).replace(/<div class="m-text"><\/div>/g,"");
  })();
  let thLeg="";
  if(thOnNow){const seen=new Set(),multi=new Set(list.map(x=>x[0])).size>1;
    for(const [sn,a] of list){const k=THM.at.get(sn+":"+qa(sn,a));if(k===undefined||seen.has(k))continue;seen.add(k);const c=THM.secs[k];
      const f=H?q2h(c.s,c.from):c.from, t=H?Math.max(f,(QH.h[c.s-1][c.to-1]||[q2h(c.s,c.to)]).slice(-1)[0]):c.to;
      thLeg+=`<span class="th-chip" data-th="${k%8}">${multi?esc(SURAHS[c.s-1][0])+" · ":""}${c.t?`<span dir="auto">${esc(c.t)}</span>`:"آيات"}<i dir="ltr">${f===t?f:f+"–"+t}</i></span>`;}
    if(thLeg)thLeg=`<div class="th-leg${fitOn()?" one":""}" aria-label="موضوعات الصفحة">${thLeg}</div>`;}
  const cls=`mushaf${segMode()?" seg-mode":""}${H?" hafs":""}${fitOn()?" fit":""}${L15on?" m15":""}`;
  const fsSt=fitOn()&&fitCache.has(fitKey())?` style="--mfs:${fitCache.get(fitKey())}px"`:"";
  const foot=`<div class="m-foot"><button class="btn ghost" id="mPrev" ${SP[0]<=1?"disabled":""}>→ السابقة</button><span>${SP.join(" – ")}</span><button class="btn ghost" id="mNext" ${SP[SP.length-1]>=604?"disabled":""}>التالية ←</button></div>`;
  const pagesHTML=mTk?`<div class="${cls} m-box tk-box">${list[0]&&list[0][1]>1?`<div class="s-head">سورة ${SURAHS[list[0][0]-1][0]}</div>`:""}${L15on?tkPagesHTML(list,ayaC,ayaCls,thKey):pageBody(list,0)}</div>${tkMutHTML()}${tkTafsirHTML()}`:spread
    ?`<div class="m-box m-spreadbox"${fsSt}><div class="spread">${SP.map(pg=>`<div class="${cls}">${pageBody(MPI()[pg],pg)}<div class="m-pn">${pg}</div></div>`).join("")}</div>${foot}</div>`
    :`<div class="${cls} m-box"${fsSt}>${pageBody(list,SP[0])}
      ${foot}
    </div>`;
  const opts=SURAHS.map((x,i)=>`<option value="${i+1}" ${first&&first[0]===i+1?"selected":""}>${i+1}. ${x[0]}</option>`).join("");
  el.innerHTML=(mTk?tkTopHTML():`<div class="m-bar">
      <div class="m-pick"><select id="mSura" aria-label="السورة">${opts}</select><label class="m-pgl">ص <input type="number" id="mPg" min="1" max="604" value="${mPage}" aria-label="الصفحة"></label></div>
      <button class="m-ib ${mSearch.open?"on":""}" id="mSrchBtn" aria-label="بحث في المصحف" title="بحث"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg></button>
      <button class="m-ib ${mToolsOpen?"on":""}" id="mToolsBtn" aria-label="أدوات المصحف" aria-expanded="${mToolsOpen}" title="أدوات المصحف"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg></button>
      <div class="seg-ctl m-modes" role="group" aria-label="طريقة العرض">${["عرض","أول كلمة","إخفاء"].map((x,i)=>`<button data-mmode="${i}" class="${mMode===i?"on":""}">${x}</button>`).join("")}</div>
      ${HUF()?`<button class="m-riw ${H?"on":""}" id="mRiwQ" aria-label="الرواية: ${H?"حفص (اضغط لقالون)":"قالون (اضغط لحفص)"}">${H?"حفص":"قالون"}</button>`:""}
    </div>
    ${mToolsOpen?`<div class="m-sheet-bg" id="mToolsBg"></div><div class="m-sheet" role="dialog" aria-label="أدوات المصحف"><span class="m-grab" aria-hidden="true"></span>
      <div class="m-sheet-h"><b>أدوات المصحف</b><button class="m-ib" id="mToolsX" aria-label="إغلاق"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
      <div class="m-tools"><button class="m-tl" id="mTasmi"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg><b>التسميع</b><span>سمّع هذه الصفحة</span></button><button class="m-tl${m15?" on":""}" id="m15Btn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6h14M5 10h14M5 14h14M5 18h14"/></svg><b>${m15?"15 سطرًا":"نص متصل"}</b><span>${m15?"كالمصحف المطبوع":"الآيات متتابعة"}</span></button><button class="m-tl${mFit?" on":""}" id="mFitBtn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h9l3 3v14H6z"/></svg><b>${mFit?"صفحة كاملة":"خط كبير"}</b><span>${mFit?"الصفحة على الشاشة":"مع التمرير"}</span></button><button class="m-tl${numLat?" on":""}" id="mNumBtn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8v8M11 8h3v4h-3v4h3M17 8h2v8"/></svg><b>أرقام الآيات</b><span>${numLat?"1 2 3":"١ ٢ ٣"}</span></button>${THM?`<button class="m-tl${thOn?" on":""}" id="mThBtn"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="9" r="2.5"/><circle cx="16" cy="9" r="2.5"/><circle cx="12" cy="16" r="2.5"/></svg><b>ألوان الموضوعات</b><span>مقاطع السورة</span></button>`:""}${HUF()&&!H?`<button class="m-tl${qhShow?" on":""}" id="mQhBtn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg><b>الفروق مع حفص</b><span>تمييز مواضع الخلاف</span></button>`:""}${HUF()?`<button class="m-tl${H?" on":""}" id="mRiwBtn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h9l3 3v13H6z"/><path d="M9 11h6M9 15h4"/></svg><b>الرواية</b><span>${H?"حفص":"قالون"}</span></button>`:""}${HUF()?`<button class="m-tl${false?" on":""}" id="mMapBtn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 6.5l5.5-2.5 6 2.5 5.5-2.5v13.5l-5.5 2.5-6-2.5-5.5 2.5z"/><path d="M9 4v13.5M15 6.5V20"/></svg><b>خريطة السورة</b><span>موضوعات السورة</span></button>`:""}<button class="m-tl${false?" on":""}" id="mReadBtn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><b>ملء الشاشة</b><span>الصفحة وحدها</span></button></div>
      ${HUF()&&!linkFrom&&!H?`<div class="m-sheet-sec">${rvMushafHTML()}</div>`:""}
      <p class="help m-tl-help">${H?"مصحف حفص للقراءة والمراجعة فقط. الأخطاء والمتشابهات و«مراجعتي» تبقى في مصحف قالون."+(segMode()?" اضغط على الآية لتظهر جملة جملة (عند كل وقف).":mMode===1?" اضغط على الآية لتظهر كاملة.":""):linkFrom?"":segMode()?"اضغط على الآية لتظهر جملة جملة (عند كل وقف)، واضغط على جملة ظاهرة لإخفائها. اضغط مطوّلًا على كلمة لتحديدها: تسجيل خطأ أو متشابهات.":mMode===0?"اضغط على كلمة لتحديدها، أو على رقم الآية لتحديد الآية كاملة: ثم سجّل خطأً أو اربطها بموضع مشابه.":"اقرأ من حفظك، والضغط على الآية يُظهرها كاملة."+" بعد ظهورها كاملة، اضغط على كلمة أو على رقم الآية لتسجيل خطأ."}</p>
    </div>`:""}
    ${HUF()&&!linkFrom&&!H?tkBackHTML():""}
    ${linkFrom?`<div class="link-banner"><div style="min-width:0"><b>اختر الموضع المشابه</b><div class="meta" style="color:inherit;opacity:.85">${linkTo?"المختار: "+esc(locLabel(linkTo))+(linkTo.w!==null?" · اضغط كلمة أخرى في الآية لتوسيع العبارة":""):"من "+esc(locLabel(linkFrom))+" · اذهب إلى أي صفحة واضغط على الكلمة، أو على رقم الآية"}</div></div>
      <div style="display:flex;gap:6px;flex:none">${linkTo?`<button class="btn" id="linkOk" style="background:var(--gold-leaf);color:#0d1230">ربط</button>`:""}<button class="btn ghost" id="linkCancel">إلغاء</button></div></div>`:""}
    ${searchPanelHTML()}
    ${thLeg}
    ${mRead?`<button class="m-readx" id="mReadX" aria-label="خروج من ملء الشاشة">✕</button>`:""}
    ${mRead&&segMode()?`<div class="m-step"><button id="mStepUp" aria-label="إخفاء آخر جملة">▲</button><button id="mStepDn" aria-label="إظهار الجملة التالية">▼</button></div>`:""}`)+`
    ${pagesHTML}
    ${mHi?`<p class="help" style="text-align:center">المقطع المظلّل: سورة ${SURAHS[mHi.s-1][0]}، الآيات ${mHi.from}–${mHi.to} <button class="linkbtn" id="mClearHi">إزالة التظليل</button></p>`:""}
    ${mSel&&!linkFrom&&H?(()=>{const L=mSel;const Lq={s:L.s,a:h2q(L.s,L.a),w:null};
      return `<div class="aya-bar"><div class="t"><span class="ttl">${SURAHS[L.s-1][0]} ${L.a} · حفص</span><button id="selClose" aria-label="إغلاق">✕</button></div>
      <div class="bar-acts"><button class="btn ghost sm ${tfOpen?"on-occ":""}" id="tfBtn">📖 تفسير</button><span class="meta" style="font-size:12px">لتسجيل خطأ أو متشابه: انتقل إلى قالون</span></div>
      ${tfBoxHTML(Lq)}</div>`;})():""}
    ${mSel&&!linkFrom&&!H?(()=>{const L=mSel; const c=mistCountLoc(L); const g=groupOf(L); const phrase=L.we!==undefined&&L.we!==null;
      const title=L.w!==null?esc(locLabel(L)):`${SURAHS[L.s-1][0]} ${L.a} · الآية كاملة`;
      return `<div class="aya-bar"><div class="t"><span class="ttl">${title}</span><button id="selClose" aria-label="إغلاق">✕</button></div>
      <div class="bar-acts"><button class="btn sm" id="selAdd" style="background:var(--red);color:#fff">✗ خطأ${c?" ("+c+")":""}</button>${c?`<button class="btn ghost sm" id="selDec" aria-label="إنقاص">−1</button><button class="btn ghost sm" id="selClr">إزالة الخطأ</button>`:""}<button class="btn ghost sm ${tfOpen?"on-occ":""}" id="tfBtn">📖 تفسير</button>${(()=>{const n=simAll(L.s,L.a).length;return n?`<button class="btn ghost sm ${mtOpen?"on-occ":""}" id="mtBtn">🔗 متشابهاتها (${n})</button>`:"";})()}<button class="btn ghost sm" id="mshAdd">≈ ${g?"موضع آخر":"متشابه"}</button>${(()=>{const O=occFor(L);return O.res.length?`<button class="btn ghost sm ${O.open?"on-occ":""}" id="occBtn">☰ تتكرر في ${O.res.length>=300?"300+":O.res.length}</button>`:`<span class="meta" style="font-size:12px">لا تتكرر في غيرها</span>`;})()}${L.w!==null?`<button class="linkbtn sm" id="selScope">الآية كاملة</button>`:""}</div>
      ${qhBoxHTML(L)}
      ${tfBoxHTML(L)}
      ${(()=>{const O=occFor(L);if(!O.open||!O.res.length)return "";const shown=O.all?O.res:O.res.slice(0,30);
        return `<div class="occ"><div class="srch-top"><span class="meta">${L.w===null?"الآية نفسها":"«"+esc(locLabel(L).replace(/^.*«|»$/g,""))+"»"} في ${O.res.length>=300?"أكثر من 300 موضع":O.res.length===1?"موضع آخر":O.res.length+" مواضع أخرى"}</span>${O.res.length<=60?`<button class="linkbtn sm" id="occAll">${O.picked.size===O.res.length?"إلغاء الكل":"تحديد الكل"}</button>`:""}</div>
          <div class="srch-list" style="max-height:none">${shown.map((x,i)=>`<div class="srch-it"><input type="checkbox" data-opick="${i}" ${O.picked.has(i)?"checked":""} aria-label="اختيار"><button class="srch-go" data-goloc="${x.s}:${x.a}:${x.w??""}:${x.we??""}"><span class="ml">${esc(SURAHS[x.s-1][0])} ${x.a}${groupOf(x.w===null?{s:x.s,a:x.a,w:null}:x)?" · ≈ مربوطة":""}</span><span class="mq">${occSnippet(x)}</span></button></div>`).join("")}</div>
          ${!O.all&&O.res.length>30?`<button class="linkbtn sm" id="occMore" style="padding:6px 0">عرض الباقي (${O.res.length-30})</button>`:""}
          ${O.picked.size?`<div class="bar-acts"><button class="btn sm" id="occLink" style="background:var(--gold-leaf);color:#0d1230">≈ اربط ${O.picked.size===1?"الموضع المحدّد":O.picked.size+" مواضع"} بهذه ${L.w===null?"الآية":"العبارة"}</button></div>`:`<p class="help" style="margin:6px 0 0">حدّد ما تريد ربطه كمتشابهات.</p>`}</div>`;})()}
      ${mtOpen?sugPanelHTML(L):""}
      ${L.w!==null&&!phrase?`<div class="help" style="margin:4px 0 0">لتحديد عبارة: اضغط على آخر كلمة منها في الآية نفسها.</div>`:""}
      ${g?`<div class="msh-box"><span class="meta" style="color:var(--ink)">متشابهة مع:</span>${g.items.filter(it=>!sameLoc(it,L)).map(it=>`<button class="chip msh-chip" data-goloc="${it.s}:${it.a}:${it.w??""}:${it.we??""}">${esc(locLabel(it))}</button>`).join("")}
          ${noteEdit?`<textarea id="gNote" rows="2" placeholder="كيف تفرّق بينها؟">${esc(g.note)}</textarea><div class="bar-acts"><button class="btn sm" id="gNoteSave">حفظ الملاحظة</button><button class="linkbtn sm" id="gNoteCancel">إلغاء</button></div>`
            :`${g.note?`<div class="note" style="margin-top:4px">📝 ${esc(g.note)}</div>`:""}<div class="bar-acts"><button class="linkbtn sm" id="gNoteBtn">${g.note?"تعديل الملاحظة":"＋ ملاحظة للتفريق"}</button><button class="linkbtn sm" id="mshDel" style="color:var(--red)">إزالة من المتشابهات</button></div>`}</div>`:""}</div>`;})():""}
    <p class="src" id="mSrc">${H?"رواية حفص عن عاصم · النص والخط من مجمع الملك فهد لطباعة المصحف الشريف (الإصدار 18)":"رواية قالون عن نافع · النص والخط من مجمع الملك فهد لطباعة المصحف الشريف"}</p>`;
  if(mTk) tkBind(); else {
  const qb=document.getElementById("mQhBtn"); if(qb) qb.onclick=()=>{qhShow=!qhShow;try{localStorage.setItem("quran-qh",qhShow?"1":"0");}catch(e){}renderMushaf();toast(qhShow?"تظهر علامة على الكلمات التي تختلف فيها رواية حفص":"أُخفيت علامات الخلاف مع حفص");};
  const rb=document.getElementById("mRiwBtn"); if(rb) rb.onclick=()=>setRiw(H?"q":"h");
  (document.getElementById("mTasmi")||{}).onclick=()=>{mToolsOpen=false;tsBackTk=null;const f=isH()&&MPI()[mPage]&&MPI()[mPage][0];const pg=f?Q.p[f[0]-1][h2q(f[0],f[1])-1]:mPage;tsOpen(...tsPage(pg));};
  document.getElementById("mSura").onchange=e=>{const sn=Number(e.target.value);mPage=MD().p[sn-1][0];clearRev();mSel=null;renderMushaf();};
  document.getElementById("mPg").onchange=e=>goPage(e.target.value);
  {const tb=document.getElementById("mToolsBtn");if(tb)tb.onclick=()=>{mToolsOpen=!mToolsOpen;renderMushaf();};
   const cl=()=>{mToolsOpen=false;renderMushaf();};["mToolsX","mToolsBg"].forEach(i=>{const e=document.getElementById(i);if(e)e.onclick=cl;});
   const rq=document.getElementById("mRiwQ");if(rq)rq.onclick=()=>setRiw(isH()?"q":"h");
   ["mReadBtn","mMapBtn"].forEach(i=>{const e=document.getElementById(i);if(e)e.addEventListener("pointerdown",()=>{mToolsOpen=false;});});}
  document.getElementById("mSrchBtn").onclick=()=>{mSearch.open=!mSearch.open;renderMushaf();const i=document.getElementById("sQ");if(i)i.focus();};
  bindSearch();
  (document.getElementById("mReadBtn")||{}).onclick=()=>{setRead(true);toast("ملء الشاشة · ✕ في الأعلى للخروج");};
  const su=document.getElementById("mStepUp"),sd=document.getElementById("mStepDn"); if(su) su.onclick=()=>stepPhrase(-1); if(sd) sd.onclick=()=>stepPhrase(1);
  const rx=document.getElementById("mReadX"); if(rx) rx.onclick=()=>setRead(false);
  const mpb=document.getElementById("mMapBtn"); if(mpb) mpb.onclick=()=>openMap((mSel&&!isH()&&mSel.s)||(mHi&&mHi.s)||Number(document.getElementById("mSura").value)||1);
  (document.getElementById("mNumBtn")||{}).onclick=()=>{numLat=!numLat;try{localStorage.setItem("quran-num",numLat?"l":"a");}catch(e){}renderMushaf();toast(numLat?"أرقام الآيات: 1 2 3":"أرقام الآيات: ١ ٢ ٣");};
  (document.getElementById("m15Btn")||{}).onclick=()=>{m15=!m15;try{localStorage.setItem("quran-15",m15?"1":"0");}catch(e){}renderMushaf();mushafTop();toast(m15?"15 سطرًا كالمصحف المطبوع":"نص متصل");};
  (document.getElementById("mFitBtn")||{}).onclick=()=>{mFit=!mFit;try{localStorage.setItem("quran-fit",mFit?"1":"0");}catch(e){}renderMushaf();if(mFit)mushafTop();toast(mFit?"الصفحة كاملة على الشاشة":"خط كبير، مع التمرير");};
  const thb=document.getElementById("mThBtn"); if(thb) thb.onclick=()=>{thOn=!thOn;try{localStorage.setItem("quran-th-on",thOn?"1":"0");}catch(e){}renderMushaf();};
  document.getElementById("mPrev").onclick=()=>{goPage(spreadPages()[0]-pgStep());mushafTop();};
  document.getElementById("mNext").onclick=()=>{goPage(spreadPages()[0]+pgStep());mushafTop();};
  }
  const ch=document.getElementById("mClearHi"); if(ch) ch.onclick=()=>{mHi=null;renderMushaf();};
  const lc=document.getElementById("linkCancel"); if(lc) lc.onclick=()=>{mSel=linkFrom;linkFrom=null;linkTo=null;if(mTkBack){tkResume();mScroll=true;}renderMushaf();};
  const lo=document.getElementById("linkOk"); if(lo) lo.onclick=()=>{const T=cleanLoc(linkTo);if(sameLoc(cleanLoc(linkFrom),T)){toast("اختر موضعًا آخر");return;}linkLocs(cleanLoc(linkFrom),T);toast("رُبط "+locLabel(linkFrom)+" بـ "+locLabel(T));linkFrom=null;linkTo=null;mSel=T;selAnchor=null;noteEdit=!(groupOf(T)||{}).note;if(mTkBack)tkResume();renderMushaf();};
  if(mSel&&!linkFrom&&H){
    document.getElementById("tfBtn").onclick=()=>{tfOpen=!tfOpen;renderMushaf();};
    document.querySelectorAll("[data-tftab]").forEach(b=>b.onclick=()=>{tfTab=b.dataset.tftab;renderMushaf();});
    document.getElementById("selClose").onclick=()=>{mSel=null;renderMushaf();};
  }
  if(mSel&&!linkFrom&&!H){
    const S=mSel;
    document.getElementById("tfBtn").onclick=()=>{tfOpen=!tfOpen;if(tfOpen)mtOpen=false;renderMushaf();};
    const mb=document.getElementById("mtBtn"); if(mb) mb.onclick=()=>{mtOpen=!mtOpen;if(mtOpen)tfOpen=false;renderMushaf();};
    document.querySelectorAll("[data-tftab]").forEach(b=>b.onclick=()=>{tfTab=b.dataset.tftab;renderMushaf();});
    document.getElementById("selClose").onclick=()=>{mSel=null;noteEdit=false;renderMushaf();};
    const sc=document.getElementById("selScope"); if(sc) sc.onclick=()=>{mSel={s:S.s,a:S.a,w:null};selAnchor=null;renderMushaf();};
    const gc=document.getElementById("gNoteCancel"); if(gc) gc.onclick=()=>{noteEdit=false;renderMushaf();};
    document.getElementById("selAdd").onclick=()=>{addMistakeLoc(S);if(!groupOf({s:S.s,a:S.a,w:null})){const k=simAll(S.s,S.a).length;if(k){mtOpen=true;tfOpen=false;toast("سُجّل الخطأ · هذه الآية تشبه "+(k===1?"آية أخرى":k+" آيات")+"، اختر ما تربطه بها أدناه");renderMushaf();const sg=document.querySelector(".aya-bar .sug");if(sg)sg.scrollIntoView({block:"nearest"});return;}}toast(S.w===null?"سُجّل الخطأ في الآية "+S.a:(S.we!==undefined&&S.we!==null?"سُجّل الخطأ في العبارة":"سُجّل الخطأ في الكلمة"));renderMushaf();};
    const dd=document.getElementById("selDec"); if(dd) dd.onclick=()=>{decMistakeLoc(S);renderMushaf();};
    const cl=document.getElementById("selClr"); if(cl) cl.onclick=()=>{clearMistakeLoc(S);toast("أُزيلت العلامة");renderMushaf();};
    document.getElementById("mshAdd").onclick=()=>{if(mTk){tkPause();mPage=pageOfQ(S.s,S.a);}linkFrom=cleanLoc(S);linkTo=null;mSel=null;selAnchor=null;noteEdit=false;if(mMode){mMode=0;clearRev();}renderMushaf();};
    const nb=document.getElementById("gNoteBtn"); if(nb) nb.onclick=()=>{noteEdit=true;renderMushaf();const t=document.getElementById("gNote");if(t)t.focus();};
    const ns=document.getElementById("gNoteSave"); if(ns) ns.onclick=()=>{const g=groupOf(S);if(g){g.note=document.getElementById("gNote").value.trim().slice(0,500);save();}noteEdit=false;renderMushaf();};
    const ob=document.getElementById("occBtn"); if(ob) ob.onclick=()=>{const O=occFor(S);O.open=!O.open;renderMushaf();};
    const oa=document.getElementById("occAll"); if(oa) oa.onclick=()=>{const O=occFor(S);O.picked=O.picked.size===O.res.length?new Set():new Set(O.res.map((_,i)=>i));renderMushaf();};
    const om=document.getElementById("occMore"); if(om) om.onclick=()=>{occFor(S).all=true;renderMushaf();};
    document.querySelectorAll("[data-opick]").forEach(c=>c.onchange=()=>{const O=occFor(S);const i=Number(c.dataset.opick);if(c.checked)O.picked.add(i);else O.picked.delete(i);renderMushaf();});
    const ol=document.getElementById("occLink"); if(ol) ol.onclick=()=>{const O=occFor(S);const base=cleanLoc(S);let n=0;[...O.picked].forEach(i=>{const x=O.res[i];if(linkLocs(base,cleanLoc({s:x.s,a:x.a,w:x.w,we:x.we})))n++;});O.picked=new Set();toast(n?"رُبطت "+(n===1?"موضع واحد":n+" مواضع")+" كمتشابهات":"هذه المواضع مربوطة من قبل");renderMushaf();};
    const md=document.getElementById("mshDel"); if(md) md.onclick=()=>{unlinkLoc(S);toast("أُزيل من المتشابهات");renderMushaf();};
  }
  {const bar=el.querySelector(".aya-bar");const src=document.getElementById("mSrc");if(src)src.style.marginBottom=bar?(bar.offsetHeight+24)+"px":"";}
  fitMushaf();
  if(!mScroll&&Math.abs(window.scrollY-keepY)>1) window.scrollTo(0,keepY);
  if(mScroll){mScroll=false;const h=el.querySelector(".wsel")||el.querySelector(".aya.sel")||el.querySelector(".aya.hi");if(h)h.scrollIntoView({block:"center"});}
}
document.addEventListener("keydown",e=>{
  if(view!=="mushaf"||mTk||!Q||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  if(mRead&&segMode()&&(e.key==="ArrowDown"||e.key==="ArrowUp")){e.preventDefault();stepPhrase(e.key==="ArrowDown"?1:-1);return;}
  if(e.key==="ArrowLeft"){if(spreadPages().slice(-1)[0]<604)goPage(spreadPages()[0]+pgStep());} else if(e.key==="ArrowRight"){if(spreadPages()[0]>1)goPage(spreadPages()[0]-pgStep());}
});

