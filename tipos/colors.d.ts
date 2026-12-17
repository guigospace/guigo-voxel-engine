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
export function color(input: ColorInput): number[];
/**
 * Hash determinístico de inteiros → número em [0, 1).
 * @param {number} x @param {number} [y] @param {number} [z] @param {number} [seed] semente
 * @returns {number}
 */
export function hash(x: number, y?: number, z?: number, seed?: number): number;
/**
 * Gerador pseudoaleatório determinístico (xorshift): cada chamada devolve um número em [0, 1).
 * @param {number} [seed] semente
 * @returns {() => number}
 */
export function seededRandom(seed?: number): () => number;
/**
 * Ruído de valor 3D suave, em [0, 1).
 * @param {number} x @param {number} y @param {number} z
 * @param {number} [scale] tamanho da célula em voxels @param {number} [seed] semente
 * @returns {number}
 */
export function noise(x: number, y: number, z: number, scale?: number, seed?: number): number;
export function mix(a: ColorInput, b: ColorInput, t: number): number[];
export function darken(c: ColorInput, factor: number): number[];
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
export function cor(input: ColorInput): number[];
export function misturar(a: ColorInput, b: ColorInput, t: number): number[];
export function escurecer(c: ColorInput, factor: number): number[];
/**
 * Gerador pseudoaleatório determinístico (xorshift): cada chamada devolve um número em [0, 1).
 * @param {number} [seed] semente
 * @returns {() => number}
 */
export function aleatorio(seed?: number): () => number;
/**
 * Ruído de valor 3D suave, em [0, 1).
 * @param {number} x @param {number} y @param {number} z
 * @param {number} [scale] tamanho da célula em voxels @param {number} [seed] semente
 * @returns {number}
 */
export function ruido(x: number, y: number, z: number, scale?: number, seed?: number): number;
/**
 * Cor RGB linear [r, g, b] (0..1).
 */
export type RGB = [number, number, number];
/**
 * Qualquer cor aceita: 'A0703A', '#A0703A', número 0xA0703A ou [r, g, b].
 */
export type ColorInput = string | number | number[];
export type CorEntrada = ColorInput;
