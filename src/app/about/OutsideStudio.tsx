"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Headphones, Music2, Dumbbell, Activity } from "lucide-react";
import styles from "./OutsideStudio.module.css";

const cards = [
  { title: "Skating", note: "Out on the streets", kind: 0 },
  { title: "Music", note: "Always in rotation", kind: 1 },
  { title: "Training", note: "Time to move", kind: 2 },
  { title: "Skating", note: "One more try", kind: 0 },
  { title: "Music", note: "Sound on", kind: 3 },
  { title: "Training", note: "Off-screen energy", kind: 4 },
];
const tidy = [
  { x: -.27, y: -.1, r: -14 }, { x: -.08, y: -.2, r: 10 },
  { x: .23, y: -.08, r: 13 }, { x: -.22, y: .16, r: 8 },
  { x: .03, y: .1, r: -6 }, { x: .26, y: .22, r: -10 },
];
function Artwork({ index }: { index: number }) {
  const kind = cards[index].kind;
  return <div className={styles.artwork} data-color={index % 3} aria-label={`${cards[index].title} photo placeholder`}>
    <span className={styles.placeholder}>Photo placeholder</span>
    <span className={styles.artNumber}>0{index + 1}</span>
    {kind === 0 ? <svg viewBox="0 0 160 160" fill="none" stroke="currentColor" strokeWidth="4" aria-hidden><g transform="rotate(-32 80 80)"><rect x="20" y="60" width="120" height="35" rx="18"/><path d="M42 60v35m76-35v35"/><circle cx="46" cy="105" r="7"/><circle cx="114" cy="105" r="7"/></g></svg> : kind === 1 ? <Headphones aria-hidden /> : kind === 2 ? <Dumbbell aria-hidden /> : kind === 3 ? <Music2 aria-hidden /> : <Activity aria-hidden />}
    <strong>{cards[index].title}</strong>
  </div>;
}
export function OutsideStudio() {
  const stage = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const reduce = useReducedMotion();
  const [size, setSize] = useState({ width: 800, height: 560 });
  const [positions, setPositions] = useState(tidy);
  const [version, setVersion] = useState(0);
  const [order, setOrder] = useState(cards.map((_, i) => i));
  const [selected, setSelected] = useState<number | null>(null);
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(element); return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (selected !== null) dialog.current?.showModal();
  }, [selected]);
  const open = (index: number, element: HTMLElement) => { opener.current = element; setSelected(index); };
  const close = () => { dialog.current?.close(); setSelected(null); opener.current?.focus({ preventScroll: true }); };
  const arrange = (shuffle: boolean) => {
    setPositions(shuffle ? tidy.map(() => ({ x: (Math.random() - .5) * .62, y: (Math.random() - .5) * .48, r: (Math.random() - .5) * 36 })) : tidy);
    setOrder(cards.map((_, i) => i)); setVersion(value => value + 1);
  };
  return <section className={styles.section} data-nav="dark" aria-labelledby="outside-title">
    <p className={styles.eyebrow}>Outside the studio</p>
    <h2 id="outside-title">What I do<br /><span>away from the screen.</span></h2>
    <div ref={stage} className={styles.stage}>
      {cards.map((card, index) => <motion.figure key={`${index}-${version}`} className={styles.card}
        drag dragConstraints={stage} dragElastic={.08} dragMomentum={false}
        initial={false} animate={{ x: positions[index].x * size.width, y: positions[index].y * size.height, rotate: positions[index].r }}
        transition={{ duration: reduce ? 0 : .45 }} whileDrag={{ scale: 1.04, cursor: "grabbing" }}
        style={{ zIndex: order[index] }}
        onPointerDown={() => setOrder(previous => previous.map((value, i) => i === index ? Math.max(...previous) + 1 : value))}
        onDoubleClick={event => open(index, event.currentTarget.querySelector('button')!)}>
        <Artwork index={index} />
        <figcaption><span>{card.note}</span><button type="button" aria-label={`Closer look: ${card.title}, ${card.note}`} onPointerDown={event => event.stopPropagation()} onClick={event => open(index, event.currentTarget)}>↗</button></figcaption>
      </motion.figure>)}
    </div>
    <p className={styles.instructions}>Move things around. Double-click for a closer look.</p>
    <div className={styles.actions}><button onClick={() => arrange(false)}>Tidy up <span aria-hidden>↗</span></button><button onClick={() => arrange(true)}>Shuffle <span aria-hidden>↗</span></button></div>
    <dialog ref={dialog} className={styles.dialog} onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === event.currentTarget) close(); }} onClose={() => { setSelected(null); opener.current?.focus({ preventScroll: true }); }} aria-label={selected === null ? "Photo preview" : `${cards[selected].title} placeholder`}>
      {selected !== null && <div className={styles.detail}><button className={styles.close} onClick={close} aria-label="Close preview">×</button><Artwork index={selected} /><p>{cards[selected].note}</p></div>}
    </dialog>
  </section>;
}
