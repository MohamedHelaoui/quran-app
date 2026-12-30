// ---- «التسميع» (experimental): recite from memory, the app listens on the device and shows what was wrong or left out ----
// Engine: @tilawa/core (MIT), bundled in vendor/tilawa. Its Hafs reference was moved to Qalun by tools/build_tasmi.py (tasmi/ref.json);
// tasmi/map.json gives the place of each word in qaloon.json. The engine only listens and follows; the verdict is ours (js/12k-tasmi-judge.js).
// The voice never leaves the device. Nothing enters the mistakes unless the user presses «سجّله».
const TS_N={h:"قرأتها برواية حفص",w:"سمعتها مختلفة",m:"ربما قرأتَها بحركة أخرى",o:"متروكة",r:"قرأتَ غيرها",x:"زيادة ليست في الآية",c:"أخطأتَ ثم صحّحت",p:"ذُكّرتَ بها"};
const TS_WASM="https://cdn.jsdelivr.net/npm/onnxruntime-web@1.30.0/dist/";
let tsEng=null, tsLib=null, tsMap=null, tsMapD=null, tsRef=null, tsTok=null, tsLd=null, tsPct="", tsErr="", tsR=null, tsHide=(()=>{try{return localStorage.getItem("quran-tshide")!=="0";}catch(e){return true;}})();
// the run: st = "wait" (opening the microphone) | "rec" | "end" (last words) | "done"; seen = words heard; bad = word -> "h" (read as Hafs) | "w" (sounds different) | "o" (left out) | "r" (other words in its place) | "m" (maybe another vowel)
let ts=null, tsBackTk=null, tsLock=null;
function tsReadyBefore(){try{return localStorage.getItem("quran-ts")==="1";}catch(e){return false;}}
const tsU=p=>new URL(p,document.baseURI).href;
// the expected sounds: enough to judge a kept recitation, without the engine
let tsDt=null;
function tsData(){if(tsDt)return tsDt;const J=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u+" "+r.status);return r.json();});
  tsDt=Promise.all([J("tasmi/ref.json"),J("tasmi/map.json"),loadQ()]).then(([ref,map])=>{tsMap=map.m;tsMapD=map;tsTok=tjTokens(ref);tsRef={};ref.ayahs.forEach(y=>tsRef[y.s+":"+y.a]=y);return ref;});tsDt.catch(()=>{tsDt=null;});return tsDt;}
function tsLoad(){
  if(tsEng) return Promise.resolve(tsEng); if(tsLd) return tsLd; tsErr="";tsPct="";
  tsLd=Promise.all([import(tsU("vendor/tilawa/tilawa.mjs")),tsData()]).then(([lib,ref])=>{tsLib=lib;
    return lib.createTilawa({reference:ref,telemetry:false,tier:"lite",wordVerifier:false,recordEvidence:true,wasmPaths:TS_WASM,
      onProgress:p=>{const t=p.stage==="model"?Math.round(100*p.fraction)+"%":"";if(t!==tsPct){tsPct=t;const e=document.getElementById("tsPct");if(e)e.textContent=t;}}});
  }).then(e=>{tsEng=e;tsLd=null;try{localStorage.setItem("quran-ts","1");}catch(_){}if(view==="tasmi")renderTasmi();return e;})
  .catch(e=>{tsLd=null;tsErr=navigator.onLine===false?"لا يوجد اتصال بالإنترنت.":"تعذّر تحميل محرّك التسميع.";console.error("tasmi",e);if(view==="tasmi")renderTasmi();});
  return tsLd;}
function tsOpen(s,a,a2){tsStop(true);ts=null;tsTab="p";tsR={s,a,a2};setView("tasmi");}
// the ayat of the mushaf page: only one surah at a time (the one with most ayat on the page)
function tsPage(pg){const g={};(PAGE_IDX[pg]||[]).forEach(([s,a])=>(g[s]=g[s]||[]).push(a));const e=Object.entries(g).sort((x,y)=>y[1].length-x[1].length)[0];return e?[+e[0],e[1][0],e[1][e[1].length-1]]:[1,1,7];}
// Qalun ayat -> ayat of the reference that hold their words
function tsPassage(r){let lo=0,hi=0;tsMap[r.s-1].forEach((W,h)=>{if(W.some(v=>{const q=Math.floor(Math.abs(v)/1000);return v&&q>=r.a&&q<=r.a2;})){lo=lo||h+1;hi=h+1;}});return {surah:r.s,fromAyah:lo,toAyah:hi};}
// the words appear only when their own sounds were heard (tjTrack): the engine's position leaps ahead and would give the text away
function tsTick(T){if(ts!==T||T.st!=="rec"&&T.st!=="wait"){clearInterval(T.tm);return;}tsClock();try{const ev=T.ses.evidence();
    if(ev.length===T.evn){if(T.mb&&!T.paused&&T.pos===T.seq.length-1&&Date.now()-T.te>2000)tsStop();return;}T.te=Date.now();   // a question ends by itself, two seconds after its last word
    // on a slow device many sounds come at once: they are followed a few at a time, or the voice is lost
    const add=[];for(let e=T.evn;e<ev.length;){e=Math.min(ev.length,e+8);const r=tjTrack(tjLast(ev.slice(Math.max(0,e-80),e),60),T.words,T.pos,T.pf);T.pf=r.pf;T.pos=r.pos;add.push(...r.add);if(r.add.length)T.slip=-1;else if(r.slip>=0)T.slip=r.slip;}T.evn=ev.length;tsSlip();
    if(!add.length)return;add.forEach(w=>T.seen.add(T.seq[w]));tsPaint();const n=Date.now();if(n-T.jt>1500){T.jt=n;setTimeout(()=>{if(ts===T&&T.st==="rec")tsLive(T);},0);}}catch(e){console.error("tasmi",e);}}
// while reading: judge the last words only (the whole reading is judged again at the end)
function tsLive(T){try{const ev=T.ses.evidence(),w0=Math.max(0,T.pos-45);T.at.push([T.pos,ev.length]);const z=T.at.filter(x=>x[0]<=w0).pop();const from=Math.max(0,ev.length-1100,w0&&z?z[1]-20:0);const j=tjJudge(tjFrames(ev.slice(from),tsTok),T.words.slice(w0,T.pos+1),2,from||w0?2:0);
  // only what is some words behind the voice and not at the cut start of the window: nearer, the sounds are not settled yet
  const inn=k=>{const i=T.idx.get(k);return i<=T.pos-3&&(!w0||i>=w0+12);};let nw=false;j.ok.forEach(k=>T.bad.delete(k));j.bad.forEach(b=>{if(!inn(b.k))return;if(!T.bad.has(b.k))nw=true;T.bad.set(b.k,b.t);});
  const X=j.ext.filter(x=>inn(x.k));if(X.some(x=>!T.ext.some(y=>y.k===x.k&&y.t===x.t)))nw=true;T.ext=T.ext.filter(x=>!inn(x.k)).concat(X);if(nw&&navigator.vibrate)navigator.vibrate(60);tsPaint();}catch(e){console.error("tasmi",e);}}
function tsFinal(T){try{T.ev=T.ses.evidence().slice();const j=tjJudge(tjFrames(T.ev,tsTok),T.words,0);T.j=j;T.bad=new Map(j.bad.map(b=>[b.k,b.t]));T.say=new Map(j.bad.map(b=>[b.k,b.say||""]));T.ext=j.ext;
  // green is only for what the judge itself heard: the words between the first and the last heard, less those left out or replaced
  if(j.span){const [p,q]=j.span.map(k=>T.idx.get(k));T.seen=new Set(T.seq.filter((k,i)=>j.seen.has(k)||(i>=p&&i<=q&&!/[or]/.test(T.bad.get(k)||""))));}else j.seen.forEach(k=>T.seen.add(k));
  (T.no||[]).forEach(x=>{if(/^[xc]/.test(x))T.ext=T.ext.filter(e=>e.t+e.k!==x);else if(T.idx.has(x)){T.seen.add(x);T.bad.delete(x);}});}catch(e){console.error("tasmi",e);}}
// «ملف التشخيص»: the sounds the engine heard and the verdicts (no audio), to tune the judge. Sent nowhere; the user saves or shares the file.
function tsDiag(T=ts){const j=T.j||{bad:[],dbg:[]},r3=x=>Math.round(x*1000)/1000;const ap=(document.querySelector('script[src*="12j-tasmi"]')||{}).src||"";
  return JSON.stringify({f:"tasmi-diag",v:1,app:(ap.match(/v(\d+)/)||[])[1]||"",date:new Date().toISOString(),ua:navigator.userAgent,r:T.r,TJ,n:T.seq.length,seen:[...T.seen],bad:j.bad,ext:j.ext||[],dbg:j.dbg,no:T.no||[],pk:[...(T.pk||[])],
    ev:(T.ev||[]).map(e=>({ms:e.frameMs,ph:e.phonemes.map(p=>[p.p,p.start,p.end,r3(p.conf||0)]),k:e.posteriors?e.posteriors.k:0,s:e.posteriors?e.posteriors.startFrame:0,nf:e.posteriors?e.posteriors.nFrames:0,ids:e.posteriors?[...e.posteriors.ids]:[],pr:e.posteriors?Array.from(e.posteriors.probs,r3):[]}))});}
function tsSaveDiag(){const name=`tasmi-${ts.r.s}-${ts.r.a}-${ts.r.a2}.json`;const file=new File([tsDiag()],name,{type:"application/json"});
  const dl=()=>{try{const url=URL.createObjectURL(file);const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);toast("نُزّل ملف التشخيص");}catch(e){toast("تعذّر حفظ الملف");}};
  let sh=false;try{sh=matchMedia("(pointer:coarse)").matches&&navigator.canShare&&navigator.canShare({files:[file]});}catch(e){}
  if(sh)navigator.share({files:[file]}).catch(e=>{if(!e||e.name!=="AbortError")dl();});else dl();}
// neighbouring words left out are one note
const tsNow=()=>ts;
function tsNotes(T){const ts=T||tsNow();const o=[];[...ts.bad.keys()].sort((a,b)=>ts.idx.get(a)-ts.idx.get(b)).forEach(k=>{const t=ts.bad.get(k),p=o[o.length-1];if((t==="o"||t==="r")&&p&&p.t===t&&(ts.say&&ts.say.get(k)||"")===(p.say||"")&&ts.idx.get(k)===ts.idx.get(p.ks[p.ks.length-1])+1)p.ks.push(k);else o.push({id:k,t,ks:[k],say:ts.say&&ts.say.get(k)||""});});
  ts.ext.forEach(x=>o.push({id:x.t+x.k,t:x.t,ks:x.ks||[x.k],say:x.heard,om:x.om}));
  // the words asked for with «ذكّرني»: a note, not a mistake
  [...(ts.pk||[])].sort((a,b)=>ts.idx.get(a)-ts.idx.get(b)).forEach(k=>{const p=o[o.length-1];if(p&&p.t==="p"&&ts.idx.get(k)===ts.idx.get(p.ks[p.ks.length-1])+1)p.ks.push(k);else o.push({id:"p"+k,t:"p",ks:[k],say:""});});
  return o.sort((a,b)=>ts.idx.get(a.ks[0])-ts.idx.get(b.ks[0]));}
function tsStart(q){   // q = a question of the test (js/12l-musabaqa.js): its opening words are shown, the rest is hidden
  const r=tsR;if(!tsEng||!r)return;let prep;try{prep=tsLib.prepareMicrophone();}catch(e){tsMicErr(e);return;}   // inside the tap (iPhone/iPad)
  const words=tjWords(tsRef,tsMapD,Q.t[r.s-1],r.s,r.a,r.a2);const seq=words.map(w=>w.k);const T=ts={words,jt:0,r:{...r},st:"wait",seq,idx:new Map(seq.map((k,i)=>[k,i])),seen:new Set(),bad:new Map(),ext:[],at:[],pos:-1,pf:-1,evn:0,tm:0,peek:-1,lv:0,mic:null,ses:null,log:new Set(),mb:!!q,pk:new Set(),hint:0,te:0,prep,paused:false,pt:0};
  if(q)T.peek=T.idx.get(q.sh.join(":"))??-1;
  renderTasmi();
  try{T.ses=tsEng.startMemorization(tsPassage(r));}catch(e){prep.release();tsMicErr(e);return;}
  T.tm=setInterval(()=>tsTick(T),200);
  tsListen(T,prep)
  .then(m=>{T.mic=m;if(ts!==T||T.st!=="wait"){m.stop().catch(()=>{});return;}T.st="rec";T.t0=Date.now();tsWake(true);renderTasmi();}).catch(e=>{if(ts===T)tsMicErr(e);});}
// the microphone feeds the session of this recitation (again after a pause)
function tsListen(T,prep){return tsEng.listen(T.real||T.ses,{prepared:prep,onLevel:db=>{T.lv=T.paused?0:Math.max(0,Math.min(1,(db+60)/45));const m=document.getElementById("tsLv");if(m)m.style.transform="scaleX("+T.lv.toFixed(2)+")";},
  onError:e=>{console.error("tasmi",e);if(ts===T&&T.st==="rec"&&!T.paused){toast("توقّف التسميع بسبب خطأ");tsStop();}}});}
function tsMicErr(e){ts=null;tsWake(false);console.error("tasmi",e);tsErr=e&&e.reason==="denied"?"لم يُسمح للتطبيق بالميكروفون. اسمح به من إعدادات المتصفح ثم أعد المحاولة.":"تعذّر تشغيل الميكروفون.";renderTasmi();}
function tsStop(quiet){const T=ts;tsWake(false);if(!T||T.st==="end"||T.st==="done")return;
  if(quiet){tsKeep(T);T.st="done";if(ts===T)ts=null;if(T.mic)T.mic.stop().then(()=>T.ses.dispose()).catch(()=>{});return;}
  if(T.t0)T.dur=(T.paused?T.pt:Date.now())-T.t0;T.paused=false;T.st="end";renderTasmi();const fin=()=>{if(ts===T)tsFinal(T);if(T.ses)T.ses.dispose();if(ts===T)tlSave(T);if(ts!==T)return;T.st="done";tsAutoRev(T);renderTasmi();window.scrollTo(0,0);};
  (T.mic?T.mic.stop():Promise.resolve()).then(fin,fin);}
function tsWake(on){try{if(on&&navigator.wakeLock)navigator.wakeLock.request("screen").then(l=>{if(ts&&ts.st==="rec")tsLock=l;else l.release();}).catch(()=>{});else if(!on&&tsLock){tsLock.release().catch(()=>{});tsLock=null;}}catch(e){}}
// «توقّف مؤقت»: the microphone is given back, and «واصل» opens it anew on the same recitation (a phone may cut one that was
// only muted, or ask again for the permission). The pause is not counted in the time.
function tsPause(){const T=ts;if(!T||T.st!=="rec"||!T.prep||T.back)return;
  if(!T.paused){T.paused=true;T.pt=Date.now();T.prep.release();tsWake(false);tsKeep(T);renderTasmi();return;}
  let prep;try{prep=tsLib.prepareMicrophone();}catch(e){tsNoMic(e);return;}   // inside the tap (iPhone/iPad)
  T.back=true;tsListen(T,prep).then(m=>{T.back=false;if(ts!==T||T.st!=="rec"){prep.release();return;}   // ended meanwhile: not m.stop(), the session is closed already
      T.prep=prep;T.mic=m;T.t0+=Date.now()-T.pt;T.te=Date.now();T.paused=false;tsWake(true);if(view==="tasmi")renderTasmi();})
    .catch(e=>{T.back=false;prep.release();if(ts===T&&T.st==="rec")tsNoMic(e);});}
// the recitation stays paused: he can try «واصل» again, or end it
function tsNoMic(e){console.error("tasmi",e);toast(e&&e.reason==="denied"?"لم يُسمح بالميكروفون. اسمح به ثم اضغط «واصل»":"تعذّر تشغيل الميكروفون. اضغط «واصل» مرة أخرى");}
// ---- «أكمل من حيث وقفت»: a recitation left before its end is taken up again, also after the app was closed ----
// how far he got: the last word heard; unfinished when more than a few words are left
function tsReached(T){let n=-1;T.seen.forEach(k=>{const i=T.idx.get(k);if(i>n)n=i;});return n;}
function tsCanGo(T){if(!T||T.mb||T.st!=="done"||!T.ev||!T.ev.length)return false;const n=tsReached(T);return n>=0&&n<T.seq.length-3;}
// the unfinished one is remembered on this device, to be offered when the screen is opened again
function tsOpenMark(){try{const m=JSON.parse(localStorage.getItem("quran-tsopen")||"null");return m&&m.u===tlWho()&&SURAHS[m.r.s-1]?m:null;}catch(e){return null;}}
function tsMark(T,id){try{if(!T.mb&&tsReached(T)>=0&&tsReached(T)<T.seq.length-3)localStorage.setItem("quran-tsopen",JSON.stringify({id,r:T.r,at:T.seq[tsReached(T)],u:tlWho()}));else localStorage.removeItem("quran-tsopen");}catch(e){}}
function tsUnmark(){try{localStorage.removeItem("quran-tsopen");}catch(e){}}
// while still reciting (a pause, or he leaves): what was heard so far is put on the device, so that nothing is lost if the app is closed
function tsKeep(T){if(T.mb||T.st!=="rec"||!T.seen.size||!T.ses)return;try{T.ev=T.ses.evidence().slice();if(!T.ev.length)return;const id=T.snap||(T.snap=Date.now()),m=tlMeta(T,id);tsMark(T,id);tlPut(m,tsDiag(T)).catch(e=>console.error("tasmi",e));}catch(e){console.error("tasmi",e);}}
// the older copies of a recitation that was taken up again
function tsDrop(ids){ids.filter(Boolean).forEach(id=>{tslDel(id);tlTx("readwrite",(M,D)=>{M.delete(id);D.delete(id);}).then(()=>{tlL=null;}).catch(e=>console.error("tasmi",e));});}
const tsShift=(e,off)=>({frameMs:e.frameMs,phonemes:e.phonemes.map(p=>({p:p.p,start:p.start+off,end:p.end+off,conf:p.conf})),posteriors:e.posteriors?{k:e.posteriors.k,startFrame:e.posteriors.startFrame+off,nFrames:e.posteriors.nFrames,ids:e.posteriors.ids,probs:e.posteriors.probs}:undefined});
// what was heard before, then what the new session hears, on one time line
function tsJoin(prev,off,real){const more=[];return {evidence:()=>{const L=real.evidence();while(more.length<L.length)more.push(tsShift(L[more.length],off));return prev.concat(more);},dispose:()=>real.dispose()};}
function tsContinue(){const O=ts;if(!tsEng||!tsCanGo(O))return;let prep;try{prep=tsLib.prepareMicrophone();}catch(e){tsNoMic(e);return;}   // inside the tap
  const prev=O.ev.slice();let off=0;prev.forEach(e=>{const p=e.posteriors;if(p)off=Math.max(off,p.startFrame+p.nFrames);e.phonemes.forEach(x=>{off=Math.max(off,x.end+1);});});off+=25;
  const r={...O.r},pos=tsReached(O),a0=+O.seq[pos+1].split(":")[0];
  let real;try{real=tsEng.startMemorization(tsPassage({s:r.s,a:a0,a2:r.a2}));}catch(e){prep.release();tsNoMic(e);return;}
  const spent=tsSpent(O),T=ts={words:O.words,jt:0,r,st:"wait",seq:O.seq,idx:O.idx,seen:new Set(O.seen),bad:new Map(O.bad),say:new Map(O.say),ext:[...O.ext],at:[[pos,prev.length]],pos,pf:off,evn:prev.length,tm:0,peek:-1,lv:0,mic:null,real,ses:tsJoin(prev,off,real),log:new Set(O.log),no:[...(O.no||[])],mb:false,pk:new Set(O.pk),hint:O.hint||0,te:0,prep,paused:false,pt:0,from:O.id};
  tsTab="p";tsR={...r};tsErr="";renderTasmi();T.tm=setInterval(()=>tsTick(T),200);
  const back=e=>{prep.release();clearInterval(T.tm);if(ts===T){ts=O;renderTasmi();tsNoMic(e);}};   // the microphone did not open: the earlier result stays
  tsListen(T,prep).then(m=>{T.mic=m;if(ts!==T||T.st!=="wait"){m.stop().catch(()=>{});return;}T.st="rec";T.t0=Date.now()-spent;tsWake(true);renderTasmi();const el=document.querySelector(`#v-tasmi [data-ts="${T.seq[pos]}"]`);if(el)el.scrollIntoView({block:"center"});}).catch(back);}
function tsBadAt(){return ts?ts.bad:new Map();}
function tsCls(k,B){const t=B.get(k);const i=ts.idx.get(k);const x=(ts.ext.some(y=>y.t==="x"&&y.k===k)?" ts-x":"")+(ts.ext.some(y=>y.t==="c"&&(y.ks||[y.k]).includes(k))?" ts-c":"")+(ts.pk&&ts.pk.has(k)?" ts-pk":"");return tsCls0(k,t,i)+x;}
function tsCls0(k,t,i){if(t)return t==="o"?"ts-o":t==="h"?"ts-hf":t==="m"?"ts-c":"ts-w";if(ts.seen.has(k))return "ts-ok";return (tsHide||ts.mb)&&ts.st!=="done"&&i>Math.max(ts.peek,ts.pos)?"ts-h":"";}
// the passage is laid out like the printed page (15 lines, as in the huffaz review): only its lines, the other words on them not shown.
// Before the line data and the font are there, it is plain running text.
function ts15(){if(!LNQ){loadLines();return false;}
  if(document.fonts&&!document.fonts.check("20px Qaloon")){if(!fontWait){fontWait=true;document.fonts.load("20px Qaloon").then(()=>{fontWait=false;L15.clear();WCACHE.clear();if(view==="tasmi")renderTasmi();}).catch(()=>{fontWait=false;});}return false;}
  return true;}
function tsTextHTML(){const r=ts?ts.r:tsR;const B=tsBadAt();
  const W=a=>{const {words,num}=ayaParts(Q.t[r.s-1][a-1]);return {w:words.map((x,w)=>`<span class="tsw ${ts&&ts.idx.has(a+":"+w)?tsCls(a+":"+w,B):""}" data-ts="${a}:${w}">${esc(x)}</span>`),n:`<span class="anum">${numLat?`\u00a0<span class="ao">${esc(latNum(num))}</span>`:esc(num)}</span>`};};
  // in a test the surah is not named until he asks or finishes
  const noSur=ts&&ts.mb&&ts.st!=="done"&&mbC.sc!=="s"&&!(mb&&mb.Q[mb.i]&&mb.Q[mb.i].nm);
  if(!ts15()){let h="";for(let a=r.a;a<=r.a2;a++){const x=W(a);h+=x.w.join(" ")+x.n+" ";}return `<div class="mushaf m-box ts-box"><div class="m-text">${h}</div></div>`;}
  const col=tsTh===2&&tsTab!=="mb";if(col&&!THM)loadThemes();
  const riw=RIW;RIW="q";   // the recitation is Qalun, whatever the mushaf tab shows
  try{const inR=(s,a)=>s===r.s&&a>=r.a&&a<=r.a2,pages=[];for(let a=r.a;a<=r.a2;a++){const p=Q.p[r.s-1][a-1];if(pages[pages.length-1]!==p)pages.push(p);}
    const aya=(s,a)=>{if(!inR(s,a)){const P=ayaParts(Q.t[s-1][a-1]),parts=P.words.map(esc);parts[parts.length-1]+=`<span class="anum">${esc(P.num)}</span>`;return {parts};}const x=W(a),parts=x.w.slice();parts[parts.length-1]+=x.n;return {parts};};
    return `<div class="mushaf m-box ts-box m15${noSur?" ts-nosur":""}">${r.a>1&&!noSur?`<div class="s-head">سورة ${SURAHS[r.s-1][0]}</div>`:""}${pages.map(pg=>page15HTML(pg,aya,()=>"",col&&THM?(s,a)=>THM.at.get(s+":"+a)??-1:()=>-1,inR)+`<div class="tk-pgn"><span>${pg}</span></div>`).join("")}</div>`;
  }finally{RIW=riw;}}
// the topics of the ayat, to help recall, in the way he picks (0 none):
// 1 = a thin title line where each topic begins (and at the top of the passage); a line where a new topic begins goes under it
// 2 = as in the mushaf: a soft colour behind the ayat of each topic, and the title of the topic he is in above the buttons
let tsTh=(()=>{try{const v=localStorage.getItem("quran-tsth");return v==="0"?0:v==="2"?2:1;}catch(e){return 1;}})();
function tsTopics(c){if(tsTh!==1||tsTab==="mb"||!ts&&!tsR||c.querySelector(".ts-th"))return;if(!THM){loadThemes();return;}const s=(ts?ts.r:tsR).s;let cur;
  c.querySelectorAll(".m15-lines .ln").forEach(l=>{const ks=[...l.querySelectorAll("[data-ts]")].map(x=>x.dataset.ts.split(":").map(Number));if(!ks.length)return;
    const st=ks.filter(([a,w])=>{if(w)return false;const k=THM.at.get(s+":"+a);return k!==undefined&&THM.at.get(s+":"+(a-1))!==k;}).pop();
    const k=THM.at.get(s+":"+(st||ks[0])[0]);
    if(k===cur)return;cur=k;const t=(THM.secs[k]||{}).t;if(!t)return;
    const d=document.createElement("div");d.className="ts-th";d.dataset.th=k%8;d.dir="auto";d.innerHTML=`<span>${esc(t)}</span>`;l.before(d);});}
// way 2: the title of the topic of the last word heard (before he starts: of the first ayah)
function tsTopicNow(){if(tsTh!==2||tsTab==="mb"||!THM||!ts&&!tsR)return;const bar=document.querySelector("#v-tasmi .ts-bar");if(!bar)return;
  const r=ts?ts.r:tsR,a=ts&&ts.pos>=0?+ts.seq[ts.pos].split(":")[0]:r.a,k=THM.at.get(r.s+":"+a),t=k===undefined?"":(THM.secs[k]||{}).t||"";
  let e=document.getElementById("tsTp");if(!e){e=document.createElement("div");e.id="tsTp";e.className="ts-tp";e.dir="auto";bar.prepend(e);}
  e.hidden=!t;if(e.textContent!==t)e.textContent=t;if(t)e.dataset.th=k%8;}
// the largest letters at which every line still fits across
function tsFit(){const c=document.querySelector("#v-tasmi .ts-box.m15");if(!c)return;tsTopics(c);tsTopicNow();c.style.setProperty("--mfs","20px");c.classList.add("msr");
  let cw=0,mx=1;c.querySelectorAll(".m15-lines").forEach(x=>cw=Math.max(cw,x.clientWidth));c.querySelectorAll(".m15-lines .ln").forEach(l=>{mx=Math.max(mx,l.getBoundingClientRect().width);});c.classList.remove("msr");
  if(cw)c.style.setProperty("--mfs",Math.min(40,Math.floor(20*cw/mx*0.97*2)/2)+"px");}
window.addEventListener("resize",()=>{if(view==="tasmi")tsFit();});
// the time since the reciting began, and about how much is left at the pace so far (in words)
const tsTime=ms=>{const s=Math.floor(ms/1000),h=Math.floor(s/3600),z=n=>String(n).padStart(2,"0");return (h?h+":"+z(Math.floor(s/60)%60):Math.floor(s/60))+":"+z(s%60);};
// a kept recitation: the time of its last sound (frames of 40 ms)
function tsSpent(T){if(T.dur)return T.dur;if(T.t0)return (T.paused?T.pt:Date.now())-T.t0;const e=T.ev&&T.ev[T.ev.length-1],p=e&&e.posteriors;return p?(p.startFrame+p.nFrames)*40:0;}
function tsLeft(T){const n=T.pos+1,w=T.seq.length,t=T.t0?tsSpent(T):0;if(T.paused)return "متوقّف مؤقتًا";if(T.st!=="rec"||n<20||t<20000||w-n<1)return "";const m=t/n*(w-n)/60000;return m<1?"بقي أقل من دقيقة":m<1.5?"بقي نحو دقيقة":m<2.5?"بقي نحو دقيقتين":"بقي نحو "+Math.round(m)+(Math.round(m)<=10?" دقائق":" دقيقة");}
function tsClock(){const a=document.getElementById("tsCk"),b=document.getElementById("tsLf");if(!ts||!a)return;const x=tsTime(tsSpent(ts)),y=tsLeft(ts);if(a.textContent!==x)a.textContent=x;if(b&&b.textContent!==y)b.textContent=y;}
// he went into a like ayah further on: he is told where he is, without the word that comes next
function tsSlip(){const e=document.getElementById("tsSl"),on=ts&&ts.st==="rec"&&ts.slip>=0&&ts.pos>=0;if(!e)return;const a=k=>k.split(":")[0],x=on?`هذه من الآية ${a(ts.seq[ts.slip])}، وأنت في الآية ${a(ts.seq[ts.pos])}`:"";if(e.textContent!==x)e.textContent=x;}
function tsPaint(){if(!ts||view!=="tasmi")return;tsTopicNow();const B=tsBadAt();document.querySelectorAll("#v-tasmi [data-ts]").forEach(s=>{if(ts.idx.has(s.dataset.ts))s.className="tsw "+tsCls(s.dataset.ts,B);});
  const n=document.getElementById("tsN");if(n)n.textContent=tsCount();
  const cur=ts.seq[ts.pos];if(cur&&ts.st==="rec"){const el=document.querySelector(`#v-tasmi [data-ts="${cur}"]`);if(el){const y=el.getBoundingClientRect();if(y.bottom>window.innerHeight*.68||y.top<60)window.scrollBy({top:y.top-window.innerHeight*.35,behavior:"smooth"});}}}
function tsCount(){const n=tsNotes().length;return ts.seen.size+" من "+ts.seq.length+" كلمة"+(n?" · ملاحظات: "+n:"");}
const tsName=b=>(b.om?"تركتَها ثم رجعتَ إليها":TS_N[b.t])+(b.ks.length===2?" (كلمتان)":b.ks.length>2?" ("+b.ks.length+" كلمات)":"");
const tsSay=b=>b.say?`<div class="ts-say"><span class="meta">سمعتُ:</span> ${esc(b.say)}</div>`:"";
const tsActs=b=>ts.log.has(b.id)?`<span class="meta">✓ سُجّل</span>`:`<div class="ts-acts"><button class="btn sm" data-tslog="${esc(b.id)}">سجّله</button><button class="btn ghost sm" data-tsno="${esc(b.id)}">${b.t==="p"?"تجاهلها":"ليس خطأ"}</button></div>`;
// «قد يكون التبس عليك بـ»: other places of the mushaf that a note may come from. A place counts when it shares the words before
// (or after) the slip, and, where something else was heard, goes on with what was heard; for words left out, goes straight on without them.
let tsFlat=null;
function tsWords(){if(tsFlat)return tsFlat;const N=normIndex(),F=[],at=new Map();N.forEach((S,s)=>S.forEach((A,a)=>A.forEach((n,w)=>{if(!n)return;at.set((s+1)+":"+(a+1)+":"+w,F.length);F.push({n,s:s+1,a:a+1,w});})));return tsFlat={F,at};}
// two words alike enough (the heard letters are not exact): equal, or one letter apart in a word of three or more
function tsAlike(x,y){if(x===y)return true;if(!x||!y||Math.min(x.length,y.length)<3||Math.abs(x.length-y.length)>1)return false;let i=0;while(i<x.length&&x[i]===y[i])i++;let j=0;while(j<x.length-i&&j<y.length-i&&x[x.length-1-j]===y[y.length-1-j])j++;return Math.max(x.length,y.length)-i-j<=1;}
function tsLikely(b,r){if(b.t==="h")return [];const {F,at}=tsWords(),ks=b.ks.map(k=>k.split(":").map(Number));
  const idx=ks.map(([a,w])=>at.get(r.s+":"+a+":"+w)).filter(i=>i!==undefined);if(!idx.length)return [];
  const extra=b.t==="x",p=Math.min(...idx)+(extra?1:0),q=extra?p:Math.max(...idx)+1;   // the slip is F[p..q), for added words an empty place
  const say=b.say?b.say.split(" ").map(normAr).filter(Boolean):[];
  const near=new Set();for(let i=p;i<Math.max(q,p+1)&&F[i];i++)curAyat(F[i].s,F[i].a).forEach(x=>near.add(x.s+":"+x.a));
  const same=(i,j,s)=>F[i]&&F[j]&&F[i].s===r.s&&F[j].s===s&&F[i].n===F[j].n;
  const out=[];for(let j=1;j<F.length;j++){if(j>=p-1&&j<=q+1)continue;const s=F[j].s;
    let L=0;while(L<4&&same(p-1-L,j-1-L,s))L++;
    let H=0;while(H<say.length&&F[j+H]&&F[j+H].s===s&&tsAlike(F[j+H].n,say[H]))H++;
    const skip=b.t==="o"||b.t==="p";let R=0;const from=skip||extra?j+H:j+(say.length||q-p);while(R<4&&same(q+R,from+R,s))R++;
    let ok;if(say.length)ok=H>0&&(L>=1||R>=1||H>=3);
    else if(b.t==="o")ok=L>=1&&R>=1&&L+R>=3;                 // there the same words go on without the ones left out
    else ok=L>=2&&!(q>p&&tsAlike(F[j].n,F[p].n));             // the same words before, then something else
    if(!ok)continue;const k=F[j].s+":"+F[j].a;
    out.push({s,a:F[j].a,j,L,n:Math.max(say.length?H:q-p,1),sc:L*2+R+H*4+(near.has(k)?3:0)+(s===r.s?1:0)});}
  out.sort((x,y)=>y.sc-x.sc||x.j-y.j);const seen=new Set();return out.filter(x=>{const k=x.s+":"+x.a;if(seen.has(k))return false;seen.add(k);return true;}).slice(0,3);}
// the place as it is in the mushaf: a few words before, what differs marked, a few words after
function tsSnip(c){const {F}=tsWords(),f=F[c.j],W=ayaParts(Q.t[f.s-1][f.a-1]).words,e=F[c.j+c.n-1],end=e&&e.s===f.s&&e.a===f.a?e.w:f.w;
  const before=W.slice(Math.max(0,f.w-4),f.w).map(esc).join(" "),after=W.slice(end+1,end+5).map(esc).join(" ");
  return `<div class="ts-lk"><span class="meta">${esc(SURAHS[f.s-1][0])} ${f.a}</span><div class="ts-q">${f.w>4?"… ":""}${before} <mark>${W.slice(f.w,end+1).map(esc).join(" ")}</mark> ${after}${end+5<W.length?" …":""}</div></div>`;}
function tsLikelyHTML(b){if(b.t==="h"||!ts)return "";let L=[];try{L=tsLikely(b,ts.r);}catch(e){console.error("tasmi",e);}
  return L.length?`<div class="ts-lks"><div class="meta"><b>قد يكون التبس عليك بـ:</b></div>${L.map(tsSnip).join("")}</div>`:`<div class="meta ts-lks">لم أجد موضعًا يشبهه.</div>`;}
// at the end, each marked word opens a small window with its own note: under the mouse, or by a tap
function tsPops(el){const box=el.querySelector(".ts-box");if(!box||!ts||ts.st!=="done")return;const by=new Map();tsNotes().forEach(b=>b.ks.forEach(k=>{if(!by.has(k))by.set(k,[]);by.get(k).push(b);}));if(!by.size)return;
  const pop=document.createElement("div");pop.className="ts-pop";pop.id="tsPop";pop.setAttribute("role","dialog");pop.setAttribute("aria-label","الملاحظة");pop.hidden=true;box.appendChild(pop);let cur=null,pin=false,tm=0;
  const hide=()=>{clearTimeout(tm);if(cur){cur.classList.remove("ts-on");cur.setAttribute("aria-expanded","false");}cur=null;pin=false;pop.hidden=true;};
  const later=()=>{clearTimeout(tm);if(!pin)tm=setTimeout(hide,250);};
  const show=(w,p)=>{clearTimeout(tm);if(cur!==w){hide();cur=w;w.classList.add("ts-on");w.setAttribute("aria-expanded","true");
      pop.innerHTML=by.get(w.dataset.ts).map(b=>`<div class="ts-pi"><b>${tsName(b)}</b>${b.t==="x"?`<div class="meta">بعد هذه الكلمة</div>`:""}${tsSay(b)}${tsActs(b)}${tsLikelyHTML(b)}</div>`).join("");pop.hidden=false;tsActBind(pop);
      const B=box.getBoundingClientRect(),R=[...w.getClientRects()][0]||w.getBoundingClientRect(),W=pop.offsetWidth,H=pop.offsetHeight;pop.style.left=Math.max(6,Math.min(B.width-W-8,R.left+R.width/2-B.left-W/2))+"px";
      const dn=R.bottom+H+90<innerHeight||R.top-H<70;pop.style.top=(dn?R.bottom-B.top+4:R.top-B.top-H-4)+"px";}
    pin=p||pin;};
  box.querySelectorAll("[data-ts]").forEach(w=>{if(!by.has(w.dataset.ts))return;w.classList.add("ts-nt");w.tabIndex=0;w.setAttribute("role","button");w.setAttribute("aria-expanded","false");
    w.onpointerenter=e=>{if(e.pointerType==="mouse"&&!pin)show(w,false);};w.onpointerleave=e=>{if(e.pointerType==="mouse")later();};
    w.onclick=()=>{if(cur===w&&pin)hide();else{if(cur!==w)pin=false;show(w,true);}};w.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();w.onclick();}else if(e.key==="Escape")hide();};});
  pop.onpointerenter=()=>clearTimeout(tm);pop.onpointerleave=e=>{if(e.pointerType==="mouse")later();};
  el.onclick=e=>{if(cur&&!e.target.closest(".ts-pop,.ts-nt"))hide();};}
function tsResHTML(){const L=tsNotes().map(b=>[b.id,b]);
  const heard=ts.seen.size;
  return `<div class="card ts-res"><b>${!heard?"لم أتعرّف على تلاوتك":L.length?"مواضع تحتاج إلى مراجعة: "+L.length:"لم ألاحظ خطأً"}</b>
    <p class="help" style="margin:4px 0 0">${!heard?"قرّب الجهاز واقرأ بصوت واضح من بداية المقطع.":"سُمع "+heard+" من "+ts.seq.length+" كلمة"+(tsSpent(ts)?" في "+tsTime(tsSpent(ts)):"")+". راجع كل ملاحظة بنفسك، فقد يخطئ التطبيق."+(L.length?" واضغط على الكلمة الملوّنة في النص لترى ملاحظتها.":"")}</p>
    ${L.map(([id,b])=>{const [a,w]=b.ks[0].split(":").map(Number);const W=ayaParts(Q.t[ts.r.s-1][a-1]).words;const same=b.ks.filter(k=>+k.split(":")[0]===a).map(k=>+k.split(":")[1]);const e=Math.max(...same);
      return `<div class="ts-it"><div class="grow"><span class="meta">آية ${a} · ${tsName(b)}</span><div class="ts-q">${W.slice(Math.max(0,w-2),w).map(esc).join(" ")} ${b.t==="x"?`${esc(W[w])} <mark class="ts-xm">＋ زيادة</mark>`:`<mark>${W.slice(w,Math.min(e+1,w+8)).map(esc).join(" ")}${e+1>w+8?" …":""}</mark>`} ${W.slice(e+1,e+3).map(esc).join(" ")}</div>${tsSay(b)}</div>
        ${tsActs(b)}</div>`;}).join("")}
    ${ts.ev&&ts.ev.length?`<div class="ts-dg"><button class="linkbtn sm" id="tsDg">ملف التشخيص</button><span class="meta">لتحسين الدقة: فيه الحروف التي سُمعت والحكم عليها، دون صوتك.</span></div>`:""}
  </div>`;}
function tsLoadHTML(){return `${tsEng?"":tsLd?`<div class="card" role="status">جارٍ تحضير التسميع… <b id="tsPct">${tsPct}</b></div>`:`<div class="card"><b>تحميل التسميع</b><p class="help">يُحمَّل مرة واحدة (نحو 45 ميغابايت على الهاتف، و90 على الحاسوب) ثم يبقى على جهازك. صوتك لا يخرج من الجهاز.</p><button class="btn" id="tsDl">⬇️ حمّل</button></div>`}`;}
function tsRunHTML(){return `<span class="ts-sl" id="tsSl" role="status"></span><div class="ts-ck"><span>⏱ <b id="tsCk">${tsTime(tsSpent(ts))}</b></span><span id="tsLf">${tsLeft(ts)}</span></div><button class="tk-dec" id="tsPeek" ${ts.st!=="rec"?"disabled":""}>ذكّرني</button><button class="tk-dec" id="tsPz" aria-pressed="${!!ts.paused}" ${ts.st!=="rec"?"disabled":""}>${ts.paused?"▶ واصل":"⏸ توقّف"}</button><button class="tk-inc ts-stop" id="tsEnd" ${ts.st==="end"?"disabled":""}><span class="tk-l">${ts.st==="wait"?"جارٍ فتح الميكروفون…":ts.st==="end"?"جارٍ إنهاء التصحيح…":"⏹ أنهيت"}</span><span class="ts-n" id="tsN">${tsCount()}</span><i class="ts-lv"><i id="tsLv"></i></i></button>`;}
function tsTabsHTML(){return `<div class="seg-ctl ts-tabs" role="group" aria-label="نوع التسميع">${[["p","تسميع مقطع"],["mb","مسابقة"],["old","السابقة"]].map(([k,n])=>`<button data-tstab="${k}" class="${tsTab===k?"on":""}" aria-pressed="${tsTab===k}">${n}</button>`).join("")}</div>`;}
// the buttons shared by the passage and the test
function tsBind(el){const on=(i,f)=>{const b=document.getElementById(i);if(b)b.onclick=f;};
  tsFit();
  on("tsDl",()=>{tsLoad();renderTasmi();}); on("tsEnd",()=>tsStop()); on("tsPz",tsPause); on("tsDg",tsSaveDiag);
  on("tsPeek",()=>{const i=Math.max(ts.peek,ts.pos)+1;if(i>=ts.seq.length)return;ts.peek=i;ts.hint++;if(tsHide||ts.mb)ts.pk.add(ts.seq[i]);tsPaint();});
  el.querySelectorAll("[data-tstab]").forEach(b=>b.onclick=()=>{if(tsTab===b.dataset.tstab)return;ts=null;tsErr="";tsTab=b.dataset.tstab;renderTasmi();});
  tsActBind(el);tsPops(el);}
// an answer given in the small window redraws the page: the word stays where it was on the screen
function tsActBind(el){const again=b=>{const w=b.closest(".ts-pop")&&document.querySelector("#v-tasmi .ts-on"),k=w&&w.dataset.ts,y=w&&w.getBoundingClientRect().top;renderTasmi();if(k){const n=document.querySelector(`#v-tasmi [data-ts="${k}"]`);if(n){window.scrollBy(0,n.getBoundingClientRect().top-y);n.focus({preventScroll:true});}}};
  el.querySelectorAll("[data-tslog]").forEach(b=>b.onclick=()=>{const id=b.dataset.tslog,m=tsNotes().find(x=>x.id===id);if(!m)return;
    if(m.ks.length>5)[...new Set(m.ks.map(k=>+k.split(":")[0]))].forEach(a=>addMistake(ts.r.s,a,null));else m.ks.forEach(k=>{const [a,w]=k.split(":").map(Number);addMistake(ts.r.s,a,w);});
    ts.log.add(id);tlMark(ts);again(b);toast("سُجّل في الأخطاء");});
  el.querySelectorAll("[data-tsno]").forEach(b=>b.onclick=()=>{const m=tsNotes().find(x=>x.id===b.dataset.tsno);if(m&&m.t==="p")m.ks.forEach(k=>ts.pk.delete(k));else if(m&&/[xc]/.test(m.t)){(ts.no=ts.no||[]).push(m.id);ts.ext=ts.ext.filter(x=>x.t+x.k!==m.id);}else if(m){(ts.no=ts.no||[]).push(...m.ks);m.ks.forEach(k=>{ts.seen.add(k);ts.bad.delete(k);});}tlMark(ts);tsRegrade(ts);again(b);});}
function renderTasmi(){const el=document.getElementById("v-tasmi");
  if(!Q){el.innerHTML=`<p class="help">جارٍ التحميل…</p>`;loadQ().then(()=>{if(view==="tasmi")renderTasmi();}).catch(()=>{el.innerHTML=`<p class="help">تعذّر تحميل المصحف.</p>`;});return;}
  if(!tsEng&&!tsLd&&!tsErr&&tsReadyBefore())tsLoad();
  if(tsTab==="mb"){mbRender(el);return;}
  if(tsTab==="old"&&!ts){tlRender(el);return;}const old=tsTab==="old";
  if(!tsR){const [s,a,a2]=tsPage(mPage);tsR={s,a,a2};}
  const r=ts?ts.r:tsR,L=lastAya(r.s),run=ts&&ts.st!=="done";
  el.innerHTML=`<div class="tk-top"><button class="icon-nav" id="tsBack" aria-label="رجوع">→</button><div class="grow"><div class="tk-t">التسميع <span class="ts-beta">تجريبي</span></div><div class="meta">سورة ${esc(SURAHS[r.s-1][0])} ${r.a}–${r.a2} · قالون${old&&ts.id?" · "+esc(tlWhen(ts.id)):""}</div></div></div>
    ${run||old?"":tsTabsHTML()+`<div class="card ts-set"><div class="tk-row"><select id="tsS" aria-label="السورة">${surOpts(r.s)}</select></div><div class="tk-row"><label class="meta">من آية <input type="number" id="tsA" min="1" max="${L}" value="${r.a}"></label><label class="meta">إلى آية <input type="number" id="tsA2" min="1" max="${L}" value="${r.a2}"></label></div>
      <label class="setting" style="cursor:pointer;margin-top:8px"><span class="meta" style="color:var(--ink)">أخفِ الآيات، وتظهر الكلمات حين أقرؤها</span><input type="checkbox" id="tsHide" ${tsHide?"checked":""} style="width:22px;height:22px;flex:none"></label>
      <div class="meta" style="color:var(--ink);margin:10px 0 4px">مواضيع الآيات</div><div class="seg-ctl ts-tabs" role="group" aria-label="مواضيع الآيات">${[[1,"سطر عنوان"],[2,"لون"],[0,"بلا"]].map(([k,n])=>`<button data-tsth="${k}" class="${tsTh===k?"on":""}" aria-pressed="${tsTh===k}">${n}</button>`).join("")}</div></div>`}
    ${ts&&ts.st==="done"?tsAutoHTML(ts)+tsResHTML():""}
    ${!ts&&!old&&tsOpenMark()?(m=>`<div class="card mt-due" style="margin-bottom:10px"><div class="grow"><b>تسميع لم يكتمل</b><span>${esc(SURAHS[m.r.s-1][0])} ${m.r.a}–${m.r.a2} · وصلت إلى الآية ${m.at.split(":")[0]}</span></div><button class="mt-due-b" id="tsOpenGo">أكمل</button><button class="linkbtn sm" id="tsOpenNo" aria-label="تجاهل">✕</button></div>`)(tsOpenMark()):""}
    ${tsErr?`<p class="ts-err" role="alert">${esc(tsErr)}</p>`:""}
    ${old?"":tsLoadHTML()}
    ${tsEng&&!ts?`<p class="help">اقرأ من حفظك بصوت واضح وترتيل متوسط. يُنبَّه إلى الكلمة أو الحركة المختلفة، والمتروك، والزيادة، وما قُرئ برواية حفص. ولا يُنبَّه إلى أحكام التجويد، ولا إلى إسكان الهاء في «وَهْوَ» وتسهيل الهمزة، فالمحرّك لا يميّزهما. وقد يفوته خطأ خفيف.</p>`:""}
    ${tsTextHTML()}
    ${tsEng?`<div class="tk-bar ts-bar">${run?tsRunHTML()
      :`${tsCanGo(ts)?`<button class="tk-inc" id="tsCont"><span class="tk-l">▶ أكمل من حيث وقفت</span></button><button class="tk-dec" id="tsGo" style="min-height:48px">أعد من الأول</button>`:`<button class="tk-inc" id="tsGo"><span class="tk-l">🎙 ${ts?"أعد التسميع":"ابدأ التسميع"}</span></button>`}`}</div>`:""}`;
  const on=(i,f)=>{const b=document.getElementById(i);if(b)b.onclick=f;};
  on("tsBack",()=>{if(old){ts=null;renderTasmi();window.scrollTo(0,0);return;}const k=tsBackTk;tsBackTk=null;tsStop(true);ts=null;const x=k&&state.rv.find(y=>y.k==="t"&&tkKey(y)===k);if(x)tkOpen(x);else setView("mushaf");});
  on("tsGo",()=>{tsErr="";if(old){tsTab="p";tsR={...ts.r};}tsStart();});
  const hd=document.getElementById("tsHide");if(hd)hd.onchange=()=>{tsHide=hd.checked;try{localStorage.setItem("quran-tshide",tsHide?"1":"0");}catch(e){}};
  el.querySelectorAll("[data-tsth]").forEach(b=>b.onclick=()=>{tsTh=+b.dataset.tsth;try{localStorage.setItem("quran-tsth",b.dataset.tsth);}catch(e){}renderTasmi();});
  const S=document.getElementById("tsS");if(S){const A=document.getElementById("tsA"),B=document.getElementById("tsA2");
    S.onchange=()=>{const s=+S.value;tsR={s,a:1,a2:Math.min(lastAya(s),10)};ts=null;tsErr="";renderTasmi();};
    const up=f=>{const c=v=>Math.min(L,Math.max(1,Math.round(Number(v))||1));let a=c(A.value),b=c(B.value);if(b<a){if(f)b=a;else a=b;}tsR={s:r.s,a,a2:b};ts=null;tsErr="";renderTasmi();};A.onchange=()=>up(true);B.onchange=()=>up(false);}
  on("tsCont",tsContinue);on("tsOpenGo",()=>{const m=tsOpenMark();if(!m)return;tsTab="old";renderTasmi();tlOpen(m.id);});on("tsOpenNo",()=>{tsUnmark();renderTasmi();});
  on("tsAutoUndo",tsAutoUndo);
  tsBind(el);}
document.addEventListener("visibilitychange",()=>{if(document.hidden&&ts&&ts.st==="rec"&&!ts.paused){tsKeep(ts);tsStop();}});

// حفظ + مراجعة: a recitation that covers a portion due for review today counts as its review.
// The grade comes from the recitation: nothing noted → "متقن", 1–2 notes → "متوسط", more → "صعب".
let tsRevUndo=null;
// The recitations of today add up: a portion due today counts as reviewed once 90% of it (by length) was recited today,
// in one recitation or several, on this device or another. A recitation counts if almost all of it was heard (85%).
// Grade: the notes that fall in the portion (exact for the recitation just made; for a kept line, its notes shared by length).
function tsDayLines(local){const t=today(),skip=tsSkip(),seen=new Set(),out=[];
  (local||[]).filter(m=>!m.u||m.u===tlWho()).concat(state.tsl||[]).forEach(m=>{if(!m||!m.r||seen.has(m.id))return;seen.add(m.id);
    if(m.mb||skip.includes(m.id)||dayStr(new Date(m.id))!==t||!m.n||m.h<m.n*.85)return;out.push(m);});return out;}
function tsApply(lines,T){const t=today(),done=[],part=[];
  Object.entries(state.items).forEach(([id,it])=>{if(it.last===t||!((it.due&&it.due<=t)||isRecent(it)))return;   // due today, or in «المراجعة القريبة» (every day)

    const L=lines.filter(m=>m.r.s===it.s&&m.r.a<=it.to&&m.r.a2>=it.from);if(!L.length)return;
    const iv=L.map(m=>[Math.max(m.r.a,it.from),Math.min(m.r.a2,it.to)]).sort((x,y)=>x[0]-y[0]),mg=[];
    iv.forEach(x=>{const l=mg[mg.length-1];if(l&&x[0]<=l[1]+1)l[1]=Math.max(l[1],x[1]);else mg.push([...x]);});
    const all=rangeH(it.s,it.from,it.to)||1,cov=mg.reduce((z,x)=>z+rangeH(it.s,x[0],x[1]),0),pct=cov/all;
    if(pct<.9){part.push({lab:labelOf(it),pct:Math.round(pct*100)});return;}
    let n=0,est=false;L.forEach(m=>{const o=[Math.max(m.r.a,it.from),Math.min(m.r.a2,it.to)];
      if(T&&m.id===T.id)n+=tsNotes(T).filter(x=>x.t!=="p"&&x.ks.some(k=>{const a=+k.split(":")[0];return a>=o[0]&&a<=o[1];})).length;
      else {est=true;n+=Math.round(Math.max(0,m.c||0)*rangeH(m.r.s,o[0],o[1])/(rangeH(m.r.s,m.r.a,m.r.a2)||1));}});
    done.push(tsRevItem(id,it,n,est));});
  return {done,part,used:[...new Set(lines.map(m=>m.id))]};}
function tsAutoRev(T){T.auto=null;if(HUF()||T.mb||!T.r)return;const t=today();
  if(!T.id)T.id=Date.now();const me={id:T.id,r:{...T.r},n:T.seq.length,h:T.seen.size,c:tsNotes(T).length,nn:(T.no||[]).length,mb:false};
  const before={items:JSON.parse(JSON.stringify(state.items)),log:state.log[t],rH:state.rH[t],rvd:JSON.stringify((state.rvd||{})[t]||null)};
  if(me.h&&!(state.tsl||[]).some(x=>x.id===me.id)){state.tsl=normTsl((state.tsl||[]).concat([me]));save();}
  const lines=tsDayLines([me]);const R=tsApply(lines,T);T.auto=R;
  if(R.done.length){pruneLog();save();tsRevUndo=before;}}
function tsAutoHTML(T){const R=T&&T.auto;if(!R||(!R.done.length&&!R.part.length))return "";const K={easy:"متقن",mid:"متوسط",hard:"صعب"};
  return `<div class="card ts-auto" role="status">${R.done.length?`<b>حُسبت مراجعة اليوم</b><ul>${R.done.map(x=>`<li><span>${esc(x.lab)}</span><span class="ts-auto-k ${x.kind}">${K[x.kind]}${x.n?` · ${x.n} ${x.n===1?"ملاحظة":"ملاحظات"}`:""}</span><span class="meta">القادمة بعد ${daysTxt(x.next)}</span></li>`).join("")}</ul><button class="linkbtn sm" id="tsAutoUndo">تراجع: لا تحسبها</button>`:""}
    ${R.part.length?`<p class="help" style="margin:${R.done.length?"8px":"0"} 0 0"><b>من مراجعة اليوم:</b> ${R.part.map(x=>`سمّعت اليوم ${x.pct}% من ${esc(x.lab)}`).join("، ")}. يُحسب المقطع مراجعةً حين تسمّع 90% منه اليوم، في تسميع واحد أو أكثر.</p>`:""}</div>`;}
function tsRevBack(){const t=today(),b=tsRevUndo;state.items=b.items;if(b.log)state.log[t]=b.log;else delete state.log[t];if(b.rH)state.rH[t]=b.rH;else delete state.rH[t];if(b.rvd!==undefined){const v=JSON.parse(b.rvd);state.rvd=state.rvd||{};if(v)state.rvd[t]=v;else delete state.rvd[t];}tsRevUndo=null;}
function tsAutoUndo(){if(!tsRevUndo)return;tsRevBack();if(ts)ts.auto=null;save();if(view==="tasmi")renderTasmi();toast("لم تُحسب مراجعة");}
// «ليس خطأ» on the recitation just counted: the grade and the next date are worked out again without that note
function tsRegrade(T){if(!T.auto||!T.auto.done.length||!tsRevUndo)return;const K={easy:"متقن",mid:"متوسط",hard:"صعب"},was=T.auto.done.map(x=>x.kind).join();tsRevBack();tsAutoRev(T);save();
  const d=T.auto?T.auto.done:[];if(d.length&&d.map(x=>x.kind).join()!==was)toast("صار التقييم: "+[...new Set(d.map(x=>K[x.kind]))].join("، "));}
// the grade follows the length: in about one page 0 notes = متقن, 1–2 = متوسط; in ten pages up to 3 = متقن, up to 10 = متوسط
// est: the notes were shared out by length (a kept line, not the recitation itself): never graded «صعب» on a guess
function tsRevItem(id,it,n,est){const t=today(),pg=Math.max(1,itemH(it)*604/60);let kind=n<=Math.floor(pg*.3)?"easy":n<=Math.max(2,Math.round(pg))?"mid":"hard";if(est&&kind==="hard")kind="mid";
  if(kind==="hard"){it.level=0;it.due=addDays(t,1);}else if(kind==="mid"){it.level=Math.max(0,Math.min(it.level,INTERVALS.length-1));it.due=addDays(t,Math.max(1,Math.round(INTERVALS[it.level]/2)));}
  else{it.level=Math.min(it.level+1,INTERVALS.length-1);it.due=addDays(t,INTERVALS[it.level]);}
  it.last=t;it.reviews=(it.reviews||0)+1;state.log[t]=(state.log[t]||0)+1;state.rH[t]=(state.rH[t]||0)+itemH(it);
  rvdAdd(it,"t",kind,n);
  return {id,kind,n,lab:labelOf(it),next:diffDays(it.due,t)};}
// when the app opens: today's recitations (kept on this device, or the lines of the account) that were not counted yet.
// The lines of this device go up with the account first (only the short line: no sounds, no voice).
let tsCaught=false;
function tsCatchUp(){if(tsCaught||typeof tlTx!=="function"||typeof indexedDB==="undefined")return;tsCaught=true;const t=today();
  tlTx("readonly",M=>M.getAll()).catch(()=>[]).then(L0=>{L0=(L0||[]).filter(m=>m&&m.r&&(!m.u||m.u===tlWho()));
    const have=new Set((state.tsl||[]).map(m=>m.id)),add=L0.filter(m=>!have.has(m.id));
    if(add.length){state.tsl=normTsl((state.tsl||[]).concat(add.map(m=>({id:m.id,r:m.r,n:m.n,h:m.h,t:m.t,c:m.c,nn:(m.no||[]).length,mb:m.mb}))));save();}
    if(HUF())return;const before={items:JSON.parse(JSON.stringify(state.items)),log:state.log[t],rH:state.rH[t],rvd:JSON.stringify((state.rvd||{})[t]||null)};
    const R=tsApply(tsDayLines(L0),null);if(!R.done.length)return;pruneLog();save();tsRevUndo=before;render();
    toast(R.done.length===1?"حُسب تسميعك اليوم مراجعةً: "+R.done[0].lab:"حُسب تسميعك اليوم مراجعةً لـ "+R.done.length+" مقاطع",true);
    const u=document.getElementById("undoBtn");if(u)u.onclick=()=>{tsAutoUndo();try{localStorage.setItem("quran-tsskip",JSON.stringify(tsSkip().concat(R.used).slice(-60)));}catch(e){}hideToast();render();};}).catch(e=>console.error("tasmi",e));}
function tsSkip(){try{return JSON.parse(localStorage.getItem("quran-tsskip")||"[]");}catch(e){return [];}}
