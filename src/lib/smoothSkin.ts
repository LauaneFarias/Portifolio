import { BufferGeometry, Float32BufferAttribute, Uint16BufferAttribute } from "three";

/** Two Loop subdivision passes, preserving four strongest bone influences.
 * Weld UV seams first: the procedural skin material does not need the source UVs. */
export function smoothSkin(source: BufferGeometry) {
  type V = { p: number[]; weights: Map<number, number> };
  let vertices: V[] = [];
  let faces: number[][] = [];
  const pos = source.getAttribute("position");
  const joints = source.getAttribute("skinIndex");
  const weights = source.getAttribute("skinWeight");
  const welded = new Map<string, number>();
  const remap: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const p = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const key = p.map(v => v.toFixed(5)).join(",");
    let index = welded.get(key);
    if (index === undefined) {
      index = vertices.length; welded.set(key, index);
      const influences = new Map<number, number>();
      for (let j = 0; j < 4; j++) {
        const w = weights.getComponent(i, j);
        if (w) influences.set(joints.getComponent(i, j), w);
      }
      vertices.push({ p, weights: influences });
    }
    remap.push(index);
  }
  const indices = source.index;
  for (let i = 0; i < (indices?.count ?? pos.count); i += 3) {
    faces.push([0, 1, 2].map(j => remap[indices ? indices.getX(i + j) : i + j]));
  }
  const mix = (items: [V, number][]): V => {
    const p = [0, 0, 0]; const weights = new Map<number, number>();
    for (const [v, amount] of items) {
      v.p.forEach((n, i) => p[i] += n * amount);
      v.weights.forEach((n, bone) => weights.set(bone, (weights.get(bone) ?? 0) + n * amount));
    }
    return { p, weights };
  };
  for (let pass = 0; pass < 2; pass++) {
    const edges = new Map<string, { a: number; b: number; opposite: number[]; index: number }>();
    const neighbors = vertices.map(() => new Set<number>());
    const key = (a: number, b: number) => `${Math.min(a, b)},${Math.max(a, b)}`;
    faces.forEach(([a,b,c]) => {
      for (const [x,y,z] of [[a,b,c],[b,c,a],[c,a,b]]) {
        neighbors[x].add(y); neighbors[y].add(x);
        const k = key(x,y); const edge = edges.get(k);
        if (edge) edge.opposite.push(z); else edges.set(k, { a:x, b:y, opposite:[z], index:0 });
      }
    });
    const boundary = vertices.map(() => [] as number[]);
    edges.forEach(e => { if (e.opposite.length === 1) { boundary[e.a].push(e.b); boundary[e.b].push(e.a); } });
    const next = vertices.map((v,i) => {
      const ns = [...neighbors[i]];
      if (!ns.length) return v;
      if (boundary[i].length === 2) return mix([[v,.75], ...boundary[i].map(n => [vertices[n],.125] as [V,number])]);
      const beta = ns.length === 3 ? 3/16 : 3/(8*ns.length);
      return mix([[v,1-ns.length*beta], ...ns.map(n => [vertices[n],beta] as [V,number])]);
    });
    edges.forEach(e => {
      e.index = next.length;
      next.push(e.opposite.length === 2
        ? mix([[vertices[e.a],.375],[vertices[e.b],.375],[vertices[e.opposite[0]],.125],[vertices[e.opposite[1]],.125]])
        : mix([[vertices[e.a],.5],[vertices[e.b],.5]]));
    });
    faces = faces.flatMap(([a,b,c]) => {
      const ab=edges.get(key(a,b))!.index, bc=edges.get(key(b,c))!.index, ca=edges.get(key(c,a))!.index;
      return [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]];
    });
    vertices = next;
  }
  const positions: number[] = [], skinIndices: number[] = [], skinWeights: number[] = [];
  vertices.forEach(v => {
    positions.push(...v.p);
    const ws = [...v.weights].sort((a,b) => b[1]-a[1]).slice(0,4);
    const sum = ws.reduce((s,w) => s+w[1],0);
    for(let i=0;i<4;i++) { skinIndices.push(ws[i]?.[0] ?? 0); skinWeights.push((ws[i]?.[1] ?? 0)/sum); }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position",new Float32BufferAttribute(positions,3));
  geometry.setAttribute("skinIndex",new Uint16BufferAttribute(skinIndices,4));
  geometry.setAttribute("skinWeight",new Float32BufferAttribute(skinWeights,4));
  geometry.setIndex(faces.flat()); geometry.computeVertexNormals();
  return geometry;
}
