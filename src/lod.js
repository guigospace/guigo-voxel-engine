// @ts-check
// lod.js — instâncias com nível de detalhe.

import * as THREE from 'three';
import { materiais } from './voxel.js';

// ---------- instâncias com nível de detalhe ----------
// niveis: [{ geometria, ate: distância máx. (m), sombra: bool }, ...] do mais detalhado ao menos.
// Uma geometria null num nível = não desenha (ex.: grama some ao longe).
// Uso:
//   const arv = new InstanciasLOD(cena, niveis);
//   arv.adicionar(x, y, z, rotY, escala);  … (quantas quiser)
//   arv.finalizar();
//   // no loop (a cada ~0,2 s basta):  arv.atualizar(camera.position);
/**
 * @typedef {{ geometria: THREE.BufferGeometry | null, ate: number, sombra?: boolean }} NivelLOD
 * Um nível de detalhe: geometria (null = não desenha), distância máxima em metros e se projeta sombra.
 */
export class InstanciasLOD {
  /**
   * @param {THREE.Object3D} cena onde as malhas instanciadas serão adicionadas
   * @param {NivelLOD[]} niveis do mais detalhado ao menos detalhado
   */
  constructor(cena, niveis) { this.cena = cena; this.niveis = niveis; this.itens = []; this.malhas = []; }
  /** Registra uma instância. Encadeável.
   * @param {number} x @param {number} y @param {number} z
   * @param {number} [rotY] rotação em Y (rad) @param {number} [escala] */
  adicionar(x, y, z, rotY = 0, escala = 1) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rotY, 0)), new THREE.Vector3(escala, escala, escala));
    this.itens.push({ m, p: new THREE.Vector3(x, y, z) });
    return this;
  }
  /** Cria as InstancedMesh (uma por nível) e as adiciona à cena. Chame depois de adicionar tudo. */
  finalizar() {
    const n = this.itens.length;
    this.malhas = this.niveis.map(nv => {
      if (!nv.geometria) return null;
      const im = new THREE.InstancedMesh(nv.geometria, materiais(nv.geometria.userData.tamanho), n);
      im.castShadow = nv.sombra !== false; im.receiveShadow = true; im.count = 0;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false;   // as instâncias se espalham; o LOD já limita o custo
      this.cena.add(im);
      return im;
    });
    return this;
  }
  /** Reescolhe o nível de cada instância pela distância à câmera (a cada ~0,2 s basta).
   * @param {THREE.Vector3} posCamera */
  atualizar(posCamera) {
    const cont = this.malhas.map(() => 0);
    for (const it of this.itens) {
      const d = it.p.distanceTo(posCamera);
      let i = this.niveis.findIndex(nv => d <= nv.ate);
      if (i < 0) continue;
      const im = this.malhas[i];
      if (!im) continue;
      im.setMatrixAt(cont[i]++, it.m);
    }
    this.malhas.forEach((im, i) => { if (im) { im.count = cont[i]; im.instanceMatrix.needsUpdate = true; } });
  }
}
