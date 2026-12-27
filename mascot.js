/* ============================================================
   شخصية البراند: «لُهى» — بنت إسكندرانية
   حجاب أخضر، ملاية، سماعة، وكوبري ستانلي وراها.
   رسم متجه بالكامل (SVG) — مفيش صور.
   ============================================================ */
(function (global) {
  'use strict';

  var C = {
    green:'#0E3B2E', greenDeep:'#08251C', greenMid:'#14503C', greenSoft:'#1B6249',
    cream:'#F6EDDA', cream2:'#EFE1C4', cream3:'#E3D2AF',
    orange:'#E85D1F', orange2:'#FF7A33', orangeDeep:'#B84512',
    skin:'#DCA57B', skinShade:'#C68A61', skinLight:'#EFC7A3',
    hair:'#2A1A14', wrap:'#15271F', wrapLight:'#22392E'
  };

  function bridge(o) {
    o = o || .2;
    var s = '<g fill="' + C.green + '" opacity="' + o + '">', x, i;
    s += '<rect x="10" y="252" width="340" height="7" rx="3.5"/>';
    s += '<rect x="10" y="244" width="340" height="3" rx="1.5" opacity=".85"/>';
    for (i = 0; i < 28; i++) { s += '<rect x="' + (14 + i * 12) + '" y="234" width="2.2" height="10" rx="1"/>'; }
    for (i = 0; i < 5; i++) {
      x = 14 + i * 66;
      s += '<path d="M' + x + ' 259 q33 44 66 0" fill="none" stroke="' + C.green + '" stroke-width="4.4"/>';
      s += '<rect x="' + (x + 62) + '" y="259" width="6" height="44" rx="2"/>';
    }
    s += '<rect x="10" y="303" width="340" height="6" rx="3"/></g>';
    return s;
  }

  function steam(x, y, sc, op) {
    return '<g stroke="' + C.cream + '" stroke-width="3.2" fill="none" stroke-linecap="round" opacity="' + (op || .8) + '" transform="translate(' + x + ',' + y + ') scale(' + sc + ')">' +
      '<path d="M-10 0c-6-9 6-13 0-22"/><path d="M0 2c-6-10 6-14 0-24"/><path d="M10 0c-6-9 6-13 0-22"/></g>';
  }

  /* الراس في إحداثيات محلية، مركز الوش = (0,0) */
  function head(expr, uid) {
    var id = uid || 'h';
    return '' +
    '<g>' +
      '<ellipse cx="0" cy="4" rx="61" ry="67" fill="url(#kh-hij-' + id + ')"/>' +
      '<path d="M-60 30c-9 14-13 28-11 40 2 12 12 18 25 18 9 0 16-3 21-9-16-12-30-28-35-49z" fill="' + C.greenMid + '"/>' +
      '<path d="M60 30c9 14 13 28 11 40-2 12-12 18-25 18-9 0-16-3-21-9 16-12 30-28 35-49z" fill="' + C.greenMid + '"/>' +
      '<ellipse cx="0" cy="1" rx="42" ry="48" fill="' + C.skinShade + '"/>' +
      '<ellipse cx="0" cy="0" rx="39" ry="45" fill="' + C.skin + '"/>' +
      /* حواجب */
      '<path d="M-27-17c6-5 15-5 21-2" fill="none" stroke="' + C.hair + '" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M27-17c-6-5-15-5-21-2" fill="none" stroke="' + C.hair + '" stroke-width="3" stroke-linecap="round"/>' +
      /* عيون */
      '<ellipse cx="-17" cy="-6" rx="6.4" ry="7.2" fill="#FFFDF7"/>' +
      '<ellipse cx="17" cy="-6" rx="6.4" ry="7.2" fill="#FFFDF7"/>' +
      '<ellipse cx="-16.6" cy="-5.6" rx="3.5" ry="4.3" fill="' + C.greenDeep + '"/>' +
      '<ellipse cx="16.6" cy="-5.6" rx="3.5" ry="4.3" fill="' + C.greenDeep + '"/>' +
      '<circle cx="-18" cy="-7.4" r="1.4" fill="#fff"/><circle cx="15.2" cy="-7.4" r="1.4" fill="#fff"/>' +
      '<path d="M-24-12c3-2 7-2 10 0M24-12c-3-2-7-2-10 0" fill="none" stroke="' + C.hair + '" stroke-width="2" stroke-linecap="round"/>' +
      /* مناخير */
      '<path d="M0 1c-1 5-3 8 1 9" fill="none" stroke="' + C.skinShade + '" stroke-width="2.1" stroke-linecap="round"/>' +
      /* ابتسامة */
      '<path d="M-10 19c4 6 16 6 20 0" fill="none" stroke="#A9583F" stroke-width="2.7" stroke-linecap="round"/>' +
      '<path d="M-8 18.5c5 2 11 2 16 0" fill="none" stroke="#C97A5C" stroke-width="1.5" stroke-linecap="round" opacity=".65"/>' +
      '<ellipse cx="-26" cy="11" rx="7" ry="4.2" fill="' + C.orange + '" opacity=".16"/>' +
      '<ellipse cx="26" cy="11" rx="7" ry="4.2" fill="' + C.orange + '" opacity=".16"/>' +
      /* حافة الحجاب */
      '<path d="M-52-20c-6 18-4 38 4 54" fill="none" stroke="' + C.cream + '" stroke-width="2" opacity=".38"/>' +
      '<path d="M52-20c6 18 4 38-4 54" fill="none" stroke="' + C.cream + '" stroke-width="2" opacity=".38"/>' +
      /* سماعة */
      '<path d="M-48-8c0-32 20-50 48-50s48 18 48 50" fill="none" stroke="' + C.orangeDeep + '" stroke-width="11.5" stroke-linecap="round"/>' +
      '<path d="M-48-8c0-32 20-50 48-50s48 18 48 50" fill="none" stroke="' + C.orange + '" stroke-width="7.6" stroke-linecap="round"/>' +
      '<rect x="-62" y="-12" width="26" height="44" rx="12" fill="' + C.orangeDeep + '"/>' +
      '<rect x="-60" y="-10" width="22" height="40" rx="10" fill="' + C.orange + '"/>' +
      '<circle cx="-49" cy="10" r="5.6" fill="' + C.cream + '" opacity=".9"/>' +
      '<rect x="36" y="-12" width="26" height="44" rx="12" fill="' + C.orangeDeep + '"/>' +
      '<rect x="38" y="-10" width="22" height="40" rx="10" fill="' + C.orange + '"/>' +
      '<circle cx="49" cy="10" r="5.6" fill="' + C.cream + '" opacity=".9"/>' +
      '<path d="M36 30c-7 5-12 11-14 18" fill="none" stroke="' + C.orangeDeep + '" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="20" cy="51" r="3.8" fill="' + C.orange + '"/>' +
      (expr === 'wow' ? '<ellipse cx="0" cy="20" rx="6" ry="5" fill="#8E4433"/>' : '') +
      (expr === 'hmm' ? '<path d="M-9 20c5 0 11-1 16-4" fill="none" stroke="#A9583F" stroke-width="2.6" stroke-linecap="round"/>' : '') +
    '</g>';
  }

  function hijabDefs(id) {
    return '<linearGradient id="kh-hij-' + id + '" x1="0" y1="0" x2=".4" y2="1">' +
      '<stop offset="0" stop-color="#1B6249"/><stop offset=".55" stop-color="#14503C"/><stop offset="1" stop-color="#0C3527"/></linearGradient>';
  }

  /* ---------- الهيرو ---------- */
  function hero() {
    return '<svg viewBox="0 0 360 470" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="لُهى: بنت إسكندرانية بحجاب وملاية وسماعة، وكوبري ستانلي وراها">' +
      '<defs>' + hijabDefs('hero') +
        '<clipPath id="kh-arch"><path d="M34 448V206a146 146 0 0 1 292 0v242z"/></clipPath>' +
        '<linearGradient id="kh-wrap" x1=".2" y1="0" x2=".8" y2="1">' +
          '<stop offset="0" stop-color="#233D31"/><stop offset=".5" stop-color="#15271F"/><stop offset="1" stop-color="#0A1712"/></linearGradient>' +
        '<linearGradient id="kh-bowl" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#FFFDF7"/><stop offset="1" stop-color="#EFE1C4"/></linearGradient>' +
      '</defs>' +
      '<path d="M34 448V206a146 146 0 0 1 292 0v242z" fill="' + C.cream + '"/>' +
      '<g clip-path="url(#kh-arch)">' +
        '<circle cx="262" cy="128" r="54" fill="' + C.orange + '" opacity=".13"/>' +
        '<circle cx="262" cy="128" r="31" fill="' + C.orange + '" opacity=".11"/>' +
        bridge(.19) +
        '<path d="M0 300q45 10 90 0t90 0t90 0t90 0v148H0z" fill="' + C.green + '" opacity=".07"/>' +
        '<path d="M0 318q45 10 90 0t90 0t90 0t90 0v130H0z" fill="' + C.green + '" opacity=".05"/>' +
      '</g>' +
      '<path d="M34 448V206a146 146 0 0 1 292 0v242z" fill="none" stroke="' + C.cream3 + '" stroke-width="1.6" stroke-dasharray="3 6" opacity=".85"/>' +
      '<g clip-path="url(#kh-arch)">' +
        /* رقبة */
        '<path d="M164 196h32v34h-32z" fill="' + C.skinShade + '"/>' +
        '<path d="M166 196h28v20h-28z" fill="' + C.skin + '"/>' +
        /* الجسم / الملاية */
        '<path d="M180 226c-20 0-40 8-48 20-12 18-17 46-21 78-4 34-10 76-16 122h170c-6-46-12-88-16-122-4-32-9-60-21-78-8-12-28-20-48-20z" fill="url(#kh-wrap)"/>' +
        /* حافة الملاية الكريمي */
        '<path d="M180 226c-18 0-38 8-48 22-12 18-18 46-22 78-4 34-9 70-14 116" fill="none" stroke="' + C.cream + '" stroke-width="2.6" opacity=".28"/>' +
        '<path d="M180 226c18 0 38 8 48 22 12 18 18 46 22 78 4 34 9 70 14 116" fill="none" stroke="' + C.cream + '" stroke-width="2.6" opacity=".28"/>' +
        /* خياطة وسط + كتف */
        '<path d="M180 236v206" stroke="' + C.cream + '" stroke-width="1.6" opacity=".13"/>' +
        '<path d="M148 240c10 6 22 9 32 9s22-3 32-9" fill="none" stroke="' + C.cream + '" stroke-width="1.8" opacity=".18"/>' +
        /* طيات */
        '<g stroke="' + C.cream + '" stroke-width="2" fill="none" opacity=".10" stroke-linecap="round">' +
          '<path d="M126 320c8 26 10 58 8 96"/><path d="M234 320c-8 26-10 58-8 96"/>' +
          '<path d="M180 330v100"/><path d="M156 400c2-22 2-44 0-64"/><path d="M204 400c-2-22-2-44 0-64"/>' +
        '</g>' +
        /* حزام برتقالي على الوسط */
        '<path d="M112 338c20-10 46-15 68-15s48 5 68 15" fill="none" stroke="' + C.orangeDeep + '" stroke-width="19" stroke-linecap="round"/>' +
        '<path d="M112 336c20-10 46-15 68-15s48 5 68 15" fill="none" stroke="' + C.orange + '" stroke-width="13" stroke-linecap="round"/>' +
        '<path d="M132 332c14-6 32-9 48-9" fill="none" stroke="' + C.cream + '" stroke-width="2" opacity=".5"/>' +
        /* عقدة الحزام */
        '<path d="M118 340c-12 16-16 34-14 52" fill="none" stroke="' + C.orange + '" stroke-width="9" stroke-linecap="round"/>' +
        '<path d="M132 344c4 18 2 36-6 52" fill="none" stroke="' + C.orangeDeep + '" stroke-width="8" stroke-linecap="round"/>' +
        '<circle cx="124" cy="340" r="9" fill="' + C.orangeDeep + '"/>' +
        /* الذراع اليسار: إيد على الوسط */
        '<path d="M130 254c-26 22-34 56-16 74" fill="none" stroke="#08130F" stroke-width="37" stroke-linecap="round"/>' +
        '<path d="M130 254c-26 22-34 56-16 74" fill="none" stroke="#43685A" stroke-width="28" stroke-linecap="round"/>' +
        '<path d="M121 318c4 6 9 10 14 11" fill="none" stroke="' + C.cream + '" stroke-width="3.2" opacity=".38" stroke-linecap="round"/>' +
        '<ellipse cx="126" cy="334" rx="12" ry="10" fill="' + C.skin + '" transform="rotate(18 126 334)"/>' +
        '<path d="M120 336c4 3 10 3 14 0" fill="none" stroke="' + C.skinShade + '" stroke-width="1.8" stroke-linecap="round"/>' +
        /* الذراع اليمين: شايلة طبق */
        steam(252, 292, 1, .75) +
        '<path d="M230 254c24 18 30 42 20 62" fill="none" stroke="#08130F" stroke-width="37" stroke-linecap="round"/>' +
        '<path d="M230 254c24 18 30 42 20 62" fill="none" stroke="#43685A" stroke-width="28" stroke-linecap="round"/>' +
        '<path d="M244 300c-2 7-5 12-9 15" fill="none" stroke="' + C.cream + '" stroke-width="3.2" opacity=".38" stroke-linecap="round"/>' +
        '<ellipse cx="256" cy="322" rx="42" ry="12" fill="' + C.orangeDeep + '" opacity=".18"/>' +
        '<path d="M214 314h84c0 17-12 28-42 28s-42-11-42-28z" fill="url(#kh-bowl)"/>' +
        '<ellipse cx="256" cy="314" rx="42" ry="11" fill="' + C.cream2 + '"/>' +
        '<ellipse cx="256" cy="313" rx="33" ry="7.5" fill="' + C.greenSoft + '"/>' +
        '<circle cx="244" cy="312" r="4" fill="' + C.orange + '"/><circle cx="260" cy="314" r="3.4" fill="' + C.cream + '"/><circle cx="268" cy="311" r="3" fill="' + C.orange2 + '"/>' +
        '<ellipse cx="256" cy="314" rx="42" ry="11" fill="none" stroke="' + C.orange + '" stroke-width="2.4"/>' +
        '<ellipse cx="232" cy="316" rx="13" ry="9.5" fill="' + C.skin + '" transform="rotate(-14 232 316)"/>' +
        '<path d="M226 318c4 3 9 3 13 0" fill="none" stroke="' + C.skinShade + '" stroke-width="1.8" stroke-linecap="round"/>' +
        /* نجمات */
        '<g fill="' + C.orange + '" opacity=".9">' +
          '<path d="M80 124l3.4 8 8.2 3.4-8.2 3.4-3.4 8-3.4-8-8.2-3.4 8.2-3.4z"/>' +
          '<path d="M296 188l2.5 5.8 6 2.5-6 2.5-2.5 5.8-2.5-5.8-6-2.5 6-2.5z" opacity=".7"/>' +
        '</g>' +
      '</g>' +
      /* الراس */
      '<g transform="translate(180 159)">' + head('smile', 'hero') + '</g>' +
    '</svg>';
  }

  /* ---------- نسخ صغيرة للحالات الفاضية ---------- */
  function mini(kind, size) {
    var s = size || 180, prop = '', expr = 'smile', uid = 'm' + (kind || 'a');
    if (kind === 'cart') {
      prop = '<g transform="translate(100 162)">' +
        '<path d="M-30-6h60l-7 34h-46z" fill="' + C.orange + '" opacity=".95"/>' +
        '<path d="M-30-6h60" stroke="' + C.orangeDeep + '" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M-24 28c0 8 4 12 10 12M24 28c0 8-4 12-10 12" stroke="' + C.orangeDeep + '" stroke-width="4" fill="none" stroke-linecap="round"/>' +
        '<circle cx="-16" cy="34" r="4.5" fill="' + C.orangeDeep + '"/><circle cx="16" cy="34" r="4.5" fill="' + C.orangeDeep + '"/></g>';
      expr = 'hmm';
    } else if (kind === 'search') {
      prop = '<g transform="translate(146 116) rotate(-16)">' +
        '<circle cx="0" cy="0" r="15" fill="none" stroke="' + C.orange + '" stroke-width="6"/>' +
        '<path d="M11 11l12 12" stroke="' + C.orange + '" stroke-width="7" stroke-linecap="round"/></g>';
      expr = 'hmm';
    } else if (kind === 'done') {
      prop = '<g transform="translate(100 160)"><circle cx="0" cy="0" r="21" fill="' + C.orange + '"/>' +
        '<path d="M-9 1l6 7 12-14" fill="none" stroke="#FFFDF7" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/></g>';
    } else if (kind === 'empty') {
      prop = '<g transform="translate(100 160)"><path d="M-26-10h52l-5 26h-42z" fill="none" stroke="' + C.orange + '" stroke-width="4.5" stroke-linejoin="round"/>' +
        '<path d="M-14-10c0-9 28-9 28 0" fill="none" stroke="' + C.orange + '" stroke-width="4.5"/></g>';
    }
    return '<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + s + '" aria-hidden="true">' +
      '<defs>' + hijabDefs(uid) + '</defs>' +
      '<circle cx="100" cy="100" r="96" fill="' + C.cream + '"/>' +
      '<circle cx="100" cy="100" r="96" fill="none" stroke="' + C.cream3 + '" stroke-width="1.4" stroke-dasharray="3 5"/>' +
      '<g transform="translate(100 84) scale(.82)">' + head(expr, uid) + '</g>' +
      prop +
    '</svg>';
  }


  /* ---------- نسخة الصدر (للهيرو): مقصوصة عند الصدر بشكل مقصود ---------- */
  function bust() {
    return '<svg viewBox="0 0 360 352" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="لُهى: بنت إسكندرانية بحجاب وسماعة، وكوبري ستانلي وراها">' +
      '<defs>' + hijabDefs('bust') +
        '<clipPath id="kh-arch-b"><path d="M28 312V198a152 152 0 0 1 304 0v114z"/></clipPath>' +
        '<linearGradient id="kh-hij-bust" x1=".2" y1="0" x2=".8" y2="1">' +
          '<stop offset="0" stop-color="#17513E"/><stop offset=".6" stop-color="#12402F"/><stop offset="1" stop-color="#0C3527"/></linearGradient>' +
      '</defs>' +
      '<path d="M28 312V198a152 152 0 0 1 304 0v114z" fill="' + C.cream + '"/>' +
      '<g clip-path="url(#kh-arch-b)">' +
        '<circle cx="258" cy="118" r="50" fill="' + C.orange + '" opacity=".13"/>' +
        bridge(.19) +
        '<path d="M0 296q45 10 90 0t90 0t90 0t90 0v56H0z" fill="' + C.green + '" opacity=".07"/>' +
      '</g>' +
      '<path d="M28 312V198a152 152 0 0 1 304 0v114z" fill="none" stroke="' + C.cream3 + '" stroke-width="1.6" stroke-dasharray="3 6" opacity=".85"/>' +
      '<g clip-path="url(#kh-arch-b)">' +
        '<path d="M164 214h32v30h-32z" fill="' + C.skinShade + '"/>' +
        '<path d="M166 214h28v18h-28z" fill="' + C.skin + '"/>' +
        /* كتفين + طرح الحجاب على الكتف */
        /* كتفين بحجاب أخضر (بورتريه مقصوص عند الصدر) */
        '<path d="M180 244c-24 0-44 10-54 24-6 8-8 22-9 46h126c-1-24-3-38-9-46-10-14-30-24-54-24z" fill="url(#kh-hij-bust)"/>' +
        '<path d="M180 248c-18 0-33 8-42 20" fill="none" stroke="' + C.cream + '" stroke-width="2.2" opacity=".34"/>' +
        '<path d="M180 248c18 0 33 8 42 20" fill="none" stroke="' + C.cream + '" stroke-width="2.2" opacity=".34"/>' +
        '<circle cx="180" cy="284" r="6.5" fill="' + C.orange + '"/>' +
        '<circle cx="180" cy="284" r="2.8" fill="' + C.cream + '" opacity=".9"/>' +
        '<g fill="' + C.orange + '" opacity=".85"><path d="M74 132l3 7.2 7.4 3-7.4 3-3 7.2-3-7.2-7.4-3 7.4-3z"/>' +
        '<path d="M292 190l2.3 5.4 5.6 2.3-5.6 2.3-2.3 5.4-2.3-5.4-5.6-2.3 5.6-2.3z" opacity=".7"/></g>' +
      '</g>' +
      '<g transform="translate(180 166) scale(.96)">' + head('smile', 'bust') + '</g>' +
    '</svg>';
  }

  global.Mascot = { hero: hero, bust: bust, mini: mini, palette: C };
})(window);
