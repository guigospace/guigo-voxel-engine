/**
 * Transforma uma fábrica de voxels num objeto com `criar` e `niveis`.
 * A fábrica recebe as opções e devolve { voxels, tamanho, luz? }, onde `luz` é um ponto
 * [x, y, z] em voxels (convertido para coordenadas locais em mesh.userData.luz).
 * @template O
 * @param {(opcoes?: O) => { voxels: import('./voxel.js').Voxels, tamanho: number, luz?: number[] }} fabrica
 */
export function definirObjeto<O>(fabrica: (opcoes?: O) => {
    voxels: import("./voxel.js").Voxels;
    tamanho: number;
    luz?: number[];
}): {
    /** Cria a malha. Extras (como o ponto de luz) vão em mesh.userData. */
    criar(opcoes?: O): import("three").Mesh<import("three").BufferGeometry<import("three").NormalBufferAttributes>, import("three").Material | import("three").Material[], import("three").Object3DEventMap>;
    /**
     * Níveis de detalhe para InstanciasLOD.
     * lista: [fator de redução, distância máx. (m), projeta sombra?]. Fator 0 = não desenha nessa faixa.
     * @param {O} [opcoes]
     * @param {Array<[number, number, boolean?]>} [lista]
     * @returns {{ ate: number, sombra: boolean, geometria: import('three').BufferGeometry | null }[]}
     */
    niveis(opcoes?: O, lista?: Array<[number, number, boolean?]>): {
        ate: number;
        sombra: boolean;
        geometria: import("three").BufferGeometry | null;
    }[];
};
