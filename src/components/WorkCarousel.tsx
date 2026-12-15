"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import * as THREE from "three";
import { preview, poster, type Work } from "@/lib/work";

/** A continuous film strip: geometry, not a clipped rectangle, bends across the viewport. */
export function WorkCarousel({ items, onPlay }: { items: Work[]; onPlay: (work: Work, opener: HTMLElement) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useRef(0);
  const position = useRef(0);
  const pointer = useRef<{ x: number; origin: number; last: number; time: number; velocity: number; moved: boolean } | null>(null);
  const ignoreClick = useRef(false);
  const stride = useRef(600);
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState(false);
  const reduce = useReducedMotion();
  const current = items[active % items.length];
  const go = (direction: number) => { target.current = Math.round(target.current) + direction; };

  useEffect(() => {
    if (!canvas.current || !host.current) return;
    const hostElement = host.current;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: canvas.current, alpha: true, antialias: true }); }
    catch { setFailed(true); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    camera.position.z = 10;
    let width = 1, height = 1, cardWidth = 1;
    let disposed = false, lastActive = -1, tickerActive = false;
    const loader = new THREE.TextureLoader();
    // Repeated slots make the two-project filter loop as smoothly as the full collection.
    const slots = Array.from({ length: 5 }, (_, index) => {
      const geometry = new THREE.PlaneGeometry(1, 1, 48, 24);
      const material = new THREE.ShaderMaterial({
        transparent: true,
        uniforms: { map: { value: null }, offset: { value: 0 }, viewport: { value: 1 }, card: { value: new THREE.Vector2(1, 1) }, imageAspect: { value: 1 }, speed: { value: 0 } },
        vertexShader: `varying vec2 vUv; varying float vEdge;
          uniform float offset; uniform float viewport; uniform vec2 card; uniform float speed;
          void main(){ vUv=uv; vec3 p=position; p.xy*=card;
            float x=p.x+offset; float bend=pow(x/(viewport*.5),2.0);
            p.y*=1.0+.22*bend;
            p.y+=sin(uv.x*3.14159)*speed*8.0;
            p.x=x; vEdge=abs(x)/(viewport*.5);
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }`,
        fragmentShader: `varying vec2 vUv; varying float vEdge; uniform sampler2D map; uniform vec2 card; uniform float imageAspect; uniform float speed;
          void main(){
            vec2 q=abs(vUv-.5)-(.5-vec2(.009,.013));
            float d=length(max(q,0.0))+min(max(q.x,q.y),0.0)-.009;
            float alpha=1.0-smoothstep(-.002,.002,d); if(alpha<.01) discard;
            float a=card.x/card.y; vec2 uv=vUv;
            if(imageAspect>a) uv.x=(uv.x-.5)*a/imageAspect+.5; else uv.y=(uv.y-.5)*imageAspect/a+.5;
            float blur=max(0.,vEdge-.55)*.0015+abs(speed)*.0003;
            vec3 color=texture2D(map,uv).rgb*.5;
            color+=texture2D(map,uv+vec2(blur,0)).rgb*.25;
            color+=texture2D(map,uv-vec2(blur,0)).rgb*.25;
            gl_FragColor=vec4(color,alpha); }`,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false;
      scene.add(mesh);
      return { mesh, material, geometry, logical: -9999, video: null as HTMLVideoElement | null, texture: null as THREE.Texture | null, index };
    });
    const resize = () => {
      if (disposed) return;
      const box = hostElement.getBoundingClientRect(); width = box.width; height = box.height;
      renderer.setSize(width, height, false);
      camera.left=-width/2; camera.right=width/2; camera.top=height/2; camera.bottom=-height/2; camera.updateProjectionMatrix();
      cardWidth=width*(width<768?.82:.585); stride.current=cardWidth+width*.033;
      slots.forEach(({material}) => { material.uniforms.viewport.value=width; material.uniforms.card.value.set(cardWidth,height*.84); });
    };
    const observer = new ResizeObserver(resize); observer.observe(hostElement); resize();
    let inView = false;
    const load = (slot: typeof slots[number], logical: number) => {
      if (slot.logical === logical) return;
      slot.logical=logical; slot.video?.pause(); if(slot.video){slot.video.removeAttribute("src");slot.video.load();} slot.texture?.dispose();
      const work=items[((logical%items.length)+items.length)%items.length];
      slot.material.uniforms.imageAspect.value=work.width/work.height;
      slot.video=null;
      if(reduce){
        slot.texture=loader.load(poster(work), (texture) => { if(disposed) texture.dispose(); });
      } else {
        const video=document.createElement("video"); video.src=preview(work); video.muted=true; video.loop=true; video.playsInline=true; video.preload="auto";
        slot.video=video; slot.texture=new THREE.VideoTexture(video); video.play().catch(()=>{});
      }
      slot.material.uniforms.map.value=slot.texture;
    };
    const tick = (_time: number, deltaTime: number) => {
      const dt=Math.min(deltaTime/1000,.05);
      const old=position.current;
      position.current=reduce?target.current:THREE.MathUtils.damp(position.current,target.current,pointer.current?22:9,dt);
      const speed=(position.current-old)/Math.max(dt,.001);
      const nearest=Math.round(position.current);
      const index=((nearest%items.length)+items.length)%items.length;
      if(index!==lastActive){lastActive=index;setActive(index);}
      slots.forEach((slot) => {
        const logical=nearest+(((slot.index-nearest+2)%5)+5)%5-2;
        const offset=(logical-position.current)*stride.current;
        slot.mesh.visible=Math.abs(offset)<width/2+cardWidth;
        if(slot.mesh.visible){load(slot,logical);slot.material.uniforms.offset.value=offset;slot.material.uniforms.speed.value=reduce?0:Math.max(-2,Math.min(2,speed));}
        if(slot.video){if(inView&&slot.mesh.visible&&slot.video.paused)slot.video.play().catch(()=>{});else if(!inView||!slot.mesh.visible)slot.video.pause();}
      });
      if(inView)renderer.render(scene,camera);
      // GSAP's shared ticker keeps the carousel on the same clock as the rest of the site.
    };
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView && !tickerActive) { tickerActive = true; gsap.ticker.add(tick); }
      else if (!inView && tickerActive) { tickerActive = false; gsap.ticker.remove(tick); }
    });
    visibility.observe(hostElement);
    return () => { disposed=true; if (tickerActive) gsap.ticker.remove(tick);observer.disconnect();visibility.disconnect();slots.forEach(s=>{s.video?.pause();if(s.video){s.video.removeAttribute("src");s.video.load();}s.texture?.dispose();s.geometry.dispose();s.material.dispose();});renderer.dispose(); };
  }, [items, reduce]);

  return <div role="region" aria-roledescription="carousel" aria-label="Project films" className="relative flex h-full min-h-0 flex-col">
    <div ref={host} className="relative -mx-5 min-h-0 flex-1 touch-pan-y overflow-hidden cursor-grab active:cursor-grabbing md:-mx-8"
      onPointerDown={e=>{if(e.button!==0)return;ignoreClick.current=false;pointer.current={x:e.clientX,origin:target.current,last:e.clientX,time:performance.now(),velocity:0,moved:false};}}
      onPointerMove={e=>{const p=pointer.current;if(!p)return;const now=performance.now();p.velocity=(e.clientX-p.last)/Math.max(now-p.time,1);p.last=e.clientX;p.time=now;if(Math.abs(e.clientX-p.x)>5){p.moved=true;ignoreClick.current=true;e.currentTarget.setPointerCapture(e.pointerId);}target.current=p.origin-(e.clientX-p.x)/stride.current;}}
      onPointerUp={()=>{const p=pointer.current;if(!p)return;if(p.moved)target.current=Math.round(target.current-p.velocity*.22);pointer.current=null;}}
      onPointerCancel={()=>{pointer.current=null;target.current=Math.round(target.current);}}
      onWheel={e=>{const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.shiftKey?e.deltaY:0;if(delta)target.current+=delta/stride.current;}}
      onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();go(e.key==="ArrowRight"?1:-1);}}}>
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      {failed && <img src={poster(current)} alt="" className="absolute inset-0 size-full object-contain" />}
      <button type="button" aria-label={`Play ${current.client}: ${current.tag}`} onClick={e=>{if(!ignoreClick.current)onPlay(current,e.currentTarget);}} className="group absolute left-1/2 top-[8%] h-[84%] w-[82%] -translate-x-1/2 cursor-grab md:w-[58.5%] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt">
        <span className="absolute bottom-8 left-1/2 -translate-x-1/2 rounded-full bg-bone px-5 py-2 font-display text-lg uppercase text-cobalt opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">Play film ↗</span>
      </button>
    </div>
    <div className="mt-4 flex shrink-0 items-center justify-between gap-3">
      <div aria-live="polite" aria-atomic="true"><h3 className="font-display text-2xl font-medium uppercase">{current.client}</h3><p className="font-mono text-xs uppercase opacity-70">{current.tag}</p></div>
      <p className="hidden font-mono text-[11px] uppercase tracking-wider opacity-60 md:block">Drag to explore · Click to play</p>
      <div className="flex items-center gap-4"><span className="font-mono text-xs">{String(active+1).padStart(2,"0")} / {String(items.length).padStart(2,"0")}</span>
        <button type="button" aria-label="Previous project" onClick={()=>go(-1)} className="grid size-11 place-items-center rounded-full border border-cobalt/30 hover:bg-cobalt hover:text-bone">←</button>
        <button type="button" aria-label="Next project" onClick={()=>go(1)} className="grid size-11 place-items-center rounded-full border border-cobalt/30 hover:bg-cobalt hover:text-bone">→</button>
      </div>
    </div>
  </div>;
}
