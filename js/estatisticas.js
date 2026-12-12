function renderPerfilEEstatisticas() {
  const sessions = KeyStorage.getSessions();
  const marks = KeyStorage.getUserMarks();
  const catalog = KeyStorage.getCatalogCache();

  const totalSessions = sessions.length;
  const totalSuggestions = sessions.reduce((acc, s) => acc + s.suggestions.length, 0);
  const totalJaVi = Object.values(marks).filter(m => m.status === "ja_vi").length;
  const pctJaVi = catalog.length > 0 ? Math.round((totalJaVi / catalog.length) * 100) : 0;

  document.getElementById("stat-sessoes").textContent = totalSessions;
  document.getElementById("stat-sugestoes").textContent = totalSuggestions;
  document.getElementById("stat-percentagem").textContent = `${pctJaVi}%`;
  document.getElementById("stat-javi-total").textContent = totalJaVi;

  renderPerfilList();
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeCSV(value) {
  const str = (value ?? "").toString();
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function initEstatisticas() {
  // RF.14: Exportação JSON
  document.getElementById("btn-export-json").addEventListener("click", () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      marks: KeyStorage.getUserMarks(),
      sessions: KeyStorage.getSessions()
    };
    downloadFile("keyanime-dados.json", JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
  });

  // RF.14: Exportação CSV com cabeçalho e escape de vírgulas/aspas
  document.getElementById("btn-export-csv").addEventListener("click", () => {
    const marks = KeyStorage.getUserMarks();
    const catalog = KeyStorage.getCatalogCache();
    const rows = [["ID_MAL", "Titulo", "Estado", "Data", "Avaliacao", "Comentario"]];

    Object.entries(marks).forEach(([id, m]) => {
      const anime = catalog.find(a => a.id === Number(id));
      rows.push([
        escapeCSV(id),
        escapeCSV(anime ? anime.title : "Desconhecido"),
        escapeCSV(statusLabel(m.status)),
        escapeCSV(m.date),
        escapeCSV(m.rating),
        escapeCSV(m.comment)
      ]);
    });

    const csvString = rows.map(r => r.join(",")).join("\n");
    downloadFile("keyanime-diario.csv", "\uFEFF" + csvString, "text/csv;charset=utf-8");
  });

  // RF.14: Impressão / PDF via folha de estilos @media print
  document.getElementById("btn-export-pdf").addEventListener("click", () => {
    window.print();
  });
}

function refreshAllViews() {
  renderDescoberta();
  renderCatalogFromLocal();
  renderPerfilEEstatisticas();
}

// Arranque da Aplicação
document.addEventListener("DOMContentLoaded", () => {
  KeyStorage.checkQuotaWarning();
  initCatalogo();
  initDescoberta();
  initSugestoes();
  initPessoal();
  initEstatisticas();
  refreshAllViews();
});
