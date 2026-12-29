// ---- "المزيد": the sections that are not in the bottom bar ----
function renderMore(){const el=document.getElementById("v-more");
  const ico=v=>{const b=document.querySelector(`.tabbar button[data-v="${v}"] svg`);return b?b.outerHTML:"";};
  const kh=typeof khStatus==="function"?khStatus():null;
  const T=[
    ["tasmi",`<svg viewBox="0 0 24 24"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>`,"التسميع","تقرأ من حفظك والتطبيق يصحّح، ومسابقة بصوتك"],
    ["khatma",ico("khatma"),"الختمة",kh&&!kh.finished?(kh.k.pos>kh.todayEnd?"ورد اليوم ✓":"ورد اليوم لم يكتمل"):"ختمة بورد يومي"],
    ["adhkar",ico("adhkar"),"الأذكار","أذكار الصباح والمساء والتسبيح"],
    HUF()?["maps",ico("maps"),"الخرائط","خرائط موضوعات السور"]:null,
    ["week",`<svg viewBox="0 0 24 24"><path d="M4 19h16"/><path d="M6 15l4-4 3 3 5-6"/></svg>`,"الملخّص الأسبوعي","ما راجعته هذا الأسبوع"],
    ["settings",`<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/></svg>`,"الإعدادات","المزامنة، النسخ الاحتياطي، المظهر"],
  ].filter(Boolean);
  el.innerHTML=`<h2 class="page-t">المزيد</h2><div class="more-grid">${T.map(([v,i,t,d])=>`<button class="more-tile" data-go="${v}">${i}<b>${t}</b><span>${esc(d)}</span></button>`).join("")}</div>`;}

// ---- addresses: every screen has its own #/… so the phone's back button returns to the previous screen,
//      and reopening the app comes back to the same place ----
let rtSkip=false, rtInit=false;
const RT_V=["today","list","stats","mushaf","adhkar","khatma","settings","qada","mquiz","tests","week","maps","tasmi","more"];
function rtHash(){
  if(view==="mushaf"&&mTk) return "#/tekrar/"+encodeURIComponent(mTk);
  let h="#/"+view;
  if(view==="mushaf"&&typeof mPage==="number") h+="/"+mPage;
  else if(view==="list"&&HUF()&&mtTab!=="g") h+="/"+mtTab;
  else if(view==="adhkar"&&adhCat) h+="/"+encodeURIComponent(adhCat);
  return h;}
function rtSync(){if(rtSkip||!rtInit)return;const h=rtHash();if(location.hash===h)return;
  const sec=x=>(x||"").split("/")[1]||"";
  if(!location.hash||sec(location.hash)===sec(h)) history.replaceState(null,"",h); else history.pushState(null,"",h);}
function rtApply(h){const p=h.replace(/^#\/?/,"").split("/").map(x=>{try{return decodeURIComponent(x);}catch(_){return x;}});const v=p[0];
  rtSkip=true;
  try{
    if(v==="tekrar"){const x=(state.rv||[]).find(x=>x.k==="t"&&tkKey(x)===p[1]);if(x){if(mTk!==p[1])tkOpen(x);return;}setView("today");return;}
    mTk=null;mTkBack=null;
    if(v==="mushaf"&&+p[1]){const n=Math.min(604,Math.max(1,+p[1]));if(n!==mPage){mPage=n;mSel=null;mHi=null;clearRev();}}
    if(v==="list")mtTab=["dh","ss","qs","wk","nd","zt"].includes(p[1])?p[1]:"g";
    if(v==="adhkar"&&p[1])adhCat=p[1];
    if(v==="mquiz"&&!mq){setView("list");return;}
    if(v==="tests"&&(!tst||!tst.cur)){setView("today");return;}
    setView(RT_V.includes(v)?v:(HUF()?"stats":"today"));
  }finally{rtSkip=false;}}
window.addEventListener("popstate",()=>{if(rtInit)rtApply(location.hash);});
// every render keeps the address up to date (page turns replace it, a new screen adds a step to go back)
function rtBoot(){if(rtInit||!modeReady||typeof state==="undefined"||!state)return false;rtInit=true;firstView=true;
  if(location.hash.length>2&&location.hash!==rtHash()){const h0=location.hash;rtSkip=true; // keep the address asked for: the first render must not replace it
    setTimeout(()=>rtApply(h0),0);return true;}return false;}
{const wrap=f=>function(){const r=f.apply(this,arguments);if(rtBoot())return r;rtSync();return r;};
  render=wrap(render);renderMushaf=wrap(renderMushaf);renderList=wrap(renderList);renderAdhkar=wrap(renderAdhkar);}
document.addEventListener("click",e=>{const t=e.target.closest&&e.target.closest("[data-mttab]");if(!t)return;mtTab=t.dataset.mttab;renderList();window.scrollTo(0,0);});
if(!rtBoot())rtSync();
