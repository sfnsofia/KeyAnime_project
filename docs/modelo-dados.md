# Modelo de dados

Chaves do localStorage (prefixo `keyanime_v2_`):

| Chave | Conteúdo |
|---|---|
| cache, cache_data, destaques | Animes obtidos da AniList, data do pedido, ids dos destaques |
| contas | `{ nome: resumo da palavra-passe }` |
| conta_ativa | Nome da conta com sessão iniciada |
| dados_<nome> | `{ marcas, avaliacoes, sessoes, pesquisas }` |

| Entidade | Atributos |
|---|---|
| Anime | id, titulo, titulosAlt, sinopse, generos, episodios, ano, formato, pontuacao, popularidade, imagem |
| Marca | estado (ja_vi, a_ver, quero_ver), data, anime (cópia) |
| Avaliação | nota (1 a 10), comentario (até 100), data, anime (cópia) |
| Sessão | id, data, respostas, estado, sugestoes |
| Sugestão | id, titulo, generos, confirmacao (ja_vi, quero_ver, nao_era ou null) |
| Pesquisa | termo, data |
