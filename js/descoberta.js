// Página inicial (RF.4) e navegação
function recomendacoes() {
  const { marcas } = Conta.dados();
  const peso = {};
  Object.values(marcas)
    .filter(m => m.estado === "ja_vi" || m.estado === "a_ver")
    .forEach(m => m.anime.generos.forEach(g => { peso[g] = (peso[g] || 0) + 1; }));
  const pontos = a => a.generos.reduce((s, g) => s + (peso[g] || 0), 0) / Math.max(1, a.generos.length);

  // Não inclui nada já marcado como "Já vi" ou "A ver"
  return [...Api.cache.values()]
    .filter(a => !temMarca(a, ["ja_vi", "a_ver"]))
    .sort((a, b) => pontos(b) - pontos(a) || b.popularidade - a.popularidade)
    .slice(0, CONFIG.NUM_RECOMENDACOES);
}

function renderDescoberta() {
  const destaques = Api.destaquesEmCache();
  document.getElementById("destaques-grid").innerHTML = destaques.length
    ? destaques.map(a => cartaoAnime(a)).join("")
    : `<p class="muted">Ainda não há destaques disponíveis.</p>`;
  document.getElementById("recomendacoes-grid").innerHTML =
    Conta.ativa() ? recomendacoes().map(a => cartaoAnime(a)).join("") : "";
}

async function sincronizar() {
  const estado = document.getElementById("api-status");
  try {
    await Api.destaques();
    renderDescoberta();
    renderCatalogo();
    await Api.prepararConjunto();
    estado.textContent = `Dados atualizados: ${Api.fonte}`;
  } catch (erro) {
    Api.usarExemplos();
    const exemplos = [...Api.cache.values()].some(a => a.exemplo);
    estado.textContent = exemplos ? "Sem ligação: a mostrar 6 animes de exemplo" : "Sem ligação: dados guardados";
    Store.avisar(`A AniList e a Tenrai não responderam (${erro.message}). Se abriste o ficheiro numa pré-visualização (WhatsApp, Mail, Ficheiros), abre-o no Safari, Chrome ou Firefox.`);
    reiniciarQuestionario();
  }
  renderDescoberta();
  renderCatalogo();
}

function mudarSeparador(nome) {
  if (nome === "perfil" && !Conta.ativa()) return abrirConta();
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === nome));
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("active", p.id === `tab-${nome}`));
  window.scrollTo(0, 0);
}

function initDescoberta() {
  document.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => mudarSeparador(b.dataset.tab)));
}
