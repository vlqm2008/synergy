import * as THREE from "./assets/three.module.min.js";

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
  const wall = mat(0x294d48);
  const mullion = mat(0x557169);
  const timber = mat(0xbd9564);
  const baseMat = mat(0x637d60);
  const paving = mat(0x78927b);
  const plantMat = [mat(0x456b4f),mat(0x688d50),mat(0x9db977)];
  const trunk = mat(0x665748);
  const roofMat = mat(0x719076);
  const panel = mat(0x163d49,{roughness:.44,metalness:.24});
  const cell = mat(0x547b82);
  const glassWarm = new THREE.Color(0xfbe790);
  const glassLime = new THREE.Color(0xc9f47e);
  const glassHeat = new THREE.Color(0xfb9c60);
  const glassRest = new THREE.Color(0xa1d3c1);
  const roofNormal = new THREE.Color(0x719076);
  const roofHeat = new THREE.Color(0xf39259);
  const box = new THREE.BoxGeometry(1,1,1);
  const icosa = new THREE.IcosahedronGeometry(1,0);
  const treeStem = new THREE.CylinderGeometry(.045,.071,1,6);
  const floors = [];
  const windows = [];
  const heightStep = .82;
  const building = new THREE.Group();
  scene.add(building);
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
  block(ground,wall,.1,-.18,3.68,11.81,.04,.034,false);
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

  function windowPane(group,x,y,z,rotate,floor,index) {
    const exterior = new THREE.Group();
    exterior.position.set(x,y,z);
    exterior.rotation.y=rotate;
    group.add(exterior);
    const glass=mat(glassWarm,{emissive:glassWarm,emissiveIntensity:.18,roughness:.48});
    block(exterior,glass,0,0,0,.68,.49,.042,false);
    block(exterior,edge,0,-.255,.025,.72,.04,.065,false);
    block(exterior,mullion,0,.004,.033,.025,.49,.04,false);
    if(index%3===0) block(exterior,timber,.29,0,.056,.105,.53,.05,false);
    windows.push({glass,floor,index});
  }

  for(let i=0;i<4;i++) {
    const floor = new THREE.Group();
    floor.position.y = .29+i*heightStep;
    building.add(floor);
    floors.push(floor);
    block(floor,concrete,0,.055,0,7.82,.11,3.72);
    block(floor,edge,0,.141,0,7.53,.07,3.51);
    block(floor,wall,0,.45,0,7.43,.63,3.37);
    block(floor,concrete,0,.746,0,7.74,.135,3.65);
    block(floor,timber,-3.335,.42,1.71,.78,.55,.13,false);
    for(let n=0;n<8;n++) {
      const xpos=-2.68+n*.835;
      windowPane(floor,xpos,.448,1.708,0,i,n);
      block(floor,concrete,xpos-.408,.405,1.76,.08,.57,.2,false);
    }
    for(let n=0;n<4;n++){
      windowPane(floor,3.735,.448,1.232-n*.79,Math.PI/2,i,n+8);
      windowPane(floor,-3.735,.448,-1.23+n*.79,-Math.PI/2,i,n+12);
    }
    for(let n=0;n<8;n++) windowPane(floor,2.68-n*.835,.448,-1.708,Math.PI,i,n+16);
    block(floor,timber,2.93,.52,1.82,1.55,.08,.28,false);
  }
  const roof=new THREE.Group();
  building.add(roof);
  block(roof,concrete,0,.03,0,7.97,.18,3.84);
  block(roof,roofMat,0,.13,0,7.48,.08,3.3);
  for(const z of [-1.81,1.81]) block(roof,concrete,0,.218,z,7.86,.18,.12);
  for(const x of [-3.85,3.85]) block(roof,concrete,x,.218,0,.13,.18,3.63);
  block(roof,wall,-2.76,.29,-.62,1.14,.26,.88);
  block(roof,concrete,-2.76,.44,-.62,1.24,.09,1);
  for(let row=0;row<2;row++){
    for(let n=0;n<6;n++){
      const plane=new THREE.Group();
      plane.position.set(-1.68+n*.84,.235,-.81+row*.95);
      plane.rotation.x=-.14;
      roof.add(plane);
      block(plane,panel,0,0,0,.72,.073,.73,false);
      for(let c=-1;c<=1;c++) block(plane,cell,c*.17,.039,0,.014,.012,.697,false);
      block(plane,cell,0,.04,0,.69,.012,.012,false);
    }
  }
  const heatMarkers=[];
  for(let n=0;n<3;n++){
    const halo = new THREE.Mesh(new THREE.RingGeometry(.53+n*.27,.57+n*.27,48),new THREE.MeshBasicMaterial({color:0xffad6c,transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false}));
    halo.rotation.x = -Math.PI/2;
    halo.position.set(1.55,.25+n*.21,.6);
    roof.add(halo);
    heatMarkers.push(halo);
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
    if (lost || !width || !height) return;
    floors.forEach((floor,i)=>{floor.position.y=.29+i*(heightStep+view.spread);});
    roof.position.y=.38+4*heightStep+3*view.spread;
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
    camera.lookAt(0,1.52+view.spread*1.2,0);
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
    spreadAnimation=easeTo({spread:split?.45:0},.62);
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
