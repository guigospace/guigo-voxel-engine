// @ts-check
// cache.js — cache de geometrias com contagem de referências.
// Nada é criado ao importar: cada chamada de geometryCache() devolve um cache independente.

/**
 * @typedef {object} GeometryCache
 * @property {(key: string, factory: () => import('three').BufferGeometry) => import('three').BufferGeometry} get
 *   devolve a geometria (criando com factory() se preciso) e incrementa a contagem
 * @property {(key: string) => boolean} release decrementa; ao chegar a zero chama geometry.dispose() e remove do cache
 * @property {() => { entries: number, references: number, hits: number, misses: number, disposed: number }} stats
 * @property {(chave: string, fabrica: () => import('three').BufferGeometry) => import('three').BufferGeometry} obter OBSOLETO: use get
 * @property {(chave: string) => boolean} liberar OBSOLETO: use release
 * @property {() => { entradas: number, referencias: number, acertos: number, falhas: number, descartadas: number }} estatisticas OBSOLETO: use stats (as chaves também mudaram)
 */

/**
 * Cria um cache de geometrias com contagem de referências.
 * @returns {GeometryCache}
 */
export function geometryCache() {
  /** @type {Map<string, { geometry: import('three').BufferGeometry, refs: number }>} */
  const map = new Map();
  let hits = 0, misses = 0, disposed = 0;
  const get = (key, factory) => {
    let e = map.get(key);
    if (e) hits++;
    else {
      misses++;
      e = { geometry: factory(), refs: 0 };
      map.set(key, e);
    }
    e.refs++;
    return e.geometry;
  };
  const release = (key) => {
    const e = map.get(key);
    if (!e) return false;
    if (--e.refs <= 0) { e.geometry.dispose(); map.delete(key); disposed++; }
    return true;
  };
  const stats = () => {
    let references = 0;
    for (const e of map.values()) references += e.refs;
    return { entries: map.size, references, hits, misses, disposed };
  };
  return {
    get, release, stats,
    obter: get,
    liberar: release,
    estatisticas() {
      const s = stats();
      return { entradas: s.entries, referencias: s.references, acertos: s.hits, falhas: s.misses, descartadas: s.disposed };
    },
  };
}

/** @deprecated Use geometryCache. @returns {GeometryCache} */
export const cacheGeometria = () => geometryCache();
