"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type * as Three from "three";
import type { ScalarSignal } from "@/lib/ScalarSignal";

/** WebGL hands: the delivered gesture is scrubbed only during contact activation. */
export function ContactHands({ variant = "both", activation, children }: {
  variant?: "both" | "ily"; activation?: ScalarSignal; children?: ReactNode;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!host.current) return;
    const element: HTMLDivElement = host.current;
    let disposed = false;
    let started = false;
    let cleanup = () => {};
    const observer = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting || started) return;
      started = true;
      void start().catch(error => { cleanup(); console.warn("Hand scene unavailable; using still artwork.", error); });
    }, { rootMargin: "200px" });
    observer.observe(element);

    async function start() {
      const [THREE, { GLTFLoader }] = await Promise.all([import("three"), import("three/examples/jsm/loaders/GLTFLoader.js")]);
      if (disposed) return;
      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NoToneMapping;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.setClearColor(0, 0);
      renderer.domElement.style.cssText = "width:100%;height:100%;display:block";
      element.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      scene.add(variant === "both" ? new THREE.HemisphereLight(0x9a9aa0, 0x2a2a2e, .9) : new THREE.HemisphereLight(0xd8cfc8, 0x141210, .836));
      let camera = new THREE.PerspectiveCamera(35, 1, .01, 100);
      let mixer: Three.AnimationMixer | undefined;
      let action: Three.AnimationAction | undefined;
      let model: Three.Group | undefined;
      let unsubscribe = () => {};
      const resize = () => {
        const { width, height } = element.getBoundingClientRect();
        if (!width || !height) return;
        camera.aspect = width / height;
        camera.clearViewOffset();
        if (variant === "both") {
          // Composition is framed on the right 80% of the canvas; the canvas spans the full width
          // so the left arm bleeds off the screen edge instead of being cut at the frame.
          const frameW = width * .8;
          camera.aspect = frameW / height;
          // Keep the horizontal field of view stable without stretching the anatomy.
          camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(0.3008218656 / 2) * (1200 / 1023) / camera.aspect));
          camera.setViewOffset(frameW, height, -width * .06, -height * .04, width, height);
        }
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
        if (model) renderer.render(scene, camera);
      };
      const ro = new ResizeObserver(resize);
      ro.observe(element);
      const disposeModel = (root: Three.Object3D) => {
        const textures = new Set<Three.Texture>();
        root.traverse(object => {
          if (object instanceof THREE.Mesh) {
            object.geometry.dispose();
            for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
              for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
              material.dispose();
            }
          }
          if (object instanceof THREE.SpotLight || object instanceof THREE.PointLight || object instanceof THREE.DirectionalLight) object.shadow.dispose();
        });
        textures.forEach(texture => texture.dispose());
      };
      cleanup = () => {
        ro.disconnect(); unsubscribe();
        mixer?.stopAllAction(); if (model) { mixer?.uncacheRoot(model); disposeModel(model); }
        renderer.dispose(); renderer.domElement.remove();
      };
      resize();
      const gltf = await new GLTFLoader().loadAsync(`/models/hands/${variant === "both" ? "both-hands" : "ily-hand"}.glb`);
      if (disposed) { disposeModel(gltf.scene); return; }
      model = gltf.scene;
      scene.add(model); model.updateMatrixWorld(true);
      model.traverse(object => {
        if (object instanceof THREE.Mesh) { object.frustumCulled = false; object.castShadow = object.receiveShadow = true; }
        if (object instanceof THREE.SpotLight || object instanceof THREE.PointLight || object instanceof THREE.DirectionalLight) {
          if (variant === "ily") object.intensity *= object instanceof THREE.DirectionalLight ? 0 : .1;
          if (object instanceof THREE.SpotLight) object.penumbra = 1;
          object.castShadow = true; object.shadow.mapSize.set(1024, 1024);
          object.shadow.bias = -.0004; object.shadow.normalBias = .004;
          object.shadow.camera.near = .02; object.shadow.camera.far = 4;
        }
      });
      const deliveredCamera = gltf.cameras.find(c => c instanceof THREE.PerspectiveCamera);
      if (deliveredCamera instanceof THREE.PerspectiveCamera) camera = deliveredCamera;
      // Match the original PNG composition: upper-left reach and lower-right reply.
      // Keep the delivered diagonal camera angle and the reduced model size.
      if (variant === "both") {
        camera.zoom = .9;
        // Orbit the delivered camera to a lower, side-on view (Creation of Adam profile) with a longer lens.
        const cam = { tilt: .12, yaw: 0, roll: -.52, lens: 5 }; // lens: camera distance multiplier, zoom compensates
        const focus = new THREE.Vector3();
        let boneCount = 0;
        model.traverse(n => { if (n instanceof THREE.Bone) { focus.add(n.getWorldPosition(new THREE.Vector3())); boneCount++; } });
        focus.divideScalar(Math.max(1, boneCount));
        scene.attach(camera); // work in world space; the delivered camera sits under a glTF node
        // Pivot on the view axis at the hands' depth, so the lens change keeps the composition centred.
        const forward = camera.getWorldDirection(new THREE.Vector3());
        const depth = focus.clone().sub(camera.position).dot(forward);
        focus.copy(camera.position).addScaledVector(forward, depth);
        const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
        const orbit = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), cam.yaw)
          .multiply(new THREE.Quaternion().setFromAxisAngle(right, cam.tilt));
        const offset = camera.position.clone().sub(focus).applyQuaternion(orbit).multiplyScalar(cam.lens);
        camera.position.copy(focus).add(offset);
        camera.quaternion.premultiply(orbit);
        camera.zoom = .9 * cam.lens;
        camera.far = Math.max(camera.far, offset.length() * 4); // the pulled-back camera must still reach the hands
        camera.rotateZ(cam.roll);
        camera.updateMatrixWorld(true);
      }
      mixer = new THREE.AnimationMixer(model);
      const clip = gltf.animations.find(clip => clip.name === "relaxed_to_creation") ?? gltf.animations[0];
      if (clip) {
        action = mixer.clipAction(clip);
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
        action.play();
        action.paused = true;
        const showPose = (progress: number) => {
          action!.time = Math.max(0, Math.min(1, progress)) * clip.duration;
          mixer!.update(0);
          model!.updateMatrixWorld(true);
          renderer.render(scene, camera);
        };
        showPose(variant === "both" ? activation?.get() ?? 0 : 1);
        if (variant === "both" && activation) unsubscribe = activation.on("change", showPose);
      }
      resize(); renderer.render(scene, camera); setReady(true);
    }
    return () => { disposed = true; observer.disconnect(); cleanup(); };
  }, [variant, activation]);
  return <div ref={host} aria-hidden="true" className={`pointer-events-none absolute ${variant === "both" ? "inset-0" : "inset-0"}`} data-hand-scene={variant} data-ready={ready}>
    {!ready && children}
  </div>;
}
