// Testes das funções novas: pintar, curva, dentroPoligono, cacheGeometria, definirObjeto.
//   node testes/novos.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Voxels, PIXEL, cor, dentroPoligono, cacheGeometria, definirObjeto, misturar } from '../src/index.js';

let n = 0;
const teste = (nome, f) => { f(); n++; console.log('ok -', nome); };

// ---- implementações originais (copiadas de criador/personagem.js) ----
function pintarOrig(v, fn) {
  for (const e of v.v.values()) { const c = fn(e.x, e.y, e.z, e.c); if (c != null) e.c = cor(c); }
}
function dentroOrig(px, py, pts) {
  let r = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) r = !r;
  }
  return r;
}
function curvaOrig(v, pts, r0, r1, c) {
  for (let i = 0; i < pts.length - 1; i++) {
    const t0 = i / (pts.length - 1), t1 = (i + 1) / (pts.length - 1);
    v.linha(...pts[i], ...pts[i + 1], r0 + (r1 - r0) * t0, r0 + (r1 - r0) * t1, typeof c === 'function' ? (x, y, z) => c(x, y, z, t0) : c);
  }
}
const dump = (v) => JSON.stringify([...v.v.entries()].sort((a, b) => a[0] - b[0]));

teste('pintar == pintar original', () => {
  const fn = (x, y, z, c) => (x % 2 ? [c[0] * 0.5, c[1], c[2]] : y > 3 ? '#FF0000' : null);
  const mk = () => new Voxels().elipsoide(0, 0, 0, 5, 4, 4, '3E7D33').caixa(6, 0, 0, 8, 2, 2, 'A0703A');
  const a = mk(), b = mk();
  assert.equal(a.pintar(fn), a, 'devolve this');
  pintarOrig(b, fn);
  assert.equal(dump(a), dump(b));
});

teste('curva == curva original (cor fixa e função)', () => {
  const pts = [[0, 0, 0], [4, 6, 1], [8, 8, -3], [14, 5, 2]];
  for (const c of ['A0703A', (x, y, z, t) => misturar('2C5E27', 'FFC23A', t)]) {
    const a = new Voxels(), b = new Voxels();
    assert.equal(a.curva(pts, 3, 1, c), a);
    curvaOrig(b, pts, 3, 1, c);
    assert.ok(a.v.size > 50);
    assert.equal(dump(a), dump(b));
  }
});

teste('dentroPoligono == dentro original', () => {
  const poligonos = [
    [[0, 0], [10, 0], [10, 10], [0, 10]],
    [[0, 0], [8, 2], [4, 9], [6, 4], [1, 6]],
    [[-3, -3], [5, -1], [2, 7]],
  ];
  for (const pts of poligonos)
    for (let x = -5; x <= 12; x += 0.5) for (let y = -5; y <= 12; y += 0.5)
      assert.equal(dentroPoligono(x, y, pts), dentroOrig(x, y, pts));
  assert.equal(dentroPoligono(5, 5, poligonos[0]), true);
  assert.equal(dentroPoligono(15, 5, poligonos[0]), false);
});

teste('cacheGeometria: contagem de referências e dispose', () => {
  const c = cacheGeometria();
  let criadas = 0, descartes = 0;
  const fabrica = () => {
    criadas++;
    const g = new THREE.BufferGeometry();
    g.addEventListener('dispose', () => descartes++);
    return g;
  };
  const g1 = c.obter('a', fabrica), g2 = c.obter('a', fabrica);
  assert.equal(g1, g2); assert.equal(criadas, 1);
  assert.deepEqual(c.estatisticas(), { entradas: 1, referencias: 2, acertos: 1, falhas: 1, descartadas: 0 });
  c.liberar('a'); assert.equal(descartes, 0);
  assert.equal(c.estatisticas().referencias, 1);
  c.liberar('a'); assert.equal(descartes, 1);
  assert.equal(c.estatisticas().entradas, 0);
  assert.equal(c.liberar('a'), false, 'chave inexistente');
  const g3 = c.obter('a', fabrica);
  assert.notEqual(g3, g1); assert.equal(criadas, 2);
  assert.notEqual(cacheGeometria(), cacheGeometria());   // sem estado global
});

teste('definirObjeto: criar e niveis', () => {
  const obj = definirObjeto(({ lado = 8 } = {}) => ({
    voxels: new Voxels().caixa(0, 0, 0, lado, lado, lado, '8A8F96'),
    tamanho: PIXEL, luz: [2, 4, 2],
  }));
  const m = obj.criar({ lado: 8 });
  assert.ok(m instanceof THREE.Mesh);
  assert.ok(m.userData.luz instanceof THREE.Vector3);
  // origem 'base': deslocamento [4,0,4] → luz local (2-4, 4, 2-4) * PIXEL
  assert.deepEqual([m.userData.luz.x, m.userData.luz.y, m.userData.luz.z], [-2 * PIXEL, 4 * PIXEL, -2 * PIXEL]);
  const sem = definirObjeto(() => ({ voxels: new Voxels().caixa(0, 0, 0, 2, 2, 2, 'FFFFFF'), tamanho: PIXEL }));
  assert.equal(sem.criar().userData.luz, undefined);
  const ns = obj.niveis({ lado: 8 });
  assert.deepEqual(ns.map((x) => [x.ate, x.sombra]), [[20, true], [45, true], [90, false]]);
  assert.deepEqual(ns.map((x) => x.geometria.userData.tamanho), [PIXEL, PIXEL * 2, PIXEL * 4].map((x) => x));
  const ns2 = obj.niveis({ lado: 8 }, [[1, 10], [0, 20, false]]);
  assert.equal(ns2[1].geometria, null); assert.equal(ns2[0].sombra, true);
});

console.log(`${n} grupos de testes novos passaram.`);
