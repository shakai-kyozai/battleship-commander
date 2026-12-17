// 今のゲームの rules_sim.js から、浸水（waterFlow）と空気・温度（airStep）の計算を「そのまま」取り出し、
// くらべるための JS（bench_js.js）と、はじめの状態（bench.json）を作る
const fs=require('fs'),repo=process.argv[2],out=process.argv[3];
const t=fs.readFileSync(repo+'/src/rules_sim.js','utf8');
function grab(n){let i=t.indexOf('function '+n+'(');if(i>=0){let d=0,j=t.indexOf('{',i);for(let k=j;k<t.length;k++){if(t[k]=='{')d++;else if(t[k]=='}'){d--;if(!d)return t.slice(i,k+1)}}}
  const i2=t.indexOf('const '+n+'=');if(i2<0)throw new Error('no '+n);const ar=t.indexOf('=>',i2);
  if(t[ar+2]==='{'){let d=0;for(let k=ar+2;k<t.length;k++){if(t[k]=='{')d++;else if(t[k]=='}'){d--;if(!d)return t.slice(i2,k+1)+';'}}}
  return t.slice(i2,t.indexOf(';',i2)+1)}
const names=['airStep','waterFlow','openOps','wTilt','wAt','wSurf','trimRad','exitsOf','holesOf','roomAt','inHull','cellWet'];
let src='/* rules_sim.js から取り出した計算（中は変えていない）。くらべるための試し */\n(function(){\nconst WTC=new WeakMap();\n';
for(const n of names)src+=grab(n)+'\n';
src+=`const say=()=>{},backdraft=()=>{},killCrew=()=>{},pcHurt=()=>{},bhList=()=>[],ROLES=[];
const fuelLeak=(S,r)=>!!S.fuelL[r.id];const ventK=S=>S.vk;
let DATA,DES;
function load(B){DATA=B.DATA;DES=B.DES;const SH=B.SH;SH.byId={};for(const r of SH.rooms)SH.byId[r.id]=r;
  const S={SH,rooms:JSON.parse(JSON.stringify(B.rooms)),trim:B.trim,seal:B.seal,wo:{},t:B.t,holes:B.holes,vl:B.vl,crew:[],pc:null,fuelL:B.fuelL,vk:B.vk};return S}
function run(B,n){const S=load(B),dt=1/60,a=performance.now();for(let i=0;i<n;i++){airStep(S,dt);waterFlow(S,dt);S.t+=dt}const ms=performance.now()-a;
  return {ms,per:ms/n,rooms:S.rooms}}
const G=typeof window!=='undefined'?window:globalThis;G.jsBench=run;})();
`;
fs.writeFileSync(out+'/bench_js.js',src);
console.log('bench_js.js',src.length);
