// Ações do jogador e do líder. Tudo vira escrita em documentos próprios (cifrados e assinados).
// As regras anti-farm ficam aqui: cada XP tem um id fixo ("uma vez por pergunta" etc.).
import { etapaSeguinte, montarConteudo, type Conteudo, type Etapa, type Pergunta, type Ponto } from "./conteudo.ts";
import { idAleatorio } from "./crypto.ts";
import { agora, comPrefixo, valor, type Doc } from "./doc.ts";
import type { Motor } from "./motor.ts";
import { etapaEfetiva, zeramentos, type Zeramentos } from "./visao.ts";
import { configXp, diaLocal, xpDoResultado, type ConfigXp, type Resultado } from "./xp.ts";

export const MAX_RESPOSTA = 1500;
export const MAX_RESPOSTA_LIDER = 1000;

interface Contexto {
  pid: string;
  priv: Doc | undefined;
  cfg: Doc | undefined;
  c: ConfigXp;
  z: Zeramentos;
  conteudo: Conteudo;
}

function contexto(m: Motor): Contexto {
  if (!m.eu) throw new Error("Sem jogador neste aparelho");
  const cfg = m.doc(m.t.cfg);
  return {
    pid: m.eu.pid,
    priv: m.doc(m.t.priv(m.eu.pid)),
    cfg,
    c: configXp(valor(cfg, "xp")),
    z: zeramentos(cfg),
    conteudo: montarConteudo(m.doc(m.t.cont)),
  };
}

const vivo = (doc: Doc | undefined, chave: string, desde?: number) => {
  const e = doc?.[chave];
  return !!e && e[2] !== null && e[2] !== undefined && (!desde || e[0] >= desde);
};

function registrarDia(vp: Record<string, unknown>, priv: Doc | undefined) {
  const hoje = diaLocal();
  const chave = `dias:${hoje.slice(0, 7)}`;
  const dia = Number(hoje.slice(8));
  const lista = valor<number[]>(priv, chave) ?? [];
  if (!lista.includes(dia)) vp[chave] = [...lista, dia].sort((a, b) => a - b);
}

export interface ResultadoAcao {
  xp: number;
  missaoConcluida?: boolean;
  pontoId?: string;
  pedidoCriado?: boolean;
  temSeguinte?: boolean;
}

export function votar(m: Motor, etapaId: string): ResultadoAcao {
  const k = contexto(m);
  const vp: Record<string, unknown> = { [`voto:${idAleatorio()}`]: { etapaId } };
  let xp = 0;
  if (!vivo(k.priv, "xp:inicio", k.z.xp)) {
    vp["xp:inicio"] = { a: "inicio", v: k.c.inicio };
    xp += k.c.inicio;
  }
  registrarDia(vp, k.priv);
  m.escrever(m.t.perfil(k.pid), { etapa: { id: etapaId } });
  m.escrever(m.t.priv(k.pid), vp);
  return { xp };
}

/** "Refleti sobre isso" (com resposta escrita opcional). Também serve para editar depois. */
export function refletir(m: Motor, perguntaId: string, texto: string): ResultadoAcao {
  const k = contexto(m);
  const ponto = k.conteudo.pontoDaPergunta.get(perguntaId);
  const etapa = ponto ? k.conteudo.etapaDoPonto.get(ponto.id) : undefined;
  if (!ponto || !etapa) throw new Error("Pergunta não encontrada");
  const topicoResp = m.t.resp(k.pid, etapa.id);
  const respDoc = m.doc(topicoResp);
  const chave = `r:${perguntaId}`;
  const anterior = vivo(respDoc, chave, k.z.respostas) ? valor<{ criadoEm?: number }>(respDoc, chave) : undefined;
  const limpo = texto.trim().slice(0, MAX_RESPOSTA);
  m.escrever(topicoResp, { [chave]: { refletiu: true, texto: limpo, criadoEm: anterior?.criadoEm ?? Date.now() } });

  const vp: Record<string, unknown> = {};
  let xp = 0;
  if (!vivo(k.priv, `xp:ref:${perguntaId}`, k.z.xp)) {
    vp[`xp:ref:${perguntaId}`] = { a: "ref", v: k.c.refletiu, r: perguntaId };
    xp += k.c.refletiu;
  }
  if (limpo.length >= k.c.respostaMin && !vivo(k.priv, `xp:txt:${perguntaId}`, k.z.xp)) {
    vp[`xp:txt:${perguntaId}`] = { a: "txt", v: k.c.resposta, r: perguntaId };
    xp += k.c.resposta;
  }
  const respDepois = m.doc(topicoResp);
  const todas = ponto.perguntas.every((q) => {
    const e = respDepois?.[`r:${q.id}`];
    return !!e && e[2] !== null && (!k.z.respostas || e[0] >= k.z.respostas);
  });
  let missaoConcluida = false;
  if (todas && !vivo(k.priv, `mis:${ponto.id}`, k.z.respostas)) {
    vp[`mis:${ponto.id}`] = true;
    missaoConcluida = true;
    if (!vivo(k.priv, `xp:mis:${ponto.id}`, k.z.xp)) {
      vp[`xp:mis:${ponto.id}`] = { a: "mis", v: k.c.missao, r: ponto.id };
      xp += k.c.missao;
    }
  }
  registrarDia(vp, k.priv);
  if (Object.keys(vp).length) m.escrever(m.t.priv(k.pid), vp);
  return { xp, missaoConcluida, pontoId: ponto.id };
}

export function responderTermometro(m: Motor, etapaId: string, r: Resultado): ResultadoAcao {
  const k = contexto(m);
  const id = idAleatorio();
  const vp: Record<string, unknown> = { [`term:${id}`]: { etapaId, r } };
  const pago = comPrefixo<{ v?: number }>(k.priv, `xp:term:${etapaId}:`)
    .filter((i) => !k.z.xp || i.t >= k.z.xp)
    .reduce((n, i) => n + (typeof i.valor.v === "number" ? i.valor.v : 0), 0);
  const ganho = Math.max(0, xpDoResultado(r, k.c) - pago);
  if (ganho > 0) vp[`xp:term:${etapaId}:${id}`] = { a: "term", v: ganho, r: etapaId };
  const seguinte = etapaSeguinte(k.conteudo, etapaId);
  let pedidoCriado = false;
  if (r === "sim_80" && seguinte) {
    const atual = etapaEfetiva(k.pid, m.doc(m.t.perfil(k.pid)), m.doc(m.t.aprov), k.z, k.conteudo);
    const lider = m.doc(m.t.lider(k.pid));
    const pendente = comPrefixo<{ etapaId?: string }>(k.priv, "ped:").some(
      (i) => i.valor.etapaId === etapaId && (!k.z.respostas || i.t >= k.z.respostas) && !vivo(lider, `d:${i.id}`),
    );
    if (atual?.id === etapaId && !pendente) {
      vp[`ped:${id}`] = { etapaId };
      pedidoCriado = true;
    }
  }
  registrarDia(vp, k.priv);
  m.escrever(m.t.priv(k.pid), vp);
  return { xp: ganho, pedidoCriado, temSeguinte: !!seguinte };
}

export function lerRespostaLider(m: Motor, perguntaId: string, tResposta = 0): ResultadoAcao {
  const k = contexto(m);
  const vp: Record<string, unknown> = { [`lida:r:${perguntaId}`]: Math.max(agora(), tResposta) };
  let xp = 0;
  if (!vivo(k.priv, `xp:leu:${perguntaId}`, k.z.xp)) {
    vp[`xp:leu:${perguntaId}`] = { a: "leu", v: k.c.leu, r: perguntaId };
    xp += k.c.leu;
  }
  registrarDia(vp, k.priv);
  m.escrever(m.t.priv(k.pid), vp);
  return { xp };
}

export function marcarLidas(m: Motor, itens: Array<{ id: string; t: number }>): void {
  if (!m.eu || !itens.length) return;
  const vp: Record<string, unknown> = {};
  const momento = agora();
  for (const i of itens) vp[`lida:${i.id}`] = Math.max(momento, i.t);
  m.escrever(m.t.priv(m.eu.pid), vp);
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

export function responderMembro(m: Motor, pid: string, perguntaId: string, texto: string): void {
  const conteudo = montarConteudo(m.doc(m.t.cont));
  const ponto = conteudo.pontoDaPergunta.get(perguntaId);
  const etapa = ponto ? conteudo.etapaDoPonto.get(ponto.id) : undefined;
  if (!etapa) throw new Error("Pergunta não encontrada");
  const limpo = texto.trim().slice(0, MAX_RESPOSTA_LIDER);
  m.escrever(m.t.lresp(pid, etapa.id), { [`r:${perguntaId}`]: limpo ? { texto: limpo } : null });
}

export function decidirAvanco(
  m: Motor,
  pid: string,
  pedidoId: string,
  etapaId: string,
  status: "aprovado" | "ainda_nao",
  mensagem: string,
): void {
  const conteudo = montarConteudo(m.doc(m.t.cont));
  const c = configXp(valor(m.doc(m.t.cfg), "xp"));
  const para = status === "aprovado" ? etapaSeguinte(conteudo, etapaId)?.id : undefined;
  const msg = mensagem.trim().slice(0, 600) || undefined;
  const vl: Record<string, unknown> = { [`d:${pedidoId}`]: { status, mensagem: msg, para } };
  if (status === "aprovado" && para) {
    vl[`g:av-${pedidoId}`] = { a: "avanco", v: c.avanco, etapa: para };
    m.escrever(m.t.aprov, { [`av:${pid}`]: { para, de: etapaId, pedido: pedidoId } });
  }
  m.escrever(m.t.lider(pid), vl);
}

export function darBonus(m: Motor, pid: string, valorXp: number, motivo: string): void {
  const c = configXp(valor(m.doc(m.t.cfg), "xp"));
  const v = Math.round(Math.min(Math.max(valorXp, c.bonusMin), c.bonusMax));
  m.escrever(m.t.lider(pid), { [`g:${idAleatorio()}`]: { a: "bonus", v, m: motivo.trim().slice(0, 200) } });
}

export function salvarGabarito(m: Motor, perguntaId: string, texto: string): void {
  const conteudo = montarConteudo(m.doc(m.t.cont));
  const ponto = conteudo.pontoDaPergunta.get(perguntaId);
  const etapa = ponto ? conteudo.etapaDoPonto.get(ponto.id) : undefined;
  if (!etapa) return;
  const limpo = texto.trim().slice(0, MAX_RESPOSTA);
  m.escrever(m.t.gab(etapa.id), { [`g:${perguntaId}`]: limpo || null });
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

export function salvarConfigXp(m: Motor, c: ConfigXp): void {
  m.escrever(m.t.cfg, { xp: configXp(c) });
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
