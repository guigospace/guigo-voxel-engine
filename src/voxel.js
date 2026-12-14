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

export const PIXEL = 0.025;

// ---------- cores ----------
const _c = new THREE.Color();
export function cor(h) {
  if (Array.isArray(h)) return h;
  if (typeof h === 'string') _c.set(h[0] === '#' ? h : '#' + h);
  else _c.set(h);
  return [_c.r, _c.g, _c.b];
}
export const misturar = (a, b, t) => {
  a = cor(a); b = cor(b); t = Math.min(1, Math.max(0, t));
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
};
export const escurecer = (c, f) => { c = cor(c); return [c[0] * f, c[1] * f, c[2] * f]; };

// ---------- aleatoriedade determinística ----------
export function hash(x, y = 0, z = 0, s = 0) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export function aleatorio(semente = 1) {
  let s = (semente * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
}
export function ruido(x, y, z, escala = 4, s = 0) {
  x /= escala; y /= escala; z /= escala;
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const fx = x - xi, fy = y - yi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t;
  const h = (i, j, k) => hash(xi + i, yi + j, zi + k, s);
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v),
           l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w);
}

// ---------- modelo ----------
const K = (x, y, z) => ((x + 1024) * 2048 + (y + 1024)) * 2048 + (z + 1024);

export class Voxels {
  constructor() { this.v = new Map(); this.deslocamento = [0, 0, 0]; }

  set(x, y, z, c, brilho = false) {
    if (typeof c === 'function') c = c(x, y, z);
    if (c == null) return this;
    this.v.set(K(x, y, z), { x, y, z, c: cor(c), g: brilho });
    return this;
  }
  tem(x, y, z) { return this.v.has(K(x, y, z)); }
  obter(x, y, z) { return this.v.get(K(x, y, z)); }
  apagar(x, y, z) { this.v.delete(K(x, y, z)); return this; }

  caixa(x0, y0, z0, x1, y1, z1, c, brilho = false) {
    for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) this.set(x, y, z, c, brilho);
    return this;
  }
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
  cilindro(cx, cz, y0, y1, raio, c, brilho = false) {
    for (let y = y0; y < y1; y++) {
      const r = typeof raio === 'function' ? raio(y) : raio;
      for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++)
        for (let z = Math.floor(cz - r - 1); z <= cz + r + 1; z++)
          if (Math.hypot(x + 0.5 - cx, z + 0.5 - cz) <= r) this.set(x, y, z, c, brilho);
    }
    return this;
  }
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
  limites() {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const { x, y, z } of this.v.values()) {
      if (x < mn[0]) mn[0] = x; if (y < mn[1]) mn[1] = y; if (z < mn[2]) mn[2] = z;
      if (x + 1 > mx[0]) mx[0] = x + 1; if (y + 1 > mx[1]) mx[1] = y + 1; if (z + 1 > mx[2]) mx[2] = z + 1;
    }
    return { min: mn, max: mx };
  }
  pontoLocal(x, y, z, tamanho = PIXEL) {
    const d = this.deslocamento;
    return new THREE.Vector3((x - d[0]) * tamanho, (y - d[1]) * tamanho, (z - d[2]) * tamanho);
  }

  // Versão de baixo detalhe: cada bloco f×f×f vira um voxel (cor média), se estiver ao menos `cheio` ocupado.
  // A malha resultante deve ser gerada com tamanho*f.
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
export function materiais(tamanho = PIXEL, ruidoCor = 0.04) {
  const k = tamanho + '|' + ruidoCor;
  if (!_mats.has(k)) _mats.set(k, [
    comRuidoVoxel(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 }), tamanho, ruidoCor),
    comRuidoVoxel(new THREE.MeshBasicMaterial({ vertexColors: true }), tamanho, ruidoCor),
  ]);
  return _mats.get(k);
}
export const MATERIAIS = materiais(PIXEL);

export function malha(voxels, opcoes = {}) {
  const geo = voxels.geometria(opcoes);
  const m = new THREE.Mesh(geo, materiais(geo.userData.tamanho, opcoes.ruidoCor));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// ---------- instâncias com nível de detalhe ----------
// niveis: [{ geometria, ate: distância máx. (m), sombra: bool }, ...] do mais detalhado ao menos.
// Uma geometria null num nível = não desenha (ex.: grama some ao longe).
// Uso:
//   const arv = new InstanciasLOD(cena, niveis);
//   arv.adicionar(x, y, z, rotY, escala);  … (quantas quiser)
//   arv.finalizar();
//   // no loop (a cada ~0,2 s basta):  arv.atualizar(camera.position);
export class InstanciasLOD {
  constructor(cena, niveis) { this.cena = cena; this.niveis = niveis; this.itens = []; this.malhas = []; }
  adicionar(x, y, z, rotY = 0, escala = 1) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY, 0)), new THREE.Vector3(escala, escala, escala));
    this.itens.push({ m, p: new THREE.Vector3(x, y, z) });
    return this;
  }
  finalizar() {
    const n = this.itens.length;
    this.malhas = this.niveis.map(nv => {
      if (!nv.geometria) return null;
      const im = new THREE.InstancedMesh(nv.geometria, materiais(nv.geometria.userData.tamanho), n);
      im.castShadow = nv.sombra !== false; im.receiveShadow = true; im.count = 0;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false;   // as instâncias se espalham; o LOD já limita o custo
      this.cena.add(im);
      return im;
    });
    return this;
  }
  atualizar(posCamera) {
    const cont = this.malhas.map(() => 0);
    for (const it of this.itens) {
      const d = it.p.distanceTo(posCamera);
      let i = this.niveis.findIndex(nv => d <= nv.ate);
      if (i < 0) continue;
      const im = this.malhas[i];
      if (!im) continue;
      im.setMatrixAt(cont[i]++, it.m);
    }
    this.malhas.forEach((im, i) => { if (im) { im.count = cont[i]; im.instanceMatrix.needsUpdate = true; } });
  }
}
