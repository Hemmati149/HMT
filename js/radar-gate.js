(function () {
  if (location.search.indexOf("gate=radar") < 0) return;
  document.body.classList.remove("hg-locked");
  document.body.classList.add("hg-open");
  var g = document.getElementById("hmtHelmGate");
  if (g) g.style.display = "none";
  function openRadar() {
    if (typeof window.showView === "function") {
      try { window.showView("view-radar"); } catch (e) {}
    } else {
      location.hash = "view-radar";
    }
  }
  if (document.readyState === "complete") openRadar();
  else window.addEventListener("load", openRadar);
})();
