// ===== メニューのはじめの画面：言語をえらぶ（日本語／English）。先生 2026-12-16 =====
// えらぶと localStorage bsc_lang に書いて、ページを読みなおす（訳は src/i18n.js・表は data/i18n_en.js）。
(function(){const st=document.createElement('style');st.textContent=`#title #mLang{position:absolute;right:16px;top:14px;display:flex;gap:0;border:1px solid #4a6680;border-radius:5px;overflow:hidden;background:rgba(10,22,34,.85);z-index:3}
#title #mLang .lh{padding:7px 10px 7px 12px;font-size:12px;color:#8fa8bf;align-self:center;font-family:"BIZ UDPGothic","BIZ UDPゴシック",sans-serif !important}
#title #mLang button{font-size:14px;padding:7px 14px;border:0;border-left:1px solid #2b4560;background:transparent;color:#c9d6e2;cursor:pointer}
#title #mLang button.lja{font-family:"BIZ UDPGothic","BIZ UDPゴシック",sans-serif !important}#title #mLang button.len{font-family:"Barlow Semi Condensed","BIZ UDPGothic",sans-serif !important;letter-spacing:.03em}
#title #mLang button:hover{color:#f4e6c8;background:rgba(224,169,59,.15)}#title #mLang button.on{background:linear-gradient(180deg,#f3c35c,#c98d22);color:#1b1206;font-weight:700;cursor:default}`;document.head.appendChild(st)})();
function langBtnAdd(page){const t=document.getElementById('title'),old=document.getElementById('mLang');if(page){if(old)old.remove();return}if(!t||old||!document.getElementById('mGo'))return;
  const d=document.createElement('div');d.id='mLang';d.setAttribute('data-notr','1');
  d.innerHTML='<span class="lh">言語 / Language</span><button class="lja'+(LANG==='ja'?' on':'')+'" data-l="ja">日本語</button><button class="len'+(LANG==='en'?' on':'')+'" data-l="en">English</button>';
  for(const b of d.querySelectorAll('button'))b.onclick=()=>{if(b.dataset.l!==LANG)langSet(b.dataset.l)};
  t.appendChild(d)}
{const _smL=showMenu;showMenu=function(page){const r=_smL.apply(this,arguments);langBtnAdd(page);return r}}
if(document.getElementById('title')&&document.getElementById('title').style.display!=='none')langBtnAdd();
