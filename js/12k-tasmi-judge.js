// ---- The judge of «التسميع»: compares what the engine heard, sound by sound, with the Qalun text ----
// The engine's own memorization rules forgive most small slips. Here the heard sounds are aligned with the expected words
// (the reciter may go back and repeat, or jump ahead), and each word that sounds different is weighed on the sound itself:
// how much better the heard form explains the audio than the written one (nats). Words that differ in Hafs are weighed Qalun against Hafs.
const TJ={hafs:8,word:6,omit:9,jump:3.2,extra:14,fix:6,again:25,clear:4.5,vowel:3};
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
const tjStr=ph=>ph.map(p=>p.p).join("");
function tjEdit(a,b){let c=Array.from({length:b.length+1},(_,j)=>j*.9);for(let i=1;i<=a.length;i++){const n=[i*.9];for(let j=1;j<=b.length;j++)n[j]=Math.min(c[j]+.9,n[j-1]+.9,c[j-1]+TJ_C(a[i-1],b[j-1]));c=n;}return c[b.length];}
// a run of foreign sounds may hold, at its end (or start), a word of the text that was skipped by the alignment: how many sounds it takes, or 0
function tjHold(F,x0,x1,word,atEnd){let best=[.45,0,""];for(const f of new Set([word.p,...word.forms,...(word.wasl||[])])){if(f.length<4)continue;for(let n=Math.max(3,f.length-2);n<=Math.min(x1-x0,f.length+2);n++){const h=tjStr(atEnd?F.ph.slice(x1-n,x1):F.ph.slice(x0,x0+n)),e=tjEdit(f,h)/f.length;if(e<best[0])best=[e,n,f];}}
  const [,n,f]=best;if(!n)return 0;const i0=atEnd?x1-n:x0,i1=i0+n,A=F.ph[i0-1],B=F.ph[i1];const pre=A&&F.ph[i0].start-A.end<40?A:null,post=B&&B.start-F.ph[i1-1].end<40?B:null;const fr=pre?pre.start:F.ph[i0].start-6,to=post?post.end+1:F.ph[i1-1].end+7;
  const q=z=>tjNll(F,(pre?pre.p:"")+z+(post?post.p:""),fr,to);return q(f)-q(tjStr(F.ph.slice(i0,i1)))<=TJ.word?n:0;}
// the start of the word that holds the sound i, to show whole words
const tjHead=(ph,i)=>{let j=i;while(j>0&&!ph[j-1].bar&&ph[j].start-ph[j-1].end<20&&i-j<8)j--;return i-j<8?j:i;};
// -> {seen, ok: Sets of k, bad:[{k,t:"h"|"w"|"o"|"r"|"m",llr,heard}], ext:[{k,t:"x"|"c",heard}]}; t: read as Hafs | another word or vowel | left out.
// ext: x = words that are not in the text, said after the word k; c = the word k was said wrong, or passed over (om), then put right.
// r = other words were said in its place (say = those words). m = maybe another vowel. A c or x note may cover several words (ks).
// tail, head = how many words at the end (still being read) and at the start of a window are not judged
function tjJudge(F,words,tail,head){
  const out={seen:new Set(),bad:[],ok:new Set(),ext:[],dbg:[]};if(!F.ph.length)return out;const vis=tjAlign(F.ph,words);
  const ok=v=>v.m>=Math.max(1,(v.m+v.del)*.5);const good=vis.filter(ok);if(!good.length)return out;
  const faint=v=>v.h.some(i=>F.ph[i].g);const last=new Map(),prev=[];const end=good[good.length-1];
  // the reading ended on words that are not those of the text (not «صدق الله العظيم», and only when the passage was not finished)
  let trail=null;if(!tail&&end.w<words.length-1){const x0=end.h[end.h.length-1]+1,run=F.ph.slice(x0).filter(p=>!p.g);if(run.length>=8){const cf=run.reduce((x,p)=>x+(p.conf||0),0)/run.length,fit=tjFit(run,words.map(w=>w.p).join(""));out.dbg.push([words[end.w].k,"end",run.length,tjStr(run),+fit.toFixed(2),+cf.toFixed(2)]);if(cf>.55&&fit>.3&&!/^صaدaق/.test(tjStr(run)))trail={x0,run};}}good.forEach((v,i)=>{if(i>=(head||0)&&i<good.length-(tail||0)&&!(v===end&&v.w<words.length-1&&!trail)){const f=faint(v);if(f&&last.has(v.w))return;if(last.has(v.w)&&!faint(last.get(v.w)))prev.push(last.get(v.w));last.set(v.w,v);}out.seen.add(words[v.w].k);});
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
    // one sound said in place of another: how clearly it was heard, and what trace the written one left.
    // A vowel weighs little in the whole word, so it is judged on itself: clear -> a mistake, less clear -> «m», a maybe
    const own=(i,c)=>{const p=F.ph[i],P=F.ph[i-1],N=F.ph[i+1];let e=1e-7;for(let t=(P?P.end:p.start-3)+1;t<(N?N.start:p.end+3);t++)if(F.rows[t])e=Math.max(e,Math.exp(F.rows[t][F.id[c]]));return e;};
    let one=null;if(l>TJ.vowel)for(const f of forms){if(f.length!==heard.length)continue;const D=v.h.map((i,j)=>[F.ph[i].p,f[j],F.ph[i].conf,i]).filter(d=>tjFold(d[0])!==tjFold(d[1])).map(d=>[...d,own(d[3],d[1])]).filter(d=>TJ_V.includes(d[1])||d[4]<.3);if(D.length===1&&(!one||D[0][4]>one[4]))one=D[0];}
    const vw=one&&!W.riw&&TJ_V.includes(one[0])&&TJ_V.includes(one[1]),sure=one&&(vw?one[2]>=.7&&one[4]<=.1:l>TJ.clear&&one[2]>=.8&&one[4]<.02);
    const pass=vw&&/^[يتنء]u.a.[ai]/.test(W.p)&&one[0]!=="u"&&one[1]!=="u";          // يُبَدَّل and يُبَدِّل: the engine often takes one for the other
    if(vw&&(pass||l<=TJ.word&&!sure)&&one[2]>=.6&&one[4]<=.3)return {k:W.k,t:"m",llr:l,heard,say:tjText(hd)};
    return l>TJ.word||sure?{k:W.k,t:"w",llr:l,heard,say:tjText(hd)}:null;};
  const txt=v=>v.h.map(i=>F.ph[i].p).join(""),frag=v=>words[v.w].forms.some(f=>tjFold(f).includes(tjFold(txt(v)).replace(/[aiu]$/,"")));
  last.forEach(v=>{let b=J(v);const old=prev.filter(x=>x.w===v.w);if(b&&b.t!=="h"&&frag(v)&&old.some(x=>!J(x)))b=null;          // a repeat that was cut short
    if(b&&b.t!=="h"&&b.llr<TJ.again&&old.some(x=>x.m>=words[x.w].p.length*.6&&!J(x)))b=null;          // said right before: a blurred repeat is not a mistake
    // put right in a faint voice: enough to know that it was put right
    if(b&&b.t!=="h"){const i1=v.h[v.h.length-1];if(good.some(x=>x.w===v.w&&x.h[0]>i1&&faint(x)&&words[v.w].forms.some(f=>tjFold(f)===tjFold(txt(x))))){out.ok.add(words[v.w].k);out.ext.push({k:b.k,t:"c",llr:b.llr,i0:v.h[0],i1});return;}}
    if(b){out.bad.push(b);return;}out.ok.add(words[v.w].k);
    const c=old.filter(x=>!frag(x)).map(J).find(x=>x&&x.llr>TJ.fix);if(c){const h=old.find(x=>txt(x)===c.heard).h;out.ext.push({k:c.k,t:"c",llr:c.llr,i0:h[0],i1:h[h.length-1]});}});if(!last.size)return out;
  // sounds between two heard words that belong to no word of the passage
  for(let i=Math.max(1,head||0);i<good.length-(tail||0);i++){const a=good[i-1],b=good[i],x00=a.h[a.h.length-1]+1;let x0=x00,x1=b.h[0];
    if(b.w>a.w+1&&x1-x0>2){const got=w=>{const k=words[w].k;out.seen.add(k);out.ok.add(k);};for(let w=b.w-1;w>a.w;w--){if(words[w].skip||out.seen.has(words[w].k))break;const n=tjHold(F,x0,x1,words[w],true);if(!n)break;x1-=n;got(w);}for(let w=a.w+1;w<b.w;w++){if(words[w].skip||out.seen.has(words[w].k))break;const n=tjHold(F,x0,x1,words[w],false);if(!n)break;x0+=n;got(w);}}
    // words passed over the first time, then said after going back
    if(b.w>a.w+1&&b.w-a.w<7&&x1-x0<2&&!faint(a)&&!faint(b)){const mid=[];for(let w=a.w+1;w<b.w;w++)mid.push(w);const p=F.ph[x0-1],n=F.ph[x1];
      if(mid.every(w=>!words[w].skip&&!good.slice(0,i).some(v=>v.w===w)&&good.slice(i+1).some(v=>v.w===w&&!faint(v)))&&n.start-p.end<150&&b.m>=words[b.w].p.length*.6){
        const l=Math.min(...["p","f"].map(z=>tjNll(F,p.p+mid.map(w=>z==="p"?words[w].p:words[w].forms[words[w].forms.length-1]).join("")+n.p,p.start,n.end+1)))-tjNll(F,p.p+n.p,p.start,n.end+1);out.dbg.push([words[mid[0]].k,"oc",+l.toFixed(1),mid.length]);
        if(l>TJ.omit)out.ext.push({k:words[mid[0]].k,t:"c",llr:l,om:true,ks:mid.map(w=>words[w].k),i0:a.h[0],i1:b.h[b.h.length-1]});}}
    const run=F.ph.slice(x0,x1).filter(p=>!p.g);if(run.length<2||!run.some(p=>TJ_V.includes(p.p)))continue;
    // the word itself, said wrong and then said again at once
    if(run.length>3&&run.length<16){let c=null;for(const v of [b,a]){const W=words[v.w];if(W.skip||J(v))continue;const L=W.riw?[...W.riw[0],...W.riw[1],...W.forms]:W.forms,h=tjStr(run);if(Math.abs(W.p.length-h.length)>1||L.some(f=>tjFold(f)===tjFold(h)||tjFold(f).includes(tjFold(h).replace(/[aiu]$/,""))))continue;
        if(Math.min(...L.map(f=>tjEdit(f,h)/f.length))>.4)continue;const A=F.ph[x0-1],B=F.ph[x1];if(B.start-A.end>200)continue;const q=z=>tjNll(F,A.p+z+B.p,A.start,B.end+1),l=Math.min(...L.map(q))-q(h);if(l>TJ.fix&&(!c||l<c.llr))c={k:W.k,t:"c",llr:l,i0:x0,i1:x1-1};}
      if(c){out.ext.push(c);continue;}}
    const n=run.length,cf=run.reduce((x,p)=>x+(p.conf||0),0)/n;const near=[a.w-1,a.w,a.w+1,b.w-1,b.w,b.w+1].filter((w,j,L)=>words[w]&&L.indexOf(w)===j);
    if(near.some(w=>words[w].skip))continue;const fit=n<5?Math.min(...near.map(w=>tjFit(run,words[w].p))):tjFit(run,words.slice(Math.max(0,Math.min(a.w,b.w)-6),Math.max(a.w,b.w)+4).map(w=>w.p).join("")),far=n<5?1:tjFit(run,words.map(w=>w.p).join(""));
    const A=F.ph[x0-1],B=F.ph[x1];const l=n>12||B.start-A.end>400?99:tjNll(F,A.p+B.p,A.start,B.end+1)-tjNll(F,A.p+run.map(p=>p.p).join("")+B.p,A.start,B.end+1);
    out.dbg.push([words[a.w].k,"x",+l.toFixed(1),run.map(p=>p.p).join(""),+fit.toFixed(2),+cf.toFixed(2)]);
    if(l>TJ.extra&&cf>.55&&fit>(n<5?.12:.3)&&far>.12)out.ext.push({k:words[a.w].k,t:"x",llr:l,n,i0:x0,i1:x1-1,to:b.w});}
  if(trail)out.ext.push({k:words[end.w].k,t:"x",llr:99,n:trail.run.length,i0:trail.x0,i1:F.ph.length-1,to:-1});
  // one slip of several words is one note
  out.ext.sort((x,y)=>x.i0-y.i0);{const L=[],ix=new Map(words.map((w,i)=>[w.k,i]));for(const e of out.ext){const p=L[L.length-1];const gap=p&&p.t==="c"&&ix.get(e.k)>=ix.get(p.ks[p.ks.length-1])&&ix.get(e.k)-ix.get(p.ks[p.ks.length-1])<3?10:1;if(p&&!p.om&&!e.om&&e.t==="c"&&e.i0<=p.i1+gap&&(p.t==="c"||p.to===ix.get(e.k))){p.i1=Math.max(p.i1,e.i1);p.llr=Math.max(p.llr,e.llr);if(p.t==="c"){for(let w=ix.get(p.ks[p.ks.length-1])+1;w<=ix.get(e.k);w++)p.ks.push(words[w].k);}else{p.t="c";p.k=e.k;p.ks=[e.k];}}else{e.ks=e.ks||[e.k];L.push(e);}}out.ext=L;}
  out.ext.forEach(e=>{e.heard=tjText(F.ph.slice(tjHead(F.ph,e.i0),e.i1+1).filter(p=>!p.g));});
  const hi=Math.max(...last.keys()),lo=Math.min(...last.keys());
  // a word never heard, between two that were: does the sound there really go without it?
  const vs=[...last.values()].sort((x,y)=>x.w-y.w);
  for(let i=1;i<vs.length;i++){const a=vs[i-1],b=vs[i];if(b.w===a.w+1)continue;const mid=[];for(let w=a.w+1;w<b.w;w++)if(!out.seen.has(words[w].k))mid.push(w);if(!mid.length)continue;
    let l=99;const p=F.ph[a.h[a.h.length-1]],n=F.ph[b.h[0]];if(mid.length<4&&n.start>p.end&&n.start-p.end<150)l=Math.min(...["p","f"].map(z=>tjNll(F,p.p+mid.map(w=>z==="p"?words[w].p:words[w].forms[words[w].forms.length-1]).join("")+n.p,p.start,n.end+1)))-tjNll(F,p.p+n.p,p.start,n.end+1);
    out.dbg.push([words[mid[0]].k,"o",+l.toFixed(1),mid.length]);if(l>TJ.omit){const e=out.ext.find(e=>e.t==="x"&&e.k===words[a.w].k&&e.to===b.w);if(e)out.ext.splice(out.ext.indexOf(e),1);mid.forEach(w=>out.bad.push(e?{k:words[w].k,t:"r",llr:l,say:e.heard}:{k:words[w].k,t:"o",llr:l}));}}
  // the end of the ayah was replaced
  if(trail){const e=out.ext.find(e=>e.to===-1),y=words[end.w].k.split(":")[0],R=[];for(let w=end.w+1;w<words.length&&words[w].k.split(":")[0]===y;w++)if(!out.seen.has(words[w].k))R.push(words[w].k);if(e&&R.length){out.ext.splice(out.ext.indexOf(e),1);R.forEach(k=>out.bad.push({k,t:"r",llr:99,say:e.heard}));}}
  out.span=[words[lo].k,words[hi].k];
  return out;}
// ---- following the reciter: which words were really said ----
// The engine's own position runs ahead and leaps to a like passage further on, which would show words that were not said yet.
// Here a word counts only when its own sounds were heard, in order. ph = the last sounds; pos = the last word reached; pf = the frame where it ended.
// The next word needs only itself; a word a little further needs its neighbour too; a leap needs five words in a row.
function tjTrack(ph,words,pos,pf){const add=[];if(!ph.length)return {pos,pf,add};
  const N=words.length,rd=(lo,hi)=>{const W=words.slice(lo,hi);let n=0;const en=W.map(w=>n+=w.p.length);const vis=tjAlign(ph,W);
    return vis.map((v,i)=>{const w=W[v.w];if(!v.h.length)return null;const h=v.h.map(j=>ph[j].p).join(""),L=[...new Set([w.p,...w.forms,...(w.wasl||[]),...(w.riw?[...w.riw[0],...w.riw[1]]:[])])];
      const c=Math.min(...L.map(f=>tjEdit(f,h)/f.length));const left=en[v.w]-1-v.e,whole=i<vis.length-1||left<1||(left===1&&w.p.length>4)||L.some(f=>f.length>2&&tjEdit(f,h)<.2);
      return {w:lo+v.w,n:v.h.length,a:v.h[0],b:v.h[v.h.length-1],s:ph[v.h[0]].start,e:ph[v.h[v.h.length-1]].end,ok:whole&&(c<=.3||(w.skip&&v.m*2>=w.p.length))};}).filter(Boolean);};
  const take=v=>{add.push(v.w);if(v.w>pos)pos=v.w;pf=Math.max(pf,v.e);};
  const V=rd(Math.max(0,pos-30),Math.min(N,pos+5));
  V.forEach((v,i)=>{if(!v.ok||v.s<pf)return;const nx=V[i+1],pv=V[i-1];const pair=nx&&nx.ok&&nx.w===v.w+1&&nx.a-v.b<3&&nx.n+v.n>=7;
    if(v.w<=pos)add.push(v.w);else if(v.w===pos+1){if((pv&&pv.ok&&pv.w===pos&&v.a-pv.b<3)||v.n>=5||pair||(pos<0&&i===0))take(v);}else if(pair)take(v);});
  if(!add.length&&ph.length>=20){const P=ph.slice(-20);if(tjFit(P,words.slice(Math.max(0,pos-30),pos+5).map(w=>w.p).join(""))>.25){const G=rd(Math.max(0,pos-30),Math.min(N,pos+400));let j=G.length-1;if(j>=0&&!G[j].ok)j--;let i=j;while(i>0&&G[i].ok&&G[i-1].ok&&G[i-1].w===G[i].w-1&&G[i-1].s>=pf)i--;
      if(j-i>=4&&G[i].ok&&G[i].w>pos&&G.slice(i,j+1).reduce((x,v)=>x+v.n,0)>=20)for(;i<=j;i++)take(G[i]);}}
  return {pos,pf,add};}
// the sounds of the last cells, for tjTrack
function tjLast(ev,n){const o=[];for(let i=ev.length-1;i>=0&&o.length<n;i--)for(let j=ev[i].phonemes.length-1;j>=0;j--)if(ev[i].phonemes[j].p!=="|")o.push(ev[i].phonemes[j]);return o.reverse();}
// the expected words of a Qalun passage, from tasmi/ref.json (R = {"s:a": ayah}), tasmi/map.json and the Qalun text (T = ayat of the surah)
const TJ_MQ=/^([اأ]لم|[اأ]لمص|[اأ]لر|[اأ]لمر|كهيعص|طه|طسم|طس|يس|ص|حم|عسق|ق|ن)$/;
function tjWords(R,map,T,s,a,a2){const o=[],by={};map.m[s-1].forEach((W,h)=>{const y=R[s+":"+(h+1)];let P=null;W.forEach((v,i)=>{const n=Math.abs(v),q=Math.floor(n/1000);if(!v||q<a||q>a2)return;P=P||y.p.split("|");
    const w=n%1000-1,k=q+":"+w,riw=tjRiw(map.r[s+":"+k]);if(by[k]){by[k].p+=P[i];by[k].riw=null;by[k].skip=true;return;}
    const x=(T[q-1]||"").split(" ")[w]||"",bare=x.replace(/ٱ/g,"ا").replace(/[^\u0621-\u064a]/g,"").replace(/ـ/g,"");
    const W0={k,p:P[i],riw,forms:[...new Set([P[i],...y.waqf[i],...y.iso[i]])],skip:q<3&&w<2&&TJ_MQ.test(bare)};
    if(/^[\u06de ]*\u0627[\u064e-\u0650]?[\u06ec\u06ea]/.test(x)||/^ء[aiu]ل/.test(P[i]))W0.wasl=[...new Set([...W0.forms,...(riw?[...riw[0],...riw[1]]:[])].filter(f=>/^ء[aiu]/.test(f)).map(f=>f.slice(2)))];
    if(W0.wasl&&!riw)W0.forms.push(...W0.wasl);
    // a stop on ة that is heard as ت, and the ishmam of سيء سيئت, which the engine writes with an u
    if(/ت[aiu]$/.test(P[i])&&W0.forms.some(f=>f.endsWith("ه")))W0.forms.push(P[i].slice(0,-1));
    if(/ة$/.test(bare)&&W0.forms.some(f=>f.endsWith("ه")))W0.forms.push(...W0.forms.filter(f=>f.endsWith("ه")).map(f=>f.slice(0,-1)+"ت"));
    if(/^سيء/.test(P[i])){const g=f=>f.replace(/^سيء/,"سUء");W0.forms.push(...W0.forms.filter(f=>/^سيء/.test(f)).map(g));if(riw)riw[0].push(...riw[0].map(g));}
    // what the engine cannot hear: the sakin haa of وَهْوَ فَهْيَ, and an eased hamza
    if(riw)W0.same=tjDeaf(riw[0],riw[1]);
    o.push(by[k]=W0);});});return o;}
// النبيء: the engine writes its long vowel as يّ + i
function tjRiw(r){return r?[[...new Set([...r[0],...r[0].map(f=>f.replace(/Iء/g,"iيiء"))])],r[1]]:null;}
function tjDeaf(q,h){const z=f=>tjFold(f).replace(/ه[uiء]*(?=[وي])/g,"ه");const hz=f=>z(f).replace(/ء[aiu]?/g,"");const st=f=>z(f).replace(/ء/g,"");
  if(q.some(a=>h.some(b=>z(a)===z(b)&&/ه[وي]/.test(z(a)))))return true;
  const nh=f=>(f.match(/ء/g)||[]).length;return h.some(b=>q.some(a=>nh(a)<nh(b)&&(st(a)===st(b)||hz(a)===hz(b))));}
function tjTokens(ref){const t=[];ref.inventory.vocab.forEach(v=>t[v.id]=v.char);return t;}
