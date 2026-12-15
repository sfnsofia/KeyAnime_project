// Catálogo (RF.1, RF.2), ficha (RF.3) e funções comuns de apresentação
const ESTADOS = { ja_vi: "Já vi", a_ver: "A ver", quero_ver: "Quero ver" };

function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function normalizar(t) {
  return String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

function nomeFormato(f) {
  return Object.values(FORMATOS).find(x => x.api.includes(f))?.nome || f || "Não disponível";
}

function temMarca(anime, estados = Object.keys(ESTADOS)) {
  const marcas = Object.entries(Conta.dados().marcas).filter(([, m]) => estados.includes(m.estado));
  if (marcas.some(([id]) => Number(id) === anime.id)) return true;
  const titulos = new Set(marcas.flatMap(([, m]) => [m.anime.titulo, ...(m.anime.titulosAlt || [])]).map(normalizar));
  return [anime.titulo, ...(anime.titulosAlt || [])].some(t => titulos.has(normalizar(t)));
}

function obterAnime(id) {
  const d = Conta.dados();
  return Api.cache.get(id) || d.marcas[id]?.anime || d.avaliacoes[id]?.anime || null;
}

function cartaoAnime(a, extra = "") {
  const marca = Conta.ativa() ? Conta.dados().marcas[a.id] : null;
  return `
    <article class="anime-card">
      <button type="button" class="anime-cover-wrap" data-ficha="${a.id}" aria-label="Abrir ficha de ${esc(a.titulo)}">
        <img class="anime-cover" src="${esc(a.imagem)}" alt="" loading="lazy">
        <span class="card-score">${a.pontuacao ? "★ " + a.pontuacao : "N/D"}</span>
        ${marca ? `<span class="card-status-tag">${ESTADOS[marca.estado]}</span>` : ""}
      </button>
      <div class="anime-card-body">
        <h3 class="anime-title" data-ficha="${a.id}">${esc(a.titulo)}</h3>
        <span class="anime-meta">${esc(nomeFormato(a.formato))} • ${a.ano || "N/D"}</span>
        ${extra}
      </div>
    </article>`;
}

function filtrosAtuais() {
  return {
    termo: document.getElementById("filtro-pesquisa").value.trim(),
    genero: document.getElementById("filtro-genero").value,
    ano: document.getElementById("filtro-ano").value.trim(),
    formato: document.getElementById("filtro-formato").value
  };
}

function cumpreFiltros(a, f) {
  const termo = normalizar(f.termo);
  return (!termo || [a.titulo, ...a.titulosAlt].some(t => normalizar(t).includes(termo)))
    && (!f.genero || a.generos.includes(f.genero))
    && (!f.ano || String(a.ano) === f.ano)
    && (!f.formato || FORMATOS[f.formato].api.includes(a.formato));
}

const Catalogo = { pagina: 1, haMais: false, pedido: 0, temporizador: null };

function renderCatalogo() {
  const f = filtrosAtuais();
  document.getElementById("btn-limpar-filtros").classList.toggle("hidden", !Object.values(f).some(Boolean));
  const lista = [...Api.cache.values()].filter(a => cumpreFiltros(a, f)).sort((a, b) => b.popularidade - a.popularidade);
  document.getElementById("catalogo-contador").textContent = `${lista.length} anime(s)`;
  document.getElementById("catalogo-grid").innerHTML = lista.map(a => cartaoAnime(a)).join("");
  document.getElementById("catalogo-vazio").classList.toggle("hidden", lista.length > 0);
  document.getElementById("btn-mais").classList.toggle("hidden", !Catalogo.haMais);
}

async function pedirCatalogo(pagina = 1) {
  const f = filtrosAtuais();
  const id = ++Catalogo.pedido;
  const ano = f.ano.length === 4 ? Number(f.ano) : null;
  try {
    const { haMais } = await Api.pedir({
      page: pagina,
      search: f.termo || undefined,
      sort: f.termo ? ["SEARCH_MATCH"] : ["POPULARITY_DESC"],
      genre: f.genero || undefined,
      formats: f.formato ? FORMATOS[f.formato].api : undefined,
      desde: ano ? ano * 10000 : undefined,
      ate: ano ? (ano + 1) * 10000 : undefined
    });
    if (id !== Catalogo.pedido) return; // resposta antiga
    if (f.termo.length >= 3) Conta.registarPesquisa(f.termo);
    Catalogo.pagina = pagina;
    Catalogo.haMais = haMais;
  } catch {
    if (id !== Catalogo.pedido) return;
    Catalogo.haMais = false;
    Store.avisar("Não foi possível contactar a AniList nem a Tenrai. A mostrar os animes guardados neste navegador. Se abriste o ficheiro numa pré-visualização (WhatsApp, Mail, Ficheiros), abre-o no Safari, Chrome ou Firefox.");
  }
  renderCatalogo();
}

let fichaAberta = null;

function abrirFicha(id) {
  fichaAberta = id;
  const a = obterAnime(id);
  if (!a) return;
  const d = Conta.dados();
  const marca = d.marcas[id];
  const av = d.avaliacoes[id];
  const na = v => (v === null || v === undefined || v === "" ? "Não disponível" : esc(v));

  const pessoal = !Conta.ativa()
    ? `<p class="aviso-acao"><button type="button" class="ligacao-vermelha" data-conta-modo="criar">Cria conta</button> ou
        <button type="button" class="ligacao-vermelha" data-conta-modo="entrar">inicia sessão</button> para marcar e avaliar este anime</p>`
    : `
      <div class="status-buttons">
        ${Object.entries(ESTADOS).map(([k, v]) => `<button type="button" class="btn btn-secondary marca-btn ${marca?.estado === k ? "selected" : ""}" aria-pressed="${marca?.estado === k}" data-marca="${k}">${marca?.estado === k ? "✓ " : ""}${v}</button>`).join("")}
        ${marca ? `<button type="button" class="btn btn-secondary" data-marca="">Remover marca</button>` : ""}
      </div>
      ${marca?.estado !== "ja_vi" ? "" : `<form id="form-avaliacao">
        <span id="av-rotulo">A minha avaliação</span>
        <div class="notas-escolha" role="group" aria-labelledby="av-rotulo">
          ${Array.from({ length: 10 }, (_, i) => `<button type="button" data-nota="${i + 1}" aria-label="${i + 1} de 10">${i + 1}</button>`).join("")}
        </div>
        <label for="av-texto">Comentário</label>
        <div class="campo-contador">
          <input id="av-texto" type="text" maxlength="${CONFIG.MAX_COMENTARIO}" value="${esc(av?.comentario)}" aria-describedby="av-restam">
          <span id="av-restam" class="contador" aria-live="polite"></span>
        </div>
        <div class="av-acoes">
          <button class="btn btn-primary">Guardar avaliação</button>
          ${av ? `<button type="button" id="av-remover" class="btn btn-secondary">Remover avaliação</button>` : ""}
        </div>
      </form>`}`;

  const el = document.getElementById("modal-conteudo");
  el.innerHTML = `
    <div class="sheet-header">
      <img class="sheet-poster" src="${esc(a.imagem)}" alt="Capa de ${esc(a.titulo)}">
      <div><div class="ficha-titulo"><h2 id="modal-titulo">${na(a.titulo)}</h2>
        <span class="ficha-score" title="Pontuação de referência">${a.pontuacao ? "★ " + a.pontuacao : "N/D"}</span></div>
      <h3>Sinopse</h3><p id="ficha-sinopse">${a.sinopse && a.idioma !== "pt" ? "A traduzir..." : na(a.sinopse)}</p>
      <p id="ficha-nota" class="muted small-text"></p></div>
    </div>
    <dl class="sheet-fields">
      <div><dt>Géneros</dt><dd>${na(a.generos.map(g => GENEROS[g] || g).join(", "))}</dd></div>
      <div><dt>Episódios</dt><dd>${na(a.episodios)}</dd></div>
      <div><dt>Ano</dt><dd>${na(a.ano)}</dd></div>
      <div><dt>Formato</dt><dd>${a.formato ? esc(nomeFormato(a.formato)) : "Não disponível"}</dd></div>
    </dl>
    <div class="personal-box">${pessoal}</div>`;

  if (a.sinopse && a.idioma !== "pt") {
    const p = el.querySelector("#ficha-sinopse"), nota = el.querySelector("#ficha-nota");
    Traducao.sinopse(a).then(t => { p.textContent = t; nota.textContent = "Tradução automática"; })
      .catch(() => { p.textContent = a.sinopse; nota.textContent = "Não foi possível traduzir: texto original em inglês."; });
  }

  el.querySelectorAll("[data-conta-modo]").forEach(b => b.addEventListener("click", () => abrirConta(b.dataset.contaModo)));

  el.querySelectorAll("[data-marca]").forEach(b => b.addEventListener("click", () => {
    Conta.marcar(a, b.dataset.marca);
    atualizarTudo();
    abrirFicha(id);
  }));

  const form = el.querySelector("#form-avaliacao");
  if (form) {
    const texto = el.querySelector("#av-texto");
    let nota = av?.nota || 0;
    const blocos = form.querySelectorAll("[data-nota]");
    const pintar = () => {
      blocos.forEach(b => {
        b.classList.toggle("escolhida", Number(b.dataset.nota) === nota);
        b.setAttribute("aria-pressed", Number(b.dataset.nota) === nota);
      });
    };
    blocos.forEach(b => b.addEventListener("click", () => { nota = Number(b.dataset.nota); pintar(); }));
    el.querySelector("#av-remover")?.addEventListener("click", () => { Conta.avaliar(a, 0, ""); atualizarTudo(); abrirFicha(id); });
    pintar();
    const restam = () => { el.querySelector("#av-restam").textContent = `${texto.value.length}/${CONFIG.MAX_COMENTARIO}`; };
    restam();
    texto.addEventListener("input", restam);
    form.addEventListener("submit", e => {
      e.preventDefault();
      if (!nota) return Store.avisar("Escolhe uma nota de 1 a 10 para guardar a avaliação.");
      Conta.avaliar(a, nota, texto.value);
      atualizarTudo();
      abrirFicha(id);
    });
  }
  document.getElementById("anime-modal").classList.remove("hidden");
  document.getElementById("modal-fechar").focus();
}

function initCatalogo() {
  const genero = document.getElementById("filtro-genero");
  Object.entries(GENEROS).forEach(([k, v]) => genero.add(new Option(v, k)));
  const formato = document.getElementById("filtro-formato");
  Object.entries(FORMATOS).forEach(([k, v]) => formato.add(new Option(v.nome, k)));

  ["filtro-pesquisa", "filtro-genero", "filtro-ano", "filtro-formato"].forEach(id => {
    document.getElementById(id).addEventListener("input", () => {
      Catalogo.haMais = false;
      renderCatalogo(); // RNF.1: resultado imediato a partir da cache
      clearTimeout(Catalogo.temporizador);
      Catalogo.temporizador = setTimeout(pedirCatalogo, CONFIG.ATRASO_PESQUISA_MS);
    });
  });

  // RF.11: o termo é registado quando a pesquisa é concluída (Enter ou saída do campo)
  document.getElementById("filtro-pesquisa").addEventListener("change", e => Conta.registarPesquisa(e.target.value.trim()));

  document.getElementById("btn-limpar-filtros").addEventListener("click", () => {
    ["filtro-pesquisa", "filtro-genero", "filtro-ano", "filtro-formato"].forEach(id => { document.getElementById(id).value = ""; });
    clearTimeout(Catalogo.temporizador);
    pedirCatalogo();
  });

  document.getElementById("btn-mais").addEventListener("click", () => pedirCatalogo(Catalogo.pagina + 1));

  const fechar = () => { document.getElementById("anime-modal").classList.add("hidden"); fichaAberta = null; };
  document.getElementById("modal-fechar").addEventListener("click", fechar);
  document.addEventListener("keydown", e => { if (e.key === "Escape") fechar(); });
  document.addEventListener("click", e => {
    const alvo = e.target.closest("[data-ficha]");
    if (alvo) abrirFicha(Number(alvo.dataset.ficha));
  });
}
