import * as THREE from './assets/three.module.js';
import { GLTFLoader } from './assets/loaders/GLTFLoader.js';
(() => {
 'use strict';
 const section=document.querySelector('.scroll-story'),pin=document.querySelector('.story-pin'),canvas=document.getElementById('fencerCanvas'),sceneWrap=document.getElementById('scene'), media=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width:680px)');
 const clamp=x=>Math.max(0,Math.min(1,x)), smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const phases=[
  {num:'01 / 04',label:'Боевая стойка',title:'В спорте<br>рождается<br><span class="strike">характер.</span>',text:'Фехтование на саблях для детей от 7 лет и взрослых. От первой тренировки до официальных соревнований.'},
  {num:'02 / 04',label:'Шаг вперёд',title:'Точность.<br><span class="strike">Ритм.</span>',text:'Контролируйте дистанцию и координацию. Каждый шаг подготовлен.'},
  {num:'03 / 04',label:'Выпад',title:'Момент<br><span class="strike">атаки.</span>',text:'Решение за долю секунды. Скорость, техника и уверенность.'},
  {num:'04 / 04',label:'Возврат в стойку',title:'Снова<br><span class="strike">в бою.</span>',text:'Возвращайтесь в стойку и готовьтесь к следующему действию.'}
 ];
 let shown=-1,phaseTimer=0,progress=0,desired=0,dirty=true,visible=true,frame=0,last=0;
 const copy=document.getElementById('phaseCopy'),track=document.getElementById('trackFill'),phaseLabel=document.getElementById('phaseLabel');
 function setPhase(i){if(i===shown)return;shown=i;const p=phases[i];document.getElementById('phaseN').textContent=p.num;document.getElementById('phaseTitle').innerHTML=p.title;document.getElementById('phaseText').textContent=p.text;phaseLabel.textContent=p.label;copy.classList.remove('phase-enter');if(!media.matches){void copy.offsetWidth;copy.classList.add('phase-enter')}}
 function readScroll(){const header=document.querySelector('.mast').offsetHeight,top=section.getBoundingClientRect().top+scrollY-header,span=Math.max(1,section.offsetHeight-pin.offsetHeight);desired=media.matches?0:clamp((scrollY-top)/span);if(scrollY<=10)desired=0;dirty=true;request()}
 function updateStory(p){const i=p<.19?0:p<.44?1:p<.76?2:3;setPhase(i);track.style.transform='scaleX('+p.toFixed(5)+')';section.dataset.progress=p.toFixed(4);section.dataset.phase=String(i);document.getElementById('scrollCue').style.opacity=String(Math.max(0,1-p*5))}
 let renderer=null,scene=null,camera=null,rig=null,key=null,fill=null,rim=null,ground=null,contextLost=false,mixer=null,actions={},root=null,actor=null,selected=null,offsets={},modelReady=false,stepDelta=0,lungeDelta=0;
 async function setup(){
   const T=THREE;
   renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:new URL(location.href).searchParams.has('qa')});
   renderer.setClearColor(0x000000,0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
   renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
   if(T.SRGBColorSpace)renderer.outputColorSpace=T.SRGBColorSpace;else renderer.outputEncoding=T.sRGBEncoding;
   scene=new T.Scene();scene.fog=new T.FogExp2(0x081325,.067);
   // Large white and blue softboxes supply realistic steel reflections.
   const studio=new T.Scene();studio.background=new T.Color(0x34405b);
   function panel(w,h,color,x,y,z,rx=0,ry=0){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color,side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.set(rx,ry,0);studio.add(m)}
   panel(4,6,0xeaf0ff,2,2,-2,.2,-.55);panel(2.4,4,0xaac7f3,-2,2,1.8,.15,-.6);
   panel(4,1.5,0xe9f0ff,0,4,0,Math.PI/2,0);panel(2.8,5,0x1b2743,0,2,3,0,Math.PI);
   const env=new T.PMREMGenerator(renderer);scene.environment=env.fromScene(studio,.045).texture;
   scene.add(new T.HemisphereLight(0xc8dafb,0x171e2a,.7));
   key=new T.DirectionalLight(0xfff2e7,2.55);key.position.set(1.7,4.0,-3.3);key.target.position.set(.35,.8,0);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.1,far:12});key.shadow.normalBias=.019;key.shadow.bias=-.00012;key.shadow.radius=4;scene.add(key,key.target);
   fill=new T.DirectionalLight(0xa6c9ff,.84);fill.position.set(-2.2,2.8,-1.2);scene.add(fill);
   rim=new T.DirectionalLight(0x86baff,2.38);rim.position.set(-2.1,2.6,2.6);scene.add(rim);
   const red=new T.PointLight(0xe83e4f,.9,6,2);red.position.set(2.8,.6,1.8);scene.add(red);
   const texCanvas=document.createElement('canvas');texCanvas.width=texCanvas.height=256;const gc=texCanvas.getContext('2d'),im=gc.createImageData(256,256);let r=19;
   for(let y=0;y<256;y++)for(let x=0;x<256;x++){r=(r*16807)%2147483647;let k=(y*256+x)*4,v=102+((r/2147483647)*12-6)+6*Math.sin(x*1.1)+3*Math.sin(y*2.7);im.data[k]=im.data[k+1]=im.data[k+2]=v;im.data[k+3]=255}gc.putImageData(im,0,0);
   const tex=new T.CanvasTexture(texCanvas);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(10,8);
   ground=new T.Mesh(new T.PlaneGeometry(150,150),new T.MeshStandardMaterial({color:0x080d18,roughness:.93,metalness:.08,bumpMap:tex,bumpScale:.006,envMapIntensity:.08}));ground.material.transparent=true;ground.material.depthWrite=false;ground.material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>','#include <fog_fragment>\n gl_FragColor.a *= 1.0-smoothstep(8.0,26.0,length(vViewPosition));');};ground.rotation.x=-Math.PI/2;ground.position.y=-.005;ground.receiveShadow=true;scene.add(ground);
   const piste=new T.Mesh(new T.PlaneGeometry(13,1.62),new T.MeshStandardMaterial({color:0x303b4e,metalness:.36,roughness:.67,bumpMap:tex,bumpScale:.006,envMapIntensity:.27}));piste.rotation.x=-Math.PI/2;piste.position.set(0,.002,0);piste.receiveShadow=true;scene.add(piste);
   function line(x,z,w,h,color){const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color,transparent:true,opacity:.48,side:T.DoubleSide}));mesh.rotation.x=-Math.PI/2;mesh.position.set(x,.004,z);scene.add(mesh)}
   line(0,-.807,13,.022,0xd7e2f5);line(0,.807,13,.022,0xd7e2f5);line(-1.3,0,.027,1.6,0xc9d5ea);line(1.3,0,.027,1.6,0xc9d5ea);line(0,0,.02,1.6,0x8798aa);
   camera=new T.PerspectiveCamera(33,1,.05,60);
   // Exact owner-supplied Sabre GLB, same skeleton, animations and material maps.
   actor=new T.Group();scene.add(actor);actor.rotation.y=Math.PI/2;
   let url=new URL('assets/fencer-sabre-web.glb',document.baseURI).href;
   const gltf=await new GLTFLoader().loadAsync(url);
   rig=gltf.scene;actor.add(rig);rig.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats)if(m&&m.isMeshStandardMaterial){m.envMapIntensity=.8;m.roughness=Math.max(.31,m.roughness);}}});
   root=rig.getObjectByName('root');if(!root)throw Error('Missing user rig root');
   mixer=new T.AnimationMixer(rig);
   for(const c of gltf.animations){actions[c.name]=mixer.clipAction(c);actions[c.name].setLoop(T.LoopOnce,1);actions[c.name].clampWhenFinished=true;}
   const req=['Fencer_Idle_Guard','Fencer_Advance_RootMotion','Fencer_Lunge_RootMotion'];
   if(req.some(n=>!actions[n]))throw Error('Missing animation clips');
   function rp(name,t){actor.position.set(0,0,0);sample(name,t);actor.updateMatrixWorld(true);return root.getWorldPosition(new T.Vector3())}
   const idle=req[0],step=req[1],lunge=req[2];
   const i0=rp(idle,0),a0=rp(step,0),a1=rp(step,1),l0=rp(lunge,0),l1=rp(lunge,1);
   offsets[idle]=new T.Vector3();offsets[step]=i0.clone().sub(a0);offsets[lunge]=a1.clone().add(offsets[step]).sub(l0);
   offsets.recover=l1.clone().add(offsets[lunge]).sub(i0);
   stepDelta=a1.clone().sub(a0).length();lungeDelta=l1.clone().sub(l0).length();
   modelReady=true;section.dataset.model='user-sabre-glb';section.dataset.clips=String(gltf.animations.length);
   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;sceneWrap.classList.add('scene-fallback');cancelAnimationFrame(frame);frame=0;});
   resize();sceneWrap.classList.add('scene-ready');
 }
 function resize(){if(!renderer||contextLost)return;const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),dpr=Math.min(devicePixelRatio||1,mobile.matches?1.25:1.5,Math.sqrt(1600000/(w*h)));renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true}
 function sample(name,u){const a=actions[name];if(!a)return;if(selected!==name){if(selected)actions[selected].stop();a.reset().play();selected=name;a.paused=true;a.enabled=true;}
  a.time=Math.min(a.getClip().duration-.00001,Math.max(0,u*a.getClip().duration));mixer.update(0);rig.updateMatrixWorld(true);
 }
 function draw(p,time){if(!renderer||contextLost||!modelReady)return;let name,u,offset;
    if(p<.19){name='Fencer_Idle_Guard';u=media.matches?0:p/.19;offset=offsets[name];}
    else if(p<.44){name='Fencer_Advance_RootMotion';u=clamp((p-.19)/.25);offset=offsets[name];}
    else if(p<.86){name='Fencer_Lunge_RootMotion';u=clamp((p-.44)/.42);offset=offsets[name];}
    else{name='Fencer_Idle_Guard';u=media.matches?0:clamp((p-.86)/.14);offset=offsets.recover;}
    actor.position.copy(offset);sample(name,u);actor.updateMatrixWorld(true);
    const world=root.getWorldPosition(new THREE.Vector3()),travel=world.x;
    const action=smooth((p-.2)/.48),recover=smooth((p-.78)/.22),narrow=canvas.clientWidth<canvas.clientHeight*.92,look=world.x*.78+.32;
    const distance=narrow?5.0:4.15,extra=.54*action-.2*recover;
    camera.position.set(look+.94-.32*action,1.33+.13*action,-distance-extra);
    camera.lookAt(look,.91-.045*action,0);camera.fov=narrow?37:33;camera.updateProjectionMatrix();
    rim.intensity=2.38+.35*action;fill.intensity=.84-.1*action;
    renderer.render(scene,camera);
    section.dataset.render='webgl';
    section.dataset.pose=name;section.dataset.fencerX=world.x.toFixed(3);
 }
 function loop(now){frame=0;if(!visible)return;let dt=Math.min(.35,Math.max(.001,(now-(last||now))/1000));last=now;
  const was=progress;progress=media.matches?0:progress+(desired-progress)*(1-Math.exp(-22*dt));if(Math.abs(desired-progress)<.0008)progress=desired;
  updateStory(progress);
  if(renderer&&!contextLost&&!window.clubNavMoving&&(dirty||Math.abs(progress-was)>.00001))draw(progress,now/1000);dirty=false;
  if(Math.abs(desired-progress)>.0008)frame=requestAnimationFrame(loop);
 }
 function request(){if(!frame&&visible)frame=requestAnimationFrame(loop)}
 addEventListener('club-nav-end',()=>{dirty=true;readScroll()});addEventListener('scroll',readScroll,{passive:true});addEventListener('resize',()=>{resize();readScroll()},{passive:true});media.addEventListener('change',()=>{progress=0;readScroll()});
 if('ResizeObserver'in window)new ResizeObserver(()=>{resize();readScroll()}).observe(canvas);
 if('IntersectionObserver'in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible){last=0;readScroll();request()}else{cancelAnimationFrame(frame);frame=0}},{rootMargin:'100px'}).observe(section);
 sceneWrap.classList.add('scene-loading');section.dataset.render='loading';setup().then(()=>{sceneWrap.classList.remove('scene-loading');dirty=true;request()}).catch(e=>{section.dataset.render='fallback';sceneWrap.classList.remove('scene-loading');sceneWrap.classList.add('scene-fallback');console.warn('3D renderer unavailable: '+e.message)});
 readScroll();request();
 // Deterministic isolated QA access, no private data, no network calls.
 window.clubScene={inspect:()=>({progress,desired,phase:shown,render:section.dataset.render,pose:section.dataset.pose,position:section.dataset.fencerX,width:canvas.width,height:canvas.height,model:section.dataset.model,clips:section.dataset.clips,stepDelta,lungeDelta}),redraw:()=>{dirty=true;request()}};
})();
