// 自動対戦の試験：node tools/autoplay.js [回数] [ミッション:難しさ ...] [船] [強化の段（0〜。書かないと最大）]
// rules_sim.js の //SIM-START〜//SIM-END を取り出し、4つの役を自動にして戦わせる
const fs=require('fs'),path=require('path');
const t=fs.readFileSync(path.join(__dirname,'../src/rules_sim.js'),'utf8');
const code=t.slice(t.indexOf('//SIM-START'),t.indexOf('//SIM-END'))+'\n;return{DES,DATA,fresh,yardFresh,newGame,step,makeBots,ROLES,fleetKills,fameOf,navyFx,navyFoeFx,navyChapter,navyAllyFx,shipWear};';
const M=new Function('window','document',code)({},{});
const N=+process.argv[2]||5,list=(process.argv[3]||'survive:normal').split(','),cls=process.argv[4]||'cr',lv=process.argv[5];
for(const mid of list){let win=0,t=0,kills=0,al=0,fame=0;const why={};
  for(let i=0;i<N;i++){const S=M.newGame(1000+i*7919,lv!==undefined?M.yardFresh(cls,+lv):M.fresh(cls),mid);globalThis.S=S;const B=M.makeBots();
    for(let k=0;k<20*1200&&!S.over;k++){for(const r of M.ROLES)B[r](S);M.step(S,.05)}
    if(S.over&&S.over.win)win++;t+=S.t;kills+=M.fleetKills(S);al+=(S.allies||[]).filter(a=>!a.dead).length;fame+=M.fameOf(S).pts;if(process.env.WEAR)console.log('WEAR',M.shipWear(S));const w=(S.over&&S.over.why||'未決着').slice(0,24);why[w]=(why[w]||0)+1}
  console.log(mid,cls,'勝ち',Math.round(win/N*100)+'%','平均秒',Math.round(t/N),'撃沈',(kills/N).toFixed(1),'のこった味方',(al/N).toFixed(1),'名声',Math.round(fame/N),JSON.stringify(why))}
