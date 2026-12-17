// 3Dの水兵（data/CREW3D.js）を作る：node tools/crew3d_pack.js <模型.glb> <動きの表.json>
// 模型はローポリ版（色・法線・つやの絵を1枚ずつ、meshopt で圧縮）。動きの表は tools/char3d の当て方で取り出した骨の回転（15fps）。
// 回転は x・y・z を Int16（w は 0 以上にそろえて、かくときに計算）、腰の高さの差（腰の高さに対する割合）も Int16。
// cut：元の動きの一部を切り出したもの（はじめと終わりがつながらないので、くり返すときは crew3d.js がつなぎ目をまぜる）。
const fs=require('fs');const [,,glb,js,out='data/CREW3D.js']=process.argv;
const R=JSON.parse(fs.readFileSync(js));const b64=a=>Buffer.from(new Int16Array(a).buffer).toString('base64');
const hh=(R.hipsY-R.minY)||1;// 腰の高さの差は、腰の高さに対する割合で持つ（模型の大きさによらない）
const clips={};for(const k in R.clips){const c=R.clips[k];if(c.err)continue;
  clips[k]={n:c.n,d:c.dur,...(c.cut?{cut:1}:{}),q:b64(c.q.map(v=>Math.round(Math.max(-1,Math.min(1,v))*32767))),y:b64(c.hy.map(v=>Math.round(v/hh*20000)))}}
const D={fps:R.fps,bones:R.bones,fing:R.fing,clips,glb:fs.readFileSync(glb).toString('base64')};
fs.writeFileSync(out,'const CREW3D='+JSON.stringify(D)+';\n');console.log(out,fs.statSync(out).size,'bytes',Object.keys(clips).join(','));
