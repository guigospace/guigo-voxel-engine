# guigo-voxel-engine

Motor voxel para Three.js: malhas com *greedy meshing*, ruído de brilho por voxel no shader, LOD por instâncias e uma receita genérica (`defineObject`) para objetos de cenário. Feito para ser usado por jogos em JavaScript e TypeScript e pelo criador de personagens.

## Instalação

```sh
npm install guigo-voxel-engine three
```

### `three` é peerDependency (instância única)

O pacote declara `three` (`^0.170.0`) como **peerDependency**: ele nunca traz o seu próprio Three.js. Isso é obrigatório — se houvesse duas cópias de `three` na aplicação, `instanceof`, materiais e geometrias deixariam de funcionar entre elas. Garanta que o projeto que usa o motor tenha **uma única** instância de `three` (verifique com `npm ls three`; em bundlers, use `resolve.dedupe: ['three']`).

## Convenções

- **API em inglês** (desde a 0.2.0); comentários e documentação continuam em português. Os nomes antigos seguem funcionando como apelidos `@deprecated` (ver a tabela abaixo).
- **1 voxel = 2,5 cm**: `PIXEL = 0.025` (metros). Terreno, árvores e pedras costumam usar `2 * PIXEL`.
- **Eixos**: X para a direita, Y para cima, Z para a frente (a personagem olha para +Z).
- **Coordenadas de voxel são inteiras**, de **−65536 a 65535** em cada eixo (`COORD_LIMITS`); fora disso `set()` lança `RangeError`. Intervalos de `box` são `[início, fim)`.
- `geometry({ origin })`: `'base'` (padrão: centro em X/Z, chão em y=0), `'center'` ou `'none'`. Um modelo sem voxels gera uma `BufferGeometry` vazia (sem vértices), nunca um erro.

## Uso básico

```js
import { Voxels, mesh, PIXEL } from 'guigo-voxel-engine';

const v = new Voxels();
v.box(0, 0, 0, 4, 8, 4, 'A0703A');          // x0,y0,z0 (incl.) até x1,y1,z1 (excl.)
v.ellipsoid(2, 10, 2, 5, 4, 5, (x, y, z) => '3E7D33');
scene.add(mesh(v, { size: PIXEL }));         // THREE.Mesh pronto
```

Desenho: `set`, `box`, `ellipsoid`, `cylinder`, `line`, `curve`, `paint`, `delete` (as formas aceitam `glow` para material sem iluminação). Consulta: `has`, `get`, `bounds`, `localPoint`. Variantes: `reduce(f)` (versão de baixo detalhe para LOD) e `geometry({ size, origin, quantize, bakeNoise })`. Cores: `color`, `mix`, `darken`; determinismo: `hash`, `noise`, `seededRandom`; 2D: `insidePolygon`. Materiais: `materials(size, colorNoise)`, `defaultMaterials()` e `MATERIALS` (criados só no primeiro uso, sem efeito colateral ao importar).

## Objetos com `defineObject`

```js
import { Voxels, PIXEL, LODInstances, defineObject, seededRandom } from 'guigo-voxel-engine';

const bush = defineObject(({ seed = 1 } = {}) => {
  const r = seededRandom(seed), v = new Voxels();
  v.ellipsoid(0, 4, 0, 5 + r() * 2, 4, 5, '3E7D33');
  return { voxels: v, size: 2 * PIXEL };      // light: [x, y, z] opcional
});

scene.add(bush.create({ seed: 3 }));          // THREE.Mesh (userData.light se houver)

const lod = new LODInstances(scene, bush.levels({ seed: 3 }));   // [[fator, distância (m), sombra]]
lod.add(10, 0, 5, Math.PI / 2, 1).finalize();
// no loop (a cada ~0,2 s): lod.update(camera.position);
```

`levels(options, list)`: `list` padrão `[[1,20,true],[2,45,true],[4,90,false]]` — fator de redução, distância máxima e sombra; fator `0` não desenha naquela faixa. Cada nível é `{ geometry, maxDistance, shadow }`. Exemplos prontos (árvore, pedra, caixote, barril, tocha, cerca, tufo de grama) em `exemplos/objetos.js`.

### Cache de geometrias

```js
import { geometryCache } from 'guigo-voxel-engine';
const cache = geometryCache();                  // nada global: cada chamada cria um cache
const g = cache.get('tree:3', () => v.geometry());   // +1 referência
cache.release('tree:3');                        // -1; ao zerar, chama geometry.dispose()
cache.stats();                                  // { entries, references, hits, misses, disposed }
```

## Nome antigo → nome novo

Todos os nomes antigos continuam exportados/aceitos como apelidos `@deprecated` e serão removidos numa versão futura.

| Antigo | Novo |
| --- | --- |
| `malha(v, opcoes)` | `mesh(v, options)` |
| `materiais(tamanho, ruidoCor)` | `materials(size, colorNoise)` (+ `defaultMaterials()`) |
| `MATERIAIS` | `MATERIALS` (preguiçoso) |
| `dentroPoligono` | `insidePolygon` |
| `cor`, `misturar`, `escurecer` | `color`, `mix`, `darken` |
| `aleatorio`, `ruido` | `seededRandom`, `noise` (`hash` não muda) |
| `CorEntrada`, `CorOuFuncao`, `NivelLOD` (tipos) | `ColorInput`, `ColorOrFn`, `LODLevel` |
| `Voxels#tem / obter / apagar` | `has / get / delete` |
| `Voxels#caixa / elipsoide / cilindro / linha / curva / pintar` | `box / ellipsoid / cylinder / line / curve / paint` |
| `Voxels#limites / pontoLocal / reduzir / geometria` | `bounds / localPoint / reduce / geometry` |
| `Voxels#v` / `#deslocamento` | `cells` / `offset` |
| parâmetros `brilho`, `deformar`, `raio`, `cheio` | `glow`, `warp`, `radius`, `fill` |
| voxel `{ c, g }` | `{ color, glow }` |
| opções `tamanho`, `origem` (`'centro'`, `'nenhuma'`) | `size`, `origin` (`'center'`, `'none'`) |
| opções `quantizar`, `assarRuido`, `ruidoCor` | `quantize`, `bakeNoise`, `colorNoise` |
| `geometry.userData.tamanho` | `geometry.userData.size` |
| `InstanciasLOD` | `LODInstances` |
| `adicionar / finalizar / atualizar` | `add / finalize / update` |
| `.cena / .niveis / .itens / .malhas` | `.scene / .levels / .items / .meshes` |
| nível `{ geometria, ate, sombra }` | `{ geometry, maxDistance, shadow }` |
| `cacheGeometria` | `geometryCache` |
| `obter / liberar / estatisticas` | `get / release / stats` |
| `{ entradas, referencias, acertos, falhas, descartadas }` | `{ entries, references, hits, misses, disposed }` |
| `definirObjeto` | `defineObject` |
| `.criar / .niveis` | `.create / .levels` |
| fábrica `{ voxels, tamanho, luz }` | `{ voxels, size, light }` |
| `mesh.userData.luz` | `mesh.userData.light` |
| entradas `guigo-voxel-engine/cores` e `/objetos` | `/colors` e `/objects` (as antigas continuam) |

## Pontos de entrada

`guigo-voxel-engine` (tudo), `/colors`, `/lod`, `/objects` (e os apelidos `/cores`, `/objetos`). Tipos TypeScript em `tipos/` (gerados do JSDoc e versionados).

## Desenvolvimento

```sh
npm run testar     # instantâneos (API nova) + compatibilidade (API antiga, mesmos hashes) + testes das funções novas
npm run gravar     # regrava os instantâneos — só se a mudança de saída for intencional
npm run tipos      # regenera tipos/ com tsc
```

Os instantâneos guardam o sha1 de `position`, `normal`, `color` e `index` de cada geometria; qualquer mudança na malha gerada (greedy meshing, quantização, cores) é detectada.

## Licença

MIT. Veja o arquivo [LICENSE](LICENSE).
