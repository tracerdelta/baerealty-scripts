/* bae-audit-fixes-20270101: non-visible fixes from the Jan 1, 2027 audit.
   1 logo alt text (header + footer), 2 sold-listing <title>, 4 office "Realtor®" -> "REALTOR®",
   5 accessible names for /calculators fields and /career Mayra tabs, 6 JSON-LD schema.
   Only attributes, <title>, JSON-LD and the associates-list role text are touched; no layout or styles. */
(function () {
  'use strict';
  if (window.__baeAuditFixes20270101) return;
  window.__baeAuditFixes20270101 = true;
  var LOGO_ALT = 'Baemayr Real Estate logo';
  var path = location.pathname.replace(/\/+$/, '') || '/';

  function logos() {
    document.querySelectorAll('a.logo img.logo__img').forEach(function (img) {
      if (!img.getAttribute('alt')) img.setAttribute('alt', LOGO_ALT);
    });
    document.querySelectorAll('a.company-logo').forEach(function (a) {
      var img = a.querySelector('img');
      if (img && !img.getAttribute('alt')) img.setAttribute('alt', '');
      if (!a.getAttribute('aria-label')) a.setAttribute('aria-label', LOGO_ALT);
    });
  }

  function officeRoles() {
    if (!/^\/office\/baemayr-(dallas|austin)$/.test(path)) return;
    document.querySelectorAll('span.rl').forEach(function (el) {
      if (el.textContent.indexOf('Realtor®') !== -1 && el.children.length === 0) {
        el.textContent = el.textContent.replace(/Realtor®/g, 'REALTOR®');
      }
    });
  }

  function soldTitle() {
    var titles = {
      '/properties/906-cottonwood-cv': '906 Cottonwood Cv, Cedar Park, TX – Sold | Baemayr',
      '/properties/6409-burns-st-304': '6409 Burns St #304, Austin, TX – Sold | Baemayr'
    };
    var want = titles[path];
    if (!want) return;
    if (document.title !== want) document.title = want;
    var og = document.querySelector('meta[property="og:title"]');
    if (og && og.getAttribute('content') !== want) og.setAttribute('content', want);
  }

  var calcSeq = 0;
  function calcLabels() {
    if (path !== '/calculators') return;
    document.querySelectorAll('.bae-calc__field').forEach(function (f) {
      var lab = f.querySelector('label.bae-calc__label');
      var ctl = f.querySelector('input, select, textarea');
      if (!lab || !ctl) return;
      if ((ctl.labels && ctl.labels.length) || ctl.getAttribute('aria-label') || ctl.getAttribute('aria-labelledby')) return;
      if (!ctl.id) ctl.id = 'bae-calc-ctl-' + (++calcSeq);
      if (lab.htmlFor !== ctl.id) lab.htmlFor = ctl.id;
    });
  }

  function careerTabs() {
    if (path !== '/career') return;
    document.querySelectorAll('ul.pills[role="tablist"]').forEach(function (ul) {
      Array.prototype.forEach.call(ul.children, function (li) {
        if (li.tagName === 'LI' && li.querySelector('[role="tab"]') && li.getAttribute('role') !== 'presentation') {
          li.setAttribute('role', 'presentation');
        }
      });
    });
  }

  /* ---------- schema ---------- */
  function visible(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect();
    var cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
  }
  function visibleH1() {
    var hs = document.querySelectorAll('h1');
    for (var i = 0; i < hs.length; i++) if (visible(hs[i]) && hs[i].innerText.trim()) return hs[i].textContent.trim().replace(/\s+/g, ' ');
    return '';
  }
  function meta(n) {
    var m = document.querySelector('meta[property="' + n + '"], meta[name="' + n + '"]');
    return m ? m.getAttribute('content') : '';
  }
  function canonical() {
    var c = document.querySelector('link[rel="canonical"]');
    return (c && c.href) || (location.origin + path);
  }
  function addLD(id, obj) {
    if (document.getElementById(id)) return;
    var s = document.createElement('script');
    s.type = 'application/ld+json';
    s.id = id;
    s.textContent = JSON.stringify(obj);
    document.head.appendChild(s);
  }
  function crumbs(items) {
    return {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items.map(function (it, i) {
        var o = { '@type': 'ListItem', position: i + 1, name: it[0] };
        if (it[1]) o.item = it[1];
        return o;
      })
    };
  }
  var HOME = 'https://baerealty.com/';

  function listingSchema() {
    if (!/^\/properties\/[^/]+$/.test(path)) return;
    var h1 = visibleH1();
    if (!h1) return;
    var st = '';
    var sts = document.querySelectorAll('[class*="status"]');
    for (var i = 0; i < sts.length; i++) {
      var t = sts[i].innerText.trim().toUpperCase();
      if (visible(sts[i]) && /^(FOR SALE|FOR LEASE|SOLD|LEASED|PENDING|ACTIVE UNDER CONTRACT|UNDER CONTRACT|COMING SOON)$/.test(t)) { st = t; break; }
    }
    var priceText = '';
    var ps = document.querySelectorAll('[class*="price"]');
    for (var j = 0; j < ps.length; j++) {
      var pt = ps[j].innerText.trim();
      if (visible(ps[j]) && /^\$[\d,]+/.test(pt)) { priceText = pt; break; }
    }
    var url = canonical();
    var listing = {
      '@context': 'https://schema.org',
      '@type': 'RealEstateListing',
      '@id': url + '#listing',
      url: url,
      name: h1 + (st ? ' – ' + st.replace(/\w\S*/g, function (w) { return w[0] + w.slice(1).toLowerCase(); }) : ''),
      description: meta('description') || undefined,
      image: meta('og:image') || undefined
    };
    var m = h1.match(/^(.*?),\s*([^,]+),\s*([A-Z]{2})\s*(\d{5})?$/);
    var place = { '@type': 'SingleFamilyResidence', name: h1 };
    if (m) {
      place.address = { '@type': 'PostalAddress', streetAddress: m[1].replace(/\s+#\s+/, ' #'), addressLocality: m[2], addressRegion: m[3] };
      if (m[4]) place.address.postalCode = m[4];
      place.address.addressCountry = 'US';
    }
    listing.about = place;
    var pm = priceText.match(/^\$([\d,]+)/);
    if (pm && st !== 'SOLD' && st !== 'LEASED') {
      var offer = { '@type': 'Offer', price: pm[1].replace(/,/g, ''), priceCurrency: 'USD', url: url };
      if (st === 'FOR SALE') offer.businessFunction = 'http://purl.org/goodrelations/v1#Sell';
      if (st === 'FOR LEASE') offer.businessFunction = 'http://purl.org/goodrelations/v1#LeaseOut';
      if (st === 'FOR SALE' || st === 'FOR LEASE') offer.availability = 'https://schema.org/InStock';
      listing.offers = offer;
    }
    addLD('bae-schema-listing-20270101', listing);
    addLD('bae-schema-breadcrumb-20270101', crumbs([['Home', HOME], ['Properties', 'https://baerealty.com/properties/sale'], [h1, url]]));
  }

  function blogSchema() {
    var mm = path.match(/^\/blog\/([^/]+)$/);
    if (!mm) return;
    var h1 = visibleH1();
    if (!h1) return;
    var url = canonical();
    var post = {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      '@id': url + '#post',
      mainEntityOfPage: url,
      headline: h1.slice(0, 110),
      description: meta('description') || undefined,
      image: meta('og:image') || undefined,
      publisher: { '@id': 'https://baerealty.com/#org' }
    };
    addLD('bae-schema-blog-20270101', post);
    addLD('bae-schema-breadcrumb-20270101', crumbs([['Home', HOME], ['Blog', 'https://baerealty.com/blog'], [h1, url]]));
  }

  function agentSchema() {
    if (!/^\/agent\/[^/]+$/.test(path)) return;
    var h1 = visibleH1();
    if (!h1) return;
    var url = canonical();
    var person = {
      '@context': 'https://schema.org',
      '@type': ['Person', 'RealEstateAgent'],
      '@id': url + '#person',
      url: url,
      name: h1,
      description: meta('description') || undefined,
      image: meta('og:image') || undefined,
      worksFor: { '@id': 'https://baerealty.com/#org' }
    };
    var titles = document.querySelectorAll('.contact-title');
    for (var i = 0; i < titles.length; i++) {
      var label = titles[i].innerText.trim().toUpperCase();
      var box = titles[i].parentElement;
      var val = box ? box.innerText.replace(titles[i].innerText, '').trim().split('\n')[0].trim() : '';
      if (!val) continue;
      if (label === 'LICENSE NUMBER' && /^#?[\d]+(-[A-Z]+)?$/.test(val)) person.identifier = { '@type': 'PropertyValue', propertyID: 'Texas real estate license', value: val };
      if (label === 'PRIMARY PHONE') person.telephone = val;
    }
    addLD('bae-schema-agent-20270101', person);
    addLD('bae-schema-breadcrumb-20270101', crumbs([['Home', HOME], ['Our Associates', 'https://baerealty.com/team'], [h1, url]]));
  }

  function otherCrumbs() {
    var map = {
      '/team': 'Our Associates', '/blog': 'Blog', '/contact': 'Contact', '/calculators': 'Calculators',
      '/new-construction': 'New Construction', '/career': 'Careers', '/office/baemayr-austin': 'Austin Office',
      '/office/baemayr-dallas': 'Dallas–Fort Worth Office', '/properties': 'Properties', '/home-valuation': 'Home Valuation'
    };
    if (map[path]) addLD('bae-schema-breadcrumb-20270101', crumbs([['Home', HOME], [map[path], canonical()]]));
  }

  function run() {
    try { logos(); } catch (e) {}
    try { officeRoles(); } catch (e) {}
    try { soldTitle(); } catch (e) {}
    try { calcLabels(); } catch (e) {}
    try { careerTabs(); } catch (e) {}
    try { listingSchema(); blogSchema(); agentSchema(); otherCrumbs(); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  function rerunSchema() {
    ['bae-schema-listing-20270101', 'bae-schema-breadcrumb-20270101', 'bae-schema-blog-20270101', 'bae-schema-agent-20270101'].forEach(function (id) { var e = document.getElementById(id); if (e) e.remove(); });
    try { listingSchema(); blogSchema(); agentSchema(); otherCrumbs(); } catch (e) {}
  }
  window.addEventListener('load', function () { setTimeout(run, 800); setTimeout(rerunSchema, 3000); });
  var pending = false;
  function watch() {
  new MutationObserver(function () {
    if (pending) return;
    pending = true;
    setTimeout(function () { pending = false; logos(); officeRoles(); calcLabels(); careerTabs(); soldTitle(); }, 200);
  }).observe(document.documentElement, { childList: true, subtree: true });
  }
  if (document.documentElement) watch(); else document.addEventListener('readystatechange', watch, { once: true });
})();
