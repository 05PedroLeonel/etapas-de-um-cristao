// Ações do jogador e do líder. Tudo vira escrita em documentos próprios (cifrados e assinados).
import {
  conteudoInicial,
  montarConteudo,
  perguntasBase,
  pontosDaPergunta,
  respondeNoCelular,
  type Etapa,
  type Pergunta,
  type Ponto,
} from "./conteudo.ts";
import { idAleatorio } from "./crypto.ts";
import { agora, comPrefixo, valor } from "./doc.ts";
import type { Motor } from "./motor.ts";
import { configPontos, lerConfigPontos, pontosDo, type ConfigPontos, type Resultado } from "./pontos.ts";
import {
  chaveRodada,
  inicioRodada,
  MAX_RESPOSTA_MEMBRO,
  OPCOES_AVANCO,
  passosDaEtapa,
  respostasDaRodada,
  respostasLiberadas,
  zeramentos,
  type Zeramentos,
} from "./visao.ts";

export const MAX_RESPOSTA_LIDER = 1500;

function meuPid(m: Motor): string {
  if (!m.eu) throw new Error("Sem jogador neste aparelho");
  return m.eu.pid;
}

// ---------------------------------------------------------------------------
// Jogador

/** Escolhe a etapa em que acha que está e já vai para a primeira pergunta. */
export function escolherEtapa(m: Motor, etapaId: string): void {
  const pid = meuPid(m);
  const etapa = montarConteudo(m.doc(m.t.cont)).etapa.get(etapaId);
  if (!etapa) throw new Error("Etapa não encontrada");
  const primeira = passosDaEtapa(etapa)[0]?.pergunta.id;
  m.escrever(m.t.perfil(pid), {
    etapa: { id: etapaId },
    pos: primeira ? { e: etapaId, q: primeira } : { e: etapaId, f: 1 },
  });
}

/** Vai para uma pergunta da etapa (null = pergunta final). O líder vê na hora onde cada um está. */
export function irPara(m: Motor, etapaId: string, perguntaId: string | null): void {
  const pid = meuPid(m);
  m.escrever(m.t.perfil(pid), { pos: perguntaId ? { e: etapaId, q: perguntaId } : { e: etapaId, f: 1 } });
}

/** Pergunta final da etapa. Vale uma vez por rodada; a resposta só o jogador e os líderes leem. */
export function responderFinal(m: Motor, etapaId: string, r: Resultado): { pontos: number; repetida: boolean } {
  const pid = meuPid(m);
  const cfg = m.doc(m.t.cfg);
  const ini = inicioRodada(zeramentos(cfg));
  const ja = comPrefixo<{ e?: unknown }>(m.doc(m.t.priv(pid)), "fin:").some((i) => i.valor.e === etapaId && i.t >= ini);
  if (ja) return { pontos: 0, repetida: true };
  const v = pontosDo(r, configPontos(cfg));
  m.escrever(m.t.priv(pid), { [`fin:${idAleatorio()}`]: { e: etapaId, r, v, rod: ini } });
  m.escrever(m.t.perfil(pid), { pos: { e: etapaId, f: 1, ok: 1 } });
  return { pontos: v, repetida: false };
}

function ondeEsta(m: Motor, perguntaId: string) {
  const conteudo = montarConteudo(m.doc(m.t.cont));
  const pergunta = conteudo.pergunta.get(perguntaId);
  const etapa = pergunta ? conteudo.etapaDoPonto.get(pergunta.pontoId) : undefined;
  return { conteudo, pergunta, etapa };
}

/**
 * Responde uma pergunta de alternativas ({ o: índice }) ou de resposta livre ({ t: texto }).
 * Dá para trocar até o líder enviar a resposta; depois disso não muda mais (devolve false).
 */
export function responderPergunta(m: Motor, perguntaId: string, r: { o: number } | { t: string }): boolean {
  const pid = meuPid(m);
  const { pergunta: q, etapa } = ondeEsta(m, perguntaId);
  if (!q || !etapa || !respondeNoCelular(q)) return false;
  const z = zeramentos(m.doc(m.t.cfg));
  if (respostasLiberadas([m.doc(m.t.lib(etapa.id))], z).has(perguntaId)) return false;
  let valorResposta: { o: number } | { t: string };
  if ("o" in r) {
    if (q.tipo !== "alternativas" || !Number.isInteger(r.o) || r.o < 0 || r.o >= (q.opcoes?.length ?? 0)) return false;
    valorResposta = { o: r.o };
  } else {
    const t = r.t.trim().slice(0, MAX_RESPOSTA_MEMBRO);
    if (q.tipo !== "livre" || !t) return false;
    valorResposta = { t };
  }
  m.escrever(m.t.resp(pid, etapa.id), { [`a:${perguntaId}`]: valorResposta });
  return true;
}

/**
 * Guarda no próprio aparelho do membro os pontos das alternativas que ele acertou nesta rodada
 * (e tira, se o líder recolher a resposta ou trocar a alternativa certa). Chamado a cada mudança.
 */
export function registrarAcertos(m: Motor): void {
  if (!m.eu || m.papel !== "jogador") return;
  const pid = m.eu.pid;
  const cont = m.doc(m.t.cont);
  if (!cont) return;
  const conteudo = montarConteudo(cont);
  const z = zeramentos(m.doc(m.t.cfg));
  const prefixo = `ac:${chaveRodada(z)}:`;
  const atuais = new Map(comPrefixo<{ v?: unknown }>(m.doc(m.t.priv(pid)), prefixo).map((i) => [i.id, i.valor.v]));
  const mudar: Record<string, unknown> = {};
  for (const etapa of conteudo.etapas) {
    const lib = m.doc(m.t.lib(etapa.id));
    const liberadas = respostasLiberadas([lib], z);
    const minhas = respostasDaRodada(new Map([[etapa.id, m.doc(m.t.resp(pid, etapa.id)) ?? {}]]), z);
    for (const p of etapa.pontos) {
      for (const q of p.perguntas) {
        if (q.tipo !== "alternativas") continue;
        const rev = liberadas.get(q.id);
        const chave = `${prefixo}${q.id}`;
        const v = rev?.c !== undefined && minhas.get(q.id)?.o === rev.c ? pontosDaPergunta(q) : 0;
        if (v > 0 && atuais.get(q.id) !== v) mudar[chave] = { v, e: etapa.id };
        // Só tira os pontos quando o documento de respostas da etapa já chegou (e não tem a revelação).
        if (v === 0 && atuais.has(q.id) && (rev || lib)) mudar[chave] = null;
      }
    }
  }
  if (Object.keys(mudar).length) m.escrever(m.t.priv(pid), mudar);
}

/** Último acesso (no máximo uma escrita a cada 30 minutos). */
export function registrarVisita(m: Motor): void {
  if (!m.eu || m.papel !== "jogador") return;
  const perfil = m.doc(m.t.perfil(m.eu.pid));
  if (!perfil?.p) return;
  const ultimo = perfil.visto?.[0] ?? 0;
  if (Date.now() - ultimo > 30 * 60_000) m.escrever(m.t.perfil(m.eu.pid), { visto: Date.now() });
}

export function atualizarPerfil(m: Motor, nome: string, cor: string): void {
  if (!m.eu) return;
  const atual = valor<Record<string, unknown>>(m.doc(m.t.perfil(m.eu.pid)), "p");
  if (!atual) return;
  m.escrever(m.t.perfil(m.eu.pid), { p: { ...atual, nome, cor } });
}

// ---------------------------------------------------------------------------
// Líder

function etapaDaPergunta(m: Motor, perguntaId: string) {
  const conteudo = montarConteudo(m.doc(m.t.cont));
  const ponto = conteudo.pontoDaPergunta.get(perguntaId);
  return ponto ? conteudo.etapaDoPonto.get(ponto.id) : undefined;
}

/**
 * Envia a resposta de uma pergunta: aparece na hora para quem está nela. Nas perguntas de alternativas,
 * "certa" revela a alternativa certa e o site corrige. Texto vazio e sem alternativa = recolher.
 */
export function enviarResposta(m: Motor, perguntaId: string, texto: string, certa?: number): void {
  const etapa = etapaDaPergunta(m, perguntaId);
  if (!etapa) throw new Error("Pergunta não encontrada");
  const limpo = texto.trim().slice(0, MAX_RESPOSTA_LIDER);
  const c = typeof certa === "number" && Number.isInteger(certa) && certa >= 0 ? certa : undefined;
  m.escrever(m.t.lib(etapa.id), {
    [`r:${perguntaId}`]: limpo || c !== undefined ? { texto: limpo, ...(c !== undefined ? { c } : {}) } : null,
  });
}

/** Recolhe de uma vez as respostas enviadas destas perguntas (somem dos celulares; ninguém sai do lugar). */
export function recolherRespostas(m: Motor, perguntaIds: string[]): void {
  const porEtapa = new Map<string, Record<string, null>>();
  for (const id of perguntaIds) {
    const etapa = etapaDaPergunta(m, id);
    if (!etapa) continue;
    const r = porEtapa.get(etapa.id) ?? {};
    r[`r:${id}`] = null;
    porEtapa.set(etapa.id, r);
  }
  for (const [etapaId, r] of porEtapa) m.escrever(m.t.lib(etapaId), r);
}

/** "Passar todos": quem está nesta pergunta vai para a próxima (cada celular obedece na hora). */
export function passarTodos(m: Motor, perguntaId: string): void {
  const etapa = etapaDaPergunta(m, perguntaId);
  if (!etapa) throw new Error("Pergunta não encontrada");
  m.escrever(m.t.lib(etapa.id), { [`p:${perguntaId}`]: { n: idAleatorio() } });
}

/** Quantos segundos o celular espera, depois que a resposta chega, para passar sozinho (0 = não passa). */
export function salvarAvanco(m: Motor, segundos: number): void {
  if (!(OPCOES_AVANCO as readonly number[]).includes(segundos)) return;
  m.escrever(m.t.cfg, { avanco: segundos });
}

/** Guarda a alternativa certa de uma pergunta (só líderes veem). null = apagar. */
export function salvarCerta(m: Motor, perguntaId: string, certa: number | null): void {
  const etapa = etapaDaPergunta(m, perguntaId);
  if (!etapa) return;
  m.escrever(m.t.gab(etapa.id), { [`c:${perguntaId}`]: certa });
}

/** Resposta livre: marca se o membro acertou nesta rodada (null = desmarcar). */
export function marcarAcerto(m: Motor, pid: string, perguntaId: string, ok: boolean | null): void {
  const { pergunta: q, etapa } = ondeEsta(m, perguntaId);
  if (!q || !etapa) throw new Error("Pergunta não encontrada");
  const rodada = chaveRodada(zeramentos(m.doc(m.t.cfg)));
  m.escrever(m.t.lresp(pid, etapa.id), {
    [`m:${rodada}:${perguntaId}`]: ok === null ? null : { ok, v: ok ? pontosDaPergunta(q) : 0 },
  });
}

/**
 * Troca as etapas, partes e perguntas da sala pelas do projeto (conteúdo inicial). O que a sala
 * criou e não está no projeto sai. Respostas finais e pontos continuam.
 */
export function usarConteudoInicial(m: Motor): void {
  const base = conteudoInicial();
  const cont = m.doc(m.t.cont);
  const valores: Record<string, unknown> = { ...base };
  for (const k of Object.keys(cont ?? {}))
    if (/^(etapa|ponto|perg):/.test(k) && !(k in base) && valor<unknown>(cont, k) !== undefined) valores[k] = null;
  m.escrever(m.t.cont, valores);
  // As alternativas certas também ficam no gabarito da sala (só líderes leem).
  const porEtapa = new Map<string, Record<string, unknown>>();
  for (const [id, b] of perguntasBase()) {
    if (b.certa === undefined) continue;
    const r = porEtapa.get(b.etapaId) ?? {};
    r[`c:${id}`] = b.certa;
    porEtapa.set(b.etapaId, r);
  }
  for (const [etapaId, r] of porEtapa) m.escrever(m.t.gab(etapaId), r);
}

/** Guarda a resposta preparada (só líderes veem), sem enviar. */
export function salvarGabarito(m: Motor, perguntaId: string, texto: string): void {
  const etapa = etapaDaPergunta(m, perguntaId);
  if (!etapa) return;
  const limpo = texto.trim().slice(0, MAX_RESPOSTA_LIDER);
  m.escrever(m.t.gab(etapa.id), { [`g:${perguntaId}`]: limpo || null });
}

/** Nova rodada: todo mundo volta para a 1ª pergunta e as respostas enviadas somem. Pontos ficam. */
export function novaRodada(m: Motor): void {
  zerar(m, ["respostas"]);
}

export function salvarConfigPontos(m: Motor, c: ConfigPontos): void {
  m.escrever(m.t.cfg, { pontos: lerConfigPontos(c) });
}

export function salvarEtapa(m: Motor, e: Etapa): void {
  m.escrever(m.t.cont, { [`etapa:${e.id}`]: e });
}
export function salvarPonto(m: Motor, p: Ponto): void {
  m.escrever(m.t.cont, { [`ponto:${p.id}`]: p });
}
export function salvarPergunta(m: Motor, q: Pergunta): void {
  m.escrever(m.t.cont, { [`perg:${q.id}`]: q });
}
export function apagarConteudo(m: Motor, tipo: "etapa" | "ponto" | "perg", id: string): void {
  m.escrever(m.t.cont, { [`${tipo}:${id}`]: null });
}
/** Troca a ordem de dois itens irmãos. */
export function trocarOrdem(
  m: Motor,
  tipo: "etapa" | "ponto" | "perg",
  a: { id: string; ordem: number },
  b: { id: string; ordem: number },
): void {
  const cont = m.doc(m.t.cont);
  const va = valor<Record<string, unknown>>(cont, `${tipo}:${a.id}`);
  const vb = valor<Record<string, unknown>>(cont, `${tipo}:${b.id}`);
  if (!va || !vb) return;
  const oa = a.ordem === b.ordem ? b.ordem + 1 : b.ordem;
  m.escrever(m.t.cont, { [`${tipo}:${a.id}`]: { ...va, ordem: oa }, [`${tipo}:${b.id}`]: { ...vb, ordem: a.ordem } });
}

export function renomearCelula(m: Motor, nome: string): void {
  m.escrever(m.t.cfg, { nome: nome.trim().slice(0, 60) });
}

export function zerar(m: Motor, campos: Array<keyof Zeramentos>): void {
  const atual = zeramentos(m.doc(m.t.cfg));
  const momento = agora();
  const novo: Zeramentos = { ...atual };
  for (const c of campos) novo[c] = momento;
  m.escrever(m.t.cfg, { reset: novo });
}
