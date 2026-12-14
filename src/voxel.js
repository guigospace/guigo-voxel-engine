// @ts-check
// voxel.js — gerador de modelos voxel no estilo da Aventureira (Three.js)
//
// Uso básico:
//   import { Voxels, malha, PIXEL } from './voxel.js';
//   const v = new Voxels();
//   v.caixa(0, 0, 0, 4, 8, 4, 'A0703A');          // x0,y0,z0 (incl.) até x1,y1,z1 (excl.)
//   const objeto = malha(v, { tamanho: PIXEL });   // THREE.Mesh pronto para a cena
//
// Eixos: X direita, Y para cima, Z para a frente (a personagem olha para +Z).
// PIXEL = 2,5 cm, o mesmo voxel da personagem. Para terreno/árvores use 2*PIXEL ou mais.
//
// Desempenho:
//  - faces vizinhas da mesma cor viram um único retângulo (greedy meshing);
//  - a variação de brilho por voxel é feita no shader (não impede a junção de faces);
//  - cores são quantizadas (opção `quantizar`) para que degradês formem faixas juntáveis;
//  - Voxels.reduzir(f) gera versões de baixo detalhe para LOD;
//  - InstanciasLOD desenha milhares de cópias com poucas chamadas de desenho.
//  - geometria({assarRuido: 0.04}) grava a variação nas cores (sem juntar faces) — use para exportar GLB.


import * as THREE from 'three';
import { cor, hash } from './cores.js';

export * from './cores.js';

/** Tamanho de 1 voxel padrão em metros (2,5 cm). */
export const PIXEL = 0.025;


// ---------- geometria 2D ----------
// Ponto (px, py) dentro de um polígono 2D [[x, y], ...] (regra par-ímpar).
/**
 * @param {number} px @param {number} py
 * @param {number[][]} pts vértices [[x, y], ...]
 * @returns {boolean}
 */
export function dentroPoligono(px, py, pts) {
  let r = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) r = !r;
  }
  return r;
}

// ---------- modelo ----------
const K = (x, y, z) => ((x + 1024) * 2048 + (y + 1024)) * 2048 + (z + 1024);

/**
 * @typedef {{ x: number, y: number, z: number, c: number[], g: boolean }} Voxel
 * Cor de cada voxel: [r, g, b] linear; `g` = brilho (material sem iluminação, ex.: chamas).
 */
/** Cor por voxel: valor fixo ou função (x, y, z) → cor (null/undefined = não coloca o voxel).
 * @typedef {import('./cores.js').CorEntrada | ((x: number, y: number, z: number) => import('./cores.js').CorEntrada | null | undefined)} CorOuFuncao */

/** Grade esparsa de voxels inteiros (X direita, Y cima, Z frente). Os métodos de desenho são encadeáveis. */
export class Voxels {
  constructor() {
    /** @type {Map<number, Voxel>} */
    this.v = new Map();
    /** Deslocamento (em voxels) da origem usado na última geometria(); ver pontoLocal. @type {number[]} */
    this.deslocamento = [0, 0, 0];
  }


  /** Coloca um voxel (substitui o existente).
   * @param {number} x @param {number} y @param {number} z @param {CorOuFuncao} c @param {boolean} [brilho]
   * @returns {this} */
  set(x, y, z, c, brilho = false) {
    if (typeof c === 'function') c = c(x, y, z);
    if (c == null) return this;
    this.v.set(K(x, y, z), { x, y, z, c: cor(c), g: brilho });
    return this;
  }
  /** Há voxel nessa posição? @param {number} x @param {number} y @param {number} z @returns {boolean} */
  tem(x, y, z) { return this.v.has(K(x, y, z)); }
  /** O voxel nessa posição, se houver. @param {number} x @param {number} y @param {number} z @returns {Voxel | undefined} */
  obter(x, y, z) { return this.v.get(K(x, y, z)); }
  /** Remove o voxel. @param {number} x @param {number} y @param {number} z @returns {this} */
  apagar(x, y, z) { this.v.delete(K(x, y, z)); return this; }

  /** Preenche uma caixa: (x0,y0,z0) inclusivo até (x1,y1,z1) exclusivo.
   * @param {number} x0 @param {number} y0 @param {number} z0 @param {number} x1 @param {number} y1 @param {number} z1 @param {CorOuFuncao} c @param {boolean} [brilho]
   * @returns {this} */
  caixa(x0, y0, z0, x1, y1, z1, c, brilho = false) {
    for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) this.set(x, y, z, c, brilho);
    return this;
  }
  /** Preenche um elipsoide de centro (cx,cy,cz) e raios (rx,ry,rz); `deformar(x,y,z)` soma ao raio normalizado.
   * @param {number} cx @param {number} cy @param {number} cz @param {number} rx @param {number} ry @param {number} rz @param {CorOuFuncao} c @param {boolean} [brilho] @param {((x: number, y: number, z: number) => number) | null} [deformar]
   * @returns {this} */
  elipsoide(cx, cy, cz, rx, ry, rz, c, brilho = false, deformar = null) {
    for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++)
      for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++)
        for (let z = Math.floor(cz - rz - 2); z <= cz + rz + 2; z++) {
          const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, dz = (z + 0.5 - cz) / rz;
          let d = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (deformar) d += deformar(x, y, z);
          if (d <= 1) this.set(x, y, z, c, brilho);
        }
    return this;
  }
  /** Cilindro vertical de y0 (incl.) a y1 (excl.); `raio` pode ser função de y.
   * @param {number} cx @param {number} cz @param {number} y0 @param {number} y1 @param {number | ((y: number) => number)} raio @param {CorOuFuncao} c @param {boolean} [brilho]
   * @returns {this} */
  cilindro(cx, cz, y0, y1, raio, c, brilho = false) {
    for (let y = y0; y < y1; y++) {
      const r = typeof raio === 'function' ? raio(y) : raio;
      for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++)
        for (let z = Math.floor(cz - r - 1); z <= cz + r + 1; z++)
          if (Math.hypot(x + 0.5 - cx, z + 0.5 - cz) <= r) this.set(x, y, z, c, brilho);
    }
    return this;
  }
  /** Tubo de A a B com raio de r0 a r1.
   * @param {number} ax @param {number} ay @param {number} az @param {number} bx @param {number} by @param {number} bz @param {number} r0 @param {number} r1 @param {CorOuFuncao} c
   * @returns {this} */
  linha(ax, ay, az, bx, by, bz, r0, r1, c) {
    const n = Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) * 2) + 1;
    for (let i = 0; i <= n; i++) {
      const t = i / n, r = r0 + (r1 - r0) * t;
      const px = ax + (bx - ax) * t, py = ay + (by - ay) * t, pz = az + (bz - az) * t;
      for (let x = Math.floor(px - r); x <= px + r; x++)
        for (let y = Math.floor(py - r); y <= py + r; y++)
          for (let z = Math.floor(pz - r); z <= pz + r; z++)
            if (Math.hypot(x + 0.5 - px, y + 0.5 - py, z + 0.5 - pz) <= r + 0.35) this.set(x, y, z, c);
    }
    return this;
  }
  /** Repinta os voxels existentes: fn(x, y, z, corAtual) → cor nova (null/undefined mantém a atual).
   * @param {(x: number, y: number, z: number, c: number[]) => import('./cores.js').CorEntrada | null | undefined} fn
   * @returns {this} */
  pintar(fn) {
    for (const e of this.v.values()) { const c = fn(e.x, e.y, e.z, e.c); if (c != null) e.c = cor(c); }
    return this;
  }
  /** Tubo por uma sequência de pontos [[x,y,z], ...], com raio de r0 a r1.
   * `c` pode ser função (x, y, z, t) com t = posição (0..1) do segmento ao longo da curva.
   * @param {number[][]} pts @param {number} r0 @param {number} r1 @param {import('./cores.js').CorEntrada | ((x: number, y: number, z: number, t: number) => import('./cores.js').CorEntrada | null | undefined)} c
   * @returns {this} */
  curva(pts, r0, r1, c) {
    for (let i = 0; i < pts.length - 1; i++) {
      const t0 = i / (pts.length - 1), t1 = (i + 1) / (pts.length - 1);
      const [ax, ay, az] = pts[i], [bx, by, bz] = pts[i + 1];
      this.linha(ax, ay, az, bx, by, bz, r0 + (r1 - r0) * t0, r0 + (r1 - r0) * t1, typeof c === 'function' ? (x, y, z) => c(x, y, z, t0) : c);
    }
    return this;
  }
  /** Caixa envolvente: min inclusivo, max exclusivo (em voxels).
   * @returns {{ min: number[], max: number[] }} */
  limites() {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const { x, y, z } of this.v.values()) {
      if (x < mn[0]) mn[0] = x; if (y < mn[1]) mn[1] = y; if (z < mn[2]) mn[2] = z;
      if (x + 1 > mx[0]) mx[0] = x + 1; if (y + 1 > mx[1]) mx[1] = y + 1; if (z + 1 > mx[2]) mx[2] = z + 1;
    }
    return { min: mn, max: mx };
  }
  /** Converte um ponto em voxels para coordenadas locais da malha (vale após geometria()/malha()).
   * @param {number} x @param {number} y @param {number} z @param {number} [tamanho]
   * @returns {THREE.Vector3} */
  pontoLocal(x, y, z, tamanho = PIXEL) {
    const d = this.deslocamento;
    return new THREE.Vector3((x - d[0]) * tamanho, (y - d[1]) * tamanho, (z - d[2]) * tamanho);
  }

  /** Versão de baixo detalhe: cada bloco f×f×f vira um voxel (cor média), se estiver ao menos `cheio` ocupado.
   * A malha resultante deve ser gerada com tamanho*f.
   * @param {number} [f] fator de redução @param {number} [cheio] fração mínima de ocupação
   * @returns {Voxels} */
  reduzir(f = 2, cheio = 0.3) {
    const acc = new Map();
    for (const { x, y, z, c, g } of this.v.values()) {
      const X = Math.floor(x / f), Y = Math.floor(y / f), Z = Math.floor(z / f), k = K(X, Y, Z);
      let a = acc.get(k);
      if (!a) acc.set(k, a = { X, Y, Z, r: 0, gg: 0, b: 0, n: 0, g: 0 });
      a.r += c[0]; a.gg += c[1]; a.b += c[2]; a.n++; if (g) a.g++;
    }
    const out = new Voxels(), min = f * f * f * cheio;
    for (const a of acc.values()) if (a.n >= min) out.set(a.X, a.Y, a.Z, [a.r / a.n, a.gg / a.n, a.b / a.n], a.g > a.n / 2);
    return out;
  }

  // Gera uma BufferGeometry indexada só com as faces visíveis, juntando faces vizinhas de mesma cor.
  // origem: 'base' (centro em X/Z, chão em y=0), 'centro' ou 'nenhuma'.
  // quantizar: níveis por canal de cor (0 = desliga). Menos níveis = mais junção de faces.
  /** @param {{ tamanho?: number, origem?: 'base' | 'centro' | 'nenhuma', quantizar?: number, assarRuido?: number }} [opcoes]
   * @returns {THREE.BufferGeometry} (userData.tamanho = tamanho do voxel) */
  geometria({ tamanho = PIXEL, origem = 'base', quantizar = 40, assarRuido = 0 } = {}) {
    const { min, max } = this.limites();
    let d = [0, 0, 0];
    if (origem === 'base') d = [Math.round((min[0] + max[0]) / 2), min[1], Math.round((min[2] + max[2]) / 2)];
    else if (origem === 'centro') d = [Math.round((min[0] + max[0]) / 2), Math.round((min[1] + max[1]) / 2), Math.round((min[2] + max[2]) / 2)];
    this.deslocamento = d;
    const dims = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
    // paleta de cores (quantizadas) + grade densa
    const pal = [], palIdx = new Map();
    const q = (v) => quantizar ? Math.round(Math.pow(Math.max(0, v), 1 / 2.2) * quantizar) : v;
    const grid = new Int32Array(dims[0] * dims[1] * dims[2]);
    const at = (x, y, z) => (x * dims[1] + y) * dims[2] + z;
    for (const { x, y, z, c, g } of this.v.values()) {
      const key = q(c[0]) + ',' + q(c[1]) + ',' + q(c[2]) + (g ? 'g' : '');
      let id = palIdx.get(key);
      if (id === undefined) {
        const cc = quantizar ? c.map(v => Math.pow(Math.round(Math.pow(Math.max(0, v), 1 / 2.2) * quantizar) / quantizar, 2.2)) : c;
        id = pal.length; pal.push({ c: cc, g }); palIdx.set(key, id);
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
            let wa = 1; if (!assarRuido) while (a + wa < du && mask[a + wa + b * du] === id) wa++;
            let hb = 1;
            outer: while (!assarRuido && b + hb < dw) {
              for (let k = 0; k < wa; k++) if (mask[a + k + (b + hb) * du] !== id) break outer;
              hb++;
            }
            for (let y2 = 0; y2 < hb; y2++) for (let k = 0; k < wa; k++) mask[a + k + (b + y2) * du] = 0;
            const e = pal[id - 1], B = buf[e.g ? 1 : 0], base = B.P.length / 3;
            let fc = 1;
            if (assarRuido) { const g3 = [0, 0, 0]; g3[ax] = i; g3[u] = a; g3[w] = b; fc = 1 + (hash(g3[0] + min[0], g3[1] + min[1], g3[2] + min[2], 7) * 2 - 1) * assarRuido; }
            const plano = i + (s > 0 ? 1 : 0);
            const cs = [[a, b], [a + wa, b], [a + wa, b + hb], [a, b + hb]];
            for (const [ca, cb] of cs) {
              const v = [0, 0, 0]; v[ax] = plano; v[u] = ca; v[w] = cb;
              B.P.push((v[0] + off[0]) * tamanho, (v[1] + off[1]) * tamanho, (v[2] + off[2]) * tamanho);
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
    geo.userData.tamanho = tamanho;
    return geo;
  }
}

// ---------- materiais ----------
// A variação de brilho por voxel (±ruido) é calculada no shader a partir da posição local,
// então faces juntadas continuam "pixeladas". Um par de materiais por tamanho de voxel.
const _mats = new Map();
function comRuidoVoxel(mat, tamanho, intensidade) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTamVoxel = { value: tamanho };
    sh.uniforms.uRuidoVoxel = { value: intensidade };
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
 * @param {number} [tamanho] @param {number} [ruidoCor] intensidade da variação de brilho por voxel
 * @returns {THREE.Material[]}
 */
export function materiais(tamanho = PIXEL, ruidoCor = 0.04) {
  const k = tamanho + '|' + ruidoCor;
  if (!_mats.has(k)) _mats.set(k, [
    comRuidoVoxel(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }), tamanho, ruidoCor),
    comRuidoVoxel(new THREE.MeshBasicMaterial({ vertexColors: true }), tamanho, ruidoCor),
  ]);
  return _mats.get(k);
}
/** Materiais do tamanho padrão (PIXEL). */
export const MATERIAIS = materiais(PIXEL);

/**
 * Gera a THREE.Mesh pronta para a cena (geometria + materiais compartilhados, com sombras).
 * @param {Voxels} voxels
 * @param {{ tamanho?: number, origem?: 'base' | 'centro' | 'nenhuma', quantizar?: number, assarRuido?: number, ruidoCor?: number }} [opcoes]
 * @returns {THREE.Mesh}
 */
export function malha(voxels, opcoes = {}) {
  const geo = voxels.geometria(opcoes);
  const m = new THREE.Mesh(geo, materiais(geo.userData.tamanho, opcoes.ruidoCor));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
