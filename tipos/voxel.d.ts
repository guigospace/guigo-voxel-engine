/**
 * @param {number} px @param {number} py
 * @param {number[][]} pts vértices [[x, y], ...]
 * @returns {boolean}
 */
export function dentroPoligono(px: number, py: number, pts: number[][]): boolean;
/**
 * Par de materiais [com iluminação, sem iluminação (brilho)] para um tamanho de voxel; um par por combinação.
 * @param {number} [tamanho] @param {number} [ruidoCor] intensidade da variação de brilho por voxel
 * @returns {THREE.Material[]}
 */
export function materiais(tamanho?: number, ruidoCor?: number): THREE.Material[];
/**
 * Gera a THREE.Mesh pronta para a cena (geometria + materiais compartilhados, com sombras).
 * @param {Voxels} voxels
 * @param {{ tamanho?: number, origem?: 'base' | 'centro' | 'nenhuma', quantizar?: number, assarRuido?: number, ruidoCor?: number }} [opcoes]
 * @returns {THREE.Mesh}
 */
export function malha(voxels: Voxels, opcoes?: {
    tamanho?: number;
    origem?: "base" | "centro" | "nenhuma";
    quantizar?: number;
    assarRuido?: number;
    ruidoCor?: number;
}): THREE.Mesh;
export * from "./cores.js";
/** Tamanho de 1 voxel padrão em metros (2,5 cm). */
export const PIXEL: 0.025;
/**
 * @typedef {{ x: number, y: number, z: number, c: number[], g: boolean }} Voxel
 * Cor de cada voxel: [r, g, b] linear; `g` = brilho (material sem iluminação, ex.: chamas).
 */
/** Cor por voxel: valor fixo ou função (x, y, z) → cor (null/undefined = não coloca o voxel).
 * @typedef {import('./cores.js').CorEntrada | ((x: number, y: number, z: number) => import('./cores.js').CorEntrada | null | undefined)} CorOuFuncao */
/** Grade esparsa de voxels inteiros (X direita, Y cima, Z frente). Os métodos de desenho são encadeáveis. */
export class Voxels {
    /** @type {Map<number, Voxel>} */
    v: Map<number, Voxel>;
    /** Deslocamento (em voxels) da origem usado na última geometria(); ver pontoLocal. @type {number[]} */
    deslocamento: number[];
    /** Coloca um voxel (substitui o existente).
     * @param {number} x @param {number} y @param {number} z @param {CorOuFuncao} c @param {boolean} [brilho]
     * @returns {this} */
    set(x: number, y: number, z: number, c: CorOuFuncao, brilho?: boolean): this;
    /** Há voxel nessa posição? @param {number} x @param {number} y @param {number} z @returns {boolean} */
    tem(x: number, y: number, z: number): boolean;
    /** O voxel nessa posição, se houver. @param {number} x @param {number} y @param {number} z @returns {Voxel | undefined} */
    obter(x: number, y: number, z: number): Voxel | undefined;
    /** Remove o voxel. @param {number} x @param {number} y @param {number} z @returns {this} */
    apagar(x: number, y: number, z: number): this;
    /** Preenche uma caixa: (x0,y0,z0) inclusivo até (x1,y1,z1) exclusivo.
     * @param {number} x0 @param {number} y0 @param {number} z0 @param {number} x1 @param {number} y1 @param {number} z1 @param {CorOuFuncao} c @param {boolean} [brilho]
     * @returns {this} */
    caixa(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: CorOuFuncao, brilho?: boolean): this;
    /** Preenche um elipsoide de centro (cx,cy,cz) e raios (rx,ry,rz); `deformar(x,y,z)` soma ao raio normalizado.
     * @param {number} cx @param {number} cy @param {number} cz @param {number} rx @param {number} ry @param {number} rz @param {CorOuFuncao} c @param {boolean} [brilho] @param {((x: number, y: number, z: number) => number) | null} [deformar]
     * @returns {this} */
    elipsoide(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, c: CorOuFuncao, brilho?: boolean, deformar?: ((x: number, y: number, z: number) => number) | null): this;
    /** Cilindro vertical de y0 (incl.) a y1 (excl.); `raio` pode ser função de y.
     * @param {number} cx @param {number} cz @param {number} y0 @param {number} y1 @param {number | ((y: number) => number)} raio @param {CorOuFuncao} c @param {boolean} [brilho]
     * @returns {this} */
    cilindro(cx: number, cz: number, y0: number, y1: number, raio: number | ((y: number) => number), c: CorOuFuncao, brilho?: boolean): this;
    /** Tubo de A a B com raio de r0 a r1.
     * @param {number} ax @param {number} ay @param {number} az @param {number} bx @param {number} by @param {number} bz @param {number} r0 @param {number} r1 @param {CorOuFuncao} c
     * @returns {this} */
    linha(ax: number, ay: number, az: number, bx: number, by: number, bz: number, r0: number, r1: number, c: CorOuFuncao): this;
    /** Repinta os voxels existentes: fn(x, y, z, corAtual) → cor nova (null/undefined mantém a atual).
     * @param {(x: number, y: number, z: number, c: number[]) => import('./cores.js').CorEntrada | null | undefined} fn
     * @returns {this} */
    pintar(fn: (x: number, y: number, z: number, c: number[]) => import("./cores.js").CorEntrada | null | undefined): this;
    /** Tubo por uma sequência de pontos [[x,y,z], ...], com raio de r0 a r1.
     * `c` pode ser função (x, y, z, t) com t = posição (0..1) do segmento ao longo da curva.
     * @param {number[][]} pts @param {number} r0 @param {number} r1 @param {import('./cores.js').CorEntrada | ((x: number, y: number, z: number, t: number) => import('./cores.js').CorEntrada | null | undefined)} c
     * @returns {this} */
    curva(pts: number[][], r0: number, r1: number, c: import("./cores.js").CorEntrada | ((x: number, y: number, z: number, t: number) => import("./cores.js").CorEntrada | null | undefined)): this;
    /** Caixa envolvente: min inclusivo, max exclusivo (em voxels).
     * @returns {{ min: number[], max: number[] }} */
    limites(): {
        min: number[];
        max: number[];
    };
    /** Converte um ponto em voxels para coordenadas locais da malha (vale após geometria()/malha()).
     * @param {number} x @param {number} y @param {number} z @param {number} [tamanho]
     * @returns {THREE.Vector3} */
    pontoLocal(x: number, y: number, z: number, tamanho?: number): THREE.Vector3;
    /** Versão de baixo detalhe: cada bloco f×f×f vira um voxel (cor média), se estiver ao menos `cheio` ocupado.
     * A malha resultante deve ser gerada com tamanho*f.
     * @param {number} [f] fator de redução @param {number} [cheio] fração mínima de ocupação
     * @returns {Voxels} */
    reduzir(f?: number, cheio?: number): Voxels;
    /** @param {{ tamanho?: number, origem?: 'base' | 'centro' | 'nenhuma', quantizar?: number, assarRuido?: number }} [opcoes]
     * @returns {THREE.BufferGeometry} (userData.tamanho = tamanho do voxel) */
    geometria({ tamanho, origem, quantizar, assarRuido }?: {
        tamanho?: number;
        origem?: "base" | "centro" | "nenhuma";
        quantizar?: number;
        assarRuido?: number;
    }): THREE.BufferGeometry;
}
/** Materiais do tamanho padrão (PIXEL). */
export const MATERIAIS: THREE.Material[];
/**
 * Cor de cada voxel: [r, g, b] linear; `g` = brilho (material sem iluminação, ex.: chamas).
 */
export type Voxel = {
    x: number;
    y: number;
    z: number;
    c: number[];
    g: boolean;
};
/**
 * Cor por voxel: valor fixo ou função (x, y, z) → cor (null/undefined = não coloca o voxel).
 */
export type CorOuFuncao = import("./cores.js").CorEntrada | ((x: number, y: number, z: number) => import("./cores.js").CorEntrada | null | undefined);
import * as THREE from 'three';
