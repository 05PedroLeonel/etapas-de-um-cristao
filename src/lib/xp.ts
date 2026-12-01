// Regras de XP e níveis. XP mede participação e constância; a ETAPA mostra o momento espiritual.

export interface ConfigXp {
  inicio: number; // criar o jogador e votar na primeira etapa
  refletiu: number; // "Refleti sobre isso"
  resposta: number; // bônus por resposta escrita
  respostaMin: number; // mínimo de caracteres para o bônus
  missao: number;
  termSim: number;
  termMetade: number;
  termMenos: number;
  leu: number; // ler a resposta do líder
  dia: number; // sequência diária
  semanaMax: number;
  seq7: number; // bônus de 7 dias seguidos
  avanco: number;
  bonusMin: number;
  bonusMax: number;
  termDias: number; // intervalo para refazer o termômetro
}

export const XP_PADRAO: ConfigXp = {
  inicio: 20,
  refletiu: 5,
  resposta: 15,
  respostaMin: 20,
  missao: 25,
  termSim: 100,
  termMetade: 60,
  termMenos: 40,
  leu: 5,
  dia: 10,
  semanaMax: 70,
  seq7: 50,
  avanco: 200,
  bonusMin: 10,
  bonusMax: 50,
  termDias: 14,
};

export function configXp(valor: Partial<ConfigXp> | undefined): ConfigXp {
  const c = { ...XP_PADRAO };
  if (valor && typeof valor === "object") {
    for (const k of Object.keys(XP_PADRAO) as (keyof ConfigXp)[]) {
      const v = valor[k];
      if (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 10_000) c[k] = Math.round(v);
    }
  }
  return c;
}

export type Resultado = "sim_80" | "metade" | "menos_metade";
export const RESULTADOS: Resultado[] = ["sim_80", "metade", "menos_metade"];

export function xpDoResultado(r: Resultado, c: ConfigXp): number {
  return r === "sim_80" ? c.termSim : r === "metade" ? c.termMetade : c.termMenos;
}

export const SELOS: Record<Resultado, { selo: string; rotulo: string }> = {
  sim_80: { selo: "FIRME", rotulo: "Sim (mais de 80%)" },
  metade: { selo: "EM CONSTRUÇÃO", rotulo: "Metade" },
  menos_metade: { selo: "COMEÇANDO", rotulo: "Menos que a metade" },
};

export const NIVEIS = [
  { nome: "Semente", xp: 0 },
  { nome: "Broto", xp: 100 },
  { nome: "Raiz", xp: 250 },
  { nome: "Caule", xp: 450 },
  { nome: "Ramo", xp: 700 },
  { nome: "Folha", xp: 1000 },
  { nome: "Flor", xp: 1400 },
  { nome: "Fruto", xp: 1900 },
  { nome: "Árvore", xp: 2500 },
  { nome: "Pomar", xp: 3200 },
] as const;

export interface InfoNivel {
  numero: number;
  nome: string;
  base: number;
  proximo: { nome: string; xp: number } | null;
  progresso: number; // 0..1 até o próximo nível
  falta: number;
}

export function nivelDe(xp: number): InfoNivel {
  let i = 0;
  while (i + 1 < NIVEIS.length && xp >= NIVEIS[i + 1].xp) i++;
  const atual = NIVEIS[i];
  const prox = NIVEIS[i + 1];
  return {
    numero: i + 1,
    nome: atual.nome,
    base: atual.xp,
    proximo: prox ? { nome: prox.nome, xp: prox.xp } : null,
    progresso: prox ? Math.min(1, (xp - atual.xp) / (prox.xp - atual.xp)) : 1,
    falta: prox ? Math.max(0, prox.xp - xp) : 0,
  };
}

// ---------------------------------------------------------------------------
// Datas locais (sequência de dias)

/** "AAAA-MM-DD" no fuso do aparelho. */
export function diaLocal(t = Date.now()): string {
  const d = new Date(t);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${dia}`;
}

function paraData(dia: string): Date {
  const [a, m, d] = dia.split("-").map(Number);
  return new Date(a, m - 1, d, 12);
}

export function diaSeguinte(dia: string): string {
  const d = paraData(dia);
  d.setDate(d.getDate() + 1);
  return diaLocal(d.getTime());
}

/** Semana ISO ("AAAA-Wnn") para o limite semanal. */
export function semanaIso(dia: string): string {
  const [a, m, d] = dia.split("-").map(Number);
  const data = new Date(Date.UTC(a, m - 1, d));
  const diaSemana = data.getUTCDay() || 7;
  data.setUTCDate(data.getUTCDate() + 4 - diaSemana);
  const inicioAno = Date.UTC(data.getUTCFullYear(), 0, 1);
  const semana = Math.ceil(((data.getTime() - inicioAno) / 86_400_000 + 1) / 7);
  return `${data.getUTCFullYear()}-W${String(semana).padStart(2, "0")}`;
}

export interface Sequencia {
  atual: number;
  max: number;
  hoje: boolean;
  /** XP diário calculado: [dia, xp do dia, bônus de 7 dias] */
  ganhos: Array<{ dia: string; xp: number; bonus: number }>;
}

/** Calcula sequência atual, recorde e o XP de constância a partir dos dias ativos. */
export function calcularSequencia(dias: string[], c: ConfigXp, hoje = diaLocal(), xpDesde = ""): Sequencia {
  const ordenados = [...new Set(dias)].filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
  let max = 0;
  let corrente = 0;
  let anterior = "";
  const porSemana = new Map<string, number>();
  const limiteDias = c.dia > 0 ? Math.floor(c.semanaMax / c.dia) : 0;
  const ganhos: Sequencia["ganhos"] = [];
  for (const d of ordenados) {
    corrente = anterior && diaSeguinte(anterior) === d ? corrente + 1 : 1;
    anterior = d;
    if (corrente > max) max = corrente;
    // Depois de "zerar XP", o próprio dia do zeramento não conta de novo.
    if (xpDesde && d <= xpDesde) continue;
    const s = semanaIso(d);
    const usados = porSemana.get(s) ?? 0;
    const xp = usados < limiteDias ? c.dia : 0;
    porSemana.set(s, usados + 1);
    const bonus = corrente > 0 && corrente % 7 === 0 ? c.seq7 : 0;
    if (xp || bonus) ganhos.push({ dia: d, xp, bonus });
  }
  const ultimo = ordenados[ordenados.length - 1];
  const ontem = (() => {
    const d = paraData(hoje);
    d.setDate(d.getDate() - 1);
    return diaLocal(d.getTime());
  })();
  const atual = ultimo === hoje || ultimo === ontem ? corrente : 0;
  return { atual, max, hoje: ultimo === hoje, ganhos };
}
