// Animes: API AniList (principal) e Tenrai (alternativa), com cache
const GENEROS = {
  "Action": "Ação", "Adventure": "Aventura", "Comedy": "Comédia", "Drama": "Drama",
  "Fantasy": "Fantasia", "Horror": "Terror", "Mecha": "Mecha", "Music": "Música",
  "Mystery": "Mistério", "Psychological": "Psicológico", "Romance": "Romance",
  "Sci-Fi": "Ficção científica", "Slice of Life": "Slice of life", "Sports": "Desporto",
  "Supernatural": "Sobrenatural", "Thriller": "Suspense"
};

const FORMATOS = {
  serie: { nome: "Série", api: ["TV", "TV_SHORT", "ONA"] },
  filme: { nome: "Filme", api: ["MOVIE"] },
  ova: { nome: "OVA", api: ["OVA"] },
  especial: { nome: "Especial", api: ["SPECIAL"] }
};

// Só usados quando a AniList não responde e ainda não há nada guardado
const EXEMPLOS = [
  {"id": 5114, "titulo": "Fullmetal Alchemist: Brotherhood", "titulosAlt": ["Fullmetal Alchemist: Brotherhood"], "sinopse": "Dois irmãos alquimistas procuram a Pedra Filosofal para restaurar os seus corpos após uma transmutação proibida falhada.", "generos": ["Action", "Adventure", "Drama", "Fantasy"], "episodios": 64, "ano": 2009, "formato": "TV", "pontuacao": 91, "popularidade": 3200000, "imagem": "https://cdn.myanimelist.net/images/anime/1208/94745.jpg", "exemplo": true, "idioma": "pt", "estado": "FINISHED", "publico": null},
  {"id": 52991, "titulo": "Sousou no Frieren", "titulosAlt": ["Sousou no Frieren"], "sinopse": "Após derrotar o Rei Demónio, a maga elfa Frieren embarca numa nova jornada para compreender os humanos e o tempo.", "generos": ["Adventure", "Drama", "Fantasy"], "episodios": 28, "ano": 2023, "formato": "TV", "pontuacao": 93, "popularidade": 950000, "imagem": "https://cdn.myanimelist.net/images/anime/1015/138006.jpg", "exemplo": true, "idioma": "pt", "estado": "FINISHED", "publico": null},
  {"id": 1, "titulo": "Cowboy Bebop", "titulosAlt": ["Cowboy Bebop"], "sinopse": "Em 2071, uma equipa de caçadores de recompensas viaja pelo sistema solar na nave Bebop a fugir do passado.", "generos": ["Action", "Sci-Fi"], "episodios": 26, "ano": 1998, "formato": "TV", "pontuacao": 88, "popularidade": 1850000, "imagem": "https://cdn.myanimelist.net/images/anime/4/19644.jpg", "exemplo": true, "idioma": "pt", "estado": "FINISHED", "publico": null},
  {"id": 9253, "titulo": "Steins;Gate", "titulosAlt": ["Steins;Gate"], "sinopse": "Um autoproclamado cientista louco descobre como enviar mensagens para o passado através de um micro-ondas modificado.", "generos": ["Drama", "Sci-Fi", "Thriller"], "episodios": 24, "ano": 2011, "formato": "TV", "pontuacao": 91, "popularidade": 2550000, "imagem": "https://cdn.myanimelist.net/images/anime/1935/127974.jpg", "exemplo": true, "idioma": "pt", "estado": "FINISHED", "publico": null},
  {"id": 16498, "titulo": "Shingeki no Kyojin", "titulosAlt": ["Shingeki no Kyojin"], "sinopse": "A humanidade vive cercada por muralhas gigantes para se proteger dos Titãs devoradores de humanos.", "generos": ["Action", "Drama", "Thriller"], "episodios": 25, "ano": 2013, "formato": "TV", "pontuacao": 86, "popularidade": 3950000, "imagem": "https://cdn.myanimelist.net/images/anime/10/47347.jpg", "exemplo": true, "idioma": "pt", "estado": "FINISHED", "publico": null},
  {"id": 32281, "titulo": "Kimi no Na wa.", "titulosAlt": ["Kimi no Na wa."], "sinopse": "Dois adolescentes desconhecidos descobrem que estão ligados de forma misteriosa ao trocarem de corpos durante o sono.", "generos": ["Drama", "Romance"], "episodios": 1, "ano": 2016, "formato": "MOVIE", "pontuacao": 88, "popularidade": 2750000, "imagem": "https://cdn.myanimelist.net/images/anime/5/87048.jpg", "exemplo": true, "idioma": "pt", "estado": "FINISHED", "publico": null}
];

const QUERY = `
query ($page: Int, $perPage: Int, $search: String, $genre: String, $formats: [MediaFormat],
       $desde: FuzzyDateInt, $ate: FuzzyDateInt, $sort: [MediaSort]) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { hasNextPage }
    media(type: ANIME, isAdult: false, search: $search, genre: $genre, format_in: $formats,
          startDate_greater: $desde, startDate_lesser: $ate, sort: $sort) {
      id idMal title { romaji english native } synonyms description(asHtml: false) genres
      episodes seasonYear startDate { year } format averageScore popularity status
      tags { name rank }
      coverImage { large }
    }
  }
}`;

function limparSinopse(texto) {
  return (texto || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 700);
}

// Público-alvo a partir das etiquetas: "adulto", "jovem" ou null (desconhecido)
const PUBLICO_ADULTO = ["Primarily Adult Cast", "Adult Cast", "Seinen", "Josei", "Workplace"];
const PUBLICO_JOVEM = ["Primarily Teen Cast", "School", "Shounen", "Shoujo", "Kids", "Primarily Child Cast"];
function publico(etiquetas) {
  const adulto = etiquetas.filter(t => PUBLICO_ADULTO.includes(t)).length;
  const jovem = etiquetas.filter(t => PUBLICO_JOVEM.includes(t)).length;
  return adulto > jovem ? "adulto" : jovem > adulto ? "jovem" : null;
}

function converterAnime(m) {
  const t = m.title || {};
  return {
    id: m.idMal ?? 1000000000 + m.id,
    titulo: t.english || t.romaji || t.native || "",
    titulosAlt: [t.romaji, t.english, t.native, ...(m.synonyms || [])].filter(Boolean),
    sinopse: limparSinopse(m.description),
    generos: m.genres || [],
    episodios: m.episodes ?? null,
    ano: m.seasonYear ?? m.startDate?.year ?? null,
    formato: m.format || null,
    pontuacao: m.averageScore ?? null,
    popularidade: m.popularity ?? 0,
    estado: m.status || null,
    publico: publico((m.tags || []).filter(x => (x.rank ?? 100) >= 60).map(x => x.name)),
    imagem: m.coverImage?.large || ""
  };
}

// A Tenrai segue o formato da Jikan v4 (dados do MyAnimeList)
const GENEROS_MAL = {
  "Action": 1, "Adventure": 2, "Comedy": 4, "Drama": 8, "Fantasy": 10, "Horror": 14, "Mecha": 18,
  "Music": 19, "Mystery": 7, "Psychological": 40, "Romance": 22, "Sci-Fi": 24, "Slice of Life": 36,
  "Sports": 30, "Supernatural": 37, "Thriller": 41
};
const FORMATOS_MAL = { "TV": "TV", "Movie": "MOVIE", "OVA": "OVA", "ONA": "ONA", "Special": "SPECIAL", "TV Special": "SPECIAL" };

function converterTenrai(m) {
  return {
    id: m.mal_id,
    titulo: m.title_english || m.title || "",
    titulosAlt: [m.title, m.title_english, m.title_japanese].filter(Boolean),
    sinopse: limparSinopse(m.synopsis),
    generos: [...(m.genres || []), ...(m.themes || [])]
      .map(g => (g.name === "Suspense" ? "Thriller" : g.name)).filter(n => n in GENEROS),
    episodios: m.episodes ?? null,
    ano: m.year ?? m.aired?.prop?.from?.year ?? null,
    formato: FORMATOS_MAL[m.type] || m.type || null,
    pontuacao: m.score ? Math.round(m.score * 10) : null,
    popularidade: m.members ?? 0,
    estado: { "Finished Airing": "FINISHED", "Currently Airing": "RELEASING", "Not yet aired": "NOT_YET_RELEASED" }[m.status] || null,
    publico: publico([...(m.demographics || []), ...(m.themes || [])].map(x => x.name)),
    imagem: m.images?.jpg?.large_image_url || m.images?.jpg?.image_url || ""
  };
}