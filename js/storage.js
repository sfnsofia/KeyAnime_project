// Persistência em localStorage (RNF.6)
const PREFIXO = "keyanime_v2_";
const CHAVES = {
  CACHE: PREFIXO + "cache3",
  CONJUNTO: PREFIXO + "cache3_data",
  DESTAQUES: PREFIXO + "destaques3",
  CONTAS: PREFIXO + "contas",
  ATIVA: PREFIXO + "conta_ativa",
  TRADUCOES: PREFIXO + "traducoes",
  dados: nome => PREFIXO + "dados_" + nome
};

const Store = {
  ler(chave, omissao) {
    try {
      const v = localStorage.getItem(chave);
      return v === null ? omissao : JSON.parse(v);
    } catch {
      return omissao;
    }
  },

  // Se não houver espaço, liberta a cache (não é um dado pessoal) e tenta de novo.
  // Se falhar, setItem não altera o valor anterior.
  escrever(chave, valor) {
    const texto = JSON.stringify(valor);
    try {
      localStorage.setItem(chave, texto);
    } catch {
      try {
        localStorage.removeItem(CHAVES.CACHE);
        localStorage.removeItem(CHAVES.CONJUNTO);
        localStorage.setItem(chave, texto);
      } catch {
        this.avisar("Não foi possível guardar: o armazenamento do navegador está cheio. Os dados anteriores não foram alterados.");
        return false;
      }
    }
    this.verificarLimite();
    return true;
  },

  guardarCache(lista) {
    try {
      localStorage.setItem(CHAVES.CACHE, JSON.stringify(lista));
    } catch {
      localStorage.removeItem(CHAVES.CACHE); // a aplicação continua com a cache em memória
    }
  },

  bytesPessoais() {
    let total = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k === CHAVES.CONTAS || k.startsWith(PREFIXO + "dados_")) {
        total += (k.length + localStorage.getItem(k).length) * 2;
      }
    }
    return total;
  },

  verificarLimite() {
    if (this.bytesPessoais() > CONFIG.LIMITE_AVISO_BYTES) {
      this.avisar("Os teus dados pessoais ultrapassam o limite recomendado. Exporta-os e apaga o que já não precisas.");
    }
  },

  avisar(mensagem) {
    const el = document.getElementById("aviso");
    el.textContent = mensagem;
    el.classList.remove("hidden");
  }
};
