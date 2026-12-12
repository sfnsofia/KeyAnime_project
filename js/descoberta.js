const FEATURED_IDS = [5114, 52991, 1, 9253, 16498, 32281];

function renderDescoberta() {
  const catalog = KeyStorage.getCatalogCache();

  // 6 Destaques fixos (RF.4)
  const destaques = FEATURED_IDS
    .map(id => catalog.find(a => a.id === id))
    .filter(Boolean);

  document.getElementById("destaques-grid").innerHTML = destaques.map(createAnimeCardHTML).join("");

  // 10 Animes em Alta ordenados por popularidade descendente (RF.4)
  const trending = [...catalog]
    .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
    .slice(0, 10);

  document.getElementById("trending-grid").innerHTML = trending.map(createAnimeCardHTML).join("");
}

async function syncInitialJikanData() {
  const statusEl = document.getElementById("api-status");
  try {
    const res = await fetch(`${JIKAN_BASE}/top/anime?filter=bypopularity&limit=25&sfw=true`);
    if (!res.ok) throw new Error("API limit");
    const json = await res.json();
    if (Array.isArray(json.data)) {
      const mapped = json.data.map(mapJikanItem);
      KeyStorage.mergeCatalogCache(mapped);
      renderDescoberta();
      renderCatalogFromLocal();
      statusEl.textContent = "Jikan API (MAL) sincronizada";
    }
  } catch {
    statusEl.textContent = "Cache local ativo (< 300 ms)";
  }
}

function switchTab(tabName) {
  document.querySelectorAll(".nav-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.tab === tabName);
  });
  document.querySelectorAll(".tab-panel").forEach(p => {
    p.classList.toggle("active", p.id === `tab-${tabName}`);
  });
  if (tabName === "perfil" && typeof renderPerfilEEstatisticas === "function") {
    renderPerfilEEstatisticas();
  }
}

function initDescoberta() {
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll("[data-goto]").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.goto));
  });

  document.getElementById("fab-quick-add").addEventListener("click", () => {
    switchTab("agora");
  });

  renderDescoberta();
  syncInitialJikanData();
}
