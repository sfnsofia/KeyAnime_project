// Estatísticas (RF.13), exportação (RF.14) e arranque
const CONFIRMACOES = [
  // Cores validadas para o fundo escuro (separação para daltonismo); "sem confirmação" é neutro
  { chave: "ja_vi", nome: "Já vi", cor: "#338ced" },
  { chave: "quero_ver", nome: "Quero ver", cor: "#e76624" },
  { chave: "nao_era", nome: "Não era o que pretendia", cor: "#00a888" },
  { chave: null, nome: "Sem confirmação", cor: "#6b7280" }
];

const pct = (n, total) => (total ? Math.round(n / total * 1000) / 10 : 0); // uma casa decimal
const numero = v => v.toLocaleString("pt-PT");

function calcularEstatisticas() {
  const { sessoes, marcas, avaliacoes } = Conta.dados();
  const sugestoes = sessoes.flatMap(s => s.sugestoes || []);
  const total = sugestoes.length;
  const confirmacoes = CONFIRMACOES.map(c => {
    const n = sugestoes.filter(s => (s.confirmacao || null) === c.chave).length;
    return { nome: c.nome, total: n, percentagem: pct(n, total) };
  });
  const contagem = {};
  sugestoes.forEach(s => (s.generos || []).forEach(g => { contagem[g] = (contagem[g] || 0) + 1; }));
  const notas = Object.values(avaliacoes).map(a => a.nota);
  return {
    sessoes: sessoes.length,
    sugestoes: total,
    confirmacoes,
    // Enunciado: percentagem de objetos apresentados por categoria
    porGenero: Object.entries(contagem).sort((a, b) => b[1] - a[1])
      .map(([g, n]) => ({ genero: GENEROS[g] || g, total: n, percentagem: pct(n, total) })),
    porEstado: Object.entries(ESTADOS).map(([k, nome]) => ({ nome, total: Object.values(marcas).filter(m => m.estado === k).length })),
    criticas: notas.length
  };
}

// Barras horizontais com o valor escrito ao lado (não depende só da cor)
function graficoBarras(itens, sufixo = "") {
  const max = Math.max(1, ...itens.map(i => i.valor));
  return `<div class="grafico-barras" role="table">${itens.map(i => `
    <div class="gb-linha" role="row" title="${esc(i.nome)}: ${numero(i.valor)}${sufixo}">
      <span class="gb-nome" role="rowheader">${esc(i.nome)}</span>
      <span class="gb-pista" role="presentation"><span class="gb-barra" style="width:${i.valor / max * 100}%"></span></span>
      <span class="gb-valor" role="cell">${numero(i.valor)}${sufixo}</span>
    </div>`).join("")}</div>`;
}

// Barra empilhada a 100%: parte de um todo, com legenda e percentagens
function graficoEmpilhado(itens) {
  const com = itens.filter(i => i.total > 0);
  return `
    <div class="ge-barra" role="img" aria-label="${itens.map(i => `${i.nome} ${numero(i.percentagem)}%`).join(", ")}">
      ${com.map(i => `<span style="flex:${i.total};background:${i.cor}" title="${esc(i.nome)}: ${i.total} (${numero(i.percentagem)}%)"></span>`).join("")}
    </div>
    <ul class="ge-legenda">${itens.map(i => `<li><span class="ge-cor" style="background:${i.cor}"></span>${esc(i.nome)} <strong>${numero(i.percentagem)}%</strong></li>`).join("")}</ul>`;
}

function renderEstatisticas() {
  const e = calcularEstatisticas();
  const vazio = texto => `<p class="muted">${texto}</p>`;
  const semSessoes = fim => `<p class="aviso-acao">Faz uma sessão "<button type="button" class="ligacao-vermelha" data-ir-agora>Anime para agora</button>" para veres ${fim}</p>`;
  const cartao = (nome, valor, detalhe = "") =>
    `<div class="stat-card"><span class="stat-label">${nome}</span><strong class="stat-value">${valor}</strong>${detalhe ? `<span class="stat-label">${detalhe}</span>` : ""}</div>`;

  document.getElementById("stat-sessoes").textContent = e.sessoes;
  document.getElementById("stat-sugestoes").textContent = e.sugestoes;
  document.getElementById("stats-percentagens").innerHTML = e.confirmacoes.slice(0, 3)
    .map(c => cartao(c.nome, numero(c.percentagem) + "%")).join("");
  document.getElementById("grafico-confirmacoes").innerHTML = e.sugestoes
    ? graficoEmpilhado(e.confirmacoes.map((c, i) => ({ ...c, cor: CONFIRMACOES[i].cor })))
    : semSessoes("o gráfico");
  document.getElementById("tabela-generos").innerHTML = e.porGenero.length
    ? graficoBarras(e.porGenero.map(g => ({ nome: g.genero, valor: g.total })))
    : semSessoes("a distribuição");

  document.getElementById("stats-animes").innerHTML = [
    ...e.porEstado.map(s => cartao(s.nome, s.total)),
    cartao("Críticas", e.criticas)
  ].join("");
  document.getElementById("grafico-estados").innerHTML = e.porEstado.some(s => s.total)
    ? graficoBarras(e.porEstado.map(s => ({ nome: s.nome, valor: s.total })))
    : vazio("Ainda não marcaste nenhum anime.");
}