/* new-construction-v5.js (Dec 29, 2026), built from v4.
   v5: mobile View Map/View List control becomes a slim full-width bottom bar that never covers cards;
   million-dollar ranges show full dollars ("From the $1,100,000s"); satellite uses keyed Esri World Imagery
   and stays hidden until a real ESRI_API_KEY replaces ESRI_KEY_PLACEHOLDER.
   --- v4 header follows ---
   new-construction-v4.js (Dec 28, 2026)
   baerealty.com /new-construction: renders the approved community directory (81 communities),
   filters, Leaflet map with gold/black clusters, cards with Show more, and the live-search banner
   into <div class="bae-nc" id="bae-nc-directory">. Does nothing if that element is missing.
   Safe to run twice. Leaflet 1.9.4 and Leaflet.markercluster 1.5.3 load on demand from jsDelivr (unpkg fallback), with SRI. */
(function () {
  'use strict';
  if (!/^\/new-construction\/?$/.test(location.pathname)) return;
  if (window.__baeNcV1) return;
  window.__baeNcV1 = true;

  /* Esri ArcGIS Location Platform API key for satellite imagery. Leave the placeholder until a real key,
     restricted to baerealty.com and www.baerealty.com, is available. Satellite stays off while this is the placeholder. */
  var ESRI_API_KEY = 'AAPTads4Zwx8v13HL988nTNb5mA..swKzijcaXiiZPCzrG9xnF5g06xiFupDhqb3fwkTms7oOqG870rNa9k0ut07gM8vyO7gxyGnhfR-B_YeHmAdNVvZWWDn3hay3DXDhzCtdWcrRqYmesfL0PCELy9_oeCJirhzm24UW0a_BQFrSaq_y4HvcErNoxMF49ZFHXmid4gc6yzhYwrbDqewpFO9S2NUDpKplVmW5HxZynqG65n6yQigedkXiRrpaN8gvCTQKIwNVICG-f1prhSjbtikE87IOOjBzAT1_SWKsz9eM';
  function esriKeyReady(key){
    key=String(key==null?'':key).trim();
    return key.length>0 && key!=='ESRI_KEY_PLACEHOLDER' && !/PLACEHOLDER/i.test(key);
  }

  /* Map provider settings. Replace URLs, attribution and optional tile options here
     to change providers. Satellite uses Esri World Imagery from the ArcGIS Location Platform basemap layer service
     (https://developers.arcgis.com/rest/basemap-styles/service-data/), 256 px tiles, {z}/{y}/{x}, with ?token=<API key>.
     It is enabled only when ESRI_API_KEY holds a real key. */
  var MAP_TILES = {
    streets: {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      options: {maxZoom:19,className:'osm-light-tiles',referrerPolicy:'strict-origin-when-cross-origin'}
    },
    satellite: {
      enabled: esriKeyReady(ESRI_API_KEY),
      url: 'https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token='+encodeURIComponent(String(ESRI_API_KEY==null?'':ESRI_API_KEY).trim()),
      attribution: 'Powered by <a href="https://www.esri.com/" target="_blank" rel="noopener">Esri</a> | Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community',
      options: {maxZoom:19,tileSize:256,className:'nc-satellite-tiles',referrerPolicy:'strict-origin-when-cross-origin'}
    }
  };

  /* Display-only price formatting. The stored DATA and numeric price_from_usd are unchanged. */
  function normalizePrice(value) {
    var raw=String(value==null?'':value).trim();
    if(!raw)return {prefix:'',value:'',text:'',parsed:false,raw:raw};
    var s=raw.replace(/[’‘]/g,"'").replace(/\s+/g,' ');
    s=s.replace(/^(?:starting (?:at|from)|starts at|prices? from|from)\s+/i,'').replace(/^the\s+/i,'');
    var full=function(n){return '$'+n.toLocaleString('en-US',{maximumFractionDigits:2});};
    var make=function(prefix,v){return {prefix:prefix,value:v,text:prefix+' '+v,parsed:true,raw:raw};};
    var m;
    /* Exact dollar amounts, including rounded thousands explicitly written with K. */
    m=/^\$?\s*((?:\d{1,3}(?:,\d{3})+)|\d+)(\.\d{1,2})?\s*(k)?\s*(\+)?$/i.exec(s);
    if(m){
      var n=Number(m[1].replace(/,/g,'')+(m[2]||''))*(m[3]?1000:1);
      if(n>=10000)return make('From',full(n)+(m[4]||''));
    }
    /* Millions: exact or builder range. */
    m=/^(?:(low|lower|mid|middle|high|upper)[\s-]+)?\$?\s*(\d+(?:\.\d+)?)\s*(?:m|mm|million|millions)\s*(?:'?s|(\+))?$/i.exec(s);
    if(m && Number(m[2])>0){
      var q=m[1]?m[1].toLowerCase():'';
      var isRange=/s$/i.test(s)||!!q;
      if(q||isRange){
        /* v5: million ranges use full dollars, e.g. $1.1Ms -> From the $1,100,000s, $1.25Ms -> From the $1,250,000s. */
        var mr=full(Math.round(Number(m[2])*1000000))+'s';
        if(q)return make('From the '+q,mr);
        return make('From the',mr);
      }
      if(m[3])return make('From','$'+m[2]+'M+');
      return make('From',full(Number(m[2])*1000000));
    }
    /* Builder ranges such as $490s, $450,000's and mid $300s. */
    m=/^(?:(low|lower|mid|middle|high|upper)[\s-]+)?\$?\s*((?:\d{1,3}(?:,\d{3})+)|\d+)\s*(k)?\s*'?s$/i.exec(s);
    if(m){
      var r=Number(m[2].replace(/,/g,''));
      if(m[3])r*=1000;
      else if(r>=100&&r<=999)r*=1000;
      if(r>=10000)return make('From the'+(m[1]?' '+m[1].toLowerCase():''),full(r)+'s');
    }
    return {prefix:'',value:raw,text:raw,parsed:false,raw:raw};
  }

  function topSections(){
    return Array.prototype.filter.call(document.querySelectorAll('section[id^="section-"]'),function(sec){
      return sec.id!=='global-footer'&&!sec.closest('nav,footer,#modals,.modal,#global-sidemenu')&&
        !(sec.parentElement&&sec.parentElement.closest('section[id^="section-"]'));
    });
  }

  function placeDirectoryFirst(root){
    var section=root.closest('section');
    if(!section)return;
    section.setAttribute('data-bae-nc-top','1');
    var sections=topSections(),first=sections[0];
    if(first&&first!==section&&first.parentElement){
      first.parentElement.insertBefore(section,first);
    }
  }

  var demotedHeadings=[];
  var headingProps=['font-family','font-size','font-weight','font-style','line-height','letter-spacing','text-transform','text-align','color','margin-top','margin-right','margin-bottom','margin-left','padding-top','padding-right','padding-bottom','padding-left','display','word-break','overflow-wrap'];
  function saveHeadingStyle(pair){
    var cs=getComputedStyle(pair.original);
    var values=headingProps.map(function(p){return cs.getPropertyValue(p);});
    headingProps.forEach(function(p,i){pair.replacement.style.setProperty(p,values[i],'important');});
  }
  function ensureSingleH1(root){
    var primary=root.querySelector('#nc-page-title');
    if(!primary)return;
    Array.prototype.slice.call(document.querySelectorAll('h1')).forEach(function(old){
      if(old===primary||!old.parentNode)return;
      var replacement=document.createElement('h2');
      for(var j=0;j<old.attributes.length;j++)replacement.setAttribute(old.attributes[j].name,old.attributes[j].value);
      replacement.setAttribute('data-bae-nc-demoted','1');
      var pair={original:old,replacement:replacement,section:old.closest('section')};
      saveHeadingStyle(pair);
      while(old.firstChild)replacement.appendChild(old.firstChild);
      old.parentNode.replaceChild(replacement,old);
      demotedHeadings.push(pair);
      if(pair.section)pair.section.setAttribute('data-bae-nc-former-hero','1');
    });
  }
  function refreshDemotedHeadings(){
    demotedHeadings=demotedHeadings.filter(function(pair){return pair.replacement.isConnected;});
    demotedHeadings.forEach(function(pair){
      var parent=pair.replacement.parentNode;
      while(pair.replacement.firstChild)pair.original.appendChild(pair.replacement.firstChild);
      parent.replaceChild(pair.original,pair.replacement);
      saveHeadingStyle(pair);
      while(pair.original.firstChild)pair.replacement.appendChild(pair.original.firstChild);
      parent.replaceChild(pair.replacement,pair.original);
    });
  }
  window.addEventListener('resize',refreshDemotedHeadings);
  window.addEventListener('load',refreshDemotedHeadings,{once:true});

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

  var MARKUP = "<div class=\"nc-directory\" id=\"communities\">\n<div class=\"nc-heading\">\n <div><p class=\"eyebrow\">Community guide<\/p><h2>Explore new-build communities<\/h2><\/div>\n <p class=\"nc-intro\">Filter by city, starting price or builder. Each card links to the builder's own community page for current availability.<br><span>Last updated December 28, 2026<\/span><\/p>\n<\/div>\n<div class=\"nc-toolbar\" id=\"nc-toolbar\">\n <div class=\"nc-toolbar-row\">\n  <div class=\"tabs nc-tabs\" role=\"tablist\" aria-label=\"Market\">\n   <button class=\"tab\" type=\"button\" role=\"tab\" data-market=\"Dallas-Fort Worth\" aria-selected=\"true\" aria-controls=\"nc-split\">Dallas–Fort Worth <span id=\"tab-dfw\">44<\/span><\/button>\n   <button class=\"tab\" type=\"button\" role=\"tab\" data-market=\"Austin\" aria-selected=\"false\" aria-controls=\"nc-split\">Austin <span id=\"tab-austin\">37<\/span><\/button>\n  <\/div>\n  <div class=\"nc-live\"><span>Live new-home search<\/span><a class=\"btn btn-gold\" href=\"https://www.showingnew.com/ericbaemayr2/homes/texas/dallas\" target=\"_blank\" rel=\"noopener\">Search DFW new homes<\/a><a class=\"btn btn-gold\" href=\"https://www.showingnew.com/ericbaemayr2/homes/texas/austin\" target=\"_blank\" rel=\"noopener\">Search Austin new homes<\/a><\/div>\n <\/div>\n <div class=\"nc-filter-row\">\n  <div class=\"field\"><label for=\"f-city\">City<\/label><select id=\"f-city\"><option value=\"\">All cities<\/option><\/select><\/div>\n  <div class=\"field\"><label for=\"f-price\">Starting price<\/label><select id=\"f-price\">\n   <option value=\"\">Any price<\/option>\n   <option value=\"0-500000\">Under $500,000<\/option>\n   <option value=\"500000-750000\">$500,000 – $749,999<\/option>\n   <option value=\"750000-1000000\">$750,000 – $999,999<\/option>\n   <option value=\"1000000-99999999\">$1,000,000 and up<\/option>\n  <\/select><\/div>\n  <div class=\"field nc-builder-filter\"><label for=\"f-builder\">Builder<\/label><select id=\"f-builder\"><option value=\"\">All builders<\/option><\/select><\/div>\n  <button class=\"reset\" id=\"f-reset\" type=\"button\">Reset filters<\/button>\n  <p class=\"results\" id=\"results\" role=\"status\" aria-live=\"polite\"><\/p>\n <\/div>\n<\/div>\n<div class=\"nc-split\" id=\"nc-split\" role=\"tabpanel\" aria-label=\"Communities\">\n <div class=\"nc-list\" id=\"nc-list\" tabindex=\"0\" role=\"region\" aria-label=\"Community list\">\n  <div class=\"nc-list-head\"><span id=\"nc-list-count\"><\/span><label class=\"nc-sort\"><span>Sort<\/span><select id=\"f-sort\" aria-label=\"Sort communities\"><option value=\"city\">City, then price<\/option><option value=\"price-asc\">Price: low to high<\/option><option value=\"price-desc\">Price: high to low<\/option><option value=\"name\">Community name<\/option><\/select><\/label><\/div>\n  <div class=\"cards\" id=\"cards\"><\/div>\n  <div class=\"load-more\" id=\"load-more\"><p class=\"load-more-count\" id=\"load-more-count\"><\/p><button class=\"btn btn-outline\" id=\"show-more\" type=\"button\" aria-controls=\"cards\">Show more communities<\/button><\/div>\n  <div class=\"empty\" id=\"empty\"><p id=\"nc-empty-text\"><\/p><button class=\"btn btn-outline\" id=\"nc-empty-action\" type=\"button\">Show communities again<\/button><p><a href=\"#modal-global-contact-us\">Ask us<\/a> about other communities.<\/p><\/div>\n <\/div>\n <div class=\"nc-map-pane\" id=\"nc-map-pane\" aria-label=\"Community map\">\n  <div class=\"nc-mobile-map-bar\">\n   <div class=\"nc-mobile-markets\" role=\"group\" aria-label=\"Market\"><button type=\"button\" data-mobile-market=\"Dallas-Fort Worth\">Dallas–Fort Worth<\/button><button type=\"button\" data-mobile-market=\"Austin\">Austin<\/button><\/div>\n   <button type=\"button\" id=\"nc-mobile-filters\">Filters<\/button>\n   <p id=\"nc-mobile-count\"><\/p>\n  <\/div>\n  <div class=\"nc-map-frame\">\n   <div id=\"community-map\" role=\"region\" aria-label=\"Map of new-build communities\"><\/div>\n   <div class=\"nc-map-controls\" id=\"nc-map-controls\">\n    <div class=\"nc-map-control-row\">\n      <label class=\"nc-check nc-desktop-check\"><input type=\"checkbox\" id=\"nc-search-move\" checked><span>Search as I move the map<\/span><\/label>\n      <label class=\"nc-check nc-mobile-check\"><input type=\"checkbox\" data-mirror-search checked><span>Search as I move the map<\/span><\/label>\n    <\/div>\n    <button type=\"button\" id=\"nc-search-area\" hidden>Search this area<\/button>\n    <button type=\"button\" id=\"nc-show-all\">Show entire market<\/button>\n   <\/div>\n   <div class=\"map-empty\" id=\"map-empty\"><span>No community locations match these filters.<\/span><\/div>\n   <p class=\"nc-map-hint\"><span class=\"map-pointer-hint\">Hover over a community to find it on the map. Select a pin to view its card.<\/span><span class=\"map-touch-hint\">Tap a pin, then View community to see its card.<\/span><\/p>\n  <\/div>\n <\/div>\n<\/div>\n<div class=\"nc-bottom\">\n <div class=\"search-all\" id=\"search-all\">\n  <div><p class=\"eyebrow\">Live new-home search<\/p><h3>Search every new home in DFW and Austin<\/h3><p>Browse move-in-ready homes and floor plans from area builders in our live new-home search.<\/p><\/div>\n  <div class=\"search-all-btns\"><a class=\"btn btn-gold\" href=\"https://www.showingnew.com/ericbaemayr2/homes/texas/dallas\" target=\"_blank\" rel=\"noopener\">Search DFW new homes<\/a><a class=\"btn btn-gold\" href=\"https://www.showingnew.com/ericbaemayr2/homes/texas/austin\" target=\"_blank\" rel=\"noopener\">Search Austin new homes<\/a><\/div>\n <\/div>\n <p class=\"disclaimer\">Prices, home details, availability and incentives are taken from each builder's website as of December 28, 2026 and are subject to change without notice. Starting prices are the builder's stated \"from\" price for the community or section shown and may not include lot premiums, options or upgrades. Incentives often require using the builder's preferred lender or title company and may have eligibility rules and deadlines. Baemayr Real Estate is not affiliated with the builders listed. Please confirm all details with the builder, and talk with a Baemayr Real Estate agent before you visit.<\/p>\n<\/div>\n<button type=\"button\" class=\"nc-toggle\" id=\"nc-toggle\" aria-controls=\"nc-map-pane\" aria-pressed=\"false\" hidden><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15\"/><\/svg><span id=\"nc-toggle-label\">View Map<\/span><\/button>\n<\/div>";


  /* The directory reserves space for the fixed header. The former hero follows it. */
  function keepFirstSectionBelowHeader() {
    var hero=document.getElementById('section-4ddd2871-9f54-4649-a8e9-9dc9013dab55');
    if(hero&&hero.hasAttribute('data-bae-nc-header-offset')){
      hero.style.removeProperty('padding-top');
      hero.removeAttribute('data-bae-nc-header-offset');
    }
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
          if ((label === 'Contact us before you tour' || label === 'Contact Baemayr Real Estate' ||
               label === 'Talk to a Baemayr agent' || label.replace(/[‘’]/g, "'") === "What's my home worth?") &&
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
        var displayPrice=normalizePrice(price);
        if(displayPrice.parsed){
          priceText=displayPrice.prefix.indexOf('From the')===0
            ? ' Homes are priced f'+displayPrice.text.slice(1)+'.'
            : ' Starting price: '+displayPrice.value+'.';
        }else priceText=' Starting price: '+price+'.';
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
      if (typeof root.__baeNcCloseMap === 'function') root.__baeNcCloseMap();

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
      var anchorSection=directory.closest('section');
      var top=anchorSection&&anchorSection.hasAttribute('data-bae-nc-top')
        ? Math.max(0,window.pageYOffset+anchorSection.getBoundingClientRect().top)
        : Math.max(0,window.pageYOffset+directory.getBoundingClientRect().top-offset);
      if(top<3)top=0;
      if(top===0&&window.pageYOffset===0)return;
      window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
      /* The mobile header shrinks after scrolling starts. Align again once the scroll settles. */
      if (root.__baeNcCancelAnchor) root.__baeNcCancelAnchor();
      (function () {
        var cancelled = false, last = -1, stable = 0, started = Date.now(), timer;
        var events = ['wheel','touchstart','pointerdown','keydown'];
        function cancel() { cancelled = true; clean(); }
        function clean() {
          clearTimeout(timer);
          events.forEach(function (name) { window.removeEventListener(name, cancel, true); });
          if (root.__baeNcCancelAnchor === cancel) root.__baeNcCancelAnchor = null;
        }
        events.forEach(function (name) { window.addEventListener(name, cancel, {capture:true,passive:true}); });
        root.__baeNcCancelAnchor = cancel;
        function tick() {
          if (cancelled) return;
          var y = window.pageYOffset;
          stable = Math.abs(y-last)<1 ? stable+1 : 0;
          last=y;
          if ((stable>=3 && Date.now()-started>=500) || Date.now()-started>2500) {
            clean();
            if (!header || location.hash!=='#communities') return;
            var cs=getComputedStyle(header);
            var now=(cs.position==='fixed'||cs.position==='sticky')?Math.max(0,header.getBoundingClientRect().bottom):0;
            var anchorNow=directory.closest('section');
            var difference=anchorNow&&anchorNow.hasAttribute('data-bae-nc-top')
              ? anchorNow.getBoundingClientRect().top
              : directory.getBoundingClientRect().top-now;
            if(Math.abs(difference)>1){
              window.scrollTo({top:Math.max(0,y+difference),behavior:reduce?'auto':'smooth'});
            }
            return;
          }
          timer=setTimeout(tick,100);
        }
        timer=setTimeout(tick,100);
      })();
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
    if (!/^\/new-construction\/?$/.test(location.pathname)) return;
    var root = document.getElementById('bae-nc-directory');
    if (!root || root.getAttribute('data-bae-nc-init') === '1') return;
    root.setAttribute('data-bae-nc-init', '1');
    root.classList.add('bae-nc','bae-nc-split');
    placeDirectoryFirst(root);
    root.innerHTML = MARKUP;
    root.classList.add('bae-nc','bae-nc-v4');
    (function(){
      var directory=root.querySelector('#communities');
      var heading=directory.querySelector('.nc-heading');
      var updated=heading.querySelector('.nc-intro span');
      heading.innerHTML='<div class="nc-title"><h1 id="nc-page-title">New Construction in DFW &amp; Austin</h1></div>'+
        '<div class="nc-title-meta"><p class="nc-updated"></p></div>';
      heading.querySelector('.nc-updated').textContent=updated?updated.textContent:'';
      var hero=document.getElementById('section-4ddd2871-9f54-4649-a8e9-9dc9013dab55')||topSections().filter(function(x){return !x.contains(root);})[0];
      if(hero){
        var about=document.createElement('a');
        about.className='nc-about';
        about.href='#'+hero.id;
        about.textContent='About this guide ↓';
        about.addEventListener('click',function(e){
          e.preventDefault();
          if(typeof root.__baeNcCloseMap==='function')root.__baeNcCloseMap();
          var hd=document.querySelector('nav#global-navbar .header');
          var off=hd?Math.max(0,hd.getBoundingClientRect().bottom):0;
          window.scrollTo({top:window.scrollY+hero.getBoundingClientRect().top-off,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
        });
        heading.querySelector('.nc-title-meta').appendChild(about);
      }
      heading.appendChild(directory.querySelector('.nc-live'));
      var screen=document.createElement('div');
      screen.className='nc-screen';
      directory.insertBefore(screen,directory.firstChild);
      [heading,directory.querySelector('#nc-toolbar'),directory.querySelector('#nc-split')].forEach(function(el){screen.appendChild(el);});
    })();
    ensureSingleH1(root);
    (function(){
      var timer=null;
      new MutationObserver(function(mutations){
        if(!/^\/new-construction\/?$/.test(location.pathname))return;
        var relevant=mutations.some(function(m){
          return m.target!==root&&!root.contains(m.target)||m.target===root&&!root.querySelector('#nc-page-title');
        });
        if(!relevant||timer)return;
        timer=setTimeout(function(){
          timer=null;
          if(!/^\/new-construction\/?$/.test(location.pathname)||!root.isConnected)return;
          placeDirectoryFirst(root);
          ensureSingleH1(root);
        },80);
      }).observe(document.body,{childList:true,subtree:true});
    })();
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
      try { if (typeof root.__baeNcMapRefresh === 'function') root.__baeNcMapRefresh(); } catch (e) { if (window.console && console.error) console.error('new-construction map', e); }
    }, function () {
      try { if (typeof root.__baeNcMapFailed === 'function') root.__baeNcMapFailed(); } catch (e) { if (window.console && console.error) console.error('new-construction map', e); }
    });
  }

  function initDirectory(root, byId) {
let initialHashCancelled=false;
const $=id=>root.querySelector('#'+id);
const mobileMQ=window.matchMedia('(max-width:1023px)');
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
const motion=()=>reduced.matches?'instant':'smooth';
const isMobile=()=>mobileMQ.matches;
const cardsEl=$('cards'), list=$('nc-list'), mapEl=$('community-map');
const citySel=$('f-city'),priceSel=$('f-price'),builderSel=$('f-builder'),sortSel=$('f-sort');
const PAGE=12;
let market='Dallas-Fort Worth',limit=PAGE,filtered=[],listed=[],areaBounds=null;
let map=null,clusters=null,markers=new Map(),selected=null,hovered=null,hoverTip=null;
let lockState=null,focusedPin=false;
let suppress=false,mobileMapOpen=false,savedListScroll=0,moveTimer=null,userMapIntent=false,intentTimer=null;

const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const keyOf=r=>String(DATA.indexOf(r));
const hasLocation=r=>r.lat!==null&&r.lat!==undefined&&r.lat!==''&&r.lng!==null&&r.lng!==undefined&&r.lng!==''&&Number.isFinite(Number(r.lat))&&Number.isFinite(Number(r.lng));
const priceLabel=p=>normalizePrice(p).value;
const pricePrefix=p=>normalizePrice(p).prefix;
function mapPrice(r){return normalizePrice(r.price_from).text;}
function badgeClass(st){if(/coming soon/i.test(st)&&!/selling/i.test(st))return 'soon';if(/final|close/i.test(st))return 'final';return '';}
const marketName=()=>market==='Austin'?'Austin':'Dallas–Fort Worth';
const plural=n=>n+(n===1?' community':' communities');
const header=()=>document.querySelector('nav#global-navbar .header')||document.querySelector('nav#global-navbar');
let leafletFailed=false;
function headerHeight(){
 const h=header();if(!h)return 0;
 const s=getComputedStyle(h);
 if(s.display==='none'||s.visibility==='hidden')return 0;
 if(s.position!=='fixed'&&s.position!=='sticky')return 0;
 return Math.max(0,Math.ceil(h.getBoundingClientRect().bottom));
}
let reservedHeader=null,headerLayoutWidth=window.innerWidth;
function syncHeader(){
 const h=headerHeight();
 const sec=root.closest('section');
 const atTop=window.scrollY<=1;
 if(headerLayoutWidth!==window.innerWidth){
   headerLayoutWidth=window.innerWidth;
   reservedHeader=h;
 }else if(reservedHeader===null||atTop||h>reservedHeader){
   reservedHeader=h;
 }
 let above=0;
 if(sec){
   const docTop=sec.getBoundingClientRect().top+window.scrollY;
   if(!mobileMapOpen&&docTop>0&&docTop<reservedHeader)above=Math.round(docTop);
 }
 const top=Math.max(0,reservedHeader-above);
 const hv=h+'px',vv=window.innerHeight+'px',tv=top+'px';
 const changed=root.style.getPropertyValue('--nc-header')!==hv||root.style.getPropertyValue('--nc-vh')!==vv||root.style.getPropertyValue('--nc-top')!==tv;
 if(root.style.getPropertyValue('--nc-header')!==hv)root.style.setProperty('--nc-header',hv);
 if(root.style.getPropertyValue('--nc-vh')!==vv)root.style.setProperty('--nc-vh',vv);
 if(root.style.getPropertyValue('--nc-top')!==tv)root.style.setProperty('--nc-top',tv);
 return changed;
}
function scrollPageTo(el,smooth=true){
 syncHeader();
 if(el===$('communities')){
   const sec=root.closest('section');
   const y=sec?Math.max(0,window.scrollY+sec.getBoundingClientRect().top):0;
   window.scrollTo({top:y<3?0:y,behavior:smooth?motion():'auto'});
   return;
 }
 const y=window.scrollY+el.getBoundingClientRect().top-headerHeight();
 window.scrollTo({top:Math.max(0,y),behavior:smooth?motion():'auto'});
}

function fillSelects(){
 const rows=DATA.filter(r=>r.market===market);
 citySel.innerHTML='<option value="">All cities</option>'+[...new Set(rows.map(r=>r.city))].sort().map(c=>'<option>'+esc(c)+'</option>').join('');
 builderSel.innerHTML='<option value="">All builders</option>'+[...new Set(rows.map(r=>r.builder))].sort().map(c=>'<option>'+esc(c)+'</option>').join('');
}

function cardHTML(r){
 const k=keyOf(r);
 const facts=[];
 if(r.sqft)facts.push('<span>'+esc(r.sqft.replace('-','–'))+' sq. ft.</span>');
 if(r.beds)facts.push('<span>'+esc(r.beds.replace('-','–'))+' bd</span>');
 const details=[];
 if(r.isd)details.push(['School district',r.isd]);
 if(r.home_types)details.push(['Home type',r.home_types]);
 if(r.address)details.push(['Location',r.address]);
 const desc=DESC[r.builder+'|'+r.community]||'';
 const end=r.incentive_end?(/window/i.test(r.incentive_end)?'Valid: ':'Offer ends: ')+r.incentive_end.replace(/\s*\(offer window[^)]*\)/,''):'';
 const ask='https://baerealty.com/contact?community='+encodeURIComponent(r.builder+' - '+r.community+', '+r.city);
 const cls=(selected===k?' map-highlight':'');
 return '<article class="card'+cls+'" id="community-'+k+'" data-key="'+k+'" tabindex="-1">'
 +'<div class="card-top"><div class="nc-builder-row"><p class="builder">'+esc(r.builder)+'</p></div>'
 +'<div class="nc-title-row"><h3>'+esc(r.community)+'</h3><div class="price"><small>'+pricePrefix(r.price_from)+'</small><b>'+esc(priceLabel(r.price_from))+'</b></div></div>'
 +'<div class="loc"><span>'+esc(r.city)+', TX</span><span class="badge '+badgeClass(r.status)+'">'+esc(r.status)+'</span></div></div>'
 +'<div class="card-body">'
 +(facts.length?'<p class="nc-facts">'+facts.join('<span class="nc-dot" aria-hidden="true">·</span>')+'</p>':'')
 +(r.isd?'<p class="nc-school">'+esc(r.isd)+'</p>':'')
 +(r.incentive?'<div class="incentive"><b>Builder incentive</b><span>'+esc(r.incentive)+'</span>'+(end?'<span class="ends">'+esc(end)+'</span>':'')+'</div>':'')
 +'<div class="nc-secondary"><details><summary>Community details</summary><div class="nc-details">'
 +(desc?'<p class="desc">'+esc(desc)+'</p>':'')
 +'<dl>'+details.map(d=>'<div><dt>'+d[0]+'</dt><dd>'+esc(d[1])+'</dd></div>').join('')+'</dl>'
 +(r.precision==='approximate'?'<p class="nc-approx">Map location is approximate.</p>':'')
 +(end?'<p class="nc-ends">'+esc((/window/i.test(r.incentive_end)?'Incentive valid: ':'Incentive ends: ')+r.incentive_end.replace(/\s*\(offer window[^)]*\)/,''))+'</p>':'')
 +'</div></details>'
 +(hasLocation(r)?'<a href="#community-map" class="show-map" data-community="'+k+'" aria-label="Show '+esc(r.community)+' on map">Show on map</a>':'')
 +'</div>'
 +'<div class="card-actions"><a class="btn btn-dark" data-bae-nc-ask="'+k+'" href="'+ask+'">Ask about this community</a><a class="link-out" href="'+esc(r.source_url)+'" target="_blank" rel="noopener">View builder site</a></div>'
 +'</div></article>';
}

let lastSignature='';
function renderList(resetScroll=false){
 let rows=filtered.slice();
 if(areaBounds&&$('nc-search-move').checked)rows=rows.filter(r=>!hasLocation(r)||areaBounds.contains([Number(r.lat),Number(r.lng)]));
 const sort=sortSel.value;
 rows.sort((a,b)=>{
  if(sort==='price-asc')return Number(a.price_from_usd)-Number(b.price_from_usd);
  if(sort==='price-desc')return Number(b.price_from_usd)-Number(a.price_from_usd);
  if(sort==='name')return a.community.localeCompare(b.community);
  return a.city.localeCompare(b.city)||Number(a.price_from_usd)-Number(b.price_from_usd);
 });
 const sig=rows.map(keyOf).join(',')+'|'+sort;
 listed=rows;
 if(sig!==lastSignature){
   const open=new Set([...cardsEl.querySelectorAll('details[open]')].map(d=>d.closest('.card').dataset.key));
   clearHover();
   cardsEl.innerHTML=rows.map(cardHTML).join('');
   open.forEach(k=>{const d=$('community-'+k);if(d)d.querySelector('details').open=true;});
   lastSignature=sig;
 }
 if(resetScroll){
   limit=PAGE;
   if(!isMobile())list.scrollTop=0;
 }
 updateVisibility();
}
function updateVisibility(){
 const total=listed.length,shown=Math.min(limit,total);
 [...cardsEl.children].forEach((c,i)=>c.hidden=i>=shown);
 const inMap=!!(areaBounds&&$('nc-search-move').checked);
 $('results').textContent=plural(total)+(inMap?' in this map area':' in '+marketName());
 $('nc-list-count').textContent=inMap&&total!==filtered.length?plural(total)+' of '+filtered.length+' in map area':plural(total);
 $('nc-mobile-count').textContent=marketName()+' · '+plural(total)+(inMap?' in this map area':'');
 $('load-more').hidden=total===0;
 $('load-more-count').textContent='Showing '+shown+' of '+total;
 $('show-more').hidden=shown>=total;
 $('empty').style.display=total?'none':'block';
 $('nc-empty-text').textContent=filtered.length&&inMap?'No communities are in this part of the map.': 'No communities match these filters.';
 $('nc-search-area').hidden=$('nc-search-move').checked;
 updateMapControls();
}
function applyFilters(){
 root.querySelectorAll('[data-mobile-market]').forEach(b=>{const on=b.dataset.mobileMarket===market;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});
 filtered=DATA.filter(r=>r.market===market);
 if(citySel.value)filtered=filtered.filter(r=>r.city===citySel.value);
 if(builderSel.value)filtered=filtered.filter(r=>r.builder===builderSel.value);
 if(priceSel.value){const [lo,hi]=priceSel.value.split('-').map(Number);filtered=filtered.filter(r=>r.price_from_usd!==''&&Number(r.price_from_usd)>=lo&&Number(r.price_from_usd)<hi);}
 areaBounds=null;selected=null;limit=PAGE;userMapIntent=false;
 updateMap();
 renderList(true);
}
function switchMarket(next){
 market=next;
 root.querySelectorAll('.nc-tabs .tab').forEach(t=>{const on=t.dataset.market===next;t.setAttribute('aria-selected',String(on));t.tabIndex=on?0:-1;});
 fillSelects();applyFilters();
}

function pinIcon(dx=0,dy=0){
 const w=isMobile()?30:28,h=isMobile()?40:37;
 return L.divIcon({className:'community-pin',html:'<svg viewBox="0 0 28 37" aria-hidden="true" focusable="false"><path d="M14 1.5C7.1 1.5 1.5 7 1.5 13.8 1.5 23 14 35.5 14 35.5S26.5 23 26.5 13.8C26.5 7 20.9 1.5 14 1.5Z"/><circle cx="14" cy="13.8" r="4.6"/></svg>',iconSize:[w,h],iconAnchor:[w/2-dx,h-dy],tooltipAnchor:[dx,-h+5+dy]});
}
function tipHTML(r){
 return '<b>'+esc(r.community)+'</b>'+esc(r.builder)+(mapPrice(r)?'<span class="tip-price">'+esc(mapPrice(r))+'</span>':'')+(r.precision==='approximate'?'<span>Approximate location</span>':'');
}
function initMap(){
 if(map)return true;
 if(!window.L||!L.markerClusterGroup){
   if(leafletFailed)mapEl.innerHTML='<p class="nc-map-failed">The map could not be loaded. Browse the community cards.</p>';
   return false;
 }
 if(isMobile()&&!mobileMapOpen)return false;
 map=L.map(mapEl,{scrollWheelZoom:false,zoomControl:false,tap:false,zoomAnimation:!reduced.matches}).setView([33.1,-97],9);
 L.control.zoom({position:'bottomleft'}).addTo(map);
 root.setAttribute('data-bae-basemap','streets');
 function baseLayer(config){
   return L.tileLayer(config.url,Object.assign({},config.options||{},{attribution:config.attribution||''}));
 }
 const streetLayer=baseLayer(MAP_TILES.streets).addTo(map);
 if(MAP_TILES.satellite&&MAP_TILES.satellite.enabled===true&&MAP_TILES.satellite.url&&MAP_TILES.satellite.attribution){
  const satelliteLayer=baseLayer(MAP_TILES.satellite);
  const baseControl=L.control.layers({'Map':streetLayer,'Satellite':satelliteLayer},null,{position:'topright',collapsed:false}).addTo(map);
  const baseContainer=baseControl.getContainer();
  baseContainer.classList.add('nc-basemaps');
  baseContainer.setAttribute('role','group');
  baseContainer.setAttribute('aria-label','Map view');
  baseContainer.removeAttribute('aria-haspopup');
  L.DomEvent.disableClickPropagation(baseContainer);
  L.DomEvent.disableScrollPropagation(baseContainer);
  map.on('baselayerchange',e=>{
    root.setAttribute('data-bae-basemap',e.layer===satelliteLayer?'satellite':'streets');
    paintMarkers();
  });
 }
 clusters=L.markerClusterGroup({
   showCoverageOnHover:false,spiderfyOnMaxZoom:true,zoomToBoundsOnClick:true,maxClusterRadius:46,
   animate:!reduced.matches,
   spiderfyDistanceMultiplier:1.2,
   iconCreateFunction:cluster=>{
     const n=cluster.getChildCount(),size=n>=100?48:40;
     return L.divIcon({html:'<div><span>'+n+'</span></div>',className:'marker-cluster marker-cluster-gold'+(n>=100?' marker-cluster-large':''),iconSize:L.point(size,size),iconAnchor:L.point(size/2,size/2)});
   }
 }).addTo(map);
 map.on('zoomend',spreadPins);
 map.on('animationend',paintMarkers);
 clusters.on('animationend',paintMarkers);
 clusters.on('spiderfied',paintMarkers);
 map.on('moveend',()=>{
   if(suppress)return;
   if(userMapIntent){
     clearTimeout(moveTimer);
     moveTimer=setTimeout(()=>{applyArea();userMapIntent=false;},100);
   }
   paintMarkers();
 });
 map.on('click',()=>{clearHover();});
 const intent=()=>{userMapIntent=true;focusedPin=false;};
 mapEl.addEventListener('pointerdown',e=>{
   if(e.target.closest('.community-pin,.nc-basemaps'))return;
   intent();
 },true);
 mapEl.addEventListener('keydown',e=>{if(e.target.closest('.nc-basemaps'))return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','-','=','Enter',' '].includes(e.key))intent();},true);
 let lastWheelZoom=0;
 mapEl.addEventListener('wheel',e=>{
   if(e.ctrlKey||e.metaKey){
     e.preventDefault();
     if(!e.deltaY)return;
     const now=Date.now();
     if(now-lastWheelZoom<150)return;
     lastWheelZoom=now;
     intent();
     const next=Math.max(map.getMinZoom(),Math.min(map.getMaxZoom(),map.getZoom()+(e.deltaY<0?1:-1)));
     map.setZoomAround(map.mouseEventToContainerPoint(e),next);
   }
 },{passive:false});
 // Trackpad pinch gestures arrive as ctrl+wheel events.
 map.dragging.enable();
 ['nc-map-controls'].forEach(id=>{L.DomEvent.disableClickPropagation($(id));L.DomEvent.disableScrollPropagation($(id));});
 return true;
}
function applyArea(){
 if(!map)return;
 if(!$('nc-search-move').checked)return;
 areaBounds=map.getBounds();
 const before=listed.map(keyOf).join(',');
 // Preserve the current number of revealed cards unless the matching set changes.
 const next=filtered.filter(r=>!hasLocation(r)||areaBounds.contains([Number(r.lat),Number(r.lng)]));
 const changed=next.length!==listed.length||next.some(r=>!listed.includes(r));
 renderList(changed);
}
function runProgrammatic(fn){
 clearTimeout(moveTimer);
 const old=suppress;suppress=true;userMapIntent=false;
 try{fn();}finally{suppress=old;}
}
function spreadPins(){
 if(!map)return;
 const items=[...markers.entries()].map(([key,m])=>({key,m,p:map.latLngToLayerPoint(m.getLatLng())}));
 const dist=isMobile()?26:25;
 const offsets=items.map(()=>[0,0]);
 for(let iter=0;iter<80;iter++){
  let moved=false;
  for(let a=0;a<items.length;a++)for(let b=a+1;b<items.length;b++){
   let dx=items[b].p.x+offsets[b][0]-items[a].p.x-offsets[a][0];
   let dy=items[b].p.y+offsets[b][1]-items[a].p.y-offsets[a][1];
   const d=Math.hypot(dx,dy);
   if(d<dist){
    if(d<.01){const angle=(a+b)*1.7;dx=Math.cos(angle);dy=Math.sin(angle);}
    else{dx/=d;dy/=d;}
    const push=(dist-Math.max(d,.01))/2+.2;
    offsets[a][0]-=dx*push;offsets[a][1]-=dy*push;offsets[b][0]+=dx*push;offsets[b][1]+=dy*push;moved=true;
   }
  }
  if(!moved)break;
 }
 items.forEach((it,j)=>{
  const dx=Math.round(offsets[j][0]*10)/10,dy=Math.round(offsets[j][1]*10)/10;
  const sig=dx+','+dy+','+isMobile();
  if(it.m._pinSignature!==sig){it.m.setIcon(pinIcon(dx,dy));it.m._pinSignature=sig;decorate(it.key,it.m);}
 });
 paintMarkers();
}
function decorate(k,m){
 const el=m.getElement(),r=DATA[Number(k)];if(!el)return;
 el.dataset.community=k;
 el.setAttribute('aria-label',r.community+' by '+r.builder+(mapPrice(r)?', '+mapPrice(r):'')+'. View community card.');
 el.setAttribute('role','button');
}
function visibleTarget(k){
 const m=markers.get(k);if(!m||!map)return null;
 const parent=clusters.getVisibleParent(m);
 if(parent&&parent!==m)return {layer:parent,cluster:true,marker:m};
 return {layer:m,cluster:false,marker:m};
}
function paintMarkers(){
 if(!map)return;
 mapEl.querySelectorAll('.is-hovered,.is-selected').forEach(e=>e.classList.remove('is-hovered','is-selected'));
 [[selected,'is-selected'],[hovered,'is-hovered']].forEach(([k,cls])=>{
   if(k===null)return;
   const t=visibleTarget(k);if(!t)return;
   const el=t.layer.getElement();if(el)el.classList.add(cls);
 });
 if(hoverTip){
   const k=hovered!==null?hovered:selected;
   if(k!==null&&markers.has(k)){
     const t=visibleTarget(k);
     positionTip(t);
   }
 }
}
function positionTip(t){
 if(!t||!hoverTip)return;
 let ll=t.layer.getLatLng();
 const el=t.layer.getElement();
 if(el&&t.layer===t.marker){
   const r=el.getBoundingClientRect(),mr=mapEl.getBoundingClientRect();
   ll=map.containerPointToLatLng([r.left+r.width/2-mr.left,r.top-mr.top]);
   hoverTip.options.offset=L.point(0,-6);
 }else hoverTip.options.offset=L.point(0,-26);
 hoverTip.setLatLng(ll);
}
function showTip(k,mobileActions=false){
 if(!map)return;
 if(hoverTip){map.removeLayer(hoverTip);hoverTip=null;}
 const r=DATA[Number(k)],t=visibleTarget(k);if(!r||!t)return;
 let html=tipHTML(r);
 if(!mobileActions&&t.cluster)html+='<span class="tip-note">In a group of '+t.layer.getChildCount()+' communities</span>';
 if(mobileActions)html+='<button type="button" class="tip-button">View community</button>';
 hoverTip=L.tooltip({permanent:true,direction:'top',className:'community-tip'+(mobileActions?' touch-tip':''),opacity:1,interactive:mobileActions}).setContent(html);
 positionTip(t);hoverTip.addTo(map);
 const el=hoverTip.getElement();
 if(el){
   // Keep labels inside the map horizontally.
   const mr=mapEl.getBoundingClientRect(),tr=el.getBoundingClientRect();
   let shift=0;
   if(tr.left<mr.left+8)shift=mr.left+8-tr.left;
   if(tr.right>mr.right-8)shift=mr.right-8-tr.right;
   if(tr.top<mr.top+65){
     hoverTip.options.direction='bottom';
     hoverTip.options.offset=L.point(shift,t.cluster?26:45);
   }else{
     hoverTip.options.offset=L.point(shift,hoverTip.options.offset.y);
   }
   hoverTip.update();
   if(mobileActions){
     const b=el.querySelector('.tip-button');
     L.DomEvent.disableClickPropagation(el);
     b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();openCommunity(k);});
   }
 }
}
function removeTip(){if(hoverTip&&map){map.removeLayer(hoverTip);}hoverTip=null;}
function clearHover(){
 hovered=null;
 root.querySelectorAll('.card.pin-hover').forEach(c=>c.classList.remove('pin-hover'));
 removeTip();paintMarkers();
}
function hoverCommunity(k){
 if(!map||isMobile())return;
 hovered=k;paintMarkers();showTip(k);
}

function fitAll(){
 if(!map)return;
 focusedPin=false;
 runProgrammatic(()=>{
   map.stop();
   map.invalidateSize({pan:false});
   const pts=filtered.filter(hasLocation).map(r=>[Number(r.lat),Number(r.lng)]);
   if(pts.length)map.fitBounds(L.latLngBounds(pts),{
     paddingTopLeft:[isMobile()?38:65,isMobile()?85:85],
     paddingBottomRight:[isMobile()?38:65,isMobile()?100:90],
     maxZoom:13,animate:false
   });
   areaBounds=null;
   spreadPins();
 });
}
function updateMap(){
 $('map-empty').classList.toggle('show',filtered.filter(hasLocation).length===0);
 if(!initMap())return;
 clearHover();
 runProgrammatic(()=>{
   map.stop();clusters.clearLayers();markers.clear();
   const layers=[];
   filtered.filter(hasLocation).forEach(r=>{
     const k=keyOf(r);
     const m=L.marker([Number(r.lat),Number(r.lng)],{icon:pinIcon(),keyboard:true,riseOnHover:true,alt:r.community});
     m.on('add',()=>{decorate(k,m);paintMarkers();});
     m.on('click',e=>{
       if(e.originalEvent)L.DomEvent.stop(e.originalEvent);
       if(isMobile()){
         selected=k;hovered=null;paintMarkers();showTip(k,true);syncCards();
       }else openCommunity(k);
     });
     m.on('keypress',e=>{if(e.originalEvent.key==='Enter'||e.originalEvent.key===' '){L.DomEvent.preventDefault(e.originalEvent);openCommunity(k);}});
     m.on('mouseover',()=>{if(isMobile())return;const c=$('community-'+k);if(c)c.classList.add('pin-hover');hoverCommunity(k);});
     m.on('mouseout',()=>{if(!isMobile())clearHover();});
     markers.set(k,m);layers.push(m);
   });
   clusters.addLayers(layers);
   fitAll();
 });
 updateMapControls();
}
function updateMapControls(){ /* controls are static overlays */ }

function syncCards(){
 cardsEl.querySelectorAll('.card').forEach(c=>c.classList.toggle('map-highlight',c.dataset.key===selected));
}
function ensureDesktopSplitVisible(smooth=false){
 if(isMobile())return;
 const sec=root.closest('section');
 const y=sec?Math.max(0,window.scrollY+sec.getBoundingClientRect().top):0;
 if(Math.abs(window.scrollY-y)>3)window.scrollTo({top:y,behavior:smooth?motion():'instant'});
}
function openCommunity(k){
 if(!DATA[Number(k)])return;
 const r=DATA[Number(k)];
 if(r.market!==market)switchMarket(r.market);
 if(!filtered.includes(r)){
   citySel.value='';priceSel.value='';builderSel.value='';applyFilters();
 }
 if(isMobile()&&mobileMapOpen)setMobileMap(false,false);
 if(!listed.includes(r)){areaBounds=null;renderList(false);}
 const index=listed.findIndex(x=>keyOf(x)===k);
 if(index>=limit){limit=Math.ceil((index+1)/PAGE)*PAGE;updateVisibility();}
 selected=k;clearHover();syncCards();paintMarkers();
 const card=$('community-'+k);if(!card)return;
 if(isMobile()){
   const y=window.scrollY+card.getBoundingClientRect().top-headerHeight()-16;
   window.scrollTo({top:Math.max(0,y),behavior:'instant'});
 }else{
   ensureDesktopSplitVisible(false);
   const lr=list.getBoundingClientRect(),cr=card.getBoundingClientRect();
   const top=list.scrollTop+cr.top-lr.top-Math.max(16,(list.clientHeight-cr.height)/2);
   list.scrollTo({top:Math.max(0,top),behavior:motion()});
 }
 card.focus({preventScroll:true});
}
function showOnMap(k){
 if(isMobile())setMobileMap(true);
 if(!initMap())return;
 const m=markers.get(k);if(!m)return;
 selected=k;focusedPin=true;clearHover();syncCards();
 if(!isMobile())ensureDesktopSplitVisible(true);
 const reveal=()=>{
   runProgrammatic(()=>{
     map.stop();
     if(!map.getBounds().pad(-.12).contains(m.getLatLng()))map.panTo(m.getLatLng(),{animate:false});
   });
   paintMarkers();showTip(k,isMobile());
 };
 // Revealing a card's pin is programmatic and leaves the current list intact.
 runProgrammatic(()=>{
   clusters.zoomToShowLayer(m,reveal);
 });
}

function blockBackgroundTouch(e){
 if(!mobileMapOpen)return;
 const t=e.target;
 if(t&&t.closest&&t.closest('#nc-map-pane,#nc-toggle,#global-sidemenu,.modal'))return;
 if(e.type==='touchmove'&&e.cancelable)e.preventDefault();
 if(e.type==='wheel'&&e.cancelable)e.preventDefault();
}
function restoreLockedScroll(){
 if(mobileMapOpen&&Math.abs(window.scrollY-savedListScroll)>1){
   window.scrollTo({top:savedListScroll,behavior:'instant'});
 }
}
document.addEventListener('touchmove',blockBackgroundTouch,{passive:false});
document.addEventListener('wheel',blockBackgroundTouch,{passive:false});
window.addEventListener('scroll',restoreLockedScroll,{passive:true});
function lockPage(){lockState=true;}
function unlockPage(){lockState=null;}
function setMobileMap(open,restore=true){
 if(!isMobile())open=false;
 if(open===mobileMapOpen)return;
 const was=mobileMapOpen;
 mobileMapOpen=open;
 if(open){
   savedListScroll=window.scrollY;
   lockPage();
   document.documentElement.classList.add('nc-map-open');
   root.classList.add('nc-mobile-map');
   syncHeader();
   if(!map){updateMap();}
   else runProgrammatic(()=>{map.invalidateSize({pan:false});});
   // The first open initializes and fits the map.
 }else{
   document.documentElement.classList.remove('nc-map-open');
   root.classList.remove('nc-mobile-map');
   clearHover();
   unlockPage();
   if(restore)window.scrollTo({top:savedListScroll,behavior:'instant'});
   syncHeader();
 }
 $('nc-toggle-label').textContent=open?'View List':'View Map';
 $('nc-toggle').setAttribute('aria-pressed',String(open));
 $('nc-map-pane').setAttribute('aria-hidden',String(isMobile()&&!open));
 if(open)$('nc-map-pane').setAttribute('role','dialog');else $('nc-map-pane').removeAttribute('role');
 if(open)$('nc-map-pane').setAttribute('aria-modal','true');else $('nc-map-pane').removeAttribute('aria-modal');
 list.toggleAttribute('inert',open);
 const toolbar=$('nc-toolbar');toolbar.toggleAttribute('inert',open);
 root.querySelector('.nc-heading').toggleAttribute('inert',open);
 if(open)$('nc-toggle').focus({preventScroll:true});
 else if(was&&restore)$('nc-toggle').focus({preventScroll:true});
 updateToggle();
}
/* v5: while the mobile bottom bar is shown, shorten the page viewport by the bar height so the
   bar sits in its own strip below the page and never covers card content. */
function syncMobileBar(){
 const btn=$('nc-toggle');
 const on=isMobile()&&!btn.hidden;
 const html=document.documentElement;
 if(on){
   const h=Math.ceil(btn.getBoundingClientRect().height)||52;
   html.style.setProperty('--nc-mobile-bar',h+'px');
 }
 const changed=html.classList.contains('bae-nc-mobile-bar')!==on;
 html.classList.toggle('bae-nc-mobile-bar',on);
 if(!on)html.style.removeProperty('--nc-mobile-bar');
 if(changed&&map&&mobileMapOpen)requestAnimationFrame(()=>{if(map)map.invalidateSize({pan:false});});
}
function updateToggle(){
 const btn=$('nc-toggle');
 if(!isMobile()){btn.hidden=true;syncMobileBar();return;}
 const r=$('communities').getBoundingClientRect();
 const within=r.top<innerHeight-80&&r.bottom>headerHeight()+100;
 btn.hidden=!(mobileMapOpen||within);
 syncMobileBar();
}

$('nc-toggle').addEventListener('click',()=>setMobileMap(!mobileMapOpen));
$('nc-mobile-filters').addEventListener('click',()=>{setMobileMap(false,false);scrollPageTo($('communities'),false);citySel.focus({preventScroll:true});});
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||!mobileMapOpen)return;
 if(document.querySelector('.modal.visible'))return;
 setMobileMap(false);
});

root.querySelectorAll('.nc-tabs .tab').forEach(t=>{
 t.addEventListener('click',()=>switchMarket(t.dataset.market));
 t.addEventListener('keydown',e=>{
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
     e.preventDefault();const next=market==='Austin'?'Dallas-Fort Worth':'Austin';switchMarket(next);
     root.querySelector('.nc-tabs [data-market="'+next+'"]').focus();
   }
 });
});
root.querySelectorAll('[data-mobile-market]').forEach(b=>b.addEventListener('click',()=>switchMarket(b.dataset.mobileMarket)));
[citySel,priceSel,builderSel].forEach(s=>s.addEventListener('change',applyFilters));
sortSel.addEventListener('change',()=>{limit=PAGE;renderList(true);});
function reset(){
 citySel.value='';priceSel.value='';builderSel.value='';sortSel.value='city';
 $('nc-search-move').checked=true;syncCheckboxes();applyFilters();
}
$('f-reset').addEventListener('click',reset);
function showAllArea(){
 runProgrammatic(fitAll);areaBounds=null;selected=null;limit=PAGE;lastSignature='';renderList(true);
}
$('nc-show-all').addEventListener('click',showAllArea);
$('nc-empty-action').addEventListener('click',()=>{if(filtered.length)showAllArea();else reset();});
function syncCheckboxes(){
 root.querySelectorAll('[data-mirror-search]').forEach(c=>c.checked=$('nc-search-move').checked);
 $('nc-search-area').hidden=$('nc-search-move').checked;
}
$('nc-search-move').addEventListener('change',()=>{
 syncCheckboxes();
 if($('nc-search-move').checked){if(map&&(!isMobile()||mobileMapOpen||areaBounds))applyArea();}
 else{areaBounds=null;renderList(true);}
 updateVisibility();
});
root.querySelectorAll('[data-mirror-search]').forEach(c=>c.addEventListener('change',()=>{
 $('nc-search-move').checked=c.checked;$('nc-search-move').dispatchEvent(new Event('change'));
}));
$('nc-search-area').addEventListener('click',()=>{
 $('nc-search-move').checked=true;syncCheckboxes();applyArea();updateVisibility();
});
$('show-more').addEventListener('click',()=>{
 const first=limit;limit+=PAGE;updateVisibility();
 const next=cardsEl.children[first];if(next)next.focus({preventScroll:true});
});
cardsEl.addEventListener('pointerover',e=>{
 if(e.pointerType!=='mouse'||isMobile())return;
 const c=e.target.closest('.card');if(!c)return;
 if(hovered!==c.dataset.key)hoverCommunity(c.dataset.key);
});
cardsEl.addEventListener('pointerout',e=>{
 if(isMobile()&&mobileMapOpen)return;
 const c=e.target.closest('.card');if(!c)return;
 if(!e.relatedTarget||!c.contains(e.relatedTarget))clearHover();
});
cardsEl.addEventListener('focusin',e=>{
 const c=e.target.closest('.card');
 if(c&&!isMobile()&&c.matches(':focus-visible'))hoverCommunity(c.dataset.key);
});
cardsEl.addEventListener('focusout',e=>{if(isMobile()&&mobileMapOpen)return;if(!e.relatedTarget||!cardsEl.contains(e.relatedTarget))clearHover();});
cardsEl.addEventListener('click',e=>{
 const link=e.target.closest('.show-map');
 if(link){e.preventDefault();showOnMap(link.dataset.community);return;}
});

// Keep the floating control clear of overlapping: Leaflet controls remain on the left/right.
let resizeTimer,frame=0,mapResizeTimer=null;
function refreshMapSize(){
 if(!map||(isMobile()&&!mobileMapOpen))return;
 runProgrammatic(()=>{
   map.invalidateSize({pan:false});
   if(!areaBounds&&!focusedPin)fitAll();
   spreadPins();
 });
}
function scheduleResize(){
 clearTimeout(resizeTimer);
 resizeTimer=setTimeout(()=>{
   syncHeader();
   if(!isMobile()&&mobileMapOpen)setMobileMap(false);
   if(!map&&!isMobile())updateMap();
   else refreshMapSize();
   if(isMobile()){
     $('nc-map-pane').setAttribute('aria-hidden',String(!mobileMapOpen));
   }else $('nc-map-pane').setAttribute('aria-hidden','false');
   updateToggle();
 },150);
}
window.addEventListener('scroll',()=>{
 if(frame)return;
 frame=requestAnimationFrame(()=>{
   frame=0;
   syncHeader();
   updateToggle();
 });
},{passive:true});
window.addEventListener('resize',()=>{syncHeader();scheduleResize();});
if(window.visualViewport)window.visualViewport.addEventListener('resize',()=>{if(syncHeader())scheduleResize();});

// Host wrappers in the directory section must not become scroll containers.
function prepareHost(){
 const section=root.closest('section');
 if(!section)return;
 section.setAttribute('data-bae-nc-section','1');
 for(let e=root.parentElement;e&&e!==section;e=e.parentElement)e.setAttribute('data-bae-nc-host','1');
}
prepareHost();

const observedHeader=header();
if(observedHeader){
 const changed=()=>{if(syncHeader())scheduleResize();};
 if(window.ResizeObserver)new ResizeObserver(changed).observe(observedHeader);
 new MutationObserver(()=>{
   syncHeader();
   [50,150,350,700].forEach(ms=>setTimeout(changed,ms));
 }).observe(observedHeader,{attributes:true,attributeFilter:['class','style']});
 ['transitionend','transitionrun','animationend'].forEach(t=>observedHeader.addEventListener(t,()=>{syncHeader();if(t!=='transitionrun')changed();}));
}
let lastFrameSize='';
if(window.ResizeObserver){
 new ResizeObserver(()=>{
   const f=$('community-map'),r=f.getBoundingClientRect();
   const size=Math.round(r.width)+'x'+Math.round(r.height);
   if(size===lastFrameSize)return;
   const first=!lastFrameSize;lastFrameSize=size;
   if(first||!map||!r.width||!r.height)return;
   clearTimeout(mapResizeTimer);
   mapResizeTimer=setTimeout(()=>{
     if(!map||(isMobile()&&!mobileMapOpen))return;
     // Keep any visitor-selected area when only the header or viewport changes size.
     runProgrammatic(()=>{
       map.invalidateSize({pan:false});
       if(!areaBounds&&!focusedPin)fitAll();else spreadPins();
     });
   },120);
 }).observe($('community-map'));
}

document.addEventListener('click',e=>{
 const a=e.target.closest&&e.target.closest('a[href]');
 if(!a)return;
 if(a.closest('#bae-nc-directory')&&a.getAttribute('href')==='#modal-global-contact-us'){
   e.preventDefault();
   if(window.lpUI&&typeof window.lpUI.showModal==='function')window.lpUI.showModal('modal-global-contact-us',{scrollLock:true});
   else window.location.href='https://baerealty.com/contact';
   return;
 }
 const community=/^#community-(\d+)$/.exec(a.getAttribute('href'));
 if(community&&DATA[Number(community[1])]){e.preventDefault();openCommunity(community[1]);}
});

window.addEventListener('pagehide',()=>{if(mobileMapOpen)setMobileMap(false);});
const mobileChange=()=>{
 if(!isMobile()&&mobileMapOpen)setMobileMap(false);
 syncHeader();scheduleResize();
};
if(mobileMQ.addEventListener)mobileMQ.addEventListener('change',mobileChange);
else if(mobileMQ.addListener)mobileMQ.addListener(mobileChange);

syncHeader();
root.querySelectorAll('.nc-tabs .tab').forEach(t=>t.tabIndex=t.dataset.market===market?0:-1);
$('tab-dfw').textContent=DATA.filter(r=>r.market==='Dallas-Fort Worth').length;
$('tab-austin').textContent=DATA.filter(r=>r.market==='Austin').length;
fillSelects();applyFilters();updateToggle();
$('nc-map-pane').setAttribute('aria-hidden',String(isMobile()));

window.addEventListener('hashchange',()=>{const m=/^#community-(\d+)$/.exec(location.hash);if(m)openCommunity(m[1]);});
if(/^#community-(\d+)$/.test(location.hash))openCommunity(location.hash.split('-')[1]);

root.__baeNcCloseMap=function(){if(mobileMapOpen)setMobileMap(false,false);};
root.__baeNcMapRefresh=function(){
 syncHeader();
 if(!map&&(!isMobile()||mobileMapOpen))updateMap();
};
root.__baeNcMapFailed=function(){leafletFailed=true;initMap();};

if(location.hash==='#communities'){
 [0,300,1000,2000].forEach(ms=>setTimeout(()=>{
   if(location.hash==='#communities'&&!initialHashCancelled)scrollPageTo($('communities'),false);
 },ms));
}
['wheel','touchstart','keydown','pointerdown'].forEach(t=>window.addEventListener(t,()=>{initialHashCancelled=true;},{passive:true,once:true}));
window.addEventListener('load',()=>{syncHeader();updateToggle();},{once:true});

  }

const DATA = [{"market": "Dallas-Fort Worth", "builder": "Toll Brothers", "community": "Prestwick Grove", "city": "Frisco", "isd": "Prosper ISD", "price_from": "$964,995", "price_from_usd": "964995", "sqft": "2,993-4,757", "beds": "4-6", "home_types": "Single-family homes", "incentive": "Up to $110,000 to use your way + free multi-panel sliding door + $10,000 in financing incentives", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Prestwick-Grove", "lat": 33.203087, "lng": -96.796196, "address": "15161 Orchard St, Frisco, TX 75033", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Prestwick-Grove (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Toll Brothers", "community": "Toll Brothers at Fields", "city": "Frisco", "isd": "Frisco ISD", "price_from": "$1,499,000", "price_from_usd": "1499000", "sqft": "3,892-4,659+", "beds": "", "home_types": "Single-family homes; Woodlands Collection on 60 ft home sites", "incentive": "Final close out: special limited-time pricing on decorated model and final homes", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Final close out", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Toll-Brothers-at-Fields", "lat": 33.193413, "lng": -96.854627, "address": "3814 Grapeseed Dr, Frisco, TX 75033", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Toll-Brothers-at-Fields (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Toll Brothers", "community": "Star Trail", "city": "Prosper", "isd": "Prosper ISD", "price_from": "$1,056,995", "price_from_usd": "1056995", "sqft": "3,244-4,940", "beds": "4-6", "home_types": "Single-family homes on 76 ft home sites", "incentive": "Up to $100,000 to use your way + $20,000 in financing incentives + included media room option", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Star-Trail", "lat": 33.245159, "lng": -96.830348, "address": "821 Koby Cir, Prosper, TX 75078", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Star-Trail (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Britton Homes (a Perry Homes company)", "community": "Star Trail 76'", "city": "Prosper", "isd": "Prosper ISD", "price_from": "From the $1.1Ms", "price_from_usd": "1100000", "sqft": "3,300-4,900", "beds": "4-5", "home_types": "Single-family homes", "incentive": "Rate reductions and special home pricing on select homes for a limited time", "incentive_end": "", "status": "New phase now selling", "source_url": "https://www.brittonhomestexas.com/new-homes/texas/dallas/star-trail/star-trail-76", "lat": 33.244741, "lng": -96.83038, "address": "841 Overlook Drive, Prosper, TX 75078", "location_source": "https://www.brittonhomestexas.com/new-homes/texas/dallas/star-trail/star-trail-76 (builder sales center directions link)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Shaddock Homes", "community": "Brookhollow West", "city": "Prosper", "isd": "Prosper ISD", "price_from": "$629,000", "price_from_usd": "629000", "sqft": "2,308-3,599", "beds": "3-5", "home_types": "Single-family homes on 50 ft homesites", "incentive": "Winter buydown starting at 3.99% rate year one", "incentive_end": "", "status": "Selling", "source_url": "https://www.shaddockhomes.com/communities/dallas-fort-worth/prosper/brookhollow-west", "lat": 33.224544, "lng": -96.76031, "address": "2961 Mockingbird Lane, Prosper, TX 75078", "location_source": "https://www.shaddockhomes.com/communities/dallas-fort-worth/prosper/brookhollow-west (builder community coordinates and address in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Highland Homes", "community": "Mustang Lakes", "city": "Celina", "isd": "Prosper ISD and Celina ISD", "price_from": "From the $590s", "price_from_usd": "590000", "sqft": "", "beds": "", "home_types": "Single-family homes on 60, 74 and 86 ft lots", "incentive": "\"$20K Goes A Long Way!\" promotion", "incentive_end": "", "status": "Selling", "source_url": "https://www.highlandhomes.com/dfw/celina/mustang-lakes", "lat": 33.28851, "lng": -96.744256, "address": "2937 Harkaway Court, Celina, TX 75009", "location_source": "https://www.highlandhomes.com/dfw/celina/mustang-lakes (builder-listed home within the community; Nominatim street-level geocode, street only)", "precision": "approximate"}, {"market": "Dallas-Fort Worth", "builder": "Highland Homes", "community": "Cambridge Crossing", "city": "Celina", "isd": "Celina ISD", "price_from": "From the $490s", "price_from_usd": "490000", "sqft": "", "beds": "", "home_types": "Single-family homes on 50, 60 and 74 ft lots, plus Artisan Series 74s", "incentive": "\"$20K Goes A Long Way!\" promotion", "incentive_end": "", "status": "Selling", "source_url": "https://www.highlandhomes.com/dfw/celina/cambridge-crossing", "lat": 33.291072, "lng": -96.828185, "address": "3024 Manchester Court, Celina, TX 75009", "location_source": "https://www.highlandhomes.com/dfw/celina/cambridge-crossing (builder-listed home within the community; Nominatim street-level geocode, street only)", "precision": "approximate"}, {"market": "Dallas-Fort Worth", "builder": "Coventry Homes", "community": "Cambridge Crossing (60')", "city": "Celina", "isd": "Celina ISD", "price_from": "$649,990", "price_from_usd": "649990", "sqft": "2,932-4,308", "beds": "4-5", "home_types": "Single-family homes", "incentive": "Interest rates starting at 2.99% (5.959% APR) when financing through Jet HomeLoans", "incentive_end": "", "status": "Selling (60'); 50' and 70' sections coming soon", "source_url": "https://www.coventryhomes.com/new-homes/tx/celina/cambridge-crossing/", "lat": 33.294916, "lng": -96.822389, "address": "2233 Pinner Court, Celina, TX 75009", "location_source": "https://www.coventryhomes.com/new-homes/tx/celina/cambridge-crossing/ (builder community coordinates and address in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Perry Homes", "community": "Mosaic 50'", "city": "Celina", "isd": "Prosper ISD", "price_from": "From the $570s", "price_from_usd": "570000", "sqft": "2,100-3,600", "beds": "4-5", "home_types": "Single-family homes", "incentive": "Rate reductions and special home pricing on select homes for a limited time", "incentive_end": "", "status": "Now open; Phase 2", "source_url": "https://www.perryhomes.com/new-homes/texas/dallas/mosaic/mosaic-50", "lat": 33.261595, "lng": -96.846946, "address": "3953 Linear Drive, Celina, TX 75078", "location_source": "https://www.perryhomes.com/new-homes/texas/dallas/mosaic/mosaic-50 (builder sales center address; geocoded with US Census Geocoder)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Drees Custom Homes", "community": "Ramble", "city": "Celina", "isd": "", "price_from": "$738,900", "price_from_usd": "738900", "sqft": "2,726-5,294", "beds": "", "home_types": "Single-family; 74' rear entry, 74' front entry and 84' product lines", "incentive": "Grand opening incentives available; Save Your Way, up to $50,000", "incentive_end": "", "status": "Selling; model open", "source_url": "https://www.dreeshomes.com/new-homes-dallas-ft-worth/celina-tx/ramble/", "lat": 33.338447, "lng": -96.74574, "address": "Ramble, Celina, TX 75078", "location_source": "https://www.dreeshomes.com/new-homes-dallas-ft-worth/celina-tx/ramble/ (builder community location map)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Toll Brothers", "community": "Toll Brothers at Aster Park", "city": "McKinney", "isd": "Prosper ISD", "price_from": "$699,995", "price_from_usd": "699995", "sqft": "3,008-4,991+", "beds": "4-5", "home_types": "Single-family; Select Collection (60' sites) and Executive Collection (70' sites)", "incentive": "5.99% (6.28% APR) with no-cost extended rate lock", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Toll-Brothers-at-Aster-Park", "lat": 33.264241, "lng": -96.709766, "address": "7151 Valderama Ct, McKinney, TX 75071", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Toll-Brothers-at-Aster-Park (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Taylor Morrison", "community": "Highland Lakes 50s", "city": "McKinney", "isd": "Prosper ISD", "price_from": "$542,990", "price_from_usd": "542990", "sqft": "2,033-3,652", "beds": "3-5", "home_types": "Single-family homes", "incentive": "Conventional 5/6 ARM starting at 3.875% (5.633% APR) for the first 5 years with Taylor Morrison Home Funding", "incentive_end": "", "status": "Now selling", "source_url": "https://www.taylormorrison.com/tx/dallas/mckinney/highland-lakes-50s", "lat": 33.248187, "lng": -96.701361, "address": "4017 Holbrook Way, McKinney, TX 75071", "location_source": "https://www.taylormorrison.com/tx/dallas/mckinney/highland-lakes-50s (builder community coordinates and address in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Toll Brothers", "community": "Wildflower Ranch", "city": "Fort Worth", "isd": "Northwest ISD", "price_from": "$399,995", "price_from_usd": "399995", "sqft": "1,992-3,655", "beds": "3-5", "home_types": "Single-family; Elite Collection (50' sites) and Select Collection (60' sites)", "incentive": "5.99% (6.28% APR) with no-cost extended rate lock", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Wildflower-Ranch", "lat": 33.050177, "lng": -97.340422, "address": "853 Ranchland Rd, Fort Worth, TX 76247", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Wildflower-Ranch (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Drees Custom Homes", "community": "Furst Ranch", "city": "Argyle", "isd": "", "price_from": "$933,900", "price_from_usd": "933900", "sqft": "3,281-4,745", "beds": "4-6", "home_types": "Single-family homes", "incentive": "Save Your Way, up to $50,000", "incentive_end": "", "status": "Selling; new model now open", "source_url": "https://www.dreeshomes.com/new-homes-dallas-ft-worth/argyle-tx/comm-furst-ranch/furst-ranch/", "lat": 33.076497, "lng": -97.186907, "address": "2012 Rangeland Way, Argyle, TX 76226", "location_source": "https://www.dreeshomes.com/new-homes-dallas-ft-worth/argyle-tx/comm-furst-ranch/furst-ranch/ (builder community location map)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "David Weekley Homes", "community": "Furst Ranch", "city": "Bartonville", "isd": "Argyle ISD", "price_from": "From the $674s", "price_from_usd": "674000", "sqft": "2,305-4,027", "beds": "3-5", "home_types": "Single-family homes on 50 ft homesites", "incentive": "7% of base price in flex dollars on select Dallas/Ft. Worth homes purchased July 1 to December 31, 2026", "incentive_end": "December 31, 2026", "status": "Now selling", "source_url": "https://www.davidweekleyhomes.com/new-homes/tx/dallas-ft-worth/bartonville/furst-ranch", "lat": 33.076088, "lng": -97.192778, "address": "2112 Rangeland Way, Bartonville, TX 76226", "location_source": "https://www.davidweekleyhomes.com/new-homes/tx/dallas-ft-worth/bartonville/furst-ranch (builder community address and map coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Tri Pointe Homes", "community": "Bridgewater Discovery 50s", "city": "Midlothian", "isd": "Waxahachie ISD", "price_from": "From the mid $300s", "price_from_usd": "350000", "sqft": "1,630-3,270", "beds": "3-5", "home_types": "Single-family homes on 50 ft homesites", "incentive": "Conventional and FHA 1-0 buydown, first-year rate as low as 3.990%; The Value of Now Sales Event in DFW (closing credit)", "incentive_end": "", "status": "Now selling", "source_url": "https://www.tripointehomes.com/tx/dallas-fort-worth/discovery-at-bridgewater", "lat": 32.456699, "lng": -96.934212, "address": "2410 Cascade Ct, Midlothian, TX 76065", "location_source": "https://www.tripointehomes.com/tx/dallas-fort-worth/discovery-at-bridgewater (builder community coordinates and address in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Pulte Homes", "community": "Overland Grove", "city": "Forney", "isd": "Forney ISD", "price_from": "$379,990", "price_from_usd": "379990", "sqft": "2,152-3,307", "beds": "3-5", "home_types": "Single-family homes", "incentive": "", "incentive_end": "", "status": "Selling", "source_url": "https://www.pulte.com/homes/texas/dallas/forney/overland-grove-211679", "lat": 32.718994, "lng": -96.480197, "address": "838 Earl Cove Drive, Forney, TX 75126", "location_source": "https://www.pulte.com/homes/texas/dallas/forney/overland-grove-211679 (builder community coordinates and address)", "precision": "exact"}, {"market": "Austin", "builder": "Toll Brothers", "community": "Travisso", "city": "Leander", "isd": "Leander ISD", "price_from": "$394,995", "price_from_usd": "394995", "sqft": "2,205-7,000+", "beds": "", "home_types": "Single-family; 5 collections on 60 to 100 ft home sites", "incentive": "5.99% (6.28% APR) with no-cost extended rate lock", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Travisso", "lat": 30.528912, "lng": -97.918393, "address": "4913 Olimpico Way, Leander, TX 78641", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Travisso (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "David Weekley Homes", "community": "Leander Estates", "city": "Leander", "isd": "Leander ISD", "price_from": "From the $800s", "price_from_usd": "800000", "sqft": "2,507-4,994", "beds": "3-5", "home_types": "Single-family ranch-style homes on one-acre homesites", "incentive": "", "incentive_end": "", "status": "Now selling", "source_url": "https://www.davidweekleyhomes.com/new-homes/tx/austin/leander/leander-estates", "lat": 30.599497, "lng": -97.914194, "address": "3085 Honeywood Drive, Leander, TX 78641", "location_source": "https://www.davidweekleyhomes.com/new-homes/tx/austin/leander/leander-estates (builder community address and map coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Highland Homes", "community": "Palmera Ridge", "city": "Leander", "isd": "Leander ISD", "price_from": "From the $740s", "price_from_usd": "740000", "sqft": "", "beds": "", "home_types": "Single-family homes on 60 and 70 ft lots", "incentive": "Rates as low as 5.25%", "incentive_end": "", "status": "Now selling", "source_url": "https://www.highlandhomes.com/austin/leander/palmera-ridge", "lat": 30.608317, "lng": -97.831873, "address": "Palmera Ridge, Leander, TX 78641", "location_source": "https://www.highlandhomes.com/austin/leander/palmera-ridge (builder Local Guidebook map link for the community)", "precision": "exact"}, {"market": "Austin", "builder": "David Weekley Homes", "community": "Wolf Ranch - West Bend", "city": "Georgetown", "isd": "Georgetown ISD", "price_from": "From the $649s", "price_from_usd": "649000", "sqft": "2,870-4,079", "beds": "4-5", "home_types": "Single-family homes on 60 ft homesites", "incentive": "", "incentive_end": "", "status": "Now selling", "source_url": "https://www.davidweekleyhomes.com/new-homes/tx/austin/georgetown/wolf-ranch", "lat": 30.625272, "lng": -97.724161, "address": "1805 Morning Mist Drive, Georgetown, TX 78628", "location_source": "https://www.davidweekleyhomes.com/new-homes/tx/austin/georgetown/wolf-ranch (builder community address and map coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Perry Homes", "community": "Wolf Ranch 51'", "city": "Georgetown", "isd": "Georgetown ISD", "price_from": "From the $620s", "price_from_usd": "620000", "sqft": "1,900-3,100", "beds": "3-5", "home_types": "Single-family homes", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/wolf-ranch/wolf-ranch-51", "lat": 30.638291, "lng": -97.704625, "address": "109 Blackberry Cove, Georgetown, TX 78628", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/wolf-ranch/wolf-ranch-51 (builder sales center directions link)", "precision": "exact"}, {"market": "Austin", "builder": "Taylor Morrison", "community": "Parkside on the River 50s", "city": "Georgetown", "isd": "", "price_from": "$541,903", "price_from_usd": "541903", "sqft": "2,575-2,895", "beds": "4-5", "home_types": "Single-family homes", "incentive": "Price reduced by $100,000 (from $641,903); conventional fixed rate with temporary buydown, 3.99% year 1 then 4.99% (5.07% APR), on select homes", "incentive_end": "", "status": "Final opportunity", "source_url": "https://www.taylormorrison.com/tx/austin/georgetown/parkside-on-the-river-50s", "lat": 30.601603, "lng": -97.755919, "address": "Georgetown, TX 78628", "location_source": "https://www.taylormorrison.com/tx/austin/georgetown/parkside-on-the-river-50s (builder community coordinates and address in structured data)", "precision": "exact"}, {"market": "Austin", "builder": "David Weekley Homes", "community": "Headwaters 50' - Executive Series", "city": "Dripping Springs", "isd": "Dripping Springs ISD", "price_from": "From the $622s", "price_from_usd": "622000", "sqft": "2,486-3,124", "beds": "4-5", "home_types": "Single-family homes on 50 ft homesites", "incentive": "", "incentive_end": "", "status": "Now selling", "source_url": "https://www.davidweekleyhomes.com/new-homes/tx/austin/dripping-springs/headwaters-50-executive-series", "lat": 30.200014, "lng": -98.048091, "address": "121 Dayridge Drive, Dripping Springs, TX 78620", "location_source": "https://www.davidweekleyhomes.com/new-homes/tx/austin/dripping-springs/headwaters-50-executive-series (builder community address and map coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Toll Brothers", "community": "Clara Vista at Waterridge", "city": "Kyle", "isd": "Hays ISD", "price_from": "$749,995", "price_from_usd": "749995", "sqft": "3,152-5,902+", "beds": "", "home_types": "Single-family; Brook and Spring Collections on 80 and 100 ft home sites", "incentive": "5.99% (6.28% APR) with no-cost extended rate lock", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Clara-Vista-at-Waterridge", "lat": 30.007273, "lng": -97.911818, "address": "134 Shiner Ave, Kyle, TX 78640", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Clara-Vista-at-Waterridge (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Toll Brothers", "community": "Toll Brothers at Furst Ranch - Grove Collection", "city": "Bartonville", "isd": "Argyle ISD", "price_from": "$851,995", "price_from_usd": "851995", "sqft": "3,000-5,000", "beds": "3-6", "home_types": "Single-family homes on 70 ft home sites", "incentive": "Up to $90,000 to use your way + free multi-panel sliding door + $10,000 in financing incentives", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Toll-Brothers-at-Furst-Ranch/Grove-Collection", "lat": 33.076127, "lng": -97.193806, "address": "2008 Rangeland Way, Bartonville, TX 76226", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Toll-Brothers-at-Furst-Ranch/Grove-Collection (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Bloomfield Homes", "community": "Painted Tree", "city": "McKinney", "isd": "McKinney ISD", "price_from": "$559,990", "price_from_usd": "559990", "sqft": "2,098-4,238", "beds": "3-6", "home_types": "Single-family homes; Signature Series", "incentive": "", "incentive_end": "", "status": "Selling", "source_url": "https://www.bloomfieldhomes.com/new-homes/tx/mckinney/painted-tree/", "lat": 33.232967, "lng": -96.667304, "address": "4005 Attwater Street, McKinney, TX 75071", "location_source": "https://www.bloomfieldhomes.com/new-homes/tx/mckinney/painted-tree/ (builder model address and community map coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Highland Homes", "community": "Pecan Square: 100ft. lots", "city": "Northlake", "isd": "Northwest ISD", "price_from": "$933,990", "price_from_usd": "933990", "sqft": "", "beds": "", "home_types": "Single-family homes on 100 ft lots", "incentive": "$20K Goes A Long Way! promotion", "incentive_end": "", "status": "Now selling", "source_url": "https://www.highlandhomes.com/dfw/northlake/pecan-square/100ft-lots/section", "lat": 33.09902, "lng": -97.253551, "address": "720 Redbrick Ln., Northlake, TX 76247", "location_source": "https://www.highlandhomes.com/dfw/northlake/pecan-square/100ft-lots/section (builder model address and directions link coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Highland Homes", "community": "Aster Park: 50ft. lots", "city": "McKinney", "isd": "Prosper ISD", "price_from": "$581,990", "price_from_usd": "581990", "sqft": "", "beds": "", "home_types": "Single-family homes on 50 ft lots", "incentive": "$20K Goes A Long Way! promotion", "incentive_end": "", "status": "New lots now available", "source_url": "https://www.highlandhomes.com/dfw/mckinney/aster-park/50ft-lots/section", "lat": 33.265088, "lng": -96.709899, "address": "7166 Valderama Ct, McKinney, TX 75071", "location_source": "https://www.highlandhomes.com/dfw/mckinney/aster-park/50ft-lots/section (builder model address and directions link coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Highland Homes", "community": "Treeline", "city": "Justin", "isd": "Northwest ISD", "price_from": "$407,990", "price_from_usd": "407990", "sqft": "", "beds": "", "home_types": "Single-family homes", "incentive": "$20K Goes A Long Way! promotion", "incentive_end": "", "status": "Selling", "source_url": "https://www.highlandhomes.com/dfw/justin/treeline", "lat": 33.08409, "lng": -97.332006, "address": "11713 Canopy Trail, Justin, TX 76247", "location_source": "https://www.highlandhomes.com/dfw/justin/treeline (builder model address and directions link coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Bloomfield Homes", "community": "Christie Ranch", "city": "Frisco", "isd": "Frisco ISD", "price_from": "$624,990", "price_from_usd": "624990", "sqft": "2,098-3,557", "beds": "3-6", "home_types": "Single-family homes; Classic Series", "incentive": "", "incentive_end": "", "status": "Selling", "source_url": "https://www.bloomfieldhomes.com/new-homes/tx/frisco/christie-ranch/", "lat": 33.187014, "lng": -96.865389, "address": "Christie Ranch, Frisco, TX 75033", "location_source": "https://www.bloomfieldhomes.com/new-homes/tx/frisco/christie-ranch/ (builder community map coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "First Texas Homes", "community": "Shady Valley Estates", "city": "Midlothian", "isd": "Midlothian ISD", "price_from": "From the $460,000's", "price_from_usd": "460000", "sqft": "2,508-4,378", "beds": "4-6", "home_types": "Single-family homes", "incentive": "Up to $15K Flex Cash; zero down available; rate buydown as low as 3.99% and no interest payments for 3 months on quick move-in homes only", "incentive_end": "", "status": "Selling", "source_url": "https://www.firsttexashomes.com/community/midlothian/16553/shady-valley-estates/", "lat": 32.461147, "lng": -96.965144, "address": "2009 Hidden Creek Drive, Midlothian, TX 76065", "location_source": "https://www.firsttexashomes.com/community/midlothian/16553/shady-valley-estates/ (builder sales center address and coordinates in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "American Legend Homes", "community": "Meraki", "city": "Forney", "isd": "Forney ISD", "price_from": "$423,990", "price_from_usd": "423990", "sqft": "2,168-3,500", "beds": "3-5", "home_types": "Single-family homes on 50 x 130 homesites", "incentive": "$40K to use your way for a limited time (buy a lower rate, apply to closing costs or use as a price reduction)", "incentive_end": "", "status": "Selling", "source_url": "https://www.amlegendhomes.com/communities/texas/forney/meraki", "lat": 32.801923, "lng": -96.385796, "address": "2015 Meraki Parkway, Forney, TX 75126", "location_source": "https://www.amlegendhomes.com/communities/texas/forney/meraki (builder sales center address and coordinates in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "David Weekley Homes", "community": "Northshore at Lakewood Village - Classic Series", "city": "Lakewood Village", "isd": "Little Elm ISD", "price_from": "From the $766s", "price_from_usd": "766000", "sqft": "3,001-4,365", "beds": "4-5", "home_types": "Single-family homes on 1/3-acre homesites", "incentive": "7% of base price in flex dollars on select Dallas/Ft. Worth homes purchased July 1 to December 31, 2026", "incentive_end": "December 31, 2026", "status": "Now selling", "source_url": "https://www.davidweekleyhomes.com/new-homes/tx/dallas-ft-worth/lakewood-village/northshore-at-lakewood-village-classic-series", "lat": 33.141902, "lng": -96.982106, "address": "2238 Village Trail, Lakewood Village, TX 75068", "location_source": "https://www.davidweekleyhomes.com/new-homes/tx/dallas-ft-worth/lakewood-village/northshore-at-lakewood-village-classic-series (builder community address and map coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Coventry Homes", "community": "Heath Golf and Yacht Club", "city": "Heath", "isd": "", "price_from": "$588,990", "price_from_usd": "588990", "sqft": "2,342-3,894", "beds": "4-5", "home_types": "Single-family homes", "incentive": "Interest rates starting at 2.99% (5.959% APR) when financing through Jet HomeLoans", "incentive_end": "", "status": "Selling", "source_url": "https://www.coventryhomes.com/new-homes/tx/heath/heath-golf-and-yacht-club/", "lat": 32.821953, "lng": -96.47354, "address": "2007 Trophy Drive, Heath, TX 75032", "location_source": "https://www.coventryhomes.com/new-homes/tx/heath/heath-golf-and-yacht-club/ (builder sales office address and community map coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "David Weekley Homes", "community": "Pecan Square - Gardens", "city": "Northlake", "isd": "Northwest ISD", "price_from": "From the $495s", "price_from_usd": "495000", "sqft": "2,063-3,426", "beds": "3-5", "home_types": "Single-family homes on 50 ft homesites", "incentive": "7% of base price in flex dollars on select Dallas/Ft. Worth homes purchased July 1 to December 31, 2026", "incentive_end": "December 31, 2026", "status": "Now selling", "source_url": "https://www.davidweekleyhomes.com/new-homes/tx/dallas-ft-worth/northlake/pecan-square", "lat": 33.100561, "lng": -97.250064, "address": "701 Redbrick Lane, Northlake, TX 76247", "location_source": "https://www.davidweekleyhomes.com/new-homes/tx/dallas-ft-worth/northlake/pecan-square (builder community address and coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Kindred Homes", "community": "Berkshire Estates", "city": "Mesquite", "isd": "Forney ISD and Crandall ISD", "price_from": "$585,000", "price_from_usd": "585000", "sqft": "3,025-4,151", "beds": "3-6", "home_types": "Single-family homes on one-acre homesites", "incentive": "End of year savings: 3% toward closing costs, up to $25,000, plus 1% interest rate reduction", "incentive_end": "", "status": "Selling", "source_url": "https://www.kindredhomes.com/new-homes/texas/dallas-fort-worth/mesquite/berkshire-estates", "lat": 32.681618, "lng": -96.421193, "address": "6708 Bassett Lane, Mesquite, TX 75126", "location_source": "https://www.kindredhomes.com/new-homes/texas/dallas-fort-worth/mesquite/berkshire-estates (builder sales office address; US Census geocoder)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "American Legend Homes", "community": "Ten Mile Creek", "city": "Celina", "isd": "Celina ISD", "price_from": "$495,990", "price_from_usd": "495990", "sqft": "2,000-4,000", "beds": "3-5", "home_types": "Single-family homes on 55 ft and 60 ft homesites", "incentive": "", "incentive_end": "", "status": "Selling", "source_url": "https://www.amlegendhomes.com/communities/texas/celina/ten-mile-creek", "lat": 33.295889, "lng": -96.744564, "address": "2101 Baxter Road, Celina, TX 75009", "location_source": "https://www.amlegendhomes.com/communities/texas/celina/ten-mile-creek (builder sales center address and coordinates in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Pulte Homes", "community": "Highland Lakes", "city": "McKinney", "isd": "Prosper ISD", "price_from": "$504,990", "price_from_usd": "504990", "sqft": "1,815-3,566", "beds": "3-5", "home_types": "Single-family; Signature Series and Terrace Series", "incentive": "", "incentive_end": "", "status": "Selling", "source_url": "https://www.pulte.com/homes/texas/dallas/mckinney/highland-lakes-211120", "lat": 33.24873, "lng": -96.70066, "address": "4016 Holbrook Way, McKinney, TX 75071", "location_source": "https://www.pulte.com/homes/texas/dallas/mckinney/highland-lakes-211120 (builder address in structured data; Nominatim street-level geocode, street only)", "precision": "approximate"}, {"market": "Dallas-Fort Worth", "builder": "Grand Homes", "community": "Monterra", "city": "Fate", "isd": "Rockwall ISD", "price_from": "From $440K", "price_from_usd": "440000", "sqft": "1,956-4,787", "beds": "3-6", "home_types": "Custom single-family homes", "incentive": "Enjoy $25,000 in elevation upgrades", "incentive_end": "", "status": "Now selling", "source_url": "https://www.grandhomes.com/new-home-communities/monterra/", "lat": 32.948621, "lng": -96.402504, "address": "1026 Monterra Way, Fate, TX 75087", "location_source": "https://www.grandhomes.com/new-home-communities/monterra/ (builder community address; US Census geocoder)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Perry Homes", "community": "Meraki 50'", "city": "Forney", "isd": "Forney ISD", "price_from": "From the $540s", "price_from_usd": "540000", "sqft": "2,200-3,600", "beds": "3-5", "home_types": "Single-family homes on 50 ft lots", "incentive": "Best incentives of the year! Rate reductions and special home pricing on select homes for a limited time", "incentive_end": "", "status": "Now open", "source_url": "https://www.perryhomes.com/new-homes/texas/dallas/meraki/meraki-50", "lat": 32.798087, "lng": -96.385904, "address": "2013 Meraki Parkway, Forney, TX 75126", "location_source": "https://www.perryhomes.com/new-homes/texas/dallas/meraki/meraki-50 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Perry Homes", "community": "Terraces 62'", "city": "Rockwall", "isd": "Rockwall ISD", "price_from": "From the $590s", "price_from_usd": "590000", "sqft": "2,600-4,000", "beds": "4-5", "home_types": "Single-family homes on 62 ft lots", "incentive": "Best incentives of the year! Rate reductions and special home pricing on select homes for a limited time", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/dallas/terraces/terraces-62", "lat": 32.937986, "lng": -96.435267, "address": "913 Canyon Drive, Rockwall, TX 75087", "location_source": "https://www.perryhomes.com/new-homes/texas/dallas/terraces/terraces-62 (builder sales center address; Nominatim geocode of the address)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Landon Homes", "community": "Fields East Village Townhomes", "city": "Frisco", "isd": "Frisco ISD", "price_from": "From the mid $500s", "price_from_usd": "550000", "sqft": "1,963-2,086", "beds": "3", "home_types": "Townhomes on 30 ft homesites", "incentive": "", "incentive_end": "", "status": "Selling", "source_url": "https://landonhomes.com/new-home-communities/east-village-towne-series/", "lat": 33.197747, "lng": -96.822085, "address": "7322 Lathrop Lane, Frisco, TX 75033", "location_source": "https://landonhomes.com/new-home-communities/east-village-towne-series/ (builder model address; Nominatim street-level geocode, street only)", "precision": "approximate"}, {"market": "Dallas-Fort Worth", "builder": "David Weekley Homes", "community": "Northshore at Lakewood Village - Garden Series", "city": "Lakewood Village", "isd": "Little Elm ISD", "price_from": "From the $579s", "price_from_usd": "579000", "sqft": "2,501-4,667", "beds": "4-5", "home_types": "Single-family homes on oversized homesites", "incentive": "7% of base price in flex dollars on select Dallas/Ft. Worth homes purchased July 1 to December 31, 2026", "incentive_end": "December 31, 2026", "status": "Now selling", "source_url": "https://www.davidweekleyhomes.com/new-homes/tx/dallas-ft-worth/lakewood-village/northshore-at-lakewood-village-garden-series", "lat": 33.141902, "lng": -96.982106, "address": "2238 Village Trail, Lakewood Village, TX 75068", "location_source": "https://www.davidweekleyhomes.com/new-homes/tx/dallas-ft-worth/lakewood-village/northshore-at-lakewood-village-garden-series (builder community address and map coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "First Texas Homes", "community": "Pecan Hill", "city": "McKinney", "isd": "McKinney ISD", "price_from": "From the $560,000's", "price_from_usd": "560000", "sqft": "2,122-3,744", "beds": "4-5", "home_types": "Single-family homes", "incentive": "Up to $15K Flex Cash", "incentive_end": "", "status": "Selling", "source_url": "https://www.firsttexashomes.com/community/mckinney/16559/pecan-hill/", "lat": 33.207207, "lng": -96.680007, "address": "1108 Midnight Trl, McKinney, TX 75071", "location_source": "https://www.firsttexashomes.com/community/mckinney/16559/pecan-hill/ (builder sales center address and coordinates in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Taylor Morrison", "community": "The Ridge at Northlake 50s", "city": "Northlake", "isd": "Argyle ISD", "price_from": "$512,990", "price_from_usd": "512990", "sqft": "2,279-3,652", "beds": "4-5", "home_types": "Single-family homes", "incentive": "Conventional 5/6 ARM starting at 3.875% (5.633% APR) for the first 5 years with Taylor Morrison Home Funding", "incentive_end": "", "status": "Now selling", "source_url": "https://www.taylormorrison.com/tx/dallas/northlake/the-ridge-at-northlake-50", "lat": 33.128724, "lng": -97.227491, "address": "1100 Tupelo Landing, Northlake, TX 76226", "location_source": "https://www.taylormorrison.com/tx/dallas/northlake/the-ridge-at-northlake-50 (builder sales center address and community coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "First Texas Homes", "community": "Edgewood Creek", "city": "Celina", "isd": "Prosper ISD", "price_from": "From the $450,000's", "price_from_usd": "450000", "sqft": "2,122-3,744", "beds": "4-5", "home_types": "Single-family homes", "incentive": "Up to $15K Flex Cash; 5.49% fixed rate on quick move-in homes only", "incentive_end": "", "status": "Selling", "source_url": "https://www.firsttexashomes.com/community/celina/16535/edgewood-creek/", "lat": 33.280733, "lng": -96.887898, "address": "3336 Edgewood Creek Boulevard, Celina, TX 75009", "location_source": "https://www.firsttexashomes.com/community/celina/16535/edgewood-creek/ (builder sales center address and coordinates in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Centre Living Homes", "community": "Newman Village Townhomes", "city": "Frisco", "isd": "Frisco ISD", "price_from": "$634,900", "price_from_usd": "634900", "sqft": "2,292-2,629", "beds": "3-4", "home_types": "Townhomes", "incentive": "3.99% interest rate special or $40,000 Your Way incentive on the last 2 homes", "incentive_end": "", "status": "Community close out; 2 homes remaining", "source_url": "https://centrelivinghomes.com/new-homes/tx/frisco/newman-village-townhomes/10180/", "lat": 33.176112, "lng": -96.850015, "address": "11811 Brubaker Drive, Frisco, TX 75033", "location_source": "https://centrelivinghomes.com/new-homes/tx/frisco/newman-village-townhomes/10180/ (builder community address and map coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "American Legend Homes", "community": "Ramble", "city": "Celina", "isd": "Celina ISD", "price_from": "$404,990", "price_from_usd": "404990", "sqft": "1,619-4,400", "beds": "3-5", "home_types": "Single-family homes on 40 ft and 60 ft homesites", "incentive": "$30K Flex Cash on select inventory and 1st year HOA dues", "incentive_end": "", "status": "Selling", "source_url": "https://www.amlegendhomes.com/communities/texas/celina/ramble", "lat": 33.34962, "lng": -96.768672, "address": "1416 Frontcountry Lane, Celina, TX 75009", "location_source": "https://www.amlegendhomes.com/communities/texas/celina/ramble (builder sales center address and coordinates in structured data)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Perry Homes", "community": "Cambridge Crossing 50'", "city": "Celina", "isd": "Celina ISD", "price_from": "From the $590s", "price_from_usd": "590000", "sqft": "2,200-3,700", "beds": "3-5", "home_types": "Single-family homes on 50 ft lots", "incentive": "Best incentives of the year! Rate reductions and special home pricing on select homes for a limited time", "incentive_end": "", "status": "New phase now open", "source_url": "https://www.perryhomes.com/new-homes/texas/dallas/cambridge-crossing/cambridge-crossing-50", "lat": 33.296023, "lng": -96.821637, "address": "2209 Pinner Court, Celina, TX 75009", "location_source": "https://www.perryhomes.com/new-homes/texas/dallas/cambridge-crossing/cambridge-crossing-50 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Drees Custom Homes", "community": "McCreary Meadows", "city": "Parker", "isd": "", "price_from": "$1,305,900", "price_from_usd": "1305900", "sqft": "3,497-5,947", "beds": "4-5", "home_types": "Single-family homes on 1 to 2 acre homesites", "incentive": "Save Your Way, up to $50,000", "incentive_end": "", "status": "Selling", "source_url": "https://www.dreeshomes.com/new-homes-dallas-ft-worth/parker/comm-mccreary-meadows/mccreary-estates/", "lat": 33.051425, "lng": -96.590528, "address": "7203 Leslie Lane, Parker, TX 75098", "location_source": "https://www.dreeshomes.com/new-homes-dallas-ft-worth/parker/comm-mccreary-meadows/mccreary-estates/ (builder community location address and map coordinates)", "precision": "exact"}, {"market": "Dallas-Fort Worth", "builder": "Grand Homes", "community": "Somercrest", "city": "Midlothian", "isd": "Midlothian ISD", "price_from": "From $669K", "price_from_usd": "669000", "sqft": "3,659-4,244", "beds": "4-5", "home_types": "Custom single-family homes", "incentive": "", "incentive_end": "", "status": "Now selling", "source_url": "https://www.grandhomes.com/new-home-communities/somercrest/", "lat": 32.454708, "lng": -96.966044, "address": "2406 Shane Dr, Midlothian, TX 76065", "location_source": "https://www.grandhomes.com/new-home-communities/somercrest/ (builder community address; US Census geocoder)", "precision": "exact"}, {"market": "Austin", "builder": "Highland Homes", "community": "East View Farms: 62ft. lots", "city": "Georgetown", "isd": "Georgetown ISD", "price_from": "$469,990", "price_from_usd": "469990", "sqft": "", "beds": "", "home_types": "Single-family homes on 62 ft lots", "incentive": "$30K Your Way on new builds; grand opening special", "incentive_end": "", "status": "Selling", "source_url": "https://www.highlandhomes.com/austin/georgetown/east-view-farms/62ft-lots/section", "lat": 30.640439, "lng": -97.624543, "address": "200 San Angelo, Georgetown, TX 78626", "location_source": "https://www.highlandhomes.com/austin/georgetown/east-view-farms/62ft-lots/section (builder model address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Drees Custom Homes", "community": "Rough Hollow The District", "city": "Lakeway", "isd": "Lake Travis ISD", "price_from": "$669,900", "price_from_usd": "669900", "sqft": "2,089-2,817", "beds": "3-4", "home_types": "Single-family homes", "incentive": "Save 50% on home upgrades: half off up to $100,000 in Drees design upgrades", "incentive_end": "", "status": "Selling", "source_url": "https://www.dreeshomes.com/new-homes-austin/lakeway-tx/rough-hollow/rough-hollow-the-district/", "lat": 30.348604, "lng": -98.010471, "address": "102 Pennybacker Ln, Lakeway, TX 78738", "location_source": "https://www.dreeshomes.com/new-homes-austin/lakeway-tx/rough-hollow/rough-hollow-the-district/ (builder community location address and map coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "DRB Homes", "community": "Hawkes Landing", "city": "Leander", "isd": "", "price_from": "$499,990", "price_from_usd": "499990", "sqft": "2,560-4,364", "beds": "3-6", "home_types": "Single-family homes", "incentive": "6% in Flex Cash or lower rates on select quick move-in homes", "incentive_end": "", "status": "Selling", "source_url": "https://www.drbhomes.com/drbhomes/find-your-home/communities/texas/austin/hawkes-landing/overview", "lat": 30.581229, "lng": -97.888249, "address": "321 Sterling Ridge Drive, Leander, TX 78641", "location_source": "https://www.drbhomes.com/drbhomes/find-your-home/communities/texas/austin/hawkes-landing/overview (builder sales office address and map coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Flintrock Builders", "community": "Daniels Mountain", "city": "Georgetown", "isd": "Florence ISD", "price_from": "From $720K", "price_from_usd": "720000", "sqft": "2,386-3,342", "beds": "4-5", "home_types": "Single-family homes; Legacy II collection", "incentive": "", "incentive_end": "", "status": "Selling", "source_url": "https://flintrockbuilders.com/communities/daniels-mountain/", "lat": 30.75027, "lng": -97.85381, "address": "200 Saddle Springs Drive, Georgetown, TX 78633", "location_source": "https://flintrockbuilders.com/communities/daniels-mountain/ (builder community address and map coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Perry Homes", "community": "6 Creeks 60'", "city": "Kyle", "isd": "Hays CISD", "price_from": "From the $690s", "price_from_usd": "690000", "sqft": "2,700-4,100", "beds": "4-5", "home_types": "Single-family homes on 60 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/6-creeks/6-creeks-60", "lat": 30.013018, "lng": -97.903828, "address": "324 Vale Run, Kyle, TX 78640", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/6-creeks/6-creeks-60 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Pulte Homes", "community": "Wolf Ranch", "city": "Georgetown", "isd": "", "price_from": "$417,990", "price_from_usd": "417990", "sqft": "1,619-2,466", "beds": "3-4", "home_types": "Single-family homes; Signature Series", "incentive": "12 Days of Savings: choose $6,000 toward furnishing your new Pulte home or a year of groceries", "incentive_end": "", "status": "Selling", "source_url": "https://www.pulte.com/homes/texas/austin/georgetown/wolf-ranch-211180", "lat": 30.624084, "lng": -97.723341, "address": "1700 Morning Mist Drive, Georgetown, TX 78628", "location_source": "https://www.pulte.com/homes/texas/austin/georgetown/wolf-ranch-211180 (builder address in structured data; Nominatim street-level geocode, street only)", "precision": "approximate"}, {"market": "Austin", "builder": "Drees Custom Homes", "community": "Wolf Ranch West Bend - 60'", "city": "Georgetown", "isd": "", "price_from": "$715,900", "price_from_usd": "715900", "sqft": "2,753-4,215", "beds": "4-6", "home_types": "Single-family homes on 60 ft homesites", "incentive": "Save 50% on home upgrades: half off up to $100,000 in Drees design upgrades", "incentive_end": "", "status": "Selling", "source_url": "https://www.dreeshomes.com/new-homes-austin/georgetown-tx/wolf-ranch/wolf-ranch/", "lat": 30.622571, "lng": -97.726849, "address": "1800 Morning Mist Drive, Georgetown, TX 78628", "location_source": "https://www.dreeshomes.com/new-homes-austin/georgetown-tx/wolf-ranch/wolf-ranch/ (builder community location address and map coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Milestone Community Builders", "community": "Foxfield", "city": "Austin", "isd": "", "price_from": "$849,990", "price_from_usd": "849990", "sqft": "1,800-2,865", "beds": "2-5", "home_types": "Single-family homes", "incentive": "Select move-in ready homes qualify for rates as low as 4.5% adjustable (5.527% APR) or a 4.99% 30-year fixed rate (5.116% APR) on eligible homes that close by December 31, 2026", "incentive_end": "December 31, 2026 (closing deadline)", "status": "Selling", "source_url": "https://www.mymilestone.com/north-austin/foxfield/overview", "lat": 30.40715, "lng": -97.688898, "address": "12110 Cearley Drive, Austin, TX 78758", "location_source": "https://www.mymilestone.com/north-austin/foxfield/overview (builder sales office address and coordinates in structured data)", "precision": "exact"}, {"market": "Austin", "builder": "Toll Brothers", "community": "Santa Rita Ranch - Eldorado - Sierra Collection", "city": "Liberty Hill", "isd": "Liberty Hill ISD", "price_from": "$524,995", "price_from_usd": "524995", "sqft": "2,750-4,000", "beds": "3-4", "home_types": "Single-family homes on 60 ft homesites", "incentive": "$30,000 to use your way + special financing incentives on select homes", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling; new homesites just released", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Santa-Rita-Ranch/Eldorado-Sierra-Collection", "lat": 30.66448, "lng": -97.836401, "address": "136 Modello Way, Liberty Hill, TX 78642", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Santa-Rita-Ranch/Eldorado-Sierra-Collection (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Perry Homes", "community": "Eldorado at Santa Rita Ranch 50'", "city": "Liberty Hill", "isd": "Liberty Hill ISD", "price_from": "From the $560s", "price_from_usd": "560000", "sqft": "2,100-3,600", "beds": "3-5", "home_types": "Single-family homes on 50 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/santa-rita-ranch-eldorado/eldorado-at-santa-rita-ranch-50", "lat": 30.664441, "lng": -97.837274, "address": "121 Modello Way, Liberty Hill, TX 78642", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/santa-rita-ranch-eldorado/eldorado-at-santa-rita-ranch-50 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Highland Homes", "community": "Parkside On The River: 50ft. lots", "city": "Georgetown", "isd": "Leander ISD", "price_from": "$579,990", "price_from_usd": "579990", "sqft": "", "beds": "", "home_types": "Single-family homes on 50 ft lots", "incentive": "Rates as low as 5.25%", "incentive_end": "", "status": "Selling", "source_url": "https://www.highlandhomes.com/austin/georgetown/parkside-on-the-river/50ft-lots/section", "lat": 30.600402, "lng": -97.770996, "address": "204 Shady Spring Trail, Georgetown, TX 78628", "location_source": "https://www.highlandhomes.com/austin/georgetown/parkside-on-the-river/50ft-lots/section (builder model address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Perry Homes", "community": "The Colony 45'", "city": "Bastrop", "isd": "Bastrop ISD", "price_from": "From the $450s", "price_from_usd": "450000", "sqft": "1,900-2,800", "beds": "3-4", "home_types": "Single-family homes on 45 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/the-colony/the-colony-45", "lat": 30.125927, "lng": -97.406617, "address": "178 Pinyon Pine Drive, Bastrop, TX 78602", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/the-colony/the-colony-45 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Chesmar Homes", "community": "Feathergrass", "city": "Florence", "isd": "Georgetown ISD", "price_from": "$899,990", "price_from_usd": "899990", "sqft": "3,159-4,345", "beds": "3-5", "home_types": "Single-family semi-custom homes on acreage homesites", "incentive": "", "incentive_end": "", "status": "Selling", "source_url": "https://www.chesmar.com/texas/austin-new-homes/florence/feathergrass/", "lat": 30.760005, "lng": -97.785473, "address": "1301 Paxton Lane, Florence, TX 76527", "location_source": "https://www.chesmar.com/texas/austin-new-homes/florence/feathergrass/ (builder address and map coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Tri Pointe Homes", "community": "Arbor Collection at Wolf Ranch", "city": "Georgetown", "isd": "Georgetown ISD", "price_from": "From the mid $400s", "price_from_usd": "450000", "sqft": "1,903-2,898", "beds": "3-5", "home_types": "Single-family homes", "incentive": "First-year rates as low as 3.99% (5.827% APR) on select homes in the Austin area", "incentive_end": "", "status": "Now selling", "source_url": "https://www.tripointehomes.com/tx/austin/arbor-collection-at-wolf-ranch", "lat": 30.625861, "lng": -97.723981, "address": "1708 Morning Mist Drive, Georgetown, TX 78628", "location_source": "https://www.tripointehomes.com/tx/austin/arbor-collection-at-wolf-ranch (builder community address and coordinates in structured data)", "precision": "exact"}, {"market": "Austin", "builder": "Pulte Homes", "community": "Crescent Bluff", "city": "Georgetown", "isd": "", "price_from": "$428,990", "price_from_usd": "428990", "sqft": "1,954-3,284", "beds": "3-5", "home_types": "Single-family; Classic, Preserve and Estates Series", "incentive": "12 Days of Savings: choose $6,000 toward furnishing your new Pulte home or a year of groceries", "incentive_end": "", "status": "Selling; new model now open", "source_url": "https://www.pulte.com/homes/texas/austin/georgetown/crescent-bluff-210954", "lat": 30.627384, "lng": -97.76282, "address": "101 Elm View Drive, Georgetown, TX 78628", "location_source": "https://www.pulte.com/homes/texas/austin/georgetown/crescent-bluff-210954 (builder address in structured data; US Census geocoder)", "precision": "exact"}, {"market": "Austin", "builder": "Perry Homes", "community": "Parkside on the River 45'", "city": "Georgetown", "isd": "Georgetown ISD", "price_from": "From the $550s", "price_from_usd": "550000", "sqft": "1,900-2,800", "beds": "3-4", "home_types": "Single-family homes on 45 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Now open", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/parkside-on-the-river/parkside-on-the-river-45", "lat": 30.601209, "lng": -97.771178, "address": "220 Shady Spring Trail, Georgetown, TX 78628", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/parkside-on-the-river/parkside-on-the-river-45 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Toll Brothers", "community": "Regency at Santa Rita Ranch - Orchard Collection", "city": "Liberty Hill", "isd": "", "price_from": "$592,995", "price_from_usd": "592995", "sqft": "2,500-3,750", "beds": "3-4", "home_types": "Single-family homes on 70 ft homesites; 55+ active-adult community", "incentive": "$35,000 to use your way + special financing incentives on select homes", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Regency-at-Santa-Rita-Ranch/Orchard-Collection", "lat": 30.680023, "lng": -97.837086, "address": "220 Flower Valley Pkwy, Liberty Hill, TX 78642", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Regency-at-Santa-Rita-Ranch/Orchard-Collection (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Highland Homes", "community": "Parkside On The River: 60ft. lots", "city": "Georgetown", "isd": "Georgetown ISD and Leander ISD", "price_from": "$699,990", "price_from_usd": "699990", "sqft": "", "beds": "", "home_types": "Single-family homes on 60 ft lots", "incentive": "Rates as low as 5.25%", "incentive_end": "", "status": "Selling", "source_url": "https://www.highlandhomes.com/austin/georgetown/parkside-on-the-river/60ft-lots/section", "lat": 30.600402, "lng": -97.770996, "address": "200 Shady Spring Trail, Georgetown, TX 78628", "location_source": "https://www.highlandhomes.com/austin/georgetown/parkside-on-the-river/60ft-lots/section (builder model address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Chesmar Homes", "community": "Parkside on the River", "city": "Georgetown", "isd": "Georgetown ISD", "price_from": "$499,990", "price_from_usd": "499990", "sqft": "2,078-2,817", "beds": "3-4", "home_types": "Single-family homes", "incentive": "", "incentive_end": "", "status": "Now selling", "source_url": "https://www.chesmar.com/texas/austin-new-homes/georgetown/parkside-on-the-river/", "lat": 30.600076, "lng": -97.772986, "address": "1002 Texas Ash Lane, Georgetown, TX 78628", "location_source": "https://www.chesmar.com/texas/austin-new-homes/georgetown/parkside-on-the-river/ (builder address and coordinates in structured data)", "precision": "exact"}, {"market": "Austin", "builder": "Perry Homes", "community": "Parkside on the River West 50'", "city": "Georgetown", "isd": "Leander ISD", "price_from": "From the $640s", "price_from_usd": "640000", "sqft": "2,100-3,000", "beds": "3-4", "home_types": "Single-family homes on 50 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/parkside-on-the-river-west/parkside-on-the-river-west-50", "lat": 30.601209, "lng": -97.771178, "address": "220 Shady Spring Trail, Georgetown, TX 78628", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/parkside-on-the-river-west/parkside-on-the-river-west-50 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Perry Homes", "community": "6 Creeks 45'", "city": "Kyle", "isd": "Hays CISD", "price_from": "From the $470s", "price_from_usd": "470000", "sqft": "1,900-2,800", "beds": "3-4", "home_types": "Single-family homes on 45 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/6-creeks/6-creeks-45", "lat": 29.992244, "lng": -97.800509, "address": "120 High Rock Pass, Kyle, TX 78640", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/6-creeks/6-creeks-45 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Perry Homes", "community": "Parkside Peninsula 50'", "city": "Georgetown", "isd": "Leander ISD", "price_from": "From the $680s", "price_from_usd": "680000", "sqft": "2,200-3,000", "beds": "3-4", "home_types": "Single-family homes on 50 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Now open", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/parkside-peninsula/parkside-peninsula-50", "lat": 30.59338, "lng": -97.776169, "address": "5615 Kyle Joseph Drive, Georgetown, TX 78628", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/parkside-peninsula/parkside-peninsula-50 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Tri Pointe Homes", "community": "Park Collection at Heritage", "city": "Dripping Springs", "isd": "Dripping Springs ISD", "price_from": "From the low $500s", "price_from_usd": "500000", "sqft": "1,838-2,975", "beds": "3-4", "home_types": "Single-family homes", "incentive": "First-year rates as low as 3.99% (5.827% APR) on select homes in the Austin area", "incentive_end": "", "status": "Now selling; final opportunities, only a few homes left", "source_url": "https://www.tripointehomes.com/tx/austin/park-collection-at-heritage", "lat": 30.202485, "lng": -98.09003, "address": "1385 Roger Hanks Parkway, Dripping Springs, TX 78620", "location_source": "https://www.tripointehomes.com/tx/austin/park-collection-at-heritage (builder community address and coordinates in structured data)", "precision": "exact"}, {"market": "Austin", "builder": "Highland Homes", "community": "6 Creeks at Waterridge: 60ft. lots", "city": "Kyle", "isd": "Hays CISD", "price_from": "$524,990", "price_from_usd": "524990", "sqft": "", "beds": "", "home_types": "Single-family homes on 60 ft lots", "incentive": "Rates as low as 5.25%", "incentive_end": "", "status": "Selling", "source_url": "https://www.highlandhomes.com/austin/kyle/6-creeks-at-waterridge/60ft-lots/section", "lat": 30.012552, "lng": -97.903676, "address": "325 Vale Run, Kyle, TX 78640", "location_source": "https://www.highlandhomes.com/austin/kyle/6-creeks-at-waterridge/60ft-lots/section (builder model address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Toll Brothers", "community": "Wildspring - Grove Collection", "city": "Leander", "isd": "Leander ISD", "price_from": "$778,995", "price_from_usd": "778995", "sqft": "3,000-4,750", "beds": "3-6", "home_types": "Single-family homes", "incentive": "$60,000 to use your way + special financing incentives on select homes", "incentive_end": "Dec 5, 2026 – Jan 3, 2027", "status": "Selling", "source_url": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Wildspring/Grove-Collection", "lat": 30.579646, "lng": -97.790646, "address": "3617 Desert Marigold Dr, Leander, TX 78641", "location_source": "https://www.tollbrothers.com/luxury-homes-for-sale/Texas/Wildspring/Grove-Collection (builder sales center address and coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Perry Homes", "community": "Lariat 60'", "city": "Liberty Hill", "isd": "Liberty Hill ISD", "price_from": "From the $580s", "price_from_usd": "580000", "sqft": "2,400-4,100", "beds": "4-5", "home_types": "Single-family homes on 60 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/lariat/lariat-60", "lat": 30.708663, "lng": -97.898753, "address": "105 Green Brush Drive, Liberty Hill, TX 78642", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/lariat/lariat-60 (builder sales center address; Nominatim street-level geocode, street only)", "precision": "approximate"}, {"market": "Austin", "builder": "Perry Homes", "community": "Santa Rita Ranch 45'", "city": "Liberty Hill", "isd": "Georgetown ISD and Liberty Hill ISD", "price_from": "From the $520s", "price_from_usd": "520000", "sqft": "1,900-2,800", "beds": "3-4", "home_types": "Single-family homes on 45 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/santa-rita-ranch-tierra-rosa/santa-rita-ranch-45", "lat": 30.665258, "lng": -97.837563, "address": "108 Villoria Cove, Liberty Hill, TX 78642", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/santa-rita-ranch-tierra-rosa/santa-rita-ranch-45 (builder sales center address; Nominatim street-level geocode, street only)", "precision": "approximate"}, {"market": "Austin", "builder": "Perry Homes", "community": "Flora 50'", "city": "Hutto", "isd": "Hutto ISD", "price_from": "From the $490s", "price_from_usd": "490000", "sqft": "2,100-3,700", "beds": "3-5", "home_types": "Single-family homes on 50 ft lots", "incentive": "Choose up to $50,000 in Flex Cash or rates as low as 5.49% (6.278% APR), plus a move-in package", "incentive_end": "", "status": "Selling", "source_url": "https://www.perryhomes.com/new-homes/texas/austin/flora/flora-50", "lat": 30.583655, "lng": -97.528151, "address": "515 Cyprus Row Court, Hutto, TX 78634", "location_source": "https://www.perryhomes.com/new-homes/texas/austin/flora/flora-50 (builder sales center address and directions link coordinates)", "precision": "exact"}, {"market": "Austin", "builder": "Pacesetter Homes", "community": "Easton Park", "city": "Austin", "isd": "Del Valle ISD", "price_from": "From the mid $400s", "price_from_usd": "450000", "sqft": "1,700-2,786", "beds": "3-5", "home_types": "Single-family homes", "incentive": "Rates as low as 4.75%", "incentive_end": "", "status": "Selling", "source_url": "https://pacesetterhomestexas.com/new-homes-for-sale-austin/austin-tx/easton-park/", "lat": 30.155645, "lng": -97.716233, "address": "7900 Skytree Drive, Austin, TX 78744", "location_source": "https://pacesetterhomestexas.com/new-homes-for-sale-austin/austin-tx/easton-park/ (builder model home address; Nominatim street-level geocode, street only)", "precision": "approximate"}];
const DESC = {"Toll Brothers|Prestwick Grove": "Single-family homes in Frisco on home sites up to 70 feet wide, zoned to Prosper ISD. Six quick move-in homes were listed.", "Toll Brothers|Toll Brothers at Fields": "Luxury single-family homes in the Fields master plan in Frisco, zoned to Frisco ISD. Toll Brothers lists this community as a final close out.", "Toll Brothers|Star Trail": "Single-family homes on 76-foot home sites in the 900-acre Star Trail master-planned community in Prosper, with resident amenities and Prosper ISD schools.", "Britton Homes (a Perry Homes company)|Star Trail 76'": "Britton Homes, a Perry Homes company, is selling a new phase of homes in Star Trail in Prosper, zoned to Prosper ISD.", "Shaddock Homes|Brookhollow West": "Shaddock homes on 50-foot homesites in Prosper's Brookhollow community, zoned to Prosper ISD. The builder notes there is no MUD or PID tax.", "Highland Homes|Mustang Lakes": "Highland homes on 60- to 86-foot lots in Mustang Lakes on the Prosper–Celina border, with a lake, trails and resort-style pools.", "Highland Homes|Cambridge Crossing": "Highland homes on 50- to 74-foot lots in the gated, 639-acre Cambridge Crossing community in Celina, zoned to Celina ISD.", "Coventry Homes|Cambridge Crossing (60')": "Coventry's 60-foot homesites in Cambridge Crossing, Celina. The 50-foot and 70-foot sections are listed as coming soon.", "Perry Homes|Mosaic 50'": "Perry homes in Mosaic in Celina, now in Phase 2 and zoned to Prosper ISD.", "Drees Custom Homes|Ramble": "Drees custom homes in Ramble, Celina, offered in 74-foot rear-entry, 74-foot front-entry and 84-foot product lines, with three amenity centers and extensive trails.", "Toll Brothers|Toll Brothers at Aster Park": "Two collections of single-family homes in the gated Aster Park community in McKinney, zoned to Prosper ISD.", "Taylor Morrison|Highland Lakes 50s": "Taylor Morrison homes on 50-foot homesites in Highland Lakes, McKinney, zoned to Prosper ISD. The builder notes there are no MUD or PID taxes.", "Toll Brothers|Wildflower Ranch": "Two collections of single-family homes in Wildflower Ranch in north Fort Worth, zoned to Northwest ISD, with a lazy river and miles of trails.", "Drees Custom Homes|Furst Ranch": "Drees custom homes in Furst Ranch near Argyle and Flower Mound, with a 97-acre central park and trails. A new model is now open.", "David Weekley Homes|Furst Ranch": "David Weekley homes on 50-foot homesites in Furst Ranch, zoned to Argyle ISD.", "Tri Pointe Homes|Bridgewater Discovery 50s": "Tri Pointe homes on 50-foot homesites in the BridgeWater master-planned community in Midlothian, zoned to Waxahachie ISD.", "Pulte Homes|Overland Grove": "Pulte single-family homes in Overland Grove, Forney, zoned to Forney ISD, with a resort-style pool, clubhouse and trails.", "Toll Brothers|Travisso": "Five collections of single-family homes in the Travisso master-planned community in the Leander hills, zoned to Leander ISD.", "David Weekley Homes|Leander Estates": "Ranch-style David Weekley homes on one-acre homesites in Leander, zoned to Leander ISD.", "Highland Homes|Palmera Ridge": "Highland homes on 60- and 70-foot lots in Palmera Ridge, Leander, off Ronald Reagan Boulevard, zoned to Leander ISD.", "David Weekley Homes|Wolf Ranch - West Bend": "David Weekley homes on 60-foot homesites in the West Bend section of Wolf Ranch, Georgetown, zoned to Georgetown ISD.", "Perry Homes|Wolf Ranch 51'": "Perry homes in the Wolf Ranch master-planned community in Georgetown, zoned to Georgetown ISD.", "Taylor Morrison|Parkside on the River 50s": "Taylor Morrison lists this Georgetown community as a final opportunity, with quick move-in homes.", "David Weekley Homes|Headwaters 50' - Executive Series": "David Weekley homes on 50-foot homesites in Headwaters, a Hill Country master-planned community in Dripping Springs, zoned to Dripping Springs ISD.", "Toll Brothers|Clara Vista at Waterridge": "Two collections of single-family homes on 80- and 100-foot home sites in Kyle, zoned to Hays ISD.", "Toll Brothers|Toll Brothers at Furst Ranch - Grove Collection": "Single-family homes on 70-foot home sites in the Furst Ranch master plan in Bartonville, zoned to Argyle ISD.", "Bloomfield Homes|Painted Tree": "Bloomfield Signature Series homes in Painted Tree, McKinney, a 200-acre community with a 20-acre lake, zoned to McKinney ISD. The builder notes there is no MUD or PID.", "Highland Homes|Pecan Square: 100ft. lots": "Highland homes on 100-foot lots in Pecan Square, Northlake, zoned to Northwest ISD.", "Highland Homes|Aster Park: 50ft. lots": "Highland homes on 50-foot lots in the gated Aster Park community in McKinney, zoned to Prosper ISD.", "Highland Homes|Treeline": "Highland homes in Treeline, an 800-acre master-planned community in Justin, zoned to Northwest ISD, with a resort-style pool, trails and a lake.", "Bloomfield Homes|Christie Ranch": "Bloomfield Classic Series homes in Christie Ranch, an established neighborhood in west Frisco, zoned to Frisco ISD.", "First Texas Homes|Shady Valley Estates": "First Texas Homes in Shady Valley Estates, Midlothian, zoned to Midlothian ISD. The builder notes there are no HOA restrictions or fees.", "American Legend Homes|Meraki": "American Legend homes in Meraki, a Forney-address community zoned to Forney ISD.", "David Weekley Homes|Northshore at Lakewood Village - Classic Series": "David Weekley homes on 1/3-acre homesites in Northshore at Lakewood Village, near Lake Lewisville, zoned to Little Elm ISD.", "Coventry Homes|Heath Golf and Yacht Club": "Coventry single-family homes in Heath Golf and Yacht Club, near Lake Ray Hubbard, with a private golf course, lakeside clubhouse and onsite boat slips.", "David Weekley Homes|Pecan Square - Gardens": "David Weekley homes on 50-foot homesites in Pecan Square, Northlake, zoned to Northwest ISD.", "Kindred Homes|Berkshire Estates": "Kindred homes on one-acre homesites in Berkshire Estates, Mesquite, served by Forney ISD and Crandall ISD.", "American Legend Homes|Ten Mile Creek": "American Legend homes on 55- and 60-foot homesites in Ten Mile Creek, a 236-acre community in Celina with walkable retail and dining, zoned to Celina ISD.", "Pulte Homes|Highland Lakes": "Pulte single-family homes in two series in Highland Lakes, McKinney, zoned to Prosper ISD, with a community lake and trails.", "Grand Homes|Monterra": "Grand Homes in Monterra, Fate, zoned to Rockwall ISD, with a resort-style amenity center, pool and trails.", "Perry Homes|Meraki 50'": "Perry homes on 50-foot lots in Meraki, Forney, zoned to Forney ISD.", "Perry Homes|Terraces 62'": "Perry homes in Terraces, Rockwall, zoned to Rockwall ISD.", "Landon Homes|Fields East Village Townhomes": "Landon Homes townhomes on 30-foot homesites in Fields East Village, Frisco, zoned to Frisco ISD.", "David Weekley Homes|Northshore at Lakewood Village - Garden Series": "David Weekley homes on oversized homesites in the Garden Series at Northshore at Lakewood Village, zoned to Little Elm ISD.", "First Texas Homes|Pecan Hill": "First Texas Homes in Pecan Hill, McKinney, zoned to McKinney ISD.", "Taylor Morrison|The Ridge at Northlake 50s": "Taylor Morrison homes in The Ridge at Northlake, zoned to Argyle ISD, with a resort-style pool, fitness center and adventure park.", "First Texas Homes|Edgewood Creek": "First Texas Homes in Edgewood Creek, Celina, with ponds and hike-and-bike trails, zoned to Prosper ISD.", "Centre Living Homes|Newman Village Townhomes": "Centre Living townhomes in Newman Village, an intimate community of 121 residences in Frisco. The builder lists this as a community close out with two homes remaining.", "American Legend Homes|Ramble": "American Legend homes in Ramble, a Hillwood master-planned community in Celina, zoned to Celina ISD.", "Perry Homes|Cambridge Crossing 50'": "Perry homes on 50-foot lots in Cambridge Crossing, Celina, zoned to Celina ISD.", "Drees Custom Homes|McCreary Meadows": "Drees custom homes on 1- to 2-acre estate homesites in McCreary Meadows, Parker.", "Grand Homes|Somercrest": "Grand Homes in the gated Somercrest community in Midlothian, zoned to Midlothian ISD.", "Highland Homes|East View Farms: 62ft. lots": "Highland homes on 62-foot lots in East View Farms, Georgetown, zoned to Georgetown ISD, with a pool, splash pad and pavilion.", "Drees Custom Homes|Rough Hollow The District": "Drees homes in The District at Rough Hollow, Lakeway, near Lake Travis, with access to the Rough Hollow Yacht Club, marina and pools, zoned to Lake Travis ISD.", "DRB Homes|Hawkes Landing": "DRB Homes single-family homes in Hawkes Landing, Leander, with private trail access to Devine Lake.", "Flintrock Builders|Daniels Mountain": "Flintrock Builders single-family homes in Daniels Mountain, Georgetown, in the Florence ISD school zone.", "Perry Homes|6 Creeks 60'": "Perry homes on 60-foot lots in 6 Creeks, Kyle, zoned to Hays CISD.", "Pulte Homes|Wolf Ranch": "Pulte Signature Series single-family homes in Wolf Ranch, Georgetown.", "Drees Custom Homes|Wolf Ranch West Bend - 60'": "Drees homes on 60-foot homesites in Wolf Ranch West Bend, Georgetown, with trails, a clubhouse and resort-style pool.", "Milestone Community Builders|Foxfield": "Milestone contemporary homes in Foxfield, north Austin, on the edge of Walnut Creek Metropolitan Park.", "Toll Brothers|Santa Rita Ranch - Eldorado - Sierra Collection": "Toll Brothers single-family homes on 60-foot homesites in the Eldorado neighborhood of Santa Rita Ranch, Liberty Hill, zoned to Liberty Hill ISD.", "Perry Homes|Eldorado at Santa Rita Ranch 50'": "Perry homes on 50-foot lots in Eldorado at Santa Rita Ranch, Liberty Hill, zoned to Liberty Hill ISD.", "Highland Homes|Parkside On The River: 50ft. lots": "Highland homes on 50-foot lots in Parkside on the River, a 1,500-acre master-planned community on the San Gabriel River in Georgetown, zoned to Leander ISD.", "Perry Homes|The Colony 45'": "Perry homes on 45-foot lots in The Colony, Bastrop, zoned to Bastrop ISD.", "Chesmar Homes|Feathergrass": "Chesmar semi-custom homes on acreage homesites in Feathergrass, a pocket community near Georgetown, zoned to Georgetown ISD.", "Tri Pointe Homes|Arbor Collection at Wolf Ranch": "Tri Pointe homes in the Arbor Collection at Wolf Ranch, Georgetown, zoned to Georgetown ISD.", "Pulte Homes|Crescent Bluff": "Pulte single-family homes in three series in Crescent Bluff, Georgetown.", "Perry Homes|Parkside on the River 45'": "Perry homes on 45-foot lots in Parkside on the River, Georgetown, zoned to Georgetown ISD.", "Toll Brothers|Regency at Santa Rita Ranch - Orchard Collection": "Toll Brothers homes on 70-foot homesites in Regency at Santa Rita Ranch, a 55+ active-adult community in Liberty Hill.", "Highland Homes|Parkside On The River: 60ft. lots": "Highland homes on 60-foot lots in Parkside on the River, Georgetown, along the San Gabriel River.", "Chesmar Homes|Parkside on the River": "Chesmar single-family homes in Parkside on the River, Georgetown, along the San Gabriel River, zoned to Georgetown ISD.", "Perry Homes|Parkside on the River West 50'": "Perry homes on 50-foot lots in Parkside on the River West, Georgetown, zoned to Leander ISD.", "Perry Homes|6 Creeks 45'": "Perry homes on 45-foot lots in 6 Creeks, Kyle, zoned to Hays CISD.", "Perry Homes|Parkside Peninsula 50'": "Perry homes on 50-foot lots in Parkside Peninsula, Georgetown, zoned to Leander ISD.", "Tri Pointe Homes|Park Collection at Heritage": "Tri Pointe homes in the Park Collection at Heritage, Dripping Springs, zoned to Dripping Springs ISD. The builder lists final opportunities with only a few homes left.", "Highland Homes|6 Creeks at Waterridge: 60ft. lots": "Highland homes on 60-foot lots in 6 Creeks at Waterridge, Kyle, zoned to Hays CISD.", "Toll Brothers|Wildspring - Grove Collection": "Toll Brothers single-family homes in the Grove Collection at Wildspring, Leander, zoned to Leander ISD.", "Perry Homes|Lariat 60'": "Perry homes on 60-foot lots in Lariat, Liberty Hill, zoned to Liberty Hill ISD.", "Perry Homes|Santa Rita Ranch 45'": "Perry homes on 45-foot lots in Santa Rita Ranch, Liberty Hill.", "Perry Homes|Flora 50'": "Perry homes on 50-foot lots in Flora, Hutto, zoned to Hutto ISD.", "Pacesetter Homes|Easton Park": "Pacesetter Homes in Easton Park, a master-planned community in southeast Austin with an on-site elementary school, about 12 miles from downtown."};

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
