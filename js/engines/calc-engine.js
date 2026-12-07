/** Unified Calculator Engine HMT12856 */
(function(g){
  function compound(P,rPct,years){P=+P||0;r=(+rPct||0)/100;n=+years||0;var fv=P*Math.pow(1+r,n);return{fv:fv,profit:fv-P,P:P,r:rPct,n:n}}
  function pctChange(a,b){a=+a;b=+b;if(!isFinite(a)||!a)return null;return((b-a)/a)*100}
  function avgCost(lots){var q=0,c=0;(lots||[]).forEach(function(x){q+=(+x.qty||0);c+=(+x.qty||0)*(+x.cost||0)});return q?c/q:0}
  function hmtWeight(capital,nSymbols,mult){var c=Math.max(1,+capital||0),n=Math.max(1,+nSymbols||1),m=Math.max(0.1,+mult||1);var base=c/n,adj=base*m;return{base:base,adj:adj,entry:adj*0.4,reserve:adj*0.6}}
  g.HMT_CalcEngine={compound:compound,pctChange:pctChange,avgCost:avgCost,hmtWeight:hmtWeight};
})(typeof window!=='undefined'?window:globalThis);