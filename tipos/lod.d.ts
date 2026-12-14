/**
 * @typedef {{ geometria: THREE.BufferGeometry | null, ate: number, sombra?: boolean }} NivelLOD
 * Um nível de detalhe: geometria (null = não desenha), distância máxima em metros e se projeta sombra.
 */
export class InstanciasLOD {
    /**
     * @param {THREE.Object3D} cena onde as malhas instanciadas serão adicionadas
     * @param {NivelLOD[]} niveis do mais detalhado ao menos detalhado
     */
    constructor(cena: THREE.Object3D, niveis: NivelLOD[]);
    cena: THREE.Object3D<THREE.Object3DEventMap>;
    niveis: NivelLOD[];
    itens: any[];
    malhas: any[];
    /** Registra uma instância. Encadeável.
     * @param {number} x @param {number} y @param {number} z
     * @param {number} [rotY] rotação em Y (rad) @param {number} [escala] */
    adicionar(x: number, y: number, z: number, rotY?: number, escala?: number): this;
    /** Cria as InstancedMesh (uma por nível) e as adiciona à cena. Chame depois de adicionar tudo. */
    finalizar(): this;
    /** Reescolhe o nível de cada instância pela distância à câmera (a cada ~0,2 s basta).
     * @param {THREE.Vector3} posCamera */
    atualizar(posCamera: THREE.Vector3): void;
}
/**
 * Um nível de detalhe: geometria (null = não desenha), distância máxima em metros e se projeta sombra.
 */
export type NivelLOD = {
    geometria: THREE.BufferGeometry | null;
    ate: number;
    sombra?: boolean;
};
import * as THREE from 'three';
