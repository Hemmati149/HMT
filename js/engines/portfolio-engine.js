/** Portfolio & Risk Engine HMT12856 */
(function(g){
  function num(x){var n=Number(x);return isFinite(n)?n:0}
  function analyze(holdings,prices){
    holdings=Array.isArray(holdings)?holdings:[];prices=prices||{};
    var rows=[],costSum=0,valueSum=0,pnlSum=0;
    holdings.forEach(function(h){
      var q=num(h.qty),c=num(h.cost),p=num(prices[h.symbol]!=null?prices[h.symbol]:h.price);
      var cost=q*c,value=q*p,pnl=value-cost,ret=cost?(pnl/cost*100):0;
      rows.push({symbol:String(h.symbol||''),qty:q,cost:c,price:p,costTotal:cost,value:value,pnl:pnl,ret:ret});
      costSum+=cost;valueSum+=value;pnlSum+=pnl;
    });
    rows.forEach(function(r){r.weight=valueSum?(r.value/valueSum*100):0});
    rows.sort(function(a,b){return b.weight-a.weight});
    var hhi=0;rows.forEach(function(r){var w=r.weight/100;hhi+=w*w});
    var top=rows[0]?rows[0].weight:0;
    var risk=hhi>0.35||top>50?'بالا':hhi>0.18||top>30?'متوسط':'پایین';
    return{rows:rows,costSum:costSum,valueSum:valueSum,pnlSum:pnlSum,retPct:costSum?(pnlSum/costSum*100):0,hhi:hhi,topWeight:top,risk:risk,count:rows.length};
  }
  g.HMT_PortfolioEngine={analyze:analyze};
})(typeof window!=='undefined'?window:globalThis);
