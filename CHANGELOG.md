# Changelog

## 0.3.0

- Aceita Three.js de 0.170 a 0.187 (`peerDependency` `>=0.170.0 <0.188.0`); desenvolvimento e testes passam a usar a r187 e `@types/three` `^0.187.0`.
- Conferido o `onBeforeCompile` de `materials()` contra os shaders da r187: os chunks `#include <common>`, `<begin_vertex>` e `<color_fragment>` continuam existindo, nenhuma mudança de shader foi necessária. Os 73 instantâneos de geometria batem sem regravar.
- Novo teste `testes/shader.mjs`: aplica o `onBeforeCompile` sobre `ShaderLib.physical` e `ShaderLib.basic` do Three instalado e confere cada substituição (pega o caso em que o ruído por voxel sumiria sem erro). Entra em `npm run testar`.

## 0.2.1

- Licença MIT (`LICENSE` e campo `license` do `package.json`).

## 0.2.0

### API em inglês
- Funções, classes, métodos, parâmetros, opções e propriedades públicas passaram para o inglês (`Voxels#box`, `mesh`, `LODInstances`, `geometryCache`, `defineObject`, `seededRandom`…). Tabela completa no README.
- **Compatível**: todos os nomes antigos continuam funcionando como apelidos `@deprecated` (métodos, exports, opções, campos). A geometria gerada é idêntica (mesmos hashes de instantâneo). Serão removidos numa versão futura.
- Arquivos `cores.js` → `colors.js` e `objetos.js` → `objects.js`; os subcaminhos `/cores` e `/objetos` continuam no `exports`.

### Polimento
- `geometry()` de um modelo sem voxels devolve uma `BufferGeometry` vazia válida em vez de lançar erro (corrige `levels()` de objetos pequenos, como o tufo de grama).
- Coordenadas de voxel agora de −65536 a 65535 por eixo (antes −1024 a 1023, sem aviso); fora da faixa, `set()` lança `RangeError` claro. Exportado como `COORD_LIMITS`.
- `MATERIALS` (antigo `MATERIAIS`) é criado só no primeiro uso; sem efeito colateral ao importar. Novo `defaultMaterials()`.
- `line()` e `curve()` aceitam o parâmetro `glow` como as demais formas.

### Testes
- Novo `testes/compativel.mjs`: a API antiga reproduz os mesmos 73 casos de instantâneo.
- Instantâneos de geometria inalterados; só os dois casos `niveis_tufoGrama*` mudaram, de `erro:RangeError` para geometria vazia (correção intencional).

## 0.1.0
Primeira versão: greedy meshing, LOD por instâncias, cache de geometrias e objetos de cenário.
