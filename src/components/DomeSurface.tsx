"use client";

import { Canvas, useFrame, useLoader, useThree, type ThreeEvent } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import type { MotionValue } from "framer-motion";
import * as THREE from "three";
import { poster, heroLoop, type Work } from "@/lib/work";

const wrap = (n: number, span: number) => ((n + span / 2) % span + span) % span - span / 2;
const vertexShader = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const fragmentShader = `
uniform sampler2D imageMap;
uniform sampler2D labelMap;
uniform float imageAspect;
uniform float cardAspect;
uniform float hovered;
uniform vec2 spotlight;
uniform vec2 resolution;
varying vec2 vUv;
void main() {
  vec2 q = abs(vUv - .5) - vec2(.5 - .035);
  float edge = length(max(q, 0.0)) + min(max(q.x,q.y), 0.0) - .035;
  float alpha = 1.0 - smoothstep(-.002, .001, edge);
  if (alpha < .01) discard;
  vec2 cover = vec2(min(cardAspect / imageAspect, 1.0), min(imageAspect / cardAspect, 1.0));
  vec3 photo = texture2D(imageMap, (vUv - .5) * cover + .5).rgb;
  // One screen-space light spans every tile and follows the pointer smoothly.
  vec2 lightDistance = (gl_FragCoord.xy / resolution - spotlight) * vec2(resolution.x / resolution.y, 1.0);
  float beam = exp(-dot(lightDistance, lightDistance) / .13);
  float illumination = .16 + .94 * beam;
  photo *= illumination * (1.0 - .22 * (1.0 - smoothstep(0.0, .35, vUv.y)));
  vec4 label = texture2D(labelMap, vUv);
  vec3 ink = mix(label.rgb, vec3(1.0, .85, .06), hovered * .65) * (.3 + .7 * beam);
  gl_FragColor = vec4(mix(photo, ink, label.a), alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

type Props = {
  tiles: Work[]; columns: number; rows: number; width: number; height: number;
  x: MotionValue<number>; y: MotionValue<number>; dragging: { current: boolean };
  spotlight: { current: { x: number; y: number } };
  onOpen: (work: Work) => void; onReady: () => void;
};

function makeLabel(work: Work) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.font = "500 43px Arial";
  ctx.fillText(work.client, 52, 939);
  ctx.font = "28px Arial";
  ctx.textAlign = "right";
  ctx.fillText(work.tag, 972, 939, 540);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function Tile({ work, index, maps, labels, ...props }: Props & { work: Work; index: number; maps: Map<string, THREE.Texture>; labels: Map<string, THREE.Texture> }) {
  const mesh = useRef<THREE.Mesh>(null);
  const geometry = useMemo(() => new THREE.PlaneGeometry(1, 1, 24, 24), []);
  const { size, gl } = useThree();
  const video = useRef<HTMLVideoElement | null>(null);
  const videoTexture = useRef<THREE.VideoTexture | null>(null);
  const hovering = useRef(false);
  const map = maps.get(work.slug)!;
  const material = useMemo(() => new THREE.ShaderMaterial({
    vertexShader, fragmentShader, transparent: true, side: THREE.DoubleSide,
    uniforms: { imageMap: { value: map }, labelMap: { value: labels.get(work.slug) }, imageAspect: { value: work.width / work.height }, cardAspect: { value: 1 }, hovered: { value: 0 }, spotlight: { value: new THREE.Vector2(.5, .5) }, resolution: { value: new THREE.Vector2(1, 1) } },
  }), [map, labels, work]);
  useEffect(() => () => {
    geometry.dispose(); material.dispose(); video.current?.pause();
    if (video.current) { video.current.removeAttribute("src"); video.current.load(); }
    videoTexture.current?.dispose();
  }, [geometry, material]);
  const last = useRef({ x: props.x.get(), y: props.y.get(), speedX: 0, speedY: 0 });
  useFrame((_, delta) => {
    const { width, height, columns, rows, x, y } = props;
    const px = x.get(), py = y.get();
    const rate = 1 - Math.exp(-delta * 10);
    const light = material.uniforms.spotlight.value as THREE.Vector2;
    light.x += (props.spotlight.current.x - light.x) * rate;
    light.y += (props.spotlight.current.y - light.y) * rate;
    material.uniforms.resolution.value.set(size.width * gl.getPixelRatio(), size.height * gl.getPixelRatio());
    const speedX = Math.max(-25, Math.min(25, (px - last.current.x) / Math.max(delta * 60, .1)));
    const speedY = Math.max(-25, Math.min(25, (py - last.current.y) / Math.max(delta * 60, .1)));
    last.current.speedX += (speedX - last.current.speedX) * rate;
    last.current.speedY += (speedY - last.current.speedY) * rate;
    last.current.x = px; last.current.y = py;
    const cx = wrap(px + (index % columns - 2) * width, columns * width);
    const cy = wrap(-py + (Math.floor(index / columns) - 2) * height, rows * height);
    const radius = Math.max(size.width, size.height) * 2.0;
    const gap = Math.max(16, width * .075);
    const w = width - gap, h = height - gap;
    material.uniforms.cardAspect.value = w / h;
    material.uniforms.hovered.value += ((hovering.current ? 1 : 0) - material.uniforms.hovered.value) * rate;
    const positions = geometry.attributes.position;
    const uvs = geometry.attributes.uv;
    for (let i = 0; i < positions.count; i++) {
      const lx = (uvs.getX(i) - .5) * w;
      const ly = (uvs.getY(i) - .5) * h;
      // Deform every vertex, not just the center: the photo and all four edges
      // belong to one inward-curving surface (edges nearer than the center). Velocity adds the reference's soft flex.
      const ax = (cx + lx + last.current.speedX * Math.pow(ly / h, 2) * 1.5) / radius;
      const ay = (cy + ly - last.current.speedY * Math.pow(lx / w, 2) * 1.5) / radius;
      positions.setXYZ(i, radius * Math.sin(ax) * Math.cos(ay), radius * Math.sin(ay), radius * (1 - Math.cos(ax) * Math.cos(ay)));
    }
    positions.needsUpdate = true;
    geometry.computeBoundingSphere();
    if (video.current && videoTexture.current && video.current.readyState >= 2 && hovering.current) {
      material.uniforms.imageMap.value = videoTexture.current;
      material.uniforms.imageAspect.value = video.current.videoWidth / video.current.videoHeight;
    }
  });
  function hover(active: boolean) {
    hovering.current = active;
    if (active) {
      if (!video.current) {
        const el = document.createElement("video");
        el.src = heroLoop(work); el.muted = true; el.loop = true; el.playsInline = true;
        video.current = el;
        videoTexture.current = new THREE.VideoTexture(el);
        videoTexture.current.colorSpace = THREE.SRGBColorSpace;
      }
      void video.current.play().catch(() => {});
    } else {
      video.current?.pause();
      material.uniforms.imageMap.value = map;
      material.uniforms.imageAspect.value = work.width / work.height;
    }
  }
  function open(event: ThreeEvent<MouseEvent>) {
    if (props.dragging.current || event.delta > 6) return;
    event.stopPropagation();
    if (event.nativeEvent.metaKey || event.nativeEvent.ctrlKey || event.nativeEvent.shiftKey) {
      window.open(`/work/${work.slug}`, "_blank", "noopener");
      return;
    }
    props.onOpen(work);
  }
  return <mesh ref={mesh} geometry={geometry} material={material} frustumCulled={false}
    onPointerOver={event => { event.stopPropagation(); if (!props.dragging.current) hover(true); }}
    onPointerOut={() => hover(false)} onClick={open} />;
}

function Scene(props: Props) {
  const unique = useMemo(() => Array.from(new Map(props.tiles.map(work => [work.slug, work])).values()), [props.tiles]);
  const textures = useLoader(THREE.TextureLoader, unique.map(poster));
  const maps = useMemo(() => new Map(unique.map((work, i) => {
    textures[i].colorSpace = THREE.SRGBColorSpace;
    return [work.slug, textures[i]];
  })), [textures, unique]);
  const labels = useMemo(() => new Map(unique.map(work => [work.slug, makeLabel(work)])), [unique]);
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.z = size.height / (2 * Math.tan(THREE.MathUtils.degToRad(45) / 2));
    cam.aspect = size.width / size.height;
    cam.updateProjectionMatrix();
  }, [camera, size]);
  useEffect(() => { props.onReady(); }, [props.onReady]);
  useEffect(() => () => { labels.forEach(texture => texture.dispose()); }, [labels]);
  return <>{props.tiles.map((work, index) => <Tile key={index} {...props} work={work} index={index} maps={maps} labels={labels} />)}</>;
}

export default function DomeSurface(props: Props) {
  return <Canvas dpr={[1, 1.5]} camera={{ fov: 45, near: 1, far: 10000 }} gl={{ antialias: true, alpha: true }}>
    <Suspense fallback={null}><Scene {...props} /></Suspense>
  </Canvas>;
}
