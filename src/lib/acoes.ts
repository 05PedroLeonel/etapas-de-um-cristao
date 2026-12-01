// Ações do jogador e do líder. Tudo vira escrita em documentos próprios (cifrados e assinados).
import { montarConteudo, type Etapa, type Pergunta, type Ponto } from "./conteudo.ts";
import { idAleatorio } from "./crypto.ts";
import { agora, comPrefixo, valor } from "./doc.ts";
import type { Motor } from "./motor.ts";
import { configPontos, lerConfigPontos, pontosDo, type ConfigPontos, type Resultado } from "./pontos.ts";
import { inicioRodada, passosDaEtapa, zeramentos, type Zeramentos } from "./visao.ts";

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

/** Envia a resposta de uma pergunta: aparece na hora para quem está nela (texto vazio = recolher). */
export function enviarResposta(m: Motor, perguntaId: string, texto: string): void {
  const etapa = etapaDaPergunta(m, perguntaId);
  if (!etapa) throw new Error("Pergunta não encontrada");
  const limpo = texto.trim().slice(0, MAX_RESPOSTA_LIDER);
  m.escrever(m.t.lib(etapa.id), { [`r:${perguntaId}`]: limpo ? { texto: limpo } : null });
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
