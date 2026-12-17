/**
 * Resultado da fábrica: `size` (antigo `tamanho`, obsoleto) é o tamanho do voxel; `light` (antigo `luz`)
 * é um ponto [x, y, z] opcional, em voxels.
 * @typedef {object} ObjectParts
 * @property {import('./voxel.js').Voxels} voxels
 * @property {number} [size]
 * @property {number[]} [light]
 * @property {number} [tamanho] OBSOLETO: use size
 * @property {number[]} [luz] OBSOLETO: use light
 */
/**
 * Transforma uma fábrica de voxels num objeto com `create` e `levels`.
 * A fábrica recebe as opções e devolve { voxels, size, light? }; `light` é convertido para coordenadas
 * locais em mesh.userData.light (também em userData.luz, obsoleto).
 * @template O
 * @param {(options?: O) => ObjectParts} factory
 */
export function defineObject<O>(factory: (options?: O) => ObjectParts): {
    create: (options?: O) => import("three").Mesh<import("three").BufferGeometry<import("three").NormalBufferAttributes, import("three").BufferGeometryEventMap>, import("three").Material<import("three").MaterialEventMap> | import("three").Material<import("three").MaterialEventMap>[], import("three").Object3DEventMap>;
    levels: (options?: O, list?: Array<[number, number, boolean?]>) => {
        maxDistance: number;
        shadow: boolean;
        geometry: import("three").BufferGeometry | null;
    }[];
    /** @deprecated Use create. @param {O} [options] */
    criar: (options?: O) => import("three").Mesh<import("three").BufferGeometry<import("three").NormalBufferAttributes, import("three").BufferGeometryEventMap>, import("three").Material<import("three").MaterialEventMap> | import("three").Material<import("three").MaterialEventMap>[], import("three").Object3DEventMap>;
    /** @deprecated Use levels (devolve também as chaves antigas ate/sombra/geometria). @param {O} [options] @param {Array<[number, number, boolean?]>} [list] */
    niveis: (options?: O, list?: Array<[number, number, boolean?]>) => {
        ate: number;
        sombra: boolean;
        geometria: import("three").BufferGeometry<import("three").NormalBufferAttributes, import("three").BufferGeometryEventMap>;
        maxDistance: number;
        shadow: boolean;
        geometry: import("three").BufferGeometry | null;
    }[];
};
export function definirObjeto<O>(factory: (options?: O) => ObjectParts): {
    create: (options?: O) => import("three").Mesh<import("three").BufferGeometry<import("three").NormalBufferAttributes, import("three").BufferGeometryEventMap>, import("three").Material<import("three").MaterialEventMap> | import("three").Material<import("three").MaterialEventMap>[], import("three").Object3DEventMap>;
    levels: (options?: O, list?: Array<[number, number, boolean?]>) => {
        maxDistance: number;
        shadow: boolean;
        geometry: import("three").BufferGeometry | null;
    }[];
    /** @deprecated Use create. @param {O} [options] */
    criar: (options?: O) => import("three").Mesh<import("three").BufferGeometry<import("three").NormalBufferAttributes, import("three").BufferGeometryEventMap>, import("three").Material<import("three").MaterialEventMap> | import("three").Material<import("three").MaterialEventMap>[], import("three").Object3DEventMap>;
    /** @deprecated Use levels (devolve também as chaves antigas ate/sombra/geometria). @param {O} [options] @param {Array<[number, number, boolean?]>} [list] */
    niveis: (options?: O, list?: Array<[number, number, boolean?]>) => {
        ate: number;
        sombra: boolean;
        geometria: import("three").BufferGeometry<import("three").NormalBufferAttributes, import("three").BufferGeometryEventMap>;
        maxDistance: number;
        shadow: boolean;
        geometry: import("three").BufferGeometry | null;
    }[];
};
/**
 * Resultado da fábrica: `size` (antigo `tamanho`, obsoleto) é o tamanho do voxel; `light` (antigo `luz`)
 * é um ponto [x, y, z] opcional, em voxels.
 */
export type ObjectParts = {
    voxels: import("./voxel.js").Voxels;
    size?: number;
    light?: number[];
    /**
     * OBSOLETO: use size
     */
    tamanho?: number;
    /**
     * OBSOLETO: use light
     */
    luz?: number[];
};
