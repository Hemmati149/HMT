
(function(){
  if(window.__hmtShell) return; window.__hmtShell=1;
  if(location.pathname.indexOf("/radar")===0) return;
  var css=document.createElement("link"); css.rel="stylesheet"; css.href="/css/hmt-shell.css"; document.head.appendChild(css);
  document.body.classList.add("hmt-shelled");
  var path=location.pathname;
  var here=path.indexOf("/gates/calc")===0?"calc":path.indexOf("/prices")===0?"prices":path.indexOf("/widget")===0?"widget":"deck";
  var host=document.createElement("div"); host.id="hmtShell";
  document.body.insertBefore(host, document.body.firstChild);
  host.innerHTML='<div class="hmt-top"><div class="hmt-brand"><a href="/dashboard.html"><b>عرشه فرماندهی</b><small>HMT12856</small></a></div><div class="hmt-clocks"><span>تهران <b id="hmtClkTeh">--:--:--</b></span><span>Istanbul <b id="hmtClkIst">--:--:--</b></span></div></div><div class="hmt-poem" id="hmtPoem">…</div><div class="hmt-tks"><div class="hmt-tk"><b>بورس</b><i><em id="tkBourse">…</em></i></div><div class="hmt-tk"><b>رمزارز</b><i><em id="tkCrypto">…</em></i></div><div class="hmt-tk"><b>فلز</b><i><em id="tkMetal">…</em></i></div><div class="hmt-tk"><b>خبر</b><i><em id="tkNews">…</em></i></div></div>';
  var dock=document.createElement("nav"); dock.id="hmtDock"; document.body.appendChild(dock);
  function item(k,h,i,l){return '<a'+(here===k?' class="on"':'')+' href="'+h+'"><span>'+i+'</span>'+l+'</a>';}
  dock.innerHTML=item("deck","/dashboard.html","⌂","عرشه")+item("radar","/radar.html","◎","رادار")+item("calc","/gates/calc.html","∑","محاسبه")+item("prices","/prices.html","¤","نرخ")+item("widget","/widget/","▣","ویجت");
  function fmt(d){return [d.getHours(),d.getMinutes(),d.getSeconds()].map(function(n){return String(n).padStart(2,"0")}).join(":");}
  function clocks(){var n=new Date();var a=document.getElementById("hmtClkTeh"),b=document.getElementById("hmtClkIst");if(a)a.textContent=fmt(new Date(n.toLocaleString("en-US",{timeZone:"Asia/Tehran"})));if(b)b.textContent=fmt(new Date(n.toLocaleString("en-US",{timeZone:"Europe/Istanbul"})));}
  clocks(); setInterval(clocks,1000);
  function money(v){var x=Number(String(v==null?"":v).replace(/,/g,""));return isFinite(x)?x.toLocaleString("fa-IR"):"—";}
  function priceOf(it){if(!it)return null;if(it.price!=null)return it.price;if(it.sources&&it.sources[0])return it.sources[0].price;return null;}
  function setTk(id,t){var el=document.getElementById(id); if(el) el.textContent=t||"—";}
  function line(items){return items.map(function(it){return (it.title||it.id)+" "+money(priceOf(it));}).join("   •   ")||"—";}
  fetch("/data/rates-15.json").then(function(r){return r.json()}).then(function(j){
    var items=j.items||[];
    setTk("tkMetal", line(items.filter(function(it){return /emami|nim|rob|gerami|old|g18|mesghal|ons|bar|ag_/.test(it.id)})));
    setTk("tkCrypto", line(items.filter(function(it){return it.id==="btc"}))||"بیت‌کوین نیست");
    setTk("tkBourse", "شاخص زنده متصل نیست • "+line(items.filter(function(it){return /omr|try|oil/.test(it.id)})));
    window.__hmtRates=items; document.dispatchEvent(new CustomEvent("hmt-rates",{detail:items}));
  }).catch(function(){setTk("tkBourse","قطع");setTk("tkCrypto","قطع");setTk("tkMetal","قطع");});
  fetch("/quotes.json").then(function(r){return r.json()}).then(function(q){
    if(!q||!q.length) return;
    setTk("tkNews", q.slice(0,8).map(function(x){return (x.author||"")+": "+(x.text||"")}).join("   •   "));
    window.__hmtQuotes=q; document.dispatchEvent(new CustomEvent("hmt-quotes",{detail:q}));
  }).catch(function(){setTk("tkNews","قطع")});
  fetch("/data/daily-seed.json").then(function(r){return r.json()}).then(function(d){
    var poems=(Array.isArray(d.poem)?d.poem:[d.poem]).map(function(x){return typeof x==="string"?x:(x&&x.text)||""}).filter(Boolean);
    var el=document.getElementById("hmtPoem"); if(el&&poems.length){var i=0;el.textContent=poems[0];setInterval(function(){i=(i+1)%poems.length;el.textContent=poems[i]},14000)}
    window.__hmtDaily=d; document.dispatchEvent(new CustomEvent("hmt-daily",{detail:d}));
  }).catch(function(){});
})();
