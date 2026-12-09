// Visões derivadas (funções puras): em que pergunta cada membro está, respostas que os líderes
// enviaram, respostas dos membros nas perguntas de alternativas e de resposta livre, resposta final
// de cada etapa e pontos. Jogador e líder usam exatamente as mesmas regras.
//
// Pontos das perguntas:
// - Alternativas: o líder envia a resposta com a alternativa certa (lib/<etapa>, "r:<pergunta>": { texto, c }).
//   Quem escolheu a certa ganha os pontos, e o próprio aparelho do membro guarda o acerto em priv
//   ("ac:<rodada>:<pergunta>": { v, e }); assim os pontos continuam depois de uma nova rodada.
// - Resposta livre: o líder marca quem acertou em lider/<pid>/<etapa> ("m:<rodada>:<pergunta>": { ok, v }).
// A resposta do membro fica em resp/<pid>/<etapa> ("a:<pergunta>": { o } ou { t }); vale a da rodada atual.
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
/** Identifica a rodada atual nas chaves de acertos e marcas. */
export const chaveRodada = (z: Zeramentos): string => inicioRodada(z).toString(36);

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
  /** alternativa certa (perguntas de alternativas) */
  c?: number;
}

export function respostasLiberadas(docs: Iterable<Doc | undefined>, z: Zeramentos): Map<string, Liberada> {
  const ini = inicioRodada(z);
  const out = new Map<string, Liberada>();
  for (const doc of docs) {
    for (const i of comPrefixo<{ texto?: unknown; c?: unknown }>(doc, "r:")) {
      if (i.t < ini) continue;
      const texto = typeof i.valor.texto === "string" ? i.valor.texto : "";
      const c = typeof i.valor.c === "number" && Number.isInteger(i.valor.c) && i.valor.c >= 0 && i.valor.c < 6 ? i.valor.c : undefined;
      if (!texto.trim() && c === undefined) continue;
      out.set(i.id, c === undefined ? { texto, t: i.t } : { texto, t: i.t, c });
    }
  }
  return out;
}

/**
 * "Passar todos": o líder manda quem está numa pergunta ir para a próxima (lib/<etapa>, "p:<pergunta>").
 * Devolve, por pergunta, quando o líder apertou pela última vez nesta rodada.
 */
export function passagens(docs: Iterable<Doc | undefined>, z: Zeramentos): Map<string, number> {
  const ini = inicioRodada(z);
  const out = new Map<string, number>();
  for (const doc of docs) for (const i of comPrefixo<unknown>(doc, "p:")) if (i.t >= ini && i.valor) out.set(i.id, i.t);
  return out;
}

/** Segundos que o celular espera, depois que a resposta chega, para passar sozinho (0 = não passa). */
export const OPCOES_AVANCO = [0, 10, 20, 30, 60] as const;
export const AVANCO_PADRAO = 20;
export function tempoAvanco(cfg: Doc | undefined): number {
  const v = valor<unknown>(cfg, "avanco");
  return typeof v === "number" && (OPCOES_AVANCO as readonly number[]).includes(v) ? v : AVANCO_PADRAO;
}

// ---------------------------------------------------------------------------
// Respostas dos membros (alternativas e resposta livre)

export const MAX_RESPOSTA_MEMBRO = 600;

export interface RespostaMembro {
  /** alternativa escolhida */
  o?: number;
  /** texto da resposta livre */
  t?: string;
  quando: number;
}

/** Respostas do membro nesta rodada, por pergunta (documentos resp/<pid>/<etapa>). */
export function respostasDaRodada(resp: Map<string, Doc> | undefined, z: Zeramentos): Map<string, RespostaMembro> {
  const ini = inicioRodada(z);
  const out = new Map<string, RespostaMembro>();
  if (!resp) return out;
  for (const doc of resp.values()) {
    for (const i of comPrefixo<{ o?: unknown; t?: unknown }>(doc, "a:")) {
      if (i.t < ini) continue;
      const o = typeof i.valor.o === "number" && Number.isInteger(i.valor.o) && i.valor.o >= 0 && i.valor.o < 6 ? i.valor.o : undefined;
      const t = typeof i.valor.t === "string" && i.valor.t.trim() ? i.valor.t.slice(0, MAX_RESPOSTA_MEMBRO) : undefined;
      if (o === undefined && t === undefined) continue;
      const atual = out.get(i.id);
      if (!atual || i.t > atual.quando) out.set(i.id, { ...(o !== undefined ? { o } : {}), ...(t !== undefined ? { t } : {}), quando: i.t });
    }
  }
  return out;
}

/** O que o líder marcou nas respostas livres do membro nesta rodada (true = acertou). */
export function marcasDaRodada(lresp: Map<string, Doc> | undefined, z: Zeramentos): Map<string, boolean> {
  const out = new Map<string, boolean>();
  if (!lresp) return out;
  const prefixo = `m:${chaveRodada(z)}:`;
  for (const doc of lresp.values())
    for (const i of comPrefixo<{ ok?: unknown }>(doc, prefixo)) if (typeof i.valor.ok === "boolean") out.set(i.id, i.valor.ok);
  return out;
}

const pontosValidos = (v: unknown): number =>
  typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(1000, Math.round(v))) : 0;

/** Pontos das perguntas (alternativas acertadas e respostas livres marcadas), desde o último zeramento de pontos. */
export function pontosDasPerguntas(priv: Doc | undefined, lresp: Map<string, Doc> | undefined, z: Zeramentos): number {
  const desde = z.xp ?? 0;
  let n = 0;
  for (const i of comPrefixo<{ v?: unknown }>(priv, "ac:")) if (i.t >= desde) n += pontosValidos(i.valor.v);
  if (lresp)
    for (const doc of lresp.values())
      for (const i of comPrefixo<{ ok?: unknown; v?: unknown }>(doc, "m:")) if (i.t >= desde && i.valor.ok === true) n += pontosValidos(i.valor.v);
  return n;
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
  /** respostas do membro, por etapa */
  resp?: Map<string, Doc>;
  /** marcas e respostas dos líderes para o membro, por etapa */
  lresp?: Map<string, Doc>;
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
  /** respostas do membro nesta rodada (alternativas e resposta livre), por pergunta */
  respostas: Map<string, RespostaMembro>;
  /** o que o líder marcou nas respostas livres desta rodada (true = acertou) */
  marcas: Map<string, boolean>;
  /** pontos que vieram das perguntas (já somados em "pontos") */
  acertos: number;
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
  const acertos = pontosDasPerguntas(d.priv, d.lresp, z);
  const pontos = [...contadas.values()].reduce((n, f) => n + f.pontos, 0) + acertos;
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
  for (const doc of [d.perfil, d.priv, ...(d.resp?.values() ?? [])]) {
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
    respostas: respostasDaRodada(d.resp, z),
    marcas: marcasDaRodada(d.lresp, z),
    acertos,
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
