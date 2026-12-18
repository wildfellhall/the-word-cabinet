import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { frameRelief } from './frameShader';
import { plaqueRelief } from './plaqueShader';

type LetteringField = { data: Uint8Array; width: number; height: number };
type Kind = 'frame' | 'plaque';

// Rendering approach informed by wildfellhall/wildfellhall.github.io:
// room reflections, worked surfaces and polished relief. This palette is gold.
// Surface normals come from their procedural relief; Three's standard material
// supplies the room reflections, BRDF, light response and colour management.
export function mountMetalSurface(host: HTMLElement, kind: Kind, lettering?: LetteringField) {
  const renderer = new THREE.WebGLRenderer({
    alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power',
  });
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 500);
  camera.position.z = 300;
  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(room, .08);
  room.dispose(); pmrem.dispose();
  scene.environment = environment.texture;
  scene.environmentIntensity = .50;
  const key = new THREE.DirectionalLight('#fff8eb', 3.05);
  key.position.set(-110, 140, 180);
  const fill = new THREE.DirectionalLight('#e9edf1', .55);
  fill.position.set(120, 0, 100);
  scene.add(key, fill, new THREE.HemisphereLight('#f3f1ec', '#c8b7a1', .55));

  let letterTexture: THREE.DataTexture | undefined;
  if (lettering) {
    letterTexture = new THREE.DataTexture(lettering.data, lettering.width, lettering.height);
    letterTexture.magFilter = letterTexture.minFilter = THREE.LinearFilter;
    letterTexture.generateMipmaps = false;
    letterTexture.flipY = false;
    letterTexture.needsUpdate = true;
  }
  const uniforms = {
    uMetalSize: { value: new THREE.Vector2(1, 1) },
    uMetalScale: { value: 1 },
    uMetalFootprint: { value: .5 },
    uLettering: { value: letterTexture },
    uWorkedGold: { value: new THREE.Color('#d1ad70') },
    uLetteringPatina: { value: new THREE.Color('#4a301d') },
  };
  // A gold base with a satin ground and polished high points. Fine tooling
  // changes normals and roughness rather than painting yellow into the lighting.
  const material = new THREE.MeshStandardMaterial({
    color: '#e7c478', metalness: .90, roughness: .38,
    transparent: true, depthTest: false, depthWrite: false,
  });
  const frame = kind === 'frame';
  material.customProgramCacheKey = () => `cabinet-${kind}-cast-metal-v1`;
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vMetalUv;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMetalUv=uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vMetalUv;
        uniform vec2 uMetalSize;
        uniform float uMetalScale;
        uniform float uMetalFootprint;
        uniform vec3 uWorkedGold;
        uniform vec3 uLetteringPatina;
        uniform sampler2D uLettering;
        ${frame ? frameRelief : plaqueRelief}
        float cabinetHeight(vec2 p){
          return ${frame ? 'relief(p,uMetalSize/uMetalScale)' : 'heightAt(p)'};
        }
        float cabinetTooling(vec2 p){
          float fine=1.0-smoothstep(.4,1.2,uMetalFootprint);
          return (noise(p*vec2(.055,1.6))-.5)*.018*fine
            +(noise(p*.43)-.5)*.010;
        }
      `)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 mp=vec2(vMetalUv.x,1.0-vMetalUv.y)*${frame ? 'uMetalSize/uMetalScale' : 'vec2(560,118)'};
        ${frame ? 'vec2 edge=min(mp,uMetalSize/uMetalScale-mp);if(min(edge.x,edge.y)>82.0)discard;' : ''}
        float mh=cabinetHeight(mp);
        if(mh<.015)discard;
        float me=max(.30,uMetalFootprint*.55);
        float ml=cabinetHeight(mp-vec2(me,0)),mr=cabinetHeight(mp+vec2(me,0));
        float mt=cabinetHeight(mp-vec2(0,me)),mb=cabinetHeight(mp+vec2(0,me));
        float mx=mr-ml+cabinetTooling(mp+vec2(me,0))-cabinetTooling(mp-vec2(me,0));
        float my=mb-mt+cabinetTooling(mp+vec2(0,me))-cabinetTooling(mp-vec2(0,me));
        // Layout Y points down; Three's view-space Y points up.
        vec3 cabinetNormal=normalize(vec3(-mx/(2.0*me)*.48,my/(2.0*me)*.48,1));
        float cavity=max(0.0,(ml+mr+mt+mb)*.25-mh)*.48;
        float shelter=max(0.0,cabinetHeight(mp+vec2(-1.1,-1.7))-mh-1.05)*.48;
        float workedFace=${frame ? '0.0' : 'smoothstep(12.0,17.0,-outline(mp))'};
        float letteringFace=${frame ? '0.0' : 'smoothstep(-.20,.12,letterDistance(mp))*workedFace'};
        diffuseColor.rgb=mix(diffuseColor.rgb,uWorkedGold,workedFace*.85);
        diffuseColor.rgb=mix(diffuseColor.rgb,uLetteringPatina,letteringFace);
        diffuseColor.rgb*=1.0+(noise(mp*.18)-.5)*.016;
        diffuseColor.a*=smoothstep(0.0,.48,mh);
      `)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float polish=smoothstep(1.5,5.0,mh)*(1.0-clamp(cavity,0.0,1.0));
        roughnessFactor=clamp(mix(roughnessFactor,.35,workedFace)-polish*.045
          +cavity*.07+(noise(mp*.65)-.5)*.025,.30,.61);
        // Dark, satin lettering retains its contrast when the gold catches light.
        roughnessFactor=mix(roughnessFactor,.72,letteringFace);
      `)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor=mix(metalnessFactor,.94,workedFace);
        metalnessFactor=mix(metalnessFactor,.18,letteringFace);
      `)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal=cabinetNormal;
      `)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        float cabinetAO=exp(-cavity*.48-shelter*.15);
        reflectedLight.indirectDiffuse*=cabinetAO;
        reflectedLight.indirectSpecular*=cabinetAO;
        reflectedLight.directDiffuse*=exp(-shelter*.15);
        reflectedLight.directSpecular*=exp(-shelter*.15);
      `);
  };
  const geometry = new THREE.PlaneGeometry(2, 2);
  scene.add(new THREE.Mesh(geometry, material));
  let disposed = false, available = true, request = 0;
  const canvas = renderer.domElement;
  renderer.debug.onShaderError = (gl, _program, _vertex, fragment) => {
    available = false;
    host.dataset.renderer = 'css';
    console.error('Metal rendering failed:', gl.getShaderInfoLog(fragment));
  };
  const draw = () => {
    request = 0;
    if (disposed || !available || !host.clientWidth || !host.clientHeight) return;
    const width = host.clientWidth, height = host.clientHeight;
    const ratio = Math.min(2, renderer.capabilities.maxTextureSize / Math.max(width, height));
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    const scale = frame ? parseFloat(getComputedStyle(host).getPropertyValue('--frame-scale')) || 1 : 1;
    uniforms.uMetalSize.value.set(width, height);
    uniforms.uMetalScale.value = scale;
    uniforms.uMetalFootprint.value = frame ? 1 / (ratio * scale) : 560 / (width * ratio);
    renderer.render(scene, camera);
    if (available) host.dataset.renderer = 'webgl';
  };
  const schedule = () => { cancelAnimationFrame(request); request = requestAnimationFrame(draw); };
  const lost = (event: Event) => {
    event.preventDefault(); available = false; host.dataset.renderer = 'css';
  };
  canvas.addEventListener('webglcontextlost', lost);
  host.appendChild(canvas);
  const observer = new ResizeObserver(schedule);
  observer.observe(host); schedule();
  return () => {
    disposed = true; cancelAnimationFrame(request); observer.disconnect();
    canvas.removeEventListener('webglcontextlost', lost);
    geometry.dispose(); material.dispose(); letterTexture?.dispose(); environment.dispose();
    renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
  };
}
