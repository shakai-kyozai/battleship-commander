/* 今の JavaScript 版のコマ数をはかる（Godot の試しとくらべるため。ゲームの中身は変えない） */
(function(){const box=document.createElement('div');box.id='fpsBox';box.style.cssText='position:fixed;right:8px;bottom:6px;z-index:99999;background:rgba(0,0,0,.7);color:#ffe38a;font:13px "BIZ UDPGothic",sans-serif;padding:3px 8px;border-radius:4px;pointer-events:none';document.body.appendChild(box);
  // Godot の試しと同じ場面（巡洋艦のひな型・生きのびる・整備の艦内の図）で始めるボタン。先生の設計は変えない
  const bt=document.createElement('button');bt.id='fpsGo';bt.textContent='Godot の試しと同じ場面で始める（巡洋艦・整備）';bt.style.cssText='position:fixed;right:8px;bottom:34px;z-index:99999;font:14px "BIZ UDPGothic",sans-serif;padding:6px 12px;border-radius:6px;border:1px solid #9fb6cb;background:#1d3a52;color:#fff;cursor:pointer';document.body.appendChild(bt);
  bt.onclick=()=>{try{const t=document.getElementById('title');if(t)t.style.display='none';SAIL=fresh('cr2');goBattle('survive');setTimeout(()=>{role='mech';buildTabs();buildPanel()},400);bt.style.display='none'}catch(e){bt.textContent='始められませんでした：'+e.message}};
  const f0=window.frame,s0=window.step;if(typeof f0!=='function'){box.textContent='コマ数をはかれません';return}
  let n=0,ms=0,sm=0,t0=performance.now();
  if(typeof s0==='function')window.step=function(){const a=performance.now();const r=s0.apply(this,arguments);sm+=performance.now()-a;return r};
  window.frame=function(ts){const b=last,a=performance.now();f0(ts);if(last!==b){n++;ms+=performance.now()-a}};
  setInterval(()=>{const dt=(performance.now()-t0)/1000;const fps=n/dt,p=n?ms/n:0,q=n?sm/n:0;window.jsStat={fps:+fps.toFixed(1),proc:+p.toFixed(2),sim:+q.toFixed(2)};
    box.textContent='今の JavaScript 版　コマ数 '+fps.toFixed(0)+'／秒　1コマの処理 '+p.toFixed(1)+' ミリ秒（うち計算 '+q.toFixed(1)+'）';n=0;ms=0;sm=0;t0=performance.now()},1000)})();
