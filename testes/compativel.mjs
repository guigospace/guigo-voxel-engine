// Teste de compatibilidade da 0.2.0: o conjunto de casos do instantâneo original, escrito 100% com a API
// ANTIGA em português (apelidos @deprecated), tem de produzir exatamente os mesmos hashes gravados em
// testes/instantaneos/instantaneos.json — os mesmos que a API nova confere em instantaneo.mjs.
//   node testes/compativel.mjs
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  Voxels, PIXEL, misturar, escurecer, hash, ruido, aleatorio, cor,
} from '../src/index.js';
import { definirObjeto } from '../src/index.js';
import * as fabricas from '../exemplos/objetos.js';

// criar/niveis do exemplo, reescritos com a API antiga (definirObjeto → criar/niveis).
const DEF = Object.fromEntries(['arvore', 'pedra', 'caixote', 'barril', 'tocha', 'cerca', 'tufoGrama']
  .map((n) => [n, definirObjeto(fabricas[n])]));
const criar = (nome, opc = {}) => { const m = DEF[nome].criar(opc); m.name = nome; return m; };
const niveis = (nome, opc = {}, lista) => DEF[nome].niveis(opc, lista);

const aqui = dirname(fileURLToPath(import.meta.url));
const ARQUIVO = join(aqui, 'instantaneos', 'instantaneos.json');

const sha = (buf) => createHash('sha1').update(buf).digest('hex');
const bytes = (arr) => Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);

/** Hash de cada atributo de uma BufferGeometry (ou 'nulo'). */
function hashGeo(geo) {
  if (!geo) return 'nulo';
  const a = geo.attributes;
  return {
    position: sha(bytes(a.position.array)),
    normal: sha(bytes(a.normal.array)),
    color: sha(bytes(a.color.array)),
    index: sha(bytes(geo.index.array)) + ':' + geo.index.array.constructor.name,
    grupos: JSON.stringify(geo.groups),
    tamanho: geo.userData.tamanho,
  };
}

// ---------- casos ----------
const casos = {}; // nome -> valor (hashes ou números)

const C = { a: 'A0703A', b: '3E7D33', c: '8A8F96' };
const degrade = (x, y, z) => misturar(C.a, C.b, ((x + y + z) % 17) / 17);

function geo(nome, v, opcoes) { casos[nome] = hashGeo(v.geometria(opcoes)); }

// formas
const caixa = () => new Voxels().caixa(0, 0, 0, 5, 7, 4, C.a);
const elip = () => new Voxels().elipsoide(0, 0, 0, 6, 4, 5, degrade);
const elipDef = () => new Voxels().elipsoide(0, 0, 0, 6, 4, 5, degrade, false,
  (x, y, z) => (ruido(x, y, z, 3, 5) - 0.5) * 0.5);
const cilConst = () => new Voxels().cilindro(0, 0, 0, 12, 4.5, degrade);
const cilFn = () => new Voxels().cilindro(2, -1, 0, 16, (y) => 3 + Math.sin(y / 3) * 1.5, degrade, true);
const lin = () => new Voxels().linha(0, 0, 0, 14, 9, -6, 3, 1, C.c);
const mista = () => new Voxels()
  .caixa(0, 0, 0, 10, 4, 10, degrade)
  .elipsoide(5, 8, 5, 5, 5, 5, C.b)
  .caixa(4, 12, 4, 6, 14, 6, 'FFC23A', true);

geo('caixa', caixa());
geo('elipsoide', elip());
geo('elipsoide_deformar', elipDef());
geo('cilindro_raio_constante', cilConst());
geo('cilindro_raio_funcao', cilFn());
geo('linha', lin());
geo('mista', mista());

// reduzir
for (const f of [2, 4]) {
  const r = mista().reduzir(f);
  casos['reduzir_' + f + '_contagem'] = r.v.size;
  geo('reduzir_' + f, r, { tamanho: PIXEL * f });
}
geo('reduzir_2_cheio_0.6', mista().reduzir(2, 0.6), { tamanho: PIXEL * 2 });

// geometria(): origem, quantizar, assarRuido
for (const origem of ['base', 'centro', 'nenhuma']) {
  for (const quantizar of [40, 0, 8]) {
    const v = elipDef();
    casos[`geometria_origem_${origem}_q${quantizar}`] = hashGeo(v.geometria({ origem, quantizar }));
    casos[`geometria_origem_${origem}_q${quantizar}_deslocamento`] = v.deslocamento;
  }
}
geo('geometria_assarRuido_0.04', mista(), { assarRuido: 0.04 });
geo('geometria_assarRuido_0.04_q0', elipDef(), { assarRuido: 0.04, quantizar: 0 });
geo('geometria_tamanho_2px', mista(), { tamanho: 2 * PIXEL });

// limites e pontoLocal
{
  const v = mista(); v.geometria();
  casos.limites = v.limites();
  const p = v.pontoLocal(3, 4, 5);
  casos.pontoLocal = [p.x, p.y, p.z];
}

// funções de cor/aleatoriedade (valores fixos)
casos.cor_hex = [cor('A0703A'), cor('#3E7D33'), cor(0x8a8f96), cor([0.1, 0.2, 0.3])];
casos.misturar = [misturar('A0703A', '3E7D33', 0.35), misturar('000000', 'FFFFFF', -1), misturar('000000', 'FFFFFF', 2)];
casos.escurecer = [escurecer('A0703A', 0.72), escurecer([1, 0.5, 0.25], 0.5)];
casos.hash = [hash(0), hash(1, 2, 3), hash(-5, 7, 11, 3), hash(100, 200, 300, 9), hash(1, 0, 0, 1)];
casos.ruido = [ruido(0, 0, 0), ruido(1.5, 2.5, 3.5, 3, 4), ruido(-7, 9, 2, 2.5, 3), ruido(10, 10, 10, 4, 0)];
{
  const r = aleatorio(1), r2 = aleatorio(42), r3 = aleatorio(0);
  casos.aleatorio = [1, 2, 3, 4, 5].map(() => r()).concat([1, 2, 3].map(() => r2()), [1, 2, 3].map(() => r3()));
}

// Comportamento do original: geometria() de um Voxels vazio lança RangeError (limites infinitos).
// Ex.: reduzir(4) do tufo de grama não deixa nenhum bloco ≥ 30% cheio. Registramos o erro como caso.
function resumoNiveis(f) {
  try { return f().map((n) => ({ ate: n.ate, sombra: n.sombra, geometria: hashGeo(n.geometria) })); }
  catch (e) { return 'erro:' + e.constructor.name; }
}

// objetos de cenário (sementes fixas)
const OBJ = {
  arvore: { semente: 3 }, pedra: { semente: 5 }, caixote: {}, barril: {},
  tocha: { semente: 2 }, cerca: {}, tufoGrama: { semente: 4 },
};
for (const [nome, opc] of Object.entries(OBJ)) {
  const m = criar(nome, opc);
  casos['objeto_' + nome] = hashGeo(m.geometry);
  casos['objeto_' + nome + '_userData'] = m.userData.luz ? [m.userData.luz.x, m.userData.luz.y, m.userData.luz.z] : null;
  casos['objeto_' + nome + '_nome'] = m.name;
}
casos.objeto_arvore_semente7 = hashGeo(criar('arvore', { semente: 7, altura: 30 }).geometry);
casos.objeto_pedra_semente9 = hashGeo(criar('pedra', { semente: 9, tamanho: 6 }).geometry);
for (const [nome, opc] of Object.entries(OBJ)) {
  casos['niveis_' + nome] = resumoNiveis(() => niveis(nome, opc));
}
casos.niveis_tufoGrama_1_2 = resumoNiveis(() => niveis('tufoGrama', { semente: 4 }, [[1, 10, true], [2, 30, false]]));
casos.niveis_arvore_lista_custom = resumoNiveis(() => niveis('arvore', { semente: 2 }, [[1, 18, true], [2, 40], [0, 70], [4, 90, false]]));

// ---------- execução ----------
const gravado = JSON.parse(readFileSync(ARQUIVO, 'utf8'));
const atual = JSON.parse(JSON.stringify(casos));
let erros = 0;
for (const k of new Set([...Object.keys(gravado), ...Object.keys(atual)])) {
  if (JSON.stringify(gravado[k]) !== JSON.stringify(atual[k])) { erros++; console.error('DIFERENTE:', k); }
}
if (erros) { console.error(`${erros} caso(s) divergente(s) da API antiga.`); process.exit(1); }
console.log(`OK: API antiga reproduz os ${Object.keys(atual).length} casos de instantâneo.`);

// ---------- apelidos que o instantâneo não cobre ----------
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as E from '../src/index.js';
import { malha, materiais, MATERIAIS, InstanciasLOD, cacheGeometria, dentroPoligono, mix } from '../src/index.js';
import { misturar as mixOld } from '../src/colors.js';

assert.equal(mixOld, mix);
assert.equal(E.malha, malha);
assert.deepEqual([...MATERIAIS], materiais(PIXEL));
const mk = () => new Voxels().elipsoide(0, 0, 0, 5, 4, 4, 'A0703A').linha(0, 0, 0, 8, 8, 0, 2, 1, 'FFC23A', true);
const mNova = E.mesh(mk(), { size: 2 * PIXEL, origin: 'center', bakeNoise: 0.05, colorNoise: 0.1 });
const mVelha = malha(mk(), { tamanho: 2 * PIXEL, origem: 'centro', assarRuido: 0.05, ruidoCor: 0.1 });
assert.equal(hashGeo(mNova.geometry).position, hashGeo(mVelha.geometry).position);
assert.equal(hashGeo(mNova.geometry).color, hashGeo(mVelha.geometry).color);
assert.equal(mNova.material, mVelha.material);
assert.equal(mVelha.geometry.userData.tamanho, 2 * PIXEL);
assert.equal(dentroPoligono(1, 1, [[0, 0], [4, 0], [4, 4]]), E.insidePolygon(1, 1, [[0, 0], [4, 0], [4, 4]]));

// cache com nomes antigos
const cache = cacheGeometria();
const g = cache.obter('x', () => new THREE.BufferGeometry());
assert.equal(cache.obter('x', () => null), g);
assert.deepEqual(cache.estatisticas(), { entradas: 1, referencias: 2, acertos: 1, falhas: 1, descartadas: 0 });
assert.equal(cache.liberar('x'), true);

// InstanciasLOD com níveis no formato antigo
const cena = new THREE.Group();
const lod = new InstanciasLOD(cena, [{ geometria: mk().geometria(), ate: 10, sombra: true }, { geometria: null, ate: 50 }]);
lod.adicionar(1, 0, 1, 0.5, 1).adicionar(30, 0, 0).finalizar();
lod.atualizar(new THREE.Vector3());
assert.equal(lod.malhas.length, 2); assert.equal(lod.malhas[0].count, 1); assert.equal(lod.malhas[1], null);
assert.equal(cena.children.length, 1);

// definirObjeto antigo: fábrica com { tamanho, luz }
const obj = E.definirObjeto(() => ({ voxels: new Voxels().caixa(0, 0, 0, 8, 8, 8, 'FFFFFF'), tamanho: PIXEL, luz: [2, 4, 2] }));
const m = obj.criar();
assert.equal(m.userData.luz, m.userData.light);
assert.deepEqual([m.userData.luz.x, m.userData.luz.y, m.userData.luz.z], [-2 * PIXEL, 4 * PIXEL, -2 * PIXEL]);
const nv = obj.niveis();
assert.deepEqual(nv.map((x) => [x.ate, x.sombra]), [[20, true], [45, true], [90, false]]);
assert.ok(nv[0].geometria === nv[0].geometry);

// campos antigos do modelo
const v = mk();
assert.equal(v.v, v.cells); v.geometria(); assert.equal(v.deslocamento, v.offset);
const vox = v.obter(0, 0, 0); assert.ok(vox.c === vox.color && vox.g === vox.glow);
assert.ok(v.tem(0, 0, 0)); v.apagar(0, 0, 0); assert.ok(!v.tem(0, 0, 0));
console.log('OK: apelidos antigos (malha, materiais, InstanciasLOD, cacheGeometria, definirObjeto, opções) equivalem aos novos.');
