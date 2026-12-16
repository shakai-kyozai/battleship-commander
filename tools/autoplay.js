// 自動対戦の試験：node tools/autoplay.js [回数] [ミッション:難しさ ...] [船] [強化の段（0〜。書かないと最大）]
// 環境変数 SKILL=all（全部の技）・SKILL=eng,gun（その役の技を全部）・SKILL=e_boil,g_load（技を1つずつ）で、役ごとの腕前（DATA.skill）をつけて戦う。結果に1戦の役ごとの経験（自動の役なので hum 倍はなし）を出す
// rules_sim.js の //SIM-START〜//SIM-END を取り出し、4つの役を自動にして戦わせる
const fs=require('fs'),path=require('path');
const t=fs.readFileSync(path.join(__dirname,'../src/rules_sim.js'),'utf8');
const code=t.slice(t.indexOf('//SIM-START'),t.indexOf('//SIM-END'))+'\n;return{DES,DATA,fresh,yardFresh,newGame,step,makeBots,ROLES,fleetKills,fameOf,navyFx,navyFoeFx,navyChapter,navyAllyFx,shipWear,skGain};';
const M=new Function('window','document',code)({},{});
const SKR=process.env.SKILL||'';
const skList=M=>{if(!SKR)return[];const T=M.DATA.skill.tree,o=[];for(const w of SKR.split(',')){if(w==='all')for(const r in T)o.push(...T[r].map(n=>n.k));else if(T[w])o.push(...T[w].map(n=>n.k));else o.push(w)}return o};
const N=+process.argv[2]||5,list=(process.argv[3]||'survive:normal').split(','),cls=process.argv[4]||'cr',lv=process.argv[5];
for(const mid of list){let win=0,t=0,kills=0,al=0,fame=0;const why={},sx={eng:0,mech:0,gun:0,helm:0};
  for(let i=0;i<N;i++){const S=M.newGame(1000+i*7919,lv!==undefined?M.yardFresh(cls,+lv):M.fresh(cls),mid);globalThis.S=S;S.skN=skList(M);const B=M.makeBots();
    for(let k=0;k<20*1200&&!S.over;k++){for(const r of M.ROLES)B[r](S);M.step(S,.05)}
    if(S.over&&S.over.win)win++;t+=S.t;kills+=M.fleetKills(S);al+=(S.allies||[]).filter(a=>!a.dead).length;fame+=M.fameOf(S).pts;{const g=M.skGain(S,null);for(const r in sx)sx[r]+=g[r]}if(process.env.WEAR)console.log('WEAR',M.shipWear(S));const w=(S.over&&S.over.why||'未決着').slice(0,24);why[w]=(why[w]||0)+1}
  console.log(mid,cls,'勝ち',Math.round(win/N*100)+'%','平均秒',Math.round(t/N),'撃沈',(kills/N).toFixed(1),'のこった味方',(al/N).toFixed(1),'名声',Math.round(fame/N),'役の経験',Object.entries(sx).map(([r,v])=>r+(v/N).toFixed(1)).join(' '),JSON.stringify(why))}
