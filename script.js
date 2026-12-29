const SUPABASE_URL = 'https://yjkeuumbgetioslvfkgm.supabase.co';

const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_f49qoTQR0pNiRkudA6RsXA_L0LS_7cI';

const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);


// REGISTRO DE VISITA


async function registrarVisita() {
    const dispositivo = navigator.userAgent;
    const pagina = window.location.pathname;

    const referrer = document.referrer
        ? new URL(document.referrer).hostname
        : null;

    const parametros = new URLSearchParams(window.location.search);

    const utmSource = parametros.get('utm_source');
    const utmMedium = parametros.get('utm_medium');
    const utmCampaign = parametros.get('utm_campaign');

    const ambiente = ['localhost', '127.0.0.1'].includes(
        window.location.hostname
    ) ? 'local' : 'publicado';

    let visitanteId = localStorage.getItem('visitante_id');

    if (!visitanteId) {
        visitanteId = crypto.randomUUID();
        localStorage.setItem('visitante_id', visitanteId);
    }

    const { error } = await supabaseClient.rpc('registrar_visita_v3', {
        p_pagina: pagina,
        p_visitante_id: visitanteId,
        p_dispositivo: dispositivo,
        p_referrer: referrer,
        p_utm_source: utmSource,
        p_utm_medium: utmMedium,
        p_utm_campaign: utmCampaign,
        p_ambiente: ambiente
    });

    if (error) console.error('Erro ao registrar visita:', error);
}

registrarVisita();



// BOTÃO ENTRAR

const botaoEntrar = document.querySelector('.botao-entrar');

if (botaoEntrar) {
    botaoEntrar.addEventListener('click', function () {
        document.querySelector('#textos').scrollIntoView({
            behavior: 'smooth'
        });
    });
}
// =========================================
// CARTAS À PORTA - ABERTURA DO FORMULÁRIO
// =========================================

const botaoEscreverCarta = document.getElementById('escrever-carta');
const formularioCarta = document.getElementById('formulario-carta');
const botaoCancelarCarta = document.getElementById('cancelar-carta');
const envelopeCarta = document.querySelector('.cartas-envelope');

if (botaoEscreverCarta && formularioCarta &&
    botaoCancelarCarta && envelopeCarta) {

    botaoEscreverCarta.disabled = false;
    botaoEscreverCarta.setAttribute('aria-expanded', 'false');
    botaoEscreverCarta.setAttribute('aria-controls', 'formulario-carta');

    botaoEscreverCarta.addEventListener('click', () => {

        envelopeCarta.classList.add('aberto');
        formularioCarta.hidden = false;
        botaoEscreverCarta.setAttribute('aria-expanded', 'true');

        formularioCarta.scrollIntoView({
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                ? 'auto' : 'smooth',
            block: 'center'
        });

    });

    botaoCancelarCarta.addEventListener('click', () => {

        envelopeCarta.classList.remove('aberto');
        formularioCarta.hidden = true;
        botaoEscreverCarta.setAttribute('aria-expanded', 'false');
        botaoEscreverCarta.focus();

    });

}


// ENVIO DE CORRESPONDÊNCIAS

const formEnviarCarta = document.getElementById('form-enviar-carta');

if (formEnviarCarta) {

    const enviarCarta = document.getElementById('enviar-carta');
    const statusCarta = document.getElementById('carta-status');

    let tokenEnvio = '';
    let widgetEnvio = null;
    let envioEmAndamento = false;

    function atualizarBotaoEnvio() {
        enviarCarta.disabled = !tokenEnvio || envioEmAndamento;
    }

    formEnviarCarta.addEventListener('submit', async (event) => {

        event.preventDefault();

        if (!tokenEnvio || envioEmAndamento) return;

        envioEmAndamento = true;
        atualizarBotaoEnvio();

        statusCarta.textContent = 'Lacrando sua correspondência...';

        try {

            const resposta = await fetch(
                'https://yjkeuumbgetioslvfkgm.supabase.co/functions/v1/correspondencias',
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        acao: 'enviar',
                        token: tokenEnvio,
                        nome: document.getElementById('carta-nome').value.trim(),
                        tipo: document.getElementById('carta-tipo').value,
                        mensagem: document.getElementById('carta-mensagem').value.trim()
                    })
                }
            );

            const dados = await resposta.json();

            if (!resposta.ok || !dados.sucesso || !dados.codigo) {
                throw new Error(dados.erro || 'Não foi possível enviar a carta.');
            }

            formEnviarCarta.reset();

            statusCarta.replaceChildren();

            const mensagem = document.createElement('p');
            mensagem.textContent =
                '✦ Suas palavras encontraram um lugar do outro lado da porta.';

            const aviso = document.createElement('p');
            aviso.textContent =
                'Guarde seu código secreto. Ele será necessário para consultar sua resposta e não poderá ser recuperado.';

            const codigo = document.createElement('textarea');
            codigo.value = dados.codigo;
            codigo.readOnly = true;
            codigo.rows = 3;
            codigo.setAttribute('aria-label', 'Código secreto da correspondência');

            const copiar = document.createElement('button');
            copiar.type = 'button';
            copiar.textContent = 'Copiar código secreto';

            copiar.addEventListener('click', async () => {
                try {
                    await navigator.clipboard.writeText(codigo.value);
                    copiar.textContent = '✓ Código copiado!';
                } catch {
                    codigo.select();
                    copiar.textContent = 'Pressione Ctrl + C para copiar';
                }
            });

            statusCarta.append(mensagem, aviso, codigo, copiar);

        } catch (erro) {

            statusCarta.textContent =
                erro.message || 'Não foi possível enviar a correspondência.';

        } finally {

            tokenEnvio = '';
            envioEmAndamento = false;
            atualizarBotaoEnvio();

            if (widgetEnvio !== null) {
                turnstile.reset(widgetEnvio);
            }

        }

    });

    function iniciarTurnstileEnvio() {

        if (!window.turnstile || widgetEnvio !== null) return;

        widgetEnvio = turnstile.render('#turnstile-envio', {
            sitekey: '0x4AAAAAAGjQGScER8fI-Htk',
            theme: 'dark',
            action: 'enviar',

            callback: (token) => {
                tokenEnvio = token;
                atualizarBotaoEnvio();
            },

            'expired-callback': () => {
                tokenEnvio = '';
                atualizarBotaoEnvio();
            },

            'error-callback': () => {
                tokenEnvio = '';
                atualizarBotaoEnvio();
                statusCarta.textContent =
                    'Não foi possível concluir a verificação de segurança.';
            }
        });

    }

    document.getElementById('escrever-carta')
        .addEventListener('click', () => {

            if (window.turnstile) {
                iniciarTurnstileEnvio();
            } else {
                statusCarta.textContent =
                    'A verificação de segurança ainda não está disponível. Tente novamente.';
            }

        });

}

// CONSULTA DE CORRESPONDÊNCIAS

const formConsultarCarta = document.getElementById('form-consultar-carta');

if (formConsultarCarta) {

    const formularioConsulta = document.getElementById('formulario-consulta');
    const botaoConsultar = document.getElementById('consultar-carta');
    const botaoBuscar = document.getElementById('buscar-resposta');
    const botaoFechar = document.getElementById('cancelar-consulta');
    const statusConsulta = document.getElementById('consulta-status');
    const resultadoConsulta = document.getElementById('resultado-consulta');

    let tokenConsulta = '';
    let widgetConsulta = null;
    let consultaEmAndamento = false;

    function atualizarBotaoConsulta() {
        botaoBuscar.disabled = !tokenConsulta || consultaEmAndamento;
    }

    function iniciarTurnstileConsulta() {

        if (!window.turnstile || widgetConsulta !== null) return;

        widgetConsulta = turnstile.render('#turnstile-consulta', {
            sitekey: '0x4AAAAAAGjQGScER8fI-Htk',
            theme: 'dark',
            action: 'consultar',

            callback: (token) => {
                tokenConsulta = token;
                atualizarBotaoConsulta();
            },

            'expired-callback': () => {
                tokenConsulta = '';
                atualizarBotaoConsulta();
            },

            'error-callback': () => {
                tokenConsulta = '';
                atualizarBotaoConsulta();
                statusConsulta.textContent =
                    'Não foi possível concluir a verificação de segurança.';
            }
        });

    }

    botaoConsultar.disabled = false;
    botaoConsultar.setAttribute('aria-expanded', 'false');
    botaoConsultar.setAttribute('aria-controls', 'formulario-consulta');

    botaoConsultar.addEventListener('click', () => {

        formularioConsulta.hidden = false;
        botaoConsultar.setAttribute('aria-expanded', 'true');

        if (window.turnstile) {
            iniciarTurnstileConsulta();
        } else {
            statusConsulta.textContent =
                'A verificação ainda não está disponível. Tente novamente.';
        }

        formularioConsulta.scrollIntoView({
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                ? 'auto' : 'smooth',
            block: 'center'
        });

    });

    botaoFechar.addEventListener('click', () => {

        if (consultaEmAndamento) return;

        formularioConsulta.hidden = true;
        formConsultarCarta.reset();

        resultadoConsulta.replaceChildren();
        resultadoConsulta.hidden = true;
        statusConsulta.textContent = '';

        tokenConsulta = '';
        atualizarBotaoConsulta();

        if (widgetConsulta !== null) {
            turnstile.remove(widgetConsulta);
            widgetConsulta = null;
        }

        botaoConsultar.setAttribute('aria-expanded', 'false');
        botaoConsultar.focus();

    });

    formConsultarCarta.addEventListener('submit', async (event) => {

        event.preventDefault();

        if (!tokenConsulta || consultaEmAndamento) return;

        const codigo = document.getElementById('codigo-consulta')
            .value.trim().toLowerCase();

        if (!/^[0-9a-f]{64}$/.test(codigo)) {
            statusConsulta.textContent = 'Confira seu código secreto.';
            return;
        }

        consultaEmAndamento = true;
        atualizarBotaoConsulta();
        botaoFechar.disabled = true;

        resultadoConsulta.replaceChildren();
        resultadoConsulta.hidden = true;

        statusConsulta.textContent = 'Procurando sua correspondência...';

        try {

            const resposta = await fetch(
                'https://yjkeuumbgetioslvfkgm.supabase.co/functions/v1/correspondencias',
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        acao: 'consultar',
                        token: tokenConsulta,
                        codigo: codigo
                    })
                }
            );

            const dados = await resposta.json();

            if (!resposta.ok || !dados.sucesso || !dados.carta) {
                throw new Error(dados.erro || 'Correspondência não encontrada.');
            }

            const carta = dados.carta;

            const titulo = document.createElement('h3');
            titulo.textContent = 'Sua correspondência';

            const mensagem = document.createElement('p');
            mensagem.textContent = carta.mensagem;
            mensagem.style.whiteSpace = 'pre-wrap';
            mensagem.style.overflowWrap = 'anywhere';

            const separador = document.createElement('hr');

            const tituloResposta = document.createElement('h3');
            tituloResposta.textContent = 'Do outro lado da porta';

            const textoResposta = document.createElement('p');
            textoResposta.textContent = carta.resposta ||
                'Sua carta ainda aguarda uma resposta. Volte em outro momento.';

            textoResposta.style.whiteSpace = 'pre-wrap';
            textoResposta.style.overflowWrap = 'anywhere';

            resultadoConsulta.append(
                titulo,
                mensagem,
                separador,
                tituloResposta,
                textoResposta
            );

            resultadoConsulta.hidden = false;
            statusConsulta.textContent = '✦ Correspondência encontrada.';

            formConsultarCarta.reset();

        } catch (erro) {

            statusConsulta.textContent =
                erro.message || 'Não foi possível consultar a correspondência.';

        } finally {

            tokenConsulta = '';
            consultaEmAndamento = false;
            botaoFechar.disabled = false;
            atualizarBotaoConsulta();

            if (widgetConsulta !== null) {
                turnstile.reset(widgetConsulta);
            }

        }

    });

}
// PUBLICAÇÕES DO ATELIÊ

async function carregarPublicacoesPublicas() {
    const lista = document.getElementById("publicacoes-publicas");
    const mensagem = document.getElementById("mensagem-publicacoes");

    if (!lista || !mensagem) return;

    try {
        const { data, error } = await supabaseClient
            .from("publicacoes")
            .select("titulo, slug, resumo, conteudo, publicado_em")
            .eq("status", "publicado")
            .lte("publicado_em", new Date().toISOString())
            .order("publicado_em", { ascending: false });

        if (error) throw error;

        lista.replaceChildren();

        if (!data.length) {
            mensagem.textContent =
                "Algumas histórias ainda estão sendo escritas...";
            return;
        }

        mensagem.textContent = "";

        for (const publicacao of data) {
            const artigo = document.createElement("article");
            artigo.className = "card-publicacao";
            artigo.id = publicacao.slug;

            const titulo = document.createElement("h3");
            titulo.textContent = publicacao.titulo;

            const dataTexto = document.createElement("time");
            dataTexto.dateTime = publicacao.publicado_em;
            dataTexto.textContent = new Date(
                publicacao.publicado_em
            ).toLocaleDateString("pt-BR");

            const resumo = document.createElement("p");
            resumo.textContent = publicacao.resumo || "";

            const detalhes = document.createElement("details");

            const abrir = document.createElement("summary");
            abrir.textContent = "Continuar lendo";

            const conteudo = document.createElement("div");
            conteudo.className = "conteudo-publicacao";
            conteudo.textContent = publicacao.conteudo;

            detalhes.append(abrir, conteudo);
            artigo.append(titulo, dataTexto, resumo, detalhes);
            lista.appendChild(artigo);
        }

    } catch (erro) {
        console.error("Erro ao carregar publicações:", erro);
        mensagem.textContent =
            "Não foi possível carregar as histórias.";
    }
}

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        carregarPublicacoesPublicas
    );
} else {
    carregarPublicacoesPublicas();
}