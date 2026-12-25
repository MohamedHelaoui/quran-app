// ---- The judge of «التسميع»: compares what the engine heard, sound by sound, with the Qalun text ----
// The engine's own memorization rules forgive most small slips. Here the heard sounds are aligned with the expected words
// (the reciter may go back and repeat, or jump ahead), and each word that sounds different is weighed on the sound itself:
// how much better the heard form explains the audio than the written one (nats). Words that differ in Hafs are weighed Qalun against Hafs.
const TJ={hafs:8,word:6,omit:9,jump:3.2,extra:14,fix:6,again:25,clear:4.5,vowel:3,side:25,near:40,far:3};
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
  const S=N+1,INF=1e9;let c=new Float32Array(S).fill(INF);const K=words.length,op=[],jf=[];   // op: how each state was reached, two bits each; jf: for a jump, the state it left
  const cost={};ph.forEach(p=>{if(!cost[p.p])cost[p.p]=Float32Array.from(E,e=>TJ_C(e,p.p));});const start=new Uint8Array(S);st.forEach(x=>start[x]=1);
  // a jump to a near word is cheap; the same words are often found in a far ayah too, so a far one has to be worth it
  const bv=new Float32Array(K+1),bs=new Int32Array(K+1),dq=new Int32Array(K+1),o=new Uint8Array(S);
  const relax=c=>{let g=INF,gs=-1;for(let i=0;i<=K;i++){let v=c[st[i]]+(i===K?2:0),s0=st[i];for(let s=st[i]+1,e=i<K?st[i+1]:s;s<e;s++)if(c[s]+1.2<v){v=c[s]+1.2;s0=s;}bv[i]=v;bs[i]=s0;if(v<g){g=v;gs=s0;}}          // leave a word only at its end
    const J=new Int32Array(K);let h=0,t=0,nx=0;const D=TJ.near;
    for(let i=0;i<K;i++){while(nx<=K&&nx<=i+D){while(t>h&&bv[dq[t-1]]>bv[nx])t--;dq[t++]=nx++;}while(dq[h]<i-D)h++;const n=dq[h];const far=g+TJ.far<bv[n],v=(far?g+TJ.far:bv[n])+TJ.jump;J[i]=-1;if(v<c[st[i]]){J[i]=far?gs:bs[n];c[st[i]]=v;o[st[i]]=3;}}
    for(let s=1;s<=N;s++)if(c[s-1]+.9<c[s]){c[s]=c[s-1]+.9;o[s]=2;}
    const P=new Uint8Array((S>>2)+1);for(let s=0;s<S;s++)P[s>>2]|=o[s]<<((s&3)*2);op.push(P);jf.push(J);};
  c[0]=0;relax(c);
  for(let t=0;t<T;t++){const cp=cost[ph[t].p],n=new Float32Array(S).fill(INF);
    for(let s=0;s<=N;s++){const i=c[s]+(s===0?.3:s===N?.3:start[s]?.7:.9);if(i<n[s]){n[s]=i;o[s]=1;}
      if(s){const m=c[s-1]+cp[s-1];if(m<n[s]){n[s]=m;o[s]=0;}}}
    relax(n);c=n;}
  const O=(t,s)=>op[t][s>>2]>>((s&3)*2)&3;
  let s=0;for(let i=1;i<=N;i++)if(c[i]<c[s])s=i;
  // back: visits = runs over the words, in time order, with the heard sounds of each
  const path=[];let t=T;while(t>0||(s>0&&O(t,s)>1)){const o=O(t,s),f=o===3?jf[t][at[s]]:o===1?s:s-1;if(o===0&&t>0){path.push([0,s-1,t-1]);s=f;t--;}else if(o===1&&t>0){path.push([1,s,t-1]);t--;}else if(o===2){path.push([2,s-1,-1]);s=f;}else if(o===3){path.push([3,s,-1]);s=f;}else break;}
  path.reverse();const vis=[];let cur=null;
  for(const [o,e,h] of path){if(o===3){cur=null;continue;}if(o===1){if(cur&&e>st[cur.w]&&e<st[cur.w+1])cur.h.push(h);continue;}
    const w=at[e];if(!cur||cur.w!==w||(o===0&&e<cur.e)){cur={w,h:[],m:0,del:0,e:-1};vis.push(cur);}cur.e=e;if(o===0){cur.h.push(h);cur.m++;}else cur.del++;}
  return vis;}
// the heard sounds as Arabic letters, to show the reciter what was heard
function tjText(ph){const H={a:"\u064e",i:"\u0650",u:"\u064f",A:"\u064eا",I:"\u0650ي",U:"\u064fو"};let o="",v=true;ph.forEach((p,i)=>{const c=p.p;if(v&&H[c]&&!"aiu".includes(c))o+="ا";o+=H[c]||(c==="ں"?"ن":c);v=!!p.bar;if(p.bar&&i<ph.length-1)o+=" ";});
  return o.replace(/(^| )ء(?=[\u064e\u064f])/g,"$1أ").replace(/(^| )ء(?=\u0650)/g,"$1إ").replace(/أ\u064eا/g,"آ");}
// نُشُراً: the engine learned from Hafs and writes بُشْراً, but the damma of the shin stays in the sound under what it wrote (0.2 to 0.4 when it was said, below 0.01 in a real بُشْراً)
function tjNushur(F,v){const i=v.h.find(i=>F.ph[i].p==="ش"&&F.ph[i+1]),n=F.ph[i+1];if(i===undefined||n.p!=="ر")return false;for(let t=F.ph[i].end+1;t<n.start;t++){const R=F.rows[t];if(R&&Math.max(R[F.id.u],R[F.id.U])>Math.log(.08))return true;}return false;}
// how well a run of sounds fits somewhere inside a string of expected sounds (cost per sound): a run that does is a repeated or false start
function tjFit(run,str){const E=[...str];let c=new Float32Array(E.length+1);for(const p of run){const n=new Float32Array(E.length+1);n[0]=c[0]+.9;for(let j=1;j<=E.length;j++)n[j]=Math.min(c[j]+.9,c[j-1]+TJ_C(E[j-1],p.p),n[j-1]+.9);c=n;}return Math.min(...c)/run.length;}
const tjStr=ph=>ph.map(p=>p.p).join("");
function tjEdit(a,b){let c=Array.from({length:b.length+1},(_,j)=>j*.9);for(let i=1;i<=a.length;i++){const n=[i*.9];for(let j=1;j<=b.length;j++)n[j]=Math.min(c[j]+.9,n[j-1]+.9,c[j-1]+TJ_C(a[i-1],b[j-1]));c=n;}return c[b.length];}
// a run of foreign sounds may hold, at its end (or start), a word of the text that was skipped by the alignment: how many sounds it takes, or 0
function tjHold(F,x0,x1,word,atEnd){let best=[.45,0,""];for(const f of new Set([word.p,...word.forms,...(word.wasl||[])])){if(f.length<4)continue;for(let n=Math.max(3,f.length-2);n<=Math.min(x1-x0,f.length+2);n++){const h=tjStr(atEnd?F.ph.slice(x1-n,x1):F.ph.slice(x0,x0+n)),e=tjEdit(f,h)/f.length;if(e<best[0])best=[e,n,f];}}
  const [,n,f]=best;if(!n)return 0;const i0=atEnd?x1-n:x0,i1=i0+n,A=F.ph[i0-1],B=F.ph[i1];const pre=A&&F.ph[i0].start-A.end<40?A:null,post=B&&B.start-F.ph[i1-1].end<40?B:null;const fr=pre?pre.start:F.ph[i0].start-6,to=post?post.end+1:F.ph[i1-1].end+7;
  const q=z=>tjNll(F,(pre?pre.p:"")+z+(post?post.p:""),fr,to);return q(f)-q(tjStr(F.ph.slice(i0,i1)))<=TJ.word?n:0;}
// several words of the text, passed over by the alignment, that were said somewhere inside a run of foreign sounds: [from, to] or null
function tjInside(ph,x0,x1,str){const M=str.length,n=x1-x0;if(M<6||n<M-2)return null;let c=Array.from({length:M+1},(_,j)=>[j*.9,x0]);let best=[M*.22,null];
  for(let i=x0;i<x1;i++){const d=[[0,i+1]];for(let j=1;j<=M;j++){const a=c[j-1][0]+TJ_C(str[j-1],ph[i].p),b=c[j][0]+.9,e=d[j-1][0]+.9;d.push(a<=b&&a<=e?[a,c[j-1][1]]:b<=e?[b,c[j][1]]:[e,d[j-1][1]]);}c=d;if(c[M][0]<best[0])best=[c[M][0],[c[M][1],i+1]];}
  return best[1];}
// the start of the word that holds the sound i, to show whole words
const tjHead=(ph,i)=>{let j=i;while(j>0&&!ph[j-1].bar&&ph[j].start-ph[j-1].end<20&&i-j<8)j--;return i-j<8?j:i;};
// the sounds shown to the reciter for [i0,i1]: whole words. cut = the run begins right after a word that was said: what is left of that word is not shown
function tjShown(ph,i0,i1,cut){let a=tjHead(ph,i0);const gap=i=>ph[i+1]?ph[i+1].start-ph[i].end>=20:true;if(cut&&a<i0){let e=i0;while(e<i1&&!ph[e].bar)e++;const r=e-i0+1,d=i0-a;a=r===1&&d>1&&e<i1?e+1:d<=4?a:i0;}
  let z=i1;while(!ph[z].bar&&!gap(z)&&z-i1<4)z++;if(!ph[z].bar&&!gap(z))z=i1;let q=z;while(q>a&&!ph[q-1].bar)q--;if(q>a&&z-q<2)z=q-1;return ph.slice(a,z+1).filter(p=>!p.g);}
// the visits that belong to the reading itself. Dropped, so that their sounds are weighed as foreign words where they were said:
// - foreign sounds laid by force on a word that was said well another time;
// - a side trip: the reciter slips into a like ayah of the same passage, then comes back to where he was (aligned again with the near words only)
function tjHome(F,words,vis){const ok=v=>v.m>=Math.max(1,(v.m+v.del)*.5),hs=v=>tjStr(v.h.map(i=>F.ph[i]));
  const fit=v=>{const W=words[v.w],h=hs(v);return W.skip?0:Math.min(...[W.p,...W.forms,...(W.wasl||[]),...(W.riw?[...W.riw[0],...W.riw[1]]:[])].map(f=>tjEdit(f,h)/f.length));};
  const clean=L=>{const f=new Map(L.map(v=>[v,fit(v)]));const keep=(L,bad)=>{const by=new Set();L.forEach((v,i)=>{if(!bad(v,i,L))by.add(v.w);});return L.filter((v,i)=>!bad(v,i,L)||!by.has(v.w));};
    // another whole word said in its own place, then the text again: that is the reciter's own slip on this word
    const own=(v,i,L)=>{const p=L[i-1],n=L[i+1],a=v.h[0],z=v.h[v.h.length-1];return p&&n&&p.w===v.w-1&&a-p.h[p.h.length-1]===1&&n.h[0]-z===1&&F.ph[z].bar&&F.ph[a-1].bar;};
    L=keep(L,(v,i,L)=>f.get(v)>.45&&!own(v,i,L));
    // a word or two, short, with no neighbour of theirs around
    const lone=new Set();for(let i=0;i<L.length;){let j=i+1;while(j<L.length&&Math.abs(L[j].w-L[j-1].w)<2)j++;const C=L.slice(i,j),z=C.reduce((x,v)=>x+words[v.w].p.length,0);if(z<7&&(z<4||C.some(v=>f.get(v)>.2)))C.forEach(v=>lone.add(v));i=j;}
    return keep(L,v=>lone.has(v));};
  let L=clean(vis.filter(ok));
  const D=TJ.side;let moved=false;for(let i=1;i<L.length;i++){const m=L[i-1].w;if(Math.abs(L[i].w-m)<=D)continue;let j=i;while(j<L.length&&Math.abs(L[j].w-m)>D&&j-i<40)j++;
    if(j>=L.length||j-i>=40)continue;                                                                // he did not come back
    if(Math.abs(L[j].w-L[j-1].w)<=3)continue;                                                        // went back and read on to here
    const T=L.slice(i,j),Z=L.slice(j),far=Math.max(...T.map(v=>v.w));if(T[0].w>m&&Z.some(x=>x.w>far)&&!T.every(v=>Z.some(x=>x.w===v.w)))continue;           // read there for good: he went past it later without reading it again
    const i0=T[0].h[0],i1=T[T.length-1].h[T[T.length-1].h.length-1]+1,w0=Math.max(0,m-20),w1=Math.min(words.length,m+12);
    const N=tjAlign(F.ph.slice(i0,i1),words.slice(w0,w1)).filter(v=>ok(v)&&v.h.length).map(v=>({...v,w:v.w+w0,h:v.h.map(x=>x+i0)})).filter(v=>fit(v)<=.3);
    L.splice(i,j-i,...N);i+=N.length;moved=true;}
  return moved?clean(L):L;}
// -> {seen, ok: Sets of k, bad:[{k,t:"h"|"w"|"o"|"r"|"m",llr,heard}], ext:[{k,t:"x"|"c",heard}]}; t: read as Hafs | another word or vowel | left out.
// ext: x = words that are not in the text, said after the word k; c = the word k was said wrong, or passed over (om), then put right.
// r = other words were said in its place (say = those words). m = maybe another vowel. A c or x note may cover several words (ks).
// tail, head = how many words at the end (still being read) and at the start of a window are not judged
function tjJudge(F,words,tail,head){
  const out={seen:new Set(),bad:[],ok:new Set(),ext:[],dbg:[]};if(!F.ph.length)return out;const vis=tjAlign(F.ph,words);
  const ok=v=>v.m>=Math.max(1,(v.m+v.del)*.5);const good=tjHome(F,words,vis);if(!good.length)return out;
  const faint=v=>v.h.some(i=>F.ph[i].g);const last=new Map(),prev=[];const end=good[good.length-1];
  // the reading ended on words that are not those of the text (not «صدق الله العظيم», and only when the passage was not finished)
  let trail=null;if(!tail&&end.w<words.length-1){const x0=end.h[end.h.length-1]+1,run=F.ph.slice(x0).filter(p=>!p.g);if(run.length>=8){const cf=run.reduce((x,p)=>x+(p.conf||0),0)/run.length,fit=tjFit(run,words.map(w=>w.p).join(""));out.dbg.push([words[end.w].k,"end",run.length,tjStr(run),+fit.toFixed(2),+cf.toFixed(2)]);if(cf>.55&&fit>.3&&!/^صaدaق/.test(tjStr(run)))trail={x0,run};}}good.forEach((v,i)=>{if(i>=(head||0)&&i<good.length-(tail||0)&&!(v===end&&v.w<words.length-1&&!trail)){const f=faint(v);if(f&&last.has(v.w))return;if(last.has(v.w)&&!faint(last.get(v.w)))prev.push(last.get(v.w));last.set(v.w,v);}out.seen.add(words[v.w].k);});
  const J=(v)=>{const W=words[v.w];if(W.skip||faint(v))return null;const i0=v.h[0],i1=v.h[v.h.length-1];const A=F.ph[i0-1],B=F.ph[i1+1];const near=A&&F.ph[i0].start-A.end<40,nb=B&&B.start-F.ph[i1].end<40;
    const fr=near?A.start:Math.max(0,F.ph[i0].start-6),to=nb?B.end+1:F.ph[i1].end+7;const pre=near?A.p:"",post=nb?B.p:"";
    const sc=f=>{let s=pre+f+post;return tjNll(F,s,fr,to);};// a case vowel that was said has to be the right one: the forms of a stop count only when no vowel was heard at the end
    const said=/[aiu]$/.test(v.h.map(i=>F.ph[i].p).join(""));const min=L0=>{const L=said?L0.filter((f,i)=>!i||!L0.some(g=>g.length===f.length+1&&g.startsWith(f)&&/[aiu]$/.test(g))):L0;let b=[1e9,""];L.forEach(f=>{const x=sc(f);if(x<b[0])b=[x,f];});return b;};
    const heard=v.h.map(i=>F.ph[i].p).join("");
    if(W.riw){const [q,qf]=min(W.riw[0]),[h,hf]=min(W.riw[1]);if(qf!==hf){const l=q-h;out.dbg.push([W.k,"riw",+l.toFixed(1),heard,hf]);if(l>TJ.hafs&&!W.same&&!(/^نuشu/.test(W.riw[0][0])&&tjNushur(F,v)))return {k:W.k,t:"h",llr:l,heard,say:tjText(v.h.map(i=>F.ph[i]))};}
      else out.dbg.push([W.k,"riw=",0,heard]);}
    const forms=W.riw?[...W.riw[0],...W.riw[1],...(W.wasl||[])]:W.forms;const fh=tjFold(heard);
    if(forms.some(f=>/[aiu][نں]$/.test(f)&&tjFold(f.slice(0,-1))===fh))return null;      // tanween merged into the next word
    if(forms.some(f=>tjFold(f)===fh)||(W.wasl&&W.wasl.some(f=>tjFold(f)===fh.replace(/^[ن]?[aiu]/,""))))return null;
    // a false start, then the whole word: only the whole word counts
    for(let n=1;n<6&&heard.length-n>3;n++){const tl=tjFold(heard.slice(n));if(!forms.some(f=>tjFold(f)===tl||(/^[وف]a/.test(f)&&tjFold(f.slice(2))===tl&&tl.length>6&&vis.some(x=>x!==v&&x.w===v.w&&x.h[0]<i0))))continue;
      const pr=F.ph.slice(Math.max(0,i0+n-W.p.length-3),i0+n);if(tjFit(pr,W.p)<.42)return null;}
    const [x]=min(forms),l=x-sc(heard);const hd=v.h.map(i=>F.ph[i]);out.dbg.push([W.k,"w",+l.toFixed(1),heard,forms[0]]);
    // one sound said in place of another: how clearly it was heard, and what trace the written one left.
    // A vowel weighs little in the whole word, so it is judged on itself: clear -> a mistake, less clear -> «m», a maybe
    const own=(i,c)=>{const p=F.ph[i],P=F.ph[i-1],N=F.ph[i+1];let e=1e-7;for(let t=(P?P.end:p.start-3)+1;t<(N?N.start:p.end+3);t++)if(F.rows[t])e=Math.max(e,Math.exp(F.rows[t][F.id[c]]));return e;};
    let one=null;if(l>TJ.vowel)for(const f of forms){if(f.length!==heard.length)continue;const D=v.h.map((i,j)=>[F.ph[i].p,f[j],F.ph[i].conf,i]).filter(d=>tjFold(d[0])!==tjFold(d[1])).map(d=>[...d,own(d[3],d[1])]).filter(d=>TJ_V.includes(d[1])||d[4]<.3);if(D.length===1&&(!one||D[0][4]>one[4]))one=D[0];}
    const vw=one&&!W.riw&&TJ_V.includes(one[0])&&TJ_V.includes(one[1]),sure=one&&(vw?one[2]>=.7&&one[4]<=.1:l>TJ.clear&&one[2]>=.8&&one[4]<.02);
    const pass=vw&&/^[يتنء]u.a.[ai]/.test(W.p)&&one[0]!=="u"&&one[1]!=="u";          // يُبَدَّل and يُبَدِّل: the engine often takes one for the other
    if(vw&&(pass||l<=TJ.word&&!sure)&&one[2]>=.6&&one[4]<=.3)return {k:W.k,t:"m",llr:l,heard,say:tjText(hd)};
    return l>TJ.word||sure?{k:W.k,t:"w",llr:l,heard,say:tjText(hd),i0,i1}:null;};
  const txt=v=>v.h.map(i=>F.ph[i].p).join(""),frag=v=>words[v.w].forms.some(f=>tjFold(f).includes(tjFold(txt(v)).replace(/[aiu]$/,"")));
  last.forEach(v=>{let b=J(v);const old=prev.filter(x=>x.w===v.w);if(b&&b.t!=="h"&&frag(v)&&old.some(x=>!J(x)))b=null;          // a repeat that was cut short
    if(b&&b.t!=="h"&&b.llr<TJ.again&&old.some(x=>x.m>=words[x.w].p.length*.6&&!J(x)))b=null;          // said right before: a blurred repeat is not a mistake
    // put right in a faint voice: enough to know that it was put right
    if(b&&b.t!=="h"){const i1=v.h[v.h.length-1];if(good.some(x=>x.w===v.w&&x.h[0]>i1&&faint(x)&&words[v.w].forms.some(f=>tjFold(f)===tjFold(txt(x))))){out.ok.add(words[v.w].k);out.ext.push({k:b.k,t:"c",llr:b.llr,i0:v.h[0],i1});return;}}
    if(b){out.bad.push(b);return;}out.ok.add(words[v.w].k);
    const dim=x=>{const h=txt(x);return words[x.w].forms.some(f=>{if(f.length!==h.length)return false;const D=[...f].map((c,j)=>j).filter(j=>tjFold(f[j])!==tjFold(h[j]));return D.length===1&&TJ_C(f[D[0]],h[D[0]])<=.7&&F.ph[x.h[D[0]]].conf<.7;});};       // one near consonant, faintly heard
    const c=old.filter(x=>!frag(x)&&!dim(x)).map(J).find(x=>x&&x.llr>TJ.fix);if(c){const h=old.find(x=>txt(x)===c.heard).h;out.ext.push({k:c.k,t:"c",llr:c.llr,i0:h[0],i1:h[h.length-1]});}});if(!last.size)return out;
  // sounds between two heard words that belong to no word of the passage
  for(let i=Math.max(1,head||0);i<good.length-(tail||0);i++){let a=good[i-1];const b=good[i];let x0=a.h[a.h.length-1]+1,x1=b.h[0];
    if(b.w>a.w+1&&x1-x0>2){const got=w=>{const k=words[w].k;out.seen.add(k);out.ok.add(k);};for(let w=b.w-1;w>a.w;w--){if(words[w].skip||out.seen.has(words[w].k))break;const n=tjHold(F,x0,x1,words[w],true);if(!n)break;x1-=n;got(w);}for(let w=a.w+1;w<b.w;w++){if(words[w].skip||out.seen.has(words[w].k))break;const n=tjHold(F,x0,x1,words[w],false);if(!n)break;x0+=n;got(w);}}
    // words passed over the first time, then said after going back
    if(b.w>a.w+1&&b.w-a.w<7&&x1-x0<2&&!faint(a)&&!faint(b)){const mid=[];for(let w=a.w+1;w<b.w;w++)mid.push(w);const p=F.ph[x0-1],n=F.ph[x1];
      if(mid.every(w=>!words[w].skip&&!good.slice(0,i).some(v=>v.w===w)&&good.slice(i+1).some(v=>v.w===w&&!faint(v)))&&n.start-p.end<150&&b.m>=words[b.w].p.length*.6){
        const l=Math.min(...["p","f"].map(z=>tjNll(F,p.p+mid.map(w=>z==="p"?words[w].p:words[w].forms[words[w].forms.length-1]).join("")+n.p,p.start,n.end+1)))-tjNll(F,p.p+n.p,p.start,n.end+1);out.dbg.push([words[mid[0]].k,"oc",+l.toFixed(1),mid.length]);
        if(l>TJ.omit)out.ext.push({k:words[mid[0]].k,t:"c",llr:l,om:true,ks:mid.map(w=>words[w].k),i0:a.h[0],i1:b.h[b.h.length-1]});}}
    const later=w=>good.slice(i+1).some(v=>v.w===w&&!faint(v)),mid=[];for(let w=a.w+1;w<b.w;w++)mid.push(w);
    if(mid.length>1&&mid.length<12){const M=mid.filter(w=>!out.seen.has(words[w].k)&&!words[w].skip),z=M.length>1&&M[M.length-1]-M[0]===M.length-1&&tjInside(F.ph,x0,x1,M.map(w=>words[w].p).join(""));
      if(z){M.forEach(w=>{out.seen.add(words[w].k);out.ok.add(words[w].k);});if(z[0]-x0>=x1-z[1])x1=z[0];else{x0=z[1];a={w:M[M.length-1],h:[z[1]-1]};}}}
    const run=F.ph.slice(x0,x1).filter(p=>!p.g);if(run.length<2||!run.some(p=>TJ_V.includes(p.p)))continue;
    // the word itself, said wrong and then said again at once
    if(run.length>3&&run.length<16){let c=null;for(const v of [b,a]){const W=words[v.w];if(W.skip||J(v))continue;const L=W.riw?[...W.riw[0],...W.riw[1],...W.forms]:W.forms,h=tjStr(run);if(Math.abs(W.p.length-h.length)>1||L.some(f=>tjFold(f)===tjFold(h)||tjFold(f).includes(tjFold(h).replace(/[aiu]$/,""))))continue;
        if(Math.min(...L.map(f=>tjEdit(f,h)/f.length))>.4)continue;const A=F.ph[x0-1],B=F.ph[x1];if(B.start-A.end>200)continue;const q=z=>tjNll(F,A.p+z+B.p,A.start,B.end+1),l=Math.min(...L.map(q))-q(h);if(l>TJ.fix&&(!c||l<c.llr))c={k:W.k,t:"c",llr:l,i0:x0,i1:x1-1};}
      if(c){out.ext.push(c);continue;}}
    const n=run.length,cf=run.reduce((x,p)=>x+(p.conf||0),0)/n;const near=[a.w-1,a.w,a.w+1,b.w-1,b.w,b.w+1].filter((w,j,L)=>words[w]&&L.indexOf(w)===j);
    if(near.some(w=>words[w].skip))continue;const fit=n<5?Math.min(...near.map(w=>tjFit(run,words[w].p))):tjFit(run,words.slice(Math.max(0,Math.min(a.w,b.w)-6),Math.max(a.w,b.w)+4).map(w=>w.p).join("")),far=n<5?1:tjFit(run,words.map(w=>w.p).join(""));
    const A=F.ph[x0-1],B=F.ph[x1];const l=n>12||B.start-A.end>400?99:tjNll(F,A.p+B.p,A.start,B.end+1)-tjNll(F,A.p+run.map(p=>p.p).join("")+B.p,A.start,B.end+1);
    out.dbg.push([words[a.w].k,"x",+l.toFixed(1),run.map(p=>p.p).join(""),+fit.toFixed(2),+cf.toFixed(2)]);
    if(l>TJ.extra&&cf>.55&&fit>(n<5?.12:.3)&&(far>.12||n>=8)){const e={k:words[a.w].k,t:"x",llr:l,n,i0:x0,i1:x1-1,to:b.w,cut:true};
      // he went back, or read the words of this place later: a slip that was put right
      const M=[];for(let w=a.w+1;w<b.w;w++)M.push(w);
      if(b.w<=a.w&&n>=5){e.t="c";e.k=words[Math.min(a.w+1,words.length-1)].k;}else if(M.length&&M.length<4&&M.every(later)){e.t="c";e.k=words[M[0]].k;e.ks=M.map(w=>words[w].k);}out.ext.push(e);}}
  if(trail)out.ext.push({k:words[end.w].k,t:"x",llr:99,n:trail.run.length,i0:trail.x0,i1:F.ph.length-1,to:-1});
  // one slip of several words is one note
  {const ix=new Map(words.map((w,i)=>[w.k,i])),L=[];out.ext.forEach(e=>e.ks=e.ks||[e.k]);out.ext.sort((x,y)=>x.i0-y.i0);
    for(const e of out.ext){const p=L[L.length-1];if(p){const p0=ix.get(p.ks[0]),p1=ix.get(p.ks[p.ks.length-1]),e0=ix.get(e.ks[0]),e1=ix.get(e.ks[e.ks.length-1]);
        const near=e0-p1<3&&p0-e1<3;if(e.t==="c"&&e.i0<=p.i1+(near&&p.t==="c"?10:1)&&(p.t==="c"&&near||p.to===e0)){
          const lo=p.t==="c"?Math.min(p0,e0):e0,hi=p.t==="c"?Math.max(p1,e1):e1;p.om=p.om&&e.om;p.t="c";p.i1=Math.max(p.i1,e.i1);p.llr=Math.max(p.llr,e.llr);p.k=words[lo].k;p.ks=words.slice(lo,hi+1).map(w=>w.k);continue;}
        if(e.t==="x"&&p.t==="c"&&near&&e.i0<=p.i1+2){p.i1=e.i1;p.om=false;continue;}}
      L.push(e);}
    // the same slip made twice at the same place: one note, with the longer hearing
    out.ext=[];for(const e of L){const at=x=>[ix.get(x.ks[0])+(x.t==="x"?1:0),ix.get(x.ks[x.ks.length-1])+(x.t==="x"?1:0)],[e0,e1]=at(e);const p=!e.om&&out.ext.find(p=>{const [p0,p1]=at(p);return !p.om&&e0<=p1&&p0<=e1&&(p.t==="c"||e.t==="c");});
      if(!p){out.ext.push(e);continue;}if(e.i1-e.i0>p.i1-p.i0){p.i0=e.i0;p.i1=e.i1;p.cut=e.cut;}if(p.t!=="c"){p.t="c";p.ks=e.ks;p.k=e.k;}}}
  out.ext.forEach(e=>{e.heard=tjText(tjShown(F.ph,e.i0,e.i1,e.cut));});
  const hi=Math.max(...last.keys()),lo=Math.min(...last.keys());
  // a word never heard, between two that were: does the sound there really go without it?
  const vs=[...last.values()].sort((x,y)=>x.w-y.w);
  for(let i=1;i<vs.length;i++){const a=vs[i-1],b=vs[i];if(b.w===a.w+1)continue;const mid=[];for(let w=a.w+1;w<b.w;w++)if(!out.seen.has(words[w].k))mid.push(w);if(!mid.length)continue;
    let l=99;const p=F.ph[a.h[a.h.length-1]],n=F.ph[b.h[0]];if(mid.length<4&&n.start>p.end&&n.start-p.end<150)l=Math.min(...["p","f"].map(z=>tjNll(F,p.p+mid.map(w=>z==="p"?words[w].p:words[w].forms[words[w].forms.length-1]).join("")+n.p,p.start,n.end+1)))-tjNll(F,p.p+n.p,p.start,n.end+1);
    out.dbg.push([words[mid[0]].k,"o",+l.toFixed(1),mid.length]);if(l>TJ.omit){const e=out.ext.find(e=>e.t==="x"&&e.k===words[a.w].k&&e.to===b.w);if(e)out.ext.splice(out.ext.indexOf(e),1);mid.forEach(w=>out.bad.push(e?{k:words[w].k,t:"r",llr:l,say:e.heard}:{k:words[w].k,t:"o",llr:l}));}}
  // the end of the ayah was replaced
  if(trail){const e=out.ext.find(e=>e.to===-1),y=words[end.w].k.split(":")[0],R=[];for(let w=end.w+1;w<words.length&&words[w].k.split(":")[0]===y;w++)if(!out.seen.has(words[w].k))R.push(words[w].k);if(e&&R.length){out.ext.splice(out.ext.indexOf(e),1);out.bad=out.bad.filter(b=>!R.includes(b.k));R.forEach(k=>out.bad.push({k,t:"r",llr:99,say:e.heard}));}}
  // other words said in the place of a word: what overflows from it is the same slip
  out.ext=out.ext.filter(e=>{const b=e.t==="x"&&out.bad.find(b=>b.t==="w"&&b.k===e.k&&b.i1===e.i0-1);if(!b)return true;b.say=tjText(tjShown(F.ph,b.i0,e.i1));return false;});
  out.span=[words[lo].k,words[hi].k];
  return out;}
// ---- following the reciter: which words were really said ----
// The engine's own position runs ahead and leaps to a like passage further on, which would show words that were not said yet.
// Here a word counts only when its own sounds were heard, in order. ph = the last sounds; pos = the last word reached; pf = the frame where it ended.
// The next word needs only itself; a word a little further needs its neighbour too; a leap needs five words in a row, and twelve when it is far (slip: the place he slipped to, before the twelve).
function tjTrack(ph,words,pos,pf){const add=[];let slip=-1;if(!ph.length)return {pos,pf,add};
  const N=words.length,rd=(lo,hi)=>{const W=words.slice(lo,hi);let n=0;const en=W.map(w=>n+=w.p.length);const vis=tjAlign(ph,W);
    return vis.map((v,i)=>{const w=W[v.w];if(!v.h.length)return null;const h=v.h.map(j=>ph[j].p).join(""),L=[...new Set([w.p,...w.forms,...(w.wasl||[]),...(w.riw?[...w.riw[0],...w.riw[1]]:[])])];
      const c=Math.min(...L.map(f=>tjEdit(f,h)/f.length));const left=en[v.w]-1-v.e,whole=i<vis.length-1||left<1||(left===1&&w.p.length>4)||L.some(f=>f.length>2&&tjEdit(f,h)<.2);
      return {w:lo+v.w,n:v.h.length,a:v.h[0],b:v.h[v.h.length-1],s:ph[v.h[0]].start,e:ph[v.h[v.h.length-1]].end,ok:whole&&(c<=.3||(w.skip&&v.m*2>=w.p.length))};}).filter(Boolean);};
  const take=v=>{add.push(v.w);if(v.w>pos)pos=v.w;pf=Math.max(pf,v.e);};
  const V=rd(Math.max(0,pos-30),Math.min(N,pos+5));
  V.forEach((v,i)=>{if(!v.ok||v.s<pf)return;const nx=V[i+1],pv=V[i-1];const pair=nx&&nx.ok&&nx.w===v.w+1&&nx.a-v.b<3&&nx.n+v.n>=7;
    if(v.w<=pos)add.push(v.w);else if(v.w===pos+1){if((pv&&pv.ok&&pv.w===pos&&v.a-pv.b<3)||v.n>=5||pair||(pos<0&&i===0))take(v);}else if(pair)take(v);});
  if(!add.length&&ph.length>=20){const P=ph.slice(-20);if(tjFit(P,words.slice(Math.max(0,pos-30),pos+5).map(w=>w.p).join(""))>.25){const G=rd(Math.max(0,pos-30),Math.min(N,pos+400));let j=G.length-1;if(j>=0&&!G[j].ok)j--;let i=j;while(i>0&&G[i].ok&&G[i-1].ok&&G[i-1].w===G[i].w-1&&G[i-1].s>=pf)i--;
      const n=G.slice(i,j+1).reduce((x,v)=>x+v.n,0);if(j-i>=4&&G[i].ok&&G[i].w>pos&&n>=20){
        // the words of a like ayah far ahead are most often a slip: he is told, and followed there only when he goes on reading
        if(G[i].w-pos<=25||(j-i>=11&&n>=45))for(;i<=j;i++)take(G[i]);else slip=G[j].w;}}}
  return {pos,pf,add,slip};}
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
