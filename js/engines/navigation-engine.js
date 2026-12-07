/** Navigation & Access Engine HMT12856 */
(function(g){
  function resolve(registry,query){
    registry=registry||g.HMT_REGISTRY||[];
    var q=(query||'').trim().toLowerCase();
    if(!q)return registry.slice();
    return registry.filter(function(r){return[r.name,r.gate,r.path,r.kw,r.id].join(' ').toLowerCase().indexOf(q)>=0});
  }
  function canAccess(item,role){
    role=role||'public';if(!item)return false;
    if(item.access==='public')return true;
    if(item.access==='vip')return role==='vip'||role==='owner'||role==='guest';
    if(item.access==='owner')return role==='owner';
    return false;
  }
  g.HMT_NavEngine={resolve:resolve,canAccess:canAccess};
})(typeof window!=='undefined'?window:globalThis);
