import * as THREE from "./assets/three.module.min.js";
import { modelProfiles } from "./model-profiles.js";

export function createModel(stage, controls) {
  const renderer = new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.7));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-7,7,4,-4,.1,90);
  const ambient = new THREE.HemisphereLight(0xc1e4db,0x294832,2.0);
  const sun = new THREE.DirectionalLight(0xffecd3,2.6);
  sun.position.set(1.9,9.6,6.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -12;
  sun.shadow.camera.right = sun.shadow.camera.top = 12;
  sun.shadow.bias = -.0004;
  const rim = new THREE.DirectionalLight(0xa5eabe,1.4);
  rim.position.set(-8,3,-5);
  scene.add(ambient,sun,rim);

  const mat = (color,extra={}) => new THREE.MeshStandardMaterial({color,roughness:.8,...extra});
  const concrete = mat(0xb8c5aa);
  const edge = mat(0x3e5952);
  const baseMat = mat(0x637d60);
  const paving = mat(0x78927b);
  const plantMat = [mat(0x456b4f),mat(0x688d50),mat(0x9db977)];
  const trunk = mat(0x665748);
  const glassWarm = new THREE.Color(0xfbe790);
  const glassLime = new THREE.Color(0xc9f47e);
  const glassHeat = new THREE.Color(0xfb9c60);
  const glassRest = new THREE.Color(0xa1d3c1);
  const models = new Map();
  let activeModel;
  const roofHeat = new THREE.Color(0xf39259);
  const box = new THREE.BoxGeometry(1,1,1);
  const icosa = new THREE.IcosahedronGeometry(1,0);
  const treeStem = new THREE.CylinderGeometry(.045,.071,1,6);
  const ground = new THREE.Group();
  scene.add(ground);

  function block(group, material, x,y,z, w,h,d, shadow=true) {
    const mesh = new THREE.Mesh(box,material);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  block(ground,baseMat,0,-.18,0,11.8,.36,7.3);
  block(ground,paving,.1,.015,.4,9.8,.06,4.35);
  block(ground,edge,.1,-.18,3.68,11.81,.04,.034,false);
  for(let i=0;i<5;i++) block(ground,concrete,4.6,.055,1.25+i*.34,1.12,.068,.19,false);
  block(ground,paving,-.22,.048,2.8,6.2,.055,.55,false);

  function tree(x,z,size,seed) {
    const stem=new THREE.Mesh(treeStem,trunk);
    stem.position.set(x,.51*size,z);
    stem.scale.y=size;
    stem.castShadow=true;
    ground.add(stem);
    for(let n=0;n<3;n++){
      const canopy=new THREE.Mesh(icosa,plantMat[(n+seed)%3]);
      canopy.position.set(x+(n-1)*.15*size,(.73+n*.16)*size,z+(n-1)*.06*size);
      canopy.scale.set(.34*size,(.47-n*.078)*size,.36*size);
      canopy.rotation.y=seed*.54+n;
      canopy.castShadow=true;
      canopy.receiveShadow=true;
      ground.add(canopy);
    }
  }
  [
    [-4.8,2.12,1.26],[-5.38,1.19,1.02],[-5.06,-.9,1.4],[-4.55,-2.36,1.2],
    [5.02,-2.46,1.11],[4.11,-2.86,1.6],[5.31,-.98,1.22],[5.10,2.51,1.44],
    [2.8,-2.93,1.11],[-3.14,3.06,.83],[-1.98,3.08,1.11]
  ].forEach(([x,z,scale],i)=>tree(x,z,scale,i));

  function buildCampus(profile) {
    const building = new THREE.Group();
    const floors = [];
    const windows = [];
    const heightStep = profile.floors > 4 ? .61 : .85;
    const wall = mat(profile.wall);
    const trim = mat(profile.trim);
    const roofNormal = new THREE.Color(profile.roof);
    const roofMat = mat(profile.roof);
    const clockFace = mat(0xf5efda);

    function pane(floor, x, z, width, height, index, glass) {
      block(floor,glass,x,heightStep*.49,z,width,height,.044,false);
      if (index===0) windows.push({glass, floor: floors.length-1, index});
    }

    for (let level=0; level<profile.floors; level++) {
      const floor = new THREE.Group();
      floors.push(floor);
      building.add(floor);
      for (const [x,z,w,d,levels=profile.floors] of profile.wings) {
        if (level>=levels) continue;
        const glazed = profile.accent==="glass";
        block(floor,wall,x,heightStep*.46,z,w,heightStep*.85,d);
        block(floor,trim,x,heightStep*.93,z,w+.12,heightStep*.12,d+.13);
        if (level===levels-1) {
          block(floor,roofMat,x,heightStep+.015,z,w+.16,.09,d+.16);
        }
        const bays=Math.max(2,Math.round(w/(glazed?.43:.81)));
        const row = Array.from({length:4},(_,index)=>{
          const glass=mat(glassWarm,{roughness:.48});
          if(index) windows.push({glass,floor:level,index:index*6});
          return glass;
        });
        for (let i=0;i<bays;i++) {
          const slot=w/bays;
          const xp=x-w/2+slot*(i+.5);
          const width=slot*(glazed?.88:.74);
          const height=heightStep*(glazed?.76:.49);
          pane(floor,xp,z+d/2+.022,width,height,i,row[i%4]);
          pane(floor,xp,z-d/2-.022,width,height,i,row[i%4]);
        }
        for (const side of [-1,1]) {
          const sideWall = block(floor,row[2],x+side*(w/2+.02),heightStep*.48,z,.045,heightStep*.5,d*(glazed?.83:.69),false);
          sideWall.receiveShadow=false;
        }
      }
      if (profile.accent==="entry") {
        block(floor,trim,0,heightStep*.49,1.86,1.65,heightStep*.91,.28);
        pane(floor,0,2.02,1.25,heightStep*.74,0,mat(glassWarm));
        if (level===0) block(floor,trim,0,heightStep*.83,2.23,2.37,.09,.78);
      }
      if (profile.accent==="clock" && level===profile.floors-1) {
        block(floor,trim,2.95,.38,1.87,1.06,.7,.16);
        const clock=new THREE.Mesh(new THREE.CircleGeometry(.2,24),clockFace);
        clock.position.set(2.95,.44,1.956);
        floor.add(clock);
        block(floor,edge,2.95,.5,1.96,.025,.133,.015,false);
        block(floor,edge,3,.44,1.96,.116,.024,.015,false);
      }
    }

    const heatMarkers=[];
    const heatAnchor = new THREE.Group();
    building.add(heatAnchor);
    const [x,z]=profile.wings[0];
    for(let n=0;n<3;n++) {
      const halo=new THREE.Mesh(new THREE.RingGeometry(.53+n*.27,.57+n*.27,48),new THREE.MeshBasicMaterial({color:0xffad6c,transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false}));
      halo.rotation.x=-Math.PI/2;
      halo.position.set(x,.12+n*.21,z);
      heatAnchor.add(halo);
      heatMarkers.push(halo);
    }
    scene.add(building);
    return {building,floors,windows,heightStep,roofMat,roofNormal,heatAnchor,heatMarkers};
  }
  const crates = new THREE.Group();
  ground.add(crates);
  const crateMats=[mat(0xd7f67c),mat(0x8ed8b4),mat(0xf4b786)];
  const parcels=[];
  for(let n=0;n<10;n++){
    const parcel=block(crates,crateMats[0],-.2+n%5*.33,.16,2.63+Math.floor(n/5)*.35,.23,.23,.22);
    parcels.push(parcel);
  }
  const grid = new THREE.GridHelper(19,38,0x78a78a,0x78a78a);
  grid.position.y = -.37;
  grid.material.transparent = true;
  grid.material.opacity = .23;
  scene.add(grid);

  const view={angle:.71,spread:0,heat:0,light:.28,reuse:0};
  let split=false;
  let mode="lighting";
  let reusePlan={keep:60,elsewhere:20};
  let width=0, height=0;
  let needsPaint=false;
  let lost=false;
  let drag=null;
  let layerAnimation,spinAnimation,spreadAnimation;
  const gl=renderer.domElement;
  gl.setAttribute("aria-hidden","true");
  stage.append(gl);

  function paint() {
    needsPaint=false;
    if (lost || !width || !height || !activeModel) return;
    const {floors,windows,heightStep,heatAnchor,heatMarkers,roofMat,roofNormal}=activeModel;
    floors.forEach((floor,i)=>{floor.position.y=.29+i*(heightStep+view.spread);});
    heatAnchor.position.y=.38+floors.length*heightStep+(floors.length-1)*view.spread;
    roofMat.color.copy(roofNormal).lerp(roofHeat,view.heat*.85);
    windows.forEach(({glass,floor,index})=>{
      const lime=index+floor*2 < 3+view.light*22;
      glass.color.copy(mode==="heat"?glassHeat:mode==="lighting"?(lime?glassLime:glassWarm):glassRest);
      glass.emissive.copy(glass.color);
      glass.emissiveIntensity=mode==="heat"?.16+view.heat*.61:lime?.33:.12+(index%4)*.08;
    });
    heatMarkers.forEach((halo,i)=>{
      halo.visible=view.heat>.02;
      halo.material.opacity=view.heat*(.9-i*.18);
      halo.scale.setScalar(.76+view.heat*.4);
    });
    crates.visible=view.reuse>.01;
    parcels.forEach((crate,i)=>{
      const percent = i*10+5;
      const target=percent<=reusePlan.keep?0:percent<=reusePlan.keep+reusePlan.elsewhere?1:2;
      const destination=target*1.15;
      crate.position.x=-2.15+(i%5)*.32+destination*view.reuse;
      crate.position.z=2.51+Math.floor(i/5)*.4+(target===1?.32:0);
      crate.material=crateMats[target];
      crate.scale.y=.12+view.reuse*.16;
    });
    const radius=14;
    camera.position.set(Math.sin(view.angle)*radius,8.7,Math.cos(view.angle)*radius);
    camera.lookAt(0,1.52+view.spread*(floors.length-1)*.43,0);
    renderer.render(scene,camera);
    stage.dataset.ready="true";
  }
  function queue() {
    if(needsPaint || lost) return;
    needsPaint=true;
    requestAnimationFrame(paint);
  }
  function resize() {
    width=stage.clientWidth;
    height=stage.clientHeight;
    if(!width||!height) return;
    const ratio=width/height;
    const halfWidth=Math.max(6.7,ratio*4.4);
    camera.left=-halfWidth;
    camera.right=halfWidth;
    camera.top=halfWidth/ratio;
    camera.bottom=-halfWidth/ratio;
    camera.updateProjectionMatrix();
    renderer.setSize(width,height,false);
    queue();
  }
  function easeTo(values,duration) {
    if(controls.motion.matches||!globalThis.gsap) {
      Object.assign(view,values);
      queue();
      return null;
    }
    return gsap.to(view,{...values,duration,ease:"power2.out",onUpdate:queue});
  }
  controls.spin.addEventListener("click",()=>{
    spinAnimation?.kill();
    spinAnimation=easeTo({angle:view.angle+Math.PI/4},.55);
  });
  controls.floors.addEventListener("click",()=>{
    split=!split;
    controls.floors.setAttribute("aria-pressed",String(split));
    controls.floors.textContent=split?"Join floors":"Separate floors";
    spreadAnimation?.kill();
    spreadAnimation=easeTo({spread:split?.34:0},.62);
  });
  gl.addEventListener("pointerdown",event=>{
    if(event.pointerType==="touch"||event.button!==0) return;
    spinAnimation?.kill();
    drag={x:event.clientX,angle:view.angle};
    gl.setPointerCapture(event.pointerId);
  });
  gl.addEventListener("pointermove",event=>{
    if(!drag) return;
    view.angle=drag.angle+(event.clientX-drag.x)*.009;
    queue();
  });
  gl.addEventListener("pointerup",()=>{drag=null;});
  gl.addEventListener("pointercancel",()=>{drag=null;});
  gl.addEventListener("webglcontextlost",event=>{
    event.preventDefault();
    lost=true;
    stage.removeAttribute("data-ready");
    gl.hidden=true;
    controls.spin.parentElement.hidden=true;
  });
  gl.addEventListener("webglcontextrestored",()=>{
    lost=false;
    gl.hidden=false;
    controls.spin.parentElement.hidden=false;
    resize();
  });
  new ResizeObserver(resize).observe(stage);
  controls.spin.parentElement.hidden=false;
  resize();
  return {
    setCampus(id) {
      const profile=modelProfiles[id];
      if (!profile) return;
      if (activeModel) activeModel.building.visible=false;
      if (!models.has(id)) models.set(id,buildCampus(profile));
      activeModel=models.get(id);
      activeModel.building.visible=true;
      queue();
    },
    update(cues) {
      if (!cues) return;
      mode=cues.mode;
      if(mode==="reuse") reusePlan=cues;
      layerAnimation?.kill();
      layerAnimation=easeTo({
        heat:mode==="heat"?Math.max(0,Math.min(1,cues.delta/6)):0,
        light:mode==="lighting"?Math.min(1,cues.count/350):0,
        reuse:mode==="reuse"?1:0
      },.4);
    }
  };
}
