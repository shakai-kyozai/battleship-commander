// 敵艦の3D：旗を消し、UV を消し、形を減らして meshopt で圧縮する
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weld,simplify,dedup,prune,quantize,meshopt,flatten,join} from '@gltf-transform/functions';import {MeshoptSimplifier,MeshoptEncoder} from 'meshoptimizer';
const [inp,out,ratio,err]=process.argv.slice(2);await MeshoptSimplifier.ready;await MeshoptEncoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});const doc=await io.read(inp);
for(const n of doc.getRoot().listNodes())if(/^Flags|^Flag/i.test(n.getName())){n.dispose()}
for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives()){for(const s of p.listSemantics())if(/TEXCOORD|TANGENT/.test(s))p.setAttribute(s,null)}
for(const t of doc.getRoot().listTextures())t.dispose();
await doc.transform(prune(),dedup(),flatten(),join(),weld({tolerance:.0005}),simplify({simplifier:MeshoptSimplifier,ratio:+ratio,error:+err}),prune(),quantize(),meshopt({encoder:MeshoptEncoder,level:'high'}));
// 名前に実在の艦名が入るので、ノード・メッシュ・シーンの名前を消す
for(const x of [...doc.getRoot().listNodes(),...doc.getRoot().listMeshes(),...doc.getRoot().listScenes(),...doc.getRoot().listMaterials()])x.setName('');
await io.write(out,doc);
