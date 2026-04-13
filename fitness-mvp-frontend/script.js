const API = "http://127.0.0.1:5000/treinos";

let treinos = [];
let treinoEmEdicaoId = null;
let modoBusca = false;
let resultadosBusca = [];

async function carregar() {
  try {
    const res = await fetch(API);
    treinos = await res.json();
    atualizarResumo();
    renderizarTreinos();
  } catch (error) {
    mostrarMensagem("Não foi possível conectar com a API.");
  }
}

function atualizarResumo() {
  document.getElementById("totalTreinos").textContent = treinos.length;
  document.getElementById("totalPendentes").textContent = treinos.filter(t => t.status === "pendente").length;
  document.getElementById("totalConcluidos").textContent = treinos.filter(t => t.status === "Concluído").length;
}

function mostrarMensagem(texto) {
  document.getElementById("mensagem").textContent = texto;
}

function limparFormulario() {
  document.getElementById("nome").value = "";
  document.getElementById("categoria").value = "";
  document.getElementById("duracao").value = "";
  document.getElementById("nivel").value = "Iniciante";
}

function resetarFormulario() {
  treinoEmEdicaoId = null;
  document.getElementById("formTitle").textContent = "Novo treino";
  document.getElementById("saveButton").textContent = "Adicionar treino";
  document.getElementById("cancelEditButton").classList.add("hidden");
  limparFormulario();
}

function preencherFormulario(treino) {
  document.getElementById("nome").value = treino.nome;
  document.getElementById("categoria").value = treino.categoria;
  document.getElementById("duracao").value = treino.duracao;
  document.getElementById("nivel").value = treino.nivel;
}

function obterListaAtual() {
  if (modoBusca) {
    return resultadosBusca;
  }

  const filtroStatus = document.getElementById("filtroStatus").value;

  if (filtroStatus === "Todos") {
    return treinos;
  }

  return treinos.filter(t => t.status === filtroStatus);
}

function renderizarTreinos() {
  const lista = document.getElementById("lista");
  const dados = obterListaAtual();

  lista.innerHTML = "";

  if (dados.length === 0) {
    lista.innerHTML = `
      <div class="empty-state">
        Nenhum treino encontrado.
      </div>
    `;
    return;
  }

  dados.forEach(t => {
    const card = document.createElement("div");
    const classeStatus = t.status === "Concluído" ? "concluido" : "pendente";

    card.className = "card";
    card.innerHTML = `
      <div class="card-top">
        <div>
          <h4>${t.nome}</h4>
          <div class="card-id">ID: ${t.id}</div>
        </div>
        <span class="status ${classeStatus}">${t.status}</span>
      </div>

      <div class="meta">
        <span>Categoria: ${t.categoria}</span>
        <span>Duração: ${t.duracao} min</span>
        <span>Nível: ${t.nivel}</span>
        <span>Criado em: ${t.data_criacao}</span>
      </div>

      <div class="card-actions">
        <button class="btn-secondary" onclick="concluir(${t.id})">Concluir</button>
        <button class="btn-edit" onclick="editarTreino(${t.id})">Editar</button>
        <button class="btn-danger" onclick="deletar(${t.id})">Excluir</button>
      </div>
    `;

    lista.appendChild(card);
  });
}

async function salvarTreino() {
  const nome = document.getElementById("nome").value.trim();
  const categoria = document.getElementById("categoria").value;
  const duracao = document.getElementById("duracao").value.trim();
  const nivel = document.getElementById("nivel").value;

  if (!nome || !categoria || !duracao) {
    mostrarMensagem("Preencha nome, categoria e duração.");
    return;
  }

  const payload = {
    nome,
    categoria,
    duracao: Number(duracao),
    nivel,
    status: "pendente"
  };

  try {
    if (treinoEmEdicaoId) {
      const treinoAtual = treinos.find(t => t.id === treinoEmEdicaoId);
      if (treinoAtual && treinoAtual.status === "Concluído") {
        payload.status = "Concluído";
      }

      await fetch(`${API}/${treinoEmEdicaoId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      mostrarMensagem("Treino atualizado com sucesso.");
      resetarFormulario();
    } else {
      await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      mostrarMensagem("Treino adicionado com sucesso.");
      limparFormulario();
    }

    modoBusca = false;
    resultadosBusca = [];
    await carregar();
  } catch (error) {
    mostrarMensagem("Erro ao salvar treino.");
  }
}

async function concluir(id) {
  try {
    await fetch(`${API}/${id}/concluir`, { method: "PATCH" });
    mostrarMensagem("Treino concluído com sucesso.");
    await carregar();
  } catch (error) {
    mostrarMensagem("Erro ao concluir treino.");
  }
}

async function deletar(id) {
  try {
    await fetch(`${API}/${id}`, { method: "DELETE" });
    mostrarMensagem("Treino excluído com sucesso.");

    if (treinoEmEdicaoId === id) {
      resetarFormulario();
    }

    modoBusca = false;
    resultadosBusca = [];
    await carregar();
  } catch (error) {
    mostrarMensagem("Erro ao excluir treino.");
  }
}

async function buscarPorId() {
  const id = document.getElementById("buscarId").value.trim();

  if (!id) {
    mostrarMensagem("Informe um ID para buscar.");
    return;
  }

  try {
    const res = await fetch(`${API}/${id}`);

    if (!res.ok) {
      resultadosBusca = [];
      modoBusca = true;
      renderizarTreinos();
      mostrarMensagem("Treino não encontrado.");
      return;
    }

    const treino = await res.json();
    resultadosBusca = [treino];
    modoBusca = true;
    renderizarTreinos();
    mostrarMensagem("Treino encontrado com sucesso.");
  } catch (error) {
    mostrarMensagem("Erro ao buscar treino por ID.");
  }
}

function limparBusca() {
  document.getElementById("buscarId").value = "";
  modoBusca = false;
  resultadosBusca = [];
  renderizarTreinos();
  mostrarMensagem("Busca limpa.");
}

async function editarTreino(id) {
  try {
    const res = await fetch(`${API}/${id}`);

    if (!res.ok) {
      mostrarMensagem("Treino não encontrado para edição.");
      return;
    }

    const treino = await res.json();

    treinoEmEdicaoId = treino.id;
    document.getElementById("formTitle").textContent = `Editando treino #${treino.id}`;
    document.getElementById("saveButton").textContent = "Salvar alterações";
    document.getElementById("cancelEditButton").classList.remove("hidden");

    preencherFormulario(treino);
    mostrarMensagem("Treino carregado para edição.");

    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (error) {
    mostrarMensagem("Erro ao carregar treino para edição.");
  }
}

function cancelarEdicao() {
  resetarFormulario();
  mostrarMensagem("Edição cancelada.");
}

carregar();