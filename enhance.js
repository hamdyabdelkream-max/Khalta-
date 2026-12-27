
(function(){'use strict';var D=window.KHALTA;if(!D)return;
 // remove duplicate shawarma (keep first)
 var seen={};D.products=D.products.filter(function(p){if(seen[p.name])return false;seen[p.name]=1;return true});
 var nut={fried:[260,18,22,9],grilled:[210,14,24,6],veg:[150,7,18,5],pasta:[230,8,34,7]};

 var ING=[['دجاج',/دجاج|فراخ/],['لحم بقري',/لحم|كفتة|برجر|ستيك|إنتروكوت|تشيتشارون/],['سمك/مأكولات بحرية',/سمك|جمبري|روبيان|تونة|سلمون|بحري/],['جبنة',/جبن|جبنة/],['كريمة/ألبان',/كريمة|لبن|زبادي|بشاميل/],['بيض',/بيض/],['أرز',/أرز|رز|باييا|ريزوتو/],['مكرونة/عجين قمح',/مكرونة|باستا|عجين|بيتزا|لازانيا|نودلز/],['بطاطس',/بطاطس/],['طماطم',/طماطم|صلصة/],['بصل',/بصل/],['ثوم',/ثوم/],['فلفل',/فلفل/],['ليمون',/ليمون/],['زيت زيتون',/زيت زيتون/],['بابريكا',/بابريكا/],['أعشاب وتوابل المطبخ',/توابل|أعشاب|بهارات|كاري|زعفران/],['خضار موسمي',/خضار|راتاتوي|سلطة/],['بقول/حمص',/حمص|فول|عدس|فاصوليا/],['مكسرات/سمسم',/مكسرات|سمسم|طحينة|فول سوداني/]];
 function ingredients(p){var t=p.name+' '+p.desc;var list=ING.filter(function(x){return x[1].test(t)}).map(function(x){return x[0]});
  if(!list.length)list=[p.kind==='veg'?'خضار موسمي':p.kind==='pasta'?'حبوب/مكرونة':'المكوّن الرئيسي للطبق'];
  ['ملح','توابل خلطة '+p.cuisineName].forEach(function(x){if(list.indexOf(x)<0)list.push(x)});
  var w=list.map(function(_,i){return i===0?46:i===1?20:i===2?12:Math.max(3,14-i*2)});var s=w.reduce(function(a,b){return a+b},0);
  return list.map(function(name,i){return{name:name,pct:Math.round(w[i]/s*100)}})}
 function nutrition(p){var b={fried:[260,16,20,10,2,620],grilled:[205,11,26,5,1,540],veg:[145,6,5,18,4,420],pasta:[235,8,9,34,3,500]}[p.kind]||[210,10,18,12,2,520];b=b.slice();
  var t=p.name+' '+p.desc,f=1;if(/جبن|كريمة/.test(t))f*=1.12;if(/دجاج/.test(t))b[2]+=6;if(/لحم/.test(t))b[2]+=5;if(/خضار|سلطة/.test(t))f*=0.9;
  var h=0;for(var i=0;i<p.id.length;i++)h+=p.id.charCodeAt(i);var v=0.95+(h%11)/100;
  return{kcal:Math.round(b[0]*f*v),fat:Math.round(b[1]*f*v*10)/10,protein:Math.round(b[2]*v*10)/10,carbs:Math.round(b[3]*v*10)/10,fiber:b[4],sodium:Math.round(b[5]*v)}}
 D.products.forEach(function(p){p.ingredients=ingredients(p);p.nutrition100=nutrition(p);p.price500=p.price;p.price1000=D.kiloPrice(p);p.kiloSaving=D.kiloSaving(p)});
 function esc(s){return String(s||'').replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
 function tags(p){var t=(p.name+' '+p.desc+' '+p.kindLabel);var a=[];if(/دجاج|فراخ/.test(t))a.push('دجاج');if(/لحم|كفتة|برجر|ستيك|إنتروكوت/.test(t))a.push('لحم');if(/سمك|جمبري|روبيان|بحري|تونة|سلمون/.test(t))a.push('بحري');if(p.kind==='veg')a.push('نباتي');if(/حار|شطة|بابريكا|فلفل/.test(t))a.push('حار');if(/جبن|جبنة|كريمة|لبن/.test(t))a.push('فيه ألبان');if(/مكرونة|عجين|خبز|دقيق|قمح/.test(t))a.push('فيه جلوتين');return a}
 function build(){if(document.getElementById('kx'))return;var slider=document.querySelector('.screen-slider');if(!slider)return;
  var el=document.createElement('section');el.className='kx';el.id='kx';
  el.innerHTML='<h2>اكتشف على مزاجك 🌍</h2><p>ابحث بالمطبخ أو الطبق أو المكوّن، وفلتر بسرعة. وفي الجملة هتشوف سعر الكيلو والكرتونة والمخزون.</p>'+
  '<div class="kx-row"><input id="kxq" placeholder="مثال: دجاج، فرنسا، جبنة، حار…"><select id="kxm"><option value="retail">جمهور: ٥٠٠ جم / ١ كيلو</option><option value="b2b">جملة ومطاعم: ١ كيلو</option></select></div>'+
  '<div class="kx-row" style="margin-top:8px">'+['الكل','دجاج','لحم','بحري','نباتي','حار','فيه ألبان','فيه جلوتين'].map(function(x,i){return '<button class="kx-chip'+(i?'':' on')+'" data-t="'+x+'">'+x+'</button>'}).join('')+'</div>'+
  '<div class="kx-grid" id="kxr"></div><p class="kx-note">الفلترة حسب اسم الطبق ووصفه، ولازم تأكيد مسببات الحساسية قبل الطلب.</p>';
  slider.after(el);var active='الكل';
  function render(){var q=document.getElementById('kxq').value.trim(),mode=document.getElementById('kxm').value;
   var list=D.products.filter(function(p){var hay=p.name+' '+p.cuisineName+' '+p.desc+' '+tags(p).join(' ');return(!q||hay.indexOf(q)>-1)&&(active==='الكل'||tags(p).indexOf(active)>-1)}).slice(0,12);
   document.getElementById('kxr').innerHTML=list.map(function(p){var price=mode==='b2b'?('جملة ١ كيلو: '+Math.round(D.kiloPrice(p)*0.92/5)*5+' ج · كرتونة '+p.cartonQty+' · مخزون '+p.stock):('٥٠٠ جم: '+p.price+' ج · ١ كيلو: '+D.kiloPrice(p)+' ج · توفير '+D.kiloSaving(p)+' ج');
    var href=(mode==='b2b'?'#/b2b/p/':'#/p/')+p.id;
    return '<article class="kx-card"><img loading="lazy" src="'+esc(p.image)+'" alt=""><div><small>'+esc(p.cuisineName)+' · '+esc(p.kindLabel)+'</small><b>'+esc(p.name)+'</b><small>'+esc(tags(p).join(' · '))+'</small><div class="kx-price">'+price+'</div><a class="kx-btn" href="'+href+'">شوف واطلب</a></div></article>'}).join('')||'<p>مفيش نتيجة مطابقة.</p>'}
  el.addEventListener('input',render);el.addEventListener('change',render);
  el.querySelectorAll('.kx-chip').forEach(function(b){b.onclick=function(){active=b.dataset.t;el.querySelectorAll('.kx-chip').forEach(function(x){x.classList.toggle('on',x===b)});render()}});
  render();}
 function premium(){var m=location.hash.match(/#\/(?:b2b\/)?p\/([^/?]+)/);if(!m)return;var p=D.products.filter(function(x){return x.id===decodeURIComponent(m[1])})[0];if(!p)return;
  var view=document.getElementById('view');if(!view||view.querySelector('.kx-premium'))return;var nn=p.nutrition100;var n=[nn.kcal,nn.fat,nn.protein,nn.carbs];
  var d=document.createElement('section');d.className='kx-premium';
  d.innerHTML='<span class="kx-badge">'+esc(p.cuisineName)+'</span><h3>تفاصيل الطبق على أصوله</h3><p>'+esc(p.desc)+'</p>'+
  '<table class="kx-table"><tr><th>القيم التقديرية</th><th>لكل ١٠٠ جم</th><th>عبوة ٥٠٠ جم</th><th>١ كيلو</th></tr>'+
  '<tr><td>طاقة</td><td>'+n[0]+' سعرة</td><td>'+n[0]*5+'</td><td>'+n[0]*10+'</td></tr><tr><td>دهون</td><td>'+n[1]+' جم</td><td>'+n[1]*5+'</td><td>'+n[1]*10+'</td></tr><tr><td>بروتين</td><td>'+n[2]+' جم</td><td>'+n[2]*5+'</td><td>'+n[2]*10+'</td></tr><tr><td>كربوهيدرات</td><td>'+n[3]+' جم</td><td>'+n[3]*5+'</td><td>'+n[3]*10+'</td></tr></table>'+
  '<p><b>المكونات (نسب تقديرية):</b> '+p.ingredients.map(function(x){return esc(x.name)+' '+x.pct+'٪'}).join('، ')+'</p>'+'<p class="kx-note"><b>السعر والوزن:</b> ٥٠٠ جم بـ'+p.price500+' ج، و١ كيلو بـ'+p.price1000+' ج بدل '+(p.price500*2)+' ج، توفير '+p.kiloSaving+' ج.</p>'+'<p class="kx-note"><b>يكفي:</b> ٥٠٠ جم لشخصين تقريبًا، و١ كيلو لأسرة صغيرة. <b>التسخين:</b> فرن أو طاسة على نار هادية لحد ما يسخن من جوه. <b>الحفظ:</b> في التلاجة ويتاكل خلال يومين، أو الفريزر لمدة أطول.</p>'+
  '<p class="kx-note"><b>تنبيه حساسية:</b> '+esc(tags(p).filter(function(x){return x.indexOf('فيه')===0}).join('، ')||'راجع المكونات معنا قبل الطلب')+'. القيم الغذائية تقديرية لحد اعتماد تحليل كل صنف.</p>';
  view.appendChild(d);}
 document.addEventListener('DOMContentLoaded',function(){build();premium()});
 window.addEventListener('hashchange',function(){setTimeout(function(){build();premium()},350)});
 new MutationObserver(function(){premium()}).observe(document.documentElement,{childList:true,subtree:true});
})();
