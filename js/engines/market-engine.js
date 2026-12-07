/** Market Data & Validation Engine HMT12856 */
(function(g){
  function stamp(source,payload,opts){
    opts=opts||{};var ts=opts.ts||Date.now();var ageMin=opts.ageMin!=null?opts.ageMin:null;
    var stale=ageMin!=null?ageMin>30:!!opts.stale;
    return{source:source||'unknown',ts:ts,ageMin:ageMin,stale:stale,label:stale?'داده قدیمی':'معتبر',data:payload};
  }
  function filterSymbols(list,q,group){
    q=(q||'').trim().toLowerCase();
    return(list||[]).filter(function(s){
      if(group&&group!=='ALL'&&s.group!==group)return false;
      if(!q)return true;
      return[s.code,s.name,s.group,s.sector].join(' ').toLowerCase().indexOf(q)>=0;
    });
  }
  g.HMT_MarketEngine={stamp:stamp,filterSymbols:filterSymbols};
})(typeof window!=='undefined'?window:globalThis);
