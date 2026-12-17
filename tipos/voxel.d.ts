/**
 * Ponto (px, py) dentro de um polígono 2D [[x, y], ...] (regra par-ímpar).
 * @param {number} px @param {number} py
 * @param {number[][]} pts vértices [[x, y], ...]
 * @returns {boolean}
 */
export function insidePolygon(px: number, py: number, pts: number[][]): boolean;
/**
 * Par de materiais [com iluminação, sem iluminação (brilho)] para um tamanho de voxel; um par por combinação.
 * @param {number} [size] @param {number} [colorNoise] intensidade da variação de brilho por voxel
 * @returns {THREE.Material[]}
 */
export function materials(size?: number, colorNoise?: number): THREE.Material[];
/** Materiais do tamanho padrão (PIXEL), criados só no primeiro uso. @returns {THREE.Material[]} */
export function defaultMaterials(): THREE.Material[];
/**
 * Gera a THREE.Mesh pronta para a cena (geometria + materiais compartilhados, com sombras).
 * @param {Voxels} voxels
 * @param {MeshOptions} [options]
 * @returns {THREE.Mesh}
 */
export function mesh(voxels: Voxels, options?: MeshOptions): THREE.Mesh;
export * from "./colors.js";
/** Tamanho de 1 voxel padrão em metros (2,5 cm). */
export const PIXEL: 0.025;
/** Faixa de coordenadas inteiras aceita em cada eixo (−65536 a 65535, inclusive). Fora dela, set() lança RangeError. */
export const COORD_LIMITS: Readonly<{
    min: -65536;
    max: 65535;
}>;
export function dentroPoligono(px: number, py: number, pts: number[][]): boolean;
/** Um voxel: posição inteira, cor [r, g, b] linear e `glow` (material sem iluminação, ex.: chamas). */
export class Voxel {
    /** @param {number} x @param {number} y @param {number} z @param {number[]} color @param {boolean} glow */
    constructor(x: number, y: number, z: number, color: number[], glow: boolean);
    x: number;
    y: number;
    z: number;
    color: number[];
    glow: boolean;
    set c(v: number[]);
    /** @deprecated Use color. @type {number[]} */
    get c(): number[];
    set g(v: boolean);
    /** @deprecated Use glow. @type {boolean} */
    get g(): boolean;
}
/** Grade esparsa de voxels inteiros (X direita, Y cima, Z frente). Os métodos de desenho são encadeáveis.
 * Coordenadas aceitas: ver COORD_LIMITS (−65536 a 65535 em cada eixo). */
export class Voxels {
    /** @type {Map<number, Voxel>} */
    cells: Map<number, Voxel>;
    /** Deslocamento (em voxels) da origem usado na última geometry(); ver localPoint. @type {number[]} */
    offset: number[];
    /** @deprecated Use cells. @type {Map<number, Voxel>} */
    get v(): Map<number, Voxel>;
    set deslocamento(d: number[]);
    /** @deprecated Use offset. @type {number[]} */
    get deslocamento(): number[];
    /** Coloca um voxel (substitui o existente). Lança RangeError fora de COORD_LIMITS.
     * @param {number} x @param {number} y @param {number} z @param {ColorOrFn} c @param {boolean} [glow]
     * @returns {this} */
    set(x: number, y: number, z: number, c: ColorOrFn, glow?: boolean): this;
    /** Há voxel nessa posição? @param {number} x @param {number} y @param {number} z @returns {boolean} */
    has(x: number, y: number, z: number): boolean;
    /** O voxel nessa posição, se houver. @param {number} x @param {number} y @param {number} z @returns {Voxel | undefined} */
    get(x: number, y: number, z: number): Voxel | undefined;
    /** Remove o voxel. @param {number} x @param {number} y @param {number} z @returns {this} */
    delete(x: number, y: number, z: number): this;
    /** Preenche uma caixa: (x0,y0,z0) inclusivo até (x1,y1,z1) exclusivo.
     * @param {number} x0 @param {number} y0 @param {number} z0 @param {number} x1 @param {number} y1 @param {number} z1 @param {ColorOrFn} c @param {boolean} [glow]
     * @returns {this} */
    box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: ColorOrFn, glow?: boolean): this;
    /** Preenche um elipsoide de centro (cx,cy,cz) e raios (rx,ry,rz); `warp(x,y,z)` soma ao raio normalizado.
     * @param {number} cx @param {number} cy @param {number} cz @param {number} rx @param {number} ry @param {number} rz @param {ColorOrFn} c @param {boolean} [glow] @param {((x: number, y: number, z: number) => number) | null} [warp]
     * @returns {this} */
    ellipsoid(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, c: ColorOrFn, glow?: boolean, warp?: ((x: number, y: number, z: number) => number) | null): this;
    /** Cilindro vertical de y0 (incl.) a y1 (excl.); `radius` pode ser função de y.
     * @param {number} cx @param {number} cz @param {number} y0 @param {number} y1 @param {number | ((y: number) => number)} radius @param {ColorOrFn} c @param {boolean} [glow]
     * @returns {this} */
    cylinder(cx: number, cz: number, y0: number, y1: number, radius: number | ((y: number) => number), c: ColorOrFn, glow?: boolean): this;
    /** Tubo de A a B com raio de r0 a r1.
     * @param {number} ax @param {number} ay @param {number} az @param {number} bx @param {number} by @param {number} bz @param {number} r0 @param {number} r1 @param {ColorOrFn} c @param {boolean} [glow]
     * @returns {this} */
    line(ax: number, ay: number, az: number, bx: number, by: number, bz: number, r0: number, r1: number, c: ColorOrFn, glow?: boolean): this;
    /** Repinta os voxels existentes: fn(x, y, z, corAtual) → cor nova (null/undefined mantém a atual).
     * @param {(x: number, y: number, z: number, c: number[]) => import('./colors.js').ColorInput | null | undefined} fn
     * @returns {this} */
    paint(fn: (x: number, y: number, z: number, c: number[]) => import("./colors.js").ColorInput | null | undefined): this;
    /** Tubo por uma sequência de pontos [[x,y,z], ...], com raio de r0 a r1.
     * `c` pode ser função (x, y, z, t) com t = posição (0..1) do segmento ao longo da curva.
     * @param {number[][]} pts @param {number} r0 @param {number} r1 @param {import('./colors.js').ColorInput | ((x: number, y: number, z: number, t: number) => import('./colors.js').ColorInput | null | undefined)} c @param {boolean} [glow]
     * @returns {this} */
    curve(pts: number[][], r0: number, r1: number, c: import("./colors.js").ColorInput | ((x: number, y: number, z: number, t: number) => import("./colors.js").ColorInput | null | undefined), glow?: boolean): this;
    /** Caixa envolvente: min inclusivo, max exclusivo (em voxels). Vazio: min = +Infinity, max = −Infinity.
     * @returns {{ min: number[], max: number[] }} */
    bounds(): {
        min: number[];
        max: number[];
    };
    /** Converte um ponto em voxels para coordenadas locais da malha (vale após geometry()/mesh()).
     * @param {number} x @param {number} y @param {number} z @param {number} [size]
     * @returns {THREE.Vector3} */
    localPoint(x: number, y: number, z: number, size?: number): THREE.Vector3;
    /** Versão de baixo detalhe: cada bloco f×f×f vira um voxel (cor média), se estiver ao menos `fill` ocupado.
     * A malha resultante deve ser gerada com size*f.
     * @param {number} [f] fator de redução @param {number} [fill] fração mínima de ocupação
     * @returns {Voxels} */
    reduce(f?: number, fill?: number): Voxels;
    /** Modelo sem voxels devolve uma BufferGeometry vazia (sem vértices).
     * @param {GeometryOptions} [options]
     * @returns {THREE.BufferGeometry} (userData.size = tamanho do voxel; userData.tamanho é apelido obsoleto) */
    geometry(options?: GeometryOptions): THREE.BufferGeometry;
    /** @deprecated Use has. @param {number} x @param {number} y @param {number} z @returns {boolean} */
    tem(x: number, y: number, z: number): boolean;
    /** @deprecated Use get. @param {number} x @param {number} y @param {number} z @returns {Voxel | undefined} */
    obter(x: number, y: number, z: number): Voxel | undefined;
    /** @deprecated Use delete. @param {number} x @param {number} y @param {number} z @returns {this} */
    apagar(x: number, y: number, z: number): this;
    /** @deprecated Use box. @param {Parameters<Voxels['box']>} a @returns {this} */
    caixa(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: ColorOrFn, glow?: boolean): this;
    /** @deprecated Use ellipsoid. @param {Parameters<Voxels['ellipsoid']>} a @returns {this} */
    elipsoide(cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, c: ColorOrFn, glow?: boolean, warp?: (x: number, y: number, z: number) => number): this;
    /** @deprecated Use cylinder. @param {Parameters<Voxels['cylinder']>} a @returns {this} */
    cilindro(cx: number, cz: number, y0: number, y1: number, radius: number | ((y: number) => number), c: ColorOrFn, glow?: boolean): this;
    /** @deprecated Use line. @param {Parameters<Voxels['line']>} a @returns {this} */
    linha(ax: number, ay: number, az: number, bx: number, by: number, bz: number, r0: number, r1: number, c: ColorOrFn, glow?: boolean): this;
    /** @deprecated Use paint. @param {Parameters<Voxels['paint']>} a @returns {this} */
    pintar(fn: (x: number, y: number, z: number, c: number[]) => import("./colors.js").ColorInput | null | undefined): this;
    /** @deprecated Use curve. @param {Parameters<Voxels['curve']>} a @returns {this} */
    curva(pts: number[][], r0: number, r1: number, c: import("./colors.js").ColorInput | ((x: number, y: number, z: number, t: number) => import("./colors.js").ColorInput | null | undefined), glow?: boolean): this;
    /** @deprecated Use bounds. @returns {{ min: number[], max: number[] }} */
    limites(): {
        min: number[];
        max: number[];
    };
    /** @deprecated Use localPoint. @param {Parameters<Voxels['localPoint']>} a @returns {THREE.Vector3} */
    pontoLocal(x: number, y: number, z: number, size?: number): THREE.Vector3;
    /** @deprecated Use reduce. @param {Parameters<Voxels['reduce']>} a @returns {Voxels} */
    reduzir(f?: number, fill?: number): Voxels;
    /** @deprecated Use geometry. @param {GeometryOptions} [options] @returns {THREE.BufferGeometry} */
    geometria(options?: GeometryOptions): THREE.BufferGeometry;
}
/**
 * Materiais do tamanho padrão (PIXEL), como array. É um proxy preguiçoso: nada é criado ao importar o módulo,
 * e os materiais só nascem no primeiro acesso (MATERIALS[0], MATERIALS.length, iteração…).
 * Prefira defaultMaterials() ou materials().
 * @type {THREE.Material[]}
 */
export const MATERIALS: THREE.Material[];
export function materiais(size?: number, colorNoise?: number): THREE.Material[];
/** @deprecated Use MATERIALS. @type {THREE.Material[]} */
export const MATERIAIS: THREE.Material[];
export function malha(voxels: Voxels, options?: MeshOptions): THREE.Mesh;
/**
 * Cor por voxel: valor fixo ou função (x, y, z) → cor (null/undefined = não coloca o voxel).
 */
export type ColorOrFn = import("./colors.js").ColorInput | ((x: number, y: number, z: number) => import("./colors.js").ColorInput | null | undefined);
export type CorOuFuncao = ColorOrFn;
/**
 * Opções de geometry(). Os nomes antigos (`tamanho`, `origem`, `quantizar`, `assarRuido`) ainda são aceitos (obsoletos).
 */
export type GeometryOptions = {
    /**
     * tamanho do voxel em metros (padrão PIXEL)
     */
    size?: number;
    /**
     * 'base' (padrão: centro em X/Z, chão em y=0), 'center' ou 'none'
     */
    origin?: "base" | "center" | "none";
    /**
     * níveis por canal de cor (padrão 40; 0 desliga)
     */
    quantize?: number;
    /**
     * grava variação de brilho (±) nas cores, sem juntar faces (padrão 0)
     */
    bakeNoise?: number;
    /**
     * OBSOLETO: use size
     */
    tamanho?: number;
    /**
     * OBSOLETO: use origin
     */
    origem?: "base" | "centro" | "nenhuma" | "center" | "none";
    /**
     * OBSOLETO: use quantize
     */
    quantizar?: number;
    /**
     * OBSOLETO: use bakeNoise
     */
    assarRuido?: number;
};
/**
 * Opções de mesh(): as de geometry() mais `colorNoise` (antigo `ruidoCor`, obsoleto).
 */
export type MeshOptions = GeometryOptions & {
    colorNoise?: number;
    ruidoCor?: number;
};
import * as THREE from 'three';
