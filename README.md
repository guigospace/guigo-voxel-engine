# guigo-voxel-engine

Motor voxel para Three.js: malhas com *greedy meshing*, ruído de brilho por voxel no shader, LOD por instâncias e uma receita genérica (`definirObjeto`) para objetos de cenário. Feito para ser usado por jogos em JavaScript e TypeScript e pelo criador de personagens.

## Instalação

```sh
npm install guigo-voxel-engine three
```

### `three` é peerDependency (instância única)

O pacote declara `three` (`^0.170.0`) como **peerDependency**: ele nunca traz o seu próprio Three.js. Isso é obrigatório — se houvesse duas cópias de `three` na aplicação, `instanceof`, materiais e geometrias deixariam de funcionar entre elas. Garanta que o projeto que usa o motor tenha **uma única** instância de `three` (verifique com `npm ls three`; em bundlers, use `resolve.dedupe: ['three']`).

## Convenções

- **1 voxel = 2,5 cm**: `PIXEL = 0.025` (metros). Terreno, árvores e pedras costumam usar `2 * PIXEL`.
- **Eixos**: X para a direita, Y para cima, Z para a frente (a personagem olha para +Z).
- **Coordenadas de voxel são inteiras.** Intervalos de `caixa` são `[início, fim)`.
- `geometria({ origem })`: `'base'` (padrão: centro em X/Z, chão em y=0), `'centro'` ou `'nenhuma'`.

## Uso básico

```js
import { Voxels, malha, PIXEL } from 'guigo-voxel-engine';

const v = new Voxels();
v.caixa(0, 0, 0, 4, 8, 4, 'A0703A');        // x0,y0,z0 (incl.) até x1,y1,z1 (excl.)
v.elipsoide(2, 10, 2, 5, 4, 5, (x, y, z) => '3E7D33');
cena.add(malha(v, { tamanho: PIXEL }));      // THREE.Mesh pronto
```

Desenho: `set`, `caixa`, `elipsoide`, `cilindro`, `linha`, `curva`, `pintar`, `apagar`. Consulta: `tem`, `obter`, `limites`, `pontoLocal`. Variantes: `reduzir(f)` (versão de baixo detalhe para LOD) e `geometria({ quantizar, assarRuido, ... })`. Cores: `cor`, `misturar`, `escurecer`; determinismo: `hash`, `ruido`, `aleatorio`; 2D: `dentroPoligono`.

## Objetos com `definirObjeto`

```js
import { Voxels, PIXEL, InstanciasLOD, definirObjeto, aleatorio } from 'guigo-voxel-engine';

const arbusto = definirObjeto(({ semente = 1 } = {}) => {
  const r = aleatorio(semente), v = new Voxels();
  v.elipsoide(0, 4, 0, 5 + r() * 2, 4, 5, '3E7D33');
  return { voxels: v, tamanho: 2 * PIXEL, luz: undefined };   // luz: [x, y, z] opcional
});

cena.add(arbusto.criar({ semente: 3 }));                      // THREE.Mesh (userData.luz se houver)

const lod = new InstanciasLOD(cena, arbusto.niveis({ semente: 3 }));   // [[fator, distância (m), sombra]]
lod.adicionar(10, 0, 5, Math.PI / 2, 1).finalizar();
// no loop (a cada ~0,2 s): lod.atualizar(camera.position);
```

`niveis(opcoes, lista)`: `lista` padrão `[[1,20,true],[2,45,true],[4,90,false]]` — fator de redução, distância máxima e sombra; fator `0` não desenha naquela faixa. Exemplos prontos (árvore, pedra, caixote, barril, tocha, cerca, tufo de grama) em `exemplos/objetos.js`.

### Cache de geometrias

```js
import { cacheGeometria } from 'guigo-voxel-engine';
const cache = cacheGeometria();                 // nada global: cada chamada cria um cache
const g = cache.obter('arvore:3', () => v.geometria());   // +1 referência
cache.liberar('arvore:3');                      // -1; ao zerar, chama geometry.dispose()
cache.estatisticas();                           // { entradas, referencias, acertos, falhas, descartadas }
```

## Pontos de entrada

`guigo-voxel-engine` (tudo), `/cores`, `/lod`, `/objetos`. Tipos TypeScript em `tipos/` (gerados do JSDoc e versionados).

## Desenvolvimento

```sh
npm run testar     # instantâneos (testes/instantaneo.mjs --conferir) + testes das funções novas
npm run gravar     # regrava os instantâneos — só se a mudança de saída for intencional
npm run tipos      # regenera tipos/ com tsc
```

Os instantâneos guardam o sha1 de `position`, `normal`, `color` e `index` de cada geometria; qualquer mudança na malha gerada (greedy meshing, quantização, cores) é detectada.
