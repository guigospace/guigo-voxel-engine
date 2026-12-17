// Testes das funções novas: paint, curve, insidePolygon, geometryCache, defineObject.
//   node testes/novos.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Voxels, PIXEL, color, insidePolygon, geometryCache, defineObject, mix, MATERIALS, materials, COORD_LIMITS } from '../src/index.js';

let n = 0;
const teste = (nome, f) => { f(); n++; console.log('ok -', nome); };

// ---- implementações originais (copiadas de criador/personagem.js) ----
function pintarOrig(v, fn) {
  for (const e of v.cells.values()) { const c = fn(e.x, e.y, e.z, e.c); if (c != null) e.c = color(c); }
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
    v.line(...pts[i], ...pts[i + 1], r0 + (r1 - r0) * t0, r0 + (r1 - r0) * t1, typeof c === 'function' ? (x, y, z) => c(x, y, z, t0) : c);
  }
}
const dump = (v) => JSON.stringify([...v.v.entries()].sort((a, b) => a[0] - b[0]));

teste('pintar == pintar original', () => {
  const fn = (x, y, z, c) => (x % 2 ? [c[0] * 0.5, c[1], c[2]] : y > 3 ? '#FF0000' : null);
  const mk = () => new Voxels().ellipsoid(0, 0, 0, 5, 4, 4, '3E7D33').box(6, 0, 0, 8, 2, 2, 'A0703A');
  const a = mk(), b = mk();
  assert.equal(a.paint(fn), a, 'devolve this');
  pintarOrig(b, fn);
  assert.equal(dump(a), dump(b));
});

teste('curva == curva original (cor fixa e função)', () => {
  const pts = [[0, 0, 0], [4, 6, 1], [8, 8, -3], [14, 5, 2]];
  for (const c of ['A0703A', (x, y, z, t) => mix('2C5E27', 'FFC23A', t)]) {
    const a = new Voxels(), b = new Voxels();
    assert.equal(a.curve(pts, 3, 1, c), a);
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
      assert.equal(insidePolygon(x, y, pts), dentroOrig(x, y, pts));
  assert.equal(insidePolygon(5, 5, poligonos[0]), true);
  assert.equal(insidePolygon(15, 5, poligonos[0]), false);
});

teste('cacheGeometria: contagem de referências e dispose', () => {
  const c = geometryCache();
  let criadas = 0, descartes = 0;
  const fabrica = () => {
    criadas++;
    const g = new THREE.BufferGeometry();
    g.addEventListener('dispose', () => descartes++);
    return g;
  };
  const g1 = c.get('a', fabrica), g2 = c.get('a', fabrica);
  assert.equal(g1, g2); assert.equal(criadas, 1);
  assert.deepEqual(c.stats(), { entries: 1, references: 2, hits: 1, misses: 1, disposed: 0 });
  c.release('a'); assert.equal(descartes, 0);
  assert.equal(c.stats().references, 1);
  c.release('a'); assert.equal(descartes, 1);
  assert.equal(c.stats().entries, 0);
  assert.equal(c.release('a'), false, 'chave inexistente');
  const g3 = c.get('a', fabrica);
  assert.notEqual(g3, g1); assert.equal(criadas, 2);
  assert.notEqual(geometryCache(), geometryCache());   // sem estado global
});

teste('definirObjeto: criar e niveis', () => {
  const obj = defineObject(({ lado = 8 } = {}) => ({
    voxels: new Voxels().box(0, 0, 0, lado, lado, lado, '8A8F96'),
    size: PIXEL, light: [2, 4, 2],
  }));
  const m = obj.create({ lado: 8 });
  assert.ok(m instanceof THREE.Mesh);
  assert.ok(m.userData.light instanceof THREE.Vector3);
  // origem 'base': deslocamento [4,0,4] → luz local (2-4, 4, 2-4) * PIXEL
  assert.deepEqual([m.userData.light.x, m.userData.light.y, m.userData.light.z], [-2 * PIXEL, 4 * PIXEL, -2 * PIXEL]);
  const sem = defineObject(() => ({ voxels: new Voxels().box(0, 0, 0, 2, 2, 2, 'FFFFFF'), size: PIXEL }));
  assert.equal(sem.create().userData.light, undefined);
  const ns = obj.levels({ lado: 8 });
  assert.deepEqual(ns.map((x) => [x.maxDistance, x.shadow]), [[20, true], [45, true], [90, false]]);
  assert.deepEqual(ns.map((x) => x.geometry.userData.size), [PIXEL, PIXEL * 2, PIXEL * 4].map((x) => x));
  const ns2 = obj.levels({ lado: 8 }, [[1, 10], [0, 20, false]]);
  assert.equal(ns2[1].geometry, null); assert.equal(ns2[0].shadow, true);
});

teste('geometry() de modelo vazio devolve BufferGeometry vazia válida', () => {
  const g = new Voxels().geometry();
  assert.ok(g instanceof THREE.BufferGeometry);
  assert.equal(g.attributes.position.count, 0);
  assert.equal(g.index.count, 0);
  assert.equal(g.userData.size, PIXEL);
  // objeto pequeno: reduce(4) esvazia, mas levels() não lança
  const tiny = defineObject(() => ({ voxels: new Voxels().box(0, 0, 0, 2, 2, 2, 'FFFFFF'), size: PIXEL }));
  const ns = tiny.levels();
  assert.equal(ns[2].geometry.attributes.position.count, 0);
  assert.ok(ns[0].geometry.attributes.position.count > 0);
});

teste('limite de coordenadas: aceita -65536..65535, erro claro fora', () => {
  const v = new Voxels();
  v.set(-1024 - 1, 2000, -5000, 'FFFFFF').set(COORD_LIMITS.min, COORD_LIMITS.max, 0, 'FFFFFF');
  assert.equal(v.cells.size, 2);
  assert.ok(v.has(-1025, 2000, -5000)); assert.ok(v.has(-65536, 65535, 0));
  assert.ok(!v.has(-1025, 2000, -4999));
  assert.throws(() => v.set(65536, 0, 0, 'FFFFFF'), RangeError);
  assert.throws(() => v.set(0, -65537, 0, 'FFFFFF'), /fora da faixa/);
  assert.throws(() => v.set(NaN, 0, 0, 'FFFFFF'), RangeError);
  // chaves distintas em toda a faixa (sem colisões)
  const w = new Voxels();
  for (const a of [-65536, -1025, -1024, 0, 1023, 1024, 65535]) w.set(a, 0, 0, 'FFFFFF').set(0, a, 0, 'FFFFFF').set(0, 0, a, 'FFFFFF');
  assert.equal(w.cells.size, 19);
});

teste('MATERIALS é um array preguiçoso equivalente a materials(PIXEL)', () => {
  assert.ok(Array.isArray(MATERIALS));
  assert.equal(MATERIALS.length, 2);
  assert.deepEqual([...MATERIALS], materials(PIXEL));
  assert.equal(MATERIALS[0], materials(PIXEL)[0]);
});

teste('line() e curve() aceitam glow', () => {
  const v = new Voxels().line(0, 0, 0, 6, 0, 0, 1, 1, 'FFC23A', true).curve([[0, 5, 0], [6, 5, 0]], 1, 1, 'FFC23A', true);
  assert.ok(v.cells.size > 10);
  assert.ok([...v.cells.values()].every((e) => e.glow === true));
  const g = v.geometry();
  assert.ok(g.groups.some((x) => x.materialIndex === 1 && x.count > 0));
});

console.log(`${n} grupos de testes novos passaram.`);
