
(function(){'use strict';var D=window.KHALTA,LS='khalta.latha.v1',CFG='khalta.sync.cfg',Q='khalta.sync.queue';
 function cfg(){try{return JSON.parse(localStorage.getItem(CFG)||'{}')}catch(e){return{}}}
 function queue(){try{return JSON.parse(localStorage.getItem(Q)||'[]')}catch(e){return[]}}
 function setQ(q){localStorage.setItem(Q,JSON.stringify(q))}
 window.KhaltaSync={config:cfg,queue:queue,
  enqueue:function(order){var q=queue();if(!q.some(function(x){return x.code===order.code})){q.push(order);setQ(q)}return this.flush()},
  flush:async function(){var c=cfg(),q=queue();if(!c.url||!c.anonKey||!q.length)return{ok:false,pending:q.length,reason:'not-configured'};
   var sent=[];for(var i=0;i<q.length;i++){var o=q[i];try{var r=await fetch(c.url.replace(/\/$/,'')+'/rest/v1/orders',{method:'POST',headers:{apikey:c.anonKey,Authorization:'Bearer '+c.anonKey,'Content-Type':'application/json',Prefer:'resolution=ignore-duplicates'},body:JSON.stringify({code:o.code,channel:o.channel,status:o.status,total:o.total,customer:o.customer,lines:o.lines})});if(r.ok)sent.push(o.code)}catch(e){}}
   setQ(q.filter(function(o){return sent.indexOf(o.code)<0}));return{ok:true,sent:sent.length,pending:queue().length}}};
 // watch new local orders and enqueue
 var last=(function(){try{return (JSON.parse(localStorage.getItem(LS)||'{}').orders||[]).map(function(o){return o.code})}catch(e){return[]}})();
 setInterval(function(){try{var orders=JSON.parse(localStorage.getItem(LS)||'{}').orders||[];orders.forEach(function(o){if(last.indexOf(o.code)<0){last.push(o.code);window.KhaltaSync.enqueue(o)}})}catch(e){}},3000);
 function parseWhatsApp(text){var phone=(text.match(/(?:\+?20)?01[0125]\d{8}/)||[''])[0];var total=(text.match(/(?:الإجمالي|الاجمالي|المجموع|total)\D*(\d+)/i)||[])[1]||'';
  var lines=D.products.filter(function(p){return text.indexOf(p.name)>-1}).map(function(p){var m=text.match(new RegExp(p.name+'[^0-9٠-٩]*([0-9٠-٩]+)?'));return{id:p.id,name:p.name,qty:m&&m[1]?parseInt(m[1].replace(/[٠-٩]/g,function(d){return '٠١٢٣٤٥٦٧٨٩'.indexOf(d)})):1,price500:p.price,price1000:D.kiloPrice(p)}});
  if(!total&&lines.length)total=lines.reduce(function(a,l){return a+l.price500*l.qty},0);
  return{phone:phone,total:+total||0,lines:lines}}
 window.KhaltaSync.parseWhatsApp=parseWhatsApp;
 function panel(){if(location.hash.indexOf('#/admin')!==0||sessionStorage.getItem('khaltaMgr')!=='1')return;var view=document.getElementById('view');if(!view||view.querySelector('.sync'))return;
  var c=cfg(),el=document.createElement('section');el.className='mgr sync';
  el.innerHTML='<h2>الربط المركزي وواتساب</h2><p>حط رابط Supabase والمفتاح العام anon فقط، ممنوع مفتاح service_role. الطلبات الجديدة هتتزامن، واللي يفشل يفضل في قائمة انتظار.</p>'+
  '<input id="syUrl" placeholder="https://xxxx.supabase.co" value="'+(c.url||'')+'"><input id="syKey" placeholder="anon public key" value="'+(c.anonKey||'')+'"><button id="sySave">احفظ الربط وزامن</button><span id="syState">في الانتظار: '+queue().length+'</span>'+
  '<h3>الصق طلب واتساب</h3><textarea id="waText" rows="5" placeholder="الصق رسالة الطلب هنا…"></textarea><button id="waParse">حلّل وسجّل الطلب</button><pre id="waOut" style="white-space:pre-wrap"></pre>';
  view.prepend(el);
  el.querySelector('#sySave').onclick=async function(){localStorage.setItem(CFG,JSON.stringify({url:el.querySelector('#syUrl').value.trim(),anonKey:el.querySelector('#syKey').value.trim()}));var r=await window.KhaltaSync.flush();el.querySelector('#syState').textContent=JSON.stringify(r)};
  el.querySelector('#waParse').onclick=function(){var p=parseWhatsApp(el.querySelector('#waText').value);el.querySelector('#waOut').textContent=JSON.stringify(p,null,1);
   var s=JSON.parse(localStorage.getItem(LS)||'{}');s.orders=s.orders||[];var o={code:'KL-'+Date.now().toString().slice(-6),at:new Date().toISOString(),channel:'whatsapp',status:'new',total:p.total,customer:{name:'',phone:p.phone},lines:p.lines,history:[{status:'new',at:new Date().toISOString()}]};s.orders.unshift(o);localStorage.setItem(LS,JSON.stringify(s));window.KhaltaSync.enqueue(o);alert('اتسجل الطلب '+o.code)};
 }
 window.addEventListener('hashchange',function(){setTimeout(panel,500)});new MutationObserver(function(){panel()}).observe(document.documentElement,{childList:true,subtree:true});
})();
