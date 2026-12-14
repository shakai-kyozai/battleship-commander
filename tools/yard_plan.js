// 造船所の「強化の段ごとに外すユニット」を先に計算して data/YARDPLAN.js に書く。
// 使い方：node tools/yard_plan.js　（DES.yard の space・keep・order や、艦の最初の配置を変えたあとに実行する）
// 実行しなくてもゲームは動く（表と合わない艦は、その場で計算する。大きい艦では数秒かかる）
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
// ファイルの全部を読む（//SIM-END のあとにも、B型の模型の配置の書きかえがあるため）
const s=fs.readFileSync(path.join(root,'src/rules_sim.js'),'utf8');
const X=new Function(s+';return {DES,analyze,clsName,yardOrder,yardHash,yardPlan,yardPrice,yardUpCost,yardFresh,yardW,yardMax}')();
const out={};
for(const k in X.DES.classes){out[k]={h:X.yardHash(k),rm:X.yardOrder(k)};const P=X.yardPlan(k),N=X.yardMax();
  const lv=[];for(let l=0;l<=N;l++){const D=X.yardFresh(k,l),A=X.analyze(D),c={};D.units.forEach(u=>c[u.t]=(c[u.t]||0)+1);
    lv.push(`段${l} マス${P.open[l]}/${P.cells} ${A.ready?'出撃可':'★出撃できない'} 主砲${c.turret||0} 機関${c.engine||0} 対空${c.aa||0} ${A.spd.toFixed(0)}ノット`)}
  console.log(`${X.clsName(k)}（${k}） ${X.yardW(k)}t ${X.yardPrice(k)}点 強化 ${[...Array(N).keys()].map(l=>X.yardUpCost(k,l)).join('/')}点\n  `+lv.join('\n  '))}
fs.writeFileSync(path.join(root,'data/YARDPLAN.js'),'const YARDPLAN='+JSON.stringify(out)+';\n');
console.log('data/YARDPLAN.js を書きました');
