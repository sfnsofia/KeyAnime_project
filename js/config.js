// RNF.8: todos os parâmetros da aplicação estão neste ficheiro
const CONFIG = Object.freeze({
  API_URL: "https://graphql.anilist.co",
  TENRAI_URL: "https://api.tenrai.org/v1", // alternativa se a AniList falhar
  TRADUCAO_URL: "https://api.mymemory.translated.net/get",
  PAUSA_PEDIDOS_MS: 400, // a Tenrai aceita 4 pedidos por segundo
  NUM_DESTAQUES: 10,
  NUM_RECOMENDACOES: 5,
  MAX_SUGESTOES: 5,
  MAX_PESQUISAS: 5,
  MAX_COMENTARIO: 100,
  LIMITE_AVISO_BYTES: 4 * 1024 * 1024,
  RESULTADOS_POR_PAGINA: 50,
  CACHE_HORAS: 24,
  MAX_CACHE: 600,
  // Páginas pedidas à AniList para o conjunto usado em sugestões e recomendações
  PAGINAS_POPULARES: 4,
  PAGINAS_MELHORES: 2,
  ATRASO_PESQUISA_MS: 450
});
