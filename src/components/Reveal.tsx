"use client";

import { motion, useReducedMotion } from "framer-motion";

type Props = { children: React.ReactNode; className?: string; delay?: number; y?: number };

export function Reveal({ children, className, delay = 0, y = 40 }: Props) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay }}
    >
      {children}
    </motion.div>
  );
}
