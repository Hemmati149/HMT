/** Watchlist & Alert Engine HMT12856 */
(function(g){
  function evaluate(alert,price,meta){
    meta=meta||{};var p=Number(price),t=Number(alert&&alert.target);
    if(!isFinite(p)||!isFinite(t))return{ok:false,reason:'invalid'};
    if(meta.stale===true)return{ok:false,reason:'stale',message:'داده قدیمی؛ هشدار لحظه‌ای صادر نشد'};
    var hit=(alert.cond==='above')?p>=t:p<=t;
    return{ok:true,hit:hit,price:p,target:t,at:Date.now()};
  }
  g.HMT_WatchlistEngine={evaluate:evaluate};
})(typeof window!=='undefined'?window:globalThis);
