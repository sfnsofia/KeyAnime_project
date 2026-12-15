# KeyAnime

Projeto de grupo de Laboratórios de Informática: consultar, organizar e recomendar animes no navegador.

## Como correr
Abrir `index.html` num navegador. Não há instalação nem compilação. É preciso ligação à internet. Os animes vêm da API AniList; se falhar, da API Tenrai (https://tenrai.org).

## Estrutura
| Ficheiro | Conteúdo |
|---|---|
| js/config.js | Parâmetros (destaques, recomendações, limites) |
| js/api.js | APIs AniList e Tenrai, cache |
| js/storage.js | localStorage |
| js/traducao.js | Sinopses em português (tradutor do navegador ou MyMemory) |
| js/conta.js | Conta local, marcas, avaliações, pesquisas |
| js/catalogo.js | Pesquisa, filtros e ficha |
| js/descoberta.js | Destaques, recomendações e navegação |
| js/sugestoes.js | "Anime para agora" e histórico |
| js/pessoal.js | Perfil |
| js/estatisticas.js | Estatísticas, exportação e arranque |

A conta é local ao navegador e não é autenticação real.
