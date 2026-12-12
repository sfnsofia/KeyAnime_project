let currentSessionId = null;

function initSugestoes() {
  const form = document.getElementById("quiz-form");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const answers = {
      mood: fd.get("q_mood"),
      length: fd.get("q_length"),
      era: fd.get("q_era"),
      score: fd.get("q_score")
    };

    const marks = KeyStorage.getUserMarks();
    const catalog = KeyStorage.getCatalogCache();

    // RF.5: Excluir animes já marcados como "ja_vi"
    let eligible = catalog.filter(a => marks[a.id]?.status !== "ja_vi");

    // Filtragem progressiva pelas respostas
    const moodGenres = {
      adrenalina: ["Action", "Adventure"],
      emocao: ["Drama", "Romance"],
      leve: ["Comedy", "Slice of Life"],
      misterio: ["Mystery", "Suspense", "Sci-Fi"]
    };

    const byMood = eligible.filter(a =>
      (a.genres || []).some(g => moodGenres[answers.mood].includes(g))
    );
    if (byMood.length > 0) eligible = byMood;

    const byLength = eligible.filter(a => {
      if (answers.length === "filme") return a.format === "Movie";
      if (answers.length === "curto") return a.episodes && a.episodes <= 14;
      if (answers.length === "medio") return a.episodes && a.episodes >= 15 && a.episodes <= 30;
      return true;
    });
    if (byLength.length > 0) eligible = byLength;

    const byEra = eligible.filter(a => {
      if (!a.year || answers.era === "qualquer") return true;
      if (answers.era === "recente") return a.year >= 2020;
      if (answers.era === "moderno") return a.year >= 2010 && a.year <= 2019;
      if (answers.era === "classico") return a.year < 2010;
      return true;
    });
    if (byEra.length > 0) eligible = byEra;

    const byScore = eligible.filter(a => {
      if (!a.score || answers.score === "qualquer") return true;
      if (answers.score === "obra_prima") return a.score >= 8.5;
      if (answers.score === "muito_bom") return a.score >= 7.8;
      return true;
    });
    if (byScore.length > 0) eligible = byScore;

    // Apresentar entre 1 e 5 sugestões (RF.6)
    const selected = eligible.slice(0, 5);

    const session = {
      id: Date.now(),
      date: new Date().toLocaleString("pt-PT"),
      answers,
      suggestions: selected.map(a => ({
        id: a.id,
        title: a.title,
        confirmed: null // null | "vi" | "nao_era"
      }))
    };

    currentSessionId = session.id;
    const sessions = KeyStorage.getSessions();
    sessions.unshift(session);
    KeyStorage.saveSessions(sessions);

    renderSugestoesAtuais(session, selected);
    renderHistoricoSessoes();
  });

  renderHistoricoSessoes();
}

function renderSugestoesAtuais(session, animeObjs) {
  const container = document.getElementById("sugestoes-resultado");
  const listEl = document.getElementById("sugestoes-lista");
  container.classList.remove("hidden");

  if (animeObjs.length === 0) {
    listEl.innerHTML = `<p class="muted">Nenhum anime elegível encontrado no cache atual.</p>`;
    return;
  }

  listEl.innerHTML = animeObjs.map(anime => {
    const sugState = session.suggestions.find(s => s.id === anime.id);
    const isConfirmed = sugState && sugState.confirmed !== null;

    const controlsHTML = isConfirmed
      ? `<span class="badge-info">${sugState.confirmed === "vi" ? "Confirmado: Vi" : "Confirmado: Não era o que queria"}</span>`
      : `
        <button type="button" class="btn btn-primary btn-sm" onclick="confirmarSugestao(${session.id}, ${anime.id}, 'vi')">Vi</button>
        <button type="button" class="btn btn-secondary btn-sm" onclick="confirmarSugestao(${session.id}, ${anime.id}, 'nao_era')">Não era o que queria</button>
      `;

    return `
      <article class="anime-card">
        <div class="anime-cover-wrap" onclick="openAnimeModal(${anime.id})">
          <img class="anime-cover" src="${anime.image}" alt="${anime.title}" />
          <span class="card-score">★ ${anime.score || "N/D"}</span>
        </div>
        <div class="anime-card-body">
          <h4 class="anime-title" onclick="openAnimeModal(${anime.id})">${anime.title}</h4>
          <span class="anime-meta">${anime.format} • ${anime.year || "N/D"}</span>
          <div class="confirm-actions">${controlsHTML}</div>
        </div>
      </article>
    `;
  }).join("");
}

// RF.7: Confirmação única por sugestão
function confirmarSugestao(sessionId, animeId, choice) {
  const sessions = KeyStorage.getSessions();
  const session = sessions.find(s => s.id === sessionId);
  if (!session) return;

  const sug = session.suggestions.find(s => s.id === animeId);
  if (!sug || sug.confirmed !== null) return; // Garante confirmação única

  sug.confirmed = choice;
  KeyStorage.saveSessions(sessions);

  if (choice === "vi") {
    const marks = KeyStorage.getUserMarks();
    const existing = marks[animeId] || {};
    KeyStorage.saveUserMark(animeId, {
      status: "ja_vi",
      date: existing.date || new Date().toISOString().split("T")[0],
      rating: existing.rating || "",
      comment: existing.comment || ""
    });
  }

  const catalog = KeyStorage.getCatalogCache();
  const animeObjs = session.suggestions.map(s => catalog.find(a => a.id === s.id)).filter(Boolean);
  renderSugestoesAtuais(session, animeObjs);
  renderHistoricoSessoes();
  if (typeof refreshAllViews === "function") refreshAllViews();
}

function renderHistoricoSessoes() {
  const sessions = KeyStorage.getSessions();
  const el = document.getElementById("historico-sessoes");
  if (sessions.length === 0) {
    el.innerHTML = `<p class="muted small-text">Ainda não realizaste nenhuma sessão de "Anime para agora".</p>`;
    return;
  }

  el.innerHTML = sessions.map(s => {
    const items = s.suggestions.map(item => {
      const tag = item.confirmed === "vi" ? " [Vi]" : item.confirmed === "nao_era" ? " [Rejeitado]" : " [Pendente]";
      return `${item.title}${tag}`;
    }).join(" • ");

    return `
      <div class="history-item">
        <strong>${s.date}</strong> — <span class="muted">${s.suggestions.length} sugestão(ões)</span>
        <div style="margin-top:4px;">${items}</div>
      </div>
    `;
  }).join("");
}
