// objetos.js — objetos de cenário medieval no estilo da Aventureira.
// Cada função devolve { voxels, tamanho, ...extras }. Use criar(nome, opções) para já ter a malha.
//
//   import { criar } from './objetos.js';
//   const arvore = criar('arvore', { semente: 3 });   // THREE.Mesh
//   cena.add(arvore);
//
// Tamanhos: PIXEL (2,5 cm) para objetos de mão/mobília; 2*PIXEL (5 cm) para árvores e pedras.

import { Voxels, malha, PIXEL, misturar, escurecer, hash, ruido, aleatorio } from '../src/voxel.js';

const PAL = {
  casca: 'A0703A', cascaE: '6B4423', cascaC: 'B98549',
  folhaE: '2C5E27', folha: '3E7D33', folhaC: '67A646', folhaB: '8FC45A',
  pedra: '8A8F96', pedraE: '5E636B', pedraC: 'AEB3B9', musgo: '5F8F3E',
  madeira: 'A8743E', madeiraE: '7A5026', madeiraC: 'C08A4E', ferro: '7D8691', ferroC: 'B9C1CA',
  grama: '5A9A3E', gramaC: '86C25A', gramaE: '3F7A2E',
  chama1: 'FFF2A6', chama2: 'FFC23A', chama3: 'FF7A1E', chama4: 'D8341C',
};

// ---------------- ÁRVORE (voxel 5 cm, ~3,5 m) ----------------
export function arvore({ semente = 1, altura = 46 } = {}) {
  const v = new Voxels(), r = aleatorio(semente);
  const h = altura + Math.floor(r() * 10);
  const casca = (x, y, z) => {
    const s = hash(x, 0, z, semente) ;
    let c = (x + z) % 3 === 0 ? PAL.cascaE : PAL.casca;
    if (s > 0.8) c = PAL.cascaC;
    return misturar(c, PAL.cascaE, 0.35 - y / h * 0.35);
  };
  // tronco afinando + raízes
  for (let y = 0; y < h; y++) {
    const rr = y < 3 ? 4.2 - y * 0.35 : 3.3 - (y / h) * 1.3;
    v.cilindro(0, 0, y, y + 1, rr, casca);
  }
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + r() * 0.6;
    v.linha(0, 1, 0, Math.cos(a) * 6, 0, Math.sin(a) * 6, 1.5, 0.6, PAL.cascaE);
  }
  // galhos e copas
  const copas = [[0, h + 2, 0, 13, 10, 13]];
  const ng = 3 + Math.floor(r() * 2);
  for (let i = 0; i < ng; i++) {
    const a = (i / ng) * Math.PI * 2 + r();
    const y0 = h * (0.55 + r() * 0.3), len = 8 + r() * 5;
    const ex = Math.cos(a) * len, ez = Math.sin(a) * len, ey = y0 + 5 + r() * 5;
    v.linha(0, y0, 0, ex, ey, ez, 1.4, 0.7, PAL.casca);
    copas.push([ex, ey + 3, ez, 8 + r() * 3, 6 + r() * 2, 8 + r() * 3]);
  }
  const folha = (x, y, z) => {
    const n = ruido(x, y, z, 3, semente);
    const t = Math.min(1, Math.max(0, (y - h + 4) / 18));
    let c = misturar(PAL.folhaE, PAL.folhaC, t * 0.9 + n * 0.25);
    if (hash(x, y, z, semente + 7) > 0.93) c = PAL.folhaB;
    return c;
  };
  for (const [cx, cy, cz, rx, ry, rz] of copas)
    v.elipsoide(cx, cy, cz, rx, ry, rz, folha, false, (x, y, z) => (ruido(x, y, z, 3.5, semente) - 0.5) * 0.55);
  return { voxels: v, tamanho: 2 * PIXEL };
}

// ---------------- PEDRA (voxel 5 cm) ----------------
export function pedra({ semente = 1, tamanho = 8 } = {}) {
  const v = new Voxels(), r = aleatorio(semente);
  const rx = tamanho * (0.9 + r() * 0.5), ry = tamanho * (0.75 + r() * 0.3), rz = tamanho * (0.8 + r() * 0.5);
  v.elipsoide(0, 0, 0, rx, ry, rz, (x, y, z) => {
    const n = ruido(x, y, z, 2.5, semente + 3);
    let c = misturar(PAL.pedraE, PAL.pedraC, (y + ry) / (2 * ry) * 0.8 + (n - 0.5) * 0.5);
    if (y > ry * 0.35 && ruido(x, 0, z, 3, semente + 9) > 0.55) c = misturar(PAL.musgo, c, 0.2);
    return c;
  }, false, (x, y, z) => (ruido(x, y, z, 3, semente) - 0.5) * 0.45 + (y < 0 ? 0 : 0));
  // achata a base (metade de baixo fica enterrada)
  for (const k of [...v.v.keys()]) if (v.v.get(k).y < -ry * 0.2) v.v.delete(k);
  return { voxels: v, tamanho: 2 * PIXEL };
}

// ---------------- CAIXOTE (voxel 2,5 cm, 60 cm) ----------------
export function caixote({ lado = 24 } = {}) {
  const v = new Voxels(), L = lado;
  v.caixa(0, 0, 0, L, L, L, (x, y, z) => {
    const ex = x === 0 || x === L - 1, ey = y === 0 || y === L - 1, ez = z === 0 || z === L - 1;
    const borda = (ex && ey) || (ex && ez) || (ey && ez);
    const perto = (a) => a <= 1 || a >= L - 2;
    const moldura = (perto(x) && perto(y)) || (perto(x) && perto(z)) || (perto(y) && perto(z));
    if (moldura) {
      if ((perto(x) + perto(y) + perto(z)) === 3 && borda) return PAL.ferro;          // cantoneira
      return borda ? PAL.madeiraE : misturar(PAL.madeiraE, PAL.madeira, 0.4);
    }
    // tábuas: linha escura a cada 6 voxels + travessa diagonal
    const fx = ex ? [z, y] : ez ? [x, y] : [x, z];
    const [a, b] = fx;
    if (Math.abs(a - b) <= 1 || Math.abs(a - (L - 1 - b)) <= 1) return misturar(PAL.madeira, PAL.madeiraE, 0.25);
    if (b % 6 === 0) return escurecer(PAL.madeira, 0.72);
    return (Math.floor(b / 6) % 2) ? PAL.madeira : PAL.madeiraC;
  });
  // pregos
  for (const a of [3, L - 4]) for (const b of [3, L - 4]) { v.set(a, b, L, PAL.ferroC); v.set(a, b, -1, PAL.ferroC); v.set(L, a, b, PAL.ferroC); v.set(-1, a, b, PAL.ferroC); }
  return { voxels: v, tamanho: PIXEL };
}

// ---------------- BARRIL (voxel 2,5 cm, ~70 cm) ----------------
export function barril({ altura = 28 } = {}) {
  const v = new Voxels(), H = altura;
  const raio = (y) => 8.2 + 1.6 * Math.sin(Math.PI * (y + 0.5) / H);
  for (let y = 0; y < H; y++) {
    const r = raio(y), aro = y === 3 || y === 4 || y === H - 5 || y === H - 4;
    v.cilindro(0, 0, y, y + 1, aro ? r + 0.7 : r, (x, yy, z) => {
      if (aro) return y % 2 ? PAL.ferro : PAL.ferroC;
      const ang = Math.atan2(z, x), aduela = Math.floor((ang + Math.PI) / (Math.PI * 2) * 16);
      const c = aduela % 2 ? PAL.madeira : PAL.madeiraC;
      if (Math.abs(((ang + Math.PI) / (Math.PI * 2) * 16) % 1) < 0.12) return escurecer(c, 0.7);
      return yy === H - 1 ? (Math.hypot(x, z) < r - 1.5 ? PAL.madeiraE : c) : c;
    });
  }
  return { voxels: v, tamanho: PIXEL };
}

// ---------------- TOCHA (voxel 2,5 cm, ~1,1 m) ----------------
// Extra: luz → ponto (em coordenadas locais da malha) para colocar uma PointLight.
export function tocha({ semente = 1 } = {}) {
  const v = new Voxels();
  v.caixa(-1, 0, -1, 1, 38, 1, (x, y) => (y % 7 === 0 ? PAL.madeiraE : PAL.madeira));
  v.caixa(-3, 38, -3, 3, 41, 3, (x, y, z) => (y === 38 ? PAL.ferro : PAL.ferroC));
  v.caixa(-2, 40, -2, 2, 41, 2, PAL.cascaE);
  for (let y = 41; y < 49; y++) {
    const r = 3 - (y - 41) * 0.36;
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) {
      if (Math.hypot(x + 0.5, z + 0.5) > r + hash(x, y, z, semente) * 0.8) continue;
      const t = (y - 41) / 8 + hash(x, y, z, semente + 1) * 0.3;
      const c = t < 0.3 ? PAL.chama1 : t < 0.6 ? PAL.chama2 : t < 0.85 ? PAL.chama3 : PAL.chama4;
      v.set(x, y, z, c, true);
    }
  }
  return { voxels: v, tamanho: PIXEL, luz: [0, 44, 0] };
}

// ---------------- CERCA (voxel 2,5 cm; segmento de ~1,8 m) ----------------
export function cerca({ vaos = 3 } = {}) {
  const v = new Voxels(), vao = 24;
  for (let i = 0; i <= vaos; i++) {
    const x0 = i * vao;
    v.caixa(x0, 0, -1, x0 + 3, 34, 2, (x, y) => (y > 30 ? PAL.madeiraC : misturar(PAL.madeiraE, PAL.madeira, y / 30)));
    v.caixa(x0 + 1, 34, -1, x0 + 2, 36, 1, PAL.madeiraC);
  }
  for (const y0 of [11, 25]) v.caixa(0, y0, 0, vaos * vao + 3, y0 + 3, 2, (x, y) => (x % 9 === 0 ? PAL.madeiraE : y === y0 + 2 ? PAL.madeiraC : PAL.madeira));
  return { voxels: v, tamanho: PIXEL };
}

// ---------------- TUFO DE GRAMA (voxel 2,5 cm) ----------------
export function tufoGrama({ semente = 1 } = {}) {
  const v = new Voxels(), r = aleatorio(semente);
  const n = 6 + Math.floor(r() * 5);
  for (let i = 0; i < n; i++) {
    const x = Math.floor((r() - 0.5) * 8), z = Math.floor((r() - 0.5) * 8), h = 3 + Math.floor(r() * 6);
    const dx = r() < 0.5 ? -1 : 1;
    for (let y = 0; y < h; y++) v.set(x + (y > h * 0.6 ? dx : 0), y, z, misturar(PAL.gramaE, PAL.gramaC, y / h));
  }
  return { voxels: v, tamanho: PIXEL };
}

const FABRICAS = { arvore, pedra, caixote, barril, tocha, cerca, tufoGrama };

// Cria a malha de um objeto. Extras (como o ponto de luz da tocha) vão em mesh.userData.
export function criar(nome, opcoes = {}) {
  const r = FABRICAS[nome](opcoes);
  const m = malha(r.voxels, { tamanho: r.tamanho });
  m.name = nome;
  if (r.luz) m.userData.luz = r.voxels.pontoLocal(...r.luz, r.tamanho);
  return m;
}

// Níveis de detalhe para InstanciasLOD.
// lista: [fator de redução, distância máx. (m), projeta sombra?]. Fator 0 = não desenha nessa faixa.
//   ex.: niveis('arvore', {semente: 2}, [[1, 18, true], [2, 40, true], [4, 90, false]])
export function niveis(nome, opcoes = {}, lista = [[1, 20, true], [2, 45, true], [4, 90, false]]) {
  const r = FABRICAS[nome](opcoes);
  return lista.map(([f, ate, sombra = true]) => ({
    ate, sombra,
    geometria: f ? (f === 1 ? r.voxels : r.voxels.reduzir(f)).geometria({ tamanho: r.tamanho * f }) : null,
  }));
}
