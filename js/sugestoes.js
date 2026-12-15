// "Anime para agora" (RF.5, RF.6, RF.7, RF.10): um ecrã por pergunta
// Perguntas definidas pelo grupo (binárias e de escolha múltipla)
const FANTASTICO = ["Fantasy", "Sci-Fi", "Supernatural", "Mecha"];
const PERGUNTAS = [
  { id: "formato", texto: "Filme ou série?", opcoes: [
    ["filme", "Filme", a => a.formato === "MOVIE"],
    ["serie", "Série", a => FORMATOS.serie.api.includes(a.formato)]] },
  { id: "duracao", texto: "Que duração preferes?", saltar: r => r.formato === "filme", opcoes: [
    ["curto", "Curto (até 12-13 episódios)", a => a.episodios !== null && a.episodios <= 13],
    ["longo", "Longo (mais de 13 episódios)", a => a.episodios === null || a.episodios > 13]] },
  { id: "mundo", texto: "Mundo real ou fantástico?", opcoes: [
    ["real", "Mundo real", a => !a.generos.some(g => FANTASTICO.includes(g))],
    ["fantastico", "Fantástico", a => a.generos.some(g => FANTASTICO.includes(g))]] },
  { id: "tema", texto: "Focado em que tema?", opcoes: [
    ["acao", "Ação", a => a.generos.includes("Action")],
    ["comedia", "Comédia", a => a.generos.includes("Comedy")],
    ["drama", "Drama / romance", a => a.generos.some(g => ["Drama", "Romance"].includes(g))],
    ["misterio", "Mistério / suspense", a => a.generos.some(g => ["Mystery", "Thriller", "Psychological"].includes(g))],
    ["fantasia", "Fantasia / ficção científica", a => a.generos.some(g => ["Fantasy", "Sci-Fi"].includes(g))]] },
  { id: "protagonista", texto: "Protagonista adulto ou adolescente/jovem?", opcoes: [
    ["adulto", "Adulto", a => a.publico === "adulto"],
    ["jovem", "Adolescente / Jovem", a => a.publico === "jovem"]] },
  { id: "epoca", texto: "Que estilo de animação prefere?", opcoes: [
    ["antigo", "Antes de 2010", a => a.ano !== null && a.ano < 2010],
    ["2010", "2010 – 2019", a => a.ano >= 2010 && a.ano <= 2019],
    ["recente", "2020 – presente", a => a.ano >= 2020]] },
  { id: "popular", texto: "Queres um dos animes mais populares?", opcoes: [
    ["sim", "Sim", a => a.popularidade >= mediana()],
    ["nao", "Não", a => a.popularidade < mediana()]] }
];

function mediana() {
  const valores = [...Api.cache.values()].map(a => a.popularidade).sort((a, b) => a - b);
  return valores[Math.floor(valores.length / 2)] || 0;
}

const pergunta = id => PERGUNTAS.find(p => p.id === id);
const opcao = (id, v) => pergunta(id)?.opcoes.find(o => o[0] === v); // "Tanto faz" não tem opção
const perguntasAtivas = () => PERGUNTAS.filter(p => !p.saltar?.(Quiz.respostas));

const Quiz = { passo: 0, respostas: {}, sessao: null };

// Animes recusados hoje ("Não era o que pretendia")
function recusadosHoje() {
  const hojeTexto = new Date().toDateString();
  return new Set(Conta.dados().sessoes
    .filter(s => new Date(s.id).toDateString() === hojeTexto)
    .flatMap(s => (s.sugestoes || []).filter(x => x.confirmacao === "nao_era").map(x => x.id)));
}

function elegiveis(respostas) {
  const recusados = recusadosHoje();
  return [...Api.cache.values()]
    .filter(a => !temMarca(a))
    .filter(a => !recusados.has(a.id)) // RF.10: nada com marca ("Já vi", "A ver" ou "Quero ver")
    .filter(a => a.estado !== "NOT_YET_RELEASED") // ainda não estreou
    .filter(a => Object.entries(respostas).every(([id, v]) => opcao(id, v)?.[2](a) ?? true));
}

function renderPergunta() {
  const ativas = perguntasAtivas();
  const p = ativas[Quiz.passo];
  const progresso = Math.round(Quiz.passo / ativas.length * 100);
  document.getElementById("quiz").innerHTML = `
    <div class="quiz-topo">
      ${Quiz.passo ? `<button type="button" class="quiz-voltar" data-voltar>← Voltar</button>` : "<span></span>"}
      <span class="muted">Pergunta ${Quiz.passo + 1} de ${ativas.length}</span>
    </div>
    <div class="quiz-progresso"><span style="width:${progresso}%"></span></div>
    <div class="quiz-centro">
      <h3 class="quiz-pergunta">${p.texto}</h3>
      <div class="quiz-opcoes ${p.opcoes.length === 2 ? "binaria" : ""}">${p.opcoes.map(o =>
        `<button type="button" class="quiz-opcao" data-resposta="${o[0]}">${o[1]}</button>`).join("")}</div>
      <button type="button" class="quiz-saltar" data-resposta="tanto">Tanto faz / saltar pergunta</button>
      <p class="muted small-text">${elegiveis(Quiz.respostas).length} anime(s) possíveis</p>
    </div>`;
}

function reiniciarQuestionario() {
  Quiz.passo = 0;
  Quiz.respostas = {};
  Quiz.sessao = null;
  document.getElementById("sugestoes-resultado").classList.add("hidden");
  document.getElementById("quiz").classList.remove("hidden");
  renderPergunta();
}

function terminar() {
  if (!Object.values(Quiz.respostas).some(v => v !== "tanto")) {
    document.getElementById("quiz").innerHTML = `
      <div class="quiz-centro">
        <h3 class="quiz-pergunta">Nenhum anime encontrado</h3>
        <p class="muted">Saltaste todas as perguntas. Responde a pelo menos uma para receberes sugestões.</p>
        <button type="button" class="btn btn-primary" data-recomecar>Responder de novo</button>
      </div>`;
    return;
  }
  const lista = elegiveis(Quiz.respostas);
  if (!lista.length) return renderSemResultados();

  // Sorteio entre os mais populares, para sessões iguais não serem sempre iguais
  const escolhidos = lista.sort((a, b) => b.popularidade - a.popularidade).slice(0, 20)
    .map(a => [Math.random(), a]).sort((x, y) => x[0] - y[0])
    .slice(0, CONFIG.MAX_SUGESTOES).map(x => x[1]);

  Quiz.sessao = {
    id: Date.now(),
    data: new Date().toLocaleString("pt-PT"),
    respostas: { ...Quiz.respostas },
    estado: "terminada",
    sugestoes: escolhidos.map(a => ({ id: a.id, titulo: a.titulo, generos: a.generos, confirmacao: null }))
  };
  const d = Conta.dados(); // sem conta fica só em memória
  d.sessoes.unshift(Quiz.sessao);
  Conta.guardar(d);
  renderSugestoes();
  atualizarTudo();
}

function renderSemResultados() {
  document.getElementById("quiz").innerHTML = `
    <h3>Nenhum anime cumpre todas as respostas.</h3>
    <p>Retira uma resposta:</p>
    <div class="status-buttons">${Object.entries(Quiz.respostas).filter(([id, v]) => opcao(id, v)).map(([id, v]) =>
      `<button type="button" class="btn btn-secondary" data-retirar="${id}">${pergunta(id).texto} ${opcao(id, v)[1]}</button>`).join("")}</div>
    <button type="button" class="btn btn-primary" data-recomecar>Recomeçar</button>`;
}

const textoConfirmacao = c => (c ? ({ ja_vi: "Já vi", quero_ver: "Quero ver", nao_era: "Não era o que pretendia" })[c] : "Sem confirmação");

function renderSugestoes() {
  document.getElementById("quiz").classList.add("hidden");
  document.getElementById("sugestoes-resultado").classList.remove("hidden");
  document.getElementById("sugestoes-lista").innerHTML = Quiz.sessao.sugestoes.map(s => {
    const a = obterAnime(s.id);
    const botao = valor => `<button type="button" class="btn btn-secondary confirmar-btn ${s.confirmacao === valor ? "selected" : ""}"
      aria-pressed="${s.confirmacao === valor}" data-confirmar="${valor}" data-id="${s.id}">${s.confirmacao === valor ? "✓ " : ""}${textoConfirmacao(valor)}</button>`;
    const acoes = botao("ja_vi") + botao("quero_ver") + botao("nao_era");
    return cartaoAnime(a, `<div class="confirm-actions">${acoes}</div>`);
  }).join("");
}

// RF.6: uma confirmação por sugestão, que pode ser alterada
function confirmar(animeId, valor) {
  // "Quero ver" fica no perfil, por isso precisa de conta
  if (valor === "quero_ver" && !Conta.ativa()) {
    Quiz.pendente = animeId;
    return abrirConta();
  }
  const d = Conta.dados();
  const sessao = d.sessoes.find(s => s.id === Quiz.sessao.id);
  const sug = sessao?.sugestoes.find(s => s.id === animeId);
  if (!sug || sug.confirmacao === valor) return;
  const anterior = sug.confirmacao;
  sug.confirmacao = valor;
  if (!Conta.guardar(d)) return;
  Quiz.sessao = sessao;
  const anime = obterAnime(animeId);
  if (valor !== "nao_era") Conta.marcar(anime, valor);
  // Se a marca veio da confirmação anterior, sai com ela
  else if (anterior && Conta.dados().marcas[animeId]?.estado === anterior) Conta.marcar(anime, "");
  renderSugestoes();
  atualizarTudo();
}

function renderHistorico() {
  const sessoes = Conta.ativa() ? Conta.dados().sessoes : [];
  document.getElementById("historico-sessoes").innerHTML = sessoes.map(s => `
    <div class="history-item">
      <strong>${esc(s.data)}</strong>
      <p class="muted">${Object.entries(s.respostas).filter(([id, v]) => opcao(id, v))
        .map(([id, v]) => esc(`${pergunta(id).texto} ${opcao(id, v)[1]}`)).join(" · ")}</p>
      <ul>${s.sugestoes.map(x => `<li>${esc(x.titulo)}: ${textoConfirmacao(x.confirmacao)}</li>`).join("")}</ul>
    </div>`).join("") || `<p class="muted">Ainda não há sessões guardadas.</p>`;
}

function initSugestoes() {
  document.getElementById("quiz").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.resposta) {
      Quiz.respostas[perguntasAtivas()[Quiz.passo].id] = b.dataset.resposta;
      if (++Quiz.passo < perguntasAtivas().length) renderPergunta(); else terminar();
    } else if (b.hasAttribute("data-voltar")) {
      Quiz.passo--;
      delete Quiz.respostas[perguntasAtivas()[Quiz.passo].id];
      renderPergunta();
    } else if (b.dataset.retirar) {
      delete Quiz.respostas[b.dataset.retirar];
      terminar();
    } else if (b.hasAttribute("data-recomecar")) {
      reiniciarQuestionario();
    }
  });
  document.getElementById("sugestoes-lista").addEventListener("click", e => {
    const b = e.target.closest("[data-confirmar]");
    if (b) confirmar(Number(b.dataset.id), b.dataset.confirmar);
  });
  document.getElementById("btn-novo-questionario").addEventListener("click", reiniciarQuestionario);
  document.getElementById("btn-historico").addEventListener("click", e => {
    const aberto = e.currentTarget.getAttribute("aria-expanded") === "true";
    e.currentTarget.setAttribute("aria-expanded", String(!aberto));
    e.currentTarget.textContent = aberto ? "Histórico de sessões" : "Esconder histórico de sessões";
    document.getElementById("historico-sessoes").classList.toggle("hidden", aberto);
  });
  reiniciarQuestionario();
}
