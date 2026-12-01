// Tópicos MQTT da célula. Todos ficam sob um prefixo derivado (hash) da chave do link,
// então não contêm nomes nem nada legível.

export type Tipo =
  | "cfg" // configuração: chaves públicas dos líderes, cofres das senhas, pontos, zeramentos
  | "cont" // conteúdo: etapas, pontos, perguntas
  | "aprov" // avanços aprovados e jogadores removidos (público na célula)
  | "pres" // presença online (não fica retido)
  | "gab" // gabarito de uma etapa (só líderes)
  | "perfil" // perfil público de um jogador (nome, cor, etapa, em que pergunta está)
  | "priv" // dados privados do jogador (respostas da pergunta final e pontos)
  | "resp" // respostas do jogador numa etapa
  | "lider" // decisões e bônus dos líderes para um jogador
  | "lresp" // respostas dos líderes para um jogador numa etapa
  | "lib"; // respostas que os líderes enviaram para todos numa etapa

export interface Classificado {
  tipo: Tipo;
  pid?: string;
  etapa?: string;
}

const SEGMENTO = /^[A-Za-z0-9_-]{1,40}$/;

export function topicos(base: string) {
  return {
    base,
    cfg: `${base}/cfg`,
    cont: `${base}/cont`,
    aprov: `${base}/aprov`,
    pres: `${base}/pres`,
    gab: (etapa: string) => `${base}/gab/${etapa}`,
    perfil: (pid: string) => `${base}/perfil/${pid}`,
    priv: (pid: string) => `${base}/priv/${pid}`,
    resp: (pid: string, etapa: string) => `${base}/resp/${pid}/${etapa}`,
    lider: (pid: string) => `${base}/lider/${pid}`,
    lresp: (pid: string, etapa: string) => `${base}/lider/${pid}/${etapa}`,
    lib: (etapa: string) => `${base}/lib/${etapa}`,
  };
}
export type Topicos = ReturnType<typeof topicos>;

export function classificar(base: string, topico: string): Classificado | null {
  if (!topico.startsWith(base + "/")) return null;
  const p = topico.slice(base.length + 1).split("/");
  if (!p.every((s) => SEGMENTO.test(s))) return null;
  switch (p[0]) {
    case "cfg":
    case "cont":
    case "aprov":
    case "pres":
      return p.length === 1 ? { tipo: p[0] } : null;
    case "gab":
    case "lib":
      return p.length === 2 ? { tipo: p[0], etapa: p[1] } : null;
    case "perfil":
    case "priv":
      return p.length === 2 ? { tipo: p[0], pid: p[1] } : null;
    case "resp":
      return p.length === 3 ? { tipo: "resp", pid: p[1], etapa: p[2] } : null;
    case "lider":
      if (p.length === 2) return { tipo: "lider", pid: p[1] };
      if (p.length === 3) return { tipo: "lresp", pid: p[1], etapa: p[2] };
      return null;
  }
  return null;
}

/** Tipos escritos e assinados pelos líderes. */
export const TIPOS_LIDER: ReadonlySet<Tipo> = new Set(["cfg", "cont", "aprov", "gab", "lider", "lresp", "lib"]);
/** Tipos escritos e assinados pelo próprio jogador. */
export const TIPOS_JOGADOR: ReadonlySet<Tipo> = new Set(["perfil", "priv", "resp"]);
