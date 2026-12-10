
export function makeMaterials(THREE) {
  const createTex=(seed,kind,size=256)=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d');const image=ctx.createImageData(size,size);
    let n=seed>>>0;
    const rand=()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296;};
    const rands=[];
    for(let i=0;i<256;i++)rands.push(rand());
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      let grain=0,r=0,g=0,b=0;
      if(kind==='wood'){
        grain=Math.sin(y*.19+Math.sin(x*.03)*5.6+Math.sin(y*.047)*2)*9 + Math.sin(y*.93)*3+(rand()-.5)*9;
        r=163+grain;g=113+grain*.70;b=66+grain*.48;
      }else if(kind==='concrete'){
        grain=(rand()-.5)*28+Math.sin(x*.071+y*.023)*3;
        r=153+grain;g=155+grain;b=150+grain;
      }else if(kind==='steel'){
        grain=(rand()-.5)*11+Math.sin(y*1.6)*5;
        r=189+grain;g=198+grain;b=205+grain;
      }else{
        grain=(rand()-.5)*7+Math.sin(x*.013)*2;
        r=65+grain;g=75+grain;b=82+grain;
      }
      const idx=(y*size+x)*4;image.data[idx]=r;image.data[idx+1]=g;image.data[idx+2]=b;image.data[idx+3]=255;
    }
    ctx.putImageData(image,0,0);
    const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
  };
  const wood=createTex(842,'wood'), concrete=createTex(763,'concrete'),steel=createTex(187,'steel');
  wood.repeat.set(2,1);concrete.repeat.set(5,3);steel.repeat.set(2,2);
  const spec={
    shell:{color:'#323d43',metalness:.72,roughness:.43},
    frame:{color:'#232d32',metalness:.73,roughness:.34},
    dark:{color:'#1e2428',metalness:.55,roughness:.29},
    black:{color:'#101820',metalness:.35,roughness:.48},
    metal:{color:'#dde3e8',map:steel,metalness:.83,roughness:.29},
    brushed:{color:'#e3edf3',map:steel,metalness:.79,roughness:.31},
    wood:{color:'#ffffff',map:wood,metalness:0,roughness:.64},
    floor:{color:'#ffffff',map:concrete,metalness:0,roughness:.87},
    white:{color:'#edf1f0',metalness:.08,roughness:.62},
    cream:{color:'#eee9dc',metalness:.05,roughness:.72},
    glass:{color:'#9fd5ed',transparent:true,opacity:.26,metalness:.18,roughness:.07,side:THREE.DoubleSide,depthWrite:false},
    blackGlass:{color:'#101d23',metalness:.22,roughness:.13},
    rubber:{color:'#2c3032',metalness:0,roughness:.88},
    chrome:{color:'#dce9f1',metalness:1,roughness:.17},
    led:{color:'#fff1d8',emissive:'#ffd69d',emissiveIntensity:.8,roughness:.65},
    red:{color:'#a93228',metalness:.45,roughness:.32},
    green:{color:'#51765a',roughness:.83},
    gold:{color:'#b98c59',metalness:.68,roughness:.3},
    blue:{color:'#476e7e',metalness:.34,roughness:.35}
  };
  const realistic={},clay={};
  Object.entries(spec).forEach(([key,value])=>{
    const mat=new THREE.MeshStandardMaterial(value);
    realistic[key]=mat;
    let shade='#b7bfc3';
    if(['shell','frame','dark','black','blackGlass','rubber'].includes(key))shade='#9ba4aa';
    if(['floor','white','cream','glass','led'].includes(key))shade='#d9dddf';
    clay[key]=new THREE.MeshStandardMaterial({color:shade,roughness:.86,metalness:0,side:key==='glass'?THREE.DoubleSide:THREE.FrontSide,transparent:key==='glass',opacity:key==='glass'?.4:1});
  });
  return {realistic,clay};
}
export function buildKitchen(THREE,model,mats) {
  const root=new THREE.Group();root.name='Model '+model;
  const shellFront=new THREE.Group(),shellBack=new THREE.Group(),shellEnds=new THREE.Group(),roof=new THREE.Group(),interior=new THREE.Group(),exterior=new THREE.Group();
  root.add(shellFront,shellBack,shellEnds,roof,interior,exterior);
  const p=(parent,key,x,y,z,w,h,d,options={})=>{
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mats.realistic[key]);
    m.position.set(x,y,z);m.name=options.name||key;m.userData.key=key;
    if(options.rx)m.rotation.x=options.rx;if(options.ry)m.rotation.y=options.ry;if(options.rz)m.rotation.z=options.rz;
    m.castShadow=options.cast===true;m.receiveShadow=options.receive!==false;parent.add(m);return m;
  };
  const c=(parent,key,x,y,z,radTop,radBottom,height,options={})=>{
    const m=new THREE.Mesh(new THREE.CylinderGeometry(radTop,radBottom,height,options.segments||16),mats.realistic[key]);
    m.position.set(x,y,z);m.name=options.name||key;m.userData.key=key;
    if(options.rx)m.rotation.x=options.rx;if(options.rz)m.rotation.z=options.rz;m.castShadow=options.cast===true;parent.add(m);return m;
  };
  const ball=(parent,key,x,y,z,rad)=>{
    const m=new THREE.Mesh(new THREE.SphereGeometry(rad,10,7),mats.realistic[key]);m.position.set(x,y,z);m.userData.key=key;parent.add(m);return m;
  };
  const wire=(parent,key,points,radius=.015)=>{
    const curve=new THREE.CatmullRomCurve3(points.map(q=>new THREE.Vector3(...q)));
    const m=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(12,points.length*7),radius,6,false),mats.realistic[key]);m.userData.key=key;parent.add(m);return m;
  };
  const ring=(parent,key,x,y,z,inner=.12,tube=.015)=>{
    const m=new THREE.Mesh(new THREE.TorusGeometry(inner,tube,6,20),mats.realistic[key]);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.userData.key=key;parent.add(m);return m;
  };
  const shade=(parent,x,z,y)=>{
    p(parent,'led',x,y,z,.65,.035,.065);if(parent===interior&&Math.abs(x)<1.5){const light=new THREE.PointLight(0xffead0,3.4,3.5,2);light.position.set(x,y-.10,z);parent.add(light);}
  };
  const label=(parent,msg,x,y,z,width=.48,height=.09)=>{
    const cvs=document.createElement('canvas');cvs.width=512;cvs.height=96;
    const ctx=cvs.getContext('2d');ctx.clearRect(0,0,512,96);ctx.fillStyle='#1d292e';ctx.fillRect(0,0,512,96);
    ctx.fillStyle='#dde6e9';ctx.font='600 49px Arial';ctx.textAlign='center';ctx.fillText(msg,256,64);
    const tex=new THREE.CanvasTexture(cvs);tex.colorSpace=THREE.SRGBColorSpace;
    const mat=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide});
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(width,height),mat);plane.position.set(x,y,z);parent.add(plane);
  };
  // Groundwork, a physical steel frame, and a washable epoxy floor.
  p(root,'frame',0,.34,0,6.12,.23,2.48,{cast:true});
  p(root,'floor',0,.57,0,5.9,.09,2.27);
  p(root,'dark',0,.49,1.10,5.95,.03,.04);
  p(root,'dark',0,.49,-1.10,5.95,.03,.04);
  for(const x of [-2.99,2.99])for(const z of [-1.18,1.18]){
    p(root,'frame',x,1.91,z,.14,2.66,.14,{cast:true});
    p(root,'metal',x,.23,z,.23,.09,.22);
  }
  for(const z of [-1.18,1.18])p(root,'frame',0,3.19,z,6.12,.14,.13);
  for(const x of [-3.01,3.01])p(root,'frame',x,3.19,0,.12,.14,2.48);

  // Full corrugated rear wall; individual steel ribs add actual geometry and shadows.
  p(shellBack,'shell',0,1.93,-1.205,6.04,2.49,.075);
  for(let x=-2.84;x<2.9;x+=.21)p(shellBack,'frame',x,1.93,-1.26,.045,2.4,.047);

  // Front service-side openings.
  const windows=model==='A'?[[-2.38,-.80],[.73,2.31]]:[[-1.2,1.05]];
  p(shellFront,'shell',0,1.11,1.205,6.04,.85,.073);
  p(shellFront,'shell',0,2.97,1.205,6.04,.43,.073);
  let edge=-3.0;
  for(const [left,right] of [...windows,[3.0,3.0]]){
    if(left-edge>.01)p(shellFront,'shell',(left+edge)/2,2.12,1.205,left-edge,1.25,.075);
    edge=right;
  }
  for(let x=-2.85;x<2.9;x+=.21){
    p(shellFront,'frame',x,1.14,1.26,.043,.8,.05);
    p(shellFront,'frame',x,2.99,1.26,.043,.40,.05);
    if(!windows.some(([a,b])=>x>a-.02&&x<b+.02))p(shellFront,'frame',x,2.12,1.26,.043,1.24,.05);
  }
  for(const [left,right] of windows){
    const w=right-left,m=(left+right)/2;
    p(shellFront,'frame',left,2.10,1.27,.07,.96,.1);
    p(shellFront,'frame',right,2.10,1.27,.07,.96,.1);
    p(shellFront,'frame',m,2.59,1.27,w+.09,.08,.1);
    p(shellFront,'wood',m,2.70,1.29,w+.20,.08,.05);
    p(shellFront,'wood',left-.075,2.08,1.29,.09,1.14,.065);
    p(shellFront,'wood',right+.075,2.08,1.29,.09,1.14,.065);
    // Real 3D counter projecting out from the service window.
    p(exterior,'brushed',m,1.66,1.46,w+.1,.07,.67,{cast:true});
    p(exterior,'frame',m,1.41,1.70,w-.1,.06,.05);
    p(exterior,'frame',left+.25,1.45,1.56,.035,.5,.29,{rz:.30});
    p(exterior,'frame',right-.25,1.45,1.56,.035,.5,.29,{rz:-.30});
    const hatch=p(exterior,'shell',m,2.79,1.67,w+.05,.075,.81,{cast:true});
    hatch.rotation.x=.27;
    p(exterior,'wood',m,2.75,1.68,w-.06,.025,.73,{rx:.27});
    for(const end of [left+.1,right-.1])wire(exterior,'chrome',[[end,2.58,1.25],[end,2.91,1.94]],.011);
    for(const dx of [-w*.28,w*.28])shade(exterior,m+dx,1.78,2.67);
  }
  // Personnel door: the end wall is divided around an actual rectangular
  // opening. The jambs, sill, slab and header share one measured datum.
  const doorZ=-.17, doorHalf=.50;
  const doorLeft=doorZ-doorHalf, doorRight=doorZ+doorHalf;
  const wallZMin=-1.205, wallZMax=1.205;
  const wallBottom=.67, wallTop=3.17, openingTop=2.64;
  p(shellEnds,'shell',3.05,1.92,0,.07,2.5,2.41);
  // Full-height wall to either side of the personnel-door opening.
  p(shellEnds,'shell',-3.05,1.92,(wallZMin+doorLeft)/2,.07,2.5,doorLeft-wallZMin);
  p(shellEnds,'shell',-3.05,1.92,(doorRight+wallZMax)/2,.07,2.5,wallZMax-doorRight);
  // Close the header above the doorway to exactly the surrounding wall top.
  p(shellEnds,'shell',-3.05,(openingTop+wallTop)/2,doorZ,.07,wallTop-openingTop,doorHalf*2);
  // Steel door frame: continuous jambs, aligned header and threshold.
  const doorGroup=new THREE.Group();doorGroup.name='Personnel door assembly';shellEnds.add(doorGroup);
  p(doorGroup,'frame',-3.117,1.625,doorLeft,.07,2.00,.065);
  p(doorGroup,'frame',-3.117,1.625,doorRight,.07,2.00,.065);
  p(doorGroup,'frame',-3.117,2.60,doorZ,.07,.07,1.065);
  p(doorGroup,'brushed',-3.112,.62,doorZ,.13,.055,.96);
  // The slab sits a little behind the exterior-facing frame, not in front of it.
  p(doorGroup,'dark',-3.090,1.605,doorZ,.052,1.88,.88,{name:'Flush steel personnel door'});
  p(doorGroup,'metal',-3.122,.86,doorZ,.008,.28,.78,{name:'Door kickplate'});
  p(doorGroup,'frame',-3.128,2.10,doorZ,.012,.032,.77,{name:'Door stiffener'});
  p(doorGroup,'chrome',-3.141,1.58,doorZ-.32,.026,.028,.13,{name:'Door lever'});
  p(doorGroup,'glass',-3.135,2.24,doorZ,.014,.20,.33,{name:'Vision panel'});
  // Corrugations stop at the cutout, but continue uninterrupted above the header.
  for(let z=-1.08;z<1.18;z+=.20){
    p(shellEnds,'frame',3.10,1.92,z,.04,2.41,.035);
    if(z<doorLeft-.06 || z>doorRight+.06){
      p(shellEnds,'frame',-3.10,1.92,z,.04,2.41,.035);
    } else {
      p(shellEnds,'frame',-3.10,(openingTop+wallTop)/2,z,.04,wallTop-openingTop,.035);
    }
  }
  // Roof is removed for cutaway or top-plan views.
  p(roof,'shell',0,3.29,0,6.13,.12,2.49,{cast:true});
  for(let x=-2.9;x<3;x+=.33)p(roof,'frame',x,3.36,0,.05,.035,2.40);
  if(model==='A'){
    p(roof,'metal',2.08,3.56,-.30,.80,.43,.75,{cast:true});
    for(let i=0;i<6;i++)p(roof,'dark',2.08,3.4+i*.054,.09,.55,.016,.025);
    c(roof,'dark',2.12,3.62,-.73,.24,.24,.05,{rx:Math.PI/2});
  }else{
    p(roof,'metal',-.76,3.48,-.51,.58,.27,.60,{cast:true});
    c(roof,'metal',-.78,3.89,-.52,.28,.27,.55,{cast:true});
    c(roof,'dark',-.78,4.18,-.52,.33,.33,.075);
    p(roof,'metal',1.04,3.58,-.62,.93,.43,.72);
    for(let i=0;i<5;i++)p(roof,'dark',1.46,3.5+i*.075,-.62,.028,.023,.5);
  }

  // Inside panels and integrated services.
  p(interior,'white',0,2.0,-1.155,5.84,2.36,.035);
  for(let x=-2.80;x<2.9;x+=.78)p(interior,'metal',x,1.96,-1.125,.012,2.30,.021);
  p(interior,'white',2.96,2,0,.04,2.36,2.2);
  p(interior,'white',-2.96,2,.72,.04,2.36,.75);
  for(const x of [-2.2,-.7,.8,2.3])shade(interior,x,0,3.07);
  // Floor drain grate, threshold strips and conduit.
  p(interior,'metal',.55,.622,-.03,.34,.015,.20);
  for(let i=0;i<6;i++)p(interior,'dark',.42+i*.045,.634,-.03,.017,.006,.17);
  wire(interior,'metal',[[2.84,1.65,-1.12],[2.84,2.80,-1.12],[2.0,2.80,-1.12]],.018);
  p(interior,'frame',2.83,2.2,-1.09,.045,.6,.12);
  // Restroom is a separate product and deliberately not placed inside either kitchen.
  function counter(group,x,z,w,d=.62,top=1.46){
    p(group,'metal',x,top,z,w,.075,d,{cast:true});
    p(group,'brushed',x,top-.12,z-.22,w,.20,.035);
    for(const dx of [-w*.46,w*.46])p(group,'metal',x+dx,.91,z,.055,.96,.045);
    p(group,'dark',x,top-.60,z,w-.07,.045,d-.06);
  }
  function sink(group,x,z,w=.40){
    p(group,'brushed',x,1.51,z,w+.08,.06,.55);
    p(group,'dark',x,1.535,z,w-.06,.011,.37);
    p(group,'metal',x,1.48,z,w-.09,.018,.34);
    wire(group,'chrome',[[x,1.55,z-.25],[x,1.74,z-.25],[x,1.78,z-.06],[x,1.68,z+.05]],.012);
    c(group,'chrome',x-.13,1.57,z-.24,.026,.026,.025);
  }
  function fridge(group,x,z,tall=false){
    const h=tall?1.88:.72,y=tall?1.54:1.02,w=tall?.78:.80;
    p(group,'brushed',x,y,z,w,h,.65,{cast:true});
    p(group,'dark',x,y,z+.34,w-.06,h-.07,.025);
    p(group,'metal',x,y,z+.358,w-.11,h-.13,.019);
    p(group,'dark',x,y+.08,z+.377,.021,h*.45,.02);
    p(group,'dark',x, y-h/2+.105,z+.385,w-.18,.055,.01);
  }
  function shelf(group,x,y,z,w,d=.36){
    p(group,'brushed',x,y,z,w,.05,d);
    for(const dx of [-w*.46,w*.46])p(group,'metal',x+dx,y-.18,z-.10,.03,.38,.03);
  }
  function cups(group,x,y,z,count=4){
    for(let i=0;i<count;i++){
      const cup=c(group,'cream',x,y+i*.073,z,.048,.037,.08,{segments:14});
      cup.name='Stack of cups';
    }
  }
  function jar(group,x,y,z,key='glass'){
    c(group,key,x,y,z,.07,.07,.20,{segments:12});
    c(group,'dark',x,y+.11,z,.082,.082,.025);
  }

  if(model==='A'){
    // Coffee-service side: prep counter, espresso group, grinders and cup stacks.
    counter(interior,-1.20,.72,3.0,.73);
    counter(interior,1.58,.72,2.15,.73);
    p(interior,'dark',-1.80,1.76,.70,.84,.16,.49);
    p(interior,'brushed',-1.80,1.99,.70,.82,.32,.50,{cast:true});
    p(interior,'blackGlass',-1.80,2.03,1.004,.71,.20,.023);
    for(const dx of [-.23,.23]){
      c(interior,'metal',-1.80+dx,1.765,.995,.071,.071,.048,{rx:Math.PI/2});
      wire(interior,'black',[[-1.80+dx,1.76,1.00],[-1.80+dx,1.70,1.10],[-1.80+dx,1.66,1.15]],.026);
    }
    for(const x of [-1.00,-.65]){
      p(interior,'dark',x,1.83,.68,.23,.39,.27);
      c(interior,'glass',x,2.17,.69,.14,.09,.32);
      c(interior,'black',x,2.36,.69,.14,.14,.05);
    }
    cups(interior,-.29,1.58,.74,4);cups(interior,-.08,1.58,.74,3);
    p(interior,'metal',.28,1.49,.73,.44,.04,.32);
    for(const x of [.18,.30,.43])jar(interior,x,1.68,.72,'blue');
    fridge(interior,1.65,.65,false);
    // Ice machine, three-compartment wash sinks, ventless oven, dry storage.
    p(interior,'brushed',-2.36,1.04,-.75,.76,.83,.68,{cast:true});
    p(interior,'dark',-2.36,1.27,-.38,.65,.19,.015);
    p(interior,'metal',-2.36,1.36,-.50,.70,.06,.26);
    counter(interior,-.65,-.74,2.28,.70);
    for(const x of [-1.40,-.67,.07])sink(interior,x,-.73,.43);
    counter(interior,1.35,-.74,1.55,.70);
    p(interior,'brushed',1.31,1.69,-.77,.63,.34,.49,{cast:true});
    p(interior,'blackGlass',1.31,1.71,-.51,.50,.22,.025);
    p(interior,'dark',1.62,1.74,-.50,.07,.16,.032);
    fridge(interior,2.55,-.79,true);
    shelf(interior,-.63,2.38,-.80,2.2);shelf(interior,1.16,2.40,-.80,1.25);
    for(const x of [-1.45,-1.14,-.8, .69,.98,1.26])jar(interior,x,2.56,-.80,x>0?'gold':'glass');
    wire(interior,'chrome',[[2.66,.70,-1.13],[2.66,2.85,-1.13],[1.8,2.85,-1.13]],.021);
  }else{
    // Model B: 8-foot commercial hot-line concept and hood.
    for(const x of [-1.75,-.85,.18]){
      p(interior,'brushed',x,1.02,-.72,.88,.83,.72,{cast:true});
      p(interior,'dark',x,1.49,-.72,.86,.09,.73);
      for(const dx of [-.27,0,.27])p(interior,'black',x+dx,1.35,-.30,.055,.04,.05);
    }
    // Burner range.
    for(const x of [-2.0,-1.55])for(const z of [-.94,-.55]){ring(interior,'black',x,1.545,z,.12,.023);c(interior,'metal',x,1.545,z,.047,.047,.015);}
    // Griddle and warming shelf.
    p(interior,'black',-.85,1.54,-.72,.78,.028,.60);
    p(interior,'metal',-.85,1.61,-1.025,.79,.13,.06);
    // Fryer: recessed oil wells and baskets.
    for(const x of [-.03,.30]){
      p(interior,'dark',x,1.53,-.73,.28,.025,.49);
      p(interior,'gold',x,1.542,-.75,.20,.008,.34);
      wire(interior,'chrome',[[x,1.55,-.57],[x,1.70,-.42],[x,1.84,-.42]],.014);
    }
    // Galvanized hood canopy, actual mesh shapes, baffle filters, fire system.
    p(interior,'brushed',-.78,2.52,-.78,2.66,.48,.90,{cast:true});
    p(interior,'dark',-.78,2.25,-.47,2.57,.055,.13);
    for(let x=-2.0;x<.48;x+=.19)p(interior,'metal',x,2.27,-.77,.035,.024,.62,{ry:-.13});
    p(interior,'metal',-.78,2.84,-.94,.62,.27,.35);
    wire(interior,'red',[[-1.96,2.22,-.42],[-1.93,2.48,-.42],[.33,2.48,-.42]],.018);
    for(const x of [-1.54,-.72,.12])wire(interior,'chrome',[[x,2.46,-.43],[x,2.31,-.45]],.014);
    c(interior,'red',.52,1.60,-1.02,.095,.095,.55);
    c(interior,'dark',.52,1.91,-1.02,.1,.1,.07);
    // Front stainless prep + wash runs; tall fridge at end.
    counter(interior,-1.04,.77,2.50,.66);
    p(interior,'white',-1.05,1.51,.77,.66,.075,.48);
    p(interior,'metal',-1.83,1.50,.77,.36,.08,.55);
    for(const x of [-1.8,-1.65,-1.5])c(interior,'gold',x,1.65,.75,.05,.05,.13);
    counter(interior,1.40,.77,2.13,.65);
    for(const x of [.69,1.33,1.95])sink(interior,x,.78,.35);
    fridge(interior,2.50,-.76,true);
    shelf(interior,1.41,2.25,.83,2.2);
    for(const x of [.54,.8,1.10,1.45,1.77,2.1])jar(interior,x,2.40,.83,'cream');
    p(interior,'red',-2.72,1.24,-.94,.06,.52,.18);
  }
  // Outdoor details - a loading pad, planters, modest site furnishings.
  const plants=new THREE.Group();exterior.add(plants);
  for(const [x,z] of [[-3.65,1.65],[3.65,1.65]]){
    p(plants,'frame',x,.34,z,.66,.40,.66);
    p(plants,'floor',x,.55,z,.51,.05,.51);
    for(let i=0;i<7;i++){
      const theta=i*2.399;
      const v=[x+Math.sin(theta)*.16,.75+Math.cos(theta*.8)*.11,z+Math.cos(theta)*.16];
      const leaf=p(plants,'green',v[0],v[1],v[2],.07,.37,.13,{rz:Math.sin(theta)*.55,rx:Math.cos(theta)*.4});
      leaf.castShadow=false;
    }
  }
  if(model==='B'){
    wire(exterior,'red',[[3.13,1.23,-.9],[3.27,1.23,-.9],[3.27,2.3,-.9]],.023);
    p(exterior,'frame',3.28,2.39,-.85,.13,.18,.31);
  }
  if(model==='A')label(exterior,'COFFEE KIOSK',.00,3.06,1.29,1.35,.17);
  if(model==='B')label(exterior,'HOT KITCHEN',.00,3.06,1.29,1.27,.17);

  return {root,shellFront,shellBack,shellEnds,roof,interior,exterior};
}
