/** Cor RGB linear [r, g, b] (0..1).
 * @typedef {[number, number, number]} RGB */
/** Qualquer cor aceita: 'A0703A', '#A0703A', número 0xA0703A ou [r, g, b].
 * @typedef {string | number | number[]} CorEntrada */
/**
 * Converte uma cor de entrada em [r, g, b] (arrays passam sem cópia).
 * @param {CorEntrada} h
 * @returns {number[]}
 */
export function cor(h: CorEntrada): number[];
/**
 * Hash determinístico de inteiros → número em [0, 1).
 * @param {number} x @param {number} [y] @param {number} [z] @param {number} [s] semente
 * @returns {number}
 */
export function hash(x: number, y?: number, z?: number, s?: number): number;
/**
 * Gerador pseudoaleatório determinístico (xorshift): cada chamada devolve um número em [0, 1).
 * @param {number} [semente]
 * @returns {() => number}
 */
export function aleatorio(semente?: number): () => number;
/**
 * Ruído de valor 3D suave, em [0, 1).
 * @param {number} x @param {number} y @param {number} z
 * @param {number} [escala] tamanho da célula em voxels @param {number} [s] semente
 * @returns {number}
 */
export function ruido(x: number, y: number, z: number, escala?: number, s?: number): number;
export function misturar(a: CorEntrada, b: CorEntrada, t: number): number[];
export function escurecer(c: CorEntrada, f: number): number[];
/**
 * Cor RGB linear [r, g, b] (0..1).
 */
export type RGB = [number, number, number];
/**
 * Qualquer cor aceita: 'A0703A', '#A0703A', número 0xA0703A ou [r, g, b].
 */
export type CorEntrada = string | number | number[];
