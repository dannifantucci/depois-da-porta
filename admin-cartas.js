// ========================================
// DEPOIS DA PORTA — CORRESPONDÊNCIAS
// AUTENTICAÇÃO ADMINISTRATIVA
// ========================================

const SUPABASE_URL = 'https://yjkeuumbgetioslvfkgm.supabase.co';

const SUPABASE_KEY = 'sb_publishable_f49qoTQR0pNiRkudA6RsXA_L0LS_7cI';

const ADMIN_ID = 'a4e7b72f-b72c-42fb-8ffd-da5e0edc86f3';

const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// ELEMENTOS DA PÁGINA

const loginCartas = document.getElementById('login-cartas');
const painelCartas = document.getElementById('painel-cartas');
const formLogin = document.getElementById('form-login-cartas');
const mensagemLogin = document.getElementById('mensagem-login');
const botaoEntrar = document.getElementById('entrar-cartas');
const botaoSair = document.getElementById('sair-cartas');

// ABRIR PAINEL

function abrirPainel() {
    formLogin.reset();
    mensagemLogin.textContent = '';
    loginCartas.hidden = true;
    painelCartas.hidden = false;

    carregarCartas();
}

// FECHAR PAINEL

function fecharPainel() {
    painelCartas.hidden = true;
    loginCartas.hidden = false;

    cartasCarregadas = [];
consultaConcluida = false;
rascunhosCartas.clear();
document.getElementById('total-novas').textContent = '0';
document.getElementById('total-respondidas').textContent = '0';
document.getElementById('total-arquivadas').textContent = '0';
    
    document.getElementById('lista-cartas').replaceChildren();
    document.getElementById('caixa-vazia').hidden = true;
    document.getElementById('status-cartas').textContent = '';

    formLogin.reset();
}

// VERIFICAR SESSÃO EXISTENTE

async function verificarSessao() {
    try {
        const { data, error } =
            await supabaseClient.auth.getUser();

        if (!error && data.user?.id === ADMIN_ID) {
            abrirPainel();
        } else {
            fecharPainel();
        }

    } catch {
        fecharPainel();

        mensagemLogin.textContent =
            'Não foi possível verificar a sessão.';
    } finally {
        botaoEntrar.disabled = false;
    }
}

// REALIZAR LOGIN

formLogin.addEventListener('submit', async (event) => {
    event.preventDefault();

    botaoEntrar.disabled = true;
    mensagemLogin.textContent = 'Verificando sua chave...';

    const email = document.getElementById('email').value.trim();
    const senha = document.getElementById('senha').value;

    try {
        const { data, error } =
            await supabaseClient.auth.signInWithPassword({
                email,
                password: senha
            });

        if (error || !data.user) {
            mensagemLogin.textContent =
                'Não foi possível destrancar a caixa.';
            return;
        }

        if (data.user.id !== ADMIN_ID) {
            await supabaseClient.auth.signOut();

            mensagemLogin.textContent =
                'Este acesso é reservado.';
            return;
        }

        abrirPainel();

    } catch {
        mensagemLogin.textContent =
            'Não foi possível estabelecer conexão.';
    } finally {
        document.getElementById('senha').value = '';
        botaoEntrar.disabled = false;
    }
});

// ENCERRAR SESSÃO

botaoSair.addEventListener('click', async () => {
    botaoSair.disabled = true;

    try {
        const { error } =
            await supabaseClient.auth.signOut();

        if (error) {
            throw error;
        }

        fecharPainel();
        mensagemLogin.textContent = 'A caixa foi trancada.';

    } catch {
        document.getElementById('status-cartas').textContent =
            'Não foi possível encerrar a sessão. Tente novamente.';
    } finally {
        botaoSair.disabled = false;
    }
});

// MONITORAR ENCERRAMENTO DA SESSÃO

supabaseClient.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') {
        fecharPainel();
    }
});

// INICIALIZAÇÃO

verificarSessao();

// ========================================
// CONSULTAR CORRESPONDÊNCIAS
// ========================================

async function carregarCartas() {

consultaConcluida = false;
    const status = document.getElementById('status-cartas');
    const caixaVazia = document.getElementById('caixa-vazia');

    status.textContent = 'Consultando correspondências...';
    caixaVazia.hidden = true;

    try {

        const { data, error } = await supabaseClient
            .from('correspondencias')
            .select('id, nome, tipo, mensagem, criada_em, status, resposta, respondida_em')
            .order('criada_em', { ascending: false })
            .limit(100);

        if (error) {
            throw error;
        }

        if (painelCartas.hidden) {
            return;
        }

        const cartas = data || [];
        cartasCarregadas = cartas;
        consultaConcluida = true;
        exibirCartas();
        document.getElementById('total-novas').textContent =
            cartas.filter(c => c.status === 'nova').length;

        document.getElementById('total-respondidas').textContent =
            cartas.filter(c => c.status === 'respondida').length;

        document.getElementById('total-arquivadas').textContent =
            cartas.filter(c => c.status === 'arquivada').length;

    

    } catch {

    consultaConcluida = false;
    cartasCarregadas = [];
    document.getElementById('lista-cartas').replaceChildren();

    caixaVazia.hidden = true;

        status.textContent =
            'Não foi possível consultar as correspondências.';

    }
}

// ========================================
// CONSTRUIR CORRESPONDÊNCIAS
// ========================================

const categoriasCartas = {
    sugestao: 'Sugestão',
    pergunta: 'Pergunta',
    elogio: 'Elogio',
    critica: 'Crítica',
    erro: 'Erro reportado',
    recado: 'Recado',
    outro: 'Outro assunto'
};

const estadosCartas = {
    nova: 'Nova',
    respondida: 'Respondida',
    arquivada: 'Arquivada'
};

function criarElemento(tag, classe, texto) {
    const elemento = document.createElement(tag);

    if (classe) {
        elemento.className = classe;
    }

    if (texto !== undefined) {
        elemento.textContent = texto;
    }

    return elemento;
}

function criarCarta(carta) {

    const item = criarElemento('article', 'carta-item');

    if (Object.hasOwn(estadosCartas, carta.status)) {
        item.classList.add(carta.status);
    }

    // Cabeçalho da correspondência

    const cabecalho = criarElemento('div', 'carta-cabecalho');
    const icone = criarElemento('div', 'carta-icone');

    icone.setAttribute('aria-hidden', 'true');

    const informacoes = criarElemento('div', 'carta-informacoes');

    const remetente = criarElemento(
        'h3',
        '',
        carta.nome || 'Visitante misterioso'
    );

    const categoria = criarElemento(
        'p',
        '',
        categoriasCartas[carta.tipo] || 'Outro assunto'
    );

    const data = criarElemento(
        'p',
        '',
        new Date(carta.criada_em).toLocaleString('pt-BR')
    );

    const estado = criarElemento(
        'p',
        '',
        estadosCartas[carta.status] || 'Desconhecido'
    );

    informacoes.append(remetente, categoria, data, estado);

    const botaoAbrir = criarElemento(
        'button',
        '',
        'Abrir carta'
    );

    botaoAbrir.type = 'button';
    botaoAbrir.setAttribute('aria-expanded', 'false');

    cabecalho.append(icone, informacoes, botaoAbrir);

    // Conteúdo da carta

    const conteudo = criarElemento('div', 'carta-conteudo');

    conteudo.hidden = true;
    conteudo.id = `conteudo-${carta.id}`;

    botaoAbrir.setAttribute('aria-controls', conteudo.id);

    const mensagem = criarElemento(
        'div',
        'carta-mensagem',
        carta.mensagem
    );

    conteudo.append(mensagem);

    // Área de resposta

    const areaResposta = criarElemento('div', 'carta-resposta');

    const rotulo = criarElemento('label', '', 'Sua resposta');

    rotulo.htmlFor = `resposta-${carta.id}`;

    const resposta = criarElemento('textarea');

    resposta.id = `resposta-${carta.id}`;
    resposta.maxLength = 4000;
    resposta.placeholder = 'Escreva algumas palavras de volta...';
    resposta.value = rascunhosCartas.has(carta.id)
    ? rascunhosCartas.get(carta.id)
    : (carta.resposta || '');

resposta.addEventListener('input', () => {
    rascunhosCartas.set(carta.id, resposta.value);
});

    const acoes = criarElemento('div', 'carta-acoes');

    const botaoResponder = criarElemento(
        'button',
        '',
        carta.resposta ? 'Atualizar resposta' : '✉ Enviar resposta'
    );

    botaoResponder.type = 'button';
    botaoResponder.disabled = !resposta.value.trim();

resposta.addEventListener('input', () => {
    botaoResponder.disabled = !resposta.value.trim();
});

botaoResponder.addEventListener('click', async () => {
    if (operacaoEmAndamento || painelCartas.hidden) return;

    const texto = resposta.value.trim();

    if (!texto || texto.length > 4000) {
        status.textContent = 'Escreva uma resposta válida.';
        return;
    }

    botaoResponder.disabled = true;
    resposta.disabled = true;
    operacaoEmAndamento = true;
    botaoArquivar.disabled = true;
    status.textContent = 'Lacrando sua resposta...';

    try {

        const { data, error } = await supabaseClient.rpc(
            'responder_correspondencia',
            {
                p_id: carta.id,
                p_resposta: texto
            }
        );

        if (error || data !== true) {
            throw new Error('Falha ao responder.');
        }
        rascunhosCartas.delete(carta.id);

        await  carregarCartas();

if (!painelCartas.hidden && consultaConcluida) {
    document.getElementById('status-cartas').textContent =
        '✦ Sua resposta encontrou seu destino.';
}

    } catch {

        status.textContent =
            'Não foi possível enviar a resposta. Tente novamente.';

    } finally {

        resposta.disabled = false;
        botaoResponder.disabled = !resposta.value.trim();
        botaoArquivar.disabled = false;
        operacaoEmAndamento = false;
    }
});

    const botaoArquivar = criarElemento(
        'button',
        '',
        carta.status === 'arquivada'
            ? 'Reabrir carta'
            : 'Arquivar carta'
    );

    botaoArquivar.type = 'button';
    botaoArquivar.disabled = false;

botaoArquivar.addEventListener('click', async () => {
    if (operacaoEmAndamento || painelCartas.hidden) return;

operacaoEmAndamento = true;

    const arquivar = carta.status !== 'arquivada';

    botaoArquivar.disabled = true;
    botaoResponder.disabled = true;
    resposta.disabled = true;

    status.textContent = arquivar
        ? 'Guardando sua correspondência...'
        : 'Reabrindo sua correspondência...';

    try {

        const { data, error } = await supabaseClient.rpc(
            'arquivar_correspondencia',
            {
                p_id: carta.id,
                p_arquivar: arquivar
            }
        );

        if (error || data !== true) {
            throw new Error('Falha na operação.');
        }

        await carregarCartas();

        if (!painelCartas.hidden && consultaConcluida) {
            document.getElementById('status-cartas').textContent =
                arquivar
                    ? '✦ Correspondência guardada com carinho.'
                    : '✦ Correspondência reaberta.';
        }

    } catch {

        status.textContent =
            'Não foi possível concluir a operação.';

    } finally {

        botaoArquivar.disabled = false;
        resposta.disabled = false;
        botaoResponder.disabled = !resposta.value.trim();
        operacaoEmAndamento = false;
    }
    
});

    const status = criarElemento('p', 'carta-status');

    status.setAttribute('role', 'status');

    acoes.append(botaoResponder, botaoArquivar);

    areaResposta.append(rotulo, resposta, acoes, status);

    conteudo.append(areaResposta);

    // Abrir e fechar a carta

    botaoAbrir.addEventListener('click', () => {

        conteudo.hidden = !conteudo.hidden;

        botaoAbrir.textContent = conteudo.hidden
            ? 'Abrir carta'
            : 'Fechar carta';

        botaoAbrir.setAttribute(
            'aria-expanded',
            String(!conteudo.hidden)
        );

    });

    item.append(cabecalho, conteudo);

    return item;
}
// ========================================
// EXIBIÇÃO E FILTROS
// ========================================

let cartasCarregadas = [];
const rascunhosCartas = new Map();
let operacaoEmAndamento = false;
let consultaConcluida = false;
let filtroAtual = 'todas';

function exibirCartas() {

    if (painelCartas.hidden || !consultaConcluida) {
    return;
    }

    const lista = document.getElementById('lista-cartas');
    const caixaVazia = document.getElementById('caixa-vazia');
    const status = document.getElementById('status-cartas');
    const tipo = document.getElementById('filtro-tipo').value;

    const cartasFiltradas = cartasCarregadas.filter(carta => {

        const estadoValido =
            filtroAtual === 'todas' ||
            carta.status === filtroAtual;

        const tipoValido =
            tipo === 'todos' ||
            carta.tipo === tipo;

        return estadoValido && tipoValido;

    });

    lista.replaceChildren();

    caixaVazia.hidden = cartasCarregadas.length !== 0;

    if (cartasCarregadas.length === 0) {
        status.textContent = '';
        return;
    }

    if (cartasFiltradas.length === 0) {
        status.textContent =
            'Nenhuma correspondência encontrada neste filtro.';
        return;
    }

    cartasFiltradas.forEach(carta => {
        lista.appendChild(criarCarta(carta));
    });

    status.textContent =
        `${cartasFiltradas.length} correspondência(s) encontrada(s).`;
}

// FILTROS POR STATUS

document.querySelectorAll('[data-filtro]').forEach(botao => {

    botao.addEventListener('click', () => {

        filtroAtual = botao.dataset.filtro;

        document.querySelectorAll('[data-filtro]').forEach(b => {
            b.classList.toggle('ativo', b === botao);
            b.setAttribute('aria-pressed', String(b === botao));
        });

        exibirCartas();

    });

});

// FILTRO POR CATEGORIA

document.getElementById('filtro-tipo')
    .addEventListener('change', exibirCartas);