# Contratos entre módulos

Os scripts são carregados por esta ordem: config, storage, api, conta, catalogo, descoberta, sugestoes, pessoal, estatisticas.

| Módulo | Expõe | Notas |
|---|---|---|
| config | `CONFIG` | Só leitura |
| storage | `CHAVES`, `Store.ler/escrever/guardarCache/avisar/verificarLimite` | `escrever` devolve `false` se não houver espaço |
| api | `Api.pedir/destaques/prepararConjunto`, `GENEROS`, `FORMATOS` | `pedir` lança erro se a API falhar |
| conta | `Conta.criar/entrar/sair/dados/guardar/marcar/avaliar/registarPesquisa` | Sem conta, os dados ficam só em memória |
| catalogo | `renderCatalogo`, `abrirFicha`, `cartaoAnime`, `obterAnime`, `esc`, `normalizar` | Texto externo passa sempre por `esc` |
| descoberta | `renderDescoberta`, `recomendacoes`, `sincronizar` | |
| sugestoes | `PERGUNTAS`, `reiniciarQuestionario`, `renderSugestoes`, `renderHistorico` | |
| pessoal | `renderPerfil`, `renderPesquisas` | |
| estatisticas | `calcularEstatisticas`, `atualizarTudo` | |
