
const CHAVES = {
  admin: "admin@1234",
  professor: "professor@2026",
  aluno: "alunos1234"
};

const ler = (chave) =>
  JSON.parse(localStorage.getItem(chave) || "[]");

const salvar = (chave, dados) =>
  localStorage.setItem(chave, JSON.stringify(dados));

let usuarioAtual = null;

// Conta inicial do SUPER ADMIN
function prepararAdmin() {
  const usuarios = ler("usuarios");

  if (!usuarios.some(u => u.perfil === "admin")) {
    usuarios.push({
      nome: "SUPER ADMIN",
      email: "admin@escola.com",
      perfil: "admin",
      senhaIndividual: null,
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
  const email = document.getElementById("emailCadastro").value.trim().toLowerCase();
  const perfil = document.getElementById("perfilCadastro").value;
  const senha = document.getElementById("senhaCadastro").value;

  if (!nome || !email || senha.length < 6) {
    return mensagemCadastro("Preencha tudo. A senha individual precisa ter pelo menos 6 caracteres.");
  }

  const usuarios = ler("usuarios");
  const pedidos = ler("pedidos");

  const existe = [...usuarios, ...pedidos]
    .some(u => u.email === email);

  if (existe) {
    return mensagemCadastro("Este e-mail já foi cadastrado ou solicitado.");
  }

  pedidos.push({
    id: crypto.randomUUID(),
    nome,
    email,
    perfil,
    senhaIndividual: senha
  });

  salvar("pedidos", pedidos);
  mensagemCadastro("Solicitação enviada! Aguarde a aprovação do SUPER ADMIN.");
}

function mensagemCadastro(texto) {
  document.getElementById("mensagemCadastro").textContent = texto;
}

function entrar() {
  const perfil = document.getElementById("perfil").value;
  const email = document.getElementById("email").value.trim().toLowerCase();
  const senha = document.getElementById("senha").value;

  const mensagem = document.getElementById("mensagem");

  if (senha !== CHAVES[perfil]) {
    mensagem.textContent = "Código de acesso incorreto.";
    return;
  }

  const usuarios = ler("usuarios");
  const usuario = usuarios.find(u =>
    u.email === email &&
    u.perfil === perfil &&
    u.aprovado
  );

  if (!usuario) {
    mensagem.textContent = perfil === "admin"
      ? "E-mail do SUPER ADMIN incorreto."
      : "Conta não encontrada ou ainda não aprovada.";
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

  const admin = usuarioAtual.perfil === "admin";
  const professor = usuarioAtual.perfil === "professor";
  const aluno = usuarioAtual.perfil === "aluno";

  document.getElementById("tituloPainel").textContent =
    admin ? "Painel SUPER ADMIN" :
    professor ? "Painel dos Professores" : "Painel do Aluno";

  document.getElementById("areaAdmin").classList.toggle("hidden", !admin);
  document.getElementById("areaProfessor").classList.toggle("hidden", !professor);
  document.getElementById("areaAluno").classList.toggle("hidden", !aluno);

  if (admin) atualizarAdmin();
  if (professor) atualizarProfessor();
  if (aluno) atualizarAluno();
}

function atualizarAdmin() {
  const pedidos = ler("pedidos");
  const usuarios = ler("usuarios");

  document.getElementById("solicitacoes").innerHTML = pedidos.length
    ? pedidos.map(p => `
      <div class="item">
        <strong>${escapar(p.nome)}</strong>
        <p>${escapar(p.email)} • ${escapar(p.perfil)}</p>
        <button class="approve" onclick="aprovar('${p.id}')">Aprovar</button>
        <button class="reject" onclick="rejeitar('${p.id}')">Rejeitar</button>
      </div>
    `).join("")
    : "<p>Nenhuma solicitação pendente.</p>";

  document.getElementById("usuarios").innerHTML = usuarios.map(u => `
    <div class="item">
      <strong>${escapar(u.nome)}</strong>
      <p>${escapar(u.email)} • ${escapar(u.perfil)}</p>
    </div>
  `).join("");
}

function aprovar(id) {
  const pedidos = ler("pedidos");
  const pedido = pedidos.find(p => p.id === id);

  if (!pedido || usuarioAtual?.perfil !== "admin") return;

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

  salvar("pedidos", ler("pedidos").filter(p => p.id !== id));
  atualizarAdmin();
}

function publicar() {
  if (usuarioAtual?.perfil !== "professor") return;

  const titulo = document.getElementById("tituloConteudo").value.trim();
  const tipo = document.getElementById("tipoConteudo").value;
  const descricao = document.getElementById("descricaoConteudo").value.trim();

  if (!titulo || !descricao) {
    alert("Preencha o título e a descrição.");
    return;
  }

  const conteudos = ler("conteudos");

  conteudos.unshift({
    id: crypto.randomUUID(),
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
  alert("Conteúdo publicado!");
}

function atualizarProfessor() {
  const conteudos = ler("conteudos");

  document.getElementById("conteudosProfessor").innerHTML =
    conteudos.length ? conteudos.map(c => `
      <div class="item">
        <strong>${escapar(c.titulo)}</strong>
        <p>${escapar(c.tipo)} • ${escapar(c.data)}</p>
        <p>${escapar(c.descricao)}</p>
        <small>Publicado por ${escapar(c.professor)}</small>
      </div>
    `).join("") : "<p>Nenhum conteúdo publicado.</p>";
}

function atualizarAluno() {
  const conteudos = ler("conteudos");

  document.getElementById("conteudosAluno").innerHTML =
    conteudos.length ? conteudos.map(c => `
      <div class="item">
        <strong>${escapar(c.titulo)}</strong>
        <p>${escapar(c.tipo)} • ${escapar(c.data)}</p>
        <p>${escapar(c.descricao)}</p>
        <small>Professor: ${escapar(c.professor)}</small>
      </div>
    `).join("") : "<p>Ainda não há conteúdos publicados.</p>";

  document.getElementById("minhasNotas").innerHTML =
    "<p>Seu boletim aparecerá aqui quando as notas forem disponibilizadas.</p>";
}

function escapar(valor) {
  return String(valor).replace(/[&<>"']/g, caractere => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[caractere]);
}

function sair() {
  usuarioAtual = null;

  document.getElementById("painel").classList.add("hidden");
  document.getElementById("login").classList.remove("hidden");
  document.getElementById("email").value = "";
  document.getElementById("senha").value = "";
  document.getElementById("mensagem").textContent = "";
}
