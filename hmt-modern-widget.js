(()=>{'use strict';
 const $=id=>document.getElementById(id), fmt=v=>v==null?'—':Number(v).toLocaleString('en-US');
 const labels={usd:'دلار آزاد',eur:'یورو',usdt:'تتر',gold18:'طلای ۱۸ عیار',sekee:'سکه امامی',ons:'انس طلا',silver:'نقره',copper:'مس',aluminum:'آلومینیوم',index:'شاخص بورس'};
 let busy=false,last=null;
 function paint(d){const grid=$('hmw-grid'),status=$('hmw-status');if(!grid)return;
  const board=d&&d.board||{};const entries=Object.keys(labels).filter(k=>board[k]&&Number(board[k].p)>0);
  if(!entries.length){grid.innerHTML='<div class="hmw-empty">دادهٔ معتبر در دسترس نیست. قیمت ساختگی نمایش داده نمی‌شود؛ اتصال منبع بازار را بررسی کنید.</div>';status.textContent='منبع در دسترس نیست';status.dataset.state='error';return;}
  grid.innerHTML=entries.map(k=>{const x=board[k];return `<article class="hmw-card"><small>${labels[k]}</small><strong>${fmt(x.p)}</strong><em>${x.unit||'تومان'} ${x.dp||''}</em></article>`}).join('');
  const stale=d.status==='LAST_VALID_SOURCE_DOWN'||d.stale===true;status.textContent=stale?'آخرین دادهٔ معتبر · منبع قطع است':'دادهٔ معتبر دریافت شد';status.dataset.state=stale?'stale':'live';
  $('hmw-source').textContent='منبع: '+(d.sourceName||d.source||'درگاه بازار');$('hmw-updated').textContent='آخرین بروزرسانی: '+(d.fetchedAt?new Date(d.fetchedAt).toLocaleString('fa-IR'):'—');
  const ticker=[...entries.map(k=>labels[k]+' '+fmt(board[k].p)),...(Array.isArray(d.t1)?d.t1:[]),...(Array.isArray(d.t2)?d.t2:[])].join('　◆　');$('hmw-ticker').textContent=ticker||'داده‌ای برای تیکر موجود نیست';last=d;
 }
 async function refresh(){if(busy)return;busy=true;const b=$('hmw-refresh'),t=$('hmw-ticker-refresh');if(b)b.disabled=true;if(t)t.disabled=true;const st=$('hmw-status');if(st){st.textContent='در حال دریافت…';st.dataset.state='loading'}
  try{const r=await fetch('/api/market/quotes',{cache:'no-store',headers:{'Accept':'application/json'}});const d=await r.json();if(!r.ok)throw new Error(d.error||'gateway-error');paint(d)}catch(e){if(!last){const grid=$('hmw-grid');if(grid)grid.innerHTML='<div class="hmw-empty">ارتباط با دروازهٔ بازار برقرار نشد. تا زمان اتصال منبع، هیچ قیمت نمونه‌ای نشان داده نمی‌شود.</div>'}if(st){st.textContent='خطا در دریافت داده';st.dataset.state='error'}}finally{busy=false;if(b)b.disabled=false;if(t)t.disabled=false}}
 document.addEventListener('DOMContentLoaded',()=>{if($('hmw-refresh'))$('hmw-refresh').addEventListener('click',refresh);if($('hmw-ticker-refresh'))$('hmw-ticker-refresh').addEventListener('click',refresh);refresh();setInterval(refresh,60000)});
})();
