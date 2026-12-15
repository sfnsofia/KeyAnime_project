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



// Exportação (RF.14): o utilizador escolhe as secções e o formato
const SECCOES = {
  sessoes: "Sessões",
  marcas: "Marcas",
  avaliacoes: "Avaliações",
  estatisticas: "Estatísticas"
};

// Cada secção é uma tabela simples: colunas + linhas
function tabelaSeccao(seccao) {
  const d = Conta.dados();
  if (seccao === "sessoes") {
    return {
      colunas: ["Data", "Anime sugerido", "Confirmação", "Respostas"],
      linhas: d.sessoes.flatMap(s => {
        const respostas = Object.entries(s.respostas).filter(([id, v]) => opcao(id, v))
          .map(([id, v]) => `${pergunta(id).texto} ${opcao(id, v)[1]}`).join("; ");
        return (s.sugestoes || []).map(x => [s.data, x.titulo, textoConfirmacao(x.confirmacao), respostas]);
      })
    };
  }
  if (seccao === "marcas") {
    return {
      colunas: ["Anime", "Estado", "Data"],
      linhas: Object.values(d.marcas).map(m => [m.anime.titulo, ESTADOS[m.estado], m.data])
    };
  }
  if (seccao === "avaliacoes") {
    return {
      colunas: ["Anime", "Nota", "Comentário", "Data"],
      linhas: Object.values(d.avaliacoes).map(a => [a.anime.titulo, a.nota, a.comentario, a.data])
    };
  }
  const e = calcularEstatisticas();
  const linhas = [["Sessões", e.sessoes], ["Sugestões", e.sugestoes],
    ...e.confirmacoes.map(c => [`${c.nome} (%)`, numero(c.percentagem) + "%"])];
  if (Conta.ativa()) {
    linhas.push(...e.porEstado.map(s => [`Animes marcados: ${s.nome}`, s.total]), ["Críticas", e.criticas]);
  }
  linhas.push(...e.porGenero.map(g => [`Sugestões de ${g.genero}`, g.total]));
  return { colunas: ["Indicador", "Valor"], linhas };
}

function descarregar(nome, conteudo, tipo) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportar(seccoes, formato) {
  const tabelas = seccoes.map(s => ({ seccao: s, titulo: SECCOES[s], ...tabelaSeccao(s) }));
  const nome = "keyanime-" + (seccoes.length === 1 ? seccoes[0] : "dados");

  if (formato === "json") {
    // Cada linha passa a objeto com os nomes das colunas
    const json = Object.fromEntries(tabelas.map(t =>
      [t.seccao, t.linhas.map(l => Object.fromEntries(t.colunas.map((c, i) => [c, l[i]])))]));
    return descarregar(nome + ".json", JSON.stringify(json, null, 2), "application/json");
  }
  document.getElementById("impressao").innerHTML = relatorio(seccoes);
  window.print();
}

// Relatório em PDF: cartões, gráficos e listas, em vez de tabelas
const CORES_PDF = { ja_vi: "#257de0", quero_ver: "#f47230", nao_era: "#00b894", null: "#9ca3af", a_ver: "#6a4ce2" };

function barrasPDF(itens, cor = "#C8102E") {
  const max = Math.max(1, ...itens.map(i => i.valor));
  return `<div class="r-barras">${itens.map(i => `
    <div class="r-barra-linha"><span>${esc(i.nome)}</span>
      <span class="r-pista"><span style="width:${i.valor / max * 100}%;background:${i.cor || cor}"></span></span>
      <strong>${i.texto ?? i.valor}</strong></div>`).join("")}</div>`;
}

const dataPT = iso => /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split("-").reverse().join("/") : iso;

function relatorio(seccoes) {
  const d = Conta.dados();
  const e = calcularEstatisticas();
  const cartoes = lista => `<div class="r-cartoes">${lista.map(([nome, valor]) =>
    `<div class="r-cartao"><strong>${valor}</strong><span>${nome}</span></div>`).join("")}</div>`;
  const vazio = texto => `<p class="r-vazio">${texto}</p>`;
  const partes = [];

  if (seccoes.includes("estatisticas")) {
    const conf = e.confirmacoes.map((c, i) => ({ ...c, cor: CORES_PDF[CONFIRMACOES[i].chave] }));
    partes.push(`<section class="r-seccao"><h2>Estatísticas</h2>
      ${Conta.ativa() ? `<h3>Os meus animes</h3>
        ${cartoes([...e.porEstado.map(s => [s.nome, s.total]), ["Críticas", e.criticas]])}` : ""}
      <h3>Anime para agora</h3>
      ${cartoes([["Sessões", e.sessoes], ["Sugestões", e.sugestoes]])}
      ${e.sugestoes ? `
        <h4>Respostas às sugestões</h4>
        <div class="r-empilhada">${conf.filter(c => c.total).map(c => `<span style="flex:${c.total};background:${c.cor}"></span>`).join("")}</div>
        <div class="r-legenda">${conf.map(c => `<span><i style="background:${c.cor}"></i>${c.nome} <strong>${numero(c.percentagem)}%</strong></span>`).join("")}</div>
        <h4>Géneros dos animes sugeridos</h4>
        ${barrasPDF(e.porGenero.map(g => ({ nome: g.genero, valor: g.total })))}` : vazio("Ainda não há sessões.")}
    </section>`);
  }

  if (seccoes.includes("sessoes")) {
    partes.push(`<section class="r-seccao"><h2>Sessões</h2>
      ${d.sessoes.map(s => `
        <div class="r-sessao">
          <div class="r-sessao-topo"><strong>${esc(s.data.replace(/,? \d{2}:\d{2}:\d{2}$/, ""))}</strong><span>${(s.sugestoes || []).length} sugestões</span></div>
          <div class="r-chips">${Object.entries(s.respostas).filter(([id, v]) => opcao(id, v))
            .map(([id, v]) => `<span>${esc(opcao(id, v)[1])}</span>`).join("")}</div>
          <ul class="r-lista">${(s.sugestoes || []).map(x => `<li>${esc(x.titulo)}
            <span class="r-pill" style="background:${CORES_PDF[x.confirmacao || null]}">${textoConfirmacao(x.confirmacao)}</span></li>`).join("")}</ul>
        </div>`).join("") || vazio("Ainda não há sessões.")}
    </section>`);
  }

  if (seccoes.includes("marcas")) {
    const grupos = Object.entries(ESTADOS).map(([k, nome]) =>
      [nome, k, Object.values(d.marcas).filter(m => m.estado === k).sort((a, b) => b.data.localeCompare(a.data))]);
    partes.push(`<section class="r-seccao"><h2>Marcas</h2>
      <div class="r-colunas">${grupos.map(([nome, k, lista]) => `
        <div><h3><i style="background:${CORES_PDF[k]}"></i>${nome} <span>${lista.length}</span></h3>
          <ul class="r-lista">${lista.map(m => `<li>${esc(m.anime.titulo)}<small>${dataPT(m.data)}</small></li>`).join("") || "<li class='r-vazio'>Nenhum</li>"}</ul>
        </div>`).join("")}</div>
    </section>`);
  }

  if (seccoes.includes("avaliacoes")) {
    const lista = Object.values(d.avaliacoes).sort((a, b) => b.nota - a.nota);
    partes.push(`<section class="r-seccao"><h2>Avaliações</h2>
      ${lista.map(a => `
        <div class="r-avaliacao"><span class="r-nota">${a.nota}</span>
          <div><strong>${esc(a.anime.titulo)}</strong>${a.comentario ? `<p>${esc(a.comentario)}</p>` : ""}<small>${dataPT(a.data)}</small></div>
        </div>`).join("") || vazio("Ainda não há avaliações.")}
    </section>`);
  }

  return `
    <header class="r-cabecalho">
      <div><span class="r-marca">Key<b>Anime</b></span><span>Os meus dados</span></div>
      <div class="r-info">${Conta.ativa() ? esc(Conta.nome()) + "<br>" : ""}${new Date().toLocaleDateString("pt-PT")}</div>
    </header>
    ${partes.join("")}`;
}

function abrirExportacao() {
  const lista = document.getElementById("exp-seccoes");
  // Sem conta só existem sessões (desta visita) e estatísticas
  const disponiveis = Object.keys(SECCOES).filter(s => Conta.ativa() || s === "sessoes" || s === "estatisticas");
  lista.innerHTML = disponiveis.map(s =>
    `<label class="exp-opcao"><input type="checkbox" value="${s}" checked> ${SECCOES[s]}</label>`).join("");
  document.getElementById("exp-todos").checked = true;
  document.getElementById("exp-erro").textContent = "";
  document.getElementById("exportar-modal").classList.remove("hidden");
  document.getElementById("exp-todos").focus();
}

function initEstatisticas() {
  document.getElementById("painel-estatisticas").addEventListener("click", e => {
    if (!e.target.closest("[data-ir-agora]")) return;
    mudarSeparador("agora");
    document.getElementById("quiz").scrollIntoView({ block: "center" });
  });
  const modal = document.getElementById("exportar-modal");
  const todos = document.getElementById("exp-todos");
  const caixas = () => [...document.querySelectorAll("#exp-seccoes input")];
  const fechar = () => modal.classList.add("hidden");

  document.getElementById("btn-exportar").addEventListener("click", abrirExportacao);
  document.getElementById("exp-fechar").addEventListener("click", fechar);
  document.getElementById("exp-cancelar").addEventListener("click", fechar);
  modal.addEventListener("keydown", e => { if (e.key === "Escape") fechar(); });
  todos.addEventListener("change", () => caixas().forEach(c => { c.checked = todos.checked; }));
  document.getElementById("exp-seccoes").addEventListener("change", () => {
    todos.checked = caixas().every(c => c.checked);
  });
  document.getElementById("exp-confirmar").addEventListener("click", () => {
    const seccoes = caixas().filter(c => c.checked).map(c => c.value);
    if (!seccoes.length) {
      document.getElementById("exp-erro").textContent = "Escolhe pelo menos um tipo de dados.";
      return;
    }
    fechar();
    exportar(seccoes, document.querySelector("[name=exp-formato]:checked").value);
  });
}

function atualizarTudo() {
  renderConta();
  renderDescoberta();
  renderCatalogo();
  renderHistorico();
  renderPerfil();
  renderPesquisas();
  renderEstatisticas();
}

document.addEventListener("DOMContentLoaded", () => {
  Api.carregarCache();
  initConta();
  initCatalogo();
  initDescoberta();
  initSugestoes();
  initPessoal();
  initEstatisticas();
  atualizarTudo();
  Store.verificarLimite();
  sincronizar();
});