/* ============================================================
   SallusTech — shared site engine (all pages)
   ============================================================ */
(function(){
  "use strict";
  var SALLUS = window.SALLUS || {};
  var C = {
    EMAIL: "disolutions.com@gmail.com",
    WA_NUM: "971554487621",
    WA_DISPLAY: "+971 55 448 7621",
    LINKEDIN: "https://www.linkedin.com/in/salsabeel-kadavath-purayil-5968b6b8/",
    GITHUB: "https://github.com/disolutionscom-dot",
    PORTFOLIO_GS: "https://sites.google.com/view/salsabeelkadavath/home-ai?authuser=0",
    ADSENSE: "ca-pub-2989173811138340",
    AD: { enabled:true, delay:90000, once:true }
  };
  window.SALLUS_CFG = C;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function svg(p,w){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(w||2)+'" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg>';}
  function waLink(msg){return 'https://wa.me/'+C.WA_NUM+(msg?('?text='+encodeURIComponent(msg)):'');}
  SALLUS.svg = svg; SALLUS.waLink = waLink; SALLUS.C = C;

  /* ---------- scroll progress + nav ---------- */
  function initScroll(){
    var nav = document.getElementById('nav'), prog = document.getElementById('prog');
    function onScroll(){
      if(nav) nav.classList.toggle('scr', window.scrollY>30);
      if(prog){var h=document.documentElement;prog.style.width=Math.min((h.scrollTop/(h.scrollHeight-h.clientHeight))*100,100)+'%';}
      var b=document.getElementById('backTop'); if(b) b.classList.toggle('show', window.scrollY>700);
    }
    window.addEventListener('scroll', onScroll, {passive:true}); onScroll();
    var tog=document.getElementById('navTog'), links=document.getElementById('navLinks');
    if(tog&&links){
      tog.addEventListener('click',function(){var o=links.classList.toggle('open');tog.setAttribute('aria-expanded',o);});
      links.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){links.classList.remove('open');tog.setAttribute('aria-expanded',false);});});
    }
  }

  /* ---------- reveal engine (bold, staggered) ---------- */
  function initReveal(){
    var sel='.rv,.rv-l,.rv-r,.rv-sc,.rv-blur';
    var io=new IntersectionObserver(function(en){
      en.forEach(function(e){
        if(e.isIntersecting){
          var el=e.target,par=el.parentElement;
          if(par&&par.hasAttribute('data-stagger')){var s=[].slice.call(par.children).filter(function(c){return c.matches(sel);});el.style.transitionDelay=(s.indexOf(el)*(parseInt(par.getAttribute('data-stagger'))||60))+'ms';}
          el.classList.add('in'); io.unobserve(el);
        }
      });
    },{threshold:.12,rootMargin:'0px 0px -6% 0px'});
    document.querySelectorAll(sel).forEach(function(el){io.observe(el);});
  }

  /* ---------- animated counters ---------- */
  function initCounters(){
    var els=document.querySelectorAll('[data-count]');
    if(!els.length) return;
    var io=new IntersectionObserver(function(en){
      en.forEach(function(e){
        if(!e.isIntersecting) return;
        var el=e.target, t=parseFloat(el.getAttribute('data-count')), sfx=el.getAttribute('data-suffix')||'';
        if(reduce){el.textContent=t+sfx;io.unobserve(el);return;}
        var d=1500,s=null;
        function tk(ts){if(!s)s=ts;var p=Math.min((ts-s)/d,1),ease=1-Math.pow(1-p,3);el.textContent=Math.round(t*ease)+sfx;if(p<1)requestAnimationFrame(tk);}
        requestAnimationFrame(tk); io.unobserve(el);
      });
    },{threshold:.5});
    els.forEach(function(el){io.observe(el);});
  }

  /* ---------- magnetic buttons ---------- */
  function initMagnetic(){
    if(reduce) return;
    document.querySelectorAll('[data-magnetic]').forEach(function(el){
      el.addEventListener('mousemove',function(e){var r=el.getBoundingClientRect();var x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;el.style.transform='translate('+x*.22+'px,'+y*.28+'px)';});
      el.addEventListener('mouseleave',function(){el.style.transform='';});
    });
  }

  /* ---------- tilt on hover ---------- */
  function initTilt(){
    if(reduce) return;
    document.querySelectorAll('[data-tilt]').forEach(function(el){
      el.addEventListener('mousemove',function(e){var r=el.getBoundingClientRect();var px=(e.clientX-r.left)/r.width-.5,py=(e.clientY-r.top)/r.height-.5;el.style.transform='perspective(800px) rotateX('+(-py*6)+'deg) rotateY('+(px*6)+'deg) translateY(-6px)';});
      el.addEventListener('mouseleave',function(){el.style.transform='';});
    });
  }

  /* ---------- FAQ accordion ---------- */
  function initFaq(){
    document.querySelectorAll('.q button').forEach(function(btn){
      btn.addEventListener('click',function(){
        var q=btn.parentElement,open=q.getAttribute('data-open')==='true',ans=btn.nextElementSibling;
        q.setAttribute('data-open',!open);btn.setAttribute('aria-expanded',!open);
        ans.style.maxHeight=open?null:ans.scrollHeight+'px';
      });
    });
  }

  /* ---------- year ---------- */
  function initYear(){var y=new Date().getFullYear();document.querySelectorAll('[data-year]').forEach(function(e){e.textContent=y;});}

  /* ---------- FAB ---------- */
  function initFab(){
    if(document.querySelector('.fab-wrap')) return;
    var wrap=document.createElement('div');wrap.className='fab-wrap';
    wrap.innerHTML=
      '<button class="back-top" id="backTop" aria-label="Back to top">'+svg('<path d="M12 19V5M5 12l7-7 7 7"/>',2.2)+'</button>'+
      '<div class="fab-list">'+
        '<a class="fab-item" href="'+C.LINKEDIN+'" target="_blank" rel="noopener" aria-label="LinkedIn"><span class="fi linkedin">'+svg('<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2" fill="currentColor"/>',2.2)+'</span><span class="ft">LinkedIn</span></a>'+
        '<a class="fab-item" href="'+C.GITHUB+'" target="_blank" rel="noopener" aria-label="GitHub"><span class="fi gh"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5A11.5 11.5 0 0 0 .5 12.3c0 5.1 3.3 9.4 7.9 11 .6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.4-1.3-1.8-1.3-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.8 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.3 1.2.9-.3 2-.4 3-.4s2 .1 3 .4c2.3-1.5 3.3-1.2 3.3-1.2.6 1.7.2 2.8.1 3.1.8.8 1.2 1.9 1.2 3.1 0 4.5-2.7 5.5-5.3 5.8.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6a11.6 11.6 0 0 0 7.9-11A11.5 11.5 0 0 0 12 .5Z"/></svg></span><span class="ft">GitHub</span></a>'+
        '<a class="fab-item" href="'+waLink('Hi Sallu!')+'" target="_blank" rel="noopener" aria-label="WhatsApp"><span class="fi wa"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.9-4.45 9.9-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Z"/></svg></span><span class="ft">WhatsApp</span></a>'+
        '<a class="fab-item" href="mailto:'+C.EMAIL+'?subject=SallusTech%20enquiry" aria-label="Email"><span class="fi mail">'+svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>')+'</span><span class="ft">Email</span></a>'+
      '</div>'+
      '<button class="fab" id="fabBtn" aria-label="Contact menu" aria-expanded="false"><svg class="tog" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg></button>';
    document.body.appendChild(wrap);
    var fb=document.getElementById('fabBtn');
    fb.addEventListener('click',function(e){e.stopPropagation();var o=wrap.classList.toggle('open');fb.classList.toggle('open',o);fb.setAttribute('aria-expanded',o);});
    document.addEventListener('click',function(e){if(!wrap.contains(e.target)){wrap.classList.remove('open');fb.classList.remove('open');fb.setAttribute('aria-expanded','false');}});
    document.getElementById('backTop').addEventListener('click',function(){window.scrollTo({top:0,behavior:reduce?'auto':'smooth'});});
  }

  /* ---------- ad popup ---------- */
  function initAd(){
    if(!C.AD.enabled) return;
    try{if(C.AD.once&&sessionStorage.getItem('sallus_ad_dismissed'))return;}catch(e){}
    var bd=document.createElement('div');bd.className='ad-bd';
    bd.innerHTML='<div class="ad-modal" role="dialog" aria-modal="true"><button class="ad-x" id="adX" aria-label="Close">'+svg('<path d="M18 6 6 18M6 6l12 12"/>',2.4)+'</button><div class="ad-lbl">Sponsored</div><div class="ad-slot-box" id="adSlot"><div><div class="pi">'+svg('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18"/>',2)+'</div><div>Your AdSense ad code goes here.<br><span style="font-size:11.5px;color:var(--muted-2);font-family:JetBrains Mono,monospace">Replace #adSlot with your ad unit</span></div></div></div></div>';
    document.body.appendChild(bd);
    function dismiss(){bd.classList.remove('show');try{sessionStorage.setItem('sallus_ad_dismissed','1');}catch(e){}setTimeout(function(){bd.remove();},400);}
    document.getElementById('adX').addEventListener('click',dismiss);
    bd.addEventListener('click',function(e){if(e.target===bd)dismiss();});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&bd.classList.contains('show'))dismiss();});
    setTimeout(function(){bd.classList.add('show');},C.AD.delay);
  }

  function ready(fn){if(document.readyState!=='loading')fn();else document.addEventListener('DOMContentLoaded',fn);}
  ready(function(){
    initScroll();initReveal();initCounters();initMagnetic();initTilt();initFaq();initYear();initFab();initAd();
    if(SALLUS.pageInit) SALLUS.pageInit();
  });
  window.SALLUS = SALLUS;
})();
