// Visões derivadas (funções puras): em que pergunta cada membro está, respostas que os líderes
// enviaram, resposta final de cada etapa e pontos. Jogador e líder usam exatamente as mesmas regras.
import type { Conteudo, EtapaC, Pergunta, PontoC } from "./conteudo.ts";
import { comPrefixo, valor, type Doc, type Entrada } from "./doc.ts";
import { resultadoValido, type Resultado } from "./pontos.ts";

export interface Zeramentos {
  /** escolhas de etapa */
  votos?: number;
  /** começo da rodada atual: posições e respostas enviadas antes disso não valem mais */
  respostas?: number;
  /** pontos */
  xp?: number;
}

export const zeramentos = (cfg: Doc | undefined): Zeramentos => valor<Zeramentos>(cfg, "reset") ?? {};
export const inicioRodada = (z: Zeramentos): number => z.respostas ?? 0;

// ---------------------------------------------------------------------------
// Perguntas da etapa, em ordem

export interface PassoEtapa {
  pergunta: Pergunta;
  ponto: PontoC;
  indice: number;
}

export function passosDaEtapa(e: EtapaC): PassoEtapa[] {
  const out: PassoEtapa[] = [];
  for (const p of e.pontos) for (const q of p.perguntas) out.push({ pergunta: q, ponto: p, indice: out.length });
  return out;
}

// ---------------------------------------------------------------------------
// Respostas enviadas pelos líderes (valem só na rodada atual)

export interface Liberada {
  texto: string;
  t: number;
}

export function respostasLiberadas(docs: Iterable<Doc>, z: Zeramentos): Map<string, Liberada> {
  const ini = inicioRodada(z);
  const out = new Map<string, Liberada>();
  for (const doc of docs) {
    for (const i of comPrefixo<{ texto?: unknown }>(doc, "r:")) {
      if (i.t < ini || typeof i.valor.texto !== "string" || !i.valor.texto.trim()) continue;
      out.set(i.id, { texto: i.valor.texto, t: i.t });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Membro

export interface PerfilPublico {
  nome: string;
  cor: string;
  criadoEm: number;
}

export interface DocsDoMembro {
  perfil?: Doc;
  priv?: Doc;
}

export interface RespostaFinal {
  id: string;
  etapaId: string;
  resultado: Resultado;
  pontos: number;
  rodada: number;
  t: number;
}

export interface Posicao {
  etapaId: string;
  /** 0 … total-1 = perguntas; total = pergunta final */
  indice: number;
  total: number;
  perguntaId: string | null;
  pontoId: string | null;
  /** está na pergunta final (ou já respondeu) */
  final: boolean;
  /** respondeu a pergunta final nesta rodada */
  concluida: boolean;
  t: number;
}

export type Status = "escolhendo" | "esperando" | "liberada" | "final" | "terminou";

export interface VisaoMembro {
  pid: string;
  nome: string;
  cor: string;
  criadoEm: number;
  etapaId: string | null;
  etapaDesde?: number;
  posicao: Posicao | null;
  /** respostas finais (desde o último zeramento de pontos), da mais nova para a mais antiga */
  finais: RespostaFinal[];
  /** resposta final da etapa atual nesta rodada (só o próprio jogador e os líderes veem) */
  finalDaRodada?: RespostaFinal;
  pontos: number;
  ultimaAtividade: number;
}

interface PosDoc {
  e?: unknown;
  q?: unknown;
  f?: unknown;
  ok?: unknown;
}

interface FinDoc {
  e?: unknown;
  r?: unknown;
  v?: unknown;
  rod?: unknown;
}

function etapaDe(e: Entrada | undefined): { id: string; t: number } | null {
  if (!e || !e[2] || typeof e[2] !== "object") return null;
  const id = (e[2] as { id?: unknown }).id;
  return typeof id === "string" ? { id, t: e[0] } : null;
}

/** Etapa que o jogador escolheu (se ainda existe e não foi zerada). */
export function etapaEscolhida(perfil: Doc | undefined, z: Zeramentos, conteudo: Conteudo): { id: string; t: number } | null {
  const e = etapaDe(perfil?.etapa);
  if (!e || (z.votos && e.t < z.votos) || !conteudo.etapa.has(e.id)) return null;
  return e;
}

export function montarVisao(pid: string, d: DocsDoMembro, cfg: Doc | undefined, conteudo: Conteudo): VisaoMembro {
  const z = zeramentos(cfg);
  const ini = inicioRodada(z);
  const perfil = valor<PerfilPublico>(d.perfil, "p");
  const escolha = etapaEscolhida(d.perfil, z, conteudo);
  const etapa = escolha ? conteudo.etapa.get(escolha.id) : undefined;

  // Respostas finais e pontos
  const todas: RespostaFinal[] = comPrefixo<FinDoc>(d.priv, "fin:")
    .filter((i) => typeof i.valor.e === "string" && resultadoValido(i.valor.r))
    .map((i) => ({
      id: i.id,
      etapaId: i.valor.e as string,
      resultado: i.valor.r as Resultado,
      pontos: typeof i.valor.v === "number" && Number.isFinite(i.valor.v) ? Math.max(0, Math.min(1000, Math.round(i.valor.v))) : 0,
      rodada: typeof i.valor.rod === "number" ? i.valor.rod : 0,
      t: i.t,
    }))
    .sort((a, b) => b.t - a.t);
  const contadas = new Map<string, RespostaFinal>();
  for (const f of [...todas].reverse()) {
    if (z.xp && f.t < z.xp) continue;
    const k = `${f.rodada}|${f.etapaId}`;
    if (!contadas.has(k)) contadas.set(k, f);
  }
  const pontos = [...contadas.values()].reduce((n, f) => n + f.pontos, 0);
  const finais = todas.filter((f) => !z.xp || f.t >= z.xp);
  const finalDaRodada = etapa ? todas.find((f) => f.etapaId === etapa.id && f.t >= ini) : undefined;

  // Posição na etapa
  let posicao: Posicao | null = null;
  if (etapa && escolha) {
    const passos = passosDaEtapa(etapa);
    const total = passos.length;
    const e = d.perfil?.pos;
    const pos = e && e[2] && typeof e[2] === "object" ? (e[2] as PosDoc) : null;
    const valida = !!pos && !!e && e[0] >= ini && e[0] >= escolha.t && pos.e === etapa.id;
    let indice = 0;
    let concluida = !!finalDaRodada;
    if (valida && pos) {
      if (pos.f) indice = total;
      else {
        const i = passos.findIndex((p) => p.pergunta.id === pos.q);
        indice = i >= 0 ? i : 0;
      }
      if (pos.ok) concluida = true;
    }
    if (concluida) indice = total;
    const passo = passos[indice];
    posicao = {
      etapaId: etapa.id,
      indice,
      total,
      perguntaId: passo?.pergunta.id ?? null,
      pontoId: passo?.ponto.id ?? null,
      final: indice >= total,
      concluida,
      t: valida && e ? e[0] : escolha.t,
    };
  }

  let ultimaAtividade = perfil?.criadoEm ?? 0;
  for (const doc of [d.perfil, d.priv]) {
    if (!doc) continue;
    for (const k of Object.keys(doc)) if (k !== "visto" && doc[k][0] > ultimaAtividade) ultimaAtividade = doc[k][0];
  }

  return {
    pid,
    nome: perfil?.nome ?? "Jogador",
    cor: perfil?.cor ?? "#00E067",
    criadoEm: perfil?.criadoEm ?? 0,
    etapaId: etapa?.id ?? null,
    etapaDesde: escolha?.t,
    posicao,
    finais,
    finalDaRodada,
    pontos,
    ultimaAtividade,
  };
}

/** Situação do membro na rodada, para o painel do líder. */
export function statusDe(v: VisaoMembro, liberadas: Map<string, Liberada>): Status {
  const p = v.posicao;
  if (!v.etapaId || !p) return "escolhendo";
  if (p.concluida) return "terminou";
  if (p.final) return "final";
  return p.perguntaId && liberadas.has(p.perguntaId) ? "liberada" : "esperando";
}

export const ROTULO_STATUS: Record<Status, string> = {
  escolhendo: "Escolhendo a etapa",
  esperando: "Esperando a resposta",
  liberada: "Viu a resposta",
  final: "Na pergunta final",
  terminou: "Terminou a etapa",
};
