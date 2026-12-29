/* new-construction-v2.js (Dec 28, 2026)
   baerealty.com /new-construction: renders the approved community directory (81 communities),
   filters, Leaflet map with gold/black clusters, cards with Show more, and the live-search banner
   into <div class="bae-nc" id="bae-nc-directory">. Does nothing if that element is missing.
   Safe to run twice. Leaflet 1.9.4 and Leaflet.markercluster 1.5.3 load on demand from jsDelivr (unpkg fallback), with SRI. */
(function () {
  'use strict';
  if (window.__baeNcV1) return;
  window.__baeNcV1 = true;

  var LEAFLET_CSS = [
    { href: 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css', integrity: 'sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H' },
    { href: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', integrity: 'sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H' }
  ];
  var LEAFLET_JS = [
    { src: 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js', integrity: 'sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH' },
    { src: 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', integrity: 'sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH' }
  ];
  var CLUSTER_JS = [
    { src: 'https://cdn.jsdelivr.net/npm/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js', integrity: 'sha384-eXVCORTRlv4FUUgS/xmOyr66XBVraen8ATNLMESp92FKXLAMiKkerixTiBvXriZr' },
    { src: 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js', integrity: 'sha384-eXVCORTRlv4FUUgS/xmOyr66XBVraen8ATNLMESp92FKXLAMiKkerixTiBvXriZr' }
  ];

  function loadCss(list, i) {
    i = i || 0;
    if (i >= list.length) return;
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = list[i].href;
    if (list[i].integrity) { l.integrity = list[i].integrity; l.crossOrigin = 'anonymous'; }
    l.setAttribute('data-bae-nc', 'leaflet-css');
    l.onerror = function () { if (l.parentNode) l.parentNode.removeChild(l); loadCss(list, i + 1); };
    document.head.appendChild(l);
  }
  function loadJs(list, i) {
    return new Promise(function (resolve, reject) {
      i = i || 0;
      if (i >= list.length) { reject(new Error('load failed')); return; }
      var s = document.createElement('script');
      s.src = list[i].src;
      s.async = true;
      if (list[i].integrity) { s.integrity = list[i].integrity; s.crossOrigin = 'anonymous'; }
      s.onload = function () { resolve(); };
      s.onerror = function () { if (s.parentNode) s.parentNode.removeChild(s); loadJs(list, i + 1).then(resolve, reject); };
      document.head.appendChild(s);
    });
  }
  function ensureLeaflet() {
    if (window.L && window.L.markerClusterGroup) return Promise.resolve();
    if (window.__baeNcLeafletPromise) return window.__baeNcLeafletPromise;
    if (!document.querySelector('link[data-bae-nc="leaflet-css"], link[href*="leaflet@1.9"]')) loadCss(LEAFLET_CSS, 0);
    var p = (window.L ? Promise.resolve() : loadJs(LEAFLET_JS, 0)).then(function () {
      if (!window.L) throw new Error('Leaflet missing');
      if (window.L.markerClusterGroup) return;
      return loadJs(CLUSTER_JS, 0);
    });
    window.__baeNcLeafletPromise = p;
    p.catch(function () { window.__baeNcLeafletPromise = null; });
    return p;
  }

  var MARKUP = "<section class=\"directory\" id=\"communities\">\n<div class=\"wrap\">\n<div class=\"dir-head\">\n<div>\n<p class=\"eyebrow\">Community guide</p>\n<h2>Explore new-build communities</h2>\n<p>Filter by city, starting price or builder. Each card links to the builder's own community page for current availability.</p>\n</div>\n<div class=\"updated\">Last updated<br>December 28, 2026</div>\n</div>\n<div class=\"tabs\" role=\"tablist\" aria-label=\"Market\">\n<button class=\"tab\" role=\"tab\" data-market=\"Dallas-Fort Worth\" aria-selected=\"true\">Dallas\u2013Fort Worth <span id=\"tab-dfw\">44</span></button>\n<button class=\"tab\" role=\"tab\" data-market=\"Austin\" aria-selected=\"false\">Austin <span id=\"tab-austin\">37</span></button>\n</div>\n<div class=\"filters\">\n<div class=\"field\"><label for=\"f-city\">City</label><select id=\"f-city\"><option value=\"\">All cities</option></select></div>\n<div class=\"field\"><label for=\"f-price\">Starting price</label><select id=\"f-price\">\n<option value=\"\">Any price</option>\n<option value=\"0-500000\">Under $500,000</option>\n<option value=\"500000-750000\">$500,000 \u2013 $749,999</option>\n<option value=\"750000-1000000\">$750,000 \u2013 $999,999</option>\n<option value=\"1000000-99999999\">$1,000,000 and up</option>\n</select></div>\n<div class=\"field\"><label for=\"f-builder\">Builder</label><select id=\"f-builder\"><option value=\"\">All builders</option></select></div>\n<button class=\"reset\" id=\"f-reset\" type=\"button\">Reset filters</button>\n</div>\n<p class=\"results\" id=\"results\" aria-live=\"polite\"></p>\n<div class=\"community-map-section\" id=\"community-map-section\">\n<div class=\"community-map-head\">\n<h3>Community map</h3>\n<p><span class=\"map-pointer-hint\">Select a pin to see its community.</span><span class=\"map-touch-hint\">Tap a pin, then its label, to see the community.</span></p>\n</div>\n<div class=\"community-map-frame\" id=\"community-map-frame\">\n<div id=\"community-map\" role=\"region\" aria-label=\"Map of new-build communities\"></div>\n<div class=\"map-empty\" id=\"map-empty\"><span>No community locations match these filters.</span></div>\n</div>\n</div>\n<div class=\"cards\" id=\"cards\"></div>\n<div class=\"load-more\" id=\"load-more\">\n<p class=\"load-more-count\" id=\"load-more-count\" aria-live=\"polite\"></p>\n<button class=\"btn btn-outline\" id=\"show-more\" type=\"button\" aria-controls=\"cards\">Show more communities</button>\n</div>\n<div class=\"empty\" id=\"empty\">No communities match these filters. Try widening your search or <a href=\"https://baerealty.com/contact\">ask us</a> about other communities.</div>\n<div class=\"search-all\" id=\"search-all\">\n<div><p class=\"eyebrow\">Live new-home search</p>\n<h3>Search every new home in DFW and Austin</h3>\n<p>Browse move-in-ready homes and floor plans from area builders in our live new-home search.</p></div>\n<div class=\"search-all-btns\"><a class=\"btn btn-gold\" href=\"https://www.showingnew.com/ericbaemayr2/homes/texas/dallas\" target=\"_blank\" rel=\"noopener\">Search DFW new homes</a><a class=\"btn btn-gold\" href=\"https://www.showingnew.com/ericbaemayr2/homes/texas/austin\" target=\"_blank\" rel=\"noopener\">Search Austin new homes</a></div>\n</div>\n<p class=\"disclaimer\">Prices, home details, availability and incentives are taken from each builder's website as of December 28, 2026 and are subject to change without notice. Starting prices are the builder's stated \"from\" price for the community or section shown and may not include lot premiums, options or upgrades. Incentives often require using the builder's preferred lender or title company and may have eligibility rules and deadlines. Baemayr Real Estate is not affiliated with the builders listed. Please confirm all details with the builder, and talk with a Baemayr Real Estate agent before you visit.</p>\n</div>\n</section>";

  /* LP's header is position:fixed and overlays the top of the first section. If the first section's
     content starts underneath it (likely on phones), push that content down. Only ever adds space. */
  function keepFirstSectionBelowHeader() {
    try {
      var header = document.querySelector('nav#global-navbar .header') || document.querySelector('nav#global-navbar');
      if (!header || getComputedStyle(header).position !== 'fixed') return;
      var mountEl = document.getElementById('bae-nc-directory');
      var first = null, all = document.querySelectorAll('section[id^="section-"]');
      for (var i = 0; i < all.length; i++) {
        if (all[i].id === 'global-footer' || all[i].closest('nav, footer')) continue;
        if (all[i].contains(mountEl) || (all[i].compareDocumentPosition(mountEl) & Node.DOCUMENT_POSITION_PRECEDING)) continue;
        first = all[i]; break;
      }
      var mount = document.getElementById('bae-nc-directory');
      if (!first) first = document.querySelector('section.hero');
      if (!first) return;
      /* only adjust when the first section comes before the directory (i.e. it is the hero) */
      if (first.contains(mount) || !(first.compareDocumentPosition(mount) & Node.DOCUMENT_POSITION_FOLLOWING)) return;
      var hb = header.getBoundingClientRect().bottom;
      if (hb <= 0) return;
      var content = first.querySelector('h1, h2, p, .lp-title-group') || first;
      var top = content.getBoundingClientRect().top - first.getBoundingClientRect().top;
      var need = hb + 20;
      if (top < need) {
        var target = first;
        var cur = parseFloat(getComputedStyle(target).paddingTop) || 0;
        target.style.setProperty('padding-top', Math.round(cur + (need - top)) + 'px', 'important');
        target.setAttribute('data-bae-nc-header-offset', '1');
      }
    } catch (e) { /* never block the directory */ }
  }

  /* v2: page-specific fixes for native sections and the existing contact popup. */
  function initPageFixes(root) {
    if (!/^\/new-construction\/?$/.test(location.pathname)) return;
    document.documentElement.setAttribute('data-bae-new-construction', '1');

    var MODAL = 'modal-global-contact-us';
    var autoFilled = null; /* {field, value} of the last generated message */
    var pending = null;

    function text(e) { return (e && e.textContent || '').replace(/\s+/g, ' ').trim(); }
    function markNative() {
      var sections = document.querySelectorAll('section[id^="section-"]');
      for (var i = 0; i < sections.length; i++) {
        var sec = sections[i];
        if (sec.id === 'global-footer' || sec.closest('nav, footer, #modal-global-contact-us')) continue;
        var buttons = sec.querySelectorAll('a.lp-btn, button.lp-btn');
        for (var j = 0; j < buttons.length; j++) {
          var b = buttons[j];
          if (root.contains(b)) continue;
          var label = text(b);
          if ((label === 'Contact us before you tour' || label === 'Contact Baemayr Real Estate') &&
              b.getAttribute('data-bae-nc-wrap') !== '1') {
            b.setAttribute('data-bae-nc-wrap', '1');
          }
        }
      }
      var callout = document.getElementById('section-892e6fbf-08e5-4105-858e-ec55b1421673');
      if (!callout) {
        for (var k = 0; k < sections.length; k++) {
          var marked = sections[k].querySelector('[data-bae-nc-wrap]');
          if (marked && text(marked) === 'Contact us before you tour') { callout = sections[k]; break; }
        }
      }
      if (callout) {
        var phones = callout.querySelectorAll('a[href^="tel:"]');
        for (var n = 0; n < phones.length; n++) {
          if (phones[n].getAttribute('data-bae-nc-phone') !== '1') phones[n].setAttribute('data-bae-nc-phone', '1');
        }
      }
    }
    markNative();

    function modalOpen(m) { return !!(m && m.classList.contains('visible')); }
    function fieldOf(m) {
      var f = m && m.querySelector('textarea[name="message"]');
      return f && !f.disabled && !f.readOnly ? f : null;
    }
    function setValue(f, value) {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(f, value);
      f.dispatchEvent(new Event('input', { bubbles: true }));
      f.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function stopPending() {
      if (!pending) return;
      pending.timers.forEach(function (t) { clearTimeout(t); });
      if (pending.observer) pending.observer.disconnect();
      pending = null;
    }

    function isGenerated(f) {
      return !!(f && autoFilled && autoFilled.field === f && f.value === autoFilled.value);
    }

    function computeValue(current, job) {
      if (!current || !current.trim()) return job.message;
      if (job.previousGenerated && current === job.previousGenerated) return job.message;
      if (current.indexOf(job.message) !== -1) return current;
      /* Preserve text the visitor wrote themselves. */
      if (job.previousGenerated && current.indexOf(job.previousGenerated) === 0) {
        return job.message + current.slice(job.previousGenerated.length);
      }
      return job.message + '\n' + current;
    }

    function apply(job) {
      if (pending !== job || job.userEdited) return;
      var m = document.getElementById(MODAL);
      if (!modalOpen(m)) return;
      job.opened = true;
      var f = fieldOf(m);
      if (!f) return;
      try {
        if (job.applied && f.value === job.applied) return;
        var value;
        if (!job.applied || f.value === '' || f.value === job.initial) {
          value = job.applied || computeValue(job.initial, job);
          if (job.applied && f.value === '') value = job.applied;
        } else {
          /* Keep other text while ensuring the selected community is identified. */
          if (f.value.indexOf(job.message) !== -1) return;
          value = job.message + '\n' + f.value;
        }
        if (f.value !== value) setValue(f, value);
        job.applied = value;
        job.field = f;
        if (f.value === job.message) autoFilled = { field: f, value: job.message };
        else autoFilled = null;
      } catch (e) { /* retry on the next timer */ }
    }

    function beginPrefill(r) {
      stopPending();
      var m = document.getElementById(MODAL);
      var f = fieldOf(m);
      var price = String(r.price_from || '').trim();
      var priceText = '';
      if (price && /\d/.test(price)) {
        if (/^from\s+/i.test(price)) priceText = ' Homes are priced f' + price.slice(1) + '.';
        else priceText = ' Starting price: ' + price + '.';
      }
      var job = {
        message: "I'm interested in " + r.community + " by " + r.builder + " in " + r.city + "." + priceText + " Please contact me.",
        initial: f ? f.value : '',
        previousGenerated: isGenerated(f) ? f.value : null,
        timers: [], observer: null, opened: false, applied: '', userEdited: false, field: null
      };
      pending = job;
      job.observer = new MutationObserver(function () { apply(job); });
      job.observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
      job.timers.push(setTimeout(function () { apply(job); }, 0));
      [80, 250, 600, 1200].forEach(function (ms) {
        job.timers.push(setTimeout(function () { apply(job); }, ms));
      });
      job.timers.push(setTimeout(function () {
        if (pending !== job) return;
        /* If the site-wide handler didn't open the popup, open the same popup directly. */
        if (!job.opened && !modalOpen(document.getElementById(MODAL)) &&
            window.lpUI && typeof window.lpUI.showModal === 'function') {
          window.lpUI.showModal(MODAL, { scrollLock: true });
        }
        apply(job);
      }, 500));
      job.timers.push(setTimeout(function () {
        if (pending !== job) return;
        apply(job);
        stopPending();
      }, 2500));
    }

    document.addEventListener('input', function (e) {
      if (pending && e.isTrusted && e.target instanceof HTMLTextAreaElement &&
          e.target.closest('#' + MODAL)) pending.userEdited = true;
    }, true);

    function isGenericContact(a) {
      if (!a) return false;
      if (a.getAttribute('data-type') === 'CONTACT_US') return true;
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#') return false;
      try {
        var u = new URL(href, location.href);
        return u.origin === location.origin && /^\/contact(?:-us)?\/?$/.test(u.pathname);
      } catch (e) { return false; }
    }

    /* Window capture runs before the site-wide contact retargeter, which stops propagation on document. */
    window.addEventListener('click', function (e) {
      if (!/^\/new-construction\/?$/.test(location.pathname)) return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var target = e.target;
      if (target && target.nodeType !== 1) target = target.parentElement;
      if (!target || !target.closest) return;

      var ask = target.closest('.bae-nc [data-bae-nc-ask]');
      if (ask && root.contains(ask)) {
        var r = DATA[Number(ask.getAttribute('data-bae-nc-ask'))];
        if (r) beginPrefill(r);
        return; /* keep the existing site-wide popup behavior */
      }

      var contact = target.closest('a, button');
      if (contact && isGenericContact(contact)) {
        stopPending();
        var m = document.getElementById(MODAL);
        var f = fieldOf(m);
        /* A generic inquiry shouldn't carry an untouched message from a previously selected community. */
        if (isGenerated(f)) {
          setValue(f, '');
          autoFilled = null;
        }
        return;
      }

      var link = target.closest('a[href]');
      if (!link) return;
      var u;
      try { u = new URL(link.getAttribute('href'), location.href); } catch (err) { return; }
      if (u.origin !== location.origin || u.hash !== '#communities' ||
          !/^\/new-construction\/?$/.test(u.pathname)) return;
      if (link.target && link.target !== '_self') return;
      var directory = document.getElementById('communities');
      if (!directory) return;

      e.preventDefault();
      try {
        if (location.hash !== '#communities') {
          history.pushState(history.state, '', location.pathname + location.search + '#communities');
        }
      } catch (err) { /* scrolling still works */ }

      var header = document.querySelector('nav#global-navbar .header') || document.querySelector('nav#global-navbar');
      var offset = 0;
      if (header) {
        var hs = getComputedStyle(header);
        if (hs.position === 'fixed' || hs.position === 'sticky') offset = Math.max(0, header.getBoundingClientRect().bottom);
      }
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var top = Math.max(0, window.pageYOffset + directory.getBoundingClientRect().top - offset);
      window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
    }, true);

    /* Reapply markers if Luxury Presence replaces native section content. */
    var markTimer = null;
    new MutationObserver(function (mutations) {
      var changed = false;
      for (var i = 0; i < mutations.length; i++) {
        if (!root.contains(mutations[i].target) && mutations[i].addedNodes.length) { changed = true; break; }
      }
      if (!changed || markTimer) return;
      markTimer = setTimeout(function () { markTimer = null; markNative(); }, 100);
    }).observe(document.body, { childList: true, subtree: true });
  }

  function start() {
    var root = document.getElementById('bae-nc-directory');
    if (!root || root.getAttribute('data-bae-nc-init') === '1') return;
    root.setAttribute('data-bae-nc-init', '1');
    root.classList.add('bae-nc');
    var fallback = root.querySelector('.bae-nc-fallback');
    root.innerHTML = MARKUP;
    if (fallback) { fallback.hidden = true; }
    root.classList.add('bae-nc-ready');
    keepFirstSectionBelowHeader();
    try { initPageFixes(root); } catch (e) { if (window.console && console.error) console.error('new-construction page fixes', e); }
    function byId(id) { return root.querySelector('#' + id); }
    try {
      initDirectory(root, byId);
    } catch (e) {
      if (window.console && console.error) console.error('new-construction directory', e);
    }
    ensureLeaflet().then(function () {
      try { if (typeof root.__baeNcMapRefresh === 'function') root.__baeNcMapRefresh(); } catch (e) { if (window.console && console.error) console.error(e); }
    }, function () { /* map stays unavailable; cards still work */ });
  }

  function initDirectory(root, byId) {
const cardsEl = byId('cards');
const citySel = byId('f-city');
const priceSel = byId('f-price');
const builderSel = byId('f-builder');
let market = 'Dallas-Fort Worth';
const PAGE_SIZE=12;
let visibleLimit=PAGE_SIZE;

function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function badgeClass(st){ if(/coming soon/i.test(st) && !/selling/i.test(st)) return 'soon'; if(/final|close/i.test(st)) return 'final'; return ''; }
function priceLabel(p){ return /^from/i.test(p) ? p.replace(/^from\s+(the\s+)?/i,'') : p; }
function pricePrefix(p){ return /^from/i.test(p) && /s$/i.test(p) ? 'From the' : 'From'; }

function fillSelects(){
  const rows = DATA.filter(r=>r.market===market);
  const cities=[...new Set(rows.map(r=>r.city))].sort();
  const builders=[...new Set(rows.map(r=>r.builder))].sort();
  citySel.innerHTML='<option value="">All cities</option>'+cities.map(c=>'<option>'+esc(c)+'</option>').join('');
  builderSel.innerHTML='<option value="">All builders</option>'+builders.map(c=>'<option>'+esc(c)+'</option>').join('');
}

function render(){
  const city=citySel.value, builder=builderSel.value, pr=priceSel.value;
  let rows = DATA.filter(r=>r.market===market);
  if(city) rows=rows.filter(r=>r.city===city);
  if(builder) rows=rows.filter(r=>r.builder===builder);
  if(pr){const [lo,hi]=pr.split('-').map(Number); rows=rows.filter(r=>r.price_from_usd>=lo && r.price_from_usd<hi);}
  rows.sort((a,b)=>a.city.localeCompare(b.city)||a.price_from_usd-b.price_from_usd);
  cardsEl.innerHTML = rows.map(r=>{
    const specs=[];
    if(r.isd) specs.push(['School district',r.isd]);
    if(r.sqft) specs.push(['Square feet',r.sqft.replace('-','–')]);
    if(r.beds) specs.push(['Bedrooms',r.beds.replace('-','–')]);
    if(r.home_types) specs.push(['Home type',r.home_types]);
    const inc = r.incentive ? '<div class="incentive"><b>Builder incentive</b>'+esc(r.incentive)+(r.incentive_end?'<span class="ends">'+(/window/i.test(r.incentive_end)?'Valid: ':'Offer ends: ')+esc(r.incentive_end.replace(/\s*\(offer window[^)]*\)/,''))+'</span>':'')+'</div>' : '';
    const ask = 'https://baerealty.com/contact?community='+encodeURIComponent(r.builder+' - '+r.community+', '+r.city);
    return '<article class="card" id="community-'+communityKey(r)+'" tabindex="-1">'
      +'<div class="card-top"><p class="builder">'+esc(r.builder)+'</p><h3>'+esc(r.community)+'</h3><div class="loc">'+esc(r.city)+', TX'+(hasLocation(r)?'<a href="#community-map" class="show-map" data-community="'+communityKey(r)+'" aria-label="Show '+esc(r.community)+' on map">Show on map</a>':'')+'</div><span class="badge '+badgeClass(r.status)+'">'+esc(r.status)+'</span></div>'
      +'<div class="card-body"><div class="price"><small>'+pricePrefix(r.price_from)+'</small><b>'+esc(priceLabel(r.price_from))+'</b></div>'
      +'<dl class="specs">'+specs.map(s=>'<div><dt>'+s[0]+'</dt><dd>'+esc(s[1])+'</dd></div>').join('')+'</dl>'
      +'<p class="desc">'+esc(DESC[r.builder+'|'+r.community]||'')+'</p>'
      +inc
      +'<div class="card-actions"><a class="btn btn-dark" data-bae-nc-ask="'+communityKey(r)+'" href="'+ask+'">Ask about this community</a><a class="link-out" href="'+esc(r.source_url)+'" target="_blank" rel="noopener">View builder site</a></div>'
      +'</div></article>';
  }).join('');
  byId('empty').style.display = rows.length ? 'none' : 'block';
  updateCommunityMap(rows);
  updateCardVisibility();
}
function updateCardVisibility(){
  const cards=[...cardsEl.querySelectorAll('.card')],total=cards.length;
  const shown=Math.min(visibleLimit,total);
  cards.forEach((c,i)=>{c.hidden=i>=shown;});
  const area=market==='Austin'?'the Austin area':'Dallas–Fort Worth';
  byId('results').textContent = shown<total
    ? 'Showing '+shown+' of '+total+' communities in '+area
    : 'Showing '+total+' '+(total===1?'community':'communities')+' in '+area;
  byId('load-more').hidden=total===0;
  byId('load-more-count').textContent='Showing '+shown+' of '+total;
  var moreButton=byId('show-more');
  moreButton.hidden=shown>=total;
  if(moreButton.hidden) moreButton.style.setProperty('display','none','important');
  else moreButton.style.removeProperty('display');
}
function resetCards(){visibleLimit=PAGE_SIZE;render();}
byId('show-more').addEventListener('click',()=>{
  const firstNew=visibleLimit;
  visibleLimit+=PAGE_SIZE;
  updateCardVisibility();
  if(byId('show-more').hidden){
    const next=cardsEl.querySelectorAll('.card')[firstNew];
    if(next)next.focus({preventScroll:true});
  }
});

root.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{
  root.querySelectorAll('.tab').forEach(x=>x.setAttribute('aria-selected','false'));
  t.setAttribute('aria-selected','true'); market=t.dataset.market; 
fillSelects(); resetCards();
}));
[citySel,priceSel,builderSel].forEach(s=>s.addEventListener('change',resetCards));
byId('f-reset').addEventListener('click',()=>{citySel.value='';priceSel.value='';builderSel.value='';resetCards();});

const communityKey=r=>String(DATA.indexOf(r));
function hasLocation(r){
 return r.lat!==null && r.lat!==undefined && r.lat!=='' && r.lng!==null && r.lng!==undefined && r.lng!=='' && Number.isFinite(Number(r.lat)) && Number.isFinite(Number(r.lng));
}
const reducedMotion=window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const scrollMode=()=>reducedMotion?'auto':'smooth';
let communityBasemap=null, communityMap=null, markerLayer=null, communityMarkers=new Map(), highlightTimer=null, pinTimer=null;
let touchPointer=false, touchSelected=null;
const mapEl=byId('community-map');

function switchMarket(next){
 root.querySelectorAll('.tab').forEach(x=>x.setAttribute('aria-selected',String(x.dataset.market===next)));
 market=next; fillSelects(); resetCards();
}
function mapPrice(r){
 if(!r.price_from) return '';
 if(/^from/i.test(r.price_from)) return pricePrefix(r.price_from)+' '+priceLabel(r.price_from);
 if(/^\s*\$|^[\d,]/.test(r.price_from)) return 'From '+r.price_from;
 return r.price_from;
}
function pinIcon(dx=0,dy=0){
 const mobile=window.matchMedia('(max-width:760px)').matches;
 const w=mobile?30:28, h=mobile?40:37;
 return L.divIcon({
  className:'community-pin',
  html:'<svg viewBox="0 0 28 37" aria-hidden="true" focusable="false"><path d="M14 1.5C7.1 1.5 1.5 7 1.5 13.8 1.5 23 14 35.5 14 35.5S26.5 23 26.5 13.8C26.5 7 20.9 1.5 14 1.5Z" fill="#C79B4E" stroke="#161616" stroke-width="1.8"/><circle cx="14" cy="13.8" r="4.6" fill="#161616"/></svg>',
  iconSize:[w,h], iconAnchor:[w/2-dx,h-dy], tooltipAnchor:[dx,-h+5+dy]
 });
}
function initCommunityMap(){
 if(communityMap) return true;
 if(!window.L || !L.markerClusterGroup){
  mapEl.textContent='The map could not be loaded. Browse the community cards below.';
  return false;
 }
 communityMap=L.map(mapEl,{scrollWheelZoom:false,zoomControl:true,tap:false}).setView([33.1,-97],9);
 // CARTO raster basemaps require an API key. Add one here to use CARTO Positron.
 const CARTO_API_KEY='';
 const osmCredit='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
 const addOsmFallback=()=>{
  if(communityMap._fallbackAdded)return;
  communityMap._fallbackAdded=true;
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:osmCredit,className:'osm-light-tiles',referrerPolicy:'strict-origin-when-cross-origin'}).addTo(communityMap);
 };
 if(CARTO_API_KEY){
  L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png?key='+encodeURIComponent(CARTO_API_KEY),{
   subdomains:'abcd',maxZoom:19,
   attribution:osmCredit+' &copy; <a href="https://carto.com/attributions">CARTO</a>'
  }).addTo(communityMap);
 }else{addOsmFallback();}
 markerLayer=L.markerClusterGroup({
  showCoverageOnHover:false,
  spiderfyOnMaxZoom:true,
  zoomToBoundsOnClick:true,
  maxClusterRadius:46,
  spiderLegPolylineOptions:{weight:1.5,color:'#C79B4E',opacity:.9},
  iconCreateFunction:function(cluster){
   const n=cluster.getChildCount();
   const size=n>=100?48:40;
   return L.divIcon({html:'<div><span>'+n+'</span></div>',className:'marker-cluster marker-cluster-gold'+(n>=100?' marker-cluster-large':''),iconSize:L.point(size,size),iconAnchor:L.point(size/2,size/2)});
  }
 }).addTo(communityMap);
 communityMap.on('zoomend',spreadCommunityPins);
 communityMap.on('click',()=>{touchSelected=null;closeCommunityTips();});
 mapEl.addEventListener('pointerdown',e=>{touchPointer=(e.pointerType==='touch'||e.pointerType==='pen');},true);
 return true;
}
function closeCommunityTips(){communityMarkers.forEach(m=>m.closeTooltip());}

function spreadCommunityPins(){
 if(!communityMap) return;
 const items=[...communityMarkers.entries()].map(([key,m])=>({key,m,p:communityMap.latLngToLayerPoint(m.getLatLng())}));
 const mobile=window.matchMedia('(max-width:760px)').matches;
 const dist=mobile?26:25;
 const offsets=items.map(()=>[0,0]);
 for(let iter=0;iter<80;iter++){
  let moved=false;
  for(let a=0;a<items.length;a++){
   for(let b=a+1;b<items.length;b++){
    let dx=(items[b].p.x+offsets[b][0])-(items[a].p.x+offsets[a][0]);
    let dy=(items[b].p.y+offsets[b][1])-(items[a].p.y+offsets[a][1]);
    const d=Math.hypot(dx,dy);
    if(d<dist){
     if(d<.01){const angle=(a+b)*1.7;dx=Math.cos(angle);dy=Math.sin(angle);}
     else {dx/=d;dy/=d;}
     const push=(dist-Math.max(d,.01))/2+.2;
     offsets[a][0]-=dx*push;offsets[a][1]-=dy*push;
     offsets[b][0]+=dx*push;offsets[b][1]+=dy*push;
     moved=true;
    }
   }
  }
  if(!moved) break;
 }
 items.forEach((it,j)=>{
  const dx=Math.round(offsets[j][0]*10)/10,dy=Math.round(offsets[j][1]*10)/10;
  const sig=dx+','+dy+','+mobile;
  if(it.m._pinSignature===sig) return;
  const selected=it.m.getElement() && it.m.getElement().classList.contains('is-selected');
  it.m.setIcon(pinIcon(dx,dy));
  it.m._pinSignature=sig;
  decoratePin(it.key,it.m);
  if(selected && it.m.getElement()) it.m.getElement().classList.add('is-selected');
 });
}
function decoratePin(key,m){
 const r=DATA[Number(key)],el=m.getElement();
 if(!el) return;
 el.dataset.community=key;
 el.setAttribute('aria-label',r.community+' by '+r.builder+(mapPrice(r)?', '+mapPrice(r):'')+'. View community card.');
 el.setAttribute('role','button');
}
function updateCommunityMap(rows){
 
 if(!initCommunityMap()){
  mapEl.textContent='The map could not be loaded. Browse the community cards below.';
  return;
 }
 communityMap.stop();
 markerLayer.clearLayers();
 communityMarkers.clear();touchSelected=null;
 const bounds=[];
 rows.forEach(r=>{
  if(!hasLocation(r)) return;
  const key=communityKey(r),ll=[Number(r.lat),Number(r.lng)];
  const m=L.marker(ll,{icon:pinIcon(),keyboard:true,riseOnHover:true,alt:r.community});
  m.bindTooltip('<b>'+esc(r.community)+'</b>'+esc(r.builder)+(mapPrice(r)?'<span class="tip-price">'+esc(mapPrice(r))+'</span>':'')+(r.precision==='approximate'?'<span>Approximate location</span>':'')+'<span class="tip-action">Tap to view community &rarr;</span>',{
   direction:'top',className:'community-tip',opacity:1
  });
  m.on('add',()=>decoratePin(key,m));
  m.on('tooltipopen',()=>{
   const tip=m.getTooltip(),el=tip && tip.getElement();
   if(el){
    el.classList.toggle('touch-tip',touchSelected===key);
    tip.update();
    if(!el._communityBound){
     el._communityBound=true;
     L.DomEvent.on(el,'click',e=>{L.DomEvent.stop(e);openCommunity(r);});
    }
   }
  });
  m.on('click',e=>{
   if(window.L && e.originalEvent) L.DomEvent.stopPropagation(e.originalEvent);
   const oe=e.originalEvent||{};
   const isTouch=oe.pointerType ? (oe.pointerType==='touch'||oe.pointerType==='pen') : (oe.type!=='keydown' && touchPointer && oe.detail!==0);
   if(isTouch && touchSelected!==key){
    closeCommunityTips();touchSelected=key;m.openTooltip();return;
   }
   openCommunity(r);
  });
  m.on('keypress',e=>{if(e.originalEvent.key==='Enter'||e.originalEvent.key===' '){L.DomEvent.preventDefault(e.originalEvent);openCommunity(r);}});
  m.on('mouseout',()=>{if(touchSelected===key) setTimeout(()=>{if(touchSelected===key)m.openTooltip();},0);});
  markerLayer.addLayer(m);communityMarkers.set(key,m);bounds.push(ll);
 });
 byId('map-empty').classList.toggle('show',bounds.length===0);
 communityMap.invalidateSize({pan:false});
 if(bounds.length){
  const mobile=window.matchMedia('(max-width:760px)').matches;
  communityMap.fitBounds(L.latLngBounds(bounds),{
   paddingTopLeft:[mobile?30:55,mobile?52:58],
   paddingBottomRight:[mobile?30:55,mobile?28:40],
   maxZoom:13,animate:false
  });
 }
 spreadCommunityPins();
}
function openCommunity(r){
 const key=communityKey(r);
 let card=byId('community-'+key);
 if(!card || market!==r.market){
  if(market!==r.market){switchMarket(r.market);card=byId('community-'+key);}
  if(!card){citySel.value='';priceSel.value='';builderSel.value='';render();card=byId('community-'+key);}
 }
 if(!card)return;
 if(card.hidden){
   const index=[...cardsEl.querySelectorAll('.card')].indexOf(card);
   visibleLimit=Math.max(visibleLimit,Math.ceil((index+1)/PAGE_SIZE)*PAGE_SIZE);
   updateCardVisibility();
 }
 closeCommunityTips();touchSelected=null;
 root.querySelectorAll('.card.map-highlight').forEach(c=>c.classList.remove('map-highlight'));
 clearTimeout(highlightTimer);
 card.classList.add('map-highlight');
 card.focus({preventScroll:true});
 card.scrollIntoView({behavior:scrollMode(),block:'center',inline:'nearest'});
 highlightTimer=setTimeout(()=>card.classList.remove('map-highlight'),3200);
}
cardsEl.addEventListener('click',e=>{
 const link=e.target.closest('.show-map');
 if(!link)return;
 e.preventDefault();
 const key=link.dataset.community,m=communityMarkers.get(key);
 if(!m || !communityMap)return;
 byId('community-map-section').scrollIntoView({behavior:scrollMode(),block:'center'});
 clearTimeout(pinTimer);
 const show=()=>{
  communityMap.invalidateSize({pan:false});
  communityMarkers.forEach(x=>{const el=x.getElement();if(el)el.classList.remove('is-selected');x.closeTooltip();});
  const reveal=()=>{
   communityMap.panTo(m.getLatLng(),{animate:!reducedMotion});
   const el=m.getElement();if(el)el.classList.add('is-selected');
   m.setZIndexOffset(1000);
   touchSelected=touchPointer?key:null;
   m.openTooltip();
  };
  if(markerLayer && markerLayer.zoomToShowLayer) markerLayer.zoomToShowLayer(m,reveal);
  else reveal();
  pinTimer=setTimeout(()=>{
   const current=m.getElement();if(current)current.classList.remove('is-selected');
   m.setZIndexOffset(0);
   if(!touchSelected || touchSelected===key){m.closeTooltip();touchSelected=null;}
  },3500);
 };
 show();
});

// counts derived from DATA so they stay correct when communities are added
(function(){
  const dfw=DATA.filter(r=>r.market==='Dallas-Fort Worth').length, aus=DATA.filter(r=>r.market==='Austin').length;
  const builders=new Set(DATA.map(r=>r.builder)).size;
  const set=(id,v)=>{const el=document.getElementById(id); if(el) el.textContent=v;};
  set('hero-dfw',dfw); set('hero-austin',aus); set('hero-builders',builders); set('tab-dfw',dfw); set('tab-austin',aus);
})();

function openCommunityHash(){
 let hash=location.hash;
 try{hash=decodeURIComponent(hash);}catch(e){}
 const match=/^#community-(\d+)$/.exec(hash);
 if(match && DATA[Number(match[1])])openCommunity(DATA[Number(match[1])]);
}
document.addEventListener('click',e=>{
 const link=e.target.closest('a[href^="#community-"]');
 if(!link)return;
 const match=/^#community-(\d+)$/.exec(link.getAttribute('href'));
 if(match && DATA[Number(match[1])]){e.preventDefault();openCommunity(DATA[Number(match[1])]);}
});
window.addEventListener('hashchange',openCommunityHash);
fillSelects(); render();
openCommunityHash();
    root.__baeNcMapRefresh = function () { render(); };
  }

const DATA = [{"market": "Dallas-Fort Worth", "builder": "Toll Brothers", "community": "Prestwick Grove", "city": "Frisco", "isd": "Prosper ISD", "price_from": "$964,995", "price_from_usd": "964995", "sqft": "2,993-4,757", "beds": "4-6", "home_types": "Single-family homes", "incentive": "Up to $110,000 to use your way + free multi-panel sliding door + $10,000 in financing incentives", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Prestwick-Grove", "lat": 33.203087, "lng": -96.796196, "address": "15161 Orchard St, Frisco, TX 75033", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Prestwick-Grove (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Toll Brothers", "community": "Toll Brothers at Fields", "city": "Frisco", "isd": "Frisco ISD", "price_from": "$1,499,000", "price_from_usd": "1499000", "sqft": "3,892-4,659+", "beds": "", "home_types": "Single-family homes; Woodlands Collection on 60 ft home sites", "incentive": "Final close out: special limited-time pricing on decorated model and final homes", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Final close out", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Toll-Brothers-at-Fields", "lat": 33.193413, "lng": -96.854627, "address": "3814 Grapeseed Dr, Frisco, TX 75033", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Toll-Brothers-at-Fields (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Toll Brothers", "community": "Star Trail", "city": "Prosper", "isd": "Prosper ISD", "price_from": "$1,056,995", "price_from_usd": "1056995", "sqft": "3,244-4,940", "beds": "4-6", "home_types": "Single-family homes on 76 ft home sites", "incentive": "Up to $100,000 to use your way + $20,000 in financing incentives + included media room option", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Star-Trail", "lat": 33.245159, "lng": -96.830348, "address": "821 Koby Cir, Prosper, TX 75078", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Star-Trail (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Britton Homes (a Perry Homes company)", "community": "Star Trail 76'", "city": "Prosper", "isd": "Prosper ISD", "price_from": "From the $1.1Ms", "price_from_usd": "1100000", "sqft": "3,300-4,900", "beds": "4-5", "home_types": "Single-family homes", "incentive": "Rate reductions and special home pricing on select homes for a limited time", "incentive_end": "", "status": "New phase now selling", "source_url": "https://www.brittonhomestexas.com/new-homes/texas/dallas/star-trail/star-trail-76", "lat": 33.244741, "lng": -96.83038, "address": "841 Overlook Drive, Prosper, TX 75078", "location_source": "https://www.brittonhomestexas.com/new-homes/texas/dallas/star-trail/star-trail-76 (builder sales center directions link)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Shaddock Homes", "community": "Brookhollow West", "city": "Prosper", "isd": "Prosper ISD", "price_from": "$629,000", "price_from_usd": "629000", "sqft": "2,308-3,599", "beds": "3-5", "home_types": "Single-family homes on 50 ft homesites", "incentive": "Winter buydown starting at 3.99% rate year one", "incentive_end": "", "status": "Selling", "source_url": "https://www.shaddockhomes.com/communities/dallas-fort-worth/prosper/brookhollow-west", "lat": 33.224544, "lng": -96.76031, "address": "2961 Mockingbird Lane, Prosper, TX 75078", "location_source": "https://www.shaddockhomes.com/communities/dallas-fort-worth/prosper/brookhollow-west (builder community coordinates and address in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Highland Homes", "community": "Mustang Lakes", "city": "Celina", "isd": "Prosper ISD and Celina ISD", "price_from": "From the $590s", "price_from_usd": "590000", "sqft": "", "beds": "", "home_types": "Single-family homes on 60, 74 and 86 ft lots", "incentive": "\"$20K Goes A Long Way!\" promotion", "incentive_end": "", "status": "Selling", "source_url": "https://www.highlandhomes.com/dfw/celina/mustang-lakes", "lat": 33.28851, "lng": -96.744256, "address": "2937 Harkaway Court, Celina, TX 75009", "location_source": "https://www.highlandhomes.com/dfw/celina/mustang-lakes (builder-listed home within the community; Nominatim street-level geocode, street only)", "precision": "approximate"}, {"market": "Dallas-Fort Worth", "builder": "Highland Homes", "community": "Cambridge Crossing", "city": "Celina", "isd": "Celina ISD", "price_from": "From the $490s", "price_from_usd": "490000", "sqft": "", "beds": "", "home_types": "Single-family homes on 50, 60 and 74 ft lots, plus Artisan Series 74s", "incentive": "\"$20K Goes A Long Way!\" promotion", "incentive_end": "", "status": "Selling", "source_url": "https://www.highlandhomes.com/dfw/celina/cambridge-crossing", "lat": 33.291072, "lng": -96.828185, "address": "3024 Manchester Court, Celina, TX 75009", "location_source": "https://www.highlandhomes.com/dfw/celina/cambridge-crossing (builder-listed home within the community; Nominatim street-level geocode, street only)", "precision": "approximate"}, {"market": "Dallas-Fort Worth", "builder": "Coventry Homes", "community": "Cambridge Crossing (60')", "city": "Celina", "isd": "Celina ISD", "price_from": "$649,990", "price_from_usd": "649990", "sqft": "2,932-4,308", "beds": "4-5", "home_types": "Single-family homes", "incentive": "Interest rates starting at 2.99% (5.959% APR) when financing through Jet HomeLoans", "incentive_end": "", "status": "Selling (60'); 50' and 70' sections coming soon", "source_url": "https://www.coventryhomes.com/new-homes/tx/celina/cambridge-crossing/", "lat": 33.294916, "lng": -96.822389, "address": "2233 Pinner Court, Celina, TX 75009", "location_source": "https://www.coventryhomes.com/new-homes/tx/celina/cambridge-crossing/ (builder community coordinates and address in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Perry Homes", "community": "Mosaic 50'", "city": "Celina", "isd": "Prosper ISD", "price_from": "From the $570s", "price_from_usd": "570000", "sqft": "2,100-3,600", "beds": "4-5", "home_types": "Single-family homes", "incentive": "Rate reductions and special home pricing on select homes for a limited time", "incentive_end": "", "status": "Now open; Phase 2", "source_url": "https://www.perryhomes.com/new-homes/texas/dallas/mosaic/mosaic-50", "lat": 33.261595, "lng": -96.846946, "address": "3953 Linear Drive, Celina, TX 75078", "location_source": "https://www.perryhomes.com/new-homes/texas/dallas/mosaic/mosaic-50 (builder sales center address; geocoded with US Census Geocoder)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Drees Custom Homes", "community": "Ramble", "city": "Celina", "isd": "", "price_from": "$738,900", "price_from_usd": "738900", "sqft": "2,726-5,294", "beds": "", "home_types": "Single-family; 74' rear entry, 74' front entry and 84' product lines", "incentive": "Grand opening incentives available; Save Your Way, up to $50,000", "incentive_end": "", "status": "Selling; model open", "source_url": "https://www.dreeshomes.com/new-homes-dallas-ft-worth/celina-tx/ramble/", "lat": 33.338447, "lng": -96.74574, "address": "Ramble, Celina, TX 75078", "location_source": "https://www.dreeshomes.com/new-homes-dallas-ft-worth/celina-tx/ramble/ (builder community location map)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Toll Brothers", "community": "Toll Brothers at Aster Park", "city": "McKinney", "isd": "Prosper ISD", "price_from": "$699,995", "price_from_usd": "699995", "sqft": "3,008-4,991+", "beds": "4-5", "home_types": "Single-family; Select Collection (60' sites) and Executive Collection (70' sites)", "incentive": "5.99% (6.28% APR) with no-cost extended rate lock", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Toll-Brothers-at-Aster-Park", "lat": 33.264241, "lng": -96.709766, "address": "7151 Valderama Ct, McKinney, TX 75071", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Toll-Brothers-at-Aster-Park (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Taylor Morrison", "community": "Highland Lakes 50s", "city": "McKinney", "isd": "Prosper ISD", "price_from": "$542,990", "price_from_usd": "542990", "sqft": "2,033-3,652", "beds": "3-5", "home_types": "Single-family homes", "incentive": "Conventional 5/6 ARM starting at 3.875% (5.633% APR) for the first 5 years with Taylor Morrison Home Funding", "incentive_end": "", "status": "Now selling", "source_url": "https://www.taylormorrison.com/tx/dallas/mckinney/highland-lakes-50s", "lat": 33.248187, "lng": -96.701361, "address": "4017 Holbrook Way, McKinney, TX 75071", "location_source": "https://www.taylormorrison.com/tx/dallas/mckinney/highland-lakes-50s (builder community coordinates and address in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Toll Brothers", "community": "Wildflower Ranch", "city": "Fort Worth", "isd": "Northwest ISD", "price_from": "$399,995", "price_from_usd": "399995", "sqft": "1,992-3,655", "beds": "3-5", "home_types": "Single-family; Elite Collection (50' sites) and Select Collection (60' sites)", "incentive": "5.99% (6.28% APR) with no-cost extended rate lock", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Wildflower-Ranch", "lat": 33.050177, "lng": -97.340422, "address": "853 Ranchland Rd, Fort Worth, TX 76247", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Wildflower-Ranch (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Drees Custom Homes", "community": "Furst Ranch", "city": "Argyle", "isd": "", "price_from": "$933,900", "price_from_usd": "933900", "sqft": "3,281-4,745", "beds": "4-6", "home_types": "Single-family homes", "incentive": "Save Your Way, up to $50,000", "incentive_end": "", "status": "Selling; new model now open", "source_url": "https://www.dreeshomes.com/new-homes-dallas-ft-worth/argyle-tx/comm-furst-ranch/furst-ranch/", "lat": 33.076497, "lng": -97.186907, "address": "2012 Rangeland Way, Argyle, TX 76226", "location_source": "https://www.dreeshomes.com/new-homes-dallas-ft-worth/argyle-tx/comm-furst-ranch/furst-ranch/ (builder community location map)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "David Weekley Homes", "community": "Furst Ranch", "city": "Bartonville", "isd": "Argyle ISD", "price_from": "From the $674s", "price_from_usd": "674000", "sqft": "2,305-4,027", "beds": "3-5", "home_types": "Single-family homes on 50 ft homesites", "incentive": "7% of base price in flex dollars on select Dallas/Ft. Worth homes purchased July 1 to December 31, 2026", "incentive_end": "December 31, 2026", "status": "Now selling", "source_url": "https://www.davidweekleyhomes.com/new-homes/tx/dallas-ft-worth/bartonville/furst-ranch", "lat": 33.076088, "lng": -97.192778, "address": "2112 Rangeland Way, Bartonville, TX 76226", "location_source": "https://www.davidweekleyhomes.com/new-homes/tx/dallas-ft-worth/bartonville/furst-ranch (builder community address and map coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Tri Pointe Homes", "community": "Bridgewater Discovery 50s", "city": "Midlothian", "isd": "Waxahachie ISD", "price_from": "From the mid $300s", "price_from_usd": "350000", "sqft": "1,630-3,270", "beds": "3-5", "home_types": "Single-family homes on 50 ft homesites", "incentive": "Conventional and FHA 1-0 buydown, first-year rate as low as 3.990%; The Value of Now Sales Event in DFW (closing credit)", "incentive_end": "", "status": "Now selling", "source_url": "https://www.tripointehomes.com/tx/dallas-fort-worth/discovery-at-bridgewater", "lat": 32.456699, "lng": -96.934212, "address": "2410 Cascade Ct, Midlothian, TX 76065", "location_source": "https://www.tripointehomes.com/tx/dallas-fort-worth/discovery-at-bridgewater (builder community coordinates and address in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Pulte Homes", "community": "Overland Grove", "city": "Forney", "isd": "Forney ISD", "price_from": "$379,990", "price_from_usd": "379990", "sqft": "2,152-3,307", "beds": "3-5", "home_types": "Single-family homes", "incentive": "", "incentive_end": "", "status": "Selling", "source_url": "https://www.pulte.com/homes/texas/dallas/forney/overland-grove-211679", "lat": 32.718994, "lng": -96.480197, "address": "838 Earl Cove Drive, Forney, TX 75126", "location_source": "https://www.pulte.com/homes/texas/dallas/forney/overland-grove-211679 (builder community coordinates and address)", "precision": "exact"}, {"market": "Austin", "builder": "Toll Brothers", "community": "Travisso", "city": "Leander", "isd": "Leander ISD", "price_from": "$394,995", "price_from_usd": "394995", "sqft": "2,205-7,000+", "beds": "", "home_types": "Single-family; 5 collections on 60 to 100 ft home sites", "incentive": "5.99% (6.28% APR) with no-cost extended rate lock", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Travisso", "lat": 30.528912, "lng": -97.918393, "address": "4913 Olimpico Way, Leander, TX 78641", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Travisso (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "David Weekley Homes", "community": "Leander Estates", "city": "Leander", "isd": "Leander ISD", "price_from": "From the $800s", "price_from_usd": "800000", "sqft": "2,507-4,994", "beds": "3-5", "home_types": "Single-family ranch-style homes on one-acre homesites", "incentive": "", "incentive_end": "", "status": "Now selling", "source_url": "https://www.davidweekleyhomes.com/new-homes/tx/austin/leander/leander-estates", "lat": 30.599497, "lng": -97.914194, "address": "3085 Honeywood Drive, Leander, TX 78641", "location_source": "https://www.davidweekleyhomes.com/new-homes/tx/austin/leander/leander-estates (builder community address and map coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Highland Homes", "community": "Palmera Ridge", "city": "Leander", "isd": "Leander ISD", "price_from": "From the $740s", "price_from_usd": "740000", "sqft": "", "beds": "", "home_types": "Single-family homes on 60 and 70 ft lots", "incentive": "Rates as low as 5.25%", "incentive_end": "", "status": "Now selling", "source_url": "https://www.highlandhomes.com/austin/leander/palmera-ridge", "lat": 30.608317, "lng": -97.831873, "address": "Palmera Ridge, Leander, TX 78641", "location_source": "https://www.highlandhomes.com/austin/leander/palmera-ridge (builder Local Guidebook map link for the community)", "precision": "exact"}, {"market": "Austin", "builder": "David Weekley Homes", "community": "Wolf Ranch - West Bend", "city": "Georgetown", "isd": "Georgetown ISD", "price_from": "From the $649s", "price_from_usd": "649000", "sqft": "2,870-4,079", "beds": "4-5", "home_types": "Single-family homes on 60 ft homesites", "incentive": "", "incentive_end": "", "status": "Now selling", "source_url": "https://www.davidweekleyhomes.com/new-homes/tx/austin/georgetown/wolf-ranch", "lat": 30.625272, "lng": -97.724161, "address": "1805 Morning Mist Drive, Georgetown, TX 78628", "location_source": "https://www.davidweekleyhomes.com/new-homes/tx/austin/georgetown/wolf-ranch (builder community address and map coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Perry Homes", "community": "Wolf Ranch 51'", "city": "Georgetown", "isd": "Georgetown ISD", "price_from": "From the $620s", "price_from_usd": "620000", "sqft": "1,900-3,100", "beds": "3-5", "home_types": "Single-family homes", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/wolf-ranch/wolf-ranch-51", "lat": 30.638291, "lng": -97.704625, "address": "109 Blackberry Cove, Georgetown, TX 78628", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/wolf-ranch/wolf-ranch-51 (builder sales center directions link)", "precision": "exact"}, {"market": "Austin", "builder": "Taylor Morrison", "community": "Parkside on the River 50s", "city": "Georgetown", "isd": "", "price_from": "$541,903", "price_from_usd": "541903", "sqft": "2,575-2,895", "beds": "4-5", "home_types": "Single-family homes", "incentive": "Price reduced by $100,000 (from $641,903); conventional fixed rate with temporary buydown, 3.99% year 1 then 4.99% (5.07% APR), on select homes", "incentive_end": "", "status": "Final opportunity", "source_url": "https://www.taylormorrison.com/tx/austin/georgetown/parkside-on-the-river-50s", "lat": 30.601603, "lng": -97.755919, "address": "Georgetown, TX 78628", "location_source": "https://www.taylormorrison.com/tx/austin/georgetown/parkside-on-the-river-50s (builder community coordinates and address in structured data)", "precision": "exact"}, {"market": "Austin", "builder": "David Weekley Homes", "community": "Headwaters 50' - Executive Series", "city": "Dripping Springs", "isd": "Dripping Springs ISD", "price_from": "From the $622s", "price_from_usd": "622000", "sqft": "2,486-3,124", "beds": "4-5", "home_types": "Single-family homes on 50 ft homesites", "incentive": "", "incentive_end": "", "status": "Now selling", "source_url": "https://www.davidweekleyhomes.com/new-homes/tx/austin/dripping-springs/headwaters-50-executive-series", "lat": 30.200014, "lng": -98.048091, "address": "121 Dayridge Drive, Dripping Springs, TX 78620", "location_source": "https://www.davidweekleyhomes.com/new-homes/tx/austin/dripping-springs/headwaters-50-executive-series (builder community address and map coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Toll Brothers", "community": "Clara Vista at Waterridge", "city": "Kyle", "isd": "Hays ISD", "price_from": "$749,995", "price_from_usd": "749995", "sqft": "3,152-5,902+", "beds": "", "home_types": "Single-family; Brook and Spring Collections on 80 and 100 ft home sites", "incentive": "5.99% (6.28% APR) with no-cost extended rate lock", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Clara-Vista-at-Waterridge", "lat": 30.007273, "lng": -97.911818, "address": "134 Shiner Ave, Kyle, TX 78640", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Clara-Vista-at-Waterridge (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Toll Brothers", "community": "Toll Brothers at Furst Ranch - Grove Collection", "city": "Bartonville", "isd": "Argyle ISD", "price_from": "$851,995", "price_from_usd": "851995", "sqft": "3,000-5,000", "beds": "3-6", "home_types": "Single-family homes on 70 ft home sites", "incentive": "Up to $90,000 to use your way + free multi-panel sliding door + $10,000 in financing incentives", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Toll-Brothers-at-Furst-Ranch/Grove-Collection", "lat": 33.076127, "lng": -97.193806, "address": "2008 Rangeland Way, Bartonville, TX 76226", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Toll-Brothers-at-Furst-Ranch/Grove-Collection (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Bloomfield Homes", "community": "Painted Tree", "city": "McKinney", "isd": "McKinney ISD", "price_from": "$559,990", "price_from_usd": "559990", "sqft": "2,098-4,238", "beds": "3-6", "home_types": "Single-family homes; Signature Series", "incentive": "", "incentive_end": "", "status": "Selling", "source_url": "https://www.bloomfieldhomes.com/new-homes/tx/mckinney/painted-tree/", "lat": 33.232967, "lng": -96.667304, "address": "4005 Attwater Street, McKinney, TX 75071", "location_source": "https://www.bloomfieldhomes.com/new-homes/tx/mckinney/painted-tree/ (builder model address and community map coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Highland Homes", "community": "Pecan Square: 100ft. lots", "city": "Northlake", "isd": "Northwest ISD", "price_from": "$933,990", "price_from_usd": "933990", "sqft": "", "beds": "", "home_types": "Single-family homes on 100 ft lots", "incentive": "$20K Goes A Long Way! promotion", "incentive_end": "", "status": "Now selling", "source_url": "https://www.highlandhomes.com/dfw/northlake/pecan-square/100ft-lots/section", "lat": 33.09902, "lng": -97.253551, "address": "720 Redbrick Ln., Northlake, TX 76247", "location_source": "https://www.highlandhomes.com/dfw/northlake/pecan-square/100ft-lots/section (builder model address and directions link coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Highland Homes", "community": "Aster Park: 50ft. lots", "city": "McKinney", "isd": "Prosper ISD", "price_from": "$581,990", "price_from_usd": "581990", "sqft": "", "beds": "", "home_types": "Single-family homes on 50 ft lots", "incentive": "$20K Goes A Long Way! promotion", "incentive_end": "", "status": "New lots now available", "source_url": "https://www.highlandhomes.com/dfw/mckinney/aster-park/50ft-lots/section", "lat": 33.265088, "lng": -96.709899, "address": "7166 Valderama Ct, McKinney, TX 75071", "location_source": "https://www.highlandhomes.com/dfw/mckinney/aster-park/50ft-lots/section (builder model address and directions link coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Highland Homes", "community": "Treeline", "city": "Justin", "isd": "Northwest ISD", "price_from": "$407,990", "price_from_usd": "407990", "sqft": "", "beds": "", "home_types": "Single-family homes", "incentive": "$20K Goes A Long Way! promotion", "incentive_end": "", "status": "Selling", "source_url": "https://www.highlandhomes.com/dfw/justin/treeline", "lat": 33.08409, "lng": -97.332006, "address": "11713 Canopy Trail, Justin, TX 76247", "location_source": "https://www.highlandhomes.com/dfw/justin/treeline (builder model address and directions link coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Bloomfield Homes", "community": "Christie Ranch", "city": "Frisco", "isd": "Frisco ISD", "price_from": "$624,990", "price_from_usd": "624990", "sqft": "2,098-3,557", "beds": "3-6", "home_types": "Single-family homes; Classic Series", "incentive": "", "incentive_end": "", "status": "Selling", "source_url": "https://www.bloomfieldhomes.com/new-homes/tx/frisco/christie-ranch/", "lat": 33.187014, "lng": -96.865389, "address": "Christie Ranch, Frisco, TX 75033", "location_source": "https://www.bloomfieldhomes.com/new-homes/tx/frisco/christie-ranch/ (builder community map coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "First Texas Homes", "community": "Shady Valley Estates", "city": "Midlothian", "isd": "Midlothian ISD", "price_from": "From the $460,000's", "price_from_usd": "460000", "sqft": "2,508-4,378", "beds": "4-6", "home_types": "Single-family homes", "incentive": "Up to $15K Flex Cash; zero down available; rate buydown as low as 3.99% and no interest payments for 3 months on quick move-in homes only", "incentive_end": "", "status": "Selling", "source_url": "https://www.firsttexashomes.com/community/midlothian/16553/shady-valley-estates/", "lat": 32.461147, "lng": -96.965144, "address": "2009 Hidden Creek Drive, Midlothian, TX 76065", "location_source": "https://www.firsttexashomes.com/community/midlothian/16553/shady-valley-estates/ (builder sales center address and coordinates in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "American Legend Homes", "community": "Meraki", "city": "Forney", "isd": "Forney ISD", "price_from": "$423,990", "price_from_usd": "423990", "sqft": "2,168-3,500", "beds": "3-5", "home_types": "Single-family homes on 50 x 130 homesites", "incentive": "$40K to use your way for a limited time (buy a lower rate, apply to closing costs or use as a price reduction)", "incentive_end": "", "status": "Selling", "source_url": "https://www.amlegendhomes.com/communities/texas/forney/meraki", "lat": 32.801923, "lng": -96.385796, "address": "2015 Meraki Parkway, Forney, TX 75126", "location_source": "https://www.amlegendhomes.com/communities/texas/forney/meraki (builder sales center address and coordinates in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "David Weekley Homes", "community": "Northshore at Lakewood Village - Classic Series", "city": "Lakewood Village", "isd": "Little Elm ISD", "price_from": "From the $766s", "price_from_usd": "766000", "sqft": "3,001-4,365", "beds": "4-5", "home_types": "Single-family homes on 1/3-acre homesites", "incentive": "7% of base price in flex dollars on select Dallas/Ft. Worth homes purchased July 1 to December 31, 2026", "incentive_end": "December 31, 2026", "status": "Now selling", "source_url": "https://www.davidweekleyhomes.com/new-homes/tx/dallas-ft-worth/lakewood-village/northshore-at-lakewood-village-classic-series", "lat": 33.141902, "lng": -96.982106, "address": "2238 Village Trail, Lakewood Village, TX 75068", "location_source": "https://www.davidweekleyhomes.com/new-homes/tx/dallas-ft-worth/lakewood-village/northshore-at-lakewood-village-classic-series (builder community address and map coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Coventry Homes", "community": "Heath Golf and Yacht Club", "city": "Heath", "isd": "", "price_from": "$588,990", "price_from_usd": "588990", "sqft": "2,342-3,894", "beds": "4-5", "home_types": "Single-family homes", "incentive": "Interest rates starting at 2.99% (5.959% APR) when financing through Jet HomeLoans", "incentive_end": "", "status": "Selling", "source_url": "https://www.coventryhomes.com/new-homes/tx/heath/heath-golf-and-yacht-club/", "lat": 32.821953, "lng": -96.47354, "address": "2007 Trophy Drive, Heath, TX 75032", "location_source": "https://www.coventryhomes.com/new-homes/tx/heath/heath-golf-and-yacht-club/ (builder sales office address and community map coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "David Weekley Homes", "community": "Pecan Square - Gardens", "city": "Northlake", "isd": "Northwest ISD", "price_from": "From the $495s", "price_from_usd": "495000", "sqft": "2,063-3,426", "beds": "3-5", "home_types": "Single-family homes on 50 ft homesites", "incentive": "7% of base price in flex dollars on select Dallas/Ft. Worth homes purchased July 1 to December 31, 2026", "incentive_end": "December 31, 2026", "status": "Now selling", "source_url": "https://www.davidweekleyhomes.com/new-homes/tx/dallas-ft-worth/northlake/pecan-square", "lat": 33.100561, "lng": -97.250064, "address": "701 Redbrick Lane, Northlake, TX 76247", "location_source": "https://www.davidweekleyhomes.com/new-homes/tx/dallas-ft-worth/northlake/pecan-square (builder community address and coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Kindred Homes", "community": "Berkshire Estates", "city": "Mesquite", "isd": "Forney ISD and Crandall ISD", "price_from": "$585,000", "price_from_usd": "585000", "sqft": "3,025-4,151", "beds": "3-6", "home_types": "Single-family homes on one-acre homesites", "incentive": "End of year savings: 3% toward closing costs, up to $25,000, plus 1% interest rate reduction", "incentive_end": "", "status": "Selling", "source_url": "https://www.kindredhomes.com/new-homes/texas/dallas-fort-worth/mesquite/berkshire-estates", "lat": 32.681618, "lng": -96.421193, "address": "6708 Bassett Lane, Mesquite, TX 75126", "location_source": "https://www.kindredhomes.com/new-homes/texas/dallas-fort-worth/mesquite/berkshire-estates (builder sales office address; US Census geocoder)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "American Legend Homes", "community": "Ten Mile Creek", "city": "Celina", "isd": "Celina ISD", "price_from": "$495,990", "price_from_usd": "495990", "sqft": "2,000-4,000", "beds": "3-5", "home_types": "Single-family homes on 55 ft and 60 ft homesites", "incentive": "", "incentive_end": "", "status": "Selling", "source_url": "https://www.amlegendhomes.com/communities/texas/celina/ten-mile-creek", "lat": 33.295889, "lng": -96.744564, "address": "2101 Baxter Road, Celina, TX 75009", "location_source": "https://www.amlegendhomes.com/communities/texas/celina/ten-mile-creek (builder sales center address and coordinates in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Pulte Homes", "community": "Highland Lakes", "city": "McKinney", "isd": "Prosper ISD", "price_from": "$504,990", "price_from_usd": "504990", "sqft": "1,815-3,566", "beds": "3-5", "home_types": "Single-family; Signature Series and Terrace Series", "incentive": "", "incentive_end": "", "status": "Selling", "source_url": "https://www.pulte.com/homes/texas/dallas/mckinney/highland-lakes-211120", "lat": 33.24873, "lng": -96.70066, "address": "4016 Holbrook Way, McKinney, TX 75071", "location_source": "https://www.pulte.com/homes/texas/dallas/mckinney/highland-lakes-211120 (builder address in structured data; Nominatim street-level geocode, street only)", "precision": "approximate"}, {"market": "Dallas-Fort Worth", "builder": "Grand Homes", "community": "Monterra", "city": "Fate", "isd": "Rockwall ISD", "price_from": "From $440K", "price_from_usd": "440000", "sqft": "1,956-4,787", "beds": "3-6", "home_types": "Custom single-family homes", "incentive": "Enjoy $25,000 in elevation upgrades", "incentive_end": "", "status": "Now selling", "source_url": "https://www.grandhomes.com/new-home-communities/monterra/", "lat": 32.948621, "lng": -96.402504, "address": "1026 Monterra Way, Fate, TX 75087", "location_source": "https://www.grandhomes.com/new-home-communities/monterra/ (builder community address; US Census geocoder)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Perry Homes", "community": "Meraki 50'", "city": "Forney", "isd": "Forney ISD", "price_from": "From the $540s", "price_from_usd": "540000", "sqft": "2,200-3,600", "beds": "3-5", "home_types": "Single-family homes on 50 ft lots", "incentive": "Best incentives of the year! Rate reductions and special home pricing on select homes for a limited time", "incentive_end": "", "status": "Now open", "source_url": "https://www.perryhomes.com/new-homes/texas/dallas/meraki/meraki-50", "lat": 32.798087, "lng": -96.385904, "address": "2013 Meraki Parkway, Forney, TX 75126", "location_source": "https://www.perryhomes.com/new-homes/texas/dallas/meraki/meraki-50 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Perry Homes", "community": "Terraces 62'", "city": "Rockwall", "isd": "Rockwall ISD", "price_from": "From the $590s", "price_from_usd": "590000", "sqft": "2,600-4,000", "beds": "4-5", "home_types": "Single-family homes on 62 ft lots", "incentive": "Best incentives of the year! Rate reductions and special home pricing on select homes for a limited time", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/dallas/terraces/terraces-62", "lat": 32.937986, "lng": -96.435267, "address": "913 Canyon Drive, Rockwall, TX 75087", "location_source": "https://www.perryhomes.com/new-homes/texas/dallas/terraces/terraces-62 (builder sales center address; Nominatim geocode of the address)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Landon Homes", "community": "Fields East Village Townhomes", "city": "Frisco", "isd": "Frisco ISD", "price_from": "From the mid $500s", "price_from_usd": "550000", "sqft": "1,963-2,086", "beds": "3", "home_types": "Townhomes on 30 ft homesites", "incentive": "", "incentive_end": "", "status": "Selling", "source_url": "https://landonhomes.com/new-home-communities/east-village-towne-series/", "lat": 33.197747, "lng": -96.822085, "address": "7322 Lathrop Lane, Frisco, TX 75033", "location_source": "https://landonhomes.com/new-home-communities/east-village-towne-series/ (builder model address; Nominatim street-level geocode, street only)", "precision": "approximate"}, {"market": "Dallas-Fort Worth", "builder": "David Weekley Homes", "community": "Northshore at Lakewood Village - Garden Series", "city": "Lakewood Village", "isd": "Little Elm ISD", "price_from": "From the $579s", "price_from_usd": "579000", "sqft": "2,501-4,667", "beds": "4-5", "home_types": "Single-family homes on oversized homesites", "incentive": "7% of base price in flex dollars on select Dallas/Ft. Worth homes purchased July 1 to December 31, 2026", "incentive_end": "December 31, 2026", "status": "Now selling", "source_url": "https://www.davidweekleyhomes.com/new-homes/tx/dallas-ft-worth/lakewood-village/northshore-at-lakewood-village-garden-series", "lat": 33.141902, "lng": -96.982106, "address": "2238 Village Trail, Lakewood Village, TX 75068", "location_source": "https://www.davidweekleyhomes.com/new-homes/tx/dallas-ft-worth/lakewood-village/northshore-at-lakewood-village-garden-series (builder community address and map coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "First Texas Homes", "community": "Pecan Hill", "city": "McKinney", "isd": "McKinney ISD", "price_from": "From the $560,000's", "price_from_usd": "560000", "sqft": "2,122-3,744", "beds": "4-5", "home_types": "Single-family homes", "incentive": "Up to $15K Flex Cash", "incentive_end": "", "status": "Selling", "source_url": "https://www.firsttexashomes.com/community/mckinney/16559/pecan-hill/", "lat": 33.207207, "lng": -96.680007, "address": "1108 Midnight Trl, McKinney, TX 75071", "location_source": "https://www.firsttexashomes.com/community/mckinney/16559/pecan-hill/ (builder sales center address and coordinates in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Taylor Morrison", "community": "The Ridge at Northlake 50s", "city": "Northlake", "isd": "Argyle ISD", "price_from": "$512,990", "price_from_usd": "512990", "sqft": "2,279-3,652", "beds": "4-5", "home_types": "Single-family homes", "incentive": "Conventional 5/6 ARM starting at 3.875% (5.633% APR) for the first 5 years with Taylor Morrison Home Funding", "incentive_end": "", "status": "Now selling", "source_url": "https://www.taylormorrison.com/tx/dallas/northlake/the-ridge-at-northlake-50", "lat": 33.128724, "lng": -97.227491, "address": "1100 Tupelo Landing, Northlake, TX 76226", "location_source": "https://www.taylormorrison.com/tx/dallas/northlake/the-ridge-at-northlake-50 (builder sales center address and community coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "First Texas Homes", "community": "Edgewood Creek", "city": "Celina", "isd": "Prosper ISD", "price_from": "From the $450,000's", "price_from_usd": "450000", "sqft": "2,122-3,744", "beds": "4-5", "home_types": "Single-family homes", "incentive": "Up to $15K Flex Cash; 5.49% fixed rate on quick move-in homes only", "incentive_end": "", "status": "Selling", "source_url": "https://www.firsttexashomes.com/community/celina/16535/edgewood-creek/", "lat": 33.280733, "lng": -96.887898, "address": "3336 Edgewood Creek Boulevard, Celina, TX 75009", "location_source": "https://www.firsttexashomes.com/community/celina/16535/edgewood-creek/ (builder sales center address and coordinates in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Centre Living Homes", "community": "Newman Village Townhomes", "city": "Frisco", "isd": "Frisco ISD", "price_from": "$634,900", "price_from_usd": "634900", "sqft": "2,292-2,629", "beds": "3-4", "home_types": "Townhomes", "incentive": "3.99% interest rate special or $40,000 Your Way incentive on the last 2 homes", "incentive_end": "", "status": "Community close out; 2 homes remaining", "source_url": "https://centrelivinghomes.com/new-homes/tx/frisco/newman-village-townhomes/10180/", "lat": 33.176112, "lng": -96.850015, "address": "11811 Brubaker Drive, Frisco, TX 75033", "location_source": "https://centrelivinghomes.com/new-homes/tx/frisco/newman-village-townhomes/10180/ (builder community address and map coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "American Legend Homes", "community": "Ramble", "city": "Celina", "isd": "Celina ISD", "price_from": "$404,990", "price_from_usd": "404990", "sqft": "1,619-4,400", "beds": "3-5", "home_types": "Single-family homes on 40 ft and 60 ft homesites", "incentive": "$30K Flex Cash on select inventory and 1st year HOA dues", "incentive_end": "", "status": "Selling", "source_url": "https://www.amlegendhomes.com/communities/texas/celina/ramble", "lat": 33.34962, "lng": -96.768672, "address": "1416 Frontcountry Lane, Celina, TX 75009", "location_source": "https://www.amlegendhomes.com/communities/texas/celina/ramble (builder sales center address and coordinates in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Perry Homes", "community": "Cambridge Crossing 50'", "city": "Celina", "isd": "Celina ISD", "price_from": "From the $590s", "price_from_usd": "590000", "sqft": "2,200-3,700", "beds": "3-5", "home_types": "Single-family homes on 50 ft lots", "incentive": "Best incentives of the year! Rate reductions and special home pricing on select homes for a limited time", "incentive_end": "", "status": "New phase now open", "source_url": "https://www.perryhomes.com/new-homes/texas/dallas/cambridge-crossing/cambridge-crossing-50", "lat": 33.296023, "lng": -96.821637, "address": "2209 Pinner Court, Celina, TX 75009", "location_source": "https://www.perryhomes.com/new-homes/texas/dallas/cambridge-crossing/cambridge-crossing-50 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Drees Custom Homes", "community": "McCreary Meadows", "city": "Parker", "isd": "", "price_from": "$1,305,900", "price_from_usd": "1305900", "sqft": "3,497-5,947", "beds": "4-5", "home_types": "Single-family homes on 1 to 2 acre homesites", "incentive": "Save Your Way, up to $50,000", "incentive_end": "", "status": "Selling", "source_url": "https://www.dreeshomes.com/new-homes-dallas-ft-worth/parker/comm-mccreary-meadows/mccreary-estates/", "lat": 33.051425, "lng": -96.590528, "address": "7203 Leslie Lane, Parker, TX 75098", "location_source": "https://www.dreeshomes.com/new-homes-dallas-ft-worth/parker/comm-mccreary-meadows/mccreary-estates/ (builder community location address and map coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Grand Homes", "community": "Somercrest", "city": "Midlothian", "isd": "Midlothian ISD", "price_from": "From $669K", "price_from_usd": "669000", "sqft": "3,659-4,244", "beds": "4-5", "home_types": "Custom single-family homes", "incentive": "", "incentive_end": "", "status": "Now selling", "source_url": "https://www.grandhomes.com/new-home-communities/somercrest/", "lat": 32.454708, "lng": -96.966044, "address": "2406 Shane Dr, Midlothian, TX 76065", "location_source": "https://www.grandhomes.com/new-home-communities/somercrest/ (builder community address; US Census geocoder)", "precision": "exact"}, {"market": "Austin", "builder": "Highland Homes", "community": "East View Farms: 62ft. lots", "city": "Georgetown", "isd": "Georgetown ISD", "price_from": "$469,990", "price_from_usd": "469990", "sqft": "", "beds": "", "home_types": "Single-family homes on 62 ft lots", "incentive": "$30K Your Way on new builds; grand opening special", "incentive_end": "", "status": "Selling", "source_url": "https://www.highlandhomes.com/austin/georgetown/east-view-farms/62ft-lots/section", "lat": 30.640439, "lng": -97.624543, "address": "200 San Angelo, Georgetown, TX 78626", "location_source": "https://www.highlandhomes.com/austin/georgetown/east-view-farms/62ft-lots/section (builder model address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Drees Custom Homes", "community": "Rough Hollow The District", "city": "Lakeway", "isd": "Lake Travis ISD", "price_from": "$669,900", "price_from_usd": "669900", "sqft": "2,089-2,817", "beds": "3-4", "home_types": "Single-family homes", "incentive": "Save 50% on home upgrades: half off up to $100,000 in Drees design upgrades", "incentive_end": "", "status": "Selling", "source_url": "https://www.dreeshomes.com/new-homes-austin/lakeway-tx/rough-hollow/rough-hollow-the-district/", "lat": 30.348604, "lng": -98.010471, "address": "102 Pennybacker Ln, Lakeway, TX 78738", "location_source": "https://www.dreeshomes.com/new-homes-austin/lakeway-tx/rough-hollow/rough-hollow-the-district/ (builder community location address and map coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "DRB Homes", "community": "Hawkes Landing", "city": "Leander", "isd": "", "price_from": "$499,990", "price_from_usd": "499990", "sqft": "2,560-4,364", "beds": "3-6", "home_types": "Single-family homes", "incentive": "6% in Flex Cash or lower rates on select quick move-in homes", "incentive_end": "", "status": "Selling", "source_url": "https://www.drbhomes.com/drbhomes/find-your-home/communities/texas/austin/hawkes-landing/overview", "lat": 30.581229, "lng": -97.888249, "address": "321 Sterling Ridge Drive, Leander, TX 78641", "location_source": "https://www.drbhomes.com/drbhomes/find-your-home/communities/texas/austin/hawkes-landing/overview (builder sales office address and map coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Flintrock Builders", "community": "Daniels Mountain", "city": "Georgetown", "isd": "Florence ISD", "price_from": "From $720K", "price_from_usd": "720000", "sqft": "2,386-3,342", "beds": "4-5", "home_types": "Single-family homes; Legacy II collection", "incentive": "", "incentive_end": "", "status": "Selling", "source_url": "https://flintrockbuilders.com/communities/daniels-mountain/", "lat": 30.75027, "lng": -97.85381, "address": "200 Saddle Springs Drive, Georgetown, TX 78633", "location_source": "https://flintrockbuilders.com/communities/daniels-mountain/ (builder community address and map coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Perry Homes", "community": "6 Creeks 60'", "city": "Kyle", "isd": "Hays CISD", "price_from": "From the $690s", "price_from_usd": "690000", "sqft": "2,700-4,100", "beds": "4-5", "home_types": "Single-family homes on 60 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/6-creeks/6-creeks-60", "lat": 30.013018, "lng": -97.903828, "address": "324 Vale Run, Kyle, TX 78640", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/6-creeks/6-creeks-60 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Pulte Homes", "community": "Wolf Ranch", "city": "Georgetown", "isd": "", "price_from": "$417,990", "price_from_usd": "417990", "sqft": "1,619-2,466", "beds": "3-4", "home_types": "Single-family homes; Signature Series", "incentive": "12 Days of Savings: choose $6,000 toward furnishing your new Pulte home or a year of groceries", "incentive_end": "", "status": "Selling", "source_url": "https://www.pulte.com/homes/texas/austin/georgetown/wolf-ranch-211180", "lat": 30.624084, "lng": -97.723341, "address": "1700 Morning Mist Drive, Georgetown, TX 78628", "location_source": "https://www.pulte.com/homes/texas/austin/georgetown/wolf-ranch-211180 (builder address in structured data; Nominatim street-level geocode, street only)", "precision": "approximate"}, {"market": "Austin", "builder": "Drees Custom Homes", "community": "Wolf Ranch West Bend - 60'", "city": "Georgetown", "isd": "", "price_from": "$715,900", "price_from_usd": "715900", "sqft": "2,753-4,215", "beds": "4-6", "home_types": "Single-family homes on 60 ft homesites", "incentive": "Save 50% on home upgrades: half off up to $100,000 in Drees design upgrades", "incentive_end": "", "status": "Selling", "source_url": "https://www.dreeshomes.com/new-homes-austin/georgetown-tx/wolf-ranch/wolf-ranch/", "lat": 30.622571, "lng": -97.726849, "address": "1800 Morning Mist Drive, Georgetown, TX 78628", "location_source": "https://www.dreeshomes.com/new-homes-austin/georgetown-tx/wolf-ranch/wolf-ranch/ (builder community location address and map coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Milestone Community Builders", "community": "Foxfield", "city": "Austin", "isd": "", "price_from": "$849,990", "price_from_usd": "849990", "sqft": "1,800-2,865", "beds": "2-5", "home_types": "Single-family homes", "incentive": "Select move-in ready homes qualify for rates as low as 4.5% adjustable (5.527% APR) or a 4.99% 30-year fixed rate (5.116% APR) on eligible homes that close by December 31, 2026", "incentive_end": "December 31, 2026 (closing deadline)", "status": "Selling", "source_url": "https://www.mymilestone.com/north-austin/foxfield/overview", "lat": 30.40715, "lng": -97.688898, "address": "12110 Cearley Drive, Austin, TX 78758", "location_source": "https://www.mymilestone.com/north-austin/foxfield/overview (builder sales office address and coordinates in structured data)", "precision": "exact"}, {"market": "Austin", "builder": "Toll Brothers", "community": "Santa Rita Ranch - Eldorado - Sierra Collection", "city": "Liberty Hill", "isd": "Liberty Hill ISD", "price_from": "$524,995", "price_from_usd": "524995", "sqft": "2,750-4,000", "beds": "3-4", "home_types": "Single-family homes on 60 ft homesites", "incentive": "$30,000 to use your way + special financing incentives on select homes", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling; new homesites just released", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Santa-Rita-Ranch/Eldorado-Sierra-Collection", "lat": 30.66448, "lng": -97.836401, "address": "136 Modello Way, Liberty Hill, TX 78642", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Santa-Rita-Ranch/Eldorado-Sierra-Collection (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Perry Homes", "community": "Eldorado at Santa Rita Ranch 50'", "city": "Liberty Hill", "isd": "Liberty Hill ISD", "price_from": "From the $560s", "price_from_usd": "560000", "sqft": "2,100-3,600", "beds": "3-5", "home_types": "Single-family homes on 50 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/santa-rita-ranch-eldorado/eldorado-at-santa-rita-ranch-50", "lat": 30.664441, "lng": -97.837274, "address": "121 Modello Way, Liberty Hill, TX 78642", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/santa-rita-ranch-eldorado/eldorado-at-santa-rita-ranch-50 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Highland Homes", "community": "Parkside On The River: 50ft. lots", "city": "Georgetown", "isd": "Leander ISD", "price_from": "$579,990", "price_from_usd": "579990", "sqft": "", "beds": "", "home_types": "Single-family homes on 50 ft lots", "incentive": "Rates as low as 5.25%", "incentive_end": "", "status": "Selling", "source_url": "https://www.highlandhomes.com/austin/georgetown/parkside-on-the-river/50ft-lots/section", "lat": 30.600402, "lng": -97.770996, "address": "204 Shady Spring Trail, Georgetown, TX 78628", "location_source": "https://www.highlandhomes.com/austin/georgetown/parkside-on-the-river/50ft-lots/section (builder model address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Perry Homes", "community": "The Colony 45'", "city": "Bastrop", "isd": "Bastrop ISD", "price_from": "From the $450s", "price_from_usd": "450000", "sqft": "1,900-2,800", "beds": "3-4", "home_types": "Single-family homes on 45 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/the-colony/the-colony-45", "lat": 30.125927, "lng": -97.406617, "address": "178 Pinyon Pine Drive, Bastrop, TX 78602", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/the-colony/the-colony-45 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Chesmar Homes", "community": "Feathergrass", "city": "Florence", "isd": "Georgetown ISD", "price_from": "$899,990", "price_from_usd": "899990", "sqft": "3,159-4,345", "beds": "3-5", "home_types": "Single-family semi-custom homes on acreage homesites", "incentive": "", "incentive_end": "", "status": "Selling", "source_url": "https://www.chesmar.com/texas/austin-new-homes/florence/feathergrass/", "lat": 30.760005, "lng": -97.785473, "address": "1301 Paxton Lane, Florence, TX 76527", "location_source": "https://www.chesmar.com/texas/austin-new-homes/florence/feathergrass/ (builder address and map coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Tri Pointe Homes", "community": "Arbor Collection at Wolf Ranch", "city": "Georgetown", "isd": "Georgetown ISD", "price_from": "From the mid $400s", "price_from_usd": "450000", "sqft": "1,903-2,898", "beds": "3-5", "home_types": "Single-family homes", "incentive": "First-year rates as low as 3.99% (5.827% APR) on select homes in the Austin area", "incentive_end": "", "status": "Now selling", "source_url": "https://www.tripointehomes.com/tx/austin/arbor-collection-at-wolf-ranch", "lat": 30.625861, "lng": -97.723981, "address": "1708 Morning Mist Drive, Georgetown, TX 78628", "location_source": "https://www.tripointehomes.com/tx/austin/arbor-collection-at-wolf-ranch (builder community address and coordinates in structured data)", "precision": "exact"}, {"market": "Austin", "builder": "Pulte Homes", "community": "Crescent Bluff", "city": "Georgetown", "isd": "", "price_from": "$428,990", "price_from_usd": "428990", "sqft": "1,954-3,284", "beds": "3-5", "home_types": "Single-family; Classic, Preserve and Estates Series", "incentive": "12 Days of Savings: choose $6,000 toward furnishing your new Pulte home or a year of groceries", "incentive_end": "", "status": "Selling; new model now open", "source_url": "https://www.pulte.com/homes/texas/austin/georgetown/crescent-bluff-210954", "lat": 30.627384, "lng": -97.76282, "address": "101 Elm View Drive, Georgetown, TX 78628", "location_source": "https://www.pulte.com/homes/texas/austin/georgetown/crescent-bluff-210954 (builder address in structured data; US Census geocoder)", "precision": "exact"}, {"market": "Austin", "builder": "Perry Homes", "community": "Parkside on the River 45'", "city": "Georgetown", "isd": "Georgetown ISD", "price_from": "From the $550s", "price_from_usd": "550000", "sqft": "1,900-2,800", "beds": "3-4", "home_types": "Single-family homes on 45 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Now open", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/parkside-on-the-river/parkside-on-the-river-45", "lat": 30.601209, "lng": -97.771178, "address": "220 Shady Spring Trail, Georgetown, TX 78628", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/parkside-on-the-river/parkside-on-the-river-45 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Toll Brothers", "community": "Regency at Santa Rita Ranch - Orchard Collection", "city": "Liberty Hill", "isd": "", "price_from": "$592,995", "price_from_usd": "592995", "sqft": "2,500-3,750", "beds": "3-4", "home_types": "Single-family homes on 70 ft homesites; 55+ active-adult community", "incentive": "$35,000 to use your way + special financing incentives on select homes", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Regency-at-Santa-Rita-Ranch/Orchard-Collection", "lat": 30.680023, "lng": -97.837086, "address": "220 Flower Valley Pkwy, Liberty Hill, TX 78642", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Regency-at-Santa-Rita-Ranch/Orchard-Collection (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Highland Homes", "community": "Parkside On The River: 60ft. lots", "city": "Georgetown", "isd": "Georgetown ISD and Leander ISD", "price_from": "$699,990", "price_from_usd": "699990", "sqft": "", "beds": "", "home_types": "Single-family homes on 60 ft lots", "incentive": "Rates as low as 5.25%", "incentive_end": "", "status": "Selling", "source_url": "https://www.highlandhomes.com/austin/georgetown/parkside-on-the-river/60ft-lots/section", "lat": 30.600402, "lng": -97.770996, "address": "200 Shady Spring Trail, Georgetown, TX 78628", "location_source": "https://www.highlandhomes.com/austin/georgetown/parkside-on-the-river/60ft-lots/section (builder model address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Chesmar Homes", "community": "Parkside on the River", "city": "Georgetown", "isd": "Georgetown ISD", "price_from": "$499,990", "price_from_usd": "499990", "sqft": "2,078-2,817", "beds": "3-4", "home_types": "Single-family homes", "incentive": "", "incentive_end": "", "status": "Now selling", "source_url": "https://www.chesmar.com/texas/austin-new-homes/georgetown/parkside-on-the-river/", "lat": 30.600076, "lng": -97.772986, "address": "1002 Texas Ash Lane, Georgetown, TX 78628", "location_source": "https://www.chesmar.com/texas/austin-new-homes/georgetown/parkside-on-the-river/ (builder address and coordinates in structured data)", "precision": "exact"}, {"market": "Austin", "builder": "Perry Homes", "community": "Parkside on the River West 50'", "city": "Georgetown", "isd": "Leander ISD", "price_from": "From the $640s", "price_from_usd": "640000", "sqft": "2,100-3,000", "beds": "3-4", "home_types": "Single-family homes on 50 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/parkside-on-the-river-west/parkside-on-the-river-west-50", "lat": 30.601209, "lng": -97.771178, "address": "220 Shady Spring Trail, Georgetown, TX 78628", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/parkside-on-the-river-west/parkside-on-the-river-west-50 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Perry Homes", "community": "6 Creeks 45'", "city": "Kyle", "isd": "Hays CISD", "price_from": "From the $470s", "price_from_usd": "470000", "sqft": "1,900-2,800", "beds": "3-4", "home_types": "Single-family homes on 45 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/6-creeks/6-creeks-45", "lat": 29.992244, "lng": -97.800509, "address": "120 High Rock Pass, Kyle, TX 78640", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/6-creeks/6-creeks-45 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Perry Homes", "community": "Parkside Peninsula 50'", "city": "Georgetown", "isd": "Leander ISD", "price_from": "From the $680s", "price_from_usd": "680000", "sqft": "2,200-3,000", "beds": "3-4", "home_types": "Single-family homes on 50 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Now open", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/parkside-peninsula/parkside-peninsula-50", "lat": 30.59338, "lng": -97.776169, "address": "5615 Kyle Joseph Drive, Georgetown, TX 78628", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/parkside-peninsula/parkside-peninsula-50 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Tri Pointe Homes", "community": "Park Collection at Heritage", "city": "Dripping Springs", "isd": "Dripping Springs ISD", "price_from": "From the low $500s", "price_from_usd": "500000", "sqft": "1,838-2,975", "beds": "3-4", "home_types": "Single-family homes", "incentive": "First-year rates as low as 3.99% (5.827% APR) on select homes in the Austin area", "incentive_end": "", "status": "Now selling; final opportunities, only a few homes left", "source_url": "https://www.tripointehomes.com/tx/austin/park-collection-at-heritage", "lat": 30.202485, "lng": -98.09003, "address": "1385 Roger Hanks Parkway, Dripping Springs, TX 78620", "location_source": "https://www.tripointehomes.com/tx/austin/park-collection-at-heritage (builder community address and coordinates in structured data)", "precision": "exact"}, {"market": "Austin", "builder": "Highland Homes", "community": "6 Creeks at Waterridge: 60ft. lots", "city": "Kyle", "isd": "Hays CISD", "price_from": "$524,990", "price_from_usd": "524990", "sqft": "", "beds": "", "home_types": "Single-family homes on 60 ft lots", "incentive": "Rates as low as 5.25%", "incentive_end": "", "status": "Selling", "source_url": "https://www.highlandhomes.com/austin/kyle/6-creeks-at-waterridge/60ft-lots/section", "lat": 30.012552, "lng": -97.903676, "address": "325 Vale Run, Kyle, TX 78640", "location_source": "https://www.highlandhomes.com/austin/kyle/6-creeks-at-waterridge/60ft-lots/section (builder model address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Toll Brothers", "community": "Wildspring - Grove Collection", "city": "Leander", "isd": "Leander ISD", "price_from": "$778,995", "price_from_usd": "778995", "sqft": "3,000-4,750", "beds": "3-6", "home_types": "Single-family homes", "incentive": "$60,000 to use your way + special financing incentives on select homes", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Wildspring/Grove-Collection", "lat": 30.579646, "lng": -97.790646, "address": "3617 Desert Marigold Dr, Leander, TX 78641", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Wildspring/Grove-Collection (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Perry Homes", "community": "Lariat 60'", "city": "Liberty Hill", "isd": "Liberty Hill ISD", "price_from": "From the $580s", "price_from_usd": "580000", "sqft": "2,400-4,100", "beds": "4-5", "home_types": "Single-family homes on 60 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/lariat/lariat-60", "lat": 30.708663, "lng": -97.898753, "address": "105 Green Brush Drive, Liberty Hill, TX 78642", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/lariat/lariat-60 (builder sales center address; Nominatim street-level geocode, street only)", "precision": "approximate"}, {"market": "Austin", "builder": "Perry Homes", "community": "Santa Rita Ranch 45'", "city": "Liberty Hill", "isd": "Georgetown ISD and Liberty Hill ISD", "price_from": "From the $520s", "price_from_usd": "520000", "sqft": "1,900-2,800", "beds": "3-4", "home_types": "Single-family homes on 45 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/santa-rita-ranch-tierra-rosa/santa-rita-ranch-45", "lat": 30.665258, "lng": -97.837563, "address": "108 Villoria Cove, Liberty Hill, TX 78642", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/santa-rita-ranch-tierra-rosa/santa-rita-ranch-45 (builder sales center address; Nominatim street-level geocode, street only)", "precision": "approximate"}, {"market": "Austin", "builder": "Perry Homes", "community": "Flora 50'", "city": "Hutto", "isd": "Hutto ISD", "price_from": "From the $490s", "price_from_usd": "490000", "sqft": "2,100-3,700", "beds": "3-5", "home_types": "Single-family homes on 50 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/flora/flora-50", "lat": 30.583655, "lng": -97.528151, "address": "515 Cyprus Row Court, Hutto, TX 78634", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/flora/flora-50 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Pacesetter Homes", "community": "Easton Park", "city": "Austin", "isd": "Del Valle ISD", "price_from": "From the mid $400s", "price_from_usd": "450000", "sqft": "1,700-2,786", "beds": "3-5", "home_types": "Single-family homes", "incentive": "Rates as low as 4.75%", "incentive_end": "", "status": "Selling", "source_url": "https://pacesetterhomestexas.com/new-homes-for-sale-austin/austin-tx/easton-park/", "lat": 30.155645, "lng": -97.716233, "address": "7900 Skytree Drive, Austin, TX 78744", "location_source": "https://pacesetterhomestexas.com/new-homes-for-sale-austin/austin-tx/easton-park/ (builder model home address; Nominatim street-level geocode, street only)", "precision": "approximate"}];
const DESC = {"Toll Brothers|Prestwick Grove": "Single-family homes in Frisco on home sites up to 70 feet wide, zoned to Prosper ISD. Six quick move-in homes were listed.", "Toll Brothers|Toll Brothers at Fields": "Luxury single-family homes in the Fields master plan in Frisco, zoned to Frisco ISD. Toll Brothers lists this community as a final close out.", "Toll Brothers|Star Trail": "Single-family homes on 76-foot home sites in the 900-acre Star Trail master-planned community in Prosper, with resident amenities and Prosper ISD schools.", "Britton Homes (a Perry Homes company)|Star Trail 76'": "Britton Homes, a Perry Homes company, is selling a new phase of homes in Star Trail in Prosper, zoned to Prosper ISD.", "Shaddock Homes|Brookhollow West": "Shaddock homes on 50-foot homesites in Prosper's Brookhollow community, zoned to Prosper ISD. The builder notes there is no MUD or PID tax.", "Highland Homes|Mustang Lakes": "Highland homes on 60- to 86-foot lots in Mustang Lakes on the Prosper–Celina border, with a lake, trails and resort-style pools.", "Highland Homes|Cambridge Crossing": "Highland homes on 50- to 74-foot lots in the gated, 639-acre Cambridge Crossing community in Celina, zoned to Celina ISD.", "Coventry Homes|Cambridge Crossing (60')": "Coventry's 60-foot homesites in Cambridge Crossing, Celina. The 50-foot and 70-foot sections are listed as coming soon.", "Perry Homes|Mosaic 50'": "Perry homes in Mosaic in Celina, now in Phase 2 and zoned to Prosper ISD.", "Drees Custom Homes|Ramble": "Drees custom homes in Ramble, Celina, offered in 74-foot rear-entry, 74-foot front-entry and 84-foot product lines, with three amenity centers and extensive trails.", "Toll Brothers|Toll Brothers at Aster Park": "Two collections of single-family homes in the gated Aster Park community in McKinney, zoned to Prosper ISD.", "Taylor Morrison|Highland Lakes 50s": "Taylor Morrison homes on 50-foot homesites in Highland Lakes, McKinney, zoned to Prosper ISD. The builder notes there are no MUD or PID taxes.", "Toll Brothers|Wildflower Ranch": "Two collections of single-family homes in Wildflower Ranch in north Fort Worth, zoned to Northwest ISD, with a lazy river and miles of trails.", "Drees Custom Homes|Furst Ranch": "Drees custom homes in Furst Ranch near Argyle and Flower Mound, with a 97-acre central park and trails. A new model is now open.", "David Weekley Homes|Furst Ranch": "David Weekley homes on 50-foot homesites in Furst Ranch, zoned to Argyle ISD.", "Tri Pointe Homes|Bridgewater Discovery 50s": "Tri Pointe homes on 50-foot homesites in the BridgeWater master-planned community in Midlothian, zoned to Waxahachie ISD.", "Pulte Homes|Overland Grove": "Pulte single-family homes in Overland Grove, Forney, zoned to Forney ISD, with a resort-style pool, clubhouse and trails.", "Toll Brothers|Travisso": "Five collections of single-family homes in the Travisso master-planned community in the Leander hills, zoned to Leander ISD.", "David Weekley Homes|Leander Estates": "Ranch-style David Weekley homes on one-acre homesites in Leander, zoned to Leander ISD.", "Highland Homes|Palmera Ridge": "Highland homes on 60- and 70-foot lots in Palmera Ridge, Leander, off Ronald Reagan Boulevard, zoned to Leander ISD.", "David Weekley Homes|Wolf Ranch - West Bend": "David Weekley homes on 60-foot homesites in the West Bend section of Wolf Ranch, Georgetown, zoned to Georgetown ISD.", "Perry Homes|Wolf Ranch 51'": "Perry homes in the Wolf Ranch master-planned community in Georgetown, zoned to Georgetown ISD.", "Taylor Morrison|Parkside on the River 50s": "Taylor Morrison lists this Georgetown community as a final opportunity, with quick move-in homes.", "David Weekley Homes|Headwaters 50' - Executive Series": "David Weekley homes on 50-foot homesites in Headwaters, a Hill Country master-planned community in Dripping Springs, zoned to Dripping Springs ISD.", "Toll Brothers|Clara Vista at Waterridge": "Two collections of single-family homes on 80- and 100-foot home sites in Kyle, zoned to Hays ISD.", "Toll Brothers|Toll Brothers at Furst Ranch - Grove Collection": "Single-family homes on 70-foot home sites in the Furst Ranch master plan in Bartonville, zoned to Argyle ISD.", "Bloomfield Homes|Painted Tree": "Bloomfield Signature Series homes in Painted Tree, McKinney, a 200-acre community with a 20-acre lake, zoned to McKinney ISD. The builder notes there is no MUD or PID.", "Highland Homes|Pecan Square: 100ft. lots": "Highland homes on 100-foot lots in Pecan Square, Northlake, zoned to Northwest ISD.", "Highland Homes|Aster Park: 50ft. lots": "Highland homes on 50-foot lots in the gated Aster Park community in McKinney, zoned to Prosper ISD.", "Highland Homes|Treeline": "Highland homes in Treeline, an 800-acre master-planned community in Justin, zoned to Northwest ISD, with a resort-style pool, trails and a lake.", "Bloomfield Homes|Christie Ranch": "Bloomfield Classic Series homes in Christie Ranch, an established neighborhood in west Frisco, zoned to Frisco ISD.", "First Texas Homes|Shady Valley Estates": "First Texas Homes in Shady Valley Estates, Midlothian, zoned to Midlothian ISD. The builder notes there are no HOA restrictions or fees.", "American Legend Homes|Meraki": "American Legend homes in Meraki, a Forney-address community zoned to Forney ISD.", "David Weekley Homes|Northshore at Lakewood Village - Classic Series": "David Weekley homes on 1/3-acre homesites in Northshore at Lakewood Village, near Lake Lewisville, zoned to Little Elm ISD.", "Coventry Homes|Heath Golf and Yacht Club": "Coventry single-family homes in Heath Golf and Yacht Club, near Lake Ray Hubbard, with a private golf course, lakeside clubhouse and onsite boat slips.", "David Weekley Homes|Pecan Square - Gardens": "David Weekley homes on 50-foot homesites in Pecan Square, Northlake, zoned to Northwest ISD.", "Kindred Homes|Berkshire Estates": "Kindred homes on one-acre homesites in Berkshire Estates, Mesquite, served by Forney ISD and Crandall ISD.", "American Legend Homes|Ten Mile Creek": "American Legend homes on 55- and 60-foot homesites in Ten Mile Creek, a 236-acre community in Celina with walkable retail and dining, zoned to Celina ISD.", "Pulte Homes|Highland Lakes": "Pulte single-family homes in two series in Highland Lakes, McKinney, zoned to Prosper ISD, with a community lake and trails.", "Grand Homes|Monterra": "Grand Homes in Monterra, Fate, zoned to Rockwall ISD, with a resort-style amenity center, pool and trails.", "Perry Homes|Meraki 50'": "Perry homes on 50-foot lots in Meraki, Forney, zoned to Forney ISD.", "Perry Homes|Terraces 62'": "Perry homes in Terraces, Rockwall, zoned to Rockwall ISD.", "Landon Homes|Fields East Village Townhomes": "Landon Homes townhomes on 30-foot homesites in Fields East Village, Frisco, zoned to Frisco ISD.", "David Weekley Homes|Northshore at Lakewood Village - Garden Series": "David Weekley homes on oversized homesites in the Garden Series at Northshore at Lakewood Village, zoned to Little Elm ISD.", "First Texas Homes|Pecan Hill": "First Texas Homes in Pecan Hill, McKinney, zoned to McKinney ISD.", "Taylor Morrison|The Ridge at Northlake 50s": "Taylor Morrison homes in The Ridge at Northlake, zoned to Argyle ISD, with a resort-style pool, fitness center and adventure park.", "First Texas Homes|Edgewood Creek": "First Texas Homes in Edgewood Creek, Celina, with ponds and hike-and-bike trails, zoned to Prosper ISD.", "Centre Living Homes|Newman Village Townhomes": "Centre Living townhomes in Newman Village, an intimate community of 121 residences in Frisco. The builder lists this as a community close out with two homes remaining.", "American Legend Homes|Ramble": "American Legend homes in Ramble, a Hillwood master-planned community in Celina, zoned to Celina ISD.", "Perry Homes|Cambridge Crossing 50'": "Perry homes on 50-foot lots in Cambridge Crossing, Celina, zoned to Celina ISD.", "Drees Custom Homes|McCreary Meadows": "Drees custom homes on 1- to 2-acre estate homesites in McCreary Meadows, Parker.", "Grand Homes|Somercrest": "Grand Homes in the gated Somercrest community in Midlothian, zoned to Midlothian ISD.", "Highland Homes|East View Farms: 62ft. lots": "Highland homes on 62-foot lots in East View Farms, Georgetown, zoned to Georgetown ISD, with a pool, splash pad and pavilion.", "Drees Custom Homes|Rough Hollow The District": "Drees homes in The District at Rough Hollow, Lakeway, near Lake Travis, with access to the Rough Hollow Yacht Club, marina and pools, zoned to Lake Travis ISD.", "DRB Homes|Hawkes Landing": "DRB Homes single-family homes in Hawkes Landing, Leander, with private trail access to Devine Lake.", "Flintrock Builders|Daniels Mountain": "Flintrock Builders single-family homes in Daniels Mountain, Georgetown, in the Florence ISD school zone.", "Perry Homes|6 Creeks 60'": "Perry homes on 60-foot lots in 6 Creeks, Kyle, zoned to Hays CISD.", "Pulte Homes|Wolf Ranch": "Pulte Signature Series single-family homes in Wolf Ranch, Georgetown.", "Drees Custom Homes|Wolf Ranch West Bend - 60'": "Drees homes on 60-foot homesites in Wolf Ranch West Bend, Georgetown, with trails, a clubhouse and resort-style pool.", "Milestone Community Builders|Foxfield": "Milestone contemporary homes in Foxfield, north Austin, on the edge of Walnut Creek Metropolitan Park.", "Toll Brothers|Santa Rita Ranch - Eldorado - Sierra Collection": "Toll Brothers single-family homes on 60-foot homesites in the Eldorado neighborhood of Santa Rita Ranch, Liberty Hill, zoned to Liberty Hill ISD.", "Perry Homes|Eldorado at Santa Rita Ranch 50'": "Perry homes on 50-foot lots in Eldorado at Santa Rita Ranch, Liberty Hill, zoned to Liberty Hill ISD.", "Highland Homes|Parkside On The River: 50ft. lots": "Highland homes on 50-foot lots in Parkside on the River, a 1,500-acre master-planned community on the San Gabriel River in Georgetown, zoned to Leander ISD.", "Perry Homes|The Colony 45'": "Perry homes on 45-foot lots in The Colony, Bastrop, zoned to Bastrop ISD.", "Chesmar Homes|Feathergrass": "Chesmar semi-custom homes on acreage homesites in Feathergrass, a pocket community near Georgetown, zoned to Georgetown ISD.", "Tri Pointe Homes|Arbor Collection at Wolf Ranch": "Tri Pointe homes in the Arbor Collection at Wolf Ranch, Georgetown, zoned to Georgetown ISD.", "Pulte Homes|Crescent Bluff": "Pulte single-family homes in three series in Crescent Bluff, Georgetown.", "Perry Homes|Parkside on the River 45'": "Perry homes on 45-foot lots in Parkside on the River, Georgetown, zoned to Georgetown ISD.", "Toll Brothers|Regency at Santa Rita Ranch - Orchard Collection": "Toll Brothers homes on 70-foot homesites in Regency at Santa Rita Ranch, a 55+ active-adult community in Liberty Hill.", "Highland Homes|Parkside On The River: 60ft. lots": "Highland homes on 60-foot lots in Parkside on the River, Georgetown, along the San Gabriel River.", "Chesmar Homes|Parkside on the River": "Chesmar single-family homes in Parkside on the River, Georgetown, along the San Gabriel River, zoned to Georgetown ISD.", "Perry Homes|Parkside on the River West 50'": "Perry homes on 50-foot lots in Parkside on the River West, Georgetown, zoned to Leander ISD.", "Perry Homes|6 Creeks 45'": "Perry homes on 45-foot lots in 6 Creeks, Kyle, zoned to Hays CISD.", "Perry Homes|Parkside Peninsula 50'": "Perry homes on 50-foot lots in Parkside Peninsula, Georgetown, zoned to Leander ISD.", "Tri Pointe Homes|Park Collection at Heritage": "Tri Pointe homes in the Park Collection at Heritage, Dripping Springs, zoned to Dripping Springs ISD. The builder lists final opportunities with only a few homes left.", "Highland Homes|6 Creeks at Waterridge: 60ft. lots": "Highland homes on 60-foot lots in 6 Creeks at Waterridge, Kyle, zoned to Hays CISD.", "Toll Brothers|Wildspring - Grove Collection": "Toll Brothers single-family homes in the Grove Collection at Wildspring, Leander, zoned to Leander ISD.", "Perry Homes|Lariat 60'": "Perry homes on 60-foot lots in Lariat, Liberty Hill, zoned to Liberty Hill ISD.", "Perry Homes|Santa Rita Ranch 45'": "Perry homes on 45-foot lots in Santa Rita Ranch, Liberty Hill.", "Perry Homes|Flora 50'": "Perry homes on 50-foot lots in Flora, Hutto, zoned to Hutto ISD.", "Pacesetter Homes|Easton Park": "Pacesetter Homes in Easton Park, a master-planned community in southeast Austin with an on-site elementary school, about 12 miles from downtown."};

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
