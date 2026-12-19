// ===== 腕試し（ウェーブ）の画面（弟さんの案 2026-12-19）=====
// 計算は rules_sim.js の waveGen・waveStep・waveHome（act.waveHome）、数は DATA.waveMode、目標は DATA.missions.wave。ここは見た目と記録だけ
// 記録：localStorage bsc_wave＝{難しさ:{n しのいだウェーブの最高, s その船の名前, t 日時}}。目標をえらぶ画面のカードの「最高」に出す
function waveRec(){try{return JSON.parse(localStorage.getItem('bsc_wave')||'{}')}catch(e){return{}}}
function waveBestTxt(dk){const r=waveRec()[dk];return r&&r.n?'W'+r.n:''}
let WVASK=0;   // 「帰港する」を1回おした時刻（3秒以内にもう一度おすと帰港）
// 戦闘の上のバー：休みのあいだだけ「帰港する」のボタン
function waveHudBtn(){if(!S||!S.wv||S.over||S.sink)return'';const W=S.wv;if(W.st!=='rest'||W.done<1)return'';
  return`<button class="pill wvHome" data-wv="home" data-tip="ここで戦いを終えて港へ帰ります。\nしのいだウェーブ（${W.done}）が記録になります。">${typeof gIc==='function'?gIc('ms_wave'):''} ${performance.now()-WVASK<3000?'もう一度おすと帰港':'帰港する'}</button>`}
(function(){const st=document.createElement('style');st.textContent='#info .wvHome{cursor:pointer;border:1px solid #f2c14e;color:#ffd27a;background:rgba(60,44,10,.85);font:inherit;font-weight:700}#info .wvHome:hover{background:rgba(110,80,20,.9)}#info .wvHome svg{width:14px;height:14px;vertical-align:-2px;fill:currentColor}'
  +'#overIn .wvRec{text-align:center;color:#ffd27a;font-size:15px;font-weight:700;margin:4px 0}#overIn .wvRec.nw{color:#7fe09a}';document.head.appendChild(st);
  const el=document.getElementById('info');if(el)el.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-wv]');if(!b||!S||!S.wv)return;
    if(performance.now()-WVASK<3000){WVASK=0;act.waveHome(S);return}WVASK=performance.now();el._h=''})})();
// 結果の画面：しのいだウェーブと自己ベストを記録して出す
{const so=showOver;showOver=function(){const r=so.apply(this,arguments);try{if(S&&S.wv&&S.over){const dk=(S.dk&&S.dk.k)||'normal',d=S.over.wv!=null?S.over.wv:S.wv.done,R=waveRec(),old=(R[dk]&&R[dk].n)||0;let nw=false;
      if(!S.over.wvSaved){S.over.wvSaved=1;if(d>old){nw=true;R[dk]={n:d,s:(typeof shipLabel==='function'?shipLabel(S.SH.D):clsName(S.SH.D.cls)),t:Date.now()};try{localStorage.setItem('bsc_wave',JSON.stringify(R))}catch(e){}}}else nw=S.over.wvNew;S.over.wvNew=nw;
      const res=document.querySelector('#overIn .res .why');if(res&&!document.querySelector('#overIn .wvRec')){const dv=document.createElement('div');dv.className='wvRec'+(nw?' nw':'');
        dv.textContent='しのいだウェーブ '+d+'／'+DATA.waveMode.n+(nw?'　自己ベストを更新しました！':'　自己ベスト '+Math.max(old,d));res.after(dv)}}}catch(e){console.warn(e)}return r}}
