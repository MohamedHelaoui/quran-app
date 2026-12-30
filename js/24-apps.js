// ---- Umschalter zwischen den Apps / التنقّل بين التطبيقات ----
(function(){
  const CUR="quran-app", L="ar", BASE="https://mohamedhelaoui.github.io/";
  const APPS=[["","الصفحة الرئيسية","Startseite","#5d676d"],["quran-app","مراجعة القرآن","Quran","#1f2b6b"],["mutun","حفظ المتون","Mutun","#1f5a3c"],["Kalender","الكالندر","Kalender","#b0721a"]];
  const btn=document.getElementById("appsBtn"); if(!btn) return;
  btn.innerHTML='<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" style="fill:currentColor;stroke:none">'+[5,12,19].map(y=>[5,12,19].map(x=>'<circle cx="'+x+'" cy="'+y+'" r="1.9"/>').join("")).join("")+'</svg>';
  let pop=null;
  function close(focus){ if(!pop) return; pop.remove(); pop=null; btn.setAttribute("aria-expanded","false"); if(focus) btn.focus(); }
  function open(){
    const dark=document.documentElement.getAttribute("data-theme")==="dark"||(!document.documentElement.hasAttribute("data-theme")&&matchMedia("(prefers-color-scheme: dark)").matches);
    pop=document.createElement("nav"); pop.setAttribute("aria-label",L==="de"?"Meine Apps":"تطبيقاتي"); pop.dir=L==="de"?"ltr":"rtl";
    pop.style.cssText="position:fixed;z-index:9999;width:210px;padding:6px;border-radius:14px;box-shadow:0 10px 34px rgba(0,0,0,.28);background:"+(dark?"#20262b":"#fff")+";color:"+(dark?"#eef1f3":"#1b2228");
    APPS.forEach(([p,ar,de,c])=>{
      const a=document.createElement(p===CUR?"span":"a"); if(p!==CUR) a.href=BASE+(p?p+"/":""); else a.setAttribute("aria-current","page");
      a.style.cssText="display:flex;align-items:center;gap:10px;min-height:44px;padding:0 10px;border-radius:10px;color:inherit;text-decoration:none;font-size:15px"+(p===CUR?";font-weight:600;background:"+(dark?"#2d353b":"#eef1f3"):"");
      const d=document.createElement("i"); d.style.cssText="width:12px;height:12px;border-radius:4px;flex:none;background:"+c+(dark?";outline:1px solid rgba(255,255,255,.35)":"");
      a.append(d,L==="de"?de:ar); pop.append(a);
    });
    document.body.append(pop);
    const r=btn.getBoundingClientRect();
    pop.style.top=Math.min(r.bottom+8,innerHeight-pop.offsetHeight-8)+"px";
    pop.style.left=Math.max(8,Math.min(r.left+r.width/2-105,innerWidth-218))+"px";
    btn.setAttribute("aria-expanded","true"); const f=pop.querySelector("a"); if(f) f.focus({preventScroll:true});
  }
  btn.addEventListener("click",e=>{ e.stopPropagation(); pop?close():open(); });
  document.addEventListener("click",e=>{ if(pop&&!pop.contains(e.target)) close(); });
  document.addEventListener("keydown",e=>{ if(e.key==="Escape") close(true); });
  addEventListener("scroll",()=>close(),{passive:true}); addEventListener("resize",()=>close());
})();
