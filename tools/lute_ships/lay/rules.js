const fs=require('fs');const s=fs.readFileSync('/home/user/battleship-commander/src/rules_sim.js','utf8');
module.exports=new Function(s+';return {DES,DATA,analyze,canPlace,dims,occMap,fresh,clsName,inHull,cellsOf}')();
