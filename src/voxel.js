// @ts-check
// voxel.js — gerador de modelos voxel no estilo da Aventureira (Three.js)
//
// Uso básico:
//   import { Voxels, mesh, PIXEL } from './voxel.js';
//   const v = new Voxels();
//   v.box(0, 0, 0, 4, 8, 4, 'A0703A');            // x0,y0,z0 (incl.) até x1,y1,z1 (excl.)
//   const object = mesh(v, { size: PIXEL });       // THREE.Mesh pronto para a cena
//
// Eixos: X direita, Y para cima, Z para a frente (a personagem olha para +Z).
// PIXEL = 2,5 cm, o mesmo voxel da personagem. Para terreno/árvores use 2*PIXEL ou mais.
//
// Desempenho:
//  - faces vizinhas da mesma cor viram um único retângulo (greedy meshing);
//  - a variação de brilho por voxel é feita no shader (não impede a junção de faces);
//  - cores são quantizadas (opção `quantize`) para que degradês formem faixas juntáveis;
//  - Voxels#reduce(f) gera versões de baixo detalhe para LOD;
//  - LODInstances desenha milhares de cópias com poucas chamadas de desenho;
//  - geometry({ bakeNoise: 0.04 }) grava a variação nas cores (sem juntar faces) — use para exportar GLB.
//
// Os nomes antigos em português continuam existindo como apelidos marcados @deprecated.

import * as THREE from 'three';
import { color, hash } from './colors.js';

export * from './colors.js';

/** Tamanho de 1 voxel padrão em metros (2,5 cm). */
export const PIXEL = 0.025;

/** Faixa de coordenadas inteiras aceita em cada eixo (−65536 a 65535, inclusive). Fora dela, set() lança RangeError. */
export const COORD_LIMITS = Object.freeze({ min: -65536, max: 65535 });


// ---------- geometria 2D ----------
/**
 * Ponto (px, py) dentro de um polígono 2D [[x, y], ...] (regra par-ímpar).
 * @param {number} px @param {number} py
 * @param {number[][]} pts vértices [[x, y], ...]
 * @returns {boolean}
 */
export function insidePolygon(px, py, pts) {
  let r = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) r = !r;
  }
  return r;
}
/** @deprecated Use insidePolygon.
 * @param {number} px @param {number} py @param {number[][]} pts @returns {boolean} */
export const dentroPoligono = (px, py, pts) => insidePolygon(px, py, pts);

// ---------- modelo ----------
// Chave numérica única por voxel: 17 bits por eixo (51 bits no total, dentro dos 53 bits exatos de um double).
const K_OFF = 65536, K_SPAN = 131072;
/** @param {number} x @param {number} y @param {number} z */
function key(x, y, z) {
  if (!(x >= -65536 && x <= 65535 && y >= -65536 && y <= 65535 && z >= -65536 && z <= 65535))
    throw new RangeError(`Coordenada de voxel fora da faixa [${COORD_LIMITS.min}, ${COORD_LIMITS.max}]: (${x}, ${y}, ${z})`);
  return ((x + K_OFF) * K_SPAN + (y + K_OFF)) * K_SPAN + (z + K_OFF);
}

/** Um voxel: posição inteira, cor [r, g, b] linear e `glow` (material sem iluminação, ex.: chamas). */
export class Voxel {
  /** @param {number} x @param {number} y @param {number} z @param {number[]} color @param {boolean} glow */
  constructor(x, y, z, color, glow) { this.x = x; this.y = y; this.z = z; this.color = color; this.glow = glow; }
  /** @deprecated Use color. @type {number[]} */
  get c() { return this.color; }
  set c(v) { this.color = v; }
  /** @deprecated Use glow. @type {boolean} */
  get g() { return this.glow; }
  set g(v) { this.glow = v; }
}

/** Cor por voxel: valor fixo ou função (x, y, z) → cor (null/undefined = não coloca o voxel).
 * @typedef {import('./colors.js').ColorInput | ((x: number, y: number, z: number) => import('./colors.js').ColorInput | null | undefined)} ColorOrFn */
/** @deprecated Use ColorOrFn.
 * @typedef {ColorOrFn} CorOuFuncao */

/**
 * Opções de geometry(). Os nomes antigos (`tamanho`, `origem`, `quantizar`, `assarRuido`) ainda são aceitos (obsoletos).
 * @typedef {object} GeometryOptions
 * @property {number} [size] tamanho do voxel em metros (padrão PIXEL)
 * @property {'base' | 'center' | 'none'} [origin] 'base' (padrão: centro em X/Z, chão em y=0), 'center' ou 'none'
 * @property {number} [quantize] níveis por canal de cor (padrão 40; 0 desliga)
 * @property {number} [bakeNoise] grava variação de brilho (±) nas cores, sem juntar faces (padrão 0)
 * @property {number} [tamanho] OBSOLETO: use size
 * @property {'base' | 'centro' | 'nenhuma' | 'center' | 'none'} [origem] OBSOLETO: use origin
 * @property {number} [quantizar] OBSOLETO: use quantize
 * @property {number} [assarRuido] OBSOLETO: use bakeNoise
 */
/** Opções de mesh(): as de geometry() mais `colorNoise` (antigo `ruidoCor`, obsoleto).
 * @typedef {GeometryOptions & { colorNoise?: number, ruidoCor?: number }} MeshOptions */

/** @param {GeometryOptions} o */
function normalizeOptions(o = {}) {
  let origin = o.origin ?? o.origem ?? 'base';
  if (origin === 'centro') origin = 'center'; else if (origin === 'nenhuma') origin = 'none';
  return {
    size: o.size ?? o.tamanho ?? PIXEL,
    origin,
    quantize: o.quantize ?? o.quantizar ?? 40,
    bakeNoise: o.bakeNoise ?? o.assarRuido ?? 0,
  };
}

/** BufferGeometry válida e vazia (modelo sem voxels). @param {number} size */
function emptyGeometry(size) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute([], 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute([], 3));
  geo.setIndex(new THREE.Uint16BufferAttribute([], 1));
  geo.boundingBox = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3());
  geo.boundingSphere = new THREE.Sphere();
  geo.userData.size = size; geo.userData.tamanho = size;
  return geo;
}

/** Grade esparsa de voxels inteiros (X direita, Y cima, Z frente). Os métodos de desenho são encadeáveis.
 * Coordenadas aceitas: ver COORD_LIMITS (−65536 a 65535 em cada eixo). */
export class Voxels {
  constructor() {
    /** @type {Map<number, Voxel>} */
    this.cells = new Map();
    /** Deslocamento (em voxels) da origem usado na última geometry(); ver localPoint. @type {number[]} */
    this.offset = [0, 0, 0];
  }

  /** @deprecated Use cells. @type {Map<number, Voxel>} */
  get v() { return this.cells; }
  /** @deprecated Use offset. @type {number[]} */
  get deslocamento() { return this.offset; }
  set deslocamento(d) { this.offset = d; }

  /** Coloca um voxel (substitui o existente). Lança RangeError fora de COORD_LIMITS.
   * @param {number} x @param {number} y @param {number} z @param {ColorOrFn} c @param {boolean} [glow]
   * @returns {this} */
  set(x, y, z, c, glow = false) {
    if (typeof c === 'function') c = c(x, y, z);
    if (c == null) return this;
    this.cells.set(key(x, y, z), new Voxel(x, y, z, color(c), glow));
    return this;
  }
  /** Há voxel nessa posição? @param {number} x @param {number} y @param {number} z @returns {boolean} */
  has(x, y, z) { return this.cells.has(key(x, y, z)); }
  /** O voxel nessa posição, se houver. @param {number} x @param {number} y @param {number} z @returns {Voxel | undefined} */
  get(x, y, z) { return this.cells.get(key(x, y, z)); }
  /** Remove o voxel. @param {number} x @param {number} y @param {number} z @returns {this} */
  delete(x, y, z) { this.cells.delete(key(x, y, z)); return this; }

  /** Preenche uma caixa: (x0,y0,z0) inclusivo até (x1,y1,z1) exclusivo.
   * @param {number} x0 @param {number} y0 @param {number} z0 @param {number} x1 @param {number} y1 @param {number} z1 @param {ColorOrFn} c @param {boolean} [glow]
   * @returns {this} */
  box(x0, y0, z0, x1, y1, z1, c, glow = false) {
    for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) this.set(x, y, z, c, glow);
    return this;
  }
  /** Preenche um elipsoide de centro (cx,cy,cz) e raios (rx,ry,rz); `warp(x,y,z)` soma ao raio normalizado.
   * @param {number} cx @param {number} cy @param {number} cz @param {number} rx @param {number} ry @param {number} rz @param {ColorOrFn} c @param {boolean} [glow] @param {((x: number, y: number, z: number) => number) | null} [warp]
   * @returns {this} */
  ellipsoid(cx, cy, cz, rx, ry, rz, c, glow = false, warp = null) {
    for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++)
      for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++)
        for (let z = Math.floor(cz - rz - 2); z <= cz + rz + 2; z++) {
          const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, dz = (z + 0.5 - cz) / rz;
          let d = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (warp) d += warp(x, y, z);
          if (d <= 1) this.set(x, y, z, c, glow);
        }
    return this;
  }
  /** Cilindro vertical de y0 (incl.) a y1 (excl.); `radius` pode ser função de y.
   * @param {number} cx @param {number} cz @param {number} y0 @param {number} y1 @param {number | ((y: number) => number)} radius @param {ColorOrFn} c @param {boolean} [glow]
   * @returns {this} */
  cylinder(cx, cz, y0, y1, radius, c, glow = false) {
    for (let y = y0; y < y1; y++) {
      const r = typeof radius === 'function' ? radius(y) : radius;
      for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++)
        for (let z = Math.floor(cz - r - 1); z <= cz + r + 1; z++)
          if (Math.hypot(x + 0.5 - cx, z + 0.5 - cz) <= r) this.set(x, y, z, c, glow);
    }
    return this;
  }
  /** Tubo de A a B com raio de r0 a r1.
   * @param {number} ax @param {number} ay @param {number} az @param {number} bx @param {number} by @param {number} bz @param {number} r0 @param {number} r1 @param {ColorOrFn} c @param {boolean} [glow]
   * @returns {this} */
  line(ax, ay, az, bx, by, bz, r0, r1, c, glow = false) {
    const n = Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) * 2) + 1;
    for (let i = 0; i <= n; i++) {
      const t = i / n, r = r0 + (r1 - r0) * t;
      const px = ax + (bx - ax) * t, py = ay + (by - ay) * t, pz = az + (bz - az) * t;
      for (let x = Math.floor(px - r); x <= px + r; x++)
        for (let y = Math.floor(py - r); y <= py + r; y++)
          for (let z = Math.floor(pz - r); z <= pz + r; z++)
            if (Math.hypot(x + 0.5 - px, y + 0.5 - py, z + 0.5 - pz) <= r + 0.35) this.set(x, y, z, c, glow);
    }
    return this;
  }
  /** Repinta os voxels existentes: fn(x, y, z, corAtual) → cor nova (null/undefined mantém a atual).
   * @param {(x: number, y: number, z: number, c: number[]) => import('./colors.js').ColorInput | null | undefined} fn
   * @returns {this} */
  paint(fn) {
    for (const e of this.cells.values()) { const c = fn(e.x, e.y, e.z, e.color); if (c != null) e.color = color(c); }
    return this;
  }
  /** Tubo por uma sequência de pontos [[x,y,z], ...], com raio de r0 a r1.
   * `c` pode ser função (x, y, z, t) com t = posição (0..1) do segmento ao longo da curva.
   * @param {number[][]} pts @param {number} r0 @param {number} r1 @param {import('./colors.js').ColorInput | ((x: number, y: number, z: number, t: number) => import('./colors.js').ColorInput | null | undefined)} c @param {boolean} [glow]
   * @returns {this} */
  curve(pts, r0, r1, c, glow = false) {
    for (let i = 0; i < pts.length - 1; i++) {
      const t0 = i / (pts.length - 1), t1 = (i + 1) / (pts.length - 1);
      const [ax, ay, az] = pts[i], [bx, by, bz] = pts[i + 1];
      this.line(ax, ay, az, bx, by, bz, r0 + (r1 - r0) * t0, r0 + (r1 - r0) * t1, typeof c === 'function' ? (x, y, z) => c(x, y, z, t0) : c, glow);
    }
    return this;
  }
  /** Caixa envolvente: min inclusivo, max exclusivo (em voxels). Vazio: min = +Infinity, max = −Infinity.
   * @returns {{ min: number[], max: number[] }} */
  bounds() {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const { x, y, z } of this.cells.values()) {
      if (x < mn[0]) mn[0] = x; if (y < mn[1]) mn[1] = y; if (z < mn[2]) mn[2] = z;
      if (x + 1 > mx[0]) mx[0] = x + 1; if (y + 1 > mx[1]) mx[1] = y + 1; if (z + 1 > mx[2]) mx[2] = z + 1;
    }
    return { min: mn, max: mx };
  }
  /** Converte um ponto em voxels para coordenadas locais da malha (vale após geometry()/mesh()).
   * @param {number} x @param {number} y @param {number} z @param {number} [size]
   * @returns {THREE.Vector3} */
  localPoint(x, y, z, size = PIXEL) {
    const d = this.offset;
    return new THREE.Vector3((x - d[0]) * size, (y - d[1]) * size, (z - d[2]) * size);
  }

  /** Versão de baixo detalhe: cada bloco f×f×f vira um voxel (cor média), se estiver ao menos `fill` ocupado.
   * A malha resultante deve ser gerada com size*f.
   * @param {number} [f] fator de redução @param {number} [fill] fração mínima de ocupação
   * @returns {Voxels} */
  reduce(f = 2, fill = 0.3) {
    const acc = new Map();
    for (const { x, y, z, color: c, glow } of this.cells.values()) {
      const X = Math.floor(x / f), Y = Math.floor(y / f), Z = Math.floor(z / f), k = key(X, Y, Z);
      let a = acc.get(k);
      if (!a) acc.set(k, a = { X, Y, Z, r: 0, gg: 0, b: 0, n: 0, g: 0 });
      a.r += c[0]; a.gg += c[1]; a.b += c[2]; a.n++; if (glow) a.g++;
    }
    const out = new Voxels(), min = f * f * f * fill;
    for (const a of acc.values()) if (a.n >= min) out.set(a.X, a.Y, a.Z, [a.r / a.n, a.gg / a.n, a.b / a.n], a.g > a.n / 2);
    return out;
  }

  // Gera uma BufferGeometry indexada só com as faces visíveis, juntando faces vizinhas de mesma cor.
  // origin: 'base' (centro em X/Z, chão em y=0), 'center' ou 'none'.
  // quantize: níveis por canal de cor (0 = desliga). Menos níveis = mais junção de faces.
  /** Modelo sem voxels devolve uma BufferGeometry vazia (sem vértices).
   * @param {GeometryOptions} [options]
   * @returns {THREE.BufferGeometry} (userData.size = tamanho do voxel; userData.tamanho é apelido obsoleto) */
  geometry(options = {}) {
    const { size, origin, quantize, bakeNoise } = normalizeOptions(options);
    if (!this.cells.size) { this.offset = [0, 0, 0]; return emptyGeometry(size); }
    const { min, max } = this.bounds();
    let d = [0, 0, 0];
    if (origin === 'base') d = [Math.round((min[0] + max[0]) / 2), min[1], Math.round((min[2] + max[2]) / 2)];
    else if (origin === 'center') d = [Math.round((min[0] + max[0]) / 2), Math.round((min[1] + max[1]) / 2), Math.round((min[2] + max[2]) / 2)];
    this.offset = d;
    const dims = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
    // paleta de cores (quantizadas) + grade densa
    const pal = [], palIdx = new Map();
    const q = (v) => quantize ? Math.round(Math.pow(Math.max(0, v), 1 / 2.2) * quantize) : v;
    const grid = new Int32Array(dims[0] * dims[1] * dims[2]);
    const at = (x, y, z) => (x * dims[1] + y) * dims[2] + z;
    for (const { x, y, z, color: c, glow: g } of this.cells.values()) {
      const k = q(c[0]) + ',' + q(c[1]) + ',' + q(c[2]) + (g ? 'g' : '');
      let id = palIdx.get(k);
      if (id === undefined) {
        const cc = quantize ? c.map(v => Math.pow(Math.round(Math.pow(Math.max(0, v), 1 / 2.2) * quantize) / quantize, 2.2)) : c;
        id = pal.length; pal.push({ c: cc, g }); palIdx.set(k, id);
      }
      grid[at(x - min[0], y - min[1], z - min[2])] = id + 1;
    }
    const get = (p) => (p[0] < 0 || p[1] < 0 || p[2] < 0 || p[0] >= dims[0] || p[1] >= dims[1] || p[2] >= dims[2]) ? 0 : grid[at(p[0], p[1], p[2])];
    const buf = [{ P: [], N: [], C: [], I: [] }, { P: [], N: [], C: [], I: [] }];
    const off = [min[0] - d[0], min[1] - d[1], min[2] - d[2]];
    const p = [0, 0, 0], nb = [0, 0, 0];
    for (let ax = 0; ax < 3; ax++) {
      const u = (ax + 1) % 3, w = (ax + 2) % 3, du = dims[u], dw = dims[w];
      const mask = new Int32Array(du * dw);
      for (const s of [1, -1]) {
        for (let i = 0; i < dims[ax]; i++) {
          // máscara de faces visíveis nesta fatia
          for (let b = 0; b < dw; b++) for (let a = 0; a < du; a++) {
            p[ax] = i; p[u] = a; p[w] = b;
            const id = get(p);
            let m = 0;
            if (id) { nb[ax] = i + s; nb[u] = a; nb[w] = b; if (!get(nb)) m = id; }
            mask[a + b * du] = m;
          }
          // junta retângulos
          for (let b = 0; b < dw; b++) for (let a = 0; a < du;) {
            const id = mask[a + b * du];
            if (!id) { a++; continue; }
            let wa = 1; if (!bakeNoise) while (a + wa < du && mask[a + wa + b * du] === id) wa++;
            let hb = 1;
            outer: while (!bakeNoise && b + hb < dw) {
              for (let k = 0; k < wa; k++) if (mask[a + k + (b + hb) * du] !== id) break outer;
              hb++;
            }
            for (let y2 = 0; y2 < hb; y2++) for (let k = 0; k < wa; k++) mask[a + k + (b + y2) * du] = 0;
            const e = pal[id - 1], B = buf[e.g ? 1 : 0], base = B.P.length / 3;
            let fc = 1;
            if (bakeNoise) { const g3 = [0, 0, 0]; g3[ax] = i; g3[u] = a; g3[w] = b; fc = 1 + (hash(g3[0] + min[0], g3[1] + min[1], g3[2] + min[2], 7) * 2 - 1) * bakeNoise; }
            const plane = i + (s > 0 ? 1 : 0);
            const cs = [[a, b], [a + wa, b], [a + wa, b + hb], [a, b + hb]];
            for (const [ca, cb] of cs) {
              const v = [0, 0, 0]; v[ax] = plane; v[u] = ca; v[w] = cb;
              B.P.push((v[0] + off[0]) * size, (v[1] + off[1]) * size, (v[2] + off[2]) * size);
              const n = [0, 0, 0]; n[ax] = s; B.N.push(n[0], n[1], n[2]);
              B.C.push(e.c[0] * fc, e.c[1] * fc, e.c[2] * fc);
            }
            if (s > 0) B.I.push(base, base + 1, base + 2, base, base + 2, base + 3);
            else B.I.push(base, base + 2, base + 1, base, base + 3, base + 2);
            a += wa;
          }
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    const nv0 = buf[0].P.length / 3, ni0 = buf[0].I.length, ni1 = buf[1].I.length;
    const idx = buf[0].I.concat(buf[1].I.map(i => i + nv0));
    const nvt = nv0 + buf[1].P.length / 3;
    geo.setAttribute('position', new THREE.Float32BufferAttribute(buf[0].P.concat(buf[1].P), 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(buf[0].N.concat(buf[1].N), 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(buf[0].C.concat(buf[1].C), 3));
    geo.setIndex(nvt > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
    geo.addGroup(0, ni0, 0);
    if (ni1) geo.addGroup(ni0, ni1, 1);
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    geo.userData.size = size; geo.userData.tamanho = size;
    return geo;
  }

  // ---------- apelidos obsoletos (nomes antigos em português) ----------
  /** @deprecated Use has. @param {number} x @param {number} y @param {number} z @returns {boolean} */
  tem(x, y, z) { return this.has(x, y, z); }
  /** @deprecated Use get. @param {number} x @param {number} y @param {number} z @returns {Voxel | undefined} */
  obter(x, y, z) { return this.get(x, y, z); }
  /** @deprecated Use delete. @param {number} x @param {number} y @param {number} z @returns {this} */
  apagar(x, y, z) { return this.delete(x, y, z); }
  /** @deprecated Use box. @param {Parameters<Voxels['box']>} a @returns {this} */
  caixa(...a) { return this.box(...a); }
  /** @deprecated Use ellipsoid. @param {Parameters<Voxels['ellipsoid']>} a @returns {this} */
  elipsoide(...a) { return this.ellipsoid(...a); }
  /** @deprecated Use cylinder. @param {Parameters<Voxels['cylinder']>} a @returns {this} */
  cilindro(...a) { return this.cylinder(...a); }
  /** @deprecated Use line. @param {Parameters<Voxels['line']>} a @returns {this} */
  linha(...a) { return this.line(...a); }
  /** @deprecated Use paint. @param {Parameters<Voxels['paint']>} a @returns {this} */
  pintar(...a) { return this.paint(...a); }
  /** @deprecated Use curve. @param {Parameters<Voxels['curve']>} a @returns {this} */
  curva(...a) { return this.curve(...a); }
  /** @deprecated Use bounds. @returns {{ min: number[], max: number[] }} */
  limites() { return this.bounds(); }
  /** @deprecated Use localPoint. @param {Parameters<Voxels['localPoint']>} a @returns {THREE.Vector3} */
  pontoLocal(...a) { return this.localPoint(...a); }
  /** @deprecated Use reduce. @param {Parameters<Voxels['reduce']>} a @returns {Voxels} */
  reduzir(...a) { return this.reduce(...a); }
  /** @deprecated Use geometry. @param {GeometryOptions} [options] @returns {THREE.BufferGeometry} */
  geometria(options) { return this.geometry(options); }
}

// ---------- materiais ----------
// A variação de brilho por voxel (±ruído) é calculada no shader a partir da posição local,
// então faces juntadas continuam "pixeladas". Um par de materiais por tamanho de voxel.
const _mats = new Map();
function withVoxelNoise(mat, size, intensity) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTamVoxel = { value: size };
    sh.uniforms.uRuidoVoxel = { value: intensity };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPosVoxel;\nvarying vec3 vNorVoxel;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPosVoxel = position;\nvNorVoxel = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPosVoxel;\nvarying vec3 vNorVoxel;\nuniform float uTamVoxel;\nuniform float uRuidoVoxel;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 celVoxel = floor(vPosVoxel / uTamVoxel - vNorVoxel * 0.5 + 0.001);
        float hVoxel = fract(sin(dot(celVoxel, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        diffuseColor.rgb *= 1.0 + (hVoxel * 2.0 - 1.0) * uRuidoVoxel;`);
  };
  mat.customProgramCacheKey = () => 'voxel-ruido';
  return mat;
}
/**
 * Par de materiais [com iluminação, sem iluminação (brilho)] para um tamanho de voxel; um par por combinação.
 * @param {number} [size] @param {number} [colorNoise] intensidade da variação de brilho por voxel
 * @returns {THREE.Material[]}
 */
export function materials(size = PIXEL, colorNoise = 0.04) {
  const k = size + '|' + colorNoise;
  if (!_mats.has(k)) _mats.set(k, [
    withVoxelNoise(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }), size, colorNoise),
    withVoxelNoise(new THREE.MeshBasicMaterial({ vertexColors: true }), size, colorNoise),
  ]);
  return _mats.get(k);
}
/** Materiais do tamanho padrão (PIXEL), criados só no primeiro uso. @returns {THREE.Material[]} */
export function defaultMaterials() { return materials(PIXEL); }
/**
 * Materiais do tamanho padrão (PIXEL), como array. É um proxy preguiçoso: nada é criado ao importar o módulo,
 * e os materiais só nascem no primeiro acesso (MATERIALS[0], MATERIALS.length, iteração…).
 * Prefira defaultMaterials() ou materials().
 * @type {THREE.Material[]}
 */
export const MATERIALS = new Proxy(/** @type {THREE.Material[]} */ ([]), {
  get: (_, p) => Reflect.get(defaultMaterials(), p),
  has: (_, p) => Reflect.has(defaultMaterials(), p),
  ownKeys: () => Reflect.ownKeys(defaultMaterials()),
  getOwnPropertyDescriptor: (_, p) => Reflect.getOwnPropertyDescriptor(defaultMaterials(), p),
  getPrototypeOf: () => Array.prototype,
});

/**
 * Gera a THREE.Mesh pronta para a cena (geometria + materiais compartilhados, com sombras).
 * @param {Voxels} voxels
 * @param {MeshOptions} [options]
 * @returns {THREE.Mesh}
 */
export function mesh(voxels, options = {}) {
  const geo = voxels.geometry(options);
  const m = new THREE.Mesh(geo, materials(geo.userData.size, options.colorNoise ?? options.ruidoCor));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// ---------- apelidos obsoletos ----------
/** @deprecated Use materials. @param {number} [size] @param {number} [colorNoise] @returns {THREE.Material[]} */
export const materiais = (size, colorNoise) => materials(size, colorNoise);
/** @deprecated Use MATERIALS. @type {THREE.Material[]} */
export const MATERIAIS = MATERIALS;
/** @deprecated Use mesh. @param {Voxels} voxels @param {MeshOptions} [options] @returns {THREE.Mesh} */
export const malha = (voxels, options) => mesh(voxels, options);
