/** Local-first user store. Server is used only when it actually responds. */
(function (g) {
  var KEY = "hmt-user-v11";
  function empty() { return { holdings: [], alerts: [], log: [], source: "local" }; }
  function read() {
    try { var o = JSON.parse(localStorage.getItem(KEY) || "null"); if (o && Array.isArray(o.holdings)) return o; } catch (e) {}
    return empty();
  }
  function write(d) { d.source = "local"; localStorage.setItem(KEY, JSON.stringify(d)); return d; }
  function uid() { return Math.random().toString(36).slice(2) + Date.now().toString(36); }
  function clean(v, n) { return String(v == null ? "" : v).trim().slice(0, n); }
  function num(v) { var x = Number(String(v).replace(/[,\s]/g, "")); return isFinite(x) && x >= 0 ? x : NaN; }
  function apply(data, b) {
    if (!b || !b.action) return { ok: true, data: data };
    if (b.action === "holding.add") {
      var symbol = clean(b.symbol, 20).toUpperCase(), qty = num(b.qty), cost = num(b.cost);
      if (!symbol || !(qty > 0) || !(cost > 0)) return { ok: false, message: "نماد، تعداد و قیمت خرید معتبر نیست", data: data };
      if (data.holdings.length >= 200) return { ok: false, message: "حداکثر ۲۰۰ دارایی", data: data };
      data.holdings.push({ id: uid(), symbol: symbol, qty: qty, cost: cost, at: new Date().toISOString() });
    } else if (b.action === "holding.remove") {
      data.holdings = data.holdings.filter(function (h) { return h.id !== b.id; });
    } else if (b.action === "alert.add") {
      var as = clean(b.symbol, 20).toUpperCase(), target = num(b.target);
      var cond = b.cond === "below" ? "below" : "above";
      if (!as || !(target > 0)) return { ok: false, message: "نماد و قیمت هدف لازم است", data: data };
      data.alerts.push({ id: uid(), symbol: as, target: target, cond: cond, active: true, at: new Date().toISOString(), triggeredAt: null });
    } else if (b.action === "alert.remove") {
      data.alerts = data.alerts.filter(function (a) { return a.id !== b.id; });
    } else if (b.action === "alert.toggle") {
      data.alerts.forEach(function (a) { if (a.id === b.id) a.active = !a.active; });
    } else if (b.action === "alert.check") {
      var price = num(b.price), a = data.alerts.filter(function (x) { return x.id === b.id; })[0];
      if (a && a.active && price > 0) {
        var hit = a.cond === "above" ? price >= a.target : price <= a.target;
        if (hit) {
          a.active = false; a.triggeredAt = new Date().toISOString();
          data.log.unshift({ at: a.triggeredAt, symbol: a.symbol, target: a.target, price: price, cond: a.cond, note: "قیمت توسط کاربر وارد شده؛ داده زنده نیست" });
          data.log = data.log.slice(0, 200);
        }
      }
    } else return { ok: false, message: "عملیات نامعتبر", data: data };
    write(data);
    return { ok: true, data: data };
  }
  g.HMTStore = {
    call: function (body) {
      // Cloudflare release: holdings/alerts stay in this browser until a private sync API is implemented.
      var data = read();
      var r = body ? apply(data, body) : { ok: true, data: data };
      var d = r.data;
      return Promise.resolve({ ok: r.ok !== false, message: r.message, holdings: d.holdings, alerts: d.alerts, log: d.log, source: "local" });
    }
  };
})(window);
