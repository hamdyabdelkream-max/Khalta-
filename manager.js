
(function(){'use strict';var D=window.KHALTA,LS='khalta.latha.v1';
 function st(){try{return JSON.parse(localStorage.getItem(LS)||'{}')}catch(e){return{}}}
 function save(s){localStorage.setItem(LS,JSON.stringify(s))}
 function esc(x){return String(x||'').replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
 function dl(name,text){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/csv;charset=utf-8'}));a.download=name;a.click()}
 function products(s){return D.products.map(function(p){var o=(s.overrides||{})[p.id]||{};return Object.assign({},p,o)})}
 function render(){if(location.hash.indexOf('#/admin')!==0)return;var view=document.getElementById('view');if(!view||view.querySelector('.mgr'))return;
  var s=st(),orders=s.orders||[],ps=products(s),low=ps.filter(function(p){return p.stock<=5}),today=new Date().toISOString().slice(0,10);
  var todays=orders.filter(function(o){return String(o.at||'').slice(0,10)===today});
  var sales=orders.reduce(function(a,o){return a+(o.total||0)},0);
  var el=document.createElement('section');el.className='mgr';
  if(sessionStorage.getItem('khaltaMgr')!=='1'){el.innerHTML='<h2>مركز إدارة خلطة</h2><p>اكتب كود المالك لفتح مركز التشغيل.</p><input id="mgrCode" type="password" inputmode="numeric" placeholder="الكود"><button id="mgrOpen">افتح الإدارة</button>';view.prepend(el);
   el.querySelector('#mgrOpen').onclick=function(){if(el.querySelector('#mgrCode').value===D.brand.adminCode){sessionStorage.setItem('khaltaMgr','1');el.remove();render()}else alert('الكود غلط')};return}
  el.innerHTML='<h2>مركز إدارة خلطة</h2><p>تشغيل يومي: طلبات، مخزون، أسعار، تقارير. البيانات هنا من هذا الجهاز لحد ربط قاعدة بيانات مركزية.</p>'+
  '<div class="mgr-grid"><div class="mgr-card"><b>'+todays.length+'</b>طلبات النهاردة</div><div class="mgr-card"><b>'+orders.length+'</b>كل الطلبات</div><div class="mgr-card"><b>'+sales+' ج</b>مبيعات مسجلة</div><div class="mgr-card"><b>'+low.length+'</b>أصناف مخزونها قليل</div></div>'+
  '<h3>إضافة طلب يدوي من واتساب/تليفون</h3><input id="moName" placeholder="اسم العميل"><input id="moPhone" placeholder="الموبايل"><input id="moTotal" type="number" placeholder="الإجمالي"><select id="moCh"><option value="whatsapp">واتساب</option><option value="phone">تليفون</option><option value="b2b">جملة</option></select><button id="moAdd">سجّل الطلب</button>'+
  '<h3>تعديل سريع سعر/مخزون</h3><input id="mpQ" placeholder="ابحث باسم الصنف"><div id="mpR"></div>'+
  '<h3>مخزون قليل</h3><table><tr><th>الصنف</th><th>المطبخ</th><th>المخزون</th><th>٥٠٠ / كيلو</th></tr>'+low.slice(0,15).map(function(p){return '<tr><td>'+esc(p.name)+'</td><td>'+esc(p.cuisineName)+'</td><td>'+p.stock+'</td><td>'+p.price+' / '+D.kiloPrice(p)+' ج</td></tr>'}).join('')+'</table>'+
  '<div><button id="expOrders">تصدير الطلبات CSV</button><button id="expStock" class="ghost">تصدير المخزون والأسعار</button><button id="daily" class="ghost">نسخ تقرير اليوم</button></div>';
  view.prepend(el);
  el.querySelector('#moAdd').onclick=function(){var s2=st();s2.orders=s2.orders||[];s2.orders.unshift({code:'KL-'+Date.now().toString().slice(-6),at:new Date().toISOString(),channel:el.querySelector('#moCh').value,status:'new',total:+el.querySelector('#moTotal').value||0,customer:{name:el.querySelector('#moName').value,phone:el.querySelector('#moPhone').value},lines:[],history:[{status:'new',at:new Date().toISOString()}]});save(s2);location.reload()};
  el.querySelector('#mpQ').oninput=function(e){var q=e.target.value;var list=ps.filter(function(p){return p.name.indexOf(q)>-1}).slice(0,8);
   el.querySelector('#mpR').innerHTML=list.map(function(p){return '<div class="mgr-card" style="margin:6px 0"><b style="font-size:16px">'+esc(p.name)+'</b> سعر ٥٠٠ <input type="number" value="'+p.price+'" data-price="'+p.id+'"> مخزون <input type="number" value="'+p.stock+'" data-stock="'+p.id+'"><button data-save="'+p.id+'">احفظ</button></div>'}).join('');
   el.querySelectorAll('[data-save]').forEach(function(b){b.onclick=function(){var id=b.dataset.save,s2=st();s2.overrides=s2.overrides||{};s2.overrides[id]=Object.assign({},s2.overrides[id],{price:+el.querySelector('[data-price="'+id+'"]').value,stock:+el.querySelector('[data-stock="'+id+'"]').value});save(s2);alert('اتحفظ، حدّث الصفحة عشان يظهر في كل الشاشات')}})};
  el.querySelector('#expOrders').onclick=function(){dl('khalta-orders.csv','code,date,channel,status,total,customer,phone\n'+orders.map(function(o){return [o.code,o.at,o.channel,o.status,o.total,(o.customer||{}).name,(o.customer||{}).phone].join(',')}).join('\n'))};
  el.querySelector('#expStock').onclick=function(){dl('khalta-stock-prices.csv','id,name,cuisine,stock,price500,price1000\n'+ps.map(function(p){return [p.id,p.name,p.cuisineName,p.stock,p.price,D.kiloPrice(p)].join(',')}).join('\n'))};
  el.querySelector('#daily').onclick=function(){var txt='تقرير خلطة '+today+'\nطلبات النهاردة: '+todays.length+'\nمبيعات مسجلة: '+sales+' ج\nمخزون قليل: '+low.map(function(p){return p.name+' ('+p.stock+')'}).join('، ');navigator.clipboard&&navigator.clipboard.writeText(txt);alert(txt)};
 }
 window.addEventListener('hashchange',function(){setTimeout(render,400)});document.addEventListener('DOMContentLoaded',function(){setTimeout(render,400)});
 new MutationObserver(function(){render()}).observe(document.documentElement,{childList:true,subtree:true});
})();
