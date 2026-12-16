import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc=await io.read(process.argv[2]);
const root=doc.getRoot(), scene=root.listScenes()[0];
const NAMES={tex_panels_n:'Solar_Arrays',tex_panels2_n:'Solar_Arrays',tex_instruments:'Science_Instruments',tex_body_n:'Rover_Body',tex_suspension_n:'Rocker_Bogie_Wheels',Silver:'Science_Instruments',tex_mast:'Pancam_Mast',foil_silver:'Pancam_Mast',tex_arm:'Robotic_Arm'};
const top=root.listNodes().find(n=>n.getMesh());
const parentGroup=doc.createNode('Opportunity');
scene.listChildren().forEach(c=>scene.removeChild(c));
scene.addChild(parentGroup);
const mesh=top.getMesh();const made={};
for(const prim of mesh.listPrimitives()){
  const name=NAMES[prim.getMaterial().getName()]||prim.getMaterial().getName();
  if(made[name]){made[name].addPrimitive(prim);continue;}
  const m=doc.createMesh(name); m.addPrimitive(prim); made[name]=m;
  const n=doc.createNode(name).setMesh(m).setTranslation(top.getTranslation()).setRotation(top.getRotation()).setScale(top.getScale());
  parentGroup.addChild(n);
}
top.dispose(); mesh.dispose();
await io.write(process.argv[3],doc);
