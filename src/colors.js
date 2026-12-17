// @ts-check
// colors.js — cores e aleatoriedade determinística do motor voxel.
// Os nomes em português (cor, misturar, escurecer, aleatorio, ruido) continuam exportados como apelidos obsoletos.

import * as THREE from 'three';

// ---------- cores ----------
const _c = new THREE.Color();
/** Cor RGB linear [r, g, b] (0..1).
 * @typedef {[number, number, number]} RGB */
/** Qualquer cor aceita: 'A0703A', '#A0703A', número 0xA0703A ou [r, g, b].
 * @typedef {string | number | number[]} ColorInput */
/** @deprecated Use ColorInput.
 * @typedef {ColorInput} CorEntrada */

/**
 * Converte uma cor de entrada em [r, g, b] (arrays passam sem cópia).
 * @param {ColorInput} input
 * @returns {number[]}
 */
export function color(input) {
  if (Array.isArray(input)) return input;
  if (typeof input === 'string') _c.set(input[0] === '#' ? input : '#' + input);
  else _c.set(input);
  return [_c.r, _c.g, _c.b];
}
/**
 * Interpola entre duas cores (t limitado a 0..1).
 * @param {ColorInput} a @param {ColorInput} b @param {number} t
 * @returns {number[]}
 */
export const mix = (a, b, t) => {
  a = color(a); b = color(b); t = Math.min(1, Math.max(0, t));
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
};
/**
 * Multiplica a cor por um fator (< 1 escurece).
 * @param {ColorInput} c @param {number} factor
 * @returns {number[]}
 */
export const darken = (c, factor) => { c = color(c); return [c[0] * factor, c[1] * factor, c[2] * factor]; };

// ---------- aleatoriedade determinística ----------
/**
 * Hash determinístico de inteiros → número em [0, 1).
 * @param {number} x @param {number} [y] @param {number} [z] @param {number} [seed] semente
 * @returns {number}
 */
export function hash(x, y = 0, z = 0, seed = 0) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647 + seed * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
/**
 * Gerador pseudoaleatório determinístico (xorshift): cada chamada devolve um número em [0, 1).
 * @param {number} [seed] semente
 * @returns {() => number}
 */
export function seededRandom(seed = 1) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
}
/**
 * Ruído de valor 3D suave, em [0, 1).
 * @param {number} x @param {number} y @param {number} z
 * @param {number} [scale] tamanho da célula em voxels @param {number} [seed] semente
 * @returns {number}
 */
export function noise(x, y, z, scale = 4, seed = 0) {
  x /= scale; y /= scale; z /= scale;
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const fx = x - xi, fy = y - yi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t;
  const h = (i, j, k) => hash(xi + i, yi + j, zi + k, seed);
  return l(l(l(h(0, 0, 0), h(1, 0, 0), u), l(h(0, 1, 0), h(1, 1, 0), u), v),
           l(l(h(0, 0, 1), h(1, 0, 1), u), l(h(0, 1, 1), h(1, 1, 1), u), v), w);
}

// ---------- apelidos obsoletos ----------
/** @deprecated Use color. */
export const cor = color;
/** @deprecated Use mix. */
export const misturar = mix;
/** @deprecated Use darken. */
export const escurecer = darken;
/** @deprecated Use seededRandom. */
export const aleatorio = seededRandom;
/** @deprecated Use noise. */
export const ruido = noise;
