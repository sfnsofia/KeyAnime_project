// Perfil (RF.12) e histórico de pesquisas (RF.11)
let separadorPerfil = "ja_vi";

const notaBloco = n => `<span class="nota-bloco" aria-label="Nota ${n} de 10">${n}</span><span class="muted"> / 10</span>`;

function publicacao(id, anime, data, avaliacao) {
  return `
    <article class="publicacao">
      <button type="button" class="publicacao-capa" data-ficha="${Number(id)}" aria-label="Abrir ficha de ${esc(anime.titulo)}">
        <img src="${esc(anime.imagem)}" alt="">
      </button>
      <div class="publicacao-texto">
        <button type="button" class="publicacao-titulo" data-ficha="${Number(id)}">${esc(anime.titulo)}</button>
        <p class="muted small-text">${data}</p>
        ${avaliacao?.comentario ? `<p>${esc(avaliacao.comentario)}</p>` : ""}
      </div>
      ${avaliacao ? `<div class="publicacao-nota">${notaBloco(avaliacao.nota)}</div>` : ""}
    </article>`;
}

function renderPerfil() {
  const dados = Conta.dados();
  const nome = Conta.nome();
  const marcas = Object.entries(dados.marcas);
  const criticas = Object.entries(dados.avaliacoes);
  const texto = (id, v) => { document.getElementById(id).textContent = v; };

  texto("perfil-avatar", nome ? [...nome][0].toUpperCase() : "?");
  texto("perfil-nome", nome || "Visitante");
  Object.keys(ESTADOS).forEach(e => texto("num-" + e, marcas.filter(([, m]) => m.estado === e).length));
  texto("num-criticas", criticas.length);

  const separador = nome ? separadorPerfil : "estatisticas"; // sem conta só se vê o painel de estatísticas
  document.querySelectorAll("[data-ptab]").forEach(b => b.classList.toggle("active", b.dataset.ptab === separador));
  document.getElementById("painel-lista").classList.toggle("hidden", separador === "estatisticas");
  document.getElementById("painel-estatisticas").classList.toggle("hidden", separador !== "estatisticas");
  if (separador === "estatisticas") return;

  const porData = (a, b) => b[1].data.localeCompare(a[1].data);
  const cartoes = separador === "criticas"
    ? criticas.sort(porData).map(([id, a]) => publicacao(id, a.anime, a.data, a))
    : marcas.filter(([, m]) => m.estado === separador).sort(porData)
        .map(([id, m]) => publicacao(id, m.anime, m.data, dados.avaliacoes[id]));
  document.getElementById("painel-lista").innerHTML = cartoes.join("") || `<p class="muted vazio">Ainda não há nada aqui.</p>`;
}

function renderPesquisas() {
  const lista = document.getElementById("pesquisas-recentes");
  const campo = document.getElementById("filtro-pesquisa");
  const pesquisas = Conta.ativa() ? Conta.dados().pesquisas : [];
  const aberta = document.activeElement === campo || lista.contains(document.activeElement);
  lista.innerHTML = `<p class="pesquisas-titulo">Pesquisas recentes</p>` + pesquisas.map(p =>
    `<button type="button" role="option" data-termo="${esc(p.termo)}"><span aria-hidden="true">↺</span> ${esc(p.termo)}</button>`).join("");
  lista.classList.toggle("hidden", !(aberta && pesquisas.length));
}

function initPessoal() {
  document.querySelectorAll("[data-ptab]").forEach(b => b.addEventListener("click", () => {
    separadorPerfil = b.dataset.ptab;
    renderPerfil();
  }));

  const editor = document.getElementById("perfil-editar");
  const campoNome = document.getElementById("campo-novo-nome");
  const caixaPalavra = document.getElementById("confirmar-palavra");
  const erro = document.getElementById("editar-erro");
  const fecharEditor = () => {
    editor.classList.add("hidden");
    document.getElementById("campo-palavra-atual").value = "";
    erro.textContent = "";
  };
  document.getElementById("btn-editar-perfil").addEventListener("click", () => {
    campoNome.value = Conta.nome();
    caixaPalavra.classList.add("hidden");
    erro.textContent = "";
    editor.classList.toggle("hidden");
    if (!editor.classList.contains("hidden")) campoNome.focus();
  });
  // A palavra-passe só é pedida se o nome mudar
  campoNome.addEventListener("input", () =>
    caixaPalavra.classList.toggle("hidden", campoNome.value.trim().toLowerCase() === Conta.nome()));
  document.getElementById("btn-cancelar-edicao").addEventListener("click", fecharEditor);
  document.getElementById("btn-guardar-perfil").addEventListener("click", async () => {
    const novo = campoNome.value.trim().toLowerCase();
    if (novo !== Conta.nome()) {
      const msg = await Conta.mudarNome(novo, document.getElementById("campo-palavra-atual").value);
      if (msg) { erro.textContent = msg; return; }
    }
    fecharEditor();
    atualizarTudo();
  });

  document.getElementById("pesquisas-recentes").addEventListener("click", e => {
    const b = e.target.closest("[data-termo]");
    if (!b) return;
    const campo = document.getElementById("filtro-pesquisa");
    campo.value = b.dataset.termo;
    campo.dispatchEvent(new Event("input"));
    document.getElementById("pesquisas-recentes").classList.add("hidden");
  });
  const campo = document.getElementById("filtro-pesquisa");
  campo.addEventListener("focus", renderPesquisas);
  campo.addEventListener("keydown", e => { if (e.key === "Escape") document.getElementById("pesquisas-recentes").classList.add("hidden"); });
  campo.addEventListener("blur", () => setTimeout(renderPesquisas, 150)); // deixa clicar numa pesquisa antes de fechar
}
