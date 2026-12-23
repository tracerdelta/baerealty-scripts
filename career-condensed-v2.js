
/* bae-career-condensed-v2 (2026-12-23): layout regrouping + scroll animations. Runs only on /career. */
(function(){
  function ready(fn){ if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',fn,{once:true}); else fn(); }
  ready(function(){
    if (!/^\/career\/?$/.test(location.pathname)) return;
    var bo = document.querySelector('#section-a5686dbd-bbcb-40e4-8d7f-7d1aac56b32a section.bo .container');
    if(!bo || window.__baeCareerCondensedV2) return; window.__baeCareerCondensedV2 = true;
    // 1. BackOffice intro: group copy and portal preview
    var kids = Array.prototype.slice.call(bo.children);
    var lockup = bo.querySelector(':scope > .lockup');
    if (lockup) {
      var intro = document.createElement('div'); intro.className='cm-intro';
      var copy = document.createElement('div'); copy.className='cm-copy';
      var vis = document.createElement('div'); vis.className='cm-visual';
      bo.insertBefore(intro, lockup);
      var n = lockup;
      while (n && !(n.classList && n.classList.contains('window'))) { var nx=n.nextElementSibling; copy.appendChild(n); n=nx; }
      if (n) { var cap = n.nextElementSibling; vis.appendChild(n); if (cap && cap.classList.contains('cap')) vis.appendChild(cap); }
      intro.appendChild(copy); intro.appendChild(vis);
    }
    // 2. Mayra: move the sample panel out of the text column so it can sit beside it
    var mayra = document.querySelector('section.bo .mayra');
    if (mayra) {
      var brief = mayra.querySelector('.brief');
      var txt = mayra.querySelector('.txt');
      // desktop arrangement: avatar + heading on top, the two paragraphs side by side,
      // topic tabs bottom-left, sample panel on the right
      var paras = Array.prototype.filter.call(txt.children, function(el){ return el.tagName==='P' && !el.className; });
      var pwrap = document.createElement('div'); pwrap.className='cm-paras';
      if (paras.length) { txt.insertBefore(pwrap, paras[0]); paras.forEach(function(pp){ pwrap.appendChild(pp); }); }
      var pills = txt.querySelector('.pills'); var tap = txt.querySelector('.tapnote');
      if (pills) { var twrap = document.createElement('div'); twrap.className='cm-tabs'; mayra.appendChild(twrap); twrap.appendChild(pills); if (tap) twrap.appendChild(tap); }
      if (brief) mayra.appendChild(brief);
      // v2: group avatar + label + heading so the header can sit on one row on desktop
      var av = mayra.querySelector(':scope > .av');
      var lbl = txt.querySelector(':scope > .lbl'); var h3 = txt.querySelector(':scope > h3');
      if (av && h3) {
        var head = document.createElement('div'); head.className='cm-mhead';
        mayra.insertBefore(head, av);
        head.appendChild(av);
        var ht = document.createElement('div'); ht.className='cm-mht'; head.appendChild(ht);
        if (lbl) ht.appendChild(lbl); ht.appendChild(h3);
      }
    }
    // 3. Forms: group copy+steps and preview
    var forms = document.querySelector('section.bo .forms');
    if (forms) {
      forms.classList.add('cm-forms');
      var fc = document.createElement('div'); fc.className='cm-fcopy';
      var fv = document.createElement('div'); fv.className='cm-fvisual';
      var fk = Array.prototype.slice.call(forms.children);
      fk.forEach(function(el){
        if (el.matches('.eyebrow, h2, .sub, .fsteps')) fc.appendChild(el); else fv.appendChild(el);
      });
      forms.appendChild(fc); forms.appendChild(fv);
    }
    // hide the empty spacer paragraph under "What you can expect"
    var ex = document.querySelector('#section-44b91bb0-7e72-4d12-8888-b82847d93b62 .boxed-text__description');
    if (ex) Array.prototype.forEach.call(ex.children, function(el){ if (el.tagName==='P' && !el.textContent.replace(/\u00a0/g,'').trim()) el.classList.add('cm-blank'); });

    // 4. scroll animations
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) return;
    var html = document.documentElement;
    function mark(el, kind, delay){ if(!el) return; el.setAttribute('data-cm', kind||'up'); if(delay) el.style.setProperty('--cm-delay', delay+'s'); }
    var desk = window.innerWidth >= 992;
    mark(document.querySelector('#section-c242fb88-eded-4513-b559-590dd0ae54da .sell-section__text-wrap'), desk?'left':'up');
    var heroImg = document.querySelector('#section-c242fb88-eded-4513-b559-590dd0ae54da .sell-section__col img');
    if (heroImg){ mark(heroImg.closest('.sell-section__col') || heroImg, desk?'right':'up', .1); heroImg.classList.add('cm-img'); }
    mark(document.querySelector('.cm-intro .cm-copy'), desk?'left':'up');
    var pv = document.querySelector('.cm-intro .cm-visual'); mark(pv, desk?'right':'zoom', .12);
    if (pv){ var pi = pv.querySelector('img'); if(pi) pi.classList.add('cm-img'); }
    if (mayra){
      mark(mayra.querySelector('.cm-mhead') || mayra.querySelector('.av'), 'up');
      mark(mayra.querySelector('.txt'), desk?'left':'up', .06);
      mark(mayra.querySelector(':scope > .brief'), desk?'right':'up', .14);
    }
    Array.prototype.forEach.call(document.querySelectorAll('section.bo .tiles .tile'), function(t,i){ mark(t,'up', i*0.1); });
    mark(document.querySelector('.cm-fcopy'), desk?'left':'up');
    var fv2 = document.querySelector('.cm-fvisual'); mark(fv2, desk?'right':'zoom', .12);
    if (fv2){ var fi = fv2.querySelector('.fimg img'); if (fi) fi.classList.add('cm-img'); }
    mark(document.querySelector('#section-44b91bb0-7e72-4d12-8888-b82847d93b62 h2'),'up');
    var desc = ex ? Array.prototype.slice.call(ex.children) : [];
    desc.forEach(function(el){
      if (el.tagName==='H3' && /splits|monthly fee/i.test(el.textContent)) mark(el,'up');
    });
    // group cards: mark each h3 in expect with stagger
    var hs = desc.filter(function(el){return el.tagName==='H3';});
    hs.forEach(function(h,i){ mark(h,'up', (i%3)*0.08); });
    mark(document.querySelector('#section-d78d4d50-506f-474d-b413-bf097677a0df h2'),'up');
    Array.prototype.forEach.call(document.querySelectorAll('#section-d78d4d50-506f-474d-b413-bf097677a0df .scene'), function(s,i){ mark(s,'up', Math.min(i,5)*0.08); });
    mark(document.querySelector('#section-8141cf73-1914-4564-b45e-a7e2b1968708 .boxed-text'),'zoom');
    mark(document.querySelector('#section-7c8d1d5a-23ab-4bb2-b512-31caebd5226e .lp-title-group'),'up');
    mark(document.querySelector('#section-7c8d1d5a-23ab-4bb2-b512-31caebd5226e .accordion'),'up',.08);
    mark(document.querySelector('#section-128ff610-8af6-40e0-883d-7e092bfc303b .lp-container'),'up');
    mark(document.querySelector('#section-290020ac-d0fc-4a2c-8d88-485fee9f02e0 .lp-container'),'up');

    html.classList.add('cm-anim');
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if (en.isIntersecting){ en.target.classList.add('cm-in'); io.unobserve(en.target); } });
    }, {rootMargin:'0px 0px -8% 0px', threshold:0.08});
    Array.prototype.forEach.call(document.querySelectorAll('[data-cm]'), function(el){
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight*0.92 && r.bottom > 0) { el.classList.add('cm-in'); }
      else io.observe(el);
    });
    // safety: anything still hidden after 6s in view gets shown
    window.addEventListener('load', function(){
      setTimeout(function(){ Array.prototype.forEach.call(document.querySelectorAll('[data-cm]:not(.cm-in)'), function(el){ var r=el.getBoundingClientRect(); if (r.top < window.innerHeight && r.bottom>0) el.classList.add('cm-in'); }); }, 1500);
    });
  });
})();
