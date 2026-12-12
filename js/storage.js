const STORAGE_KEYS = {
  CACHE: "keyanime_catalog_cache_v1",
  USER_MARKS: "keyanime_user_marks_v1",     // { [mal_id]: { status, date, rating, comment } }
  SESSIONS: "keyanime_sessions_v1"          // [ { id, date, answers, suggestions: [{ id, title, confirmed }] } ]
};

// Base local embutida (RNF.8 + salvaguarda imediata < 300ms)
const SEED_ANIMES = [
  {
    id: 5114,
    title: "Fullmetal Alchemist: Brotherhood",
    synopsis: "Dois irmãos alquimistas procuram a Pedra Filosofal para restaurar os seus corpos após uma transmutação proibida falhada.",
    genres: ["Action", "Adventure", "Drama", "Fantasy"],
    episodes: 64,
    year: 2009,
    format: "TV",
    studio: "Bones",
    score: 9.09,
    popularity: 3200000,
    image: "https://cdn.myanimelist.net/images/anime/1208/94745.jpg"
  },
  {
    id: 52991,
    title: "Sousou no Frieren",
    synopsis: "Após derrotar o Rei Demónio, a maga elfa Frieren embarca numa nova jornada para compreender os humanos e o tempo.",
    genres: ["Adventure", "Drama", "Fantasy"],
    episodes: 28,
    year: 2023,
    format: "TV",
    studio: "Madhouse",
    score: 9.32,
    popularity: 950000,
    image: "https://cdn.myanimelist.net/images/anime/1015/138006.jpg"
  },
  {
    id: 1,
    title: "Cowboy Bebop",
    synopsis: "Em 2071, uma equipa de caçadores de recompensas viaja pelo sistema solar na nave Bebop a fugir do passado.",
    genres: ["Action", "Sci-Fi"],
    episodes: 26,
    year: 1998,
    format: "TV",
    studio: "Sunrise",
    score: 8.75,
    popularity: 1850000,
    image: "https://cdn.myanimelist.net/images/anime/4/19644.jpg"
  },
  {
    id: 9253,
    title: "Steins;Gate",
    synopsis: "Um autoproclamado cientista louco descobre como enviar mensagens para o passado através de um micro-ondas modificado.",
    genres: ["Drama", "Sci-Fi", "Suspense"],
    episodes: 24,
    year: 2011,
    format: "TV",
    studio: "White Fox",
    score: 9.07,
    popularity: 2550000,
    image: "https://cdn.myanimelist.net/images/anime/1935/127974.jpg"
  },
  {
    id: 16498,
    title: "Shingeki no Kyojin",
    synopsis: "A humanidade vive cercada por muralhas gigantes para se proteger dos Titãs devoradores de humanos.",
    genres: ["Action", "Drama", "Suspense"],
    episodes: 25,
    year: 2013,
    format: "TV",
    studio: "Wit Studio",
    score: 8.55,
    popularity: 3950000,
    image: "https://cdn.myanimelist.net/images/anime/10/47347.jpg"
  },
  {
    id: 32281,
    title: "Kimi no Na wa.",
    synopsis: "Dois adolescentes desconhecidos descobrem que estão ligados de forma misteriosa ao trocarem de corpos durante o sono.",
    genres: ["Drama", "Romance"],
    episodes: 1,
    year: 2016,
    format: "Movie",
    studio: "CoMix Wave Films",
    score: 8.84,
    popularity: 2750000,
    image: "https://cdn.myanimelist.net/images/anime/5/87048.jpg"
  }
];

const KeyStorage = {
  getBytesUsed() {
    let total = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      const v = localStorage.getItem(k) || "";
      total += (k.length + v.length) * 2;
    }
    return total;
  },

  checkQuotaWarning() {
    const alertEl = document.getElementById("storage-alert");
    const fourMB = 4 * 1024 * 1024;
    if (this.getBytesUsed() > fourMB) {
      alertEl.textContent = "Aviso (RNF.6): O armazenamento local ultrapassou 4 MB. Considere exportar os dados.";
      alertEl.classList.remove("hidden");
    } else {
      alertEl.classList.add("hidden");
    }
  },

  safeSet(key, value) {
    try {
      const serialized = JSON.stringify(value);
      localStorage.setItem(key, serialized);
      this.checkQuotaWarning();
      return true;
    } catch (err) {
      const alertEl = document.getElementById("storage-alert");
      alertEl.textContent = "Erro de armazenamento: Limite do navegador atingido. Os dados anteriores foram preservados.";
      alertEl.classList.remove("hidden");
      return false;
    }
  },

  safeGet(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  },

  getCatalogCache() {
    const cached = this.safeGet(STORAGE_KEYS.CACHE, null);
    if (cached && Array.isArray(cached) && cached.length > 0) {
      return cached;
    }
    this.safeSet(STORAGE_KEYS.CACHE, SEED_ANIMES);
    return [...SEED_ANIMES];
  },

  mergeCatalogCache(newItems) {
    const current = this.getCatalogCache();
    const map = new Map(current.map(a => [a.id, a]));
    newItems.forEach(item => {
      if (item && item.id) map.set(item.id, item);
    });
    const merged = Array.from(map.values());
    this.safeSet(STORAGE_KEYS.CACHE, merged);
    return merged;
  },

  getUserMarks() {
    return this.safeGet(STORAGE_KEYS.USER_MARKS, {});
  },

  saveUserMark(animeId, data) {
    const marks = this.getUserMarks();
    if (!data) {
      delete marks[animeId];
    } else {
      marks[animeId] = data;
    }
    return this.safeSet(STORAGE_KEYS.USER_MARKS, marks);
  },

  getSessions() {
    return this.safeGet(STORAGE_KEYS.SESSIONS, []);
  },

  saveSessions(sessions) {
    return this.safeSet(STORAGE_KEYS.SESSIONS, sessions);
  }
};
