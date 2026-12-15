export function attachGridMotion(root: HTMLElement) {
  let x = 0, y = 0;
  let targetX = 0, targetY = 0;
  let frame = 0;
  let last = 0;
  let visible = false;

  function draw(now: number) {
    frame = 0;
    if (!visible) return;
    const dt = Math.max(0, Math.min(now - last, 64));
    last = now;
    const ease = 1 - Math.exp(-dt / 220);
    x += (targetX - x) * ease;
    y += (targetY - y) * ease;
    root.style.setProperty("--grid-x", x + "px");
    root.style.setProperty("--grid-y", y + "px");
    if (Math.hypot(targetX - x, targetY - y) > 0.004) frame = requestAnimationFrame(draw);
  }

  function requestDraw() {
    if (visible && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
  }

  function move(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    targetX = (1 - 2 * event.clientX / window.innerWidth) * 9;
    targetY = (1 - 2 * event.clientY / window.innerHeight) * 5;
    requestDraw();
  }

  function recenter() {
    targetX = targetY = 0;
    requestDraw();
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      window.addEventListener("pointermove", move, { passive: true });
      requestDraw();
    } else {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  observer.observe(root.closest(".grid-scope") ?? root);
  document.documentElement.addEventListener("pointerleave", recenter);
  window.addEventListener("blur", recenter);
  return () => {
    observer.disconnect();
    window.removeEventListener("pointermove", move);
    document.documentElement.removeEventListener("pointerleave", recenter);
    window.removeEventListener("blur", recenter);
    cancelAnimationFrame(frame);
    root.style.removeProperty("--grid-x");
    root.style.removeProperty("--grid-y");
  };
}
