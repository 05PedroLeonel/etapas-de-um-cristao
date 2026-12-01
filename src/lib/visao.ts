// Visões derivadas (funções puras): o que cada membro fez, XP, medalhas, notificações,
// caixa de entrada do líder. Jogador e líder usam exatamente as mesmas regras.
import type { Conteudo, EtapaC } from "./conteudo.ts";
import { comPrefixo, valor, type Doc, type Entrada } from "./doc.ts";
import {
  calcularSequencia,
  configXp,
  diaLocal,
  nivelDe,
  XP_PADRAO,
  type ConfigXp,
  type InfoNivel,
  type Resultado,
} from "./xp.ts";

export interface PerfilPublico {
  nome: string;
  cor: string;
  criadoEm: number;
}

export interface DocsDoMembro {
  perfil?: Doc;
  priv?: Doc;
  resp: Map<string, Doc>;
  lider?: Doc;
  lresp: Map<string, Doc>;
}

export interface Zeramentos {
  votos?: number;
  respostas?: number;
  xp?: number;
}

export const zeramentos = (cfg: Doc | undefined): Zeramentos => valor<Zeramentos>(cfg, "reset") ?? {};

export interface Reflexao {
  perguntaId: string;
  refletiu: boolean;
  texto: string;
  criadoEm: number;
  atualizadoEm: number;
}
export interface RespostaLider {
  perguntaId: string;
  texto: string;
  t: number;
}
export interface Termo {
  id: string;
  etapaId: string;
  resultado: Resultado;
  t: number;
}
export interface Decisao {
  status: "aprovado" | "ainda_nao";
  mensagem?: string;
  para?: string;
  t: number;
}
export interface Pedido {
  id: string;
  etapaId: string;
  t: number;
  decisao?: Decisao;
}
export interface Grant {
  id: string;
  acao: "avanco" | "bonus";
  valor: number;
  motivo?: string;
  etapa?: string;
  t: number;
}
export interface XpEvento {
  id: string;
  acao: string;
  valor: number;
  t: number;
  rotulo: string;
}
export type StatusMissao = "nova" | "andamento" | "concluida";
export interface EstadoMissao {
  status: StatusMissao;
  feitas: number;
  total: number;
  concluidaEm?: number;
  temResposta: boolean;
  respostaNaoLida: boolean;
}
export interface EstadoEtapa {
  concluidas: number;
  total: number;
  liberado: boolean;
  termometros: Termo[];
  ultimo?: Termo;
  proximoEm?: number;
  firme: boolean;
}
export interface Medalha {
  id: string;
  tipo: "missao" | "firme" | "especial";
  titulo: string;
  descricao: string;
  icone: string;
  cor?: string;
  t?: number;
  ganha: boolean;
}
export interface Notificacao {
  id: string;
  tipo: "resposta" | "avanco" | "ainda_nao" | "bonus";
  t: number;
  titulo: string;
  texto?: string;
  lida: boolean;
  alvo?: { pontoId?: string; perguntaId?: string; etapaId?: string };
}
export interface HistEtapa {
  etapaId: string;
  t: number;
  origem: "voto" | "aprovacao";
}

export interface VisaoMembro {
  pid: string;
  nome: string;
  cor: string;
  criadoEm: number;
  etapaAtual: string | null;
  etapaDesde?: number;
  historico: HistEtapa[];
  reflexoes: Map<string, Reflexao>;
  respostasLider: Map<string, RespostaLider>;
  missoes: Map<string, EstadoMissao>;
  etapas: Map<string, EstadoEtapa>;
  pedidos: Pedido[];
  grants: Grant[];
  xp: { total: number; eventos: XpEvento[]; nivel: InfoNivel };
  seq: { atual: number; max: number; hoje: boolean };
  medalhas: Medalha[];
  notificacoes: Notificacao[];
  naoLidas: number;
  lidas: Record<string, number>;
  ultimoTermo?: Termo;
  respostasEscritas: number;
  ultimaAtividade: number;
  jaVotou: boolean;
}

interface RefDoc {
  refletiu?: boolean;
  texto?: string;
  criadoEm?: number;
}
interface XpDoc {
  a?: string;
  v?: number;
  r?: string;
}
interface GrantDoc {
  a?: string;
  v?: number;
  m?: string;
  etapa?: string;
}
interface DecisaoDoc {
  status?: string;
  mensagem?: string;
  para?: string;
}

const desde = (t: number, z?: number) => !z || t >= z;

function etapaDe(e: Entrada | undefined): { id: string; t: number } | null {
  if (!e || !e[2] || typeof e[2] !== "object") return null;
  const id = (e[2] as { id?: unknown; para?: unknown }).id ?? (e[2] as { para?: unknown }).para;
  return typeof id === "string" ? { id, t: e[0] } : null;
}

/** Etapa atual: o voto do jogador ou o avanço aprovado pelo líder, o que for mais recente. */
export function etapaEfetiva(
  pid: string,
  perfil: Doc | undefined,
  aprov: Doc | undefined,
  z: Zeramentos,
  conteudo: Conteudo,
): { id: string; t: number } | null {
  const candidatos = [etapaDe(perfil?.etapa), etapaDe(aprov?.[`av:${pid}`])].filter(
    (x): x is { id: string; t: number } => !!x && desde(x.t, z.votos) && conteudo.etapa.has(x.id),
  );
  candidatos.sort((a, b) => b.t - a.t);
  return candidatos[0] ?? null;
}

function capDe(acao: string, c: ConfigXp): number {
  const m = (a: keyof ConfigXp) => Math.max(XP_PADRAO[a], c[a]);
  switch (acao) {
    case "inicio":
      return m("inicio");
    case "ref":
      return m("refletiu");
    case "txt":
      return m("resposta");
    case "mis":
      return m("missao");
    case "term":
      return Math.max(m("termSim"), m("termMetade"), m("termMenos"));
    case "leu":
      return m("leu");
    default:
      return 0;
  }
}

export function rotuloXp(acao: string, ref: string | undefined, conteudo: Conteudo, extra?: string): string {
  const palavraDaPergunta = () => (ref && conteudo.pontoDaPergunta.get(ref)?.palavra) || "missão";
  switch (acao) {
    case "inicio":
      return "Começou a jornada";
    case "ref":
      return `Refletiu: ${palavraDaPergunta()}`;
    case "txt":
      return `Escreveu uma resposta: ${palavraDaPergunta()}`;
    case "mis":
      return `Missão concluída: ${(ref && conteudo.ponto.get(ref)?.palavra) || "missão"}`;
    case "term": {
      const e = ref ? conteudo.etapa.get(ref) : undefined;
      return `Termômetro: ${e ? `Etapa ${e.numero} · ${e.nome}` : "etapa"}`;
    }
    case "leu":
      return `Leu a resposta do líder: ${palavraDaPergunta()}`;
    case "dia":
      return "Constância do dia";
    case "seq":
      return "Bônus: 7 dias seguidos!";
    case "avanco": {
      const e = ref ? conteudo.etapa.get(ref) : undefined;
      return `Avanço aprovado${e ? `: Etapa ${e.numero}` : ""}`;
    }
    case "bonus":
      return `Bônus do líder${extra ? `: ${extra}` : ""}`;
    default:
      return acao;
  }
}

export function montarVisao(
  pid: string,
  d: DocsDoMembro,
  aprov: Doc | undefined,
  cfg: Doc | undefined,
  conteudo: Conteudo,
  agora = Date.now(),
): VisaoMembro {
  const z = zeramentos(cfg);
  const c = configXp(valor(cfg, "xp"));
  const perfil = valor<PerfilPublico>(d.perfil, "p");
  const priv = d.priv;

  // Reflexões e respostas do líder
  const reflexoes = new Map<string, Reflexao>();
  for (const doc of d.resp.values()) {
    for (const i of comPrefixo<RefDoc>(doc, "r:")) {
      if (!desde(i.t, z.respostas) || !conteudo.pergunta.has(i.id)) continue;
      reflexoes.set(i.id, {
        perguntaId: i.id,
        refletiu: i.valor.refletiu !== false,
        texto: typeof i.valor.texto === "string" ? i.valor.texto : "",
        criadoEm: typeof i.valor.criadoEm === "number" ? i.valor.criadoEm : i.t,
        atualizadoEm: i.t,
      });
    }
  }
  const respostasLider = new Map<string, RespostaLider>();
  for (const doc of d.lresp.values()) {
    for (const i of comPrefixo<{ texto?: string }>(doc, "r:")) {
      if (!desde(i.t, z.respostas) || typeof i.valor.texto !== "string" || !i.valor.texto.trim()) continue;
      respostasLider.set(i.id, { perguntaId: i.id, texto: i.valor.texto, t: i.t });
    }
  }
  const lidas: Record<string, number> = {};
  for (const i of comPrefixo<number>(priv, "lida:")) lidas[i.id] = Math.max(i.t, typeof i.valor === "number" ? i.valor : 0);

  // Missões
  const missoesFeitas = new Map<string, number>();
  for (const i of comPrefixo<unknown>(priv, "mis:")) if (desde(i.t, z.respostas)) missoesFeitas.set(i.id, i.t);
  const missoes = new Map<string, EstadoMissao>();
  for (const e of conteudo.etapas) {
    for (const p of e.pontos) {
      const total = p.perguntas.length;
      const feitas = p.perguntas.filter((q) => reflexoes.get(q.id)?.refletiu).length;
      const respostas = p.perguntas.map((q) => respostasLider.get(q.id)).filter((r): r is RespostaLider => !!r);
      missoes.set(p.id, {
        status: total > 0 && feitas >= total ? "concluida" : feitas > 0 ? "andamento" : "nova",
        feitas,
        total,
        concluidaEm: missoesFeitas.get(p.id),
        temResposta: respostas.length > 0,
        respostaNaoLida: respostas.some((r) => (lidas[`r:${r.perguntaId}`] ?? 0) < r.t),
      });
    }
  }

  // Termômetros, pedidos e decisões
  const termos: Termo[] = comPrefixo<{ etapaId?: string; r?: Resultado }>(priv, "term:")
    .filter((i) => desde(i.t, z.respostas) && typeof i.valor.etapaId === "string" && !!i.valor.r)
    .map((i) => ({ id: i.id, etapaId: i.valor.etapaId as string, resultado: i.valor.r as Resultado, t: i.t }))
    .sort((a, b) => a.t - b.t);
  const decisoes = new Map<string, Decisao>();
  for (const i of comPrefixo<DecisaoDoc>(d.lider, "d:")) {
    if (i.valor.status !== "aprovado" && i.valor.status !== "ainda_nao") continue;
    decisoes.set(i.id, { status: i.valor.status, mensagem: i.valor.mensagem, para: i.valor.para, t: i.t });
  }
  const pedidos: Pedido[] = comPrefixo<{ etapaId?: string }>(priv, "ped:")
    .filter((i) => desde(i.t, z.respostas) && typeof i.valor.etapaId === "string")
    .map((i) => ({ id: i.id, etapaId: i.valor.etapaId as string, t: i.t, decisao: decisoes.get(i.id) }))
    .sort((a, b) => b.t - a.t);

  const etapas = new Map<string, EstadoEtapa>();
  for (const e of conteudo.etapas) {
    const comPerguntas = e.pontos.filter((p) => p.perguntas.length > 0);
    const concluidas = comPerguntas.filter((p) => missoes.get(p.id)?.status === "concluida").length;
    const lista = termos.filter((t) => t.etapaId === e.id);
    const ultimo = lista[lista.length - 1];
    etapas.set(e.id, {
      concluidas,
      total: comPerguntas.length,
      liberado: comPerguntas.length > 0 && concluidas === comPerguntas.length,
      termometros: lista,
      ultimo,
      proximoEm: ultimo ? ultimo.t + c.termDias * 86_400_000 : undefined,
      firme: lista.some((t) => t.resultado === "sim_80"),
    });
  }

  // Etapa atual e histórico
  const atual = etapaEfetiva(pid, d.perfil, aprov, z, conteudo);
  const historico: HistEtapa[] = [
    ...comPrefixo<{ etapaId?: string }>(priv, "voto:")
      .filter((i) => desde(i.t, z.votos) && typeof i.valor.etapaId === "string")
      .map((i) => ({ etapaId: i.valor.etapaId as string, t: i.t, origem: "voto" as const })),
    ...[...decisoes.values()]
      .filter((x) => x.status === "aprovado" && x.para && desde(x.t, z.votos))
      .map((x) => ({ etapaId: x.para as string, t: x.t, origem: "aprovacao" as const })),
  ].sort((a, b) => b.t - a.t);

  // XP
  const eventos: XpEvento[] = [];
  for (const i of comPrefixo<XpDoc>(priv, "xp:")) {
    if (!desde(i.t, z.xp) || typeof i.valor.v !== "number" || typeof i.valor.a !== "string") continue;
    const v = Math.max(0, Math.min(i.valor.v, capDe(i.valor.a, c)));
    if (v <= 0) continue;
    eventos.push({ id: i.id, acao: i.valor.a, valor: v, t: i.t, rotulo: rotuloXp(i.valor.a, i.valor.r, conteudo) });
  }
  const dias: string[] = [];
  for (const i of comPrefixo<number[]>(priv, "dias:")) {
    if (!/^\d{4}-\d{2}$/.test(i.id) || !Array.isArray(i.valor)) continue;
    for (const n of i.valor) if (Number.isInteger(n) && n >= 1 && n <= 31) dias.push(`${i.id}-${String(n).padStart(2, "0")}`);
  }
  const seq = calcularSequencia(dias, c, diaLocal(agora), z.xp ? diaLocal(z.xp) : "");
  for (const g of seq.ganhos) {
    const t = new Date(`${g.dia}T12:00:00`).getTime();
    if (g.xp) eventos.push({ id: `dia:${g.dia}`, acao: "dia", valor: g.xp, t, rotulo: rotuloXp("dia", undefined, conteudo) });
    if (g.bonus) eventos.push({ id: `seq:${g.dia}`, acao: "seq", valor: g.bonus, t, rotulo: rotuloXp("seq", undefined, conteudo) });
  }
  const grants: Grant[] = [];
  for (const i of comPrefixo<GrantDoc>(d.lider, "g:")) {
    if (!desde(i.t, z.xp) || typeof i.valor.v !== "number") continue;
    const acao = i.valor.a === "avanco" ? "avanco" : "bonus";
    const v = Math.max(0, Math.min(i.valor.v, acao === "avanco" ? 5_000 : 1_000));
    grants.push({ id: i.id, acao, valor: v, motivo: i.valor.m, etapa: i.valor.etapa, t: i.t });
    eventos.push({ id: `g:${i.id}`, acao, valor: v, t: i.t, rotulo: rotuloXp(acao, i.valor.etapa, conteudo, i.valor.m) });
  }
  eventos.sort((a, b) => b.t - a.t);
  const total = eventos.reduce((n, e) => n + e.valor, 0);

  // Medalhas
  const medalhas: Medalha[] = [];
  for (const e of conteudo.etapas) {
    for (const p of e.pontos) {
      const m = missoes.get(p.id);
      const ganha = m?.status === "concluida" || missoesFeitas.has(p.id);
      if (ganha)
        medalhas.push({
          id: `m:${p.id}`,
          tipo: "missao",
          titulo: p.palavra,
          descricao: `Missão concluída · Etapa ${e.numero}`,
          icone: p.icone,
          cor: e.cor,
          t: missoesFeitas.get(p.id),
          ganha: true,
        });
    }
  }
  for (const e of conteudo.etapas) {
    const primeiro = etapas.get(e.id)?.termometros.find((t) => t.resultado === "sim_80");
    medalhas.push({
      id: `f:${e.id}`,
      tipo: "firme",
      titulo: `Firme · ${e.nome}`,
      descricao: `Termômetro "FIRME" na Etapa ${e.numero}`,
      icone: String(e.icone),
      cor: e.cor,
      t: primeiro?.t,
      ganha: !!primeiro,
    });
  }
  const reflexoesOrd = [...reflexoes.values()].sort((a, b) => a.criadoEm - b.criadoEm);
  const escritas = reflexoesOrd.filter((r) => r.texto.trim().length >= c.respostaMin);
  const aprovado = [...decisoes.values()].filter((x) => x.status === "aprovado").sort((a, b) => a.t - b.t)[0];
  medalhas.push(
    {
      id: "s:primeira",
      tipo: "especial",
      titulo: "Primeira reflexão",
      descricao: "Refletiu na primeira pergunta",
      icone: "sparkles",
      t: reflexoesOrd[0]?.criadoEm,
      ganha: reflexoesOrd.length > 0,
    },
    {
      id: "s:escritor",
      tipo: "especial",
      titulo: "Escritor",
      descricao: "10 respostas escritas",
      icone: "feather",
      t: escritas[9]?.criadoEm,
      ganha: escritas.length >= 10,
    },
    {
      id: "s:constante",
      tipo: "especial",
      titulo: "Constante",
      descricao: "7 dias seguidos",
      icone: "flame",
      ganha: seq.max >= 7,
    },
    { id: "s:fiel", tipo: "especial", titulo: "Fiel", descricao: "30 dias de sequência", icone: "crown", ganha: seq.max >= 30 },
    {
      id: "s:avancou",
      tipo: "especial",
      titulo: "Avançou de fase",
      descricao: "Avanço aprovado pelo líder",
      icone: "trophy",
      t: aprovado?.t,
      ganha: !!aprovado,
    },
  );

  // Notificações
  const notificacoes: Notificacao[] = [];
  for (const r of respostasLider.values()) {
    const ponto = conteudo.pontoDaPergunta.get(r.perguntaId);
    notificacoes.push({
      id: `r:${r.perguntaId}`,
      tipo: "resposta",
      t: r.t,
      titulo: `O líder respondeu sua missão ${ponto?.palavra ?? ""}`.trim(),
      texto: r.texto,
      lida: (lidas[`r:${r.perguntaId}`] ?? 0) >= r.t,
      alvo: { pontoId: ponto?.id, perguntaId: r.perguntaId },
    });
  }
  for (const p of pedidos) {
    if (!p.decisao) continue;
    const para = p.decisao.para ? conteudo.etapa.get(p.decisao.para) : undefined;
    notificacoes.push({
      id: `d:${p.id}`,
      tipo: p.decisao.status === "aprovado" ? "avanco" : "ainda_nao",
      t: p.decisao.t,
      titulo:
        p.decisao.status === "aprovado"
          ? `Seu avanço para a Etapa ${para?.numero ?? ""} foi aprovado!`.replace("  ", " ")
          : "Seu líder respondeu seu pedido de avanço",
      texto: p.decisao.mensagem || (p.decisao.status === "ainda_nao" ? "Ainda não. Continue firme nessa etapa, você está crescendo!" : undefined),
      lida: (lidas[`d:${p.id}`] ?? 0) >= p.decisao.t,
      alvo: { etapaId: p.decisao.para ?? p.etapaId },
    });
  }
  for (const g of grants) {
    if (g.acao !== "bonus") continue;
    notificacoes.push({
      id: `g:${g.id}`,
      tipo: "bonus",
      t: g.t,
      titulo: `Você ganhou +${g.valor} XP do líder`,
      texto: g.motivo,
      lida: (lidas[`g:${g.id}`] ?? 0) >= g.t,
    });
  }
  notificacoes.sort((a, b) => b.t - a.t);

  let ultimaAtividade = perfil?.criadoEm ?? 0;
  for (const doc of [d.perfil, priv, ...d.resp.values()]) {
    if (!doc) continue;
    for (const k of Object.keys(doc)) if (doc[k][0] > ultimaAtividade) ultimaAtividade = doc[k][0];
  }

  return {
    pid,
    nome: perfil?.nome ?? "Jogador",
    cor: perfil?.cor ?? "#E0662F",
    criadoEm: perfil?.criadoEm ?? 0,
    etapaAtual: atual?.id ?? null,
    etapaDesde: atual?.t,
    historico,
    reflexoes,
    respostasLider,
    missoes,
    etapas,
    pedidos,
    grants,
    xp: { total, eventos, nivel: nivelDe(total) },
    seq: { atual: seq.atual, max: seq.max, hoje: seq.hoje },
    medalhas,
    notificacoes,
    naoLidas: notificacoes.filter((n) => !n.lida).length,
    lidas,
    ultimoTermo: termos[termos.length - 1],
    respostasEscritas: escritas.length,
    ultimaAtividade,
    jaVotou: historico.some((h) => h.origem === "voto") || !!atual,
  };
}

// ---------------------------------------------------------------------------
// Líder

export interface ItemCaixa {
  id: string;
  tipo: "resposta" | "pedido";
  pid: string;
  nome: string;
  cor: string;
  t: number;
  etapa?: EtapaC;
  pontoId?: string;
  perguntaId?: string;
  texto?: string;
  respondida: boolean;
  pedido?: Pedido;
}

export function montarCaixa(membros: VisaoMembro[], conteudo: Conteudo): ItemCaixa[] {
  const itens: ItemCaixa[] = [];
  for (const m of membros) {
    for (const r of m.reflexoes.values()) {
      const ponto = conteudo.pontoDaPergunta.get(r.perguntaId);
      const etapa = ponto ? conteudo.etapaDoPonto.get(ponto.id) : undefined;
      const resposta = m.respostasLider.get(r.perguntaId);
      itens.push({
        id: `r:${m.pid}:${r.perguntaId}`,
        tipo: "resposta",
        pid: m.pid,
        nome: m.nome,
        cor: m.cor,
        t: r.atualizadoEm,
        etapa,
        pontoId: ponto?.id,
        perguntaId: r.perguntaId,
        texto: r.texto,
        respondida: !!resposta,
      });
    }
    for (const p of m.pedidos) {
      itens.push({
        id: `p:${m.pid}:${p.id}`,
        tipo: "pedido",
        pid: m.pid,
        nome: m.nome,
        cor: m.cor,
        t: p.t,
        etapa: conteudo.etapa.get(p.etapaId),
        respondida: !!p.decisao,
        pedido: p,
      });
    }
  }
  return itens.sort((a, b) => b.t - a.t);
}
