"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import sizes from "@/lib/projectMediaSizes.json";

/** Preserve intrinsic geometry before requesting large animated gallery assets. */
export function ProjectImage({ src, alt, className, fullWidth = false }: {
  src: string; alt: string; className: string; fullWidth?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setNear(true); observer.disconnect(); } }, { rootMargin: "300px 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const dimensions = (sizes as Record<string, { width: number; height: number }>)[src] || { width: 1600, height: 900 };
  return <div ref={ref} style={{ aspectRatio: dimensions.width / dimensions.height }}>
    {near && src.endsWith(".mp4")
      ? <video src={src} muted loop autoPlay playsInline preload="metadata" aria-label={alt} className={className} />
      : near && <Image src={src} alt={alt} {...dimensions} unoptimized={src.includes(".gif")}
      loading="eager" decoding="async" sizes={fullWidth ? "100vw" : "(max-width: 767px) 100vw, 50vw"} className={className} />}
  </div>;
}
