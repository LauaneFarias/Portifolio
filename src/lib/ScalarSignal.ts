export type ScalarSignal = {
  get(): number;
  set(value: number): void;
  on(event: "change", listener: (value: number) => void): () => void;
};

/** Small observable number for sharing GSAP-driven values with renderers such as Three.js. */
export class ScalarSignalValue implements ScalarSignal {
  private value: number;
  private listeners = new Set<(value: number) => void>();
  constructor(value = 0) { this.value = value; }
  get() { return this.value; }
  set(value: number) {
    if (Object.is(this.value, value)) return;
    this.value = value;
    this.listeners.forEach(listener => listener(value));
  }
  on(_event: "change", listener: (value: number) => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
