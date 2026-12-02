// Conteúdo das etapas: tipos, conteúdo inicial (seed) e montagem a partir do documento "cont".
//
// Perguntas têm três tipos, como na Célula da Visão:
// - reflexão: conversa em voz alta; o líder envia uma resposta para aparecer nos celulares;
// - alternativas: cada um escolhe no celular e o site corrige quando o líder envia a resposta;
// - resposta livre: cada um escreve no celular e o líder marca quem acertou.
// Perguntas sem tipo (salas antigas) são de reflexão.
import { comPrefixo, valor, type Doc } from "./doc.ts";
import { SEMENTE } from "./semente.ts";

export type TipoPergunta = "reflexao" | "alternativas" | "livre";
export const TIPOS_PERGUNTA: TipoPergunta[] = ["reflexao", "alternativas", "livre"];

export const ROTULOS_TIPO: Record<TipoPergunta, string> = {
  reflexao: "Reflexão",
  alternativas: "Alternativas",
  livre: "Resposta livre",
};

export const DICAS_TIPO: Record<TipoPergunta, string> = {
  reflexao: "Todo mundo responde em voz alta. Você envia uma resposta para aparecer nos celulares.",
  alternativas: "Cada um escolhe uma alternativa no celular. O site corrige quando você enviar a resposta.",
  livre: "Cada um escreve a resposta no celular. Você marca quem acertou.",
};

export const LIMITES_PERGUNTA = { texto: 400, opcao: 120, opcoes: 6, pontos: 1000 };
/** Pontos de cada acerto nas perguntas do conteúdo inicial (alternativas e resposta livre). */
export const PONTOS_PERGUNTA = 10;

export type IconeEtapa = "bussola" | "livro" | "vaso" | "bacia" | "tocha" | "arvore";

export interface Etapa {
  id: string;
  nome: string;
  objetivo: string;
  icone: IconeEtapa | string;
  cor: string;
  ordem: number;
}

export interface CardExtra {
  titulo: string;
  texto: string;
}

export interface Ponto {
  id: string;
  etapaId: string;
  palavra: string;
  descricao: string;
  versiculos: string[];
  icone: string;
  ordem: number;
  extra?: { titulo: string; cards: CardExtra[] } | null;
}

export interface Pergunta {
  id: string;
  pontoId: string;
  texto: string;
  ordem: number;
  /** sem tipo = reflexão (salas antigas) */
  tipo?: TipoPergunta;
  /** só nas perguntas de alternativas (de 2 a 6) */
  opcoes?: string[];
  /** pontos de quem acertar (alternativas e resposta livre) */
  pontos?: number;
}

export interface PontoC extends Ponto {
  perguntas: Pergunta[];
}
export interface EtapaC extends Etapa {
  numero: number;
  pontos: PontoC[];
}
export interface Conteudo {
  etapas: EtapaC[];
  etapa: Map<string, EtapaC>;
  ponto: Map<string, PontoC>;
  pergunta: Map<string, Pergunta>;
  /** etapa de cada ponto e de cada pergunta */
  etapaDoPonto: Map<string, EtapaC>;
  pontoDaPergunta: Map<string, PontoC>;
}

const porOrdem = <T extends { ordem: number; id: string }>(a: T, b: T) =>
  a.ordem - b.ordem || (a.id < b.id ? -1 : 1);

export function montarConteudo(cont: Doc | undefined): Conteudo {
  const etapas = comPrefixo<Etapa>(cont, "etapa:").map((i) => i.valor).filter(validaEtapa);
  const pontos = comPrefixo<Ponto>(cont, "ponto:").map((i) => i.valor).filter(validaPonto);
  const perguntas = comPrefixo<Pergunta>(cont, "perg:").map((i) => i.valor).filter(validaPergunta).map(normalizarPergunta);
  etapas.sort(porOrdem);
  const out: Conteudo = {
    etapas: [],
    etapa: new Map(),
    ponto: new Map(),
    pergunta: new Map(),
    etapaDoPonto: new Map(),
    pontoDaPergunta: new Map(),
  };
  etapas.forEach((e, i) => {
    const ec: EtapaC = { ...e, numero: i + 1, pontos: [] };
    out.etapas.push(ec);
    out.etapa.set(e.id, ec);
  });
  pontos.sort(porOrdem);
  for (const p of pontos) {
    const e = out.etapa.get(p.etapaId);
    if (!e) continue;
    const pc: PontoC = { ...p, versiculos: (p.versiculos ?? []).filter(Boolean), perguntas: [] };
    e.pontos.push(pc);
    out.ponto.set(p.id, pc);
    out.etapaDoPonto.set(p.id, e);
  }
  perguntas.sort(porOrdem);
  for (const q of perguntas) {
    const p = out.ponto.get(q.pontoId);
    if (!p) continue;
    p.perguntas.push(q);
    out.pergunta.set(q.id, q);
    out.pontoDaPergunta.set(q.id, p);
  }
  return out;
}

const texto = (x: unknown, max: number) => typeof x === "string" && x.length <= max;
function validaEtapa(e: Etapa): boolean {
  return !!e && texto(e.id, 40) && texto(e.nome, 60) && texto(e.objetivo, 600) && typeof e.ordem === "number";
}
function validaPonto(p: Ponto): boolean {
  return (
    !!p &&
    texto(p.id, 40) &&
    texto(p.etapaId, 40) &&
    texto(p.palavra, 40) &&
    texto(p.descricao, 1500) &&
    Array.isArray(p.versiculos) &&
    typeof p.ordem === "number"
  );
}
function validaPergunta(q: Pergunta): boolean {
  return !!q && texto(q.id, 60) && texto(q.pontoId, 40) && texto(q.texto, 400) && typeof q.ordem === "number";
}

/** Deixa a pergunta com tipo, alternativas e pontos válidos (o que vier estranho vira reflexão). */
export function normalizarPergunta(q: Pergunta): Pergunta {
  const base: Pergunta = { id: q.id, pontoId: q.pontoId, texto: q.texto, ordem: q.ordem };
  const pontos = (x: unknown) =>
    typeof x === "number" && Number.isFinite(x) ? Math.max(0, Math.min(LIMITES_PERGUNTA.pontos, Math.round(x))) : 0;
  if (q.tipo === "alternativas") {
    const opcoes = Array.isArray(q.opcoes)
      ? q.opcoes
          .filter((o): o is string => typeof o === "string")
          .map((o) => o.slice(0, LIMITES_PERGUNTA.opcao))
          .slice(0, LIMITES_PERGUNTA.opcoes)
      : [];
    if (opcoes.length >= 2) return { ...base, tipo: "alternativas", opcoes, pontos: pontos(q.pontos) };
    return base;
  }
  if (q.tipo === "livre") return { ...base, tipo: "livre", pontos: pontos(q.pontos) };
  return base;
}

export const tipoDe = (q: Pergunta): TipoPergunta => q.tipo ?? "reflexao";
/** Alternativas ou resposta livre: o membro responde no celular. */
export const respondeNoCelular = (q: Pergunta): boolean => q.tipo === "alternativas" || q.tipo === "livre";
export const pontosDaPergunta = (q: Pergunta): number => (respondeNoCelular(q) ? (q.pontos ?? 0) : 0);

export function etapaSeguinte(c: Conteudo, etapaId: string): EtapaC | undefined {
  const i = c.etapas.findIndex((e) => e.id === etapaId);
  return i >= 0 ? c.etapas[i + 1] : undefined;
}

// ---------------------------------------------------------------------------
// Conteúdo inicial (src/lib/semente.ts)

export const CORES_ETAPA = ["#F6C445", "#5AA9E6", "#B98AF5", "#2EC4B6", "#FF7A45", "#6CCB7B"];

export const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export const idDoPonto = (palavra: string) => `p-${slug(palavra)}`;

/** Entradas do documento "cont" com o conteúdo inicial. */
export function conteudoInicial(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  SEMENTE.forEach((e, i) => {
    const etapa: Etapa = { id: e.id, nome: e.nome, objetivo: e.objetivo, icone: e.icone, cor: CORES_ETAPA[i], ordem: (i + 1) * 10 };
    out[`etapa:${e.id}`] = etapa;
    e.pontos.forEach((p, j) => {
      const id = idDoPonto(p.palavra);
      const ponto: Ponto = {
        id,
        etapaId: e.id,
        palavra: p.palavra,
        descricao: p.descricao,
        versiculos: p.versiculos,
        icone: p.icone,
        ordem: (j + 1) * 10,
        extra: p.extra ?? null,
      };
      out[`ponto:${id}`] = ponto;
      p.perguntas.forEach((q, k) => {
        const pergunta: Pergunta = { id: `${id}-${q.n}`, pontoId: id, texto: q.texto, ordem: (k + 1) * 10 };
        if (q.tipo === "alternativas" && q.opcoes) Object.assign(pergunta, { tipo: q.tipo, opcoes: q.opcoes, pontos: PONTOS_PERGUNTA });
        else if (q.tipo === "livre") Object.assign(pergunta, { tipo: q.tipo, pontos: PONTOS_PERGUNTA });
        out[`perg:${pergunta.id}`] = pergunta;
      });
    });
  });
  return out;
}

export interface PerguntaBase {
  etapaId: string;
  tipo: TipoPergunta;
  opcoes?: string[];
  certa?: number;
  resposta: string;
}

let cacheBase: Map<string, PerguntaBase> | null = null;

/** Perguntas do conteúdo inicial por id, com a alternativa certa e a resposta preparada. */
export function perguntasBase(): Map<string, PerguntaBase> {
  if (cacheBase) return cacheBase;
  const out = new Map<string, PerguntaBase>();
  for (const e of SEMENTE)
    for (const p of e.pontos)
      for (const q of p.perguntas)
        out.set(`${idDoPonto(p.palavra)}-${q.n}`, {
          etapaId: e.id,
          tipo: q.tipo ?? "reflexao",
          ...(q.opcoes ? { opcoes: q.opcoes, certa: q.certa } : {}),
          resposta: q.resposta,
        });
  cacheBase = out;
  return out;
}

/**
 * Quantas coisas a sala tem diferentes do conteúdo inicial (etapas, partes e perguntas que mudaram,
 * faltam ou sobram). 0 = a sala está igual ao projeto.
 */
export function diferencasDoInicial(cont: Doc | undefined): number {
  const base = conteudoInicial();
  let n = 0;
  for (const [k, v] of Object.entries(base)) {
    const atual = valor<unknown>(cont, k);
    if (atual === undefined || JSON.stringify(ordenado(atual)) !== JSON.stringify(ordenado(v))) n++;
  }
  for (const k of Object.keys(cont ?? {}))
    if (/^(etapa|ponto|perg):/.test(k) && !(k in base) && valor<unknown>(cont, k) !== undefined) n++;
  return n;
}

function ordenado(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(ordenado);
  if (x && typeof x === "object")
    return Object.fromEntries(
      Object.entries(x as Record<string, unknown>)
        .filter(([, v]) => v !== undefined)
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([k, v]) => [k, ordenado(v)]),
    );
  return x;
}
