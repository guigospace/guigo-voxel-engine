// Testes de instantâneo do motor: grava (--gravar) ou confere (--conferir) hashes sha1
// das geometrias (position, normal, color, index, grupos) e de valores numéricos fixos.
//   node testes/instantaneo.mjs --gravar
//   node testes/instantaneo.mjs --conferir
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  Voxels, PIXEL, misturar, escurecer, hash, ruido, aleatorio, cor,
} from '../src/voxel.js';
import { criar, niveis } from '../exemplos/objetos.js';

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
