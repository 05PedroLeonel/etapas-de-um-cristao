// Pontos: só a pergunta final de cada etapa dá pontos. Não existe "passar de fase":
// os pontos servem para deixar a conversa do discipulado mais divertida.
import { valor, type Doc } from "./doc.ts";

export type Resultado = "sim_80" | "metade" | "menos_metade";
export const RESULTADOS: Resultado[] = ["sim_80", "metade", "menos_metade"];

export const PERGUNTA_FINAL =
  "Sua vida hoje é condizente com o que o cristão precisa ser em cada um desses pontos?";

export const ROTULOS: Record<Resultado, string> = {
  sim_80: "Sim (80% ou mais)",
  metade: "Metade",
  menos_metade: "Menos que a metade",
};

export const ROTULOS_CURTOS: Record<Resultado, string> = {
  sim_80: "Sim, 80%+",
  metade: "Metade",
  menos_metade: "Menos da metade",
};

export interface ConfigPontos {
  sim: number;
  metade: number;
  menos: number;
}

export const PONTOS_PADRAO: ConfigPontos = { sim: 30, metade: 20, menos: 10 };

export function lerConfigPontos(x: unknown): ConfigPontos {
  const c = { ...PONTOS_PADRAO };
  if (x && typeof x === "object") {
    for (const k of Object.keys(PONTOS_PADRAO) as (keyof ConfigPontos)[]) {
      const v = (x as Record<string, unknown>)[k];
      if (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1000) c[k] = Math.round(v);
    }
  }
  return c;
}

export const configPontos = (cfg: Doc | undefined): ConfigPontos => lerConfigPontos(valor(cfg, "pontos"));

export function pontosDo(r: Resultado, c: ConfigPontos): number {
  return r === "sim_80" ? c.sim : r === "metade" ? c.metade : c.menos;
}

export const resultadoValido = (r: unknown): r is Resultado =>
  r === "sim_80" || r === "metade" || r === "menos_metade";
