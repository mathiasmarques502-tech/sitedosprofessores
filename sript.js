
const DB_KEY = "nexus_future_intelligence_v1";

const initialData = {
  ideas: [],
  projects: [],
  goals: [],
  notes: [],
  scenarios: [],
  notifications: [],
  activities: [],
  settings: {
    name: "Meu espaço",
    description: "Meu centro de inteligência pessoal"
  }
};

let db = loadData();
let currentPage = "overview";
let currentFormType = "";
let toastTimer;

function loadData() {
  try {
    const saved = localStorage.getItem(DB_KEY);
    if (!saved) return structuredClone(initialData);
    const parsed = JSON.parse(saved);
    return {
      ...structuredClone(initialData),
      ...parsed,
      settings: {...initialData.settings, ...(parsed.settings || {})}
    };
  } catch {
    return structuredClone(initialData);
  }
}

function saveData() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
    return true;
  } catch {
    showToast("Não foi possível salvar. Verifique o armazenamento.");
    return false;
  }
}

function id() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function dateText(date = new Date()) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(date);
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
}

function logActivity(message, symbol = "✧") {
  db.activities.unshift({
    id: id(),
    message,
    symbol,
    date: new Date().toISOString()
  });

  db.activities = db.activities.slice(0, 50);

  db.notifications.unshift({
    id: id(),
    message,
    date: new Date().toISOString(),
    read: false
  });

  db.notifications = db.notifications.slice(0, 100);
}

function navigate(page) {
  const target = document.getElementById(page);
  if (!target) return;

  currentPage = page;

  document.querySelectorAll(".page").forEach(section => {
    section.classList.toggle("active", section.id === page);
  });

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  const activeButton = document.querySelector(
    `.nav-item[data-page="${page}"]`
  );

  document.getElementById("breadcrumb").textContent =
    activeButton?.textContent.trim() || "Visão geral";

  document.getElementById("sidebar").classList.remove("open");

  renderAll();
  window.scrollTo({top: 0, behavior: "smooth"});
}

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => navigate(button.dataset.page));
});

document.querySelectorAll("[data-goto]").forEach(button => {
  button.addEventListener("click", () => navigate(button.dataset.goto));
});

document.getElementById("menuToggle").addEventListener("click", () => {
  document.getElementById("sidebar").classList.toggle("open");
});

document.getElementById("topNotification").addEventListener("click", () => {
  navigate("notifications");
});

// RELÓGIO

function updateClock() {
  document.getElementById("clock").textContent =
    new Intl.DateTimeFormat("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    }).format(new Date());
}

updateClock();
setInterval(updateClock, 1000);

// MODAL E FORMULÁRIOS

const modal = document.getElementById("modal");
const modalFields = document.getElementById("modalFields");
const recordForm = document.getElementById("recordForm");

const formDefinitions = {
  idea: {
    title: "Nova ideia",
    eyebrow: "CREATIVITY LAB",
    fields: [
      {name: "title", label: "Nome da ideia", placeholder: "Dê um nome à sua ideia", required: true},
      {name: "category", label: "Categoria", type: "select", options: ["Tecnologia", "Negócios", "Criatividade", "Pessoal", "Outros"]},
      {name: "description", label: "Descrição", type: "textarea", placeholder: "Descreva sua ideia..."},
      {name: "priority", label: "Prioridade", type: "select", options: ["Baixa", "Média", "Alta"]}
    ]
  },
  project: {
    title: "Novo projeto",
    eyebrow: "PROJECT MANAGEMENT",
    fields: [
      {name: "title", label: "Nome do projeto", placeholder: "Nome do projeto", required: true},
      {name: "description", label: "Descrição", type: "textarea", placeholder: "O que você pretende construir?"},
      {name: "status", label: "Situação", type: "select", options: ["Planejamento", "Em andamento", "Pausado", "Concluído"]},
      {name: "deadline", label: "Prazo", type: "date"}
    ]
  },
  goal: {
    title: "Novo objetivo",
    eyebrow: "PERSONAL GROWTH",
    fields: [
      {name: "title", label: "Qual é seu objetivo?", placeholder: "Ex.: Aprender programação", required: true},
      {name: "description", label: "Descrição", type: "textarea", placeholder: "Descreva o que deseja alcançar..."},
      {name: "target", label: "Data desejada", type: "date"},
      {name: "progress", label: "Progresso inicial (%)", type: "number", min: "0", max: "100", value: "0"}
    ]
  },
  note: {
    title: "Nova anotação",
    eyebrow: "PERSONAL ARCHIVE",
    fields: [
      {name: "title", label: "Título", placeholder: "Título da anotação", required: true},
      {name: "content", label: "Conteúdo", type: "textarea", placeholder: "Escreva aqui..."}
    ]
  }
};

function openModal(type) {
  const definition = formDefinitions[type];
  if (!definition) return;

  currentFormType = type;

  document.getElementById("modalTitle").textContent = definition.title;
  document.getElementById("modalEyebrow").textContent = definition.eyebrow;

  modalFields.innerHTML = definition.fields.map(field => {
    let control = "";

    if (field.type === "textarea") {
      control = `<textarea name="${field.name}" placeholder="${escapeHTML(field.placeholder || "")}"></textarea>`;
    } else if (field.type === "select") {
      control = `
        <select name="${field.name}">
          ${field.options.map(option =>
            `<option value="${escapeHTML(option)}">${escapeHTML(option)}</option>`
          ).join("")}
        </select>`;
    } else {
      control = `<input
        name="${field.name}"
        type="${field.type || "text"}"
        placeholder="${escapeHTML(field.placeholder || "")}"
        ${field.required ? "required" : ""}
        ${field.min !== undefined ? `min="${field.min}"` : ""}
        ${field.max !== undefined ? `max="${field.max}"` : ""}
        value="${escapeHTML(field.value || "")}"
      >`;
    }

    return `
      <div class="modal-field">
        <label>${escapeHTML(field.label)}</label>
        ${control}
      </div>`;
  }).join("");

  modal.classList.add("open");
  modalFields.querySelector("input,textarea,select")?.focus();
}

function closeModal() {
  modal.classList.remove("open");
  recordForm.reset();
  currentFormType = "";
}

document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelModal").addEventListener("click", closeModal);

modal.addEventListener("click", event => {
  if (event.target === modal) closeModal();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeModal();
});

document.querySelectorAll("[data-action]").forEach(button => {
  button.addEventListener("click", () => openModal(button.dataset.action.replace("new-", "")));
});

recordForm.addEventListener("submit", event => {
  event.preventDefault();

  const type = currentFormType;
  const data = Object.fromEntries(new FormData(recordForm).entries());

  if (!type || !data.title?.trim()) return;

  const collectionMap = {
    idea: "ideas",
    project: "projects",
    goal: "goals",
    note: "notes"
  };

  const collection = collectionMap[type];
  if (!collection) return;

  if (type === "goal") {
    const progress = Number(data.progress || 0);
    if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
      showToast("O progresso precisa estar entre 0 e 100.");
      return;
    }
    data.progress = progress;
  }

  const record = {
    id: id(),
    ...data,
    createdAt: new Date().toISOString()
  };

  db[collection].unshift(record);

  const messages = {
    idea: "Nova ideia registrada",
    project: "Novo projeto criado",
    goal: "Novo objetivo criado",
    note: "Nova anotação salva"
  };

  logActivity(messages[type], "✧");

  if (saveData()) {
    closeModal();
    renderAll();
    showToast(messages[type] + " com sucesso!");
  }
});

// EXCLUSÃO DE REGISTROS

function removeRecord(collection, recordId) {
  const allowed = ["ideas", "projects", "goals", "notes", "scenarios"];

  if (!allowed.includes(collection)) return;
  if (!confirm("Deseja realmente excluir este registro?")) return;

  db[collection] = db[collection].filter(item => item.id !== recordId);
  logActivity("Um registro foi excluído", "−");

  saveData();
  renderAll();
  showToast("Registro excluído.");
}

// CARTÕES

function cardHTML(item, collection, category, description) {
  return `
    <article class="data-card">
      <div class="card-type">${escapeHTML(category)}</div>
      <h3>${escapeHTML(item.title)}</h3>
      <p>${escapeHTML(description || "Nenhuma descrição informada.")}</p>
      <div class="card-footer">
        <small>${dateText(new Date(item.createdAt))}</small>
        <div class="card-actions">
          <button class="mini-button delete" data-delete="${collection}" data-id="${item.id}">Excluir</button>
        </div>
      </div>
    </article>`;
}

function attachDeleteButtons() {
  document.querySelectorAll("[data-delete]").forEach(button => {
    button.addEventListener("click", () => {
      removeRecord(button.dataset.delete, button.dataset.id);
    });
  });
}

function renderIdeas() {
  const search = (document.getElementById("ideaSearch").value || "").toLowerCase();
  const filter = document.getElementById("ideaFilter").value;

  const results = db.ideas.filter(item => {
    const matchesText = (item.title + " " + (item.description || "")).toLowerCase().includes(search);
    const matchesCategory = filter === "all" || item.category === filter;
    return matchesText && matchesCategory;
  });

  document.getElementById("ideasList").innerHTML = results.length
    ? results.map(item => cardHTML(
        item, "ideas",
        `${item.category || "OUTROS"} · PRIORIDADE ${item.priority || "Média"}`,
        item.description
      )).join("")
    : '<div class="empty-state">Nenhuma ideia encontrada. Que tal criar uma?</div>';

  attachDeleteButtons();
}

document.getElementById("ideaSearch").addEventListener("input", renderIdeas);
document.getElementById("ideaFilter").addEventListener("change", renderIdeas);

function renderProjects() {
  document.getElementById("projectsList").innerHTML = db.projects.length
    ? db.projects.map(item => cardHTML(
        item, "projects",
        item.status || "PLANEJAMENTO",
        `${item.description || "Sem descrição."}${item.deadline ? "\nPrazo: " + item.deadline : ""}`
      )).join("")
    : '<div class="empty-state">Nenhum projeto cadastrado.</div>';

  attachDeleteButtons();
}

function renderNotes() {
  document.getElementById("notesList").innerHTML = db.notes.length
    ? db.notes.map(item => cardHTML(item, "notes", "ANOTAÇÃO PRIVADA", item.content)).join("")
    : '<div class="empty-state">Seu cofre está vazio.</div>';

  attachDeleteButtons();
}

function renderGoals() {
  document.getElementById("goalsList").innerHTML = db.goals.length
    ? db.goals.map(item => `
      <article class="data-card">
        <div class="card-type">OBJETIVO PESSOAL</div>
        <h3>${escapeHTML(item.title)}</h3>
        <p>${escapeHTML(item.description || "Sem descrição.")}</p>
        <div class="goal-progress"><span style="width:${Math.max(0,Math.min(100,Number(item.progress)||0))}%"></span></div>
        <div class="goal-controls">
          <button data-progress="${item.id}" data-step="-10" aria-label="Diminuir progresso">−</button>
          <button data-progress="${item.id}" data-step="10" aria-label="Aumentar progresso">＋</button>
          <span>${Math.max(0,Math.min(100,Number(item.progress)||0))}% concluído</span>
        </div>
        <div class="card-footer">
          <small>${item.target ? "Meta: " + escapeHTML(item.target) : "Sem prazo"}</small>
          <button class="mini-button delete" data-delete="goals" data-id="${item.id}">Excluir</button>
        </div>
      </article>
    `).join("")
    : '<div class="empty-state">Você ainda não tem objetivos cadastrados.</div>';

  document.querySelectorAll("[data-progress]").forEach(button => {
    button.addEventListener("click", () => {
      const goal = db.goals.find(item => item.id === button.dataset.progress);
      if (!goal) return;

      goal.progress = Math.max(0, Math.min(100,
        Number(goal.progress || 0) + Number(button.dataset.step)
      ));

      if (saveData()) {
        logActivity(`Progresso atualizado: ${goal.title}`, "◎");
        saveData();
        renderAll();
      }
    });
  });

  attachDeleteButtons();
}

// SIMULADOR DE CENÁRIOS

document.getElementById("runSimulation").addEventListener("click", () => {
  const title = document.getElementById("scenarioName").value.trim();
  const description = document.getElementById("scenarioDescription").value.trim();
  const investment = Number(document.getElementById("scenarioInvestment").value);
  const time = Number(document.getElementById("scenarioTime").value);

  if (!title) {
    showToast("Informe o nome do cenário.");
    return;
  }

  if (!Number.isFinite(investment) || investment < 0 ||
      !Number.isFinite(time) || time <= 0) {
    showToast("Informe investimento e prazo válidos.");
    return;
  }

  const scenario = {
    id: id(),
    title,
    description,
    investment,
    time,
    createdAt: new Date().toISOString()
  };

  db.scenarios.unshift(scenario);
  logActivity(`Simulação criada: ${title}`, "⌘");

  if (!saveData()) return;

  const result = document.getElementById("simulationResult");

  result.className = "simulation-result";
  result.innerHTML = `
    <h3>◈ ANÁLISE DO CENÁRIO</h3>
    <p><strong>Projeto:</strong> ${escapeHTML(title)}</p>
    <p><strong>Descrição:</strong> ${escapeHTML(description || "Não informada")}</p>
    <p><strong>Investimento informado:</strong> ${investment.toLocaleString("pt-BR", {style:"currency",currency:"BRL"})}</p>
    <p><strong>Prazo:</strong> ${time} meses</p>
    <p><strong>Planejamento:</strong> divida o prazo em etapas, identifique recursos necessários, riscos, custos adicionais e critérios de sucesso.</p>
    <p><strong>Próximo passo:</strong> valide suas hipóteses com informações reais antes de tomar decisões.</p>
  `;

  document.getElementById("scenarioName").value = "";
  document.getElementById("scenarioDescription").value = "";
  document.getElementById("scenarioInvestment").value = "";
  document.getElementById("scenarioTime").value = "";

  renderAll();
  showToast("Análise registrada!");
});

function renderScenarios() {
  document.getElementById("scenariosList").innerHTML = db.scenarios.length
    ? db.scenarios.map(item => cardHTML(
        item,
        "scenarios",
        "CENÁRIO SIMULADO",
        `${item.description || "Sem descrição."}\nInvestimento: ${Number(item.investment).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})}\nPrazo: ${item.time} meses`
      )).join("")
    : '<div class="empty-state">Nenhuma simulação realizada.</div>';

  attachDeleteButtons();
}

// ATIVIDADES

function renderActivities() {
  const activities = db.activities.slice(0, 6);

  document.getElementById("recentActivity").innerHTML = activities.length
    ? activities.map(item => `
      <div class="activity-item">
        <div class="activity-symbol">${escapeHTML(item.symbol)}</div>
        <div><strong>${escapeHTML(item.message)}</strong>
        <small>${dateText(new Date(item.date))}</small></div>
      </div>
    `).join("")
    : '<div class="empty-state">Nenhuma atividade registrada ainda.</div>';
}

function renderNotifications() {
  const list = document.getElementById("notificationsList");

  list.innerHTML = db.notifications.length
    ? db.notifications.map(item => `
      <div class="activity-item" style="${item.read ? "opacity:.55" : ""}">
        <div class="activity-symbol">♧</div>
        <div style="flex:1">
          <strong>${escapeHTML(item.message)}</strong>
          <small>${dateText(new Date(item.date))}</small>
        </div>
        ${item.read ? '<small>LIDA</small>' : `<button class="mini-button" data-read="${item.id}">Marcar como lida</button>`}
      </div>
    `).join("")
    : '<div class="empty-state">Nenhuma notificação por enquanto.</div>';

  document.querySelectorAll("[data-read]").forEach(button => {
    button.addEventListener("click", () => {
      const notification = db.notifications.find(item => item.id === button.dataset.read);
      if (notification) {
        notification.read = true;
        saveData();
        renderAll();
      }
    });
  });

  const unread = db.notifications.filter(item => !item.read).length;
  document.getElementById("notificationCount").textContent = unread;
}

document.getElementById("clearNotifications").addEventListener("click", () => {
  if (!confirm("Apagar todas as notificações?")) return;
  db.notifications = [];
  saveData();
  renderAll();
  showToast("Notificações removidas.");
});

// RELATÓRIOS

function renderReports() {
  const counts = [
    ["Ideias", db.ideas.length],
    ["Projetos", db.projects.length],
    ["Objetivos", db.goals.length],
    ["Anotações", db.notes.length],
    ["Simulações", db.scenarios.length]
  ];

  const total = counts.reduce((sum, item) => sum + item[1], 0);
  const completed = db.goals.filter(item => Number(item.progress) === 100).length;

  document.getElementById("reportTotal").textContent = total;
  document.getElementById("reportIdeas").textContent = db.ideas.length;
  document.getElementById("reportProjects").textContent = db.projects.length;
  document.getElementById("reportCompleted").textContent = completed;

  document.getElementById("reportBars").innerHTML = counts.map(([label, value]) => `
    <div class="report-row">
      <span>${label}</span>
      <div class="report-track">
        <span style="width:${total ? value / total * 100 : 0}%"></span>
      </div>
      <strong>${value}</strong>
    </div>
  `).join("");
}

// PAINEL PRINCIPAL

function renderOverview() {
  document.getElementById("totalIdeas").textContent = db.ideas.length;
  document.getElementById("totalProjects").textContent = db.projects.length;
  document.getElementById("totalGoals").textContent = db.goals.length;
  document.getElementById("totalScenarios").textContent = db.scenarios.length;

  const goalPreview = document.getElementById("goalPreview");
  const goals = db.goals.slice(0, 4);

  goalPreview.innerHTML = goals.length
    ? goals.map(goal => `
      <div style="padding:10px 0;border-bottom:1px solid var(--border)">
        <div style="display:flex;justify-content:space-between;gap:8px;font-size:10px">
          <strong>${escapeHTML(goal.title)}</strong>
          <span style="color:var(--cyan)">${goal.progress}%</span>
        </div>
        <div class="goal-progress">
          <span style="width:${Math.max(0,Math.min(100,Number(goal.progress)||0))}%"></span>
        </div>
      </div>
    `).join("")
    : '<div class="empty-state">Adicione objetivos para acompanhar sua evolução.</div>';

  const activityCount = db.activities.length;
  const chart = document.getElementById("mainChart");

  chart.innerHTML = activityCount
    ? `<div class="chart-empty">Você já registrou ${activityCount} atividades. Continue desenvolvendo suas ideias!</div>`
    : '<div class="chart-empty">Seus dados aparecerão aqui conforme você utilizar a plataforma.</div>';
}

// CONFIGURAÇÕES

document.getElementById("saveSettings").addEventListener("click", () => {
  db.settings.name = document.getElementById("userName").value.trim() || "Meu espaço";
  db.settings.description = document.getElementById("workspaceDescription").value.trim();

  if (saveData()) {
    document.querySelector(".profile strong").textContent = db.settings.name;
    showToast("Configurações salvas!");
  }
});

// EXPORTAR E IMPORTAR

function downloadJSON(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

document.getElementById("exportData").addEventListener("click", () => {
  downloadJSON(db, "nexus-relatorio.json");
  showToast("Relatório exportado.");
});

document.getElementById("backupButton").addEventListener("click", () => {
  downloadJSON(db, "nexus-backup.json");
  showToast("Backup criado.");
});

document.getElementById("importButton").addEventListener("click", () => {
  document.getElementById("importFile").click();
});

document.getElementById("importFile").addEventListener("change", async event => {
  const file = event.target.files[0];
  if (!file) return;

  try {
    const imported = JSON.parse(await file.text());
    const keys = ["ideas", "projects", "goals", "notes", "scenarios", "notifications", "activities"];

    if (!imported || typeof imported !== "object" ||
        keys.some(key => !Array.isArray(imported[key]))) {
      throw new Error("Formato inválido");
    }

    if (!confirm("Importar este backup substituirá os dados atuais. Continuar?")) return;

    db = {
      ...structuredClone(initialData),
      ...imported,
      settings: {...initialData.settings, ...(imported.settings || {})}
    };

    if (saveData()) {
      renderAll();
      showToast("Backup importado com sucesso!");
    }
  } catch {
    showToast("Arquivo inválido ou incompatível.");
  } finally {
    event.target.value = "";
  }
});

// APAGAR TUDO

document.getElementById("resetData").addEventListener("click", () => {
  const confirmation = prompt("Digite APAGAR para confirmar a exclusão de todos os dados.");

  if (confirmation !== "APAGAR") return;

  db = structuredClone(initialData);

  if (saveData()) {
    renderAll();
    showToast("Dados locais apagados.");
  }
});

// RENDERIZAÇÃO GERAL

function renderAll() {
  renderOverview();
  renderIdeas();
  renderProjects();
  renderGoals();
  renderNotes();
  renderScenarios();
  renderActivities();
  renderNotifications();
  renderReports();

  document.getElementById("userName").value = db.settings.name;
  document.getElementById("workspaceDescription").value = db.settings.description;
  document.querySelector(".profile strong").textContent = db.settings.name;
}

// INICIALIZAÇÃO

renderAll();
