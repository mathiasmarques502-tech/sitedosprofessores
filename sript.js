
const SENHAS = {
  admin: "admin@1234",
  professor: "professor@2026",
  aluno: "alunos1234"
};

function ler(chave) {
  return JSON.parse(localStorage.getItem(chave) || "[]");
}

function salvar(chave, dados) {
  localStorage.setItem(chave, JSON.stringify(dados));
}

let usuarioAtual = null;

// Criar SUPER ADMIN automaticamente
function prepararAdmin() {
  let usuarios = ler("usuarios");

  if (!usuarios.some(u => u.perfil === "admin")) {
    usuarios.push({
      id: "super-admin",
      nome: "SUPER ADMIN",
      perfil: "admin",
      aprovado: true
    });

    salvar("usuarios", usuarios);
  }
}

prepararAdmin();

function mostrarCadastro() {
  document.getElementById("login").classList.add("hidden");
  document.getElementById("cadastro").classList.remove("hidden");
}

function voltarLogin() {
  document.getElementById("cadastro").classList.add("hidden");
  document.getElementById("login").classList.remove("hidden");
}

function solicitarCadastro() {
  const nome = document.getElementById("nomeCadastro").value.trim();
  const perfil = document.getElementById("perfilCadastro").value;

  if (!nome) {
    alert("Digite seu nome!");
    return;
  }

  const usuarios = ler("usuarios");
  const pedidos = ler("pedidos");

  const existe = [...usuarios, ...pedidos].some(
    u => u.nome.toLowerCase() === nome.toLowerCase()
  );

  if (existe) {
    alert("Esse nome já está cadastrado ou aguardando aprovação.");
    return;
  }

  pedidos.push({
    id: Date.now().toString(),
    nome,
    perfil,
    aprovado: false
  });

  salvar("pedidos", pedidos);

  document.getElementById("mensagemCadastro").textContent =
    "Solicitação enviada! Aguarde a aprovação do SUPER ADMIN.";

  document.getElementById("nomeCadastro").value = "";
}

function entrar() {
  const perfil = document.getElementById("perfil").value;
  const senha = document.getElementById("senha").value;
  const mensagem = document.getElementById("mensagem");

  mensagem.textContent = "";

  if (senha !== SENHAS[perfil]) {
    mensagem.textContent = "❌ Senha incorreta!";
    return;
  }

  // Entrada do SUPER ADMIN
  if (perfil === "admin") {
    usuarioAtual = {
      nome: "SUPER ADMIN",
      perfil: "admin"
    };

    abrirPainel();
    return;
  }

  // Identificação de professor ou aluno pelo nome
  const nome = prompt("Digite seu nome completo:");

  if (!nome || !nome.trim()) {
    mensagem.textContent = "Você precisa informar seu nome.";
    return;
  }

  const usuarios = ler("usuarios");

  const usuario = usuarios.find(u =>
    u.nome.toLowerCase() === nome.trim().toLowerCase() &&
    u.perfil === perfil &&
    u.aprovado === true
  );

  if (!usuario) {
    mensagem.textContent =
      "❌ Cadastro não encontrado ou ainda não aprovado.";
    return;
  }

  usuarioAtual = usuario;
  abrirPainel();
}

function abrirPainel() {
  document.getElementById("login").classList.add("hidden");
  document.getElementById("cadastro").classList.add("hidden");
  document.getElementById("painel").classList.remove("hidden");

  document.getElementById("nomeUsuario").textContent =
    "Bem-vindo(a), " + usuarioAtual.nome;

  const perfil = usuarioAtual.perfil;

  document.getElementById("tituloPainel").textContent =
    perfil === "admin" ? "Painel SUPER ADMIN" :
    perfil === "professor" ? "Painel dos Professores" :
    "Painel do Aluno";

  document.getElementById("areaAdmin").classList.toggle(
    "hidden", perfil !== "admin"
  );

  document.getElementById("areaProfessor").classList.toggle(
    "hidden", perfil !== "professor"
  );

  document.getElementById("areaAluno").classList.toggle(
    "hidden", perfil !== "aluno"
  );

  if (perfil === "admin") atualizarAdmin();
  if (perfil === "professor") atualizarProfessor();
  if (perfil === "aluno") atualizarAluno();
}

function atualizarAdmin() {
  const pedidos = ler("pedidos");
  const usuarios = ler("usuarios");

  document.getElementById("solicitacoes").innerHTML =
    pedidos.map(p => `
      <div class="item">
        <strong>${escapar(p.nome)}</strong>
        <p>${escapar(p.perfil)}</p>
        <button class="approve" onclick="aprovar('${p.id}')">
          APROVAR
        </button>
        <button class="reject" onclick="rejeitar('${p.id}')">
          REJEITAR
        </button>
      </div>
    `).join("") || "<p>Nenhuma solicitação pendente.</p>";

  document.getElementById("usuarios").innerHTML =
    usuarios.map(u => `
      <div class="item">
        <strong>${escapar(u.nome)}</strong>
        <p>${escapar(u.perfil)}</p>
      </div>
    `).join("");

  document.getElementById("conteudosAdmin").innerHTML =
    ler("conteudos").map(c => `
      <div class="item">
        <strong>${escapar(c.titulo)}</strong>
        <p>${escapar(c.tipo)} • ${escapar(c.professor)}</p>
      </div>
    `).join("") || "<p>Nenhum conteúdo publicado.</p>";
}

function aprovar(id) {
  if (usuarioAtual?.perfil !== "admin") return;

  const pedidos = ler("pedidos");
  const pedido = pedidos.find(p => p.id === id);

  if (!pedido) return;

  const usuarios = ler("usuarios");

  usuarios.push({
    ...pedido,
    aprovado: true
  });

  salvar("usuarios", usuarios);
  salvar("pedidos", pedidos.filter(p => p.id !== id));

  atualizarAdmin();
}

function rejeitar(id) {
  if (usuarioAtual?.perfil !== "admin") return;

  salvar(
    "pedidos",
    ler("pedidos").filter(p => p.id !== id)
  );

  atualizarAdmin();
}

function publicar() {
  if (!usuarioAtual ||
      !["professor", "admin"].includes(usuarioAtual.perfil)) return;

  const titulo = document.getElementById("tituloConteudo").value.trim();
  const tipo = document.getElementById("tipoConteudo").value;
  const descricao =
    document.getElementById("descricaoConteudo").value.trim();

  if (!titulo || !descricao) {
    alert("Preencha o título e a descrição.");
    return;
  }

  const conteudos = ler("conteudos");

  conteudos.unshift({
    id: Date.now().toString(),
    titulo,
    tipo,
    descricao,
    professor: usuarioAtual.nome,
    data: new Date().toLocaleDateString("pt-BR")
  });

  salvar("conteudos", conteudos);

  document.getElementById("tituloConteudo").value = "";
  document.getElementById("descricaoConteudo").value = "";

  atualizarProfessor();
  alert("Conteúdo publicado com sucesso!");
}

function atualizarProfessor() {
  const conteudos = ler("conteudos");

  document.getElementById("conteudosProfessor").innerHTML =
    conteudos.map(c => `
      <div class="item">
        <strong>${escapar(c.titulo)}</strong>
        <p>${escapar(c.tipo)} • ${escapar(c.data)}</p>
        <p>${escapar(c.descricao)}</p>
        <small>Professor: ${escapar(c.professor)}</small>
      </div>
    `).join("") || "<p>Nenhum conteúdo publicado.</p>";
}

function atualizarAluno() {
  const conteudos = ler("conteudos");

  document.getElementById("conteudosAluno").innerHTML =
    conteudos.map(c => `
      <div class="item">
        <strong>${escapar(c.titulo)}</strong>
        <p>${escapar(c.tipo)} • ${escapar(c.data)}</p>
        <p>${escapar(c.descricao)}</p>
        <small>Professor: ${escapar(c.professor)}</small>
      </div>
    `).join("") || "<p>Nenhum conteúdo disponível.</p>";

  document.getElementById("minhasNotas").innerHTML =
    "<p>Suas notas aparecerão aqui quando forem lançadas.</p>";
}

function escapar(valor) {
  return String(valor).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function sair() {
  usuarioAtual = null;

  document.getElementById("painel").classList.add("hidden");
  document.getElementById("login").classList.remove("hidden");

  document.getElementById("senha").value = "";
  document.getElementById("mensagem").textContent = "";
}
