"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useMemo, useRef } from "react";
import { ExtrudeGeometry, Shape, type Mesh } from "three";

// The original logo outline, extruded as one continuous solid.
const outline = [
  [65, 11.2021], [57.1709, 13.8027], [57.1709, 54.4668],
  [45.582, 66.0547], [45.582, 17.6543], [37.8564, 20.2207],
  [37.8564, 73.0088], [32.5, 79.1885], [27.1436, 73.0088],
  [27.1436, 20.2207], [19.418, 17.6543], [19.418, 66.0547],
  [7.8291, 54.4668], [7.8291, 13.8027], [0, 11.2021],
  [0.103516, 0], [32.5, 10.7988], [64.8965, 0],
];

function Mark({ reduced }: { reduced: boolean }) {
  const mesh = useRef<Mesh>(null);
  const geometry = useMemo(() => {
    const shape = new Shape();
    outline.forEach(([x, y], i) => {
      const px = (x - 32.5) / 25;
      const py = (39.59425 - y) / 25;
      if (i === 0) shape.moveTo(px, py);
      else shape.lineTo(px, py);
    });
    shape.closePath();
    const solid = new ExtrudeGeometry(shape, {
      depth: 0.32,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.018,
      bevelThickness: 0.018,
      curveSegments: 1,
    });
    solid.center();
    return solid;
  }, []);

  useFrame(({ clock, pointer }, delta) => {
    if (!mesh.current || reduced) return;
    const t = clock.getElapsedTime();
    const ease = 1 - Math.exp(-delta * 4);
    mesh.current.rotation.y += (Math.sin(t * 1.1) * 0.42 + pointer.x * 0.18 - mesh.current.rotation.y) * ease;
    mesh.current.rotation.x += (-0.1 + Math.sin(t * 0.7) * 0.09 - pointer.y * 0.12 - mesh.current.rotation.x) * ease;
  });

  return (
    <mesh ref={mesh} geometry={geometry} rotation={[-0.1, 0.28, 0]}>
      <meshStandardMaterial color="#f5f3ec" metalness={0.18} roughness={0.3} />
    </mesh>
  );
}

export default function Logo3D() {
  const reduced = useReducedMotion();
  return (
    <Canvas
      camera={{ position: [0, 0, 6], fov: 38 }}
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
      fallback={<img src="/v1/mark-white.svg" alt="" className="size-full" />}
    >
      <ambientLight intensity={1.3} />
      <directionalLight position={[-3, 4, 5]} intensity={3} />
      <directionalLight position={[4, 0, -2]} intensity={2} color="#7697ff" />
      <Mark reduced={!!reduced} />
    </Canvas>
  );
}
