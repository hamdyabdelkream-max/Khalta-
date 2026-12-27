/* ============================================================
   خلطة — app.js
   برنامج طلبات وتسويق: كتالوج، سلة، إتمام، تتبع، لوحة مالك.
   بدون أي مكتبات خارجية. البيانات بتتحفظ على الجهاز نفسه.
   ============================================================ */
(function () {
  'use strict';

  var D = window.KHALTA;
  var LS = 'khalta.latha.v1';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------------- الحالة ---------------- */
  var state = {
    cart: [],           /* [{key, id, qty, type:'item'|'journey', components?}] */
    orders: [],
    overrides: {},      /* {productId:{price,stock,active,name,image,desc}} */
    custom: [],         /* أصناف مضافة من لوحة المالك */
    customer: { name:'', phone:'', address:'', areaId:'', note:'' },
    pay: 'cod',
    coupon: null,
    points: {},         /* {phone:points} */
    notif: false,
    lastOrder: '',
    adminTab: 'overview',
    channelFilter: 'all',
    b2bCart: [],        /* [{key,id,unit:'carton'|'platter',kg,qty}] */
    b2b: { biz:'', type:'', contact:'', phone:'', areaId:'', address:'', day:'', pay:'cod', note:'', invoice:false },
    settings: { whatsapp:'', phone:'', address:'' }   /* إعدادات المالك (بتتحفظ على الجهاز) */
  };

  function save() {
    try {
      localStorage.setItem(LS, JSON.stringify({
        cart: state.cart, b2bCart: state.b2bCart, b2b: state.b2b, orders: state.orders, settings: state.settings,
        overrides: state.overrides, custom: state.custom,
        customer: state.customer, pay: state.pay, coupon: state.coupon, points: state.points,
        notif: state.notif, lastOrder: state.lastOrder
      }));
    } catch (e) { /* التخزين ممكن يكون مقفول في تصفح خاص */ }
  }
  function load() {
    var raw;
    try { raw = localStorage.getItem(LS); } catch (e) { raw = null; }
    if (!raw) return;
    try {
      var o = JSON.parse(raw);
      ['cart','b2bCart','orders','overrides','custom','points'].forEach(function (k) { if (o[k]) state[k] = o[k]; });
      if (o.b2b) state.b2b = Object.assign(state.b2b, o.b2b);
      if (o.settings) state.settings = Object.assign(state.settings, o.settings);
      if (o.customer) state.customer = Object.assign(state.customer, o.customer);
      if (o.pay) state.pay = o.pay;
      if (o.coupon) state.coupon = o.coupon;
      if (o.notif) state.notif = o.notif;
      if (o.lastOrder) state.lastOrder = o.lastOrder;
    } catch (e) { /* ملف قديم تالف: منمسحوش، بس بنتجاهله */ }
  }

  /* ---------------- أدوات ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c];
    });
  }
  function money(n) {
    n = Math.round(Number(n) || 0);
    /* أرقام عربية-هندية في كل الواجهة، مش معتمدة على الخط */
    return ar(n.toLocaleString('en-US')).replace(/,/g, '٬') + ' ج.م';
  }
  /* سعر تقديري: كل الأسعار دلوقتي محسوبة من قائمة تكاليف مبدئية،
     فبتتحط جنبها علامة واضحة لحد ما توصل التكاليف الحقيقية. */
  function provNote() {
    return '<div class="prov-note">' + icon('warn', 13) +
      '<span>الأسعار تقديرية — محسوبة من قائمة تكاليف مبدئية. أول ما توصل التكاليف الحقيقية بتتحدّث كلها مرة واحدة.</span></div>';
  }
  function moneyP(n) {
    return money(n);
  }
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function unar(s) { return String(s).replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); }).replace(/[^0-9]/g, ''); }
  /* مدى رقمي: عزل LTR عشان الشرطة ما تقلبش الترتيب في العربي */
  function orderCartons(o) { return (o.lines || []).reduce(function (a, l) { return a + (Number(l.qty) || 0); }, 0); }
  /* جمع عربي سليم: ١ مفرد، ٢ مثنى، ٣-١٠ جمع، ١١+ مفرد */
  var W = {
    carton: ['كرتونة', 'كرتونتين', 'كراتين', 'كرتونة'],
    pack:   ['عبوة', 'علبتين', 'عبوات', 'عبوة'],
    tray:   ['صينية', 'صينيتين', 'صواني', 'صينية'],
    item:   ['صنف', 'صنفين', 'أصناف', 'صنف'],
    order:  ['أوردر', 'أوردرين', 'أوردرات', 'أوردر'],
    point:  ['نقطة', 'نقطتين', 'نقاط', 'نقطة'],
    thing:  ['حاجة', 'حاجتين', 'حاجات', 'حاجة'],
    day:    ['يوم', 'يومين', 'أيام', 'يوم']
  };
  function plural(n, forms) {
    n = Math.abs(Number(n) || 0);
    if (n === 1) return forms[0];
    if (n === 2) return forms[1];
    if (n >= 3 && n <= 10) return forms[2];
    return forms[3];
  }
  function count(n, forms) { n = Math.abs(Number(n) || 0); return (n === 2 ? plural(n, forms) : ar(n) + ' ' + plural(n, forms)); }
  function cartonsLabel(n) { return count(n, W.carton); }
  function rng(a, b) { return '\u2066من ' + ar(a) + ' لـ ' + ar(b) + '\u2069'; }
  function plus(n) { return '\u2066' + ar(n) + '+\u2069'; }
  function id(prefix) { return prefix + '-' + Math.random().toString(36).slice(2, 7); }
  function today() { return new Date().toISOString().slice(0, 10); }
  function clearToasts() { var b = $('#toasts'); if (b) { while (b.firstChild) b.removeChild(b.firstChild); } }
  function toast(msg, kind, action) {
    var box = $('#toasts');
    if (!box) return;
    while (box.firstChild) box.removeChild(box.firstChild);
    var t = document.createElement('div');
    t.className = 'toast' + (kind ? ' toast--' + kind : '');
    t.innerHTML = icon(kind === 'warn' ? 'warn' : 'check') + '<span>' + msg + '</span>' +
      (action ? '<button type="button">' + esc(action.label) + '</button>' : '');
    if (action) t.querySelector('button').addEventListener('click', function () { action.fn(); t.remove(); });
    box.appendChild(t);
    setTimeout(function () { t.style.opacity = '0'; t.style.transform = 'translateY(8px)'; }, action ? 6500 : 3200);
    setTimeout(function () { t.remove(); }, action ? 7000 : 3600);
  }

  /* ---------------- أيقونات ---------------- */
  var P = {
    home:'M4 11.2 12 4l8 7.2V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
    grid:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    plane:'M3 13l18-8-6 16-3-6z',
    bag:'M6 8h12l-1 12H7zM9 8a3 3 0 0 1 6 0',
    chart:'M4 20V10M10 20V4M16 20v-7M22 20H2',
    search:'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM16.5 16.5 21 21',
    cart:'M3 4h2l2.4 10h10L20 7H6',
    plus:'M12 5v14M5 12h14',
    minus:'M5 12h14',
    back:'M10 6l6 6-6 6',
    next:'M10 6l6 6-6 6',
    share:'M12 16V4M8 8l4-4 4 4M5 14v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5',
    wa:'M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3zM8.5 8.8c.2-.4.5-.4.8-.4h.6c.2 0 .4.1.5.5l.6 1.4c.1.2 0 .4-.1.6l-.5.5c-.1.1-.2.3 0 .6.4.6 1.2 1.4 2 1.8.3.1.4.1.6-.1l.5-.5c.2-.2.4-.2.6-.1l1.4.7c.2.1.3.3.3.5 0 .6-.3 1.4-1.4 1.5-1 .1-2.4-.4-3.7-1.5-1.4-1.2-2.3-2.7-2.4-3.7-.1-.7.2-1.2.4-1.5z',
    copy:'M9 9h9v11H9zM6 15H4V4h11v2',
    check:'M4 12.5 9 18 20 6',
    warn:'M12 4l9 16H3zM12 10v4M12 17h.01',
    trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
    edit:'M4 20h4l11-11-4-4L4 16zM14 5l4 4',
    dl:'M12 4v11M8 11l4 4 4-4M5 20h14',
    up:'M12 20V9M8 13l4-4 4 4M5 4h14',
    star:'M12 3.5l2.6 5.6 6.1.8-4.5 4.2 1.1 6-5.3-3-5.3 3 1.1-6L3.3 9.9l6.1-.8z',
    clock:'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM12 8v4.5l3 1.8',
    truck:'M3 7h10v9H3zM13 10h4l4 3v3h-8M6.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
    box:'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
    inbox:'M4 13l2-8h12l2 8v6H4zM4 13h5l1 2h4l1-2h5',
    close:'M6 6l12 12M18 6L6 18',
    spark:'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z',
    phone:'M7 3h4l1 4-2 2c1 2.5 2.5 4 5 5l2-2 4 1v4c0 1-1 2-2 2C11 19 5 13 5 5c0-1 1-2 2-2z',
    pin:'M12 21s7-6.3 7-11a7 7 0 1 0-14 0c0 4.7 7 11 7 11zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
    cash:'M3 7h18v10H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    wallet:'M4 6h14a2 2 0 0 1 2 2v10H4zM4 6V5a1 1 0 0 1 1-1h11M16 12h2',
    lock:'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3',
    fire:'M12 3c3 4 5 6 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1 0 1-2 1-8z',
    leaf:'M20 4c-9 0-14 4-14 10a6 6 0 0 0 6 6c6 0 8-6 8-16zM6 18c3-4 6-6 10-8',
    bowl:'M3 11h18a9 9 0 0 1-18 0zM7 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4',
    fork:'M8 3v7a2 2 0 0 0 4 0V3M10 12v9M17 3c-1 2-2 4-2 6s1 3 2 3 2-1 2-3-1-4-2-6zM17 12v9',
    arrow:'M12 5v14M6 13l6 6 6-6',
    user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.6-3.6 3.9-5.5 7.5-5.5s6.9 1.9 7.5 5.5',
    cog:'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1'
  };
  function icon(name, size) {
    var d = P[name] || P.spark, s = size || 20;
    var filled = { home:1, grid:1, star:1, fire:1, spark:1, pin:1, leaf:1 };
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" aria-hidden="true" ' +
      (filled[name] ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"') + '>' +
      '<path d="' + d + '"/></svg>';
  }

  /* ---------------- الأصناف + تعديلات المالك ---------------- */
  function allProducts() {
    return D.products.concat(state.custom).map(function (p) {
      var o = state.overrides[p.id] || {};
      var m = Object.assign({}, p);
      if (o.price != null) m.price = o.price;
      if (o.stock != null) m.stock = o.stock;
      if (o.active != null) m.active = o.active;
      if (o.name) m.name = o.name;
      if (o.image != null) m.image = o.image;
      if (o.desc) m.desc = o.desc;
      return m;
    });
  }
  function byId(pid) { return allProducts().filter(function (p) { return p.id === pid; })[0] || null; }
  function liveProducts() { return allProducts().filter(function (p) { return p.active !== false && !p.placeholder; }); }

  /* ---------------- صورة مكان (إطار ثابت 4:3) ---------------- */
  function kindArt(kind, tint) {
    var t = tint || '#B84512';
    if (kind === 'fried') {
      return '<g><circle cx="200" cy="150" r="74" fill="' + t + '" opacity=".16"/>' +
        '<path d="M150 168c0-16 12-28 28-28s28 12 28 28z" fill="' + t + '" opacity=".8"/>' +
        '<path d="M196 152c0-14 11-24 24-24s24 10 24 24z" fill="' + t + '"/>' +
        '<path d="M170 132c0-11 9-19 19-19s19 8 19 19z" fill="' + t + '" opacity=".55"/>' +
        '<circle cx="252" cy="132" r="4" fill="#E85D1F"/><circle cx="146" cy="128" r="3" fill="#E85D1F"/></g>';
    }
    if (kind === 'grilled') {
      return '<g stroke="' + t + '" stroke-linecap="round">' +
        '<path d="M132 160h136" stroke-width="5" opacity=".35"/>' +
        '<rect x="150" y="132" width="26" height="26" rx="7" fill="' + t + '" stroke="none"/>' +
        '<rect x="186" y="128" width="28" height="28" rx="7" fill="' + t + '" opacity=".8" stroke="none"/>' +
        '<rect x="224" y="134" width="26" height="26" rx="7" fill="' + t + '" stroke="none"/>' +
        '<path d="M140 120v64M260 120v64" stroke-width="4" opacity=".5"/></g>';
    }
    if (kind === 'veg') {
      return '<g><circle cx="200" cy="152" r="70" fill="' + t + '" opacity=".12"/>' +
        '<path d="M200 108c-30 0-52 22-52 48 0 26 22 42 52 42s52-16 52-42c0-26-22-48-52-48z" fill="' + t + '" opacity=".18"/>' +
        '<path d="M170 168c14-6 26-18 32-34 4 18 14 30 28 34-14 12-46 12-60 0z" fill="' + t + '"/>' +
        '<path d="M202 136v-24" stroke="' + t + '" stroke-width="4" stroke-linecap="round"/></g>';
    }
    return '<g><ellipse cx="200" cy="170" rx="66" ry="20" fill="' + t + '" opacity=".18"/>' +
      '<path d="M138 146h124a62 62 0 0 1-124 0z" fill="' + t + '" opacity=".85"/>' +
      '<ellipse cx="200" cy="146" rx="62" ry="14" fill="' + t + '" opacity=".35"/>' +
      '<path d="M170 140c10-16 26-16 36 0" stroke="' + t + '" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<path d="M186 128c8-12 22-12 30 0" stroke="' + t + '" stroke-width="4" fill="none" stroke-linecap="round" opacity=".6"/></g>';
  }
  function photo(p, tag, large) {
    if (p.image) {
      var src = (large && p.imageLg) ? p.imageLg : p.image;
      /* كل صور المنتجات ٧٢٠×٥٧٦ على نفس اللوحة الكريمي، فالملء واحد في كل الكروت */
      return '<div class="frame"><img src="' + esc(src) + '" alt="' + esc(p.name) + '" loading="lazy" ' +
        'onerror="this.style.display=\'none\';this.parentNode.classList.add(\'frame--empty\')">' + (tag ? '<span class="frame__tag">' + esc(tag) + '</span>' : '') + '</div>';
    }
    var n = 0, i;
    for (i = 0; i < p.id.length; i++) n += p.id.charCodeAt(i);
    var rot = ((n % 5) - 2) * 0.8;
    var tint = p.tint || '#B84512';
    /* إطار الصورة: مقاس ثابت 4:3، وباكدج أسود×أخضر زي هوية البراند،
       وأول ما تحط صورة حقيقية بتملأ نفس الإطار بالظبط. */
    return '<div class="frame"><div class="frame__ph">' +
      '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="pb' + n + '" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#F8F1E1"/><stop offset="1" stop-color="#E4D2AE"/></linearGradient>' +
        '</defs>' +
        '<rect width="400" height="300" fill="url(#pb' + n + ')"/>' +
        '<circle cx="326" cy="52" r="66" fill="' + tint + '" opacity=".10"/>' +
        '<ellipse cx="200" cy="268" rx="118" ry="15" fill="#0B0E0C" opacity=".14"/>' +
        '<g transform="translate(200 152) rotate(' + rot + ') translate(-200 -152)">' +
          '<rect x="110" y="52" width="180" height="182" rx="26" fill="#0B0E0C"/>' +
          '<rect x="110" y="52" width="180" height="182" rx="26" fill="none" stroke="#24332B" stroke-width="2"/>' +
          '<path d="M110 178h180v30a26 26 0 0 1-26 26H136a26 26 0 0 1-26-26z" fill="#0E3B2E"/>' +
          '<path d="M110 172h180v6H110z" fill="#E85D1F" opacity=".9"/>' +
          '<circle cx="264" cy="78" r="13" fill="#E85D1F"/>' +
          '<circle cx="264" cy="78" r="5.5" fill="#F6EDDA" opacity=".9"/>' +
          '<g transform="translate(200 128) scale(.56) translate(-200 -150)">' + kindArt(p.kind, tint) + '</g>' +
          '<text x="200" y="212" text-anchor="middle" font-family="Lalezar,Tajawal,sans-serif" font-size="21" fill="#F6EDDA">' +
            esc(p.cuisineName) + '</text>' +
          '<text x="200" y="234" text-anchor="middle" font-family="Tajawal,sans-serif" font-size="11" fill="#9FBFAC" letter-spacing="1">' +
            'KHALTA · LATHA</text>' +
        '</g>' +
      '</svg></div>' + (tag ? '<span class="frame__tag">' + esc(tag) + '</span>' : '') + '</div>';
  }

  /* ---------------- السلة ---------------- */
  function findJourney(jid) { return D.journeys.filter(function (j) { return j.id === jid; })[0] || null; }
  /* أطباق الرحلة: طبق من كل مطبخ (المشوي لو موجود، وإلا أول صنف) */
  function journeyDishes(j) {
    return j.cuisines.map(function (cid) {
      var ps = liveProducts().filter(function (p) { return p.cuisineId === cid; });
      return ps.filter(function (p) { return p.kind === 'grilled'; })[0] || ps[0];
    }).filter(Boolean);
  }
  /* شريط صور صغير لكارت الرحلة — كل صورة بتفتح الصنف نفسه */
  function jstrip(j, n, cls, noLink) {
    var d = journeyDishes(j).slice(0, n || 4);
    if (!d.length) return '';
    return '<div class="jstrip' + (cls ? ' ' + cls : '') + '">' + d.map(function (p) {
      /* جوه كارت هو نفسه لينك، بنستخدم span عشان مايبقاش لينك جوه لينك */
      return noLink
        ? '<span class="jstrip__a" title="' + esc(p.name) + '">' + photo(p, '') + '</span>'
        : '<a class="jstrip__a" href="#/p/' + esc(p.id) + '" aria-label="' + esc(p.name) + '">' + photo(p, '') + '</a>';
    }).join('') + '</div>';
  }
  function journeyComponents(j) {
    var out = [];
    j.cuisines.forEach(function (cid) {
      var ps = liveProducts().filter(function (p) { return p.cuisineId === cid; });
      var pick = ps.filter(function (p) { return p.kind === 'grilled'; })[0] || ps[0];
      if (pick) out.push(pick.id);
    });
    return out;
  }
  function cartLines() {
    return state.cart.map(function (l) {
      if (l.type === 'journey') {
        var j = findJourney(l.id);
        if (!j) return null;
        return { key:l.key, type:'journey', id:j.id, name:j.name, sub:j.sub, price:j.price, qty:l.qty,
                 journey:j, components:journeyComponents(j) };
      }
      var p = byId(l.id);
      if (!p) return null;
      var wg=l.weightG||500; return { key:l.key, type:'item', id:p.id, name:p.name+' — '+(wg===1000?'١ كيلو':'٥٠٠ جم'), price:D.priceFor(p,wg), qty:l.qty, product:p, weightG:wg, weight:(wg===1000?'١ كيلو':'٥٠٠ جم') };
    }).filter(Boolean);
  }
  function cartCount() { return state.cart.reduce(function (a, l) { return a + l.qty; }, 0); }
  function totals() {
    var lines = cartLines();
    var sub = lines.reduce(function (a, l) { return a + l.price * l.qty; }, 0);
    var disc = 0, cpn = state.coupon, cpnOk = false;
    if (cpn) {
      var rule = D.coupons.filter(function (c) { return c.code === cpn; })[0];
      if (rule && sub >= rule.min) {
        disc = rule.type === 'percent' ? Math.round(sub * rule.value / 100) : rule.value;
        cpnOk = true;
      }
    }
    var area = state.customer.areaId ? D.areaList.filter(function (a) { return a.id === state.customer.areaId; })[0] : null;
    var fee = area ? area.fee : 0;
    if (sub - disc >= D.brand.freeOver) fee = 0;
    var total = Math.max(0, sub - disc) + fee;
    return { lines:lines, sub:sub, disc:disc, fee:fee, total:total, couponOk:cpnOk, area:area,
             points: Math.floor(total * D.loyalty.pointPerEGP) };
  }
  function addToCart(pid, qty, weightG) { weightG=(weightG===1000?1000:500);
    var p = byId(pid);
    if (!p) return;
    if (p.stock != null && p.stock <= 0) { toast('الصنف ده خلص من المخزن — شيله من القائمة أو كلّمنا', 'warn'); return; }
    var line = state.cart.filter(function (l) { return l.type === 'item' && l.id === pid && (l.weightG||500)===weightG; })[0];
    if (line) line.qty += (qty || 1); else state.cart.push({ key:id('l'), type:'item', id:pid, qty:(qty || 1), weightG:weightG });
    save(); syncChrome();
    toast('<b>' + esc(p.name) + ' — ' + (weightG===1000?'١ كيلو':'٥٠٠ جم') + '</b> اتضاف للسلة', 'ok', { label:'افتح السلة', fn:function () { location.hash = '#/cart'; } });
  }
  function addJourney(jid) {
    var j = findJourney(jid);
    if (!j) return;
    var line = state.cart.filter(function (l) { return l.type === 'journey' && l.id === jid; })[0];
    if (line) line.qty += 1; else state.cart.push({ key:id('l'), type:'journey', id:jid, qty:1 });
    save(); syncChrome();
    toast('<b>' + esc(j.name) + '</b> اتضافت للسلة', 'ok', { label:'افتح السلة', fn:function () { location.hash = '#/cart'; } });
  }

  /* ---------------- الهيدر والسلة ---------------- */
  function syncChrome() {
    var n = cartCount(), b = $('#cartCount');
    if (b) { if (n > 0) { b.hidden = false; b.textContent = n; } else { b.hidden = true; } }
    var bn = state.b2bCart.reduce(function (a, l) { return a + l.qty; }, 0), bb = $('#b2bCount');
    if (bb) { if (bn > 0) { bb.hidden = false; bb.textContent = bn; } else { bb.hidden = true; } }
  }

  /* ---------------- التوجيه ---------------- */
  var catalogState = { cuisine:'', kind:'', q:'' };
  var searchLive = false;
  var catLimit = 24;
  var adminUnlocked = false;

  function parseHash() {
    var raw = location.hash || '#/home';
    var qs = '', qi = raw.indexOf('?');
    if (qi > -1) { qs = raw.slice(qi + 1); raw = raw.slice(0, qi); }
    var params = {};
    qs.split('&').forEach(function (kv) {
      if (!kv) return;
      var a = kv.split('=');
      params[decodeURIComponent(a[0])] = decodeURIComponent((a[1] || '').replace(/\+/g, ' '));
    });
    return { path: raw, params: params };
  }

  function go(hash) { location.hash = hash; }

  function render() {
    var r = parseHash(), path = r.path, m, html = '', tab = '';
    try {
      if (path === '#/home' || path === '#/' || path === '') { html = viewHome(); tab = 'home'; }
      else if (path === '#/catalog') { html = viewCatalog(r.params); tab = 'catalog'; }
      else if ((m = path.match(/^#\/p\/([\w-]+)$/))) { html = viewProduct(m[1]); }
      else if (path === '#/cart') { html = viewCart(); tab = 'cart'; }
      else if (path === '#/checkout') { html = viewCheckout(); }
      else if (path === '#/sent') { html = viewSent(r.params.code || ''); }
      else if (path === '#/track') { html = viewTrack(r.params.code || ''); }
      else if (path === '#/admin') { html = viewAdminGate(); tab = 'admin'; }
      else if (path === '#/b2b' || path === '#/b2b/home') { html = viewB2BHome(); tab = 'b2b-home'; }
      else if (path === '#/b2b/catalog') { html = viewB2BCatalog(r.params); tab = 'b2b-cat'; }
      else if ((m = path.match(/^#\/b2b\/p\/([\w-]+)$/))) { html = viewB2BProduct(m[1]); }
      else if (path === '#/b2b/cart') { html = viewB2BCart(); tab = 'b2b-cart'; }
      else if (path === '#/b2b/checkout') { html = viewB2BCheckout(); }
      else if (path === '#/b2b/orders') { html = viewB2BOrders(); tab = 'b2b-orders'; }
      else if (path === '#/b2b/offers') { html = viewB2BOffers(); tab = 'b2b-offers'; }
      else if (path === '#/b2b/account') { html = viewB2BAccount(); tab = 'b2b-account'; }
      else if (path === '#/offers') { html = viewOffers(); tab = 'offers'; }
      else if (path === '#/account') { html = viewAccount(); tab = 'account'; }
      else if ((m = path.match(/^#\/journey\/([\w-]+)$/))) { html = viewJourneyDetail(m[1]); tab = 'journey'; }
      else if (path === '#/journey') { html = viewJourney(); tab = 'journey'; }
      else if (path === '#/loyalty') { html = viewLoyalty(); }
      else if ((m = path.match(/^#\/recipe\/([\w-]+)$/))) { html = viewRecipe(m[1]); }
      else if (path === '#/about') { html = viewAbout(); }
      else { html = viewNotFound(path); }
    } catch (err) {
      html = '<div class="empty"><h3>حصلت مشكلة في الصفحة دي</h3><p>جرّب ترجع للرئيسية. لو المشكلة اتكررت، التقرير ده بيساعد: ' + esc(err.message) + '</p>' +
             '<p style="margin-top:12px"><a class="btn btn--ghost" href="#/home">الرئيسية</a></p></div>';
      if (window.console) console.error(err);
    }
    $('#view').innerHTML = html;
    $$('#tabbar a').forEach(function (a) {
      if (a.getAttribute('data-tab') === tab) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    var b2bMode = path.indexOf('#/b2b') === 0;
    document.body.classList.toggle('mode-b2b', b2bMode);
    var tb = document.getElementById('tabbar'), tb2 = document.getElementById('tabbar-b2b');
    if (tb) tb.hidden = b2bMode;
    if (tb2) tb2.hidden = !b2bMode;
    $$('.modes a').forEach(function (a) {
      var on = b2bMode ? a.getAttribute('data-mode') === 'b2b' : a.getAttribute('data-mode') === 'retail';
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    $$('#tabbar-b2b a').forEach(function (a) {
      if (a.getAttribute('data-tab') === tab) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    paintIcons();
    syncChrome();
    if (!r.params.keepScroll) window.scrollTo({ top:0, behavior:'instant' in window ? 'instant' : 'auto' });
    var t = document.getElementById('searchbar');
    if (t && !t.hidden && !searchLive) { t.hidden = true; $('#searchToggle').setAttribute('aria-expanded', 'false'); }
    if (searchLive && t) {
      t.hidden = false;
      var tog = document.getElementById('searchToggle'); if (tog) tog.setAttribute('aria-expanded', 'true');
      var qi = document.getElementById('q');
      if (qi && document.activeElement !== qi) { qi.focus(); try { qi.setSelectionRange(qi.value.length, qi.value.length); } catch (e) {} }
    }
    if (window.__afterRender) { var f = window.__afterRender; window.__afterRender = null; f(); }
  }

  function waNum() {
    return String((state.settings && state.settings.whatsapp) || D.brand.whatsapp || '').replace(/\D/g, '');
  }
  function waLink(text) {
    var n = waNum();
    return n ? 'https://wa.me/' + n + '?text=' + encodeURIComponent(text) : '';
  }

  /* ---------------- عناصر مشتركة ---------------- */
  function productCard(p) {
    var out = (p.stock != null && p.stock <= 0);
    return '<article class="pcard">' +
      (p.placeholder ? '<span class="pcard__flag">صنف تجريبي</span>' : '') +
      '<a href="#/p/' + esc(p.id) + '" aria-label="' + esc(p.name) + '">' + photo(p, '') + '</a>' +
      '<div class="pcard__body">' +
        '<div class="pcard__cuisine"><i></i>' + esc(p.cuisineName) + ' · ' + esc(p.kindLabel) + '</div>' +
        '<h3><a href="#/p/' + esc(p.id) + '">' + esc(p.name) + '</a></h3>' +
        '<p class="pcard__desc">' + esc(p.desc) + '</p>' +
        '<div class="pcard__foot">' +
          '<div class="pcard__pricewrap"><span class="price price--card">' + money(p.price) + '</span><small class="pcard__wt">٥٠٠ جم / ١ كيلو</small></div>' +
          '<button class="pcard__add" data-act="add" data-id="' + esc(p.id) + '" aria-label="ضيف ' + esc(p.name) + ' للسلة"' + (out ? ' disabled' : '') + '>' +
            icon('plus', 18) + '</button>' +
        '</div>' +
        (out ? '<span class="pill pill--warn">خلص مؤقتًا</span>' : '') +
      '</div></article>';
  }
  function footBlock() {
    var b = D.brand;
    return '<footer class="foot">' +
      '<p><b>' + esc(b.name) + '</b> — ' + esc(b.promise) + '</p>' +
      '<p style="margin-top:6px;font-size:12.5px;color:var(--muted)">' + esc(b.hours) + ' · واتساب ' + esc(b.phone || '') + '</p>' +
      '<div class="foot__links"><a href="#/about">عننا</a><a href="#/journey">رحلات ٥ مطابخ</a>' +
      '<a href="#/loyalty">نقاط خلطة</a><a href="#/track">تتبع طلب</a></div>' +
      '</footer>';
  }

  /* ---------------- الرئيسية ---------------- */
  function viewHome() {
    var featured = ['tr-2','es-4','jp-1','mx-4','it-4','lb-2'].map(byId).filter(Boolean);
    var kinds = ['fried','grilled','veg','pasta'];
    var kindIco = { fried:'fire', grilled:'fork', veg:'leaf', pasta:'bowl' };
    var tiles = kinds.map(function (k) {
      return '<a class="cattile" href="#/catalog?k=' + k + '"><span class="cattile__ico">' + icon(kindIco[k], 22) + '</span>' +
        '<b>' + esc(D.kinds[k].label) + '</b><span>' + count(liveProducts().filter(function (p) { return p.kind === k; }).length, W.item) + '</span></a>';
    }).join('');
    tiles += '<a class="cattile" href="#/catalog?c=khalta"><span class="cattile__ico">' + icon('star', 22) + '</span><b>خلطة</b><span>مكرونة وفراخ</span></a>';
    tiles += '<a class="cattile" href="#/catalog?c=latha"><span class="cattile__ico">' + icon('bowl', 22) + '</span><b>لذه</b><span>مصنّعات لحوم</span></a>';

    var jCards = D.journeys.slice(0, 2).map(function (j) {
      return '<a class="jcard" href="#/journey/' + esc(j.id) + '">' +
        '<h3>' + esc(j.name) + '</h3><p>' + esc(j.sub) + '</p>' +
        jstrip(j, 4, '', true) +
        '<div class="jcard__flags">' + j.cuisines.map(function (c) {
          var cu = D.cuisines.filter(function (x) { return x.id === c; })[0];
          return '<span>' + esc(cu ? cu.name : c) + '</span>';
        }).join('') + '</div>' +
        '<div class="jcard__foot"><span class="jcard__prices"><span class="jcard__plabel">سعر الرحلة · ٥ أطباق</span><span class="jcard__price">' + moneyP(j.price) + '</span></span>' +
        '<span class="pill pill--orange">شوف الرحلة</span></div></a>';
    }).join('');

    return '' +
    '<section class="hero2">' +
      '<div class="hero2__head">' +
        '<span class="hero2__kicker">' + icon('pin', 12) + ' توصيل إسكندرية · دفع عند الاستلام</span>' +
        '<h1 class="hero2__promise">التتبيلة <em>بالخلطة</em> علينا..<br>والدهشة عليكي</h1>' +
        '<p class="hero2__sub">مكرونة إيطالية وفراخ متبلة في علب محكمة — جاهزة على التسوية في دقايق.</p>' +
      '</div>' +
      '<div class="hero2__band">' +
        '<div class="hero2__pair">' +
          '<figure class="hero2__main"><img src="assets/img/food/hero-04.webp" width="576" height="720" alt="أصناف خلطة — ١٢ صنف من المطابخ العالمية في علب ٨٠٠ جم" onerror="this.style.display=\'none\';this.parentNode.classList.add(\'frame--empty\')"></figure>' +
          '<figure class="hero2__second"><img src="assets/img/food/tile-11.webp" width="352" height="264" alt="استربس وكفتة فراخ ٨٠٠ جم" onerror="this.style.display=\'none\';this.parentNode.classList.add(\'frame--empty\')"></figure>' +
        '</div>' +
        '<div class="hero2__actions">' +
          '<a class="btn btn--cta" href="#/catalog">اتفرج على الكتالوج ' + icon('next', 18) + '</a>' +
          '<a class="btn btn--ghost-cream" href="#/offers">عروض النهارده</a>' +
        '</div>' +
        '<div class="hero2__meta">' +
          '<span>' + icon('truck', 13) + ' توصيل من ٢٠ ج</span>' +
          '<span>' + icon('cash', 13) + ' دفع عند الاستلام</span>' +
          '<span>' + icon('wa', 13) + ' تأكيد على واتساب</span>' +
        '</div>' +
      '</div>' +
    '</section>' +

    '<section class="sec"><div class="sec__head"><div><h2>اطلب على مزاجك</h2><p>اختار نوع الأكل أو نطاق البراند</p></div>' +
      '<a class="sec__link" href="#/catalog">الكتالوج كله ' + count(liveProducts().length, W.item) + '</a></div>' +
      '<div class="catgrid">' + tiles + '</div></section>' +

    '<section class="sec"><div class="sec__head"><div><h2>رحلات ٥ مطابخ</h2><p>خمس بلاد في أوردر واحد بسعر خاص</p></div>' +
      '<a class="sec__link" href="#/journey">كل الرحلات</a></div>' +
      '<div class="jgrid">' + jCards + '</div></section>' +

    '<section class="sec"><div class="sec__head"><div><h2>الناس بتطلبها</h2><p>أصناف بننصح بيها لو أول مرة</p></div>' +
      '<a class="sec__link" href="#/catalog">شوف الكل</a></div>' +
      '<div class="pgrid">' + featured.map(productCard).join('') + '</div></section>' +

    '<section class="sec"><a class="points" href="#/loyalty" style="display:block">' +
      '<div class="points__ring"></div>' +
      '<h2>نقاط خلطة</h2>' +
      '<p style="font-size:13px;color:rgba(246,237,218,.8)">كل ١٠ جنيه بتاخد عليها نقطة. النقاط بتتحوّل خصم على الأوردر اللي بعده.</p>' +
      '<div class="tiers">' + D.loyalty.rewards.map(function (r) {
        return '<div class="tier"><b>' + ar(r.points) + '</b>نقطة = ' + esc(r.label) + '</div>';
      }).join('') + '</div></a></section>' +

    '<section class="sec"><div class="sec__head"><div><h2>إزاي بيوصلك؟</h2><p>تلات خطوات وخلاص</p></div></div>' +
      '<div class="pgrid pgrid--3">' +
        '<div class="panel"><h2>' + ar(1) + '. اختار</h2><p>لف على الكتالوج، ضيف اللي يعجبك للسلة، وشوف مجموعك قبل ما تدفع.</p></div>' +
        '<div class="panel"><h2>' + ar(2) + '. أكّد</h2><p>اكتب اسمك وموبايلك وعنوانك. الطلب بيتبعت لك على واتساب للتأكيد.</p></div>' +
        '<div class="panel"><h2>' + ar(3) + '. ابعت واستلم</h2><p>بتجهّز طلبك، وتبعته على واتساب المطبخ، وبنأكدلك التسليم على نفس المحادثة.</p></div>' +
      '</div></section>' +
    '<section class="sec"><a class="b2b-band" href="#/b2b">' +
      '<div class="b2b-band__txt"><span class="pill pill--dark">للجملة والمطاعم</span>' +
        '<h3>عندك محل أو مطعم؟</h3>' +
        '<p>أسعار كراتين، صواني، وخصم ٨٪ من ١٠ كراتين — على نفس الأصناف ونفس المخزون.</p></div>' +
      '<span class="b2b-band__cta">افتح قسم الجملة ' + icon('next', 18) + '</span></a></section>' + footBlock();
  }

  /* ---------------- الكتالوج ---------------- */
  function viewCatalog(params) {
    if (params.c != null) catalogState.cuisine = params.c;
    if (params.k != null) catalogState.kind = params.k;
    if (params.q != null) catalogState.q = params.q;
    var list = liveProducts();
    if (catalogState.cuisine) list = list.filter(function (p) { return p.cuisineId === catalogState.cuisine; });
    if (catalogState.kind) list = list.filter(function (p) { return p.kind === catalogState.kind; });
    if (catalogState.q) {
      var q = catalogState.q.trim();
      list = list.filter(function (p) {
        return (p.name + ' ' + p.desc + ' ' + p.cuisineName + ' ' + p.kindLabel).indexOf(q) > -1;
      });
    }
    var cuisines = D.cuisines.concat(D.ranges);
    var ctryChips = '<button class="ctry" data-act="f-cuisine" data-id="" aria-pressed="' + (!catalogState.cuisine) + '">' +
        '<span class="ctry__dot">' + icon('grid', 16) + '</span><span>الكل</span></button>' +
      cuisines.map(function (c) {
        return '<button class="ctry" data-act="f-cuisine" data-id="' + esc(c.id) + '" aria-pressed="' + (catalogState.cuisine === c.id) + '">' +
          '<span class="ctry__dot">' + esc(c.name.replace(/^ال\s*/, '').slice(0, 2)) + '</span><span>' + esc(c.name) + '</span></button>';
      }).join('');
    var kindChips = '<button class="chip" data-act="kinds" aria-haspopup="dialog">كل الأنواع' + (catalogState.kind ? ' · ' + esc(D.kinds[catalogState.kind].label) : '') + ' ⌄</button>' +
      ['fried','grilled','veg','pasta'].map(function (k) {
        return '<button class="chip chip--kind" data-act="f-kind" data-id="' + k + '" aria-pressed="' + (catalogState.kind === k) + '">' + esc(D.kinds[k].label) + '</button>';
      }).join('');

    return '<section class="cat">' +
      '<div class="cat__bar">' +
        '<div class="cat__row">' + ctryChips + '</div>' +
        '<div class="cat__row" style="margin-top:6px">' + kindChips + '</div>' +
        '<div class="cat__count">' + count(list.length, W.item) +
          (catalogState.cuisine ? ' · ' + esc((cuisines.filter(function (c) { return c.id === catalogState.cuisine; })[0] || {}).name || '') : '') +
          (catalogState.q ? ' · بحث: ' + esc(catalogState.q) : '') + '</div>' +
      '</div>' +
      provNote() +
      (list.length ? '<div class="pgrid" style="margin-top:12px">' + list.slice(0, catLimit).map(productCard).join('') + '</div>' +
        (list.length > catLimit ? '<div style="text-align:center;margin-top:16px"><button class="btn btn--ghost" data-act="more-items">شوف ' +
          count(Math.min(24, list.length - catLimit), W.item) + ' كمان</button>' +
          '<p style="font-size:11.5px;color:var(--muted);margin-top:8px">بتشوف ' + ar(Math.min(catLimit, list.length)) + ' من ' + ar(list.length) + '</p></div>' : '') :
        '<div class="empty">' + window.Mascot.mini('search', 160) +
          '<h3>مفيش حاجة بالشكل ده</h3><p>جرّب كلمة تانية أو شيل الفلاتر. عندنا ' + count(liveProducts().length, W.item) + ' على ٢٩ مطبخ.</p>' +
          '<p style="margin-top:12px"><button class="btn btn--ghost btn--sm" data-act="f-reset">شيل الفلاتر</button></p></div>') +
      '</section>' + footBlock();
  }

  /* ---------------- صفحة الصنف ---------------- */
  function viewProduct(pid) {
    var p = byId(pid);
    if (!p) return notFound('الصنف ده مش موجود');
    var prep = D.prep[p.kind] || D.prep.fried;
    var rel = liveProducts().filter(function (x) { return x.cuisineId === p.cuisineId && x.id !== p.id; }).slice(0, 3);
    var out = (p.stock != null && p.stock <= 0);
    var sameKind = liveProducts().filter(function (x) { return x.kind === p.kind && x.id !== p.id; }).slice(0, 4);
    return '<section class="pdp">' +
      '<div class="pdp__media">' +
        '<div class="pdp__top">' +
          '<button class="roundbtn" data-act="back" aria-label="رجوع">' + icon('back', 19) + '</button>' +
          '<button class="roundbtn" data-act="share-item" data-id="' + esc(p.id) + '" aria-label="شارك الصنف">' + icon('share', 19) + '</button>' +
        '</div>' +
        photo(p, p.placeholder ? 'صنف تجريبي — عدّل بياناته' : '', true) +
      '</div>' +
      '<div class="pdp__side">' +
        '<div class="pdp__head"><div>' +
          '<div class="pcard__cuisine"><i></i>' + esc(p.cuisineName) + ' · ' + esc(p.kindLabel) + '</div>' +
          '<h1>' + esc(p.name) + '</h1>' +
        '</div></div>' +
        '<div class="pdp__meta">' +
          '<span class="pill">٥٠٠ جم: ' + moneyP(p.price) + '</span><span class="pill">١ كيلو: ' + moneyP(D.kiloPrice(p)) + '</span>' +
          '<span class="pill pill--orange">' + esc(p.kindLabel) + '</span>' +
          (out ? '<span class="pill pill--warn">خلص مؤقتًا</span>' : '<span class="pill pill--ok">متاح النهاردة</span>') +
          (p.placeholder ? '<span class="pill pill--muted">بيانات مؤقتة</span>' : '') +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:14px;margin:6px 0 14px">' +
          '<span class="pdp__price">' + moneyP(p.price) + '</span>' +
          '<div class="qty"><button data-act="q-dec" aria-label="قلّل">' + icon('minus', 16) + '</button>' +
          '<span id="pdpQty">' + ar(1) + '</span><button data-act="q-inc" aria-label="زوّد">' + icon('plus', 16) + '</button></div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
        '<button class="btn btn--cta" data-act="add-qty" data-weight="500" data-id="' + esc(p.id) + '"' + (out ? ' disabled' : '') + '>' + icon('cart', 18) + ' ضيف ٥٠٠ جم</button>' +
        '<button class="btn btn--cta" data-act="add-qty" data-weight="1000" data-id="' + esc(p.id) + '"' + (out ? ' disabled' : '') + '>' + icon('cart', 18) + ' ضيف ١ كيلو</button></div>' +
        '<div class="panel" style="margin-top:14px"><h2>بيتحضّر إزاي؟</h2><p>' + esc(prep.text) + '</p>' +
          '<div class="kv"><div><b>التحضير</b><span>عند الطلب</span></div>' +
          '<div><b>التغليف</b><span>علبة محكمة</span></div></div></div>' +
        '<div class="panel"><h2>عن الصنف</h2><p>' + esc(p.desc) + '</p>' +
          '<p style="margin-top:8px;font-size:12px;color:var(--muted)">' + esc(D.brand.priceNote) + '</p></div>' +
        '<div class="panel"><h2>وصفة سريعة تشاركها</h2><p>خطوات قصيرة تعملها في البيت أو تبعتهم لحد.</p>' +
          '<ol class="steps">' + prep.steps.map(function (s) {
            return '<li>' + esc(s.replace('{name}', p.name)) + '</li>';
          }).join('') + '</ol>' +
        '</div>' +
      '</div>' +
      (rel.length ? '<section class="sec" style="grid-column:1/-1"><div class="sec__head"><div><h2>من نفس المطبخ</h2><p>' + esc(p.cuisineName) + '</p></div></div>' +
        '<div class="pgrid">' + rel.map(productCard).join('') + '</div></section>' : '') +
      (sameKind.length ? '<section class="sec" style="grid-column:1/-1"><div class="sec__head"><div><h2>كمان ' + esc(p.kindLabel) + '</h2><p>لو عاجبك النوع ده</p></div>' +
        '<a class="sec__link" href="#/catalog?k=' + p.kind + '">شوف الكل</a></div>' +
        '<div class="pgrid">' + sameKind.map(productCard).join('') + '</div></section>' : '') +
      '</section>' + footBlock();
  }

  function viewRecipe(pid) {
    var p = byId(pid);
    if (!p) return notFound('الوصفة مش موجودة');
    var prep = D.prep[p.kind] || D.prep.fried;
    return '<section class="sec"><div class="sec__head"><div><h2>وصفة ' + esc(p.name) + '</h2><p>' + esc(p.cuisineName) + ' · ' + esc(p.kindLabel) + ' · ' + esc(p.weight) + '</p></div>' +
      '<button class="btn btn--ghost btn--sm" data-act="back">' + icon('back', 16) + ' رجوع</button></div>' +
      '<div class="panel">' + photo(p, '') +
        '<h2 style="margin-top:14px">المكوّنات</h2>' +
        '<p>' + esc(p.desc) + ' — بنجهّزه في المطبخ بمكوّنات طازة، وبتقدر تعمله في البيت بالخطوات اللي تحت.</p>' +
        '<h2 style="margin-top:14px">الخطوات</h2><ol class="steps">' +
        prep.steps.map(function (s) { return '<li>' + esc(s.replace('{name}', p.name)) + '</li>'; }).join('') +
        '</ol>' +
        '<div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">' +
          '<button class="btn btn--cta btn--sm" data-act="share-recipe" data-id="' + esc(p.id) + '">' + icon('wa', 16) + ' ابعت الوصفة على واتساب</button>' +
          '<button class="btn btn--ghost btn--sm" data-act="add" data-id="' + esc(p.id) + '">' + icon('cart', 16) + ' ضيفه للسلة</button>' +
        '</div>' +
      '</div></section>' + footBlock();
  }

  /* ---------------- السلة ---------------- */
  function viewCart() {
    var t = totals();
    if (!t.lines.length) {
      return '<section class="sec">' + '<div class="empty">' + window.Mascot.mini('cart', 170) +
        '<h3>السلة فاضية لسه</h3><p>لف على ٢٩ مطبخ واختار اللي يعجبك. أول ما تضيف حاجة هتلاقيها هنا.</p>' +
        '<p style="margin-top:14px"><a class="btn btn--cta" href="#/catalog">ابدأ من الكتالوج</a></p>' +
        '<p style="margin-top:10px;font-size:12px"><a href="#/journey" style="text-decoration:underline">أو شوف رحلات ٥ مطابخ</a></p></div></section>' + footBlock();
    }
    var lines = t.lines.map(function (l) {
      var jt = l.type === 'journey' ? findJourney(l.id) : null;
      var jds = jt ? journeyDishes(jt).slice(0, 4) : [];
      var thumb = l.type === 'journey'
        ? (jds.length
            ? '<div class="frame jmini">' + jds.map(function (p) {
                return '<img src="' + esc(p.image || '') + '" alt="" onerror="this.style.display=\'none\'">';
              }).join('') + '</div>'
            : '<div class="frame"><div class="frame__ph"><svg viewBox="0 0 200 200"><rect width="200" height="200" fill="#0E3B2E"/>' +
              '<g fill="#F6EDDA" opacity=".9"><circle cx="100" cy="88" r="34" fill="none" stroke="#F6EDDA" stroke-width="3"/>' +
              '<path d="M66 150h68l-8-18H74z" fill="#E85D1F"/></g></svg></div></div>')
        : photo(l.product, '');
      return '<div class="line">' +
        '<div class="line__thumb">' + thumb + '</div>' +
        '<div class="line__body"><h4>' + esc(l.name) + '</h4>' +
          '<p>' + (l.type === 'journey' ? '٥ أطباق · ' + esc(l.sub) : esc(l.product.cuisineName) + ' · ' + esc(l.weight||l.product.weight)) + '</p>' +
          '<p class="price" style="margin-top:4px">' + moneyP(l.price) + '</p></div>' +
        '<div class="line__ctl">' +
          '<div class="qty"><button data-act="c-dec" data-key="' + esc(l.key) + '" aria-label="قلّل">' + icon('minus', 15) + '</button>' +
          '<span>' + ar(l.qty) + '</span><button data-act="c-inc" data-key="' + esc(l.key) + '" aria-label="زوّد">' + icon('plus', 15) + '</button></div>' +
          '<button class="line__rm" data-act="c-rm" data-key="' + esc(l.key) + '">شيله</button>' +
        '</div></div>';
    }).join('');

    var cpn = state.coupon;
    var cpnMsg = '';
    if (cpn) {
      var rule = D.coupons.filter(function (c) { return c.code === cpn; })[0];
      if (!rule) cpnMsg = '<div class="warn">' + icon('warn') + '<span>الكود ده مش موجود. شيله أو جرّب كود تاني.</span></div>';
      else if (!t.couponOk) cpnMsg = '<div class="warn">' + icon('warn') + '<span>كود ' + esc(cpn) + ' بيتفعّل لما السلة توصل ' + money(rule.min) + '.</span></div>';
      else cpnMsg = '<div class="pill pill--ok" style="margin-top:6px">كود ' + esc(cpn) + ' شغّال — ' + esc(rule.note) + '</div>';
    }

    var areaOpts = '<option value="">اختار المنطقة — إجباري عشان نحسب التوصيل</option>' + D.areaList.map(function (a) {
      return '<option value="' + esc(a.id) + '"' + (state.customer.areaId === a.id ? ' selected' : '') + '>' + esc(a.name) + ' — ' + money(a.fee) + '</option>';
    }).join('');

    return '<section class="cart">' +
      '<div>' +
        '<div class="sec__head"><div><h2>السلة</h2><p>' + count(cartCount(), W.thing) + ' في السلة</p></div>' +
        '<button class="sec__link" data-act="c-clear" style="color:var(--danger)">فضّي السلة</button></div>' +
        '<div class="cart__list">' + lines + '</div>' +
        '<div class="panel" style="margin-top:12px"><h2>منطقة التوصيل</h2>' +
          '<div class="field"><label for="areaSel">المنطقة</label><select id="areaSel" data-act="pick-area">' + areaOpts + '</select>' +
          '<small>رسوم التوصيل بتتحدد حسب المنطقة. فوق ' + money(D.brand.freeOver) + ' توصيل مجاني.</small></div>' +
        '</div>' +
      '</div>' +
      '<div class="cart__side"><div class="summary">' +
        '<h2>الحساب</h2>' + provNote() +
        '<div class="srow"><span>المجموع</span><b>' + moneyP(t.sub) + '</b></div>' +
        '<div class="srow"><span>التوصيل' + (t.area ? ' (' + esc(t.area.name) + ')' : '') + '</span><b>' + (t.area ? (t.fee ? money(t.fee) : 'مجاني') : 'يتحدد بعد المنطقة') + '</b></div>' +
        (t.disc ? '<div class="srow srow--off"><span>خصم كود ' + esc(state.coupon) + '</span><b>- ' + moneyP(t.disc) + '</b></div>' : '') +
        '<div class="srow srow--total"><span>الإجمالي</span><b>' + moneyP(t.total) + '</b></div>' +
        '<div class="coupon"><input id="cpnInput" placeholder="كود خصم" value="' + esc(cpn || '') + '" aria-label="كود خصم">' +
          '<button class="btn btn--ghost btn--sm" data-act="apply-coupon">طبّق</button></div>' +
        cpnMsg +
        (t.sub < D.brand.minOrder ? '<div class="warn" style="margin-top:10px">' + icon('warn') + '<span>أقل أوردر ' + money(D.brand.minOrder) + '. السلة أقل بـ ' + money(D.brand.minOrder - t.sub) + ' — تقدر تكمّل عادي، بس ده تنبيه.</span></div>' : '') +
        '<a class="btn btn--cta btn--block" href="#/checkout" style="margin-top:12px">كمّل الطلب ' + icon('next', 18) + '</a>' +
        '<p class="note" style="margin-top:10px">' + icon('lock') + '<span>الطلب بيتحفظ على جهازك، وبيتبعت على واتساب للتأكيد. مفيش دفع أونلاين — بتدفع عند الاستلام.</span></p>' +
        '<p class="note" style="margin-top:8px">' + icon('star') + '<span>هتاخد ' + count(t.points, W.point) + ' من الأوردر ده.</span></p>' +
      '</div></div>' +
      '</section>' + footBlock();
  }

  /* ---------------- الإتمام ---------------- */
  function viewCheckout() {
    var t = totals(), c = state.customer;
    if (!t.lines.length) {
      return '<section class="sec"><div class="empty">' + window.Mascot.mini('empty', 150) +
        '<h3>مفيش حاجة تكمّلها</h3><p>السلة فاضية. اختار أصناف الأول وبعدين تعالى هنا.</p>' +
        '<p style="margin-top:12px"><a class="btn btn--cta" href="#/catalog">الكتالوج</a></p></div></section>';
    }
    var areaOpts = '<option value="">اختار المنطقة</option>' + D.areaList.map(function (a) {
      return '<option value="' + esc(a.id) + '"' + (c.areaId === a.id ? ' selected' : '') + '>' + esc(a.name) + ' — ' + money(a.fee) + '</option>';
    }).join('');
    var wa = (D.brand.whatsapp || '').replace(/\D/g, '');
    return '<section class="sec"><div class="sec__head"><div><h2>إتمام الطلب</h2><p>خطوتين: بياناتك، وبعدين تأكيد على واتساب</p></div>' +
      '<button class="btn btn--ghost btn--sm" data-act="back">' + icon('back', 16) + ' رجوع للسلة</button></div>' +
      '<div class="cart" style="margin-top:0"><div>' +
        '<div class="panel"><h2>بيانات التوصيل</h2>' +
          '<div class="form">' +
            '<div class="field"><label for="coName">الاسم</label><input id="coName" value="' + esc(c.name) + '" autocomplete="name" placeholder="اسمك إيه؟"></div>' +
            '<div class="grid2">' +
              '<div class="field"><label for="coPhone">الموبايل</label><input id="coPhone" value="' + esc(c.phone) + '" inputmode="tel" autocomplete="tel" placeholder="01xxxxxxxxx"></div>' +
              '<div class="field"><label for="coArea">المنطقة</label><select id="coArea">' + areaOpts + '</select></div>' +
            '</div>' +
            '<div class="field"><label for="coAddr">العنوان بالتفصيل</label><textarea id="coAddr" rows="2" placeholder="شارع، رقم عمارة، دور، علامة مميزة">' + esc(c.address) + '</textarea></div>' +
            '<div class="field"><label for="coNote">ملاحظات للمطبخ (اختياري)</label><input id="coNote" value="' + esc(c.note) + '" placeholder="مثال: من غير شطة، اتصل قبل الوصول"></div>' +
          '</div>' +
        '</div>' +
        '<div class="panel"><h2>طريقة الدفع</h2>' +
          '<div class="pay"><div class="payopt is-on" aria-checked="true" style="cursor:default">' +
            '<span class="payopt__dot"></span><div><b>دفع عند الاستلام</b><small>بتدفع للمندوب كاش لما الأوردر يوصلك.</small></div></div></div>' +
          '<p class="note" style="margin-top:10px">' + icon('lock') + '<span>مفيش دفع أونلاين على الموقع. الدفع للمندوب عند التسليم.</span></p>' +
        '</div>' +
      '</div>' +
      '<div class="cart__side"><div class="summary">' +
        '<h2>ملخص الطلب</h2>' + provNote() +
        t.lines.map(function (l) {
          return '<div class="srow"><span>' + ar(l.qty) + ' × ' + esc(l.name) + '</span><b>' + moneyP(l.price * l.qty) + '</b></div>';
        }).join('') +
        '<div class="srow" style="border-top:1px solid var(--line);padding-top:8px"><span>المجموع</span><b>' + moneyP(t.sub) + '</b></div>' +
        (t.disc ? '<div class="srow srow--off"><span>خصم</span><b>- ' + moneyP(t.disc) + '</b></div>' : '') +
        '<div class="srow"><span>التوصيل</span><b>' + (t.area ? (t.fee ? money(t.fee) : 'مجاني') : 'يتحدد بعد المنطقة') + '</b></div>' +
        '<div class="srow srow--total"><span>الإجمالي</span><b>' + moneyP(t.total) + '</b></div>' +
        '<button class="btn btn--cta btn--block" data-act="place-order" style="margin-top:12px">' + icon('wa', 18) + ' جهّز الطلب وابعته على واتساب</button>' +
        '<p class="note" style="margin-top:10px">' + icon('wa') + '<span>' +
          (wa ? 'هيتفتح واتساب المطبخ برسالة فيها كل تفاصيل الطلب، والأوردر بيتسجل في البرنامج برقم تقدر تتابعه بيه.' :
                'هنجهّزلك نص الطلب تبعته بنفسك — رقم واتساب المطبخ مش متسجل في البرنامج.') +
        '</span></p>' +
        '<p class="note" style="margin-top:8px">' + icon('star') + '<span>الأوردر ده بيدّيك ' + count(t.points, W.point) + '.</span></p>' +
      '</div></div></div>' +
      '</section>' + footBlock();
  }

  function orderText(o) {
    var b = D.brand, out = [];
    function num(n) { return ar(String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u066C')); }
    var dt = new Date(o.at);
    var stamp = num(dt.getDate()) + '/' + num(dt.getMonth() + 1) + '/' + num(dt.getFullYear()) + ' — ' +
      num((dt.getHours() % 12) || 12) + ':' + num(('0' + dt.getMinutes()).slice(-2)) + (dt.getHours() >= 12 ? ' م' : ' ص');
    out.push('طلب من ' + b.name + ' — نسخة العميل');
    out.push('وقت الإرسال: ' + stamp);
    out.push('الاسم: ' + o.customer.name);
    out.push('الموبايل: ' + ar(o.customer.phone));
    out.push('العنوان: ' + o.customer.address + (o.customer.areaName ? ' — ' + o.customer.areaName : ''));
    if (o.customer.note) out.push('ملاحظات: ' + o.customer.note);
    out.push('— الطلب —');
    o.lines.forEach(function (l) { out.push(l.name + ' × ' + ar(l.qty) + ' = ' + num(l.price * l.qty) + ' ج.م'); });
    out.push('المجموع: ' + num(o.sub) + ' ج.م');
    if (o.disc) out.push('خصم: ' + num(o.disc) + ' ج.م');
    out.push('التوصيل: ' + (o.fee ? num(o.fee) + ' ج.م' : (o.customer.areaName ? 'مجاني' : 'يتحدد حسب المنطقة')));
    out.push('الإجمالي: ' + num(o.total) + ' ج.م');
    out.push('الدفع: ' + ({ wallet:'محفظة إلكترونية / إنستاباي', transfer:'تحويل / إنستاباي', credit:'طلب آجل — بيتأكد مع المحاسب' }[o.pay] || 'عند الاستلام'));
    if (o.customer.contact) out.push('المسؤول: ' + o.customer.contact + (o.customer.type ? ' — ' + o.customer.type : ''));
    if (o.customer.invoice) out.push('فاتورة ضريبية: مطلوبة — هيتبعت رقم الضريبة على واتساب');
    return out.join('\n');
  }

  function placeOrder() {
    var name = ($('#coName') || {}).value || '', phone = ($('#coPhone') || {}).value || '';
    var addr = ($('#coAddr') || {}).value || '', areaId = ($('#coArea') || {}).value || '';
    var note = ($('#coNote') || {}).value || '';
    var bad = [];
    var phoneNorm = unar(phone);
    [['coName', name.trim().length >= 2], ['coPhone', /^01[0-9]{9}$/.test(phoneNorm)],
     ['coAddr', addr.trim().length >= 6], ['coArea', !!areaId]].forEach(function (x) {
      var el = $('#' + x[0]);
      if (!el) return;
      if (!x[1]) { el.setAttribute('aria-invalid', 'true'); bad.push(el); }
      else el.removeAttribute('aria-invalid');
    });
    if (bad.length) {
      bad[0].focus();
      toast('كمّل البيانات الناقصة (الاسم، موبايل ١١ رقم، العنوان، المنطقة) — الطلب زي ما هو', 'warn');
      return;
    }
    state.customer = { name:name.trim(), phone:phoneNorm, address:addr.trim(), areaId:areaId, note:note.trim() };
    var t = totals();
    var now = new Date();
    var code = 'KL-' + now.getFullYear().toString().slice(2) + String(now.getMonth() + 1).padStart(2, '0') +
               String(now.getDate()).padStart(2, '0') + '-' + String(Math.floor(Math.random() * 900) + 100);
    var copy = {
      code: code, at: now.toISOString(), channel: 'web', pay: 'cod', status: 'new', localCopy: false,
      lines: t.lines.map(function (l) {
        return { id:l.id, type:l.type, name:l.name, price:l.price, qty:l.qty, components:l.components || null };
      }),
      sub: t.sub, disc: t.disc, fee: t.fee, total: t.total, coupon: state.coupon || '',
      customer: { name:state.customer.name, phone:state.customer.phone, address:state.customer.address,
                  areaName: t.area ? t.area.name : '', note: state.customer.note },
      points: t.points, history: [{ status:'new', at: now.toISOString() }]
    };
    state.orders.unshift(copy);
    t.lines.forEach(function (l) { if (l.type === 'item') decStock(l.id, l.qty); });
    state.lastOrder = code;
    state.cart = []; state.coupon = null;
    save(); syncChrome();
    var link = waLink(orderText(copy));
    if (link) window.open(link, '_blank');
    go('#/sent?code=' + encodeURIComponent(code));
  }

  /* ---------- شاشة «طلبك جاهز»: تحويل واتساب، مش تأكيد استلام ---------- */
  function viewSent(code) {
    var o = state.orders.filter(function (x) { return x.code === code; })[0];
    if (!o) return notFound('مفيش نسخة طلب بالرقم ده');
    var txt = orderText(o), link = waLink(txt);
    return '<section class="sec"><div class="sec__head"><div><h2>طلبك جاهز — ابعته على واتساب</h2>' +
      '<p>آخر خطوة: تبعت الرسالة للمطبخ.</p></div></div>' +
      '<div class="panel" style="border:2px solid var(--orange)">' +
        '<h2 style="color:var(--orange)">اتسجل في البرنامج — فاضل تبعت الرسالة</h2>' +
        '<p style="font-size:13.5px">رقم الأوردر <b>' + esc(o.code) + '</b> محفوظ عندك، وتقدر تتابع حالته من «تتبع طلب». المطبخ يعرف بالأوردر أول ما تبعت الرسالة على واتساب — الرد والتأكيد على نفس المحادثة.</p>' +
        (link
          ? '<a class="btn btn--cta btn--block" href="' + link + '" target="_blank" rel="noopener" style="margin-top:12px">' + icon('wa', 18) + ' ابعته على واتساب دلوقتي</a>'
          : '<div class="warn" style="margin-top:12px">' + icon('warn') + '<span>رقم واتساب المطبخ لسه متسجلش في البرنامج. انسخ نص الطلب وابعته بنفسك، أو سجّل الرقم من لوحة المالك ← البيانات.</span></div>' +
            '<button class="btn btn--cta btn--block" data-act="copy-order" data-id="' + esc(o.code) + '" style="margin-top:10px">' + icon('copy', 18) + ' انسخ نص الطلب</button>') +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">' +
          '<a class="btn btn--ghost btn--sm" href="#/track?code=' + esc(o.code) + '">تابع الأوردر</a>' +
          '<a class="btn btn--ghost btn--sm" href="#/catalog">اطلب حاجة كمان</a>' +
        '</div>' +
      '</div>' +
      '<div class="panel"><h2>الرسالة اللي هتتبعت</h2>' +
        '<pre style="white-space:pre-wrap;font-family:Tajawal,sans-serif;font-size:13px;background:var(--cream);border-radius:12px;padding:12px;margin:0">' + esc(txt) + '</pre>' +
        '<p class="note" style="margin-top:10px">' + icon('lock') + '<span>الطلب محفوظ في البرنامج على الجهاز ده. عشان يوصل للمطبخ، لازم تبعت رسالة واتساب.</span></p>' +
      '</div>' +
      '</section>' + footBlock();
  }

  function decStock(pid, qty) {
    var p = byId(pid);
    if (!p) return;
    var cur = p.stock == null ? 20 : p.stock;
    state.overrides[pid] = Object.assign({}, state.overrides[pid], { stock: Math.max(0, cur - qty) });
  }

  /* ---------------- تتبع الطلب ---------------- */
  function viewTrack(code) {
    code = code || state.lastOrder;
    var o = state.orders.filter(function (x) { return x.code === code; })[0] || null;
    if (!o) {
      return '<section class="sec"><div class="empty">' + window.Mascot.mini('search', 160) +
        '<h3>تابع أوردرك</h3><p>اكتب رقم الأوردر اللي وصلك (زي KL-261226-123) وشوف هو وصل لفين.</p>' +
        '<div class="coupon" style="max-width:340px;margin:14px auto 0"><input id="trackCode" placeholder="KL-..." aria-label="رقم الأوردر">' +
        '<button class="btn btn--ghost btn--sm" data-act="track-go">تابع</button></div>' +
        (state.orders.length ? '<p style="margin-top:14px;font-size:12px">آخر أوردر ليك: <a href="#/track?code=' + esc(state.orders[0].code) + '" style="text-decoration:underline">' + esc(state.orders[0].code) + '</a></p>' : '') +
        '</div></section>' + footBlock();
    }
    var idx = D.statuses.map(function (s) { return s.id; }).indexOf(o.status);
    var steps = D.statuses.filter(function (s) { return s.id !== 'copy'; }).map(function (s, i) {
      var done = i <= idx;
      var hist = o.history.filter(function (h) { return h.status === s.id; })[0];
      var when = hist ? new Date(hist.at) : null;
      return '<div class="ostep ' + (i < idx ? 'is-done' : (i === idx ? 'is-now' : 'is-pending')) + '">' +
        '<span class="ostep__dot">' + icon(i === 3 ? 'check' : (i === 2 ? 'truck' : (i === 1 ? 'box' : 'inbox')), 17) + '</span>' +
        '<div><b>' + esc(s.label) + '</b><small>' + esc(s.desc) +
        (when ? ' · ' + esc(when.toLocaleTimeString('ar-EG', { hour:'2-digit', minute:'2-digit' })) : '') + '</small></div></div>';
    }).join('');
    var wa = waNum();
    var txt = orderText(o);
    var waLink = wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(txt) : '';
    return '<section class="sec track">' +
      '<div class="sec__head"><div><h2>أوردرك</h2><p>' + esc(o.customer.name) + ' · ' + esc(o.customer.areaName || '') + '</p></div>' +
      '<a class="sec__link" href="#/catalog">اطلب تاني</a></div>' +
      '<div class="ocode"><div><small>رقم الأوردر</small><b>' + esc(o.code) + '</b></div>' +
        '<span class="pill ' + (o.status === 'done' ? 'pill--ok' : 'pill--orange') + '">' + esc((D.statuses.filter(function (s) { return s.id === o.status; })[0] || {}).label || o.status) + '</span></div>' +
      '<div class="panel"><h2>الحالة</h2><div class="osteps">' + steps + '</div></div>' +
      '<div class="panel"><h2>تفاصيل الطلب</h2>' +
        o.lines.map(function (l) { return '<div class="srow"><span>' + ar(l.qty) + ' × ' + esc(l.name) + '</span><b>' + moneyP(l.price * l.qty) + '</b></div>'; }).join('') +
        (o.disc ? '<div class="srow srow--off"><span>خصم</span><b>- ' + moneyP(o.disc) + '</b></div>' : '') +
        '<div class="srow"><span>التوصيل</span><b>' + (o.fee ? money(o.fee) : 'مجاني') + '</b></div>' +
        '<div class="srow srow--total"><span>الإجمالي</span><b>' + moneyP(o.total) + '</b></div>' +
        '<p style="margin-top:10px;font-size:12px;color:var(--muted)">' + esc(o.customer.address) + '</p>' +
        '<p style="font-size:12px;color:var(--muted)">الدفع: ' + (o.pay === 'wallet' ? 'محفظة إلكترونية / إنستاباي' : 'عند الاستلام') + '</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">' +
          (waLink ? '<a class="btn btn--cta btn--sm" href="' + waLink + '" target="_blank" rel="noopener">' + icon('wa', 16) + ' ابعت الأوردر على واتساب</a>' :
            '<button class="btn btn--ghost btn--sm" disabled>' + icon('wa', 16) + ' واتساب المتجر لسه متسجلش</button>') +
          '<button class="btn btn--ghost btn--sm" data-act="copy-order" data-id="' + esc(o.code) + '">' + icon('copy', 16) + ' انسخ نص الطلب</button>' +
        '</div>' +
        '<p class="note" style="margin-top:10px">' + icon('lock') + '<span>الحالة بتتحدّث من المطبخ. الأوردر والتتبع محفوظين في البرنامج على الجهاز اللي اتعمل عليه الطلب.</span></p>' +
      '</div>' +
      '</section>' + footBlock();
  }

  function notFound(msg) {
    return '<section class="sec"><div class="empty">' + window.Mascot.mini('search', 150) +
      '<h3>' + esc(msg || 'الصفحة دي مش موجودة') + '</h3><p>يمكن اللينك قديم. ارجع للرئيسية أو الكتالوج.</p>' +
      '<p style="margin-top:12px"><a class="btn btn--cta" href="#/home">الرئيسية</a></p></div></section>';
  }

  /* ---------------- لوحة المالك ---------------- */
  function viewAdminGate() {
    if (adminUnlocked) return viewAdmin();
    return '<section class="sec"><div class="panel" style="max-width:420px;margin:26px auto">' +
      '<h2>لوحة المالك</h2><p style="font-size:13px">الصفحة دي لصاحب المطبخ بس. اكتب كود الدخول.</p>' +
      '<div class="field" style="margin-top:12px"><label for="admCode">كود الدخول</label>' +
      '<input id="admCode" inputmode="numeric" autocomplete="off" placeholder="••••"></div>' +
      '<button class="btn btn--cta btn--block" data-act="admin-go" style="margin-top:12px">دخول</button>' +
      '<p class="note" style="margin-top:10px">' + icon('lock') + '<span>الكود محفوظ في بيانات البرنامج وبيتغيّر من هناك.</span></p>' +
      '</div></section>' + footBlock();
  }

  function viewAdmin() {
    var tab = state.adminTab || 'overview';
    var tabs = [['overview','نظرة عامة'],['items','الأصناف'],['orders','الطلبات'],['reports','التقارير'],['channels','القنوات'],['data','البيانات']];
    return '<section class="admin">' +
      '<div class="sec__head"><div><h2>لوحة المالك</h2><p>كل حاجة بتتعدّل من هنا — والأصناف والأسعار بتتحفظ على الجهاز</p></div>' +
        '<button class="btn btn--ghost btn--sm" data-act="backup">' + icon('dl', 16) + ' نسخة احتياطية</button></div>' +
      '<div class="admin__tabs" role="tablist">' + tabs.map(function (t) {
        return '<button role="tab" aria-selected="' + (tab === t[0]) + '" data-act="adm-tab" data-id="' + t[0] + '">' + t[1] + '</button>';
      }).join('') + '</div>' +
      (tab === 'overview' ? adminOverview() : tab === 'items' ? adminItems() :
       tab === 'orders' ? adminOrders() : tab === 'reports' ? adminReports() :
       tab === 'data' ? adminData() : adminChannels()) +
      '</section>' + footBlock();
  }

  function dayKey(iso) { return (iso || '').slice(0, 10); }
  function adminOverview() {
    var todayK = new Date().toISOString().slice(0, 10);
    var todays = state.orders.filter(function (o) { return dayKey(o.at) === todayK; });
    var sales = state.orders.reduce(function (a, o) { return a + o.total; }, 0);
    var avg = state.orders.length ? Math.round(sales / state.orders.length) : 0;
    var low = allProducts().filter(function (p) { return p.stock != null && p.stock <= 3; });
    var recent = state.orders.slice(0, 5);
    return '<div class="kpis">' +
        '<div class="kpi kpi--accent"><b>' + ar(todays.length) + '</b><span>طلبات النهاردة</span></div>' +
        '<div class="kpi"><b>' + moneyP(todays.reduce(function (a, o) { return a + o.total; }, 0)) + '</b><span>مبيعات النهاردة</span></div>' +
        '<div class="kpi"><b>' + moneyP(avg) + '</b><span>متوسط الأوردر</span></div>' +
        '<div class="kpi"><b>' + ar(low.length) + '</b><span>أصناف مخزونها قليل</span></div>' +
      '</div>' +
      '<div class="admin__cols" style="margin-top:14px">' +
        '<div class="panel"><h2>آخر الطلبات</h2>' +
          (recent.length ? '<div class="scrollx"><table class="tbl"><thead><tr><th>الأوردر</th><th>العميل</th><th>القناة</th><th>الإجمالي</th><th>الحالة</th></tr></thead><tbody>' +
            recent.map(function (o) {
              return '<tr><td class="num">' + esc(o.code) + '</td><td>' + esc(o.customer.name) + '</td>' +
                '<td>' + esc(D.channelMap[o.channel] || o.channel) + '</td><td class="num">' + moneyP(o.total) + '</td>' +
                '<td>' + esc((D.statuses.filter(function (s) { return s.id === o.status; })[0] || {}).label || o.status) + '</td></tr>';
            }).join('') + '</tbody></table></div>'
          : '<p style="font-size:13px;color:var(--muted)">مفيش طلبات لسه. أول أوردر بيظهر هنا فورًا.</p>') +
        '</div>' +
        '<div class="panel"><h2>مخزون قليل</h2>' +
          (low.length ? low.slice(0, 6).map(function (p) {
            return '<div class="srow"><span>' + esc(p.name) + '</span><b>' + ar(p.stock) + ' متبقي</b></div>';
          }).join('') : '<p style="font-size:13px;color:var(--muted)">كل الأصناف مخزونها كويس.</p>') +
          '<p class="note" style="margin-top:10px">' + icon('warn') + '<span>المخزون هنا تقريبي وبيقل تلقائي مع كل أوردر من أي قناة. عدّله من تاب الأصناف بعد الجرد.</span></p>' +
        '</div>' +
      '</div>';
  }

  function adminItems() {
    var list = allProducts();
    var rows = list.map(function (p) {
      return '<div class="adm-item" style="margin-bottom:8px">' +
        '<div>' + photo(p, '') + '</div>' +
        '<div><b>' + esc(p.name) + '</b><small>' + esc(p.cuisineName) + ' · ' + esc(p.kindLabel) + ' · ' + esc(p.weight) +
          (p.active === false ? ' · <span style="color:var(--danger)">متوقف</span>' : '') + '</small>' +
          '<small style="display:block;margin-top:2px">' + moneyP(p.price) + ' · مخزون ' + ar(p.stock == null ? 0 : p.stock) + '</small></div>' +
        '<button class="roundbtn" data-act="edit-item" data-id="' + esc(p.id) + '" aria-label="عدّل ' + esc(p.name) + '">' + icon('edit', 18) + '</button>' +
      '</div>';
    }).join('');
    return '<div class="panel"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px">' +
      '<h2 style="margin:0">الأصناف (' + ar(list.length) + ')</h2>' +
      '<button class="btn btn--cta btn--sm" data-act="new-item">' + icon('plus', 16) + ' صنف جديد</button></div>' +
      '<p class="note" style="margin-bottom:12px">' + icon('warn') + '<span>الأسعار اللي عليها «مبدئي» في ملف البيانات محتاجة مراجعتك. عدّلها من هنا أو من data.js.</span></p>' +
      rows + '</div>';
  }

  function adminOrders() {
    var chs = [{ id:'all', label:'كل القنوات' }].concat(D.channels);
    var list = state.orders.filter(function (o) { return state.channelFilter === 'all' || o.channel === state.channelFilter; });
    return '<div class="warn" style="margin-bottom:10px">' + icon('warn') + '<span><b>الطلبات بتوصلك على واتساب.</b> اللي هنا: نسخ العملاء المحفوظة على الجهاز ده + طلبات بتسجّلها إنت بنفسك. مفيش استلام أوتوماتيك لحد ما يتم ربط سيرفر.</span></div>' +
      '<div class="panel">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">' +
        '<h2 style="margin:0">الطلبات (' + ar(list.length) + ')</h2>' +
        '<button class="btn btn--ghost btn--sm" data-act="import-open">' + icon('up', 16) + ' طلب من قناة تانية</button></div>' +
      '<div class="chips" style="margin-bottom:10px">' + chs.map(function (c) {
        return '<button class="chip" aria-pressed="' + (state.channelFilter === c.id) + '" data-act="adm-channel" data-id="' + c.id + '">' + esc(c.label) + '</button>';
      }).join('') + '</div>' +
      (list.length ? '<div class="scrollx"><table class="tbl"><thead><tr><th>مرجع محلي</th><th>التاريخ</th><th>العميل</th><th>القناة</th><th>الإجمالي</th><th>متابعة</th></tr></thead><tbody>' +
        list.map(function (o) {
          return '<tr><td class="num">' + esc(o.code) + '</td>' +
            '<td class="num">' + esc(dayKey(o.at)) + '</td><td>' + esc(o.customer.name) + '<br><small style="color:var(--muted)">' + esc(o.customer.phone) + '</small></td>' +
            '<td>' + esc(D.channelMap[o.channel] || o.channel) + '</td><td class="num">' + moneyP(o.total) + '</td>' +
            '<td><select data-act="set-status" data-id="' + esc(o.code) + '" aria-label="متابعة داخلية ' + esc(o.code) + '">' +
              D.statuses.map(function (s) { return '<option value="' + s.id + '"' + (o.status === s.id ? ' selected' : '') + '>' + esc(s.label) + '</option>'; }).join('') +
            '</select></td></tr>';
        }).join('') + '</tbody></table></div>'
      : '<p style="font-size:13px;color:var(--muted)">مفيش طلبات في القناة دي.</p>') +
      '<p class="note" style="margin-top:12px">' + icon('check') + '<span>عمود الحالة ده متابعة داخلية عندك، مش تتبع بيشوفه العميل. الطلبات المسجّلة يدويًا بتخصم من المخزون؛ نسخ العملاء لأ.</span></p>' +
      '</div>';
  }

  function adminReports() {
    var days = [], i, d;
    for (i = 6; i >= 0; i--) {
      d = new Date(); d.setDate(d.getDate() - i);
      days.push({ k: d.toISOString().slice(0, 10), label: ['الأحد','الاتنين','التلات','الأربع','الخميس','الجمعة','السبت'][d.getDay()], total: 0, n: 0 });
    }
    state.orders.forEach(function (o) {
      var row = days.filter(function (x) { return x.k === dayKey(o.at); })[0];
      if (row) { row.total += o.total; row.n += 1; }
    });
    var max = Math.max.apply(null, days.map(function (x) { return x.total; }).concat([1]));
    var counts = {};
    state.orders.forEach(function (o) {
      o.lines.forEach(function (l) { counts[l.name] = (counts[l.name] || 0) + l.qty; });
    });
    var top = Object.keys(counts).map(function (k) { return { name:k, n:counts[k] }; })
      .sort(function (a, b) { return b.n - a.n; }).slice(0, 5);
    var weekTotal = days.reduce(function (a, x) { return a + x.total; }, 0);
    return '<div class="admin__cols">' +
      '<div class="panel"><h2>مبيعات آخر ٧ أيام</h2>' +
        '<div class="srow"><span>إجمالي الأسبوع</span><b>' + moneyP(weekTotal) + '</b></div>' +
        '<div class="bars" style="margin-top:12px">' + days.map(function (x) {
          return '<div class="bar"><div><div style="display:flex;justify-content:space-between;font-size:11px;color:var(--muted)">' +
            '<span>' + x.label + '</span><span>' + (x.total ? moneyP(x.total) : '—') + '</span></div>' +
            '<div class="bar__track" style="margin-top:3px"><div class="bar__fill" style="width:' + Math.round(x.total / max * 100) + '%"></div></div></div>' +
            '<div style="text-align:center;font-weight:800;font-size:13px">' + ar(x.n) + '</div></div>';
        }).join('') + '</div></div>' +
      '<div class="panel"><h2>الأكثر مبيعًا</h2>' +
        (top.length ? top.map(function (t, ix) {
          return '<div class="srow"><span>' + ar(ix + 1) + '. ' + esc(t.name) + '</span><b>' + ar(t.n) + ' طلب</b></div>';
        }).join('') : '<p style="font-size:13px;color:var(--muted)">لسه مفيش مبيعات تتسجل. أول ما تبيع، الترتيب بيظهر هنا.</p>') +
        '<p class="note" style="margin-top:12px">' + icon('chart') + '<span>الأرقام دي من الطلبات المحفوظة على الجهاز ده. لو المالك فتح البرنامج من موبايل تاني، الأرقام بتبدأ من جديد — خد نسخة احتياطية.</span></p>' +
      '</div></div>';
  }

  function adminChannels() {
    var st = [
      { id:'web', on:true, note:'شغّال من الموقع نفسه' },
      { id:'whatsapp', on:!!(D.brand.whatsapp || '').replace(/\D/g, ''), note:(D.brand.whatsapp ? 'رقم متسجل' : 'سجّل رقم واتساب في data.js') },
      { id:'tiktok', on:false, note:'محتاج TikTok Shop + موافقة المنصة' },
      { id:'instagram', on:false, note:'محتاج Instagram Shopping + مراجعة' },
      { id:'facebook', on:false, note:'محتاج Facebook Shop + مراجعة' },
      { id:'walkin', on:true, note:'بتسجّله من «طلب من قناة تانية»' }
    ];
    return '<div class="panel"><h2>قنوات البيع</h2>' +
      '<p style="font-size:13px;color:var(--muted);margin-bottom:10px">الطلبات من كل القنوات بتدخل جدول واحد، والمخزون واحد بيقلّ للكل.</p>' +
      st.map(function (c) {
        return '<div class="chan" style="margin-bottom:7px"><span class="chan__dot ' + (c.on ? 'on' : 'off') + '"></span>' +
          '<b style="font-size:13px">' + esc(D.channelMap[c.id]) + '</b><span style="color:var(--muted);font-size:11.5px">' + esc(c.note) + '</span></div>';
      }).join('') +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">' +
        '<button class="btn btn--ghost btn--sm" data-act="feed-json">' + icon('dl', 16) + ' فيد المنتجات (JSON)</button>' +
        '<button class="btn btn--ghost btn--sm" data-act="feed-csv">' + icon('dl', 16) + ' كتالوج (CSV)</button>' +
        '<button class="btn btn--ghost btn--sm" data-act="backup">' + icon('dl', 16) + ' نسخة احتياطية</button>' +
        '<button class="btn btn--ghost btn--sm" data-act="restore-open">' + icon('up', 16) + ' استرجاع نسخة</button>' +
      '</div>' +
      '<div class="warn" style="margin-top:12px">' + icon('warn') + '<span>تيك توك وإنستجرام وفيسبوك مش متوصلين، ومش هنقلّد اتصال مش موجود. البرنامج بيجهّز الفيد والاستيراد، وإنت بتخلّص موافقة كل منصة. الخطوات في ملف docs/platform-setup.md.</span></div>' +
      '</div>';
  }

  /* ---------------- الرحلات ---------------- */
  function weekJourney() {
    var wk = Math.floor(Date.now() / 604800000);
    return D.journeys[wk % D.journeys.length];
  }
  function viewJourneyDetail(jid) {
    var j = findJourney(jid);
    if (!j) return viewNotFound('#/journey/' + jid);
    var dishes = journeyDishes(j);
    var was = dishes.reduce(function (a, p) { return a + p.price; }, 0);
    var diff = was - j.price;
    return '<section class="sec">' +
      '<a href="#/journey" style="font-size:12.5px;color:var(--muted);text-decoration:underline">→ كل الرحلات</a>' +
      '<div class="jhero">' +
        '<h1>' + esc(j.name) + '</h1>' +
        '<p>' + esc(j.sub) + '</p>' +
        jstrip(j, 5, 'jstrip--hero') +
        '<div class="jhero__foot">' +
          '<span class="jcard__prices"><span class="jcard__plabel">سعر الرحلة</span><span class="jcard__price">' + money(j.price) + '</span><span class="jcard__pold"><span class="jcard__plabel">قيمة الأطباق قبل الخصم</span><s>' + money(was) + '</s></span></span>' +
          '<button class="btn btn--cta" data-act="j-add" data-id="' + esc(j.id) + '">' + icon('plus', 18) + ' ضيف الرحلة للسلة</button>' +
        '</div>' +
        '<p class="jhero__save">' + icon('check', 15) + '<span>توفير ' + money(diff > 0 ? diff : 0) + ' عن شراء الأطباق لوحدها</span></p>' +
      '</div>' +
      '<div class="sec__head" style="margin-top:22px"><div><h3 style="font-family:var(--display);font-size:22px;color:var(--green-900)">أطباق الرحلة</h3>' +
        '<p>' + ar(dishes.length) + ' أطباق من ' + ar(j.cuisines.length) + ' مطابخ — دوس على أي طبق تشوف تفاصيله</p></div></div>' +
      '<div class="pgrid">' + dishes.map(productCard).join('') + '</div>' +
      '<div class="panel" style="margin-top:16px"><h3 style="font-size:16px">إيه اللي في الرحلة؟</h3>' +
        '<div class="jcard__flags" style="margin-bottom:0">' + dishes.map(function (p) {
          return '<span style="background:var(--cream-2);color:var(--ink-2)">' + esc(p.cuisineName) + ' · ' + esc(p.name) + ' · ' + esc(p.weight) + '</span>';
        }).join('') + '</div>' +
      '</div>' +
      '<p class="note" style="margin-top:14px">' + icon('warn') + '<span>سعر الرحلة بيشمل ' + ar(dishes.length) + ' أطباق. المخزون بيقلّ لكل طبق على حدة.</span></p>' +
      '</section>' + footBlock();
  }

  function viewJourney() {
    var wj = weekJourney();
    var cards = D.journeys.map(function (j) {
      var dishes = journeyDishes(j);
      var was = dishes.reduce(function (a, p) { return a + p.price; }, 0);
      return '<div class="jcard">' +
        (j.id === wj.id ? '<span class="pill pill--orange" style="position:absolute;top:14px;inset-inline-start:14px">رحلة الأسبوع</span>' : '') +
        '<h3 style="margin-top:' + (j.id === wj.id ? '26px' : '0') + '"><a href="#/journey/' + esc(j.id) + '" style="color:inherit;text-decoration:none">' + esc(j.name) + '</a></h3>' +
        '<p>' + esc(j.sub) + '</p>' +
        jstrip(j, 4) +
        '<div class="jcard__flags">' + dishes.map(function (p) {
          return '<span>' + esc(p.cuisineName) + ': ' + esc(p.name) + '</span>';
        }).join('') + '</div>' +
        '<div class="jcard__foot jcard__foot--col">' +
          '<span class="jcard__prices"><span class="jcard__plabel">سعر الرحلة</span><span class="jcard__price">' + money(j.price) + '</span><span class="jcard__pold"><span class="jcard__plabel">قيمة الأطباق قبل الخصم</span><s>' + money(was) + '</s></span></span>' +
          '<span class="jcard__btns">' +
            '<a class="btn btn--ghost btn--sm" href="#/journey/' + esc(j.id) + '">شوف الرحلة</a>' +
            '<button class="btn btn--cream btn--sm" data-act="j-add" data-id="' + esc(j.id) + '">' + icon('plus', 16) + ' ضيف الرحلة</button>' +
          '</span>' +
        '</div></div>';
    }).join('');
    return '<section class="sec"><div class="sec__head"><div><h2>رحلات ٥ مطابخ</h2>' +
      '<p>خمس بلاد في أوردر واحد، بسعر أقل من مجموع الأطباق</p></div></div>' +
      '<div class="panel" style="margin-bottom:12px"><h2>رحلة الأسبوع</h2>' +
        '<p>' + esc(wj.name) + ' — ' + esc(wj.sub) + '</p>' +
        jstrip(wj, 5, 'jstrip--panel') +
        '<div style="display:flex;gap:8px;align-items:center;margin-top:10px;flex-wrap:wrap">' +
          '<span class="jcard__prices"><span class="jcard__plabel" style="color:var(--muted)">سعر الرحلة · ٥ أطباق</span><span class="jcard__price" style="color:var(--orange)">' + moneyP(wj.price) + '</span></span>' +
          '<button class="btn btn--cta btn--sm" data-act="j-add" data-id="' + esc(wj.id) + '">ضيفها للسلة</button>' +
          '<span style="font-size:11.5px;color:var(--muted)">بتتغيّر كل أسبوع لوحدها</span>' +
        '</div></div>' +
      provNote() +
      '<div class="jgrid">' + cards + '</div>' +
      '<p class="note" style="margin-top:14px">' + icon('warn') + '<span>سعر الرحلة بيشمل ٥ أطباق (طبق من كل مطبخ). المخزون بيقلّ لكل طبق على حدة.</span></p>' +
      '</section>' + footBlock();
  }

  /* ---------------- نقاط الولاء ---------------- */
  function viewLoyalty() {
    var ph = state.customer.phone || '';
    var pts = ph ? (state.points[ph] || 0) : 0;
    var next = D.loyalty.rewards.filter(function (r) { return r.points > pts; })[0];
    return '<section class="sec"><div class="sec__head"><div><h2>نقاط خلطة</h2><p>كل ١٠ جنيه = نقطة، والنقاط بتتحوّل خصم</p></div></div>' +
      '<div class="loyal">' +
        '<div class="points"><div class="points__ring"></div>' +
          '<h2>رصيدك</h2>' +
          '<div class="points__big">' + ar(pts) + '</div>' +
          '<p style="font-size:12.5px;color:rgba(246,237,218,.8)">' + (ph ? 'على رقم ' + esc(ph) : 'سجّل رقمك في الإتمام عشان النقاط تتحسب') + '</p>' +
          '<p class="tier__title">شرائح المكافآت — كل ما تجمع نقاط أكتر، الخصم يكبر</p>' +
          '<div class="tiers">' + D.loyalty.rewards.map(function (r) {
            return '<div class="tier' + (pts >= r.points ? ' is-hit' : '') + '"><b>' + ar(r.points) + '</b>' + esc(r.label) + '</div>';
          }).join('') + '</div>' +
          (next ? '<p style="font-size:12px;margin-top:12px;color:#F7C9A9">فاضل ' + count(next.points - pts, W.point) + ' وتاخد ' + esc(next.label) + '</p>' : '<p style="font-size:12px;margin-top:12px;color:#F7C9A9">وصلت لأعلى مكافأة — كلّمتنا في الأوردر الجاي</p>') +
        '</div>' +
        '<div class="panel"><h2>إزاي بتتحسب؟</h2>' +
          '<div class="srow"><span>نقطة لكل</span><b>١٠ جنيه</b></div>' +
          '<div class="srow"><span>بتتضاف</span><b>بعد تأكيد الأوردر</b></div>' +
          '<div class="srow"><span>الاستخدام</span><b>خصم على أوردر بعده</b></div>' +
          '<p class="note" style="margin-top:10px">' + icon('star') + '<span>النقاط محفوظة على الجهاز بنفس رقم الموبايل. الاستخدام بيتأكد مع المطبخ على واتساب عشان مفيش دفع أونلاين.</span></p>' +
          (ph ? '<div class="srow" style="margin-top:12px"><span>الرصيد على</span><b>' + esc(ph) + '</b></div>' :
            '<div class="field" style="margin-top:12px"><label for="loyPhone">اعرف رصيدك برقم الموبايل</label>' +
            '<input id="loyPhone" inputmode="tel" value="" placeholder="01xxxxxxxxx">' +
            '<button class="btn btn--ghost btn--sm" data-act="check-points" style="margin-top:8px">اعرض الرصيد</button></div>') +
        '</div>' +
      '</div></section>' + footBlock();
  }

  function viewNotFound(path) {
    return '<section class="sec"><div class="empty">' + window.Mascot.mini('empty', 150) +
      '<h3>الصفحة دي مش موجودة</h3><p>الرابط اللي فتحته (' + esc(path || '#') + ') مش من صفحات البرنامج. يمكن اتكتب غلط أو الصفحة اتشالت.</p>' +
      '<p style="margin-top:12px"><a class="btn btn--cta" href="#/home">الرئيسية</a></p>' +
      '<p style="margin-top:10px"><a class="sec__link" href="#/catalog">الكتالوج</a></p></div></section>' + footBlock();
  }

  function viewAbout() {
    var b = D.brand;
    return '<section class="sec"><div class="sec__head"><div><h2>عننا</h2><p>خلطة — أكل بيتي على أصوله، من إسكندرية</p></div></div>' +
      '<div class="panel"><h2>مين إحنا؟</h2>' +
        '<p>مطبخ في سيدي جابر بيعمل أكل مجهّز على أصوله: عشرين مطبخ من العالم، كل صنف بيتحضّر ويتغلّف في علبة محكمة، ويوصلك بارد أو سخن على حسب اللي تحبه.</p>' +
      '</div>' +
      '<div class="panel"><h2>التوصيل</h2>' +
        '<div class="srow"><span>بنوصّل فين</span><b>إسكندرية كلها</b></div>' +
        '<div class="srow"><span>رسوم التوصيل</span><b>حسب المنطقة، من ٢٠ ج</b></div>' +
        '<div class="srow"><span>توصيل مجاني</span><b>فوق ' + money(b.freeOver) + '</b></div>' +
        '<div class="srow"><span>المواعيد</span><b>' + esc(b.hours) + '</b></div>' +
        '<p class="note" style="margin-top:10px">' + icon('truck') + '<span>' + esc(b.deliveryNote) + '</span></p>' +
      '</div>' +
      '<div class="panel"><h2>الدفع</h2>' +
        '<p>بتدفع للمندوب كاش لما الأوردر يوصلك. مفيش دفع أونلاين على الموقع، والإجمالي بيظهر كامل قبل ما تأكد الطلب.</p>' +
      '</div>' +
      '<div class="panel"><h2>كلّمنا</h2>' +
        '<div class="srow"><span>واتساب</span><b>' + esc(b.phone || '') + '</b></div>' +
        '<div class="srow"><span>مواعيد الرد</span><b>' + esc(b.hours) + '</b></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">' +
          '<a class="btn btn--cta btn--sm" href="' + (waLink('السلام عليكم، عندي سؤال عن خلطة') || '#/catalog') + '" target="_blank" rel="noopener">' + icon('wa', 16) + ' كلّمنا على واتساب</a>' +
          '<a class="btn btn--ghost btn--sm" href="#/catalog">اتفرج على الأصناف</a>' +
        '</div>' +
      '</div>' +
      '</section>' + footBlock();
  }

  /* ---------------- الشيت (نافذة تحت) ---------------- */
  function openSheet(title, body) {
    var s = $('#sheet');
    s.innerHTML = '<div class="sheet__inner"><div class="sheet__head"><h2>' + title + '</h2>' +
      '<button class="roundbtn" data-act="close-sheet" aria-label="اقفل">' + icon('close', 18) + '</button></div>' + body + '</div>';
    s.hidden = false;
  }
  function closeSheet() { var s = $('#sheet'); s.hidden = true; s.innerHTML = ''; }

  function itemForm(p) {
    var cuisines = D.cuisines.concat(D.ranges);
    return '<div class="form">' +
      '<div class="field"><label for="itName">اسم الصنف</label><input id="itName" value="' + esc(p ? p.name : '') + '"></div>' +
      '<div class="grid2">' +
        '<div class="field"><label for="itCuisine">المطبخ</label><select id="itCuisine">' + cuisines.map(function (c) {
          return '<option value="' + esc(c.id) + '"' + (p && p.cuisineId === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>';
        }).join('') + '</select></div>' +
        '<div class="field"><label for="itKind">النوع</label><select id="itKind">' + Object.keys(D.kinds).map(function (k) {
          return '<option value="' + k + '"' + (p && p.kind === k ? ' selected' : '') + '>' + esc(D.kinds[k].label) + '</option>';
        }).join('') + '</select></div>' +
      '</div>' +
      '<div class="grid2">' +
        '<div class="field"><label for="itPrice">السعر (جنيه)</label><input id="itPrice" inputmode="numeric" value="' + (p ? p.price : '') + '"></div>' +
        '<div class="field"><label for="itStock">المخزون</label><input id="itStock" inputmode="numeric" value="' + (p && p.stock != null ? p.stock : 0) + '"></div>' +
      '</div>' +
      '<div class="grid2">' +
        '<div class="field"><label for="itWeight">الوزن</label><input id="itWeight" value="' + esc(p ? p.weight : '٥٠٠ جم') + '"></div>' +
        '<div class="field"><label for="itImage">لينك صورة (اختياري)</label><input id="itImage" value="' + esc(p ? (p.image || '') : '') + '" placeholder="https://..."></div>' +
      '</div>' +
      '<div class="field"><label for="itDesc">الوصف</label><textarea id="itDesc" rows="2">' + esc(p ? p.desc : '') + '</textarea></div>' +
      '<label class="payopt" style="cursor:pointer"><input type="checkbox" id="itActive" ' + (!p || p.active !== false ? 'checked' : '') + ' style="width:20px;height:20px">' +
        '<div><b>الصنف ظاهر في الكتالوج</b><small>شيل العلامة لو عايز تخفيه من غير ما تمسحه</small></div></label>' +
      '<button class="btn btn--cta btn--block" data-act="save-item" data-id="' + (p ? esc(p.id) : '') + '">' + icon('check', 18) + ' احفظ</button>' +
      '<p class="note">' + icon('warn') + '<span>التعديلات بتتحفظ على الجهاز ده. لو عايز تثبّتها لكل الأجهزة، عدّلها في data.js أو خد نسخة احتياطية.</span></p>' +
      '</div>';
  }

  function importForm() {
    return '<div class="form">' +
      '<div class="field"><label for="imChannel">القناة</label><select id="imChannel">' +
        D.channels.filter(function (c) { return c.id !== 'web'; }).map(function (c) {
          return '<option value="' + c.id + '">' + esc(c.label) + '</option>';
        }).join('') + '</select></div>' +
      '<div class="grid2">' +
        '<div class="field"><label for="imName">اسم العميل</label><input id="imName" placeholder="الاسم"></div>' +
        '<div class="field"><label for="imPhone">الموبايل</label><input id="imPhone" inputmode="tel" placeholder="01xxxxxxxxx"></div>' +
      '</div>' +
      '<div class="grid2">' +
        '<div class="field"><label for="imArea">المنطقة</label><select id="imArea">' + D.areaList.map(function (a) {
          return '<option value="' + esc(a.id) + '">' + esc(a.name) + ' — ' + money(a.fee) + '</option>';
        }).join('') + '</select></div>' +
        '<div class="field"><label for="imPay">الدفع</label><select id="imPay"><option value="cod">عند الاستلام</option><option value="wallet">محفظة / إنستاباي</option></select></div>' +
      '</div>' +
      '<div class="field"><label for="imAddr">العنوان</label><input id="imAddr" placeholder="العنوان بالتفصيل"></div>' +
      '<div class="field"><label for="imItems">الأصناف — سطر لكل صنف: الاسم | الكمية</label>' +
        '<textarea id="imItems" rows="4" placeholder="باييا | 2&#10;شيش طاووق | 1"></textarea></div>' +
      '<button class="btn btn--cta btn--block" data-act="import-save">' + icon('check', 18) + ' سجّل الطلب</button>' +
      '<p class="note">' + icon('check') + '<span>الطلب بيدخل نفس جدول الطلبات بنفس المخزون، زي أي طلب من الموقع.</span></p>' +
      '</div>';
  }

  function download(name, text, mime, bom) {
    var blob = new Blob([(bom ? '\ufeff' : '') + text], { type: mime || 'application/json;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000);
  }

  function feedRows() {
    var base = (D.brand.website || 'https://khalta.surge.sh');
    return liveProducts().map(function (p) {
      return {
        id: p.id,
        title: D.brand.name + ' — ' + p.name,
        description: p.desc + ' (' + p.cuisineName + ' · ' + p.kindLabel + ' · ' + p.weight + ')',
        availability: (p.stock == null || p.stock > 0) ? 'in stock' : 'out of stock',
        condition: 'new',
        price: p.price.toFixed(2) + ' EGP',
        link: base + '/#/p/' + p.id,
        image_link: p.image || (base + '/assets/img/placeholder.png'),
        brand: D.brand.name,
        quantity_to_sell_on_facebook: p.stock == null ? 0 : p.stock,
        google_product_category: 'Food, Beverages & Tobacco > Food Items',
        item_group_id: p.cuisineId,
        custom_label_0: p.cuisineName,
        custom_label_1: p.kindLabel
      };
    });
  }

  /* ---------------- الأفعال ---------------- */
  var H = {
    'back': function () { if (history.length > 1) history.back(); else go('#/home'); },
    'add': function (el) { addToCart(el.dataset.id, 1); },
    'add-qty': function (el) {
      var q = parseInt(unar(($('#pdpQty') || {}).textContent || '1'), 10) || 1;
      addToCart(el.dataset.id, q, Number(el.dataset.weight)||500);
    },
    'q-inc': function () { var e = $('#pdpQty'); if (e) e.textContent = ar(Math.min(20, (parseInt(unar(e.textContent), 10) || 1) + 1)); },
    'q-dec': function () { var e = $('#pdpQty'); if (e) e.textContent = ar(Math.max(1, (parseInt(unar(e.textContent), 10) || 1) - 1)); },
    'c-inc': function (el) {
      var l = state.cart.filter(function (x) { return x.key === el.dataset.key; })[0];
      if (l) { l.qty += 1; save(); render(); }
    },
    'c-dec': function (el) {
      var l = state.cart.filter(function (x) { return x.key === el.dataset.key; })[0];
      if (!l) return;
      l.qty -= 1;
      if (l.qty <= 0) state.cart = state.cart.filter(function (x) { return x.key !== l.key; });
      save(); render();
    },
    'c-rm': function (el) {
      state.cart = state.cart.filter(function (x) { return x.key !== el.dataset.key; });
      save(); render(); toast('اتشال من السلة');
    },
    'c-clear': function () {
      openSheet('تفضّي السلة؟', '<p style="font-size:13px">هتشيل ' + count(cartCount(), W.thing) + ' من السلة. مش هينفع نرجّعهم تاني.</p>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px">' +
        '<button class="btn btn--ghost" data-act="close-sheet">لا، خلّيها</button>' +
        '<button class="btn btn--cta" data-act="c-clear-do">أيوه، فضّيها</button></div>');
    },
    'c-clear-do': function () { state.cart = []; save(); syncChrome(); closeSheet(); render(); toast('السلة فضيت', 'ok'); },
    'apply-coupon': function () {
      var v = (($('#cpnInput') || {}).value || '').trim().toUpperCase();
      var rule = D.coupons.filter(function (c) { return c.code === v; })[0];
      state.coupon = v || null; save(); render();
      if (!v) return;
      if (!rule) toast('الكود ده مش موجود', 'warn');
      else toast('الكود اتطبق: ' + esc(rule.note), 'ok');
    },
    'set-pay': function (el) { state.pay = el.dataset.id; save(); render(); },
    'place-order': function () { placeOrder(); },
    'track-go': function () {
      var c = (($('#trackCode') || {}).value || '').trim().toUpperCase();
      if (!c) { toast('اكتب رقم الأوردر', 'warn'); return; }
      if (!state.orders.filter(function (o) { return o.code === c; }).length) { toast('مفيش أوردر بالرقم ده على الجهاز دا', 'warn'); return; }
      go('#/track?code=' + encodeURIComponent(c));
    },
    'copy-order': function (el) {
      var o = state.orders.filter(function (x) { return x.code === el.dataset.id; })[0];
      if (!o) return;
      copyText(orderText(o));
    },
    'share-item': function (el) {
      var p = byId(el.dataset.id);
      if (!p) return;
      var txt = p.name + ' من ' + D.brand.name + ' — ' + p.desc + ' · ' + money(p.price) + ' / ' + p.weight;
      if (navigator.share) navigator.share({ title:p.name, text:txt }).catch(function () {});
      else copyText(txt);
    },
    'share-recipe': function (el) {
      var p = byId(el.dataset.id);
      if (!p) return;
      var prep = D.prep[p.kind] || D.prep.fried;
      var txt = 'وصفة ' + p.name + ' (' + p.cuisineName + ')\n' +
        prep.steps.map(function (s, i) { return (i + 1) + '. ' + s.replace('{name}', p.name); }).join('\n') +
        '\nمن ' + D.brand.name;
      var wa = (D.brand.whatsapp || '').replace(/\D/g, '');
      if (navigator.share) { navigator.share({ title:'وصفة ' + p.name, text:txt }).catch(function () {}); return; }
      if (wa) window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
      else copyText(txt);
    },
    'f-cuisine': function (el) {
      catalogState.cuisine = el.dataset.id; catLimit = 24;
      if (!el.dataset.id) { catalogState.q = ''; searchLive = false; var qq = document.getElementById('q'); if (qq) qq.value = ''; }
      syncCatalog();
    },
    'f-kind': function (el) { catalogState.kind = el.dataset.id; catLimit = 24; closeSheet(); syncCatalog(); },
    'more-items': function () { catLimit += 24; var y = window.scrollY; render(); window.scrollTo(0, y); },
    'kinds': function () {
      var body = '<div class="chips" style="flex-wrap:wrap;gap:8px">' +
        '<button class="chip" data-act="f-kind" data-id="" aria-pressed="' + (!catalogState.kind) + '">كل الأنواع</button>' +
        Object.keys(D.kinds).map(function (k) {
          var n = liveProducts().filter(function (p) { return p.kind === k; }).length;
          return '<button class="chip chip--kind" data-act="f-kind" data-id="' + k + '" aria-pressed="' + (catalogState.kind === k) + '">' + esc(D.kinds[k].label) + ' · ' + ar(n) + '</button>';
        }).join('') + '</div>';
      openSheet('أنواع الأكل', body);
    },
    'admin-go': function () {
      var el = document.getElementById('admCode'), v = (el && el.value || '').trim();
      if (v && v === String(D.brand.adminCode || '')) { adminUnlocked = true; render(); }
      else { toast('الكود مش صح', 'warn'); if (el) { el.value = ''; el.focus(); } }
    },
    'f-reset': function () { catalogState = { cuisine:'', kind:'', q:'' }; go('#/catalog'); render(); },
    'adm-tab': function (el) { state.adminTab = el.dataset.id; render(); },
    'adm-channel': function (el) { state.channelFilter = el.dataset.id; render(); },
    'edit-item': function (el) { var p = byId(el.dataset.id); openSheet('تعديل صنف', itemForm(p)); },
    'new-item': function () { openSheet('صنف جديد', itemForm(null)); },
    'save-item': function (el) { saveItem(el.dataset.id); },
    'import-open': function () { openSheet('طلب من قناة تانية', importForm()); },
    'import-save': function () { importOrder(); },
    'close-sheet': function () { closeSheet(); },
    'backup': function () {
      var data = { savedAt:new Date().toISOString(), state:{ cart:state.cart, orders:state.orders, overrides:state.overrides,
        custom:state.custom, customer:state.customer, points:state.points, coupon:state.coupon, pay:state.pay } };
      download('khalta-latha-backup-' + today() + '.json', JSON.stringify(data, null, 2));
      toast('النسخة الاحتياطية اتنزلت', 'ok');
    },
    'restore-open': function () {
      openSheet('استرجاع نسخة', '<div class="form"><p style="font-size:13px;color:var(--muted)">اختار ملف النسخة الاحتياطية اللي نزّلته قبل كده. الاسترجاع بيستبدل الطلبات والأصناف المحفوظة على الجهاز.</p>' +
        '<input type="file" id="restoreFile" accept="application/json,.json" data-act="restore-file">' +
        '<p class="note">' + icon('warn') + '<span>خد نسخة من الوضع الحالي الأول لو مش متأكد.</span></p></div>');
    },
    'feed-json': function () {
      download('khalta-catalog-feed.json', JSON.stringify(feedRows(), null, 2));
      toast('فيد الكتالوج اتنزل (JSON)', 'ok');
    },
    'feed-csv': function () {
      var rows = feedRows(), cols = Object.keys(rows[0] || {});
      var csv = cols.join(',') + '\n' + rows.map(function (r) {
        return cols.map(function (c) { return '"' + String(r[c] == null ? '' : r[c]).replace(/"/g, '""') + '"'; }).join(',');
      }).join('\n');
      download('khalta-catalog.csv', csv, 'text/csv;charset=utf-8', true);
      toast('الكتالوج اتنزل (CSV)', 'ok');
    },
    'install': function () {
      if (window.__installPrompt) { window.__installPrompt.prompt(); window.__installPrompt = null; }
      else toast('من متصفح الموبايل: القائمة (⋮) ← «إضافة إلى الشاشة الرئيسية»', 'warn');
    },
    'notif-on': function () {
      if (!('Notification' in window)) { toast('المتصفح ده مش بيدعم الإشعارات', 'warn'); return; }
      Notification.requestPermission().then(function (r) {
        state.notif = r === 'granted'; save();
        toast(r === 'granted' ? 'الإشعارات اتفعّلت' : 'الإشعارات مرفوضة من المتصفح — تقدر تفتحها من إعدادات الموقع', r === 'granted' ? 'ok' : 'warn');
      });
    },
    'check-points': function () {
      var v = (($('#loyPhone') || {}).value || '').trim();
      if (!v) { toast('اكتب رقم الموبايل', 'warn'); return; }
      var pts = state.points[v] || 0;
      toast('رصيد ' + esc(v) + ': <b>' + ar(pts) + '</b> ' + plural(pts, W.point));
    },
    'j-add': function (el) { addJourney(el.dataset.id); }
  };

  function copyText(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast('اتنسخ — الصقه في أي مكان', 'ok'); },
        function () { fallbackCopy(txt); });
    } else fallbackCopy(txt);
  }
  function fallbackCopy(txt) {
    var ta = document.createElement('textarea');
    ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('اتنسخ', 'ok'); } catch (e) { toast('مقدرتش أنسخ — حدد النص بإيدك', 'warn'); }
    ta.remove();
  }

  function syncCatalog() {
    var q = catalogState.q ? '&q=' + encodeURIComponent(catalogState.q) : '';
    go('#/catalog?c=' + encodeURIComponent(catalogState.cuisine) + '&k=' + encodeURIComponent(catalogState.kind) + q);
    render();
  }

  function saveItem(pid) {
    var name = ($('#itName') || {}).value || '', price = Number(($('#itPrice') || {}).value || 0);
    var stock = Number(($('#itStock') || {}).value || 0), weight = ($('#itWeight') || {}).value || '';
    var desc = ($('#itDesc') || {}).value || '', image = ($('#itImage') || {}).value || '';
    var active = !!($('#itActive') || {}).checked;
    if (!name.trim()) { toast('اكتب اسم الصنف الأول', 'warn'); return; }
    if (!price) { toast('السعر لازم يكون رقم أكبر من صفر', 'warn'); return; }
    if (pid) {
      state.overrides[pid] = Object.assign({}, state.overrides[pid], { name:name.trim(), price:price, stock:stock, weight:weight, desc:desc, image:image, active:active });
      toast('الصنف اتعدّل', 'ok');
    } else {
      var cid = ($('#itCuisine') || {}).value || 'khalta', kid = ($('#itKind') || {}).value || 'fried';
      var cu = D.cuisines.concat(D.ranges).filter(function (c) { return c.id === cid; })[0];
      state.custom.push({
        id:'c' + Date.now().toString(36), name:name.trim(), cuisineId:cid, cuisineName:cu ? cu.name : cid,
        kind:kid, kindLabel:D.kinds[kid].label, tint:'#B84512', desc:desc, price:price,
        weight:weight || D.kinds[kid].weight, stock:stock, active:active, image:image, placeholder:false, rangeId:''
      });
      toast('الصنف الجديد اتضاف', 'ok');
    }
    save(); closeSheet(); render();
  }

  function importOrder() {
    var ch = ($('#imChannel') || {}).value || 'whatsapp';
    var name = (($('#imName') || {}).value || '').trim(), phone = (($('#imPhone') || {}).value || '').trim();
    var areaId = ($('#imArea') || {}).value || '', pay = ($('#imPay') || {}).value || 'cod';
    var addr = (($('#imAddr') || {}).value || '').trim(), raw = (($('#imItems') || {}).value || '').trim();
    if (!name) { toast('اسم العميل ناقص', 'warn'); return; }
    var lines = [], missing = [];
    raw.split('\n').forEach(function (row) {
      if (!row.trim()) return;
      var parts = row.split('|');
      var nm = (parts[0] || '').trim(), qty = parseInt((parts[1] || '1').trim(), 10) || 1;
      var p = liveProducts().filter(function (x) { return x.name === nm; })[0] ||
              liveProducts().filter(function (x) { return x.name.indexOf(nm) > -1 && nm.length > 1; })[0];
      if (p) lines.push({ id:p.id, type:'item', name:p.name, price:p.price, qty:qty, components:null });
      else missing.push(nm);
    });
    if (!lines.length) { toast('مفيش أصناف مطابقة. اكتب الاسم زي ما هو في الكتالوج، سطر لكل صنف', 'warn'); return; }
    var area = D.areaList.filter(function (a) { return a.id === areaId; })[0];
    var sub = lines.reduce(function (a, l) { return a + l.price * l.qty; }, 0);
    var fee = sub >= D.brand.freeOver ? 0 : (area ? area.fee : 0);
    var now = new Date();
    var code = 'KL-' + now.getFullYear().toString().slice(2) + String(now.getMonth() + 1).padStart(2, '0') +
               String(now.getDate()).padStart(2, '0') + '-' + String(Math.floor(Math.random() * 900) + 100);
    state.orders.unshift({
      code:code, at:now.toISOString(), channel:ch, pay:pay, status:'new', lines:lines,
      sub:sub, disc:0, fee:fee, total:sub + fee, coupon:'',
      customer:{ name:name, phone:phone, address:addr, areaName:area ? area.name : '', note:'' },
      points:Math.floor((sub + fee) * D.loyalty.pointPerEGP), history:[{ status:'new', at:now.toISOString() }]
    });
    lines.forEach(function (l) { decStock(l.id, l.qty); });
    save(); closeSheet(); render();
    toast('الطلب اتسجل من ' + esc(D.channelMap[ch] || ch) + (missing.length ? ' — مش لاقي: ' + esc(missing.join('، ')) : ''), missing.length ? 'warn' : 'ok');
  }

  /* ============================================================
     قسم الجملة والمطاعم (B2B) — نفس الداتا، نفس المخزون،
     أسعار وقواعد تسعير منفصلة من data.js → pricing.
     ============================================================ */

  function retailOf(p) { return D.retailOf ? D.retailOf(p) : p.price; }
  function wsOf(p) { return D.round5(retailOf(p) * (1 - D.pricing.wholesaleDiscount)); }
  function perKg(p) { return D.kiloPrice(p); }
  function platterPrice(p, kg) { return D.round5(perKg(p) * kg); }
  function cartonQty(p) { return p.cartonQty || 10; }
  function b2bPackRetail(p) { return D.kiloPrice(p); }
  function b2bPackWs(p) { return D.round5(b2bPackRetail(p) * (1 - D.pricing.wholesaleDiscount)); }
  function cartonRetail(p) { return b2bPackRetail(p) * cartonQty(p); }
  function cartonWs(p) { return b2bPackWs(p) * cartonQty(p); }
  function b2bLines() {
    return state.b2bCart.map(function (l) {
      var p = byId(l.id);
      if (!p) return null;
      var unitPrice = l.unit === 'platter' ? platterPrice(p, l.kg) : cartonRetail(p);
      var unitWs = l.unit === 'platter' ? D.round5(platterPrice(p, l.kg) * (1 - D.pricing.wholesaleDiscount)) : cartonWs(p);
      var tier = l.qty >= D.pricing.wholesaleMinUnits;
      var price = tier ? unitWs : unitPrice;
      var packs = l.unit === 'platter' ? Math.ceil(l.kg * 1000 / (p.weightG || 500)) : cartonQty(p);
      return { key:l.key, id:l.id, unit:l.unit, kg:l.kg, qty:l.qty, product:p,
               unitPrice:unitPrice, unitWs:unitWs, price:price, tier:tier, packs:packs,
               label:l.unit === 'platter' ? 'صينية ' + l.kg + ' كجم' : 'كرتونة ' + count(cartonQty(p), W.pack) };
    }).filter(Boolean);
  }
  function b2bTotals() {
    var lines = b2bLines();
    var sub = 0, disc = 0;
    lines.forEach(function (l) {
      sub += l.unitPrice * l.qty;
      disc += (l.unitPrice - l.price) * l.qty;
    });
    var area = state.b2b.areaId ? D.areaList.filter(function (a) { return a.id === state.b2b.areaId; })[0] : null;
    var fee = area ? Math.round(area.fee * 1.5) : 0;
    var cartons = lines.reduce(function (a, l) { return a + (l.unit === 'platter' ? 0 : l.qty); }, 0);
    return { lines:lines, sub:sub, disc:disc, fee:fee, total:sub - disc + fee, area:area, cartons:cartons };
  }
  function b2bAdd(pid, unit, kg, qty) {
    var p = byId(pid);
    if (!p) return;
    var key = pid + '|' + unit + '|' + (kg || 0);
    var line = state.b2bCart.filter(function (l) { return l.key === key; })[0];
    if (line) line.qty += (qty || 1);
    else state.b2bCart.push({ key:key, id:pid, unit:unit, kg:kg || 0, qty:qty || 1 });
    save(); syncChrome();
    toast('<b>' + esc(p.name) + '</b> اتضاف لسلة الجملة', 'ok', { label:'افتح سلة الجملة', fn:function () { go('#/b2b/cart'); } });
  }

  /* ---------- واجهة قسم الجملة ---------- */
  function b2bCard(p) {
    var out = (p.stock != null && p.stock < cartonQty(p));
    return '<article class="pcard pcard--b2b">' +
      '<a href="#/b2b/p/' + esc(p.id) + '">' + photo(p, '') + '</a>' +
      '<div class="pcard__body">' +
        '<div class="pcard__cuisine"><i></i>' + esc(p.cuisineName) + ' · ' + esc(p.kindLabel) + '</div>' +
        '<h3><a href="#/b2b/p/' + esc(p.id) + '">' + esc(p.name) + '</a></h3>' +
        '<div class="pcard__foot" style="align-items:flex-end">' +
          '<div class="b2b-prices">' +
            '<div class="b2b-line"><small>سعر الكرتونة (' + count(cartonQty(p), W.pack) + ')</small><b>' + money(cartonRetail(p)) + '</b></div>' +
            '<div class="b2b-line b2b-line--ws"><small>سعر الجملة من ' + count(D.pricing.wholesaleMinUnits, W.carton) + '</small><b>' + money(cartonWs(p)) + '</b></div>' +
          '</div>' +
          '<button class="pcard__add" data-act="b-add" data-id="' + esc(p.id) + '" data-unit="carton"' + (out ? ' disabled' : '') + ' aria-label="ضيف كرتونة ' + esc(p.name) + '">' + icon('plus', 18) + '</button>' +
        '</div>' +
      '</div></article>';
  }

  function viewB2BHome() {
    var sample = ['tr-2','it-4','us-1'].map(byId).filter(Boolean);
    var tiers = sample.map(function (p) {
      return '<tr><td>' + esc(p.name) + '</td><td class="num">' + moneyP(retailOf(p)) + '</td>' +
        '<td class="num">' + moneyP(cartonRetail(p)) + '</td><td class="num">' + moneyP(cartonWs(p)) + '</td></tr>';
    }).join('');
    return '<section class="b2b-hero">' +
        '<span class="hero__kicker">' + icon('box', 13) + ' قسم الجملة والمطاعم</span>' +
        '<h1>بتبيع؟ خدها <em>بسعر الجملة</em></h1>' +
        '<p>سوبر ماركت، مطعم، كافيه، فندق، مناسبات — أسعار كراتين وصواني، وأوردر بيوصل في يوم محدد.</p>' +
        '<div class="hero__actions"><a class="btn btn--cta" href="#/b2b/catalog">كتالوج الجملة ' + icon('next', 18) + '</a>' +
        '<button class="btn btn--cream" data-act="b-quote">اطلب عرض سعر</button></div>' +
      '</section>' +
      '<section class="sec"><div class="sec__head"><div><h2>قواعد السعر — واضحة من الأول</h2><p>أرقام محسوبة من البرنامج نفسه، مش من عندنا</p></div></div>' +
        '<div class="pgrid pgrid--3">' +
          '<div class="panel"><h2>سعر الكرتونة</h2><p>الكرتونة ' + rng(10,12) + ' عبوة حسب الصنف. السعر المعروض للكرتونة كاملة.</p></div>' +
          '<div class="panel"><h2>خصم ٨٪</h2><p>بيتفعّل أوتوماتيك لما كمية الصنف توصل ' + count(D.pricing.wholesaleMinUnits, W.carton) + ' — ٨٪ أقل من سعر الجمهور.</p></div>' +
          '<div class="panel"><h2>صواني للمطاعم</h2><p>صينية ٢ كجم أو ٥ كجم، بسعر محسوب من سعر الكيلو. للكافيهات والمناسبات.</p></div>' +
        '</div>' +
        '<div class="panel" style="margin-top:12px"><h2>مثال أسعار</h2>' +
          '<div class="scrollx"><table class="tbl"><thead><tr><th>الصنف</th><th>سعر الجمهور</th><th>الكرتونة</th><th>الكرتونة من ١٠</th></tr></thead><tbody>' + tiers + '</tbody></table></div>' +
          '<p class="note" style="margin-top:10px">' + icon('warn') + '<span>أسعار الشرا مبدئية لحد ما تبعت قايمة أسعارك. السعر النهائي بيتحسب لوحده من سعر الشرا +٢٥٪ للجمهور، والجملة ٨٪ أقل.</span></p>' +
        '</div></section>' +
      '<section class="sec"><div class="sec__head"><div><h2>بتبيع إيه؟</h2><p>اختار نوع نشاطك ونجهّزلك الأسعار</p></div></div>' +
        '<div class="chips" style="flex-wrap:wrap">' + D.b2b.businessTypes.map(function (t) {
          return '<span class="chip">' + esc(t) + '</span>';
        }).join('') + '</div></section>' +
      '<section class="sec"><div class="panel"><h2>إزاي بتطلب؟</h2>' +
        '<ol class="steps"><li>اختار الأصناف بالكرتونة أو بالصينية من كتالوج الجملة.</li>' +
        '<li>حدّد يوم التوصيل والمنطقة، ولو محتاج فاتورة سجّلها في الملاحظات.</li>' +
        '<li>بنأكد الأوردر على واتساب، وبيتسلّم في اليوم اللي تختاره.</li></ol>' +
        '<p class="note" style="margin-top:10px">' + icon('lock') + '<span>' + esc(D.b2b.termsNote) + '</span></p>' +
      '</div></section>' + footBlock();
  }

  function viewB2BCatalog(params) {
    if (params.c != null) catalogState.cuisine = params.c;
    if (params.k != null) catalogState.kind = params.k;
    var list = liveProducts();
    if (catalogState.cuisine) list = list.filter(function (p) { return p.cuisineId === catalogState.cuisine; });
    if (catalogState.kind) list = list.filter(function (p) { return p.kind === catalogState.kind; });
    var cuisines = D.cuisines.concat(D.ranges);
    var chips = '<button class="ctry" data-act="f-cuisine" data-id="" aria-pressed="' + (!catalogState.cuisine) + '"><span class="ctry__dot">' + icon('grid', 16) + '</span><span>الكل</span></button>' +
      cuisines.map(function (c) {
        return '<button class="ctry" data-act="f-cuisine" data-id="' + esc(c.id) + '" aria-pressed="' + (catalogState.cuisine === c.id) + '">' +
          '<span class="ctry__dot">' + esc(c.name.replace(/^ال\s*/, '').slice(0, 2)) + '</span><span>' + esc(c.name) + '</span></button>';
      }).join('');
    return '<section class="cat">' +
      '<div class="cat__bar"><div class="cat__row">' + chips + '</div>' +
      '<div class="cat__row" style="margin-top:6px">' +
        '<button class="chip" data-act="f-kind" data-id="" aria-pressed="' + (!catalogState.kind) + '">كل الأنواع</button>' +
        Object.keys(D.kinds).map(function (k) {
          return '<button class="chip chip--kind" data-act="f-kind" data-id="' + k + '" aria-pressed="' + (catalogState.kind === k) + '">' + esc(D.kinds[k].label) + '</button>';
        }).join('') +
      '</div>' +
      '<div class="cat__count">' + ar(list.length) + ' صنف · أسعار كراتين · خصم ' + count(D.pricing.wholesaleMinUnits, W.carton) + '</div></div>' +
      provNote() +
      (list.length ? '<div class="pgrid" style="margin-top:12px">' + list.map(b2bCard).join('') + '</div>' : '<div class="empty"><h3>مفيش أصناف</h3><p>شيل الفلاتر وجرّب تاني.</p></div>') +
      '<p class="note" style="margin-top:14px">' + icon('box') + '<span>الأسعار هنا للجملة بس. نفس المخزون اللي بيتبيع للجمهور — مفيش مخزون منفصل.</span></p>' +
      '</section>' + footBlock();
  }

  function viewB2BProduct(pid) {
    var p = byId(pid);
    if (!p) return notFound('الصنف مش موجود');
    var cq = cartonQty(p);
    var platters = D.b2b.platterSizes.map(function (s) {
      return '<div class="srow"><span>صينية ' + ar(s.kg) + ' كجم · تكفي ' + esc(s.serves) + '</span>' +
        '<b>' + moneyP(platterPrice(p, s.kg)) + '</b></div>' +
        '<button class="btn btn--ghost btn--sm" data-act="b-add" data-id="' + esc(p.id) + '" data-unit="platter" data-kg="' + s.kg + '" style="margin-bottom:10px">' +
        icon('plus', 15) + ' ضيف صينية ' + ar(s.kg) + ' كجم</button>';
    }).join('');
    return '<section class="pdp">' +
      '<div class="pdp__media"><div class="pdp__top">' +
        '<button class="roundbtn" data-act="back" aria-label="رجوع">' + icon('back', 19) + '</button>' +
        '<a class="roundbtn" href="#/b2b/cart" aria-label="سلة الجملة">' + icon('cart', 19) + '</a></div>' +
        photo(p, '') + '</div>' +
      '<div class="pdp__side">' +
        '<div class="pcard__cuisine"><i></i>' + esc(p.cuisineName) + ' · ' + esc(p.kindLabel) + ' · ' + esc(D.b2b.b2bWeight || '١ كيلو') + '</div>' +
        '<h1 style="font-size:30px">' + esc(p.name) + '</h1>' +
        '<p style="font-size:13px;color:var(--ink-2);margin:6px 0 12px">' + esc(p.desc) + '</p>' +
        '<div class="panel"><h2>الأسعار</h2>' +
          '<div class="srow"><span>سعر العبوة للجمهور</span><b>' + moneyP(retailOf(p)) + '</b></div>' +
          '<div class="srow"><span>الكرتونة (' + count(cq, W.pack) + ')</span><b>' + moneyP(cartonRetail(p)) + '</b></div>' +
          '<div class="srow srow--off"><span>الكرتونة بخصم الجملة (من ' + count(D.pricing.wholesaleMinUnits, W.carton) + ')</span><b>' + moneyP(cartonWs(p)) + '</b></div>' +
          '<p class="note" style="margin-top:8px">' + icon('box') + '<span>الخصم بيوفّر ' + moneyP((retailOf(p) - wsOf(p)) * cq) + ' على كل كرتونة.</span></p>' +
        '</div>' +
        '<div class="panel"><h2>الكمية</h2>' +
          '<div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">' +
            '<div class="qty"><button data-act="bq-dec" aria-label="قلّل">' + icon('minus', 16) + '</button>' +
            '<span id="bQty">' + ar(D.pricing.wholesaleMinUnits) + '</span><button data-act="bq-inc" aria-label="زوّد">' + icon('plus', 16) + '</button></div>' +
            '<span style="font-size:12.5px;color:var(--muted)">كرتونة</span></div>' +
          '<button class="btn btn--cta btn--block" data-act="b-add-qty" data-id="' + esc(p.id) + '">' + icon('cart', 18) + ' ضيف كراتين للسلة</button>' +
        '</div>' +
        '<div class="panel"><h2>صواني</h2>' + platters +
          '<p class="note">' + icon('warn') + '<span>سعر الصينية محسوب من سعر الكيلو للجمهور. خصم الجملة بيتفعّل من ' + count(D.pricing.wholesaleMinUnits, W.tray) + '.</span></p>' +
        '</div>' +
        '<div class="panel"><h2>المخزون</h2><p>المتاح دلوقتي: <b>' + ar(p.stock == null ? 0 : p.stock) + '</b> ' + plural(p.stock == null ? 0 : p.stock, W.pack) + '، يعني ' +
          count(Math.floor((p.stock || 0) / cq), W.carton) + ' كاملة. المخزون واحد للجمهور والجملة.</p></div>' +
      '</div></section>' + footBlock();
  }

  function viewB2BCart() {
    var t = b2bTotals();
    if (!t.lines.length) {
      return '<section class="sec"><div class="empty">' + window.Mascot.mini('empty', 160) +
        '<h3>سلة الجملة فاضية</h3><p>اختار أصناف بالكرتونة أو بالصينية من كتالوج الجملة.</p>' +
        '<p style="margin-top:12px"><a class="btn btn--cta" href="#/b2b/catalog">كتالوج الجملة</a></p></div></section>' + footBlock();
    }
    var lines = t.lines.map(function (l) {
      var need = Math.max(0, D.pricing.wholesaleMinUnits - l.qty);
      return '<div class="line">' +
        '<div class="line__thumb">' + photo(l.product, '') + '</div>' +
        '<div class="line__body"><h4>' + esc(l.product.name) + '</h4>' +
          '<p>' + (l.unit === 'platter' ? esc(l.label) + ' · ' : '') + esc(l.product.cuisineName) + '</p>' +
          '<p class="price" style="margin-top:4px;white-space:normal;line-height:1.25">' + moneyP(l.price) + ' <small style="font-size:10px">/ ' + (l.unit === 'platter' ? esc(l.label) : 'كرتونة') + '</small></p>' +
          (l.tier ? '<span class="pill pill--ok" style="margin-top:4px">خصم الجملة شغّال</span>' :
            '<span class="pill pill--muted" style="margin-top:4px">فاضل ' + ar(need) + ' للخصم</span>') + '</div>' +
        '<div class="line__ctl">' +
          '<div class="qty"><button data-act="b-dec" data-key="' + esc(l.key) + '" aria-label="قلّل">' + icon('minus', 15) + '</button>' +
          '<span>' + ar(l.qty) + '</span><button data-act="b-inc" data-key="' + esc(l.key) + '" aria-label="زوّد">' + icon('plus', 15) + '</button></div>' +
          '<button class="line__rm" data-act="b-rm" data-key="' + esc(l.key) + '">شيله</button></div></div>';
    }).join('');
    return '<section class="cart">' +
      '<div><div class="sec__head"><div><h2>سلة الجملة</h2><p>' + count(t.cartons, W.carton) + ' في السلة</p></div>' +
        '<button class="sec__link" data-act="b-clear" style="color:var(--danger)">فضّي السلة</button></div>' +
        '<div class="cart__list">' + lines + '</div></div>' +
      '<div class="cart__side"><div class="summary"><h2>الحساب</h2>' +
        '<div class="srow"><span>المجموع قبل الخصم</span><b>' + moneyP(t.sub) + '</b></div>' +
        (t.disc ? '<div class="srow srow--off"><span>خصم الجملة ٨٪</span><b>- ' + moneyP(t.disc) + '</b></div>' : '') +
        '<div class="srow"><span>التوصيل</span><b>' + (t.area ? money(t.fee) : 'يتحدد بعد المنطقة') + '</b></div>' +
        '<div class="srow srow--total"><span>الإجمالي</span><b>' + moneyP(t.total) + '</b></div>' +
        (t.total < D.b2b.minOrder ? '<div class="warn" style="margin-top:10px">' + icon('warn') + '<span>أقل أوردر جملة ' + money(D.b2b.minOrder) + '. السلة أقل بـ ' + money(D.b2b.minOrder - t.total) + ' — تقدر تكمّل، بس ده تنبيه.</span></div>' : '') +
        '<a class="btn btn--cta btn--block" href="#/b2b/checkout" style="margin-top:12px">كمّل أوردر الجملة ' + icon('next', 18) + '</a>' +
        '<p class="note" style="margin-top:10px">' + icon('lock') + '<span>' + esc(D.b2b.termsNote) + '</span></p>' +
      '</div></div></section>' + footBlock();
  }

  function viewB2BCheckout() {
    var t = b2bTotals(), c = state.b2b;
    if (!t.lines.length) return '<section class="sec"><div class="empty"><h3>مفيش حاجة تكمّلها</h3><p>سلة الجملة فاضية.</p><p style="margin-top:12px"><a class="btn btn--cta" href="#/b2b/catalog">كتالوج الجملة</a></p></div></section>';
    var areaOpts = '<option value="">اختار المنطقة</option>' + D.areaList.map(function (a) {
      return '<option value="' + esc(a.id) + '"' + (c.areaId === a.id ? ' selected' : '') + '>' + esc(a.name) + '</option>';
    }).join('');
    return '<section class="sec"><div class="sec__head"><div><h2>أوردر جملة</h2><p>بيانات النشاط والتوصيل</p></div>' +
      '<button class="btn btn--ghost btn--sm" data-act="back">' + icon('back', 16) + ' رجوع</button></div>' +
      '<div class="cart" style="margin-top:0"><div>' +
        '<div class="panel"><h2>بيانات النشاط</h2><div class="form">' +
          '<div class="field"><label for="bBiz">اسم النشاط</label><input id="bBiz" value="' + esc(c.biz) + '" placeholder="اسم المحل / المطعم / الشركة"></div>' +
          '<div class="grid2">' +
            '<div class="field"><label for="bType">نوع النشاط</label><select id="bType">' + D.b2b.businessTypes.map(function (x) {
              return '<option' + (c.type === x ? ' selected' : '') + '>' + esc(x) + '</option>';
            }).join('') + '</select></div>' +
            '<div class="field"><label for="bContact">اسم المسؤول</label><input id="bContact" value="' + esc(c.contact) + '"></div>' +
          '</div>' +
          '<div class="grid2">' +
            '<div class="field"><label for="bPhone">الموبايل</label><input id="bPhone" inputmode="tel" value="' + esc(c.phone) + '" placeholder="01xxxxxxxxx"></div>' +
            '<div class="field"><label for="bArea">المنطقة</label><select id="bArea">' + areaOpts + '</select></div>' +
          '</div>' +
          '<div class="field"><label for="bAddr">العنوان</label><textarea id="bAddr" rows="2">' + esc(c.address) + '</textarea></div>' +
          '<div class="grid2">' +
            '<div class="field"><label for="bDay">يوم التوصيل</label><select id="bDay">' + D.b2b.deliveryDays.map(function (d) {
              return '<option' + (c.day === d ? ' selected' : '') + '>' + esc(d) + '</option>';
            }).join('') + '</select></div>' +
            '<div class="field"><label for="bPay">الدفع</label><select id="bPay">' +
              '<option value="cod"' + (c.pay === 'cod' ? ' selected' : '') + '>عند الاستلام</option>' +
              '<option value="transfer"' + (c.pay === 'transfer' ? ' selected' : '') + '>تحويل / إنستاباي</option>' +
              '<option value="credit"' + (c.pay === 'credit' ? ' selected' : '') + '>طلب آجل (بيتأكد)</option></select></div>' +
          '</div>' +
          '<label class="payopt" style="cursor:pointer"><input type="checkbox" id="bInvoice"' + (c.invoice ? ' checked' : '') + ' style="width:20px;height:20px">' +
            '<div><b>محتاج فاتورة ضريبية</b><small>هنطلب منك بيانات الضريبة على واتساب قبل التسليم</small></div></label>' +
          '<div class="field"><label for="bNote">ملاحظات</label><input id="bNote" value="' + esc(c.note) + '" placeholder="مثال: تسليم قبل ١٠ الصبح، صواني مقسمة"></div>' +
        '</div></div>' +
        '<div class="panel"><h2>الأصناف</h2>' + t.lines.map(function (l) {
          return '<div class="srow"><span>' + ar(l.qty) + ' × ' + esc(l.label) + ' — ' + esc(l.product.name) + '</span><b>' + moneyP(l.price * l.qty) + '</b></div>';
        }).join('') + '</div>' +
      '</div>' +
      '<div class="cart__side"><div class="summary"><h2>الملخص</h2>' +
        '<div class="srow"><span>المجموع</span><b>' + moneyP(t.sub) + '</b></div>' +
        (t.disc ? '<div class="srow srow--off"><span>خصم الجملة</span><b>- ' + moneyP(t.disc) + '</b></div>' : '') +
        '<div class="srow"><span>التوصيل</span><b>' + (t.area ? money(t.fee) : 'لسه') + '</b></div>' +
        '<div class="srow srow--total"><span>الإجمالي</span><b>' + moneyP(t.total) + '</b></div>' +
        '<button class="btn btn--cta btn--block" data-act="b-place" style="margin-top:12px">' + icon('wa', 18) + ' جهّز أوردر الجملة وابعته على واتساب</button>' +
        '<p class="note" style="margin-top:10px">' + icon('wa') + '<span>' +
          (waNum() ? 'هيتفتح واتساب برسالة الأوردر كاملة. بنستلمه أول ما تبعت الرسالة.' : 'رقم واتساب المطبخ لسه متسجلش — هنجهّزلك نص الأوردر تبعته بنفسك.') + '</span></p>' +
      '</div></div></div></section>' + footBlock();
  }

  function viewB2BOrders() {
    var list = state.orders.filter(function (o) { return o.channel === 'b2b'; });
    return '<section class="sec"><div class="sec__head"><div><h2>طلباتي</h2><p>' + (list.length ? count(list.length, W.order) : 'طلبات الجملة بتظهر هنا') + '</p></div>' +
      '<a class="sec__link" href="#/b2b/catalog">اطلب تاني</a></div>' +
      (list.length ? list.map(function (o) {
        return '<div class="panel" style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px">' +
          '<div><b style="font-family:var(--display);font-size:17px">' + esc(new Date(o.at).toLocaleDateString('ar-EG')) + '</b>' +
          '<p style="font-size:11.5px;color:var(--muted)">' + moneyP(o.total) + ' · ' + cartonsLabel(orderCartons(o)) + '</p></div>' +
          '<span class="pill ' + (o.status === 'done' ? 'pill--ok' : 'pill--orange') + '">' + esc((D.statuses.filter(function (s) { return s.id === o.status; })[0] || {}).label || o.status) + '</span></div>' +
          '<div class="srow" style="margin-top:6px"><span>' + 'نسخة عندك على الجهاز' + '</span>' +
          '<button class="sec__link" data-act="copy-order" data-id="' + esc(o.code) + '">انسخ النص</button></div></div>';
      }).join('') : '<div class="empty"><h3>لسه مفيش طلبات جملة</h3><p>ابدأ أول طلب من كتالوج الجملة — الكراتين بسعر الجملة وخصم ٨٪ من ١٠ كراتين.</p>' +
        '<p style="margin-top:12px"><a class="btn btn--cta" href="#/b2b/catalog">كتالوج الجملة</a></p></div>') +
      '</section>' + footBlock();
  }

  function placeB2BOrder() {
    var biz = ($('#bBiz') || {}).value || '', contact = ($('#bContact') || {}).value || '';
    var phone = ($('#bPhone') || {}).value || '', areaId = ($('#bArea') || {}).value || '';
    var addr = ($('#bAddr') || {}).value || '', day = ($('#bDay') || {}).value || '';
    var pay = ($('#bPay') || {}).value || 'cod', note = ($('#bNote') || {}).value || '';
    var invoice = !!($('#bInvoice') || {}).checked;
    var type = ($('#bType') || {}).value || '';
    var bad = [];
    var phoneNorm = unar(phone);
    [['bBiz', biz.trim().length >= 2], ['bContact', contact.trim().length >= 2],
     ['bPhone', /^01[0-9]{9}$/.test(phoneNorm)], ['bAddr', addr.trim().length >= 6], ['bArea', !!areaId]].forEach(function (x) {
      var el = $('#' + x[0]);
      if (!el) return;
      if (!x[1]) { el.setAttribute('aria-invalid', 'true'); bad.push(el); } else el.removeAttribute('aria-invalid');
    });
    if (bad.length) { bad[0].focus(); toast('كمّل بيانات النشاط (الاسم، المسؤول، موبايل ١١ رقم، العنوان، المنطقة)', 'warn'); return; }
    state.b2b = { biz:biz.trim(), type:type, contact:contact.trim(), phone:phoneNorm, areaId:areaId, address:addr.trim(), day:day, pay:pay, note:note.trim(), invoice:invoice };
    var t = b2bTotals();
    var now = new Date();
    var code = 'KB-' + now.getFullYear().toString().slice(2) + String(now.getMonth() + 1).padStart(2, '0') +
               String(now.getDate()).padStart(2, '0') + '-' + String(Math.floor(Math.random() * 900) + 100);
    var order = {
      code:code, at:now.toISOString(), channel:'b2b', pay:pay, status:'copy', localCopy:true,
      lines:t.lines.map(function (l) {
        return { id:l.id, type:l.unit, name:l.product.name + ' — ' + l.label, price:l.price, qty:l.qty,
                 components:null, packs:l.packs };
      }),
      sub:t.sub, disc:t.disc, fee:t.fee, total:t.total, coupon:'',
      customer:{ name:state.b2b.biz, phone:state.b2b.phone, address:state.b2b.address + (state.b2b.day ? ' — تسليم ' + state.b2b.day : ''),
                 areaName:t.area ? t.area.name : '', note:state.b2b.note, contact:state.b2b.contact, type:state.b2b.type, invoice:invoice },
      points:0, history:[]
    };
    state.orders.unshift(order);
    order.lines.forEach(function (l) { decStock(l.id, (l.packs || 1) * l.qty); });
    state.b2bCart = [];
    state.lastOrder = code;
    save(); syncChrome();
    var link = waLink(orderText(order));
    if (link) window.open(link, '_blank');
    go('#/sent?code=' + encodeURIComponent(code));
  }

  /* ---------------- أفعال الجملة ---------------- */
  function numFromAr(str) {
    var map = { '٠':'0','١':'1','٢':'2','٣':'3','٤':'4','٥':'5','٦':'6','٧':'7','٨':'8','٩':'9' };
    return parseInt(String(str).replace(/[٠-٩]/g, function (d) { return map[d]; }).replace(/\D/g, ''), 10) || 0;
  }
  H['b-add'] = function (el) { b2bAdd(el.dataset.id, el.dataset.unit || 'carton', Number(el.dataset.kg) || 0, 1); };
  H['b-add-qty'] = function (el) {
    var q = numFromAr((($('#bQty') || {}).textContent || '1')) || 1;
    b2bAdd(el.dataset.id, 'carton', 0, q);
  };
  H['bq-inc'] = function () { var e = $('#bQty'); if (e) e.textContent = ar(Math.min(200, numFromAr(e.textContent) + 1)); };
  H['bq-dec'] = function () { var e = $('#bQty'); if (e) e.textContent = ar(Math.max(1, numFromAr(e.textContent) - 1)); };
  H['b-inc'] = function (el) {
    var l = state.b2bCart.filter(function (x) { return x.key === el.dataset.key; })[0];
    if (l) { l.qty += 1; save(); render(); }
  };
  H['b-dec'] = function (el) {
    var l = state.b2bCart.filter(function (x) { return x.key === el.dataset.key; })[0];
    if (!l) return;
    l.qty -= 1;
    if (l.qty <= 0) state.b2bCart = state.b2bCart.filter(function (x) { return x.key !== l.key; });
    save(); render();
  };
  H['b-rm'] = function (el) { state.b2bCart = state.b2bCart.filter(function (x) { return x.key !== el.dataset.key; }); save(); render(); };
  H['b-clear'] = function () { state.b2bCart = []; save(); render(); toast('سلة الجملة اتفضّت'); };
  H['b-place'] = function () { placeB2BOrder(); };
  H['b-quote'] = function () {
    openSheet('طلب عرض سعر', '<div class="form">' +
      '<div class="field"><label for="qBiz">اسم النشاط</label><input id="qBiz" placeholder="اسم المحل / المطعم"></div>' +
      '<div class="grid2"><div class="field"><label for="qContact">المسؤول</label><input id="qContact"></div>' +
      '<div class="field"><label for="qPhone">الموبايل</label><input id="qPhone" inputmode="tel" placeholder="01xxxxxxxxx"></div></div>' +
      '<div class="field"><label for="qItems">محتاج إيه؟</label><textarea id="qItems" rows="3" placeholder="مثال: ١٠ كراتين شيش طاووق + ٥ صواني باييا أسبوعيًا"></textarea></div>' +
      '<button class="btn btn--cta btn--block" data-act="b-quote-save">' + icon('check', 18) + ' ابعت الطلب</button>' +
      '<p class="note">' + icon('wa') + '<span>بنرد بعرض السعر على واتساب. مفيش أي التزام قبل موافقتك.</span></p></div>');
  };
  H['b-quote-save'] = function () {
    var biz = (($('#qBiz') || {}).value || '').trim(), contact = (($('#qContact') || {}).value || '').trim();
    var phone = (($('#qPhone') || {}).value || '').trim(), items = (($('#qItems') || {}).value || '').trim();
    if (!biz || !phone) { toast('اسم النشاط والموبايل مطلوبين', 'warn'); return; }
    var now = new Date();
    var code = 'KQ-' + String(now.getMonth() + 1).padStart(2, '0') + String(now.getDate()).padStart(2, '0') + '-' + String(Math.floor(Math.random() * 900) + 100);
    state.orders.unshift({
      code:code, at:now.toISOString(), channel:'b2b', pay:'quote', status:'new', lines:[],
      sub:0, disc:0, fee:0, total:0, coupon:'',
      customer:{ name:biz, phone:phone, address:'', areaName:'', note:'طلب عرض سعر: ' + items, contact:contact },
      points:0, history:[]
    });
    save(); closeSheet(); render();
    toast('طلب عرض السعر اتسجل برقم <b>' + esc(code) + '</b>', 'ok');
  };

  /* ---------------- الأحداث ---------------- */
  function onClick(e) {
    var el = e.target.closest ? e.target.closest('[data-act]') : null;
    if (el) {
      var act = el.getAttribute('data-act');
      if (H[act]) {
        if (el.tagName === 'BUTTON' || el.tagName === 'A') e.preventDefault();
        H[act](el, e);
        return;
      }
    }
    if (e.target.id === 'sheet') closeSheet();
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (a && $('#drawer') && !$('#drawer').hidden) { $('#drawer').hidden = true; }
  }

  function onChange(e) {
    var el = e.target, act = el.getAttribute && el.getAttribute('data-act');
    if (!act) return;
    if (act === 'pick-area') { state.customer.areaId = el.value; save(); render(); }
    if (act === 'set-status') {
      var o = state.orders.filter(function (x) { return x.code === el.getAttribute('data-id'); })[0];
      if (o) {
        o.status = el.value;
        o.history = o.history.filter(function (h) { return h.status !== el.value; });
        o.history.push({ status:el.value, at:new Date().toISOString() });
        save(); render(); toast('حالة الأوردر اتحدّثت');
      }
    }
    if (act === 'import-accounting') {
      var af = el.files && el.files[0];
      if (!af) return;
      var ar2 = new FileReader();
      ar2.onload = function () { importAccounting(String(ar2.result)); };
      ar2.readAsText(af);
      el.value = '';
      return;
    }
    if (act === 'restore-file') {
      var f = el.files && el.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try {
          var data = JSON.parse(rd.result);
          var st = data.state || data;
          ['cart','b2bCart','orders','overrides','custom','points'].forEach(function (k) { if (st[k]) state[k] = st[k]; });
          if (st.customer) state.customer = Object.assign(state.customer, st.customer);
          save(); closeSheet(); render();
          toast('النسخة اترجعت (' + ar((state.orders || []).length) + ' أوردر)', 'ok');
        } catch (err) { toast('الملف مش مقروء — اتأكد إنه نسخة احتياطية من البرنامج', 'warn'); }
      };
      rd.readAsText(f);
    }
  }

  /* ---------------- تشغيل ---------------- */
  function seedDemo() {
    var m = /[?&]demo=([^&]+)/.exec(location.search);
    if (!m) return;
    var demo = m[1];
    var pick = ['es-4','tr-2','it-4','jp-1','mx-4','lb-2','us-1'];
    if (demo === 'cart' || demo === 'checkout') {
      state.cart = [{ key:'l-d1', type:'item', id:'es-4', qty:1 }, { key:'l-d2', type:'item', id:'tr-2', qty:2 }];
      if (demo === 'checkout') {
        state.customer = { name:'منى عبد الرحمن', phone:'01001234567', address:'٧ شارع مصطفى كامل، الدور ٣، شقة ٩', areaId:D.areaList[3].id, note:'من غير شطة' };
        state.coupon = 'KHALTA10';
      }
    }
    if (demo === 'admin' || demo === 'done') {
      var mk = function (name, items, daysAgo, status, ch) {
        var d = new Date(); d.setDate(d.getDate() - daysAgo);
        var lines = items.map(function (it) {
          var p = byId(it[0]);
          return { id:it[0], type:'item', name:p.name, price:p.price, qty:it[1], components:null };
        });
        var sub = lines.reduce(function (a, l) { return a + l.price * l.qty; }, 0);
        return { code:'KL-DEMO-' + (100 + daysAgo) + '-' + Math.floor(Math.random() * 90 + 10), at:d.toISOString(),
          channel:ch || 'web', pay:'cod', status:status, lines:lines, sub:sub, disc:0, fee:25, total:sub + 25,
          coupon:'', customer:{ name:name, phone:'01' + Math.floor(100000000 + Math.random() * 800000000),
          address:'إسكندرية', areaName:D.areaList[3].name, note:'' }, points:Math.floor(sub / 10),
          history:[{ status:'new', at:d.toISOString() }].concat(status !== 'new' ? [{ status:status, at:new Date().toISOString() }] : []) };
      };
      state.orders = [
        mk('كريزي هايبر', [['es-4',2],['tr-2',1]], 0, 'prep', 'b2b'),
        mk('منى عبد الرحمن', [['it-4',1],['lb-2',2]], 0, 'new'),
        mk('مطعم بحري', [['jp-1',3],['us-1',2]], 1, 'out', 'b2b'),
        mk('أحمد فتحي', [['mx-4',1]], 2, 'done'),
        mk('كافيه ستانلي', [['es-1',4],['tr-3',2]], 3, 'done', 'b2b'),
        mk('سلمى يوسف', [['lb-2',1],['it-2',1]], 5, 'done')
      ];
      if (demo === 'done') state.lastOrder = state.orders[0].code;
    }
    if (demo === 'b2bcart' || demo === 'b2bcheckout') {
      state.b2bCart = [{ key:'es-4|carton|0', id:'es-4', unit:'carton', kg:0, qty:12 },
                       { key:'tr-2|platter|5', id:'tr-2', unit:'platter', kg:5, qty:3 }];
      if (demo === 'b2bcheckout') {
        state.b2b = { biz:'هايبر ستانلي', type:'هايبر', contact:'محمود سالم', phone:'01223334455',
                      areaId:D.areaList[3].id, address:'١٢ شارع جليم، أمام مسجد النور', day:'التلات',
                      pay:'transfer', note:'تسليم قبل ١٠ الصبح', invoice:true };
      }
    }
  }

  function paintIcons() {
    $$('[data-ico]').forEach(function (el) {
      if (!el.innerHTML.trim()) el.innerHTML = icon(el.getAttribute('data-ico'), 22);
    });
  }

  function boot() {
    load();
    paintIcons();
    seedDemo();
    window.addEventListener('hashchange', function () { clearToasts(); render(); });
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    var ct = $('#cartBtn'); if (ct) ct.addEventListener('click', function () { go(document.body.classList.contains('mode-b2b') ? '#/b2b/cart' : '#/cart'); });
    var mb = $('#menuBtn');
    if (mb) mb.addEventListener('click', function () {
      var d = $('#drawer'); d.hidden = !d.hidden; mb.setAttribute('aria-expanded', String(!d.hidden));
    });
    var st = $('#searchToggle'), sb = $('#searchbar'), q = $('#q');
    if (st && sb) st.addEventListener('click', function () {
      if (!sb.hidden) { searchLive = false; catalogState.q = ''; if (q) q.value = ''; render(); }
      sb.hidden = !sb.hidden;
      st.setAttribute('aria-expanded', String(!sb.hidden));
      if (!sb.hidden) { searchLive = true; if (q) q.focus(); }
    });
    if (q) {
      var run = function () {
        var v = q.value.trim();
        catalogState.q = v;
        go('#/catalog?q=' + encodeURIComponent(v));
        render();
      };
      var timer = null;
      q.addEventListener('input', function () {
        var v = q.value;
        searchLive = true;
        catalogState.q = v;
        clearTimeout(timer);
        timer = setTimeout(function () {
          if (parseHash().path === '#/catalog') render();
          else go('#/catalog?q=' + encodeURIComponent(v.trim()));
        }, 160);
      });
      q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(timer); run(); } });
    }
    var hints = $('#searchHints');
    if (hints) hints.innerHTML = ['باييا','شيش طاووق','لازانيا','كيمتشي','كسكس'].map(function (t) {
      return '<button class="hint" data-act="hint" data-id="' + esc(t) + '">' + esc(t) + '</button>';
    }).join('');
    H['hint'] = function (el) { catalogState.q = el.dataset.id; go('#/catalog?q=' + encodeURIComponent(el.dataset.id)); render(); };
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); window.__installPrompt = e; });
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      navigator.serviceWorker.register('sw.js').catch(function () { /* ملف مباشر أو تصفح خاص */ });
    }
    render();
  }


  /* ============================================================
     تبويب العروض (للجمهور) — كوبونات + رحلة الأسبوع + نقاط الولاء
     ============================================================ */
  function viewOffers() {
    var ph = state.customer.phone || '';
    var pts = ph ? (state.points[ph] || 0) : 0;
    var wj = weekJourney();
    var coupons = D.coupons.map(function (c) {
      var on = state.coupon === c.code;
      return '<div class="offer-card">' +
        '<div class="offer-card__code">' + esc(c.code) + '</div>' +
        '<p>' + esc(c.note) + (c.min ? ' — الحد الأدنى ' + money(c.min) : '') + '</p>' +
        '<div style="display:flex;gap:6px;margin-top:8px">' +
          '<button class="btn btn--sm ' + (on ? 'btn--ghost' : 'btn--cta') + '" data-act="apply-code" data-id="' + esc(c.code) + '">' +
            (on ? 'متطبّق' : 'طبّقه على السلة') + '</button>' +
          '<button class="btn btn--ghost btn--sm" data-act="copy-code" data-id="' + esc(c.code) + '">' + icon('copy', 15) + ' انسخ</button>' +
        '</div></div>';
    }).join('');
    var picks = ['tr-2','es-4','jp-1','mx-4'].map(byId).filter(Boolean);
    return '<section class="sec"><div class="sec__head"><div><h2>العروض</h2><p>كوبونات، رحلة الأسبوع، ونقاط خلطة</p></div></div>' +
      '<div class="panel" style="background:linear-gradient(140deg,#0B2E23,#1B6249);color:#F6EDDA;border:0">' +
        '<h2 style="color:#fff">رحلة الأسبوع</h2>' +
        '<p style="color:rgba(246,237,218,.82);font-size:13px">' + esc(wj.name) + ' — ' + esc(wj.sub) + '</p>' +
        jstrip(wj, 4) +
        '<div class="jcard__flags">' + wj.cuisines.map(function (c) {
          var cu = D.cuisines.filter(function (x) { return x.id === c; })[0];
          return '<span>' + esc(cu ? cu.name : c) + '</span>';
        }).join('') + '</div>' +
        '<div style="display:flex;align-items:center;gap:10px;margin-top:6px;flex-wrap:wrap">' +
          '<span class="jcard__prices"><span class="jcard__plabel">سعر الرحلة · ٥ أطباق</span><span class="jcard__price">' + moneyP(wj.price) + '</span></span>' +
          '<button class="btn btn--cta btn--sm" data-act="j-add" data-id="' + esc(wj.id) + '">ضيفها للسلة</button>' +
          '<a class="btn btn--cream btn--sm" href="#/journey">كل الرحلات</a>' +
        '</div>' +
      '</div>' +
      '<div class="sec__head" style="margin-top:22px"><div><h3 style="font-family:var(--display);font-size:22px;color:var(--green-900)">كوبونات شغّالة</h3></div></div>' +
      '<div class="offers-grid">' + coupons + '</div>' +
      '<div class="sec__head" style="margin-top:22px"><div><h3 style="font-family:var(--display);font-size:22px;color:var(--green-900)">نقاط خلطة</h3>' +
        '<p>' + (ph ? 'رصيدك ' + ar(pts) + ' نقطة على ' + esc(ph) : 'سجّل رقمك في حسابي أو في الإتمام عشان النقاط تتحسب') + '</p></div>' +
        '<a class="sec__link" href="#/loyalty">التفاصيل</a></div>' +
      '<div class="tiers" style="margin-top:0">' + D.loyalty.rewards.map(function (r) {
        return '<div class="tier' + (pts >= r.points ? ' is-hit' : '') + '" style="background:var(--white);border:1px solid var(--line);color:var(--ink-2)">' +
          '<b style="color:var(--green-900)">' + ar(r.points) + '</b>' + esc(r.label) + '</div>';
      }).join('') + '</div>' +
      '<div class="sec__head" style="margin-top:22px"><div><h3 style="font-family:var(--display);font-size:22px;color:var(--green-900)">على مِزاج الناس</h3><p>أصناف عليها طلب الأسبوع ده</p></div>' +
        '<a class="sec__link" href="#/catalog">الكتالوج</a></div>' +
      '<div class="pgrid">' + picks.map(productCard).join('') + '</div>' +
      '<div class="panel" style="margin-top:16px"><h2>إشعارات العروض</h2>' +
        '<p>بنبعت تنبيه أول ما ينزل عرض أو رحلة جديدة — بدون رسائل كتير.</p>' +
        '<button class="btn btn--ghost btn--sm" data-act="notif-on" style="margin-top:8px">' + icon('star', 16) + (state.notif ? ' الإشعارات مفعّلة' : ' فعّل الإشعارات') + '</button>' +
      '</div>' +
      '</section>' + footBlock();
  }

  /* ============================================================
     حسابي (للجمهور) — بياناتي، أوردراتي، نقاطي، لوحة المالك
     ============================================================ */
  function viewAccount() {
    var c = state.customer;
    var myOrders = state.orders.filter(function (o) { return o.channel !== 'b2b'; });
    var pts = c.phone ? (state.points[c.phone] || 0) : 0;
    var areaOpts = '<option value="">اختار المنطقة</option>' + D.areaList.map(function (a) {
      return '<option value="' + esc(a.id) + '"' + (c.areaId === a.id ? ' selected' : '') + '>' + esc(a.name) + '</option>';
    }).join('');
    return '<section class="sec"><div class="sec__head"><div><h2>حسابي</h2><p>' + (c.name ? esc(c.name) : 'بياناتك بتتحفظ على جهازك') + '</p></div>' +
      '<a class="sec__link" href="#/track">تتبع الطلب؟</a></div>' +
      '<div class="panel"><h2>بياناتي</h2><div class="form">' +
        '<div class="grid2"><div class="field"><label for="acName">الاسم</label><input id="acName" value="' + esc(c.name) + '"></div>' +
        '<div class="field"><label for="acPhone">الموبايل</label><input id="acPhone" inputmode="tel" value="' + esc(c.phone) + '"></div></div>' +
        '<div class="field"><label for="acArea">المنطقة</label><select id="acArea">' + areaOpts + '</select></div>' +
        '<div class="field"><label for="acAddr">العنوان</label><textarea id="acAddr" rows="2">' + esc(c.address) + '</textarea></div>' +
        '<button class="btn btn--cta btn--sm" data-act="save-account">' + icon('check', 16) + ' احفظ بياناتي</button>' +
      '</div></div>' +
      ((pts || myOrders.length) ? '<div class="kpis" style="margin-top:12px">' +
        (pts ? '<div class="kpi"><b>' + ar(pts) + '</b><span>نقطة خلطة</span></div>' : '') +
        (myOrders.length ? '<div class="kpi"><b>' + ar(myOrders.length) + '</b><span>طلب عندك</span></div>' : '') +
      '</div>' : '') +
      '<div class="panel" style="margin-top:12px"><h2>نسخي اللي بعتها</h2>' +
        '<p style="font-size:12px;color:var(--muted)">دي نسخة من الطلبات اللي جهّزتها على الجهاز ده. مش سجل استلام عند المطبخ — الاستلام بيحصل على واتساب.</p>' +
        (myOrders.length ? myOrders.map(function (o) {
          return '<div class="srow"><span>' + esc(new Date(o.at).toLocaleDateString('ar-EG')) + ' · ' + ar(o.lines.length) + ' صنف</span>' +
            '<b>' + moneyP(o.total) + '</b></div>';
        }).join('') : '<p style="font-size:13px;color:var(--muted)">لسه مفيش نسخ. أول ما تجهّز طلب هيظهر هنا.</p>') +
      '</div>' +
      '<div class="panel" style="margin-top:12px"><h2>أدوات</h2>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
          '<button class="btn btn--ghost btn--sm" data-act="backup">' + icon('dl', 16) + ' نسخة احتياطية</button>' +
          '<button class="btn btn--ghost btn--sm" data-act="restore-open">' + icon('up', 16) + ' استرجاع</button>' +
          '<button class="btn btn--ghost btn--sm" data-act="install">' + icon('dl', 16) + ' ثبّت على الشاشة</button>' +
          '<a class="btn btn--ghost btn--sm" href="#/about">عننا</a>' +
          '<a class="btn btn--ghost btn--sm" href="#/b2b">قسم الجملة</a>' +
        '</div>' +
        '<p class="note" style="margin-top:10px">' + icon('lock') + '<span>البيانات (السلة، الأوردرات، تعديلات الأسعار) محفوظة في متصفح الجهاز ده. خد نسخة احتياطية قبل ما تمسح بيانات المتصفح.</span></p>' +
      '</div></section>' + footBlock();
  }

  /* ============================================================
     عروض الجملة — كرتونة، حدود كمية، خصم ٨٪
     ============================================================ */
  function viewB2BOffers() {
    var rows = liveProducts().map(function (p) {
      return { p:p, save:cartonRetail(p) - cartonWs(p) };
    }).sort(function (a, b) { return b.save - a.save; }).slice(0, 10);
    return '<section class="sec"><div class="sec__head"><div><h2>عروض الجملة</h2><p>أسعار كراتين، حدود كمية، وخصم ٨٪</p></div></div>' +
      '<div class="pgrid pgrid--3">' +
        '<div class="panel"><h2>سعر الكرتونة</h2><p>السعر المعروض للكرتونة كاملة (' + rng(10,12) + ' عبوة). مفيش أسعار عبوة مفردة في القسم ده.</p></div>' +
        '<div class="panel"><h2>حد الـ ١٠ كراتين</h2><p>لما كمية الصنف توصل ' + ar(D.pricing.wholesaleMinUnits) + ' كراتين، السعر بينزل ٨٪ لوحده — بدون كود ولا كلام.</p></div>' +
        '<div class="panel"><h2>الصواني</h2><p>صينية ٢ كجم أو ٥ كجم بسعر محسوب من سعر الكيلو. مناسبة للمطاعم والمناسبات.</p></div>' +
      '</div>' +
      '<div class="panel" style="margin-top:12px"><h2>أعلى توفير في الكرتونة</h2>' +
        '<div class="scrollx"><table class="tbl"><thead><tr><th>الصنف</th><th>الكرتونة</th><th>من ١٠ كراتين</th><th>التوفير</th></tr></thead><tbody>' +
        rows.map(function (r) {
          return '<tr><td><a href="#/b2b/p/' + esc(r.p.id) + '" style="text-decoration:underline">' + esc(r.p.name) + '</a></td>' +
            '<td class="num">' + moneyP(cartonRetail(r.p)) + '</td><td class="num">' + moneyP(cartonWs(r.p)) + '</td>' +
            '<td class="num" style="color:var(--ok);font-weight:700">' + moneyP(r.save) + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="note" style="margin-top:10px">' + icon('check') + '<span>الأسعار دي بتتحسب من نفس مصدر السعر في البرنامج: شرا +٢٥٪ للجمهور، والجملة ٨٪ أقل. مفيش كتالوج تاني للجملة.</span></p>' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">' +
        '<a class="btn btn--cta btn--sm" href="#/b2b/catalog">كتالوج الجملة</a>' +
        '<button class="btn btn--ghost btn--sm" data-act="b-quote">اطلب عرض سعر</button>' +
      '</div></section>' + footBlock();
  }

  /* ============================================================
     حسابي (جملة) — بيانات النشاط + أوردراتي
     ============================================================ */
  function viewB2BAccount() {
    var c = state.b2b;
    var list = state.orders.filter(function (o) { return o.channel === 'b2b'; });
    var areaOpts = '<option value="">اختار المنطقة</option>' + D.areaList.map(function (a) {
      return '<option value="' + esc(a.id) + '"' + (c.areaId === a.id ? ' selected' : '') + '>' + esc(a.name) + '</option>';
    }).join('');
    return '<section class="sec"><div class="sec__head"><div><h2>حسابي — جملة</h2><p>' + (c.biz ? esc(c.biz) : 'بيانات النشاط بتتحفظ على جهازك') + '</p></div>' +
      '<a class="sec__link" href="#/b2b/orders">طلباتي</a></div>' +
      '<div class="panel"><h2>بيانات النشاط</h2><div class="form">' +
        '<div class="field"><label for="baBiz">اسم النشاط</label><input id="baBiz" value="' + esc(c.biz) + '"></div>' +
        '<div class="grid2"><div class="field"><label for="baType">نوع النشاط</label><select id="baType">' +
          D.b2b.businessTypes.map(function (t) { return '<option' + (c.type === t ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') +
        '</select></div><div class="field"><label for="baContact">المسؤول</label><input id="baContact" value="' + esc(c.contact) + '"></div></div>' +
        '<div class="grid2"><div class="field"><label for="baPhone">الموبايل</label><input id="baPhone" inputmode="tel" value="' + esc(c.phone) + '"></div>' +
        '<div class="field"><label for="baArea">المنطقة</label><select id="baArea">' + areaOpts + '</select></div></div>' +
        '<div class="field"><label for="baAddr">العنوان</label><textarea id="baAddr" rows="2">' + esc(c.address) + '</textarea></div>' +
        '<div class="field"><label for="baDay">يوم التوصيل المفضل</label><select id="baDay">' + D.b2b.deliveryDays.map(function (d) {
          return '<option' + (c.day === d ? ' selected' : '') + '>' + esc(d) + '</option>';
        }).join('') + '</select></div>' +
        '<button class="btn btn--cta btn--sm" data-act="b-save-account">' + icon('check', 16) + ' احفظ بيانات النشاط</button>' +
      '</div></div>' +
      '<div class="panel" style="margin-top:12px"><h2>آخر طلبات الجملة</h2>' +
        (list.length ? list.slice(0, 6).map(function (o) {
          return '<div class="srow"><span>' + esc(o.code) + ' · ' + esc(dayKey(o.at)) + '</span>' +
            '<b>' + moneyP(o.total) + '</b></div>';
        }).join('') : '<p style="font-size:13px;color:var(--muted)">لسه مفيش أوردرات جملة.</p>') +
      '</div>' +
      '<div class="panel" style="margin-top:12px"><h2>الشروط</h2>' +
        '<p style="font-size:13px">' + esc(D.b2b.termsNote) + '</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' +
          '<a class="btn btn--ghost btn--sm" href="#/home">رجوع لقسم البيع</a>' +
          '<button class="btn btn--ghost btn--sm" data-act="b-quote">طلب عرض سعر</button>' +
        '</div>' +
      '</div></section>' + footBlock();
  }

  /* ---------------- أفعال العروض والحساب ---------------- */
  H['apply-code'] = function (el) {
    state.coupon = el.dataset.id; save();
    toast('كود <b>' + esc(el.dataset.id) + '</b> اتطبق على السلة', 'ok');
    go('#/cart'); render();
  };
  H['copy-code'] = function (el) { copyText(el.dataset.id); };
  H['save-account'] = function () {
    var name = (($('#acName') || {}).value || '').trim(), phone = (($('#acPhone') || {}).value || '').trim();
    var areaId = (($('#acArea') || {}).value || ''), addr = (($('#acAddr') || {}).value || '').trim();
    state.customer = Object.assign({}, state.customer, { name:name, phone:phone, areaId:areaId, address:addr });
    save(); render(); toast('بياناتك اتحفظت', 'ok');
  };
  H['save-brand'] = function () {
    var g = function (id) { return (($('#' + id) || {}).value || '').trim(); };
    state.settings = Object.assign({}, state.settings, { whatsapp:g('setWa'), phone:g('setPhone'), address:g('setAddr') });
    save(); render(); toast('بيانات التواصل اتحفظت — رسالة الطلب بقت على الرقم ده', 'ok');
  };
  H['b-save-account'] = function () {
    var g = function (id) { return (($('#' + id) || {}).value || '').trim(); };
    state.b2b = Object.assign({}, state.b2b, {
      biz:g('baBiz'), type:g('baType'), contact:g('baContact'), phone:g('baPhone'),
      areaId:g('baArea'), address:g('baAddr'), day:g('baDay')
    });
    save(); render(); toast('بيانات النشاط اتحفظت', 'ok');
  };


  /* ============================================================
     البيانات — ربط الأصناف والأسعار والمخزون ببرنامج الحسابات
     (استيراد تصدير JSON من برنامجك، أو تعديل يدوي من تاب الأصناف)
     ============================================================ */
  function adminData() {
    var last = state.lastImport ? new Date(state.lastImport.at) : null;
    var placeholders = allProducts().filter(function (p) { return p.placeholder; }).length;
    return '<div class="panel"><h2>مصدر بيانات الأصناف</h2>' +
      '<p style="font-size:13px;color:var(--muted)">الأصناف والأسعار والمخزون في البرنامج ده بتتقرا من مكان واحد. تقدر تستورد تصدير من برنامج الحسابات بتاعك (JSON) فيحدّث الأسعار والمخزون على نفس الأصناف، من غير ما يعمل كتالوج تاني.</p>' +
      '<div class="kv" style="margin-top:12px">' +
        '<div><b>أصناف في الكتالوج</b><span>' + ar(allProducts().length) + '</span></div>' +
        '<div><b>أصناف تجريبية</b><span>' + ar(placeholders) + '</span></div>' +
        '<div><b>آخر استيراد</b><span>' + (last ? esc(last.toLocaleDateString('ar-EG')) : 'لسه') + '</span></div>' +
        '<div><b>قاعدة السعر</b><span>شرا +' + ar(25) + '٪</span></div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">' +
        '<label class="btn btn--cta btn--sm" style="cursor:pointer">' + icon('up', 16) + ' استيراد من برنامج الحسابات' +
          '<input type="file" id="accFile" accept="application/json,.json" data-act="import-accounting" style="display:none"></label>' +
        '<button class="btn btn--ghost btn--sm" data-act="template-download">' + icon('dl', 16) + ' نزّل قالب الاستيراد</button>' +
        '<button class="btn btn--ghost btn--sm" data-act="backup">' + icon('dl', 16) + ' نسخة احتياطية</button>' +
      '</div>' +
      '<div class="warn" style="margin-top:12px">' + icon('warn') + '<span>الربط المباشر بقاعدة بيانات برنامج الحسابات (Supabase) محتاج مفاتيح مشروعك وإذن منك. اللي شغّال دلوقتي: تصدير من برنامجك → استيراد هنا. الخطوات في docs/accounting-bridge.md.</span></div>' +
      '</div>' +
      '<div class="panel"><h2>بيانات التواصل المستخدمة في الطلبات</h2>' +
        '<div class="field"><label for="setWa">رقم واتساب المطبخ (بصيغة دولية: 2010xxxxxxx)</label>' +
          '<input id="setWa" inputmode="tel" value="' + esc((state.settings && state.settings.whatsapp) || D.brand.whatsapp || '') + '" placeholder="2010xxxxxxxx">' +
          '<small>ده الرقم اللي رسالة الطلب بتفتح عليه. لو فاضي، العميل بياخد نص الطلب وينسخه بنفسه.</small></div>' +
        '<div class="field" style="margin-top:8px"><label for="setPhone">رقم الموبايل/الأرضي للعرض</label>' +
          '<input id="setPhone" value="' + esc((state.settings && state.settings.phone) || D.brand.phone || '') + '"></div>' +
        '<div class="field" style="margin-top:8px"><label for="setAddr">عنوان المطبخ</label>' +
          '<input id="setAddr" value="' + esc((state.settings && state.settings.address) || D.brand.address || '') + '"></div>' +
        '<button class="btn btn--cta btn--sm" data-act="save-brand" style="margin-top:10px">' + icon('check', 16) + ' احفظ</button>' +
      '</div>' +
      '<div class="panel"><h2>قواعد التسعير المطبّقة</h2>' +
        '<div class="srow"><span>الجمهور</span><b>سعر الشرا + ' + ar(25) + '٪</b></div>' +
        '<div class="srow"><span>الجملة</span><b>' + ar(8) + '٪ أقل من الجمهور</b></div>' +
        '<div class="srow"><span>بيتفعّل من</span><b>' + ar(D.pricing.wholesaleMinUnits) + ' كراتين</b></div>' +
        '<div class="srow"><span>التقريب</span><b>لأقرب ٥ جنيه</b></div>' +
        '<p class="note" style="margin-top:8px">' + icon('check') + '<span>دي قواعد حمدي المسجلة، والبرنامج بيطبّقها لوحده على كل صنف. عدّل النسب من data.js → pricing لو اتغيرت.</p>' +
      '</div>';
  }

  function importAccounting(text) {
    var data;
    try { data = JSON.parse(text); } catch (e) { toast('الملف مش JSON صالح', 'warn'); return; }
    var rows = Array.isArray(data) ? data : (data.items || data.products || data.data || []);
    if (!Array.isArray(rows) || !rows.length) { toast('مفيش أصناف في الملف. استخدم القالب اللي في docs/accounting-bridge.md', 'warn'); return; }
    var matched = 0, added = 0, skipped = 0, i, row, p, target;
    for (i = 0; i < rows.length; i++) {
      row = rows[i];
      var nm = (row.name || row.item || row.title || '').toString().trim();
      if (!nm) { skipped++; continue; }
      p = allProducts().filter(function (x) { return x.name === nm; })[0] ||
          allProducts().filter(function (x) { return x.name.indexOf(nm) > -1 && nm.length > 2; })[0];
      var purchase = Number(row.purchase || row.cost || row.buy || 0);
      var price = Number(row.price || row.retail || row.sell || 0);
      var stock = row.stock != null ? Number(row.stock) : (row.qty != null ? Number(row.qty) : null);
      if (p) {
        var upd = {};
        if (purchase > 0) { upd.purchase = purchase; upd.price = D.round5(purchase * (1 + D.pricing.retailMarkup)); }
        else if (price > 0) { upd.price = D.round5(price); }
        if (stock != null && !isNaN(stock)) upd.stock = Math.max(0, Math.round(stock));
        if (Object.keys(upd).length) { state.overrides[p.id] = Object.assign({}, state.overrides[p.id], upd); matched++; }
        else skipped++;
      } else {
        var kid = row.kind && D.kinds[row.kind] ? row.kind : 'fried';
        var cid = row.cuisine || 'khalta';
        var cu = D.cuisines.concat(D.ranges).filter(function (c) { return c.id === cid || c.name === cid; })[0];
        state.custom.push({
          id:'c' + Date.now().toString(36) + i, name:nm, cuisineId:cu ? cu.id : 'khalta', cuisineName:cu ? cu.name : 'خلطة',
          kind:kid, kindLabel:D.kinds[kid].label, tint:'#7A3A1E', desc:(row.desc || 'صنف مستورد من برنامج الحسابات — عدّل وصفه.'),
          purchase:purchase || 0, price:price ? D.round5(price) : D.round5((purchase || 0) * 1.25),
          weight:row.weight || D.kinds[kid].weight, weightG:500, cartonQty:Number(row.cartonQty || D.kinds[kid].cartonQty),
          stock:stock != null ? Math.max(0, Math.round(stock)) : 0, active:true, image:row.image || '', placeholder:true, rangeId:''
        });
        added++;
      }
    }
    state.lastImport = { at:new Date().toISOString(), matched:matched, added:added, skipped:skipped };
    save(); render();
    toast('الاستيراد خلص: ' + ar(matched) + ' صنف اتحدّث، ' + ar(added) + ' جديد، ' + ar(skipped) + ' اتجاهل', added || matched ? 'ok' : 'warn');
  }

  function templateFile() {
    return JSON.stringify({
      note: 'قالب استيراد من برنامج الحسابات — سطر لكل صنف. name لازم يطابق اسم الصنف في الكتالوج عشان يتحدّث، أو هيتضاف كصنف جديد.',
      items: [
        { name:'شيش طاووق', purchase:156, stock:120 },
        { name:'باييا', purchase:112, stock:60 },
        { name:'كفتة', purchase:180, stock:40, kind:'grilled', cuisine:'khalta' }
      ]
    }, null, 2);
  }

  H['template-download'] = function () {
    download('accounting-import-template.json', templateFile());
    toast('القالب اتنزل', 'ok');
  };
  H['import-accounting'] = function () {};

  window.__KH = {
    state: state, render: render, go: go, totals: totals, b2bTotals: b2bTotals,
    addToCart: addToCart, b2bAdd: b2bAdd, placeOrder: placeOrder, placeB2BOrder: placeB2BOrder,
    byId: byId, allProducts: allProducts, retailOf: retailOf, wsOf: wsOf,
    cartonRetail: cartonRetail, cartonWs: cartonWs, platterPrice: platterPrice,
    importAccounting: importAccounting, feedRows: feedRows, orderText: orderText, save: save, count: count, plural: plural, W: W
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
