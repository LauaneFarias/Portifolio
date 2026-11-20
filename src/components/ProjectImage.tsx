"use client";

import Image from "next/image";
import { useRef } from "react";
import { useInView } from "framer-motion";
import sizes from "@/lib/projectMediaSizes.json";

/** Preserve intrinsic geometry before requesting large animated gallery assets. */
export function ProjectImage({ src, alt, className, fullWidth = false }: {
  src: string; alt: string; className: string; fullWidth?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(ref, { margin: "300px 0px", once: true });
  const dimensions = (sizes as Record<string, { width: number; height: number }>)[src] || { width: 1600, height: 900 };
  return <div ref={ref} style={{ aspectRatio: dimensions.width / dimensions.height }}>
    {near && <Image src={src} alt={alt} {...dimensions} unoptimized={src.includes(".gif")}
      loading="eager" decoding="async" sizes={fullWidth ? "100vw" : "(max-width: 767px) 100vw, 50vw"} className={className} />}
  </div>;
}
