// Testes de instantâneo do motor: grava (--gravar) ou confere (--conferir) hashes sha1
// das geometrias (position, normal, color, index, grupos) e de valores numéricos fixos.
//   node testes/instantaneo.mjs --gravar
//   node testes/instantaneo.mjs --conferir
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  Voxels, PIXEL, mix, darken, hash, noise, seededRandom, color,
} from '../src/index.js';
import { create, levels } from '../exemplos/objetos.js';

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
    tamanho: geo.userData.size,
  };
}

// ---------- casos ----------
const casos = {}; // nome -> valor (hashes ou números)

const C = { a: 'A0703A', b: '3E7D33', c: '8A8F96' };
const degrade = (x, y, z) => mix(C.a, C.b, ((x + y + z) % 17) / 17);

function geo(nome, v, opcoes) { casos[nome] = hashGeo(v.geometry(opcoes)); }

// formas
const caixa = () => new Voxels().box(0, 0, 0, 5, 7, 4, C.a);
const elip = () => new Voxels().ellipsoid(0, 0, 0, 6, 4, 5, degrade);
const elipDef = () => new Voxels().ellipsoid(0, 0, 0, 6, 4, 5, degrade, false,
  (x, y, z) => (noise(x, y, z, 3, 5) - 0.5) * 0.5);
const cilConst = () => new Voxels().cylinder(0, 0, 0, 12, 4.5, degrade);
const cilFn = () => new Voxels().cylinder(2, -1, 0, 16, (y) => 3 + Math.sin(y / 3) * 1.5, degrade, true);
const lin = () => new Voxels().line(0, 0, 0, 14, 9, -6, 3, 1, C.c);
const mista = () => new Voxels()
  .box(0, 0, 0, 10, 4, 10, degrade)
  .ellipsoid(5, 8, 5, 5, 5, 5, C.b)
  .box(4, 12, 4, 6, 14, 6, 'FFC23A', true);

geo('caixa', caixa());
geo('elipsoide', elip());
geo('elipsoide_deformar', elipDef());
geo('cilindro_raio_constante', cilConst());
geo('cilindro_raio_funcao', cilFn());
geo('linha', lin());
geo('mista', mista());

// reduzir
for (const f of [2, 4]) {
  const r = mista().reduce(f);
  casos['reduzir_' + f + '_contagem'] = r.cells.size;
  geo('reduzir_' + f, r, { size: PIXEL * f });
}
geo('reduzir_2_cheio_0.6', mista().reduce(2, 0.6), { size: PIXEL * 2 });

// geometria(): origem, quantizar, assarRuido
for (const [origin, origem] of [['base', 'base'], ['center', 'centro'], ['none', 'nenhuma']]) {
  for (const quantize of [40, 0, 8]) {
    const v = elipDef();
    casos[`geometria_origem_${origem}_q${quantize}`] = hashGeo(v.geometry({ origin, quantize }));
    casos[`geometria_origem_${origem}_q${quantize}_deslocamento`] = v.offset;
  }
}
geo('geometria_assarRuido_0.04', mista(), { bakeNoise: 0.04 });
geo('geometria_assarRuido_0.04_q0', elipDef(), { bakeNoise: 0.04, quantize: 0 });
geo('geometria_tamanho_2px', mista(), { size: 2 * PIXEL });

// limites e pontoLocal
{
  const v = mista(); v.geometry();
  casos.limites = v.bounds();
  const p = v.localPoint(3, 4, 5);
  casos.pontoLocal = [p.x, p.y, p.z];
}

// funções de cor/aleatoriedade (valores fixos)
casos.cor_hex = [color('A0703A'), color('#3E7D33'), color(0x8a8f96), color([0.1, 0.2, 0.3])];
casos.misturar = [mix('A0703A', '3E7D33', 0.35), mix('000000', 'FFFFFF', -1), mix('000000', 'FFFFFF', 2)];
casos.escurecer = [darken('A0703A', 0.72), darken([1, 0.5, 0.25], 0.5)];
casos.hash = [hash(0), hash(1, 2, 3), hash(-5, 7, 11, 3), hash(100, 200, 300, 9), hash(1, 0, 0, 1)];
casos.ruido = [noise(0, 0, 0), noise(1.5, 2.5, 3.5, 3, 4), noise(-7, 9, 2, 2.5, 3), noise(10, 10, 10, 4, 0)];
{
  const r = seededRandom(1), r2 = seededRandom(42), r3 = seededRandom(0);
  casos.aleatorio = [1, 2, 3, 4, 5].map(() => r()).concat([1, 2, 3].map(() => r2()), [1, 2, 3].map(() => r3()));
}

// geometry() de um Voxels vazio devolve uma BufferGeometry vazia (o original lançava RangeError).
// Ex.: reduce(4) do tufo de grama não deixa nenhum bloco ≥ 30% cheio; os dois casos niveis_tufoGrama* mudaram de
// 'erro:RangeError' para geometria vazia (única mudança intencional nos instantâneos).
function resumoNiveis(f) {
  try { return f().map((n) => ({ ate: n.maxDistance, sombra: n.shadow, geometria: hashGeo(n.geometry) })); }
  catch (e) { return 'erro:' + e.constructor.name; }
}

// objetos de cenário (sementes fixas)
const OBJ = {
  arvore: { semente: 3 }, pedra: { semente: 5 }, caixote: {}, barril: {},
  tocha: { semente: 2 }, cerca: {}, tufoGrama: { semente: 4 },
};
for (const [nome, opc] of Object.entries(OBJ)) {
  const m = create(nome, opc);
  casos['objeto_' + nome] = hashGeo(m.geometry);
  casos['objeto_' + nome + '_userData'] = m.userData.light ? [m.userData.light.x, m.userData.light.y, m.userData.light.z] : null;
  casos['objeto_' + nome + '_nome'] = m.name;
}
casos.objeto_arvore_semente7 = hashGeo(create('arvore', { semente: 7, altura: 30 }).geometry);
casos.objeto_pedra_semente9 = hashGeo(create('pedra', { semente: 9, tamanho: 6 }).geometry);
for (const [nome, opc] of Object.entries(OBJ)) {
  casos['niveis_' + nome] = resumoNiveis(() => levels(nome, opc));
}
casos.niveis_tufoGrama_1_2 = resumoNiveis(() => levels('tufoGrama', { semente: 4 }, [[1, 10, true], [2, 30, false]]));
casos.niveis_arvore_lista_custom = resumoNiveis(() => levels('arvore', { semente: 2 }, [[1, 18, true], [2, 40], [0, 70], [4, 90, false]]));

// ---------- execução ----------
export { casos };
const modo = process.argv[2];
if (process.argv[1]?.endsWith('instantaneo.mjs')) {
  const atual = JSON.parse(JSON.stringify(casos));
  const n = Object.keys(atual).length;
  const nGeo = Object.values(atual).filter((x) => x === 'nulo' || (x && x.position)).length;
  if (modo === '--gravar') {
    mkdirSync(dirname(ARQUIVO), { recursive: true });
    writeFileSync(ARQUIVO, JSON.stringify(atual, null, 1) + '\n');
    console.log(`Gravados ${n} casos (${nGeo} geometrias diretas) em ${ARQUIVO}`);
  } else if (modo === '--conferir') {
    const gravado = JSON.parse(readFileSync(ARQUIVO, 'utf8'));
    let erros = 0;
    for (const k of new Set([...Object.keys(gravado), ...Object.keys(atual)])) {
      if (JSON.stringify(gravado[k]) !== JSON.stringify(atual[k])) { erros++; console.error('DIFERENTE:', k); }
    }
    if (erros) { console.error(`${erros} caso(s) divergente(s) de ${n}.`); process.exit(1); }
    console.log(`OK: ${n} casos de instantâneo conferem.`);
  } else {
    console.error('Uso: node testes/instantaneo.mjs --gravar | --conferir');
    process.exit(2);
  }
}
