// @ts-check
// objetos.js — define objetos de cenário a partir de uma fábrica de voxels.
//
//   const arvore = definirObjeto(({ semente = 1 } = {}) => ({ voxels, tamanho: 2 * PIXEL }));
//   const malha = arvore.criar({ semente: 3 });              // THREE.Mesh
//   const lod = arvore.niveis({ semente: 3 });               // níveis para InstanciasLOD

import { malha } from './voxel.js';

/**
 * Transforma uma fábrica de voxels num objeto com `criar` e `niveis`.
 * A fábrica recebe as opções e devolve { voxels, tamanho, luz? }, onde `luz` é um ponto
 * [x, y, z] em voxels (convertido para coordenadas locais em mesh.userData.luz).
 * @template O
 * @param {(opcoes?: O) => { voxels: import('./voxel.js').Voxels, tamanho: number, luz?: number[] }} fabrica
 */
export function definirObjeto(fabrica) {
  return {
    /** Cria a malha. Extras (como o ponto de luz) vão em mesh.userData. */
    criar(opcoes = /** @type {O} */ ({})) {
      const r = fabrica(opcoes);
      const m = malha(r.voxels, { tamanho: r.tamanho });
      if (r.luz) m.userData.luz = r.voxels.pontoLocal(r.luz[0], r.luz[1], r.luz[2], r.tamanho);
      return m;
    },
    /**
     * Níveis de detalhe para InstanciasLOD.
     * lista: [fator de redução, distância máx. (m), projeta sombra?]. Fator 0 = não desenha nessa faixa.
     * @param {O} [opcoes]
     * @param {Array<[number, number, boolean?]>} [lista]
     * @returns {{ ate: number, sombra: boolean, geometria: import('three').BufferGeometry | null }[]}
     */
    niveis(opcoes = /** @type {O} */ ({}), lista = [[1, 20, true], [2, 45, true], [4, 90, false]]) {
      const r = fabrica(opcoes);
      return lista.map(([f, ate, sombra = true]) => ({
        ate, sombra,
        geometria: f ? (f === 1 ? r.voxels : r.voxels.reduzir(f)).geometria({ tamanho: r.tamanho * f }) : null,
      }));
    },
  };
}
