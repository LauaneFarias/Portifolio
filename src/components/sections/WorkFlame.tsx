"use client";

import { useEffect, useRef } from "react";
import { Color, Mesh, OrthographicCamera, PlaneGeometry, ShaderMaterial, WebGLRenderer } from "three";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import styles from "./Work.module.css";

const fragmentShader = `
  uniform float time, aspect;
  uniform vec3 paper;
  varying vec2 vUv;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  void main() {
    float h = vUv.y;
    float x = vUv.x * aspect;
    // Advect the fine ripples faster than the broad, curling plumes.
    vec2 flow = vec2(x * 2.7, h * 1.9 - time * .55);
    float drift = noise(flow + 8.3) - .5;
    float curl = noise(flow * 2.1 + vec2(drift, -time * .4)) - .5;
    vec2 p = vec2(x * 6.0 + (drift * 3.2 + curl * 1.6) * h, h * 2.3 - time);
    float flame = .56 * noise(p) + .27 * noise(p * 2.1 + curl)
                + .12 * noise(p * 4.4 - time * .35) + .05 * noise(p * 9.2);
    float field = flame + drift * .21 - h * .92 - .135;
    float body = smoothstep(-.045, .09, field);
    float haze = smoothstep(-.27, .04, field);
    float alpha = mix(haze, body, .76) * (1.0 - smoothstep(.68, 1.0, h));
    alpha = mix(1.0, alpha, smoothstep(.035, .25, h));
    float rim = exp(-abs(field) * 22.0) * smoothstep(.08, .32, h);
    gl_FragColor = vec4(mix(paper, vec3(1.0), rim * .72), alpha);
  }
`;

export function WorkFlame() {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || reduce) return;
    const context = canvas.getContext("webgl2", { alpha: true, depth: false });
    if (!context) return;

    const renderer = new WebGLRenderer({ canvas, context, alpha: true });
    const camera = new OrthographicCamera();
    const uniforms = {
      time: { value: 0 },
      aspect: { value: 1 },
      paper: { value: new Color(getComputedStyle(canvas).color).convertLinearToSRGB() },
    };
    const plane = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
      uniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0., 1.);
        }
      `,
      fragmentShader,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }));
    plane.frustumCulled = false;
    let frame = 0;
    let visible = false;
    let last = 0;
    function draw(now: number) {
      if (now - last >= 1000 / 30) {
        uniforms.time.value += Math.min(now - last, 64) * .0007;
        last = now;
        renderer.render(plane, camera);
      }
      frame = requestAnimationFrame(draw);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden) {
        last = 0;
        frame = requestAnimationFrame(draw);
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, { rootMargin: "80px" });
    const resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (!width || !height) return;
      uniforms.aspect.value = width / height;
      renderer.setSize(width, height, false);
    });
    resize.observe(canvas);
    observer.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener("visibilitychange", sync);
      plane.geometry.dispose();
      plane.material.dispose();
      renderer.dispose();
    };
  }, [reduce]);

  if (reduce) return null;
  return <div aria-hidden className={styles.flame}>
      <canvas ref={ref} className="block size-full" />
      <div className="noise-grain absolute inset-0 [mask-image:linear-gradient(to_top,black,transparent_55%)]" />
  </div>;
}
