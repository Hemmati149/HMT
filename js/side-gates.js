(function () {
  if (document.getElementById("hmtSideRail")) return;
  var gates = [
    ["رادار", "/radar.html#view-radar", "بازار لحظه‌ای"],
    ["ناخدا", "/gates/nakhoda.html", "میز فرمان"],
    ["گروه‌ها", "/gates/markets.html", "نماد و صنعت"],
    ["نگارش", "/gates/writing.html", "دانشنامه و مقالات"],
    ["VIP", "/vip.html", "میز ویژه"],
    ["پروتکل", "/gates/protocol.html", "HMT12856"],
    ["محاسبه", "/gates/calc.html", "ابزار مالی"],
    ["میراث", "/gates/legacy.html", "پارلا و فرهان"],
    ["ارتباط", "/gates/network.html", "پایگاه‌ها"]
  ];
  var css = document.createElement("style");
  css.textContent = [
    "#hmtSideRail{position:fixed;z-index:36000;pointer-events:none;font-family:Tahoma,Vazirmatn,sans-serif}",
    "#hmtSideRail a{pointer-events:auto;display:flex;flex-direction:column;justify-content:center;text-decoration:none;color:#e8f4ff;background:linear-gradient(180deg,rgba(8,22,34,.92),rgba(4,10,18,.94));border:1px solid rgba(0,212,255,.35);border-radius:12px;padding:6px 7px;min-height:44px;box-shadow:0 6px 16px rgba(0,0,0,.35)}",
    "#hmtSideRail b{color:#f0b429;font-size:.72rem;line-height:1.2}",
    "#hmtSideRail span{color:#8aa0b8;font-size:.58rem;line-height:1.25}",
    "@media(min-width:980px){#hmtSideRail{inset:88px 10px auto 10px;display:flex;justify-content:space-between;gap:12px;height:auto}",
    "#hmtSideRail .col{display:flex;flex-direction:column;gap:8px;width:132px}}",
    "@media(max-width:979px){#hmtSideRail{top:86px;bottom:130px;left:0;right:auto;width:82px;padding-left:6px;overflow:auto;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;gap:6px;transform:translateX(-110%);transition:transform .25s ease}#hmtSideRail.open{transform:none}#hmtRailH{position:fixed;left:0;top:46%;z-index:36001;border:1px solid rgba(0,212,255,.4);border-left:0;border-radius:0 12px 12px 0;background:rgba(8,22,34,.94);color:#f0b429;font:800 .7rem Tahoma;padding:14px 6px;cursor:pointer;writing-mode:vertical-rl}",
    "#hmtSideRail .col{display:contents}#hmtSideRail a{padding:5px 4px}#hmtSideRail span{display:none}}",
    "body.hmt-side-ready{scroll-padding-top:80px}"
  ].join("");
  document.head.appendChild(css);
  var rail = document.createElement("nav");
  rail.id = "hmtSideRail";
  rail.setAttribute("aria-label", "درگاه‌های کناری");
  var left = gates.slice(0, 4), right = gates.slice(4);
  function col(items) {
    return '<div class="col">' + items.map(function (g) {
      return '<a href="' + g[1] + '"><b>' + g[0] + '</b><span>' + g[2] + '</span></a>';
    }).join("") + "</div>";
  }
  rail.innerHTML = col(left) + col(right);
  document.body.appendChild(rail);
  document.body.classList.add("hmt-side-ready");
})();

(function(){var r=document.getElementById("hmtSideRail");if(!r||document.getElementById("hmtRailH"))return;
var h=document.createElement("button");h.id="hmtRailH";h.type="button";h.setAttribute("aria-label","منوی دروازه‌ها");h.textContent="☰ دروازه‌ها";
h.addEventListener("click",function(){r.classList.toggle("open");r.style.pointerEvents=r.classList.contains("open")?"auto":"none"});
document.body.appendChild(h);var mq=matchMedia("(min-width:980px)");function f(){h.style.display=mq.matches?"none":"block"}f();mq.addEventListener&&mq.addEventListener("change",f)})();
