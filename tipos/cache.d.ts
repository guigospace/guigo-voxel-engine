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
export function geometryCache(): GeometryCache;
export function cacheGeometria(): GeometryCache;
export type GeometryCache = {
    /**
     *   devolve a geometria (criando com factory() se preciso) e incrementa a contagem
     */
    get: (key: string, factory: () => import("three").BufferGeometry) => import("three").BufferGeometry;
    /**
     * decrementa; ao chegar a zero chama geometry.dispose() e remove do cache
     */
    release: (key: string) => boolean;
    stats: () => {
        entries: number;
        references: number;
        hits: number;
        misses: number;
        disposed: number;
    };
    /**
     * OBSOLETO: use get
     */
    obter: (chave: string, fabrica: () => import("three").BufferGeometry) => import("three").BufferGeometry;
    /**
     * OBSOLETO: use release
     */
    liberar: (chave: string) => boolean;
    /**
     * OBSOLETO: use stats (as chaves também mudaram)
     */
    estatisticas: () => {
        entradas: number;
        referencias: number;
        acertos: number;
        falhas: number;
        descartadas: number;
    };
};
