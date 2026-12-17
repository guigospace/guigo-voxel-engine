// @ts-check
// objects.js — define objetos de cenário a partir de uma fábrica de voxels.
//
//   const tree = defineObject(({ seed = 1 } = {}) => ({ voxels, size: 2 * PIXEL }));
//   const mesh = tree.create({ seed: 3 });             // THREE.Mesh
//   const lod = tree.levels({ seed: 3 });              // níveis para LODInstances

import { mesh } from './voxel.js';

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
export function defineObject(factory) {
  /** @param {O} options */
  const build = (options) => {
    const r = factory(options);
    return { voxels: r.voxels, size: r.size ?? r.tamanho ?? 0, light: r.light ?? r.luz };
  };
  /** Cria a malha. Extras (como o ponto de luz) vão em mesh.userData.
   * @param {O} [options] */
  const create = (options = /** @type {O} */ ({})) => {
    const r = build(options);
    const m = mesh(r.voxels, { size: r.size });
    if (r.light) { m.userData.light = r.voxels.localPoint(r.light[0], r.light[1], r.light[2], r.size); m.userData.luz = m.userData.light; }
    return m;
  };
  /**
   * Níveis de detalhe para LODInstances.
   * list: [fator de redução, distância máx. (m), projeta sombra?]. Fator 0 = não desenha nessa faixa.
   * @param {O} [options]
   * @param {Array<[number, number, boolean?]>} [list]
   * @returns {{ maxDistance: number, shadow: boolean, geometry: import('three').BufferGeometry | null }[]}
   */
  const levels = (options = /** @type {O} */ ({}), list = [[1, 20, true], [2, 45, true], [4, 90, false]]) => {
    const r = build(options);
    return list.map(([f, maxDistance, shadow = true]) => ({
      maxDistance, shadow,
      geometry: f ? (f === 1 ? r.voxels : r.voxels.reduce(f)).geometry({ size: r.size * f }) : null,
    }));
  };
  return {
    create, levels,
    /** @deprecated Use create. @param {O} [options] */
    criar: (options) => create(options),
    /** @deprecated Use levels (devolve também as chaves antigas ate/sombra/geometria). @param {O} [options] @param {Array<[number, number, boolean?]>} [list] */
    niveis: (options, list) => levels(options, list).map((l) => ({ ...l, ate: l.maxDistance, sombra: l.shadow, geometria: l.geometry })),
  };
}

/** @deprecated Use defineObject. @template O @param {(options?: O) => ObjectParts} factory */
export const definirObjeto = (factory) => defineObject(factory);
