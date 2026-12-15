"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Suspense, useMemo, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { ScalarSignal } from "@/lib/ScalarSignal";
import { Bone, MeshPhysicalMaterial, Quaternion, SkinnedMesh, Vector3 } from "three";
import { smoothSkin } from "@/lib/smoothSkin";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

// WRAD ARMS by wriks, CC0. Keep the original skin weights and animate the actual bones.
function Arms({ progress, popup, reduced }: { progress: ScalarSignal; popup: boolean; reduced: boolean }) {
  const { scene } = useGLTF("/models/wrad-arms/arms.glb");
  const rig = useMemo(() => {
    const model = clone(scene);
    const material = new MeshPhysicalMaterial({ color: "#d46a36", roughness: 0.54, metalness: 0, clearcoat: 0.08, clearcoatRoughness: 0.65 });
    // Fine procedural pores perturb lighting rather than painting visible noise onto the skin.
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSkinPosition;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSkinPosition = position;");
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>
        varying vec3 vSkinPosition;
        float skinNoise(vec3 p) { return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
      `).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        float pores = skinNoise(floor(vSkinPosition * 190.0));
        normal = normalize(normal + (pores - 0.5) * 0.075);
      `).replace("#include <color_fragment>", `#include <color_fragment>
        diffuseColor.rgb *= 0.97 + 0.06 * skinNoise(floor(vSkinPosition * 24.0));
      `);
    };
    model.traverse((o) => {
      if (o instanceof SkinnedMesh) { o.material = material; o.frustumCulled = false; o.geometry = smoothSkin(o.geometry); }
    });
    const bones: Record<string, Bone> = {};
    model.traverse((o) => { if (o instanceof Bone) bones[o.name] = o; });
    const root = bones.root;
    root.position.set(0, 0, 0); root.quaternion.identity();
    // Blender names are sanitized by GLTFLoader (dots become underscores).
    const bone = (name: string) => bones[name] ?? bones[name.replaceAll(".", "_")] ?? bones[name.replaceAll(".", "")];
    for (const side of ["r", "l"]) {
      const sign = side === "r" ? 1 : -1;
      const shoulder = bone(`shoulder.${side}`);
      shoulder.position.set(-sign * 9.1, 0, 0);
      shoulder.quaternion.setFromAxisAngle(new Vector3(0, 0, 1), -sign * Math.PI / 2);
      shoulder.quaternion.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), sign * Math.PI / 2));
      if (popup) shoulder.quaternion.setFromAxisAngle(new Vector3(0,1,0), sign * Math.PI / 2);
      bone(`bicep.${side}`).quaternion.identity();
      bone(`forearm.${side}`).quaternion.identity();
      for (const finger of ["index", "middle", "ring", "pinky", "thumb"]) {
        for (let joint = 1; joint <= 3; joint++) {
          const b = bone(`finger_${finger}${joint}.${side}`);
          if (finger !== "thumb") b.rotation.set(popup ? 0.12 : finger === "index" ? 0.04 : 0.42 + joint * 0.12, 0, 0);
        }
      }
    }
    return { model, bone, material };
  }, [scene, popup]);
  useEffect(() => () => {
    rig.material.dispose();
    rig.model.traverse(o => { if (o instanceof SkinnedMesh) o.geometry.dispose(); });
  }, [rig]);
  useFrame(({ clock, viewport, size }, delta) => {
    const h = progress.get();
    for (const side of ["r", "l"]) {
      const sign = side === "r" ? 1 : -1;
      const shoulder = rig.bone(`shoulder.${side}`);
      const cardScale = Math.min(1.35, (size.width - 40) / 820, (size.height - 64) / 640);
      const cardEdge = viewport.width * (323.5 * cardScale + 20) / size.width;
      const target = popup ? -sign * cardEdge : -sign * (9.1 - h * 0.37);
      shoulder.position.x += (target - shoulder.position.x) * Math.min(1, delta * 8);
      shoulder.position.y = (popup ? -8 : side === "r" ? 0.04 + h * 0.22 : 0.06 - h * 0.1) + (reduced ? 0 : Math.sin(clock.elapsedTime * 0.8) * 0.025);
      rig.bone(`wrist.${side}`).rotation.x = (side === "r" ? 0.16 : -0.06) * (1 - h * 0.55);
    }
    rig.model.rotation.z = 0;
  });
  return <primitive object={rig.model} />;
}

export default function ContactArms({ progress, popup = false }: { progress: ScalarSignal; popup?: boolean }) {
  const reduced = !!useReducedMotion();
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    if (container.current) observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  return <div ref={container} aria-hidden className="pointer-events-none absolute inset-0">
    <Canvas frameloop={visible ? "always" : "never"} camera={{ position: [0, 0, popup ? 16 : 10], fov: 32 }} dpr={[1, 1.5]} gl={{ alpha: true, antialias: true }}>
      <ambientLight intensity={0.65} color="#ffddc3" />
      <directionalLight position={[-3, 6, 9]} intensity={3.2} color="#fff0de" />
      <directionalLight position={[4, -2, -5]} intensity={4} color="#ff5325" />
      <directionalLight position={[0, 4, -3]} intensity={2} color="#ffc399" />
      <Suspense fallback={null}><Arms progress={progress} popup={popup} reduced={reduced} /></Suspense>
    </Canvas>
  </div>;
}
