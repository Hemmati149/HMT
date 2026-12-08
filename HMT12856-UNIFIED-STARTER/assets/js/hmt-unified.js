
(function(){
"use strict";
if(window.__HMT_UNIFIED_V1__)return;window.__HMT_UNIFIED_V1__=true;
var cfg=window.HMT_UNIFIED_CONFIG||{};
var path=location.pathname;
if(cfg.preserveEntry!==false && /^\/(?:index(?:\.html)?|)$/.test(path))return;
if(cfg.preserveWidget!==false && /^\/widget(?:\/|$)/.test(path))return;
if(document.getElementById("hmtUnifiedHeader"))return;
document.body.classList.add("hmt-unified");
function node(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
var style=document.createElement("link");style.rel="stylesheet";style.href="/assets/css/hmt-unified.css";document.head.appendChild(style);
var header=node("header");header.id="hmtUnifiedHeader";
header.innerHTML='<div class="hu-head"><a class="hu-brand" href="/dashboard.html"><b>عرشه فرماندهی ناخدای پرتفوی</b><small>HMT12856 · COMMAND DECK</small></a><div class="hu-clocks"><span class="hu-clock">تهران <b id="huTeh">--:--</b></span><span class="hu-clock">IST <b id="huIst">--:--</b></span></div></div><div class="hu-tickers"><div class="hu-ticker"><strong>بورس و فرابورس</strong><span id="huBourse">در انتظار منبع معتبر</span><small id="huBourseState">در حال بررسی</small></div><div class="hu-ticker"><strong>رمزارز</strong><span id="huCrypto">در انتظار منبع معتبر</span><small id="huCryptoState">در حال بررسی</small></div><div class="hu-ticker"><strong>فلزات و طلا</strong><span id="huMetal">در انتظار منبع معتبر</span><small id="huMetalState">در حال بررسی</small></div><div class="hu-ticker"><strong>خبر و رویداد</strong><span id="huNews">خوراک خبری مستقل باید متصل شود</span><small>بدون داده ساختگی</small></div></div>';
document.body.insertBefore(header,document.body.firstChild);
var dock=node("nav");dock.id="hmtUnifiedDock";dock.setAttribute("aria-label","ناوبری اصلی");
var main=[["/dashboard.html","⌂","عرشه"],["/radar.html","◎","رادار"],["/gates/markets.html","▦","بازارها"],["/gates/calc.html","∑","محاسبه"],["/widget/","▣","ویجت"]];
main.forEach(function(a){var x=node("a",path===a[0]?"active":"");x.href=a[0];x.appendChild(node("span","",a[1]));x.appendChild(document.createTextNode(a[2]));dock.appendChild(x)});
var toggle=node("button");toggle.type="button";toggle.appendChild(node("span","","☰"));toggle.appendChild(document.createTextNode("بخش‌ها"));dock.appendChild(toggle);document.body.appendChild(dock);
var menu=node("div");menu.id="hmtUnifiedMenu";
var catalog=cfg.catalog||[
["نرخ‌های مرجع","/prices.html"],["تابلوی نمادها","/market.html"],["اتاق تصمیم‌گیری","/decision.html"],["دیده‌بان فرصت‌ها","/watch.html"],["میز VIP","/vip.html"],["دانشنامه","/gates/writing.html"],["میراث","/gates/legacy.html"],["ارتباط","/gates/network.html"],["پروتکل","/gates/protocol.html"],["حمایت","/support.html"],["تنظیمات مالک","/owner-panel.html"]
];
catalog.forEach(function(a){var x=node("a","",a[0]);x.href=a[1];menu.appendChild(x)});document.body.appendChild(menu);
toggle.addEventListener("click",function(){menu.classList.toggle("open")});
document.addEventListener("click",function(e){if(!menu.contains(e.target)&&!toggle.contains(e.target))menu.classList.remove("open")});
function clock(zone){try{return new Intl.DateTimeFormat("fa-IR",{timeZone:zone,hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).format(new Date())}catch(e){return "--:--"}}
function tick(){var a=document.getElementById("huTeh"),b=document.getElementById("huIst");if(a)a.textContent=clock("Asia/Tehran");if(b)b.textContent=clock("Europe/Istanbul")}
tick();setInterval(tick,1000);
function text(id,v){var e=document.getElementById(id);if(e)e.textContent=v||"—"}
function fmt(v){var n=Number(String(v??"").replace(/,/g,""));return Number.isFinite(n)?n.toLocaleString("fa-IR"):"—"}
function readRates(d){var items=d&&d.items||[];function find(id){return items.find(x=>x.id===id)}function rate(id){var x=find(id);if(!x)return "";var s=(x.sources||[]).find(y=>Number(y.price)>0);return s?(x.title||id)+" "+fmt(s.price):""}
text("huCrypto",rate("btc")||"داده معتبر موجود نیست");text("huMetal",["g18","mesghal","ag_g","ons"].map(rate).filter(Boolean).join(" · ")||"داده معتبر موجود نیست");window.dispatchEvent(new CustomEvent("hmt-unified-rates",{detail:items}))}
fetch("/data/rates-15.json",{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(readRates).catch(()=>{text("huCrypto","منبع نرخ در دسترس نیست");text("huMetal","منبع نرخ در دسترس نیست")});
fetch("/api/ticker",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(function(d){var rows=d.items||d.data||[];if(!Array.isArray(rows))rows=[];var b=rows.filter(x=>/bourse|farabourse|بورس|فرابورس/.test(String(x.market||x.type||""))).map(x=>(x.title||x.symbol||x.name||"نماد")+" "+fmt(x.value??x.price));text("huBourse",b.join(" · ")||"داده زنده بورس هنوز تأیید نشده");text("huBourseState","خروجی API؛ زمان دریافت "+clock("Asia/Tehran"))}).catch(()=>{text("huBourse","اتصال API بورس برقرار نیست");text("huBourseState","عدم دریافت داده")});
fetch("/quotes.json",{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(q=>{if(Array.isArray(q)&&q.length){text("huNews",q.slice(0,5).map(x=>x.text||x.title||"").filter(Boolean).join(" · "))}}).catch(()=>{});
})();
