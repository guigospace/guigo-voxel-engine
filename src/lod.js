// @ts-check
// lod.js — instâncias com nível de detalhe.

import * as THREE from 'three';
import { materials } from './voxel.js';

// ---------- instâncias com nível de detalhe ----------
// levels: [{ geometry, maxDistance, shadow }, ...] do mais detalhado ao menos.
// Uma geometry null num nível = não desenha (ex.: grama some ao longe).
// Uso:
//   const trees = new LODInstances(scene, levels);
//   trees.add(x, y, z, rotY, scale);  … (quantas quiser)
//   trees.finalize();
//   // no loop (a cada ~0,2 s basta):  trees.update(camera.position);
/**
 * Um nível de detalhe: geometria (null = não desenha), distância máxima em metros e se projeta sombra.
 * Os nomes antigos (`geometria`, `ate`, `sombra`) ainda são aceitos (obsoletos).
 * @typedef {object} LODLevel
 * @property {THREE.BufferGeometry | null} [geometry]
 * @property {number} [maxDistance]
 * @property {boolean} [shadow]
 * @property {THREE.BufferGeometry | null} [geometria] OBSOLETO: use geometry
 * @property {number} [ate] OBSOLETO: use maxDistance
 * @property {boolean} [sombra] OBSOLETO: use shadow
 */
/** @deprecated Use LODLevel.
 * @typedef {LODLevel} NivelLOD */

/** @param {LODLevel} l */
function normalizeLevel(l) {
  return {
    geometry: l.geometry !== undefined ? l.geometry : (l.geometria ?? null),
    maxDistance: l.maxDistance ?? l.ate ?? 0,
    shadow: l.shadow ?? l.sombra,
  };
}

export class LODInstances {
  /**
   * @param {THREE.Object3D} scene onde as malhas instanciadas serão adicionadas
   * @param {LODLevel[]} levels do mais detalhado ao menos detalhado
   */
  constructor(scene, levels) {
    this.scene = scene; this.levels = levels.map(normalizeLevel);
    /** @type {{ m: THREE.Matrix4, p: THREE.Vector3 }[]} */
    this.items = [];
    /** @type {(THREE.InstancedMesh | null)[]} */
    this.meshes = [];
  }
  /** Registra uma instância. Encadeável.
   * @param {number} x @param {number} y @param {number} z
   * @param {number} [rotY] rotação em Y (rad) @param {number} [scale]
   * @returns {this} */
  add(x, y, z, rotY = 0, scale = 1) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY, 0)), new THREE.Vector3(scale, scale, scale));
    this.items.push({ m, p: new THREE.Vector3(x, y, z) });
    return this;
  }
  /** Cria as InstancedMesh (uma por nível) e as adiciona à cena. Chame depois de adicionar tudo.
   * @returns {this} */
  finalize() {
    const n = this.items.length;
    this.meshes = this.levels.map(lv => {
      if (!lv.geometry) return null;
      const im = new THREE.InstancedMesh(lv.geometry, materials(lv.geometry.userData.size ?? lv.geometry.userData.tamanho), n);
      im.castShadow = lv.shadow !== false; im.receiveShadow = true; im.count = 0;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false;   // as instâncias se espalham; o LOD já limita o custo
      this.scene.add(im);
      return im;
    });
    return this;
  }
  /** Reescolhe o nível de cada instância pela distância à câmera (a cada ~0,2 s basta).
   * @param {THREE.Vector3} cameraPos */
  update(cameraPos) {
    const counts = this.meshes.map(() => 0);
    for (const it of this.items) {
      const d = it.p.distanceTo(cameraPos);
      const i = this.levels.findIndex(lv => d <= lv.maxDistance);
      if (i < 0) continue;
      const im = this.meshes[i];
      if (!im) continue;
      im.setMatrixAt(counts[i]++, it.m);
    }
    this.meshes.forEach((im, i) => { if (im) { im.count = counts[i]; im.instanceMatrix.needsUpdate = true; } });
  }

  // ---------- apelidos obsoletos ----------
  /** @deprecated Use scene. */ get cena() { return this.scene; }
  /** @deprecated Use levels. */ get niveis() { return this.levels; }
  /** @deprecated Use items. */ get itens() { return this.items; }
  /** @deprecated Use meshes. */ get malhas() { return this.meshes; }
  /** @deprecated Use add. @param {number} x @param {number} y @param {number} z @param {number} [rotY] @param {number} [scale] @returns {this} */
  adicionar(x, y, z, rotY, scale) { return this.add(x, y, z, rotY, scale); }
  /** @deprecated Use finalize. @returns {this} */
  finalizar() { return this.finalize(); }
  /** @deprecated Use update. @param {THREE.Vector3} cameraPos */
  atualizar(cameraPos) { return this.update(cameraPos); }
}

/** @deprecated Use LODInstances. */
export const InstanciasLOD = LODInstances;
