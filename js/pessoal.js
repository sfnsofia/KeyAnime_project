let currentProfileFilter = "todos";

function renderPerfilList() {
  const marks = KeyStorage.getUserMarks();
  const catalog = KeyStorage.getCatalogCache();
  const listEl = document.getElementById("perfil-lista");

  const entries = Object.entries(marks)
    .map(([id, data]) => ({
      anime: catalog.find(a => a.id === Number(id)),
      data
    }))
    .filter(item => item.anime && (currentProfileFilter === "todos" || item.data.status === currentProfileFilter));

  if (entries.length === 0) {
    listEl.innerHTML = `<p class="muted small-text">Nenhum anime registado nesta categoria.</p>`;
    return;
  }

  listEl.innerHTML = entries.map(({ anime, data }) => `
    <div class="profile-row">
      <div>
        <strong>${anime.title}</strong>
        <div class="anime-meta">
          Estado: <strong>${statusLabel(data.status)}</strong> (${data.date})
          ${data.rating ? ` • Nota: <strong>${data.rating}/10</strong>` : ""}
        </div>
        ${data.comment ? `<p class="small-text" style="margin-top:4px;margin-bottom:0;">"${data.comment}"</p>` : ""}
      </div>
      <button class="btn btn-secondary btn-sm" onclick="openAnimeModal(${anime.id})">Editar</button>
    </div>
  `).join("");
}

function initPessoal() {
  document.querySelectorAll(".pill-filter").forEach(btn => {
    btn.addEventListener("click", () => {
      currentProfileFilter = btn.dataset.pfilter;
      document.querySelectorAll(".pill-filter").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      renderPerfilList();
    });
  });
}
