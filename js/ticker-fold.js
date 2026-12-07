(function(){
  var box=document.getElementById("hmtTickerFold");
  if(!box) return;
  var open=null;
  box.querySelectorAll("[data-fold]").forEach(function(btn){
    btn.addEventListener("click", function(){
      var id=btn.getAttribute("data-fold");
      var panel=document.getElementById(id);
      if(!panel) return;
      if(open && open!==panel){ open.hidden=true; }
      panel.hidden=!panel.hidden;
      open=panel.hidden?null:panel;
    });
  });
})();
