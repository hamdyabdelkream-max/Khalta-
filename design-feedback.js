
(function(){'use strict';
 function audit(){var issues=[],tips=[];
  var imgs=[].slice.call(document.images);var broken=imgs.filter(function(i){return i.complete&&i.naturalWidth===0});
  if(broken.length){issues.push('صور مش محملة: '+broken.length);tips.push('راجع مسارات الصور أو استبدلها بصور أخف WebP')}
  if(document.documentElement.scrollWidth>innerWidth+2){issues.push('في تمرير أفقي زيادة');tips.push('قلل عرض الكروت والجداول وخليها تلف على الموبايل')}
  var small=[].slice.call(document.querySelectorAll('button,a')).filter(function(e){var r=e.getBoundingClientRect();return r.width>0&&(r.width<36||r.height<36)});
  if(small.length>5){issues.push('أزرار صغيرة صعبة اللمس: '+small.length);tips.push('كبّر منطقة اللمس لـ44px على الأقل')}
  var noAlt=imgs.filter(function(i){return !i.alt});if(noAlt.length){issues.push('صور من غير وصف بديل: '+noAlt.length);tips.push('ضيف alt باسم الطبق لتحسين الوصول والبحث')}
  var long=[].slice.call(document.querySelectorAll('h1,h2,h3')).filter(function(e){return e.textContent.length>70});
  if(long.length){issues.push('عناوين طويلة ممكن تزحم الشاشة: '+long.length);tips.push('اختصر العنوان وخلي التفاصيل في سطر أصغر')}
  if(!issues.length){issues.push('مفيش مشكلة تصميم واضحة في الفحص التلقائي');tips.push('راجع الصورة الرئيسية ووضوح السعر وزرار الطلب بعينك')}
  return{issues:issues,tips:tips,screen:location.hash||'#/home',size:innerWidth+'x'+innerHeight,at:new Date().toISOString()}}
 function openPanel(){var old=document.querySelector('.df');if(old){old.remove();return}var a=audit();var el=document.createElement('section');el.className='df';
  el.innerHTML='<h3>مشاكل التصميم ونصائح تعديلها</h3><p>الشاشة: '+a.screen+' · المقاس: '+a.size+'</p><b>المشاكل</b><ul>'+a.issues.map(function(x){return '<li>'+x+'</li>'}).join('')+'</ul><b>نصائح التعديل</b><ul>'+a.tips.map(function(x){return '<li>'+x+'</li>'}).join('')+'</ul><textarea id="dfNote" rows="4" placeholder="اكتب المشكلة اللي شايفها بعينك…"></textarea><br><button id="dfCopy">انسخ التقرير</button><a href="https://www.meta.ai/" target="_blank" rel="noopener">افتح المساعد والصقه هناك</a><button id="dfClose">اقفل</button>';
  document.body.appendChild(el);
  el.querySelector('#dfClose').onclick=function(){el.remove()};
  el.querySelector('#dfCopy').onclick=function(){var txt='مشكلة تصميم في خلطة\nالشاشة: '+a.screen+'\nالمقاس: '+a.size+'\nالمشاكل:\n- '+a.issues.join('\n- ')+'\nنصائح التعديل:\n- '+a.tips.join('\n- ')+'\nملحوظتي: '+el.querySelector('#dfNote').value+'\nنفذ التعديل وارجعلي بالنسخة.';
   if(navigator.clipboard)navigator.clipboard.writeText(txt);alert('اتنسخ التقرير. افتح المساعد والصقه هناك.')};
 }
 var b=document.createElement('button');b.className='df-btn';b.textContent='🎨 مشكلة تصميم؟';b.onclick=openPanel;
 document.addEventListener('DOMContentLoaded',function(){document.body.appendChild(b)});
 if(document.body)document.body.appendChild(b);
})();
