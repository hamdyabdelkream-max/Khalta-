
(function(){'use strict';
// Zero-setup mode: no external accounts, no configuration.
setInterval(function(){try{var s=JSON.parse(localStorage.getItem('khalta.latha.v1')||'{}');localStorage.setItem('khalta.auto-backup',JSON.stringify({at:new Date().toISOString(),orders:s.orders||[],overrides:s.overrides||{}}))}catch(e){}},10000);
})();
