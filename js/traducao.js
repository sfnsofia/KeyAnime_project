// Sinopses em português: tradutor do navegador (Chrome recente) ou, se não existir, MyMemory.
// Os dois tendem a dar português do Brasil, por isso o texto passa por adaptarPT.

// Palavras do Brasil e o equivalente em Portugal
const PT_BR_PT = {
  "trem": "comboio", "trens": "comboios", "ônibus": "autocarro", "garoto": "rapaz", "garotos": "rapazes",
  "garota": "rapariga", "garotas": "raparigas", "celular": "telemóvel", "celulares": "telemóveis",
  "equipe": "equipa", "equipes": "equipas", "registro": "registo", "registros": "registos",
  "usuário": "utilizador", "usuários": "utilizadores", "tela": "ecrã", "banheiro": "casa de banho",
  "sorvete": "gelado", "esporte": "desporto", "esportes": "desportos", "esportivo": "desportivo",
  "goleiro": "guarda-redes", "geladeira": "frigorífico", "xícara": "chávena", "contato": "contacto",
  "contatos": "contactos", "planejar": "planear", "planeja": "planeia", "planejam": "planeiam",
  "planejamento": "planeamento", "aluguel": "aluguer", "mangá": "manga", "mangás": "mangas",
  "ensino médio": "ensino secundário", "café da manhã": "pequeno-almoço", "aterrissar": "aterrar",
  "time de": "equipa de", "seu time": "a sua equipa", "detetive": "detetive", "moleque": "miúdo",
  "fã-clube": "clube de fãs", "academia militar": "academia militar", "Antônio": "António"
};
const ESTAR = "(estou|estás|está|estamos|estão|estava|estavas|estávamos|estavam|esteve|estiveram|estará|estarão|esteja|estejam|estar|ficou|ficam|fica|ficar|continua|continuam|continuou|continuar|anda|andam|andava|andavam)";

function adaptarPT(texto) {
  let t = texto;
  // "está fazendo" -> "está a fazer"
  t = t.replace(new RegExp(`\\b${ESTAR}\\s+(\\p{L}+?)(a|e|i)ndo\\b`, "giu"), (_, v, raiz, vogal) => `${v} a ${raiz}${vogal}r`);
  for (const [br, pt] of Object.entries(PT_BR_PT)) {
    t = t.replace(new RegExp(`(?<!\\p{L})${br}(?!\\p{L})`, "giu"), m => (m[0] === m[0].toUpperCase() ? pt[0].toUpperCase() + pt.slice(1) : pt));
  }
  // gênero -> género, fenômeno -> fenómeno, acadêmico -> académico
  t = t.replace(/([êô])([mn])(?=[aeiouáéíóú])/g, (_, v, c) => (v === "ê" ? "é" : "ó") + c);
  // "com sua família" -> "com a sua família", "de seu pai" -> "do seu pai"
  const artigo = { com: ["com a", "com o"], para: ["para a", "para o"], de: ["da", "do"], em: ["na", "no"] };
  t = t.replace(/\b(com|para|de|em) (suas?|seus?)\b/gi, (m, p, pos) => {
    const [fem, masc] = artigo[p.toLowerCase()];
    const forma = pos.toLowerCase().startsWith("sua") ? fem : masc;
    const plural = pos.toLowerCase().endsWith("s") ? "s" : "";
    const res = `${forma}${plural} ${pos}`;
    return p[0] === p[0].toUpperCase() ? res[0].toUpperCase() + res.slice(1) : res;
  });
  t = t.replace(/(^|[.!?]\s+)(Sua|Seu|Suas|Seus)\b/g, (_, ini, pos) => `${ini}${pos.startsWith("Sua") ? "A" : "O"}${pos.endsWith("s") ? "s" : ""} ${pos.toLowerCase()}`);
  return t;
}
const Traducao = {
  cache: null,
  tradutor: null,

  guardadas() {
    return (this.cache ??= Store.ler(CHAVES.TRADUCOES, {}));
  },

  async doNavegador(texto) {
    if (!("Translator" in self)) return null;
    try {
      const par = { sourceLanguage: "en", targetLanguage: "pt" }; // o navegador não distingue pt-PT
      // Só se o modelo já estiver instalado; caso contrário a criação pode ficar pendente
      if (await self.Translator.availability(par) !== "available") return null;
      this.tradutor ??= await self.Translator.create(par);
      return await this.tradutor.translate(texto);
    } catch {
      return null;
    }
  },

  // A MyMemory aceita no máximo 500 bytes por pedido: o texto é dividido por frases
  partes(texto, max = 450) {
    const partes = [""];
    for (const palavra of texto.split(" ")) {
      const atual = partes[partes.length - 1];
      const nova = atual ? `${atual} ${palavra}` : palavra;
      const fimDeFrase = atual.length > max / 2 && /[.!?]$/.test(atual);
      if (new TextEncoder().encode(nova).length > max || fimDeFrase) partes.push(palavra);
      else partes[partes.length - 1] = nova;
    }
    return partes;
  },

  async daMyMemory(texto) {
    const traduzidas = [];
    for (const parte of this.partes(texto)) {
      const url = `${CONFIG.TRADUCAO_URL}?langpair=en|pt-PT&q=${encodeURIComponent(parte)}`;
      const json = await (await fetch(url)).json();
      if (Number(json.responseStatus) !== 200) throw new Error("limite de tradução");
      traduzidas.push(json.responseData.translatedText);
    }
    return traduzidas.join(" ");
  },

  async sinopse(anime) {
    const chave = `${anime.id}:${anime.sinopse.length}`;
    if (this.guardadas()[chave]) return adaptarPT(this.guardadas()[chave]);
    const texto = await Promise.race([
      this.doNavegador(anime.sinopse),
      new Promise(r => setTimeout(r, 2500, null)) // se o tradutor não responder, usa a MyMemory
    ]) || await this.daMyMemory(anime.sinopse);
    this.guardadas()[chave] = texto;
    try {
      localStorage.setItem(CHAVES.TRADUCOES, JSON.stringify(this.cache));
    } catch {
      localStorage.removeItem(CHAVES.TRADUCOES);
    }
    return adaptarPT(texto);
  }
};
