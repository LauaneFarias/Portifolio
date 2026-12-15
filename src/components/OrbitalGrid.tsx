"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/** Low contrast orbit lines that add motion without obscuring the section grid. */
export function OrbitalGrid() {
  const root = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  useGSAP(() => {
    if (!root.current || reduce) return;
    const orbits = root.current.querySelectorAll<SVGGElement>("[data-orbit]");
    orbits.forEach((orbit, index) => gsap.to(orbit, {
      rotation: index % 2 ? -360 : 360,
      transformOrigin: "50% 50%",
      duration: 48 + index * 18,
      repeat: -1,
      ease: "none",
    }));
    gsap.to(root.current, { opacity: .3, duration: 2.8, yoyo: true, repeat: -1, ease: "sine.inOut" });
  }, { scope: root, dependencies: [reduce], revertOnUpdate: true });

  return <div ref={root} aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden opacity-20">
    <svg className="absolute inset-0 size-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" fill="none">
      <g data-orbit>
        <ellipse cx="800" cy="450" rx="560" ry="175" stroke="#F2F0ED" strokeOpacity=".42" />
        <circle cx="1360" cy="450" r="5" fill="#3D5BFF" />
      </g>
      <g data-orbit>
        <ellipse cx="800" cy="450" rx="390" ry="285" stroke="#F2F0ED" strokeOpacity=".32" transform="rotate(-34 800 450)" />
        <circle cx="1190" cy="450" r="3.5" fill="#F2F0ED" />
      </g>
      <g data-orbit>
        <ellipse cx="800" cy="450" rx="670" ry="330" stroke="#3D5BFF" strokeOpacity=".28" transform="rotate(21 800 450)" />
        <circle cx="1470" cy="450" r="3" fill="#3D5BFF" />
      </g>
    </svg>
  </div>;
}
