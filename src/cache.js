// @ts-check
// cache.js — cache de geometrias com contagem de referências.
// Nada é criado ao importar: cada chamada de cacheGeometria() devolve um cache independente.

/**
 * Cria um cache de geometrias com contagem de referências.
 * - obter(chave, fabrica): devolve a geometria (criando com fabrica() se preciso) e incrementa a contagem;
 * - liberar(chave): decrementa; ao chegar a zero chama geometria.dispose() e remove do cache;
 * - estatisticas(): { entradas, referencias, acertos, falhas, descartadas }.
 * @returns {{ obter: (chave: string, fabrica: () => import('three').BufferGeometry) => import('three').BufferGeometry,
 *   liberar: (chave: string) => boolean, estatisticas: () => { entradas: number, referencias: number, acertos: number, falhas: number, descartadas: number } }}
 */
export function cacheGeometria() {
  /** @type {Map<string, { geometria: import('three').BufferGeometry, refs: number }>} */
  const mapa = new Map();
  let acertos = 0, falhas = 0, descartadas = 0;
  return {
    obter(chave, fabrica) {
      let e = mapa.get(chave);
      if (e) acertos++;
      else {
        falhas++;
        e = { geometria: fabrica(), refs: 0 };
        mapa.set(chave, e);
      }
      e.refs++;
      return e.geometria;
    },
    liberar(chave) {
      const e = mapa.get(chave);
      if (!e) return false;
      if (--e.refs <= 0) { e.geometria.dispose(); mapa.delete(chave); descartadas++; }
      return true;
    },
    estatisticas() {
      let referencias = 0;
      for (const e of mapa.values()) referencias += e.refs;
      return { entradas: mapa.size, referencias, acertos, falhas, descartadas };
    },
  };
}
