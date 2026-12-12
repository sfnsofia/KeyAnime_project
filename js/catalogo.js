const JIKAN_BASE = "https://api.jikan.moe/v4";

const GENRE_TO_MAL_ID = {
  "Action": 1,
  "Adventure": 2,
  "Comedy": 4,
  "Drama": 8,
  "Fantasy": 10,
  "Mystery": 7,
  "Romance": 22,
  "Sci-Fi": 24,
  "Slice of Life": 36,
  "Suspense": 41
};

function normalizeText(str) {
  return (str || "")
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function mapJikanItem(item) {
  return {
    id: item.mal_id,
    title: item.title_english || item.title || "Não disponível",
    synopsis: item.synopsis || "Não disponível",
    genres: Array.isArray(item.genres) && item.genres.length ? item.genres.map(g => g.name) : [],
    episodes: item.episodes ?? null,
    year: item.year ?? (item.aired?.prop?.from?.year || null),
    format: item.type || "Não disponível",
    studio: Array.isArray(item.studios) && item.studios.length ? item.studios.map(s => s.name).join(", ") : "Não disponível",
    score: item.score ?? null,
    popularity: item.members ?? null,
    image: item.images?.jpg?.large_image_url || item.images?.jpg?.image_url || ""
  };
}

function statusLabel(status) {
  const map = { ja_vi: "Já vi", a_ver: "A ver", quero_ver: "Quero ver" };
  return map[status] || "";
}

function createAnimeCardHTML(anime) {
  const marks = KeyStorage.getUserMarks();
  const userEntry = marks[anime.id];
  const tagHTML = userEntry?.status ? `<span class="card-status-tag">${statusLabel(userEntry.status)}</span>` : "";
  const scoreText = anime.score ? `★ ${anime.score}` : "N/D";
  const metaText = `${anime.format || "N/D"} • ${anime.year || "N/D"}`;

  return `
    <article class="anime-card" data-anime-id="${anime.id}">
      <div class="anime-cover-wrap" onclick="openAnimeModal(${anime.id})">
        <img class="anime-cover" src="${anime.image}" alt="${anime.title}" loading="lazy" />
        <span class="card-score">${scoreText}</span>
        ${tagHTML}
      </div>
      <div class="anime-card-body">
        <h3 class="anime-title" onclick="openAnimeModal(${anime.id})">${anime.title}</h3>
        <span class="anime-meta">${metaText}</span>
      </div>
    </article>
  `;
}

// Modal com os 8 campos obrigatórios (RF.3) + Marca e Crítica (RF.8, RF.9)
function openAnimeModal(animeId) {
  const catalog = KeyStorage.getCatalogCache();
  const anime = catalog.find(a => a.id === Number(animeId));
  if (!anime) return;

  const marks = KeyStorage.getUserMarks();
  const current = marks[anime.id] || { status: "", date: "", rating: "", comment: "" };

  const valOrNA = (v) => (v !== null && v !== undefined && v !== "" && (!Array.isArray(v) || v.length > 0))
    ? (Array.isArray(v) ? v.join(", ") : v)
    : "Não disponível";

  const modalContent = document.getElementById("modal-conteudo");
  modalContent.innerHTML = `
    <div class="sheet-header">
      <img class="sheet-poster" src="${anime.image}" alt="${anime.title}" />
      <div>
        <h2 id="modal-titulo">${valOrNA(anime.title)}</h2>
        <p class="muted small-text" style="margin-top:6px;">${valOrNA(anime.synopsis)}</p>
      </div>
    </div>

    <div class="sheet-fields">
      <div><strong>1. Géneros:</strong><br/>${valOrNA(anime.genres)}</div>
      <div><strong>2. Episódios:</strong><br/>${valOrNA(anime.episodes)}</div>
      <div><strong>3. Ano:</strong><br/>${valOrNA(anime.year)}</div>
      <div><strong>4. Formato:</strong><br/>${valOrNA(anime.format)}</div>
      <div><strong>5. Estúdio:</strong><br/>${valOrNA(anime.studio)}</div>
      <div><strong>6. Pontuação MAL:</strong><br/>${valOrNA(anime.score)}</div>
      <div><strong>7. Popularidade:</strong><br/>${anime.popularity ? anime.popularity.toLocaleString("pt-PT") + " membros" : "Não disponível"}</div>
      <div><strong>8. Estado Pessoal:</strong><br/>${current.status ? statusLabel(current.status) + " (" + current.date + ")" : "Não disponível"}</div>
    </div>

    <div class="personal-box">
      <strong>Marcar estado (máx. 1 marca por anime):</strong>
      <div class="status-buttons">
        <button type="button" class="btn btn-secondary btn-sm status-btn ${current.status === "ja_vi" ? "selected" : ""}" data-status="ja_vi">Já vi</button>
        <button type="button" class="btn btn-secondary btn-sm status-btn ${current.status === "a_ver" ? "selected" : ""}" data-status="a_ver">A ver</button>
        <button type="button" class="btn btn-secondary btn-sm status-btn ${current.status === "quero_ver" ? "selected" : ""}" data-status="quero_ver">Quero ver</button>
        <button type="button" class="btn btn-secondary btn-sm status-btn" data-status="">Remover marca</button>
      </div>

      <div class="filters-bar" style="margin:6px 0 0;">
        <div class="filter-group">
          <label for="modal-rating">Avaliação (1 a 10)</label>
          <input type="number" id="modal-rating" min="1" max="10" value="${current.rating || ""}" placeholder="1–10" />
        </div>
        <div class="filter-group grow">
          <label for="modal-comment">Crítica curta (<span id="char-counter">${(current.comment || "").length}</span>/100)</label>
          <input type="text" id="modal-comment" maxlength="100" value="${(current.comment || "").replace(/"/g, "&quot;")}" placeholder="A tua opinião em até 100 caracteres..." />
        </div>
      </div>

      <button type="button" id="modal-guardar" class="btn btn-primary">Guardar Registo Pessoal</button>
    </div>
  `;

  let selectedStatus = current.status || "";
  modalContent.querySelectorAll(".status-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      selectedStatus = btn.dataset.status;
      modalContent.querySelectorAll(".status-btn").forEach(b => b.classList.remove("selected"));
      if (selectedStatus) btn.classList.add("selected");
    });
  });

  const commentInput = document.getElementById("modal-comment");
  const charCounter = document.getElementById("char-counter");
  commentInput.addEventListener("input", () => {
    charCounter.textContent = commentInput.value.length;
  });

  document.getElementById("modal-guardar").addEventListener("click", () => {
    const ratingVal = document.getElementById("modal-rating").value;
    const ratingNum = ratingVal ? Math.min(10, Math.max(1, Number(ratingVal))) : "";
    const commentText = commentInput.value.slice(0, 100);

    if (!selectedStatus && !ratingNum && !commentText) {
      KeyStorage.saveUserMark(anime.id, null);
    } else {
      const today = new Date().toISOString().split("T")[0];
      KeyStorage.saveUserMark(anime.id, {
        status: selectedStatus || "ja_vi",
        date: current.date || today,
        rating: ratingNum,
        comment: commentText
      });
    }

    document.getElementById("anime-modal").classList.add("hidden");
    if (typeof refreshAllViews === "function") refreshAllViews();
  });

  document.getElementById("anime-modal").classList.remove("hidden");
}

// Pesquisa e Filtros do Catálogo (RF.1, RF.2)
let searchDebounceTimer = null;

function renderCatalogFromLocal() {
  const query = normalizeText(document.getElementById("filtro-pesquisa").value);
  const genre = document.getElementById("filtro-genero").value;
  const year = document.getElementById("filtro-ano").value.trim();
  const format = document.getElementById("filtro-formato").value;

  const all = KeyStorage.getCatalogCache();
  const filtered = all.filter(anime => {
    const matchTitle = !query || normalizeText(anime.title).includes(query);
    const matchGenre = !genre || (anime.genres && anime.genres.includes(genre));
    const matchYear = !year || String(anime.year) === year;
    const matchFormat = !format || normalizeText(anime.format) === normalizeText(format);
    return matchTitle && matchGenre && matchYear && matchFormat;
  });

  const grid = document.getElementById("catalogo-grid");
  const empty = document.getElementById("catalogo-vazio");
  const counter = document.getElementById("catalogo-contador");

  counter.textContent = `${filtered.length} anime(s) encontrado(s) no catálogo.`;

  if (filtered.length === 0) {
    grid.innerHTML = "";
    empty.classList.remove("hidden");
  } else {
    empty.classList.add("hidden");
    grid.innerHTML = filtered.map(createAnimeCardHTML).join("");
  }
}

async function queryJikanRemote() {
  const q = document.getElementById("filtro-pesquisa").value.trim();
  const genre = document.getElementById("filtro-genero").value;
  const year = document.getElementById("filtro-ano").value.trim();
  const format = document.getElementById("filtro-formato").value;

  const params = new URLSearchParams({ limit: "24", sfw: "true", order_by: "popularity", sort: "asc" });
  if (q) params.set("q", q);
  if (genre && GENRE_TO_MAL_ID[genre]) params.set("genres", String(GENRE_TO_MAL_ID[genre]));
  if (year && year.length === 4) {
    params.set("start_date", `${year}-01-01`);
    params.set("end_date", `${year}-12-31`);
  }
  if (format) params.set("type", format.toLowerCase());

  try {
    const res = await fetch(`${JIKAN_BASE}/anime?${params.toString()}`);
    if (!res.ok) return;
    const json = await res.json();
    if (Array.isArray(json.data)) {
      const mapped = json.data.map(mapJikanItem);
      KeyStorage.mergeCatalogCache(mapped);
      renderCatalogFromLocal();
    }
  } catch {
    // Mantém dados locais em caso de modo offline
  }
}

function initCatalogo() {
  const inputs = ["filtro-pesquisa", "filtro-genero", "filtro-ano", "filtro-formato"];
  inputs.forEach(id => {
    document.getElementById(id).addEventListener("input", () => {
      renderCatalogFromLocal();
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(queryJikanRemote, 450);
    });
  });

  document.getElementById("btn-limpar-filtros").addEventListener("click", () => {
    document.getElementById("filtro-pesquisa").value = "";
    document.getElementById("filtro-genero").value = "";
    document.getElementById("filtro-ano").value = "";
    document.getElementById("filtro-formato").value = "";
    renderCatalogFromLocal();
  });

  document.getElementById("modal-fechar").addEventListener("click", () => {
    document.getElementById("anime-modal").classList.add("hidden");
  });
}
