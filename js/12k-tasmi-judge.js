// ---- The judge of «التسميع»: compares what the engine heard, sound by sound, with the Qalun text ----
// The engine's own memorization rules forgive most small slips. Here the heard sounds are aligned with the expected words
// (the reciter may go back and repeat, or jump ahead), and each word that sounds different is weighed on the sound itself:
// how much better the heard form explains the audio than the written one (nats). Words that differ in Hafs are weighed Qalun against Hafs.
const TJ={hafs:8,word:6,omit:9,jump:3.2,extra:14,fix:10};
const TJ_V="aiuAIU",TJ_S={A:"a",I:"i",U:"u","ں":"ن"};
const tjFold=s=>s.replace(/[AIUں]/g,c=>TJ_S[c]).replace(/نب/g,"مب").replace(/(.)\1/g,"$1");
const TJ_NEAR=["سصثز","تطد","ضدظ","ذزظ","حهخ","ءعه","قكغ","نم"];
function tjSub(a,b){if(a===b)return 0;const x=TJ_S[a]||a,y=TJ_S[b]||b;if(x===y)return .15;const va=TJ_V.includes(a),vb=TJ_V.includes(b);if(va&&vb)return .6;if(va!==vb)return 1.6;return TJ_NEAR.some(g=>g.includes(x)&&g.includes(y))?.7:1.1;}
// ev = the evidence cells of the session; words = [{k, p, forms, riw:[qalun forms, hafs forms]|null}] in order; tokens = token id -> sound
const TJ_C=(()=>{let m=null;return (a,b)=>{m=m||new Map();const k=a+b;let v=m.get(k);if(v===undefined)m.set(k,v=tjSub(a,b));return v;};})();
function tjFrames(ev,tokens){
  const ph=[],rows=[];const id={};tokens.forEach((c,i)=>{if(c)id[c]=i;});const bar=id["|"];const V=tokens.length;
  ev.forEach(e=>{e.phonemes.forEach(p=>{if(p.p==="|"){if(ph.length)ph[ph.length-1].bar=true;}else if(id[p.p])ph.push({p:p.p,start:p.start,end:p.end,conf:p.conf});});
    const P=e.posteriors;if(P)for(let r=0;r<P.nFrames;r++){const m=new Float32Array(V);let sum=0,n=0;for(let j=0;j<P.k;j++){const i=P.ids[r*P.k+j],q=P.probs[r*P.k+j];if(!(q>0))continue;m[i===bar?0:i]+=q;sum+=q;n++;}
      const fl=Math.max(1e-7,Math.max(0,1-sum)/Math.max(1,V-n));for(let i=0;i<V;i++)m[i]=Math.log(Math.max(m[i],fl));rows[P.startFrame+r]=m;}});
  return {ph:tjGhost(ph,rows,tokens),rows,id};}
// After a pause the engine sometimes writes nothing for words that were said: only traces are left under the blank. In a long blank,
// a chain of such traces is added as faint sounds (g:true): enough to know that the words were said, not to judge them.
function tjGhost(ph,rows,tokens){const out=[];const bar=tokens.indexOf("|");
  ph.forEach((p,i)=>{out.push(p);const n=ph[i+1];if(!n||n.start-p.end<20)return;const c=[];
    for(let t=p.end+1;t<n.start;t++){const m=rows[t];if(!m)continue;let b=0,v=-99;for(let j=1;j<m.length;j++)if(j!==bar&&m[j]>v){v=m[j];b=j;}if(v<-4.2)continue;const l=c[c.length-1];if(l&&l.p===tokens[b]){l.end=t;l.conf=Math.max(l.conf,Math.exp(v));}else c.push({p:tokens[b],start:t,end:t,conf:Math.exp(v),g:true});}
    if(c.length>1&&c[c.length-1].p===n.p)c.pop();
    if(new Set(c.filter(x=>!TJ_V.includes(x.p)).map(x=>x.p)).size>=4)out.push(...c);});return out;}
function tjNll(F,str,from,to){const L=[...str].map(c=>F.id[c]);const M=2*L.length+1,lab=j=>j&1?L[j>>1]:0;let a=new Float64Array(M).fill(-1e9);let first=true;
  const add=(x,y)=>{const m=Math.max(x,y);return m<-1e8?m:m+Math.log1p(Math.exp(-Math.abs(x-y)));};
  for(let t=Math.max(0,from);t<to;t++){const R=F.rows[t];if(!R)continue;const b=new Float64Array(M).fill(-1e9);
    if(first){b[0]=R[0];if(M>1)b[1]=R[lab(1)];first=false;}
    else for(let j=0;j<M;j++){let v=a[j];if(j)v=add(v,a[j-1]);if(j>1&&(j&1)&&lab(j)!==lab(j-2))v=add(v,a[j-2]);b[j]=v<-1e8?-1e9:v+R[lab(j)];}
    a=b;}
  return -(M>1?add(a[M-1],a[M-2]):a[0]);}
// where in the passage each heard sound falls: Viterbi over the expected sounds, with jumps to the start of any word
function tjAlign(ph,words){
  const E=[],at=[],st=[];words.forEach((w,i)=>{st.push(E.length);[...w.p].forEach(c=>{E.push(c);at.push(i);});});const N=E.length,T=ph.length;st.push(N);
  const S=N+1,INF=1e9;let c=new Float32Array(S).fill(INF);const op=[];const from=[];
  const cost={};ph.forEach(p=>{if(!cost[p.p])cost[p.p]=Float32Array.from(E,e=>TJ_C(e,p.p));});const start=new Uint8Array(S);st.forEach(x=>start[x]=1);
  const relax=(c,o,f)=>{let best=INF,bs=-1;for(let s=0;s<=N;s++)if(start[s]&&c[s]<best){best=c[s];bs=s;}          // leave a word only at its end
    let any=INF,as=-1;for(let s=0;s<=N;s++)if(c[s]<any){any=c[s];as=s;}
    const j1=best+TJ.jump,j2=any+TJ.jump+1.2;const J=Math.min(j1,j2),js=j1<=j2?bs:as;
    for(let s=0;s<=N;s++){if(start[s]&&s<N&&J<c[s]){c[s]=J;o[s]=3;f[s]=js;}if(s&&c[s-1]+.9<c[s]){c[s]=c[s-1]+.9;o[s]=2;f[s]=s-1;}}};
  c[0]=0;{const o=new Uint8Array(S),f=new Int32Array(S);relax(c,o,f);op.push(o);from.push(f);}
  for(let t=0;t<T;t++){const cp=cost[ph[t].p],n=new Float32Array(S).fill(INF),o=new Uint8Array(S),f=new Int32Array(S);
    for(let s=0;s<=N;s++){const i=c[s]+(s===0||s===N?.3:start[s]?.7:.9);if(i<n[s]){n[s]=i;o[s]=1;f[s]=s;}
      if(s){const m=c[s-1]+cp[s-1];if(m<n[s]){n[s]=m;o[s]=0;f[s]=s-1;}}}
    relax(n,o,f);op.push(o);from.push(f);c=n;}
  let s=0;for(let i=1;i<=N;i++)if(c[i]<c[s])s=i;
  // back: visits = runs over the words, in time order, with the heard sounds of each
  const path=[];let t=T;while(t>0||(s>0&&op[t][s]!==0&&from[t][s]!==s)){const o=op[t][s],f=from[t][s];if(o===0&&t>0){path.push([0,s-1,t-1]);s=f;t--;}else if(o===1&&t>0){path.push([1,s,t-1]);t--;}else if(o===2){path.push([2,s-1,-1]);s=f;}else if(o===3){path.push([3,s,-1]);s=f;}else break;}
  path.reverse();const vis=[];let cur=null;
  for(const [o,e,h] of path){if(o===3){cur=null;continue;}if(o===1){if(cur&&e>st[cur.w]&&e<st[cur.w+1])cur.h.push(h);continue;}
    const w=at[e];if(!cur||cur.w!==w||(o===0&&e<cur.e)){cur={w,h:[],m:0,del:0,e:-1};vis.push(cur);}cur.e=e;if(o===0){cur.h.push(h);cur.m++;}else cur.del++;}
  return vis;}
// the heard sounds as Arabic letters, to show the reciter what was heard
function tjText(ph){const H={a:"\u064e",i:"\u0650",u:"\u064f",A:"\u064eا",I:"\u0650ي",U:"\u064fو"};let o="",v=true;ph.forEach((p,i)=>{const c=p.p;if(v&&H[c]&&!"aiu".includes(c))o+="ا";o+=H[c]||(c==="ں"?"ن":c);v=!!p.bar;if(p.bar&&i<ph.length-1)o+=" ";});
  return o.replace(/(^| )ء(?=[\u064e\u064f])/g,"$1أ").replace(/(^| )ء(?=\u0650)/g,"$1إ").replace(/أ\u064eا/g,"آ");}
// how well a run of sounds fits somewhere inside a string of expected sounds (cost per sound): a run that does is a repeated or false start
function tjFit(run,str){const E=[...str];let c=new Float32Array(E.length+1);for(const p of run){const n=new Float32Array(E.length+1);n[0]=c[0]+.9;for(let j=1;j<=E.length;j++)n[j]=Math.min(c[j]+.9,c[j-1]+TJ_C(E[j-1],p.p),n[j-1]+.9);c=n;}return Math.min(...c)/run.length;}
// -> {seen, ok: Sets of k, bad:[{k,t:"h"|"w"|"o",llr,heard}], ext:[{k,t:"x"|"c",heard}]}; t: read as Hafs | another word or vowel | left out.
// ext: x = words that are not in the text, said after the word k; c = the word k was said wrong, then put right.
// tail, head = how many words at the end (still being read) and at the start of a window are not judged
function tjJudge(F,words,tail,head){
  const out={seen:new Set(),bad:[],ok:new Set(),ext:[],dbg:[]};if(!F.ph.length)return out;const vis=tjAlign(F.ph,words);
  const ok=v=>v.m>=Math.max(1,(v.m+v.del)*.5);const good=vis.filter(ok);if(!good.length)return out;
  const faint=v=>v.h.some(i=>F.ph[i].g);const last=new Map(),prev=[];const end=good[good.length-1];good.forEach((v,i)=>{if(i>=(head||0)&&i<good.length-(tail||0)&&!(v===end&&v.w<words.length-1)){const f=faint(v);if(f&&last.has(v.w))return;if(last.has(v.w)&&!faint(last.get(v.w)))prev.push(last.get(v.w));last.set(v.w,v);}out.seen.add(words[v.w].k);});
  const J=(v)=>{const W=words[v.w];if(W.skip||faint(v))return null;const i0=v.h[0],i1=v.h[v.h.length-1];const A=F.ph[i0-1],B=F.ph[i1+1];const near=A&&F.ph[i0].start-A.end<40,nb=B&&B.start-F.ph[i1].end<40;
    const fr=near?A.start:Math.max(0,F.ph[i0].start-6),to=nb?B.end+1:F.ph[i1].end+7;const pre=near?A.p:"",post=nb?B.p:"";
    const sc=f=>{let s=pre+f+post;return tjNll(F,s,fr,to);};// a case vowel that was said has to be the right one: the forms of a stop count only when no vowel was heard at the end
    const said=/[aiu]$/.test(v.h.map(i=>F.ph[i].p).join(""));const min=L0=>{const L=said?L0.filter((f,i)=>!i||!L0.some(g=>g.length===f.length+1&&g.startsWith(f)&&/[aiu]$/.test(g))):L0;let b=[1e9,""];L.forEach(f=>{const x=sc(f);if(x<b[0])b=[x,f];});return b;};
    const heard=v.h.map(i=>F.ph[i].p).join("");
    if(W.riw){const [q,qf]=min(W.riw[0]),[h,hf]=min(W.riw[1]);if(qf!==hf){const l=q-h;out.dbg.push([W.k,"riw",+l.toFixed(1),heard,hf]);if(l>TJ.hafs&&!W.same)return {k:W.k,t:"h",llr:l,heard};}
      else out.dbg.push([W.k,"riw=",0,heard]);}
    const forms=W.riw?[...W.riw[0],...W.riw[1],...(W.wasl||[])]:W.forms;const fh=tjFold(heard);
    if(forms.some(f=>/[aiu][نں]$/.test(f)&&tjFold(f.slice(0,-1))===fh))return null;      // tanween merged into the next word
    if(forms.some(f=>tjFold(f)===fh)||(W.wasl&&W.wasl.some(f=>tjFold(f)===fh.replace(/^[ن]?[aiu]/,""))))return null;
    const [x]=min(forms),l=x-sc(heard);const hd=v.h.map(i=>F.ph[i]);out.dbg.push([W.k,"w",+l.toFixed(1),heard,forms[0]]);
    return l>TJ.word?{k:W.k,t:"w",llr:l,heard,say:tjText(hd)}:null;};
  const txt=v=>v.h.map(i=>F.ph[i].p).join(""),frag=v=>words[v.w].forms.some(f=>tjFold(f).includes(tjFold(txt(v)).replace(/[aiu]$/,"")));
  last.forEach(v=>{let b=J(v);const old=prev.filter(x=>x.w===v.w);if(b&&b.t==="w"&&frag(v)&&old.some(x=>!J(x)))b=null;          // a repeat that was cut short
    if(b){out.bad.push(b);return;}out.ok.add(words[v.w].k);
    const c=old.filter(x=>!frag(x)).map(J).find(x=>x&&x.llr>TJ.fix);if(c)out.ext.push({k:c.k,t:"c",llr:c.llr,heard:tjText(old.find(x=>txt(x)===c.heard).h.map(i=>F.ph[i]))});});if(!last.size)return out;
  // sounds between two heard words that belong to no word of the passage
  for(let i=Math.max(1,head||0);i<good.length-(tail||0);i++){const a=good[i-1],b=good[i],x0=a.h[a.h.length-1]+1,x1=b.h[0];const run=F.ph.slice(x0,x1).filter(p=>!p.g);if(run.length<2||!run.some(p=>TJ_V.includes(p.p)))continue;
    const n=run.length,cf=run.reduce((x,p)=>x+(p.conf||0),0)/n;const near=[a.w-1,a.w,a.w+1,b.w-1,b.w,b.w+1].filter((w,j,L)=>words[w]&&L.indexOf(w)===j);
    if(near.some(w=>words[w].skip))continue;const fit=n<5?Math.min(...near.map(w=>tjFit(run,words[w].p))):tjFit(run,words.slice(Math.max(0,Math.min(a.w,b.w)-6),Math.max(a.w,b.w)+4).map(w=>w.p).join("")),far=n<5?1:tjFit(run,words.map(w=>w.p).join(""));
    const A=F.ph[x0-1],B=F.ph[x1];const l=n>12||B.start-A.end>400?99:tjNll(F,A.p+B.p,A.start,B.end+1)-tjNll(F,A.p+run.map(p=>p.p).join("")+B.p,A.start,B.end+1);
    out.dbg.push([words[a.w].k,"x",+l.toFixed(1),run.map(p=>p.p).join(""),+fit.toFixed(2),+cf.toFixed(2)]);
    if(l>TJ.extra&&cf>.55&&fit>(n<5?.12:.3)&&far>.12)out.ext.push({k:words[a.w].k,t:"x",llr:l,n,heard:tjText(run)});}
  const hi=Math.max(...last.keys()),lo=Math.min(...last.keys());
  // a word never heard, between two that were: does the sound there really go without it?
  const vs=[...last.values()].sort((x,y)=>x.w-y.w);
  for(let i=1;i<vs.length;i++){const a=vs[i-1],b=vs[i];if(b.w===a.w+1)continue;const mid=[];for(let w=a.w+1;w<b.w;w++)if(!out.seen.has(words[w].k))mid.push(w);if(!mid.length)continue;
    let l=99;const p=F.ph[a.h[a.h.length-1]],n=F.ph[b.h[0]];if(mid.length<4&&n.start>p.end&&n.start-p.end<150)l=Math.min(...["p","f"].map(z=>tjNll(F,p.p+mid.map(w=>z==="p"?words[w].p:words[w].forms[words[w].forms.length-1]).join("")+n.p,p.start,n.end+1)))-tjNll(F,p.p+n.p,p.start,n.end+1);
    out.dbg.push([words[mid[0]].k,"o",+l.toFixed(1),mid.length]);if(l>TJ.omit)mid.forEach(w=>out.bad.push({k:words[w].k,t:"o",llr:l}));}
  return out;}
// the expected words of a Qalun passage, from tasmi/ref.json (R = {"s:a": ayah}), tasmi/map.json and the Qalun text (T = ayat of the surah)
const TJ_MQ=/^([اأ]لم|[اأ]لمص|[اأ]لر|[اأ]لمر|كهيعص|طه|طسم|طس|يس|ص|حم|عسق|ق|ن)$/;
function tjWords(R,map,T,s,a,a2){const o=[],by={};map.m[s-1].forEach((W,h)=>{const y=R[s+":"+(h+1)];let P=null;W.forEach((v,i)=>{const n=Math.abs(v),q=Math.floor(n/1000);if(!v||q<a||q>a2)return;P=P||y.p.split("|");
    const w=n%1000-1,k=q+":"+w,riw=tjRiw(map.r[s+":"+k]);if(by[k]){by[k].p+=P[i];by[k].riw=null;by[k].skip=true;return;}
    const x=(T[q-1]||"").split(" ")[w]||"",bare=x.replace(/ٱ/g,"ا").replace(/[^\u0621-\u064a]/g,"").replace(/ـ/g,"");
    const W0={k,p:P[i],riw,forms:[...new Set([P[i],...y.waqf[i],...y.iso[i]])],skip:q<3&&w<2&&TJ_MQ.test(bare)};
    if(/^[\u06de ]*\u0627[\u064e-\u0650]?[\u06ec\u06ea]/.test(x)||/^ء[aiu]ل/.test(P[i]))W0.wasl=[...new Set([...W0.forms,...(riw?[...riw[0],...riw[1]]:[])].filter(f=>/^ء[aiu]/.test(f)).map(f=>f.slice(2)))];
    if(W0.wasl&&!riw)W0.forms.push(...W0.wasl);
    // what the engine cannot hear: the sakin haa of وَهْوَ فَهْيَ, and an eased hamza
    if(riw)W0.same=tjDeaf(riw[0],riw[1]);
    o.push(by[k]=W0);});});return o;}
// النبيء: the engine writes its long vowel as يّ + i
function tjRiw(r){return r?[[...new Set([...r[0],...r[0].map(f=>f.replace(/Iء/g,"iيiء"))])],r[1]]:null;}
function tjDeaf(q,h){const z=f=>tjFold(f).replace(/ه[uiء]*(?=[وي])/g,"ه");const hz=f=>z(f).replace(/ء[aiu]?/g,"");const st=f=>z(f).replace(/ء/g,"");
  if(q.some(a=>h.some(b=>z(a)===z(b)&&/ه[وي]/.test(z(a)))))return true;
  const nh=f=>(f.match(/ء/g)||[]).length;return h.some(b=>q.some(a=>nh(a)<nh(b)&&(st(a)===st(b)||hz(a)===hz(b))));}
function tjTokens(ref){const t=[];ref.inventory.vocab.forEach(v=>t[v.id]=v.char);return t;}
