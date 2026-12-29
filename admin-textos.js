/* ========================================
   ATELIÊ DE PALAVRAS — DEPOIS DA PORTA
======================================== */

// CONEXÃO COM O SUPABASE

const SUPABASE_URL = "https://yjkeuumbgetioslvfkgm.supabase.co";

const SUPABASE_KEY = "sb_publishable_f49qoTQR0pNiRkudA6RsXA_L0LS_7cI";

const ADMIN_UID = "a4e7b72f-b72c-42fb-8ffd-da5e0edc86f3";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// ELEMENTOS DE AUTENTICAÇÃO

const loginTextos = document.getElementById("login-textos");
const painelTextos = document.getElementById("painel-textos");
const formLogin = document.getElementById("form-login-textos");
const entrarTextos = document.getElementById("entrar-textos");
const sairTextos = document.getElementById("sair-textos");
const mensagemLogin = document.getElementById("mensagem-login");

// MENSAGENS

function mostrarMensagem(elemento, mensagem, tipo = "") {
    elemento.textContent = mensagem;
    elemento.className = tipo;
}

// EXIBIR PAINEL

function abrirPainel() {
    formLogin.reset();
    mostrarMensagem(mensagemLogin, "");
    loginTextos.hidden = true;
    painelTextos.hidden = false;
    carregarPublicacoes();
}

// FECHAR PAINEL

function fecharPainel() {
        consultaBiblioteca++;
    publicacoes = [];
    painelTextos.hidden = true;
    loginTextos.hidden = false;

    formLogin.reset();

    document.getElementById("form-publicacao").reset();
    document.getElementById("publicacao-id").value = "";
    document.getElementById("lista-publicacoes").replaceChildren();

    [
        "total-textos",
        "total-rascunhos",
        "total-publicados",
        "total-agendados"
    ].forEach(id => {
        document.getElementById(id).textContent = "0";
    });

    document.getElementById("contador-palavras").textContent = "0 palavras";
    document.getElementById("titulo-editor").textContent = "Uma nova história";
    document.getElementById("cancelar-edicao").hidden = true;
    document.getElementById("lista-vazia").hidden = true;

    mostrarMensagem(document.getElementById("mensagem-editor"), "");
    mostrarMensagem(document.getElementById("mensagem-lista"), "");
}

// VERIFICAR AUTENTICAÇÃO

async function verificarSessao() {
    try {
        const { data, error } = await supabaseClient.auth.getUser();

        if (error || !data.user) {
            fecharPainel();
            return;
        }

        if (data.user.id !== ADMIN_UID) {
            await supabaseClient.auth.signOut();
            fecharPainel();

            mostrarMensagem(
                mensagemLogin,
                "Acesso não autorizado.",
                "erro"
            );

            return;
        }

        abrirPainel();

    } catch (erro) {
        fecharPainel();

        mostrarMensagem(
            mensagemLogin,
            "Não foi possível verificar a sessão.",
            "erro"
        );

    } finally {
        entrarTextos.disabled = false;
    }
}

// REALIZAR LOGIN

formLogin.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    entrarTextos.disabled = true;

    mostrarMensagem(mensagemLogin, "Verificando suas credenciais...");

    try {
        const email = document.getElementById("email").value.trim();
        const senha = document.getElementById("senha").value;

        const { data, error } =
            await supabaseClient.auth.signInWithPassword({
                email,
                password: senha
            });

        if (error || !data.user) {
            mostrarMensagem(
                mensagemLogin,
                "Não foi possível entrar. Confira suas credenciais.",
                "erro"
            );
            return;
        }

        await verificarSessao();

    } catch (erro) {
        fecharPainel();

        mostrarMensagem(
            mensagemLogin,
            "Ocorreu um erro ao realizar o login.",
            "erro"
        );

    } finally {
        document.getElementById("senha").value = "";
        entrarTextos.disabled = false;
    }
});

// ENCERRAR SESSÃO

sairTextos.addEventListener("click", async () => {
    sairTextos.disabled = true;

    try {
        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            throw error;
        }

        fecharPainel();

        mostrarMensagem(
            mensagemLogin,
            "Sessão encerrada com segurança.",
            "sucesso"
        );

    } catch (erro) {
        mostrarMensagem(
            document.getElementById("mensagem-editor"),
            "Não foi possível encerrar a sessão. Tente novamente.",
            "erro"
        );

    } finally {
        sairTextos.disabled = false;
    }
});

// MONITORAR ALTERAÇÕES NA SESSÃO

supabaseClient.auth.onAuthStateChange((evento) => {
    if (evento === "SIGNED_OUT") {
        fecharPainel();
    }
});

// SALVAR RASCUNHOS

const formPublicacao = document.getElementById("form-publicacao");
const botaoRascunho = document.getElementById("salvar-rascunho");
const botaoPublicar = document.getElementById("publicar-texto");
const mensagemEditor = document.getElementById("mensagem-editor");

botaoRascunho.disabled = false;
botaoPublicar.disabled = false;

formPublicacao.addEventListener("submit", async (evento) => {
    evento.preventDefault();

   const vaiPublicar = evento.submitter === botaoPublicar;

if (evento.submitter !== botaoRascunho && !vaiPublicar) {
    return;
}

    if (botaoRascunho.disabled) {
        return;
    }

    botaoRascunho.disabled = true;
    botaoPublicar.disabled = true;

    mostrarMensagem(mensagemEditor, "Salvando suas palavras...");

    try {
        const { data: sessao, error: erroSessao } =
            await supabaseClient.auth.getUser();

        if (erroSessao || sessao.user?.id !== ADMIN_UID) {
            throw new Error("Sessão inválida. Entre novamente.");
        }

        const titulo = document.getElementById("titulo").value.trim();
        const slug = document.getElementById("slug").value.trim();
        const conteudo = document.getElementById("conteudo").value.trim();
        const imagem = document.getElementById("imagem-url").value.trim();

        if (!titulo || !slug || !conteudo) {
            throw new Error("Preencha o título, o slug e o conteúdo.");
        }

        if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
            throw new Error("O endereço do texto é inválido.");
        }

        if (imagem && new URL(imagem).protocol !== "https:") {
            throw new Error("A imagem deve utilizar um endereço HTTPS.");
        }

        let dataPublicacao = null;
let agendado = false;

if (vaiPublicar) {
    const dataInformada =
        document.getElementById("data-publicacao").value;

    const data = dataInformada
        ? new Date(dataInformada)
        : new Date();

    if (Number.isNaN(data.getTime())) {
        throw new Error("Data de publicação inválida.");
    }

    dataPublicacao = data.toISOString();
    agendado = data.getTime() > Date.now();

    const confirmar = confirm(
        agendado
            ? `Deseja agendar esta história para ${formatarData(dataPublicacao)}?`
            : "Deseja compartilhar esta história com o mundo?"
    );

    if (!confirmar) {
        mostrarMensagem(mensagemEditor, "");
        return;
    }
}

const publicacao = {
    titulo: titulo,
    slug: slug,
    categoria: document.getElementById("categoria").value,
    resumo: document.getElementById("resumo").value.trim() || null,
    conteudo: conteudo,
    imagem_url: imagem || null,
    status: vaiPublicar ? "publicado" : "rascunho",
    publicado_em: dataPublicacao

        };

        const id = document.getElementById("publicacao-id").value;

        let consulta;

        if (id) {
            consulta = supabaseClient
                .from("publicacoes")
                .update(publicacao)
                .eq("id", id)
                .eq("status", "rascunho");
        } else {
            consulta = supabaseClient
                .from("publicacoes")
                .insert(publicacao);
        }

        const { data, error } = await consulta
            .select("id")
            .single();

        if (error) {
            if (error.code === "23505") {
                throw new Error("Já existe um texto com esse endereço.");
            }

            throw error;
        }

        if (painelTextos.hidden) {
            return;
        }

if (vaiPublicar) {
    limparEditor();

    mostrarMensagem(
        mensagemEditor,
        agendado
            ? "Sua história tem um encontro marcado com o mundo. 💜"
            : "Suas palavras encontraram o mundo. 💜",
        "sucesso"
    );

} else {
    document.getElementById("publicacao-id").value = data.id;

    document.getElementById("titulo-editor").textContent =
        "Editando rascunho";

    document.getElementById("cancelar-edicao").hidden = false;

    mostrarMensagem(
        mensagemEditor,
        "Suas palavras foram guardadas com carinho. 💜",
        "sucesso"
    );
}

await carregarPublicacoes();

        
    } catch (erro) {
        if (!painelTextos.hidden) {
            mostrarMensagem(
                mensagemEditor,
                erro.message || "Não foi possível salvar o rascunho.",
                "erro"
            );
        }

    } finally {
    botaoRascunho.disabled = false;
    botaoPublicar.disabled = false;
}

});


// INICIALIZAÇÃO

verificarSessao();

// ========================================
// FUNCIONALIDADES DO EDITOR
// ========================================

const campoTitulo = document.getElementById("titulo");
const campoSlug = document.getElementById("slug");
const campoConteudo = document.getElementById("conteudo");
const contadorPalavras = document.getElementById("contador-palavras");
const campoPublicacaoId = document.getElementById("publicacao-id");

// GERAR SLUG AUTOMATICAMENTE

function gerarSlug(texto) {
    return texto
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

campoTitulo.addEventListener("input", () => {
    if (!campoPublicacaoId.value) {
        campoSlug.value = gerarSlug(campoTitulo.value);
    }
});

// CONTADOR DE PALAVRAS

function atualizarContadorPalavras() {
    const texto = campoConteudo.value.trim();

    const quantidade = texto
        ? texto.split(/\s+/).length
        : 0;

    contadorPalavras.textContent =
        `${quantidade} ${quantidade === 1 ? "palavra" : "palavras"}`;
}

campoConteudo.addEventListener("input", atualizarContadorPalavras);

// ========================================
// BIBLIOTECA DE PUBLICAÇÕES
// ========================================

let publicacoes = [];

const listaPublicacoes = document.getElementById("lista-publicacoes");
const listaVazia = document.getElementById("lista-vazia");
const mensagemLista = document.getElementById("mensagem-lista");
const filtroStatus = document.getElementById("filtro-status");

// IDENTIFICAR STATUS DE EXIBIÇÃO

function obterStatus(publicacao) {
    if (publicacao.status === "rascunho") {
        return "rascunho";
    }

    if (!publicacao.publicado_em) {
        return "rascunho";
    }

    if (new Date(publicacao.publicado_em) > new Date()) {
        return "agendado";
    }

    return "publicado";
}

// FORMATAR DATAS

function formatarData(data) {
    if (!data) return "—";

    return new Date(data).toLocaleString("pt-BR", {
        timeZone: "America/Sao_Paulo",
        dateStyle: "short",
        timeStyle: "short"
    });
}

// ATUALIZAR INDICADORES

function atualizarIndicadores() {
    document.getElementById("total-textos").textContent =
        publicacoes.length;

    document.getElementById("total-rascunhos").textContent =
        publicacoes.filter(p => obterStatus(p) === "rascunho").length;

    document.getElementById("total-publicados").textContent =
        publicacoes.filter(p => obterStatus(p) === "publicado").length;

    document.getElementById("total-agendados").textContent =
        publicacoes.filter(p => obterStatus(p) === "agendado").length;
}

// EXIBIR PUBLICAÇÕES

function renderizarPublicacoes() {
    listaPublicacoes.replaceChildren();

    const filtro = filtroStatus.value;

    const filtradas = publicacoes.filter(publicacao =>
        filtro === "todos" || obterStatus(publicacao) === filtro
    );

    listaVazia.hidden = filtradas.length !== 0;

    const nomesStatus = {
        rascunho: "Rascunho",
        publicado: "Publicado",
        agendado: "Agendado"
    };

    const nomesCategorias = {
        textos: "Textos",
        recomecos: "Recomeços",
        gatos: "Gatos"
    };

    filtradas.forEach(publicacao => {
        const status = obterStatus(publicacao);

        const item = document.createElement("article");
        item.className = "publicacao-item";

        const titulo = document.createElement("h3");
        titulo.textContent = publicacao.titulo;

        const etiqueta = document.createElement("span");
        etiqueta.className = `status status-${status}`;
        etiqueta.textContent = nomesStatus[status];

        const categoria = document.createElement("p");
        categoria.className = "publicacao-meta";
        categoria.textContent =
            nomesCategorias[publicacao.categoria] || publicacao.categoria;

        const resumo = document.createElement("p");
        resumo.textContent = publicacao.resumo || "Sem resumo.";

        const data = document.createElement("p");
        data.className = "publicacao-meta";
        data.textContent =
            `Última alteração: ${formatarData(publicacao.atualizado_em)}`;

        item.append(titulo, etiqueta, categoria, resumo, data);
        const acoes = document.createElement("div");
acoes.className = "publicacao-acoes";

const botaoEditar = document.createElement("button");
botaoEditar.type = "button";
botaoEditar.textContent = "Editar";

botaoEditar.addEventListener("click", () => {
    editarPublicacao(publicacao.id);
});

acoes.appendChild(botaoEditar);
const botaoExcluir = document.createElement("button");
botaoExcluir.type = "button";
botaoExcluir.className = "botao-excluir";
botaoExcluir.textContent = "Excluir";

botaoExcluir.addEventListener("click", () => {
    excluirPublicacao(publicacao.id, publicacao.titulo);
});

acoes.appendChild(botaoExcluir);

item.appendChild(acoes);


        listaPublicacoes.appendChild(item);
    });
}

// CONSULTAR BANCO DE DADOS

let consultaBiblioteca = 0;

async function carregarPublicacoes() {
    const consultaAtual = ++consultaBiblioteca;

    mostrarMensagem(mensagemLista, "Buscando suas histórias...");

    try {
        const { data: sessao, error: erroSessao } =
            await supabaseClient.auth.getUser();

        if (erroSessao || sessao.user?.id !== ADMIN_UID) {
            throw new Error("Sessão inválida. Entre novamente.");
        }

        const { data, error } = await supabaseClient
            .from("publicacoes")
            .select("id, titulo, slug, categoria, resumo, status, criado_em, atualizado_em, publicado_em")
            .order("atualizado_em", { ascending: false });

        if (error) throw error;

        if (painelTextos.hidden || consultaAtual !== consultaBiblioteca) {
            return;
        }

        publicacoes = data || [];

        atualizarIndicadores();
        renderizarPublicacoes();

        mostrarMensagem(mensagemLista, "");

    } catch (erro) {
        if (painelTextos.hidden || consultaAtual !== consultaBiblioteca) {
            return;
        }

        mostrarMensagem(
            mensagemLista,
            "Não foi possível carregar suas publicações.",
            "erro"
        );
    }
}

// FILTROS E ATUALIZAÇÃO MANUAL

filtroStatus.addEventListener("change", renderizarPublicacoes);

document.getElementById("atualizar-lista")
    .addEventListener("click", carregarPublicacoes);

    // ========================================
// RECUPERAR PUBLICAÇÃO PARA EDIÇÃO
// ========================================

async function editarPublicacao(id) {
    if (botaoRascunho.disabled || painelTextos.hidden) {
        return;
    }

    if (campoTitulo.value.trim() || campoConteudo.value.trim()) {
        const continuar = confirm(
            "Abrir outro texto substituirá o conteúdo atual do editor. Deseja continuar?"
        );

        if (!continuar) return;
    }

    const consultaAtual = consultaBiblioteca;

    mostrarMensagem(mensagemLista, "Abrindo sua história...");

    try {
        const { data: sessao, error: erroSessao } =
            await supabaseClient.auth.getUser();

        if (erroSessao || sessao.user?.id !== ADMIN_UID) {
            throw new Error("Sessão inválida.");
        }

        const { data, error } = await supabaseClient
            .from("publicacoes")
            .select("id, titulo, slug, categoria, resumo, conteudo, imagem_url, status")
            .eq("id", id)
            .single();

        if (error) throw error;

        if (painelTextos.hidden ||
            consultaAtual !== consultaBiblioteca) {
            return;
        }

        if (data.status !== "rascunho") {
            throw new Error(
                "A edição de textos publicados ainda não está disponível."
            );
        }

        campoPublicacaoId.value = data.id;
        campoTitulo.value = data.titulo;
        campoSlug.value = data.slug;
        campoConteudo.value = data.conteudo;

        document.getElementById("categoria").value =
            data.categoria;

        document.getElementById("resumo").value =
            data.resumo || "";

        document.getElementById("imagem-url").value =
            data.imagem_url || "";

        document.getElementById("data-publicacao").value = "";

        document.getElementById("titulo-editor").textContent =
            "Editando rascunho";
            document.getElementById("cancelar-edicao").hidden = false;

        atualizarContadorPalavras();

        mostrarMensagem(mensagemLista, "");

        mostrarMensagem(
            mensagemEditor,
            "Sua história está pronta para continuar. 💜",
            "sucesso"
        );

        campoTitulo.scrollIntoView({
            behavior: "auto",
            block: "center"
        });

        campoTitulo.focus({ preventScroll: true });

    } catch (erro) {
        if (!painelTextos.hidden &&
            consultaAtual === consultaBiblioteca) {
            mostrarMensagem(
                mensagemLista,
                erro.message || "Não foi possível abrir o texto.",
                "erro"
            );
        }
    }
}

// ========================================
// CANCELAR EDIÇÃO
// ========================================

function limparEditor() {
    formPublicacao.reset();

    campoPublicacaoId.value = "";

    document.getElementById("titulo-editor").textContent =
        "Uma nova história";

    document.getElementById("cancelar-edicao").hidden = true;

    atualizarContadorPalavras();

    mostrarMensagem(mensagemEditor, "");
}

document.getElementById("cancelar-edicao")
    .addEventListener("click", () => {

        if (botaoRascunho.disabled) return;

        const continuar = confirm(
            "Deseja encerrar a edição? Alterações não salvas serão descartadas."
        );

        if (!continuar) return;

        limparEditor();

        mostrarMensagem(
            mensagemEditor,
            "Uma página em branco espera por você. 💜",
            "sucesso"
        );
    });

    // ========================================
// EXCLUIR RASCUNHO
// ========================================

let exclusaoEmAndamento = false;

async function excluirPublicacao(id, titulo) {
    if (exclusaoEmAndamento ||
        botaoRascunho.disabled ||
        painelTextos.hidden) {
        return;
    }

    const continuar = confirm(
        `Deseja excluir definitivamente "${titulo}"?\n\n` +
        "Essa ação não poderá ser desfeita."
    );

    if (!continuar) return;

    exclusaoEmAndamento = true;

    const consultaAtual = consultaBiblioteca;

    mostrarMensagem(mensagemLista, "Excluindo rascunho...");

    try {
        const { data: sessao, error: erroSessao } =
            await supabaseClient.auth.getUser();

        if (erroSessao || sessao.user?.id !== ADMIN_UID) {
            throw new Error("Sessão inválida.");
        }

        if (painelTextos.hidden ||
            consultaAtual !== consultaBiblioteca) {
            return;
        }

        const { data, error } = await supabaseClient
            .from("publicacoes")
            .delete()
            .eq("id", id)
            .select("id")
            .single();

        if (error) throw error;

        if (painelTextos.hidden) return;

        if (campoPublicacaoId.value === data.id) {
            limparEditor();
        }

        await carregarPublicacoes();

        if (!painelTextos.hidden) {
            mostrarMensagem(
                mensagemLista,
                "Nem todas as histórias precisam permanecer. 💜",
                "sucesso"
            );
        }

    } catch (erro) {
        if (!painelTextos.hidden) {
            mostrarMensagem(
                mensagemLista,
                "Não foi possível excluir o rascunho.",
                "erro"
            );
        }

    } finally {
        exclusaoEmAndamento = false;
    }
}
