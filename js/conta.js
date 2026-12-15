// Conta local e dados pessoais. Sem servidor: não é autenticação real.
const dadosVazios = () => ({ marcas: {}, avaliacoes: {}, sessoes: [], pesquisas: [] });

async function resumo(texto) {
  if (window.crypto?.subtle) {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
  }
  let h = 5381;
  for (const c of texto) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
  return "s" + h.toString(16);
}

const Conta = {
  visitante: dadosVazios(), // sem conta: só em memória, perde-se ao recarregar

  nome() {
    const n = Store.ler(CHAVES.ATIVA, null);
    return n && Object.hasOwn(Store.ler(CHAVES.CONTAS, {}), n) ? n : null;
  },

  ativa() { return this.nome() !== null; },

  dados() {
    const n = this.nome();
    return n ? { ...dadosVazios(), ...Store.ler(CHAVES.dados(n), {}) } : this.visitante;
  },

  guardar(dados) {
    const n = this.nome();
    if (!n) { this.visitante = dados; return true; }
    return Store.escrever(CHAVES.dados(n), dados);
  },

  async criar(nome, palavra) {
    const contas = Store.ler(CHAVES.CONTAS, {});
    const id = nome.trim().toLowerCase();
    if (!id || palavra.length < 4) return "Indica um nome e uma palavra-passe com pelo menos 4 caracteres.";
    if (Object.hasOwn(contas, id)) return "Já existe uma conta com esse nome neste navegador.";
    contas[id] = await resumo(id + ":" + palavra);
    if (!Store.escrever(CHAVES.CONTAS, contas)) return "Não foi possível criar a conta.";
    Store.escrever(CHAVES.ATIVA, id);
    return null;
  },

  async entrar(nome, palavra) {
    const contas = Store.ler(CHAVES.CONTAS, {});
    const id = nome.trim().toLowerCase();
    if (!Object.hasOwn(contas, id) || contas[id] !== await resumo(id + ":" + palavra)) {
      return "Nome ou palavra-passe incorretos.";
    }
    Store.escrever(CHAVES.ATIVA, id);
    return null;
  },

  // A palavra-passe é guardada com o nome, por isso é pedida para mudar o nome
  async mudarNome(novo, palavra) {
    const antigo = this.nome();
    const contas = Store.ler(CHAVES.CONTAS, {});
    if (!novo) return "Indica um nome de utilizador.";
    if (Object.hasOwn(contas, novo)) return "Já existe uma conta com esse nome neste navegador.";
    if (contas[antigo] !== await resumo(antigo + ":" + palavra)) return "Palavra-passe incorreta.";
    if (!Store.escrever(CHAVES.dados(novo), this.dados())) return "Não foi possível guardar.";
    contas[novo] = await resumo(novo + ":" + palavra);
    delete contas[antigo];
    if (!Store.escrever(CHAVES.CONTAS, contas)) {
      localStorage.removeItem(CHAVES.dados(novo));
      return "Não foi possível guardar.";
    }
    localStorage.removeItem(CHAVES.dados(antigo));
    Store.escrever(CHAVES.ATIVA, novo);
    return null;
  },

  sair() {
    localStorage.removeItem(CHAVES.ATIVA);
    this.visitante = dadosVazios();
  },

  // RF.8: no máximo uma marca por anime, com data
  marcar(anime, estado) {
    if (!this.ativa()) return false;
    const d = this.dados();
    if (estado) d.marcas[anime.id] = { estado, data: hoje(), anime };
    else delete d.marcas[anime.id];
    return this.guardar(d);
  },

  // RF.9: avaliação independente da marca
  avaliar(anime, nota, comentario) {
    if (!this.ativa()) return false;
    const d = this.dados();
    if (nota) d.avaliacoes[anime.id] = { nota, comentario: comentario.slice(0, CONFIG.MAX_COMENTARIO), data: hoje(), anime };
    else delete d.avaliacoes[anime.id];
    return this.guardar(d);
  },

  // RF.11: últimos termos pesquisados, só com conta
  registarPesquisa(termo) {
    if (!this.ativa() || !termo) return;
    const d = this.dados();
    const n = normalizar(termo);
    // "fri" e depois "frieren" contam como uma só pesquisa
    d.pesquisas = [{ termo, data: hoje() }, ...d.pesquisas.filter((p, i) => {
      const q = normalizar(p.termo);
      return q !== n && !(i === 0 && (n.startsWith(q) || q.startsWith(n)));
    })]
      .slice(0, CONFIG.MAX_PESQUISAS);
    this.guardar(d);
    if (typeof renderPesquisas === "function") renderPesquisas();
  }
};

function hoje() {
  const d = new Date();
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

let modoConta = "entrar";

function abrirConta(modo = "entrar") {
  modoConta = modo;
  const criar = modo === "criar";
  document.getElementById("conta-titulo").textContent = criar ? "Criar conta" : "Entrar";
  document.getElementById("btn-conta-ok").textContent = criar ? "Criar conta" : "Entrar";
  document.getElementById("conta-pergunta").textContent = criar ? "Já tens conta?" : "Ainda não tem conta?";
  document.getElementById("btn-conta-modo").textContent = "Clique aqui";
  document.getElementById("conta-erro").textContent = "";
  document.getElementById("conta-modal").classList.remove("hidden");
  document.getElementById("campo-nome").focus();
}

function fecharConta() {
  document.getElementById("conta-modal").classList.add("hidden");
  document.getElementById("campo-nome").value = "";
  document.getElementById("campo-palavra").value = "";
}

async function submeterConta() {
  const nome = document.getElementById("campo-nome").value;
  const palavra = document.getElementById("campo-palavra").value;
  const erro = document.getElementById("conta-erro");
  let msg;
  try {
    localStorage.setItem("keyanime_teste", "1");
    localStorage.removeItem("keyanime_teste");
    msg = await Conta[modoConta](nome, palavra);
  } catch {
    msg = "Este navegador não deixa guardar dados. Abre o ficheiro diretamente no Chrome, Edge ou Firefox.";
  }
  erro.textContent = msg || "";
  if (msg) return;
  const pendente = Quiz.pendente;
  const sessao = Quiz.sessao;
  fecharConta();
  if (pendente && sessao) {
    const d = Conta.dados();
    d.sessoes.unshift(sessao);
    Conta.guardar(d);
    Conta.visitante = dadosVazios();
    confirmar(pendente, "quero_ver");
  } else if (fichaAberta !== null) {
    reiniciarQuestionario();
    abrirFicha(fichaAberta);
  } else {
    reiniciarQuestionario();
    mudarSeparador("perfil");
  }
  Quiz.pendente = null;
  atualizarTudo();
}

// Sem <form>: assim funciona também em pré-visualizações que bloqueiam o envio de formulários
function initConta() {
  document.querySelectorAll("[data-abrir-conta]").forEach(b => b.addEventListener("click", () => abrirConta()));
  document.getElementById("btn-conta-ok").addEventListener("click", submeterConta);
  document.getElementById("btn-conta-modo").addEventListener("click", () => abrirConta(modoConta === "entrar" ? "criar" : "entrar"));
  document.getElementById("conta-fechar").addEventListener("click", () => { Quiz.pendente = null; fecharConta(); });
  document.getElementById("conta-modal").addEventListener("keydown", e => {
    if (e.key === "Escape") { e.stopPropagation(); Quiz.pendente = null; fecharConta(); }
    if (e.key === "Enter" && e.target.tagName === "INPUT") submeterConta();
  });
  document.getElementById("btn-perfil-topo").addEventListener("click", () => mudarSeparador("perfil"));
  document.getElementById("btn-sair").addEventListener("click", () => {
    Conta.sair();
    reiniciarQuestionario();
    atualizarTudo();
  });
}

function renderConta() {
  const nome = Conta.nome();
  document.getElementById("btn-entrar-topo").classList.toggle("hidden", !!nome);
  document.getElementById("btn-perfil-topo").classList.toggle("hidden", !nome);
  document.getElementById("btn-perfil-topo").textContent = nome ? [...nome][0].toUpperCase() : "";
  document.querySelectorAll(".so-conta").forEach(el => el.classList.toggle("hidden", !nome));
  document.querySelectorAll(".sem-conta").forEach(el => el.classList.toggle("hidden", !!nome));

  // As estatísticas e a exportação existem com e sem conta: sem conta ficam no "Anime para agora"
  const painel = document.getElementById("painel-estatisticas");
  const destino = nome ? document.querySelector(".perfil") : document.getElementById("tab-agora");
  if (painel.parentElement !== destino) destino.appendChild(painel);
  document.getElementById("titulo-agora").textContent = nome ? "Anime para agora" : "Estatísticas";
  if (!nome && document.getElementById("tab-perfil").classList.contains("active")) mudarSeparador("inicio");
}
