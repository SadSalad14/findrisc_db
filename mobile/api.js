import AsyncStorage from '@react-native-async-storage/async-storage';

// Endereço do servidor (Render). Se o serviço mudar de endereço, basta trocar aqui.
const URL_BASE = 'https://SEU-SERVICO.onrender.com'; // substitua pelo endereço do seu servidor no Render
const CHAVE_SESSAO = 'sessao';

let sessao = null; // { token, usuario }
let aoExpirar = () => {};

export const definirAoExpirar = (funcao) => {
  aoExpirar = funcao;
};
export const usuarioAtual = () => (sessao ? sessao.usuario : null);

export async function restaurarSessao() {
  try {
    const bruto = await AsyncStorage.getItem(CHAVE_SESSAO);
    sessao = bruto ? JSON.parse(bruto) : null;
  } catch (e) {
    sessao = null;
  }
  return sessao;
}

async function guardarSessao(nova) {
  sessao = nova;
  try {
    if (nova) await AsyncStorage.setItem(CHAVE_SESSAO, JSON.stringify(nova));
    else await AsyncStorage.removeItem(CHAVE_SESSAO);
  } catch (e) {
    // sem armazenamento, a sessão vale só até fechar o app
  }
}

export async function sair() {
  await guardarSessao(null);
}

const erroApi = (mensagem, status) => {
  const e = new Error(mensagem);
  e.status = status;
  e.daApi = true;
  return e;
};

// O tempo limite é longo de propósito: no plano gratuito do Render, o primeiro pedido
// depois de um tempo parado pode levar cerca de um minuto para ser atendido.
async function pedir(metodo, caminho, corpo, { autenticado = true, tempoMs = 70000 } = {}) {
  const controle = new AbortController();
  const relogio = setTimeout(() => controle.abort(), tempoMs);
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (autenticado && sessao) headers.Authorization = `Bearer ${sessao.token}`;
    const resposta = await fetch(URL_BASE + caminho, {
      method: metodo,
      headers,
      body: corpo ? JSON.stringify(corpo) : undefined,
      signal: controle.signal,
    });
    let dados = null;
    try {
      dados = await resposta.json();
    } catch (e) {
      dados = null;
    }
    if (!resposta.ok) {
      if (resposta.status === 401 && autenticado) {
        await guardarSessao(null);
        aoExpirar();
      }
      throw erroApi((dados && dados.erro) || 'Algo deu errado. Tente de novo.', resposta.status);
    }
    return dados;
  } catch (e) {
    if (e && e.daApi) throw e;
    if (e && e.name === 'AbortError') {
      throw erroApi('O servidor demorou para responder. Tente de novo.', 0);
    }
    throw erroApi('Sem conexão com o servidor. Verifique sua internet.', 0);
  } finally {
    clearTimeout(relogio);
  }
}

// "Acorda" o servidor sem esperar resposta (chamado ao abrir o app e na tela de login).
export const acordarServidor = () => {
  fetch(`${URL_BASE}/saude`).catch(() => {});
};

export async function registrar(usuario, senha) {
  const d = await pedir('POST', '/registrar', { usuario, senha, consentimento: true }, { autenticado: false });
  await guardarSessao({ token: d.token, usuario: d.usuario });
}

export async function entrar(usuario, senha) {
  const d = await pedir('POST', '/entrar', { usuario, senha }, { autenticado: false });
  await guardarSessao({ token: d.token, usuario: d.usuario });
}

export const salvarAvaliacao = (payload) => pedir('POST', '/avaliacoes', payload);

export async function ultimaAvaliacao() {
  try {
    return await pedir('GET', '/avaliacoes/ultima');
  } catch (e) {
    if (e.status === 404) return null; // ainda não existe nenhuma avaliação
    throw e;
  }
}

export const estatisticas = () => pedir('GET', '/estatisticas');
export const excluirAvaliacao = (id) => pedir('DELETE', `/avaliacoes/${id}`);

export async function excluirConta() {
  await pedir('DELETE', '/conta');
  await guardarSessao(null);
}

export async function explicar({ score, fatores }) {
  const d = await pedir('POST', '/explicar', { score, fatores });
  return d.texto;
}