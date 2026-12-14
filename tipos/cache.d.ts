/**
 * Cria um cache de geometrias com contagem de referências.
 * - obter(chave, fabrica): devolve a geometria (criando com fabrica() se preciso) e incrementa a contagem;
 * - liberar(chave): decrementa; ao chegar a zero chama geometria.dispose() e remove do cache;
 * - estatisticas(): { entradas, referencias, acertos, falhas, descartadas }.
 * @returns {{ obter: (chave: string, fabrica: () => import('three').BufferGeometry) => import('three').BufferGeometry,
 *   liberar: (chave: string) => boolean, estatisticas: () => { entradas: number, referencias: number, acertos: number, falhas: number, descartadas: number } }}
 */
export function cacheGeometria(): {
    obter: (chave: string, fabrica: () => import("three").BufferGeometry) => import("three").BufferGeometry;
    liberar: (chave: string) => boolean;
    estatisticas: () => {
        entradas: number;
        referencias: number;
        acertos: number;
        falhas: number;
        descartadas: number;
    };
};
