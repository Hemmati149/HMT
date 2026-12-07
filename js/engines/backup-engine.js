(function(g){
  function exportJSON(name,obj){
    var blob=new Blob([JSON.stringify(obj,null,2)],{type:'application/json'});
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(name||'hmt-backup')+'.json';a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href)},1500);
  }
  g.HMT_BackupEngine={exportJSON:exportJSON};
})(typeof window!=='undefined'?window:globalThis);