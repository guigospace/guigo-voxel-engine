export class LODInstances {
    /**
     * @param {THREE.Object3D} scene onde as malhas instanciadas serão adicionadas
     * @param {LODLevel[]} levels do mais detalhado ao menos detalhado
     */
    constructor(scene: THREE.Object3D, levels: LODLevel[]);
    scene: THREE.Object3D<THREE.Object3DEventMap>;
    levels: {
        geometry: THREE.BufferGeometry<THREE.NormalBufferAttributes, THREE.BufferGeometryEventMap>;
        maxDistance: number;
        shadow: boolean;
    }[];
    /** @type {{ m: THREE.Matrix4, p: THREE.Vector3 }[]} */
    items: {
        m: THREE.Matrix4;
        p: THREE.Vector3;
    }[];
    /** @type {(THREE.InstancedMesh | null)[]} */
    meshes: (THREE.InstancedMesh | null)[];
    /** Registra uma instância. Encadeável.
     * @param {number} x @param {number} y @param {number} z
     * @param {number} [rotY] rotação em Y (rad) @param {number} [scale]
     * @returns {this} */
    add(x: number, y: number, z: number, rotY?: number, scale?: number): this;
    /** Cria as InstancedMesh (uma por nível) e as adiciona à cena. Chame depois de adicionar tudo.
     * @returns {this} */
    finalize(): this;
    /** Reescolhe o nível de cada instância pela distância à câmera (a cada ~0,2 s basta).
     * @param {THREE.Vector3} cameraPos */
    update(cameraPos: THREE.Vector3): void;
    /** @deprecated Use scene. */ get cena(): THREE.Object3D<THREE.Object3DEventMap>;
    /** @deprecated Use levels. */ get niveis(): {
        geometry: THREE.BufferGeometry<THREE.NormalBufferAttributes, THREE.BufferGeometryEventMap>;
        maxDistance: number;
        shadow: boolean;
    }[];
    /** @deprecated Use items. */ get itens(): {
        m: THREE.Matrix4;
        p: THREE.Vector3;
    }[];
    /** @deprecated Use meshes. */ get malhas(): THREE.InstancedMesh<THREE.BufferGeometry<THREE.NormalBufferAttributes, THREE.BufferGeometryEventMap>, THREE.Material<THREE.MaterialEventMap> | THREE.Material<THREE.MaterialEventMap>[], THREE.Object3DEventMap>[];
    /** @deprecated Use add. @param {number} x @param {number} y @param {number} z @param {number} [rotY] @param {number} [scale] @returns {this} */
    adicionar(x: number, y: number, z: number, rotY?: number, scale?: number): this;
    /** @deprecated Use finalize. @returns {this} */
    finalizar(): this;
    /** @deprecated Use update. @param {THREE.Vector3} cameraPos */
    atualizar(cameraPos: THREE.Vector3): void;
}
/** @deprecated Use LODInstances. */
export const InstanciasLOD: typeof LODInstances;
/**
 * Um nível de detalhe: geometria (null = não desenha), distância máxima em metros e se projeta sombra.
 * Os nomes antigos (`geometria`, `ate`, `sombra`) ainda são aceitos (obsoletos).
 */
export type LODLevel = {
    geometry?: THREE.BufferGeometry | null;
    maxDistance?: number;
    shadow?: boolean;
    /**
     * OBSOLETO: use geometry
     */
    geometria?: THREE.BufferGeometry | null;
    /**
     * OBSOLETO: use maxDistance
     */
    ate?: number;
    /**
     * OBSOLETO: use shadow
     */
    sombra?: boolean;
};
export type NivelLOD = LODLevel;
import * as THREE from 'three';
