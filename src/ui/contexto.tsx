// Liga o Motor ao React.
import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import { montarConteudo, type Conteudo, type Pergunta } from "../lib/conteudo";
import { certaBase } from "../lib/gabarito";
import { valor } from "../lib/doc";
import type { Motor } from "../lib/motor";
import { configPontos, type ConfigPontos } from "../lib/pontos";
import { detalheDaSala, type SalaCfg } from "../lib/sala";
import {
  montarVisao,
  passagens,
  respostasLiberadas,
  tempoAvanco,
  zeramentos,
  type Liberada,
  type VisaoMembro,
  type Zeramentos,
} from "../lib/visao";

const CtxMotor = createContext<Motor | null>(null);
export const ProvedorMotor = CtxMotor.Provider;

export function useMotor(): Motor {
  const m = useContext(CtxMotor);
  if (!m) throw new Error("Motor ausente");
  return m;
}

/** Re-renderiza a cada atualização (inclui presença online). */
export function useVersao(): number {
  const m = useMotor();
  return useSyncExternalStore(m.assinar, () => m.versao);
}

/** Re-renderiza só quando algum documento muda. */
export function useVersaoDocs(): number {
  const m = useMotor();
  return useSyncExternalStore(m.assinar, () => m.versaoDocs);
}

export function useConteudo(): Conteudo {
  const m = useMotor();
  useVersaoDocs();
  const cont = m.doc(m.t.cont);
  return useMemo(() => montarConteudo(cont), [cont]);
}

export function useConfigPontos(): ConfigPontos {
  const m = useMotor();
  useVersaoDocs();
  const cfg = m.doc(m.t.cfg);
  return useMemo(() => configPontos(cfg), [cfg]);
}

export function useZeramentos(): Zeramentos {
  const m = useMotor();
  useVersaoDocs();
  const cfg = m.doc(m.t.cfg);
  return useMemo(() => zeramentos(cfg), [cfg]);
}

export function useNomeCelula(): string {
  const m = useMotor();
  useVersaoDocs();
  return valor<string>(m.doc(m.t.cfg), "nome") ?? "Célula";
}

/** Nome da célula e o detalhe da sala ("Setor 2 · Unidade Boulevard"), para mostrar nas telas. */
export function useSala(): { nome: string; detalhe: string; sala: SalaCfg | null } {
  const m = useMotor();
  useVersaoDocs();
  const nome = valor<string>(m.doc(m.t.cfg), "nome") ?? "Célula";
  const sala = m.sala();
  return { nome, detalhe: detalheDaSala(sala ?? {}), sala };
}

export function useVisao(pid: string | null | undefined): VisaoMembro | null {
  const m = useMotor();
  const v = useVersaoDocs();
  const conteudo = useConteudo();
  return useMemo(
    () => (pid ? montarVisao(pid, m.docsDoMembro(pid), m.doc(m.t.cfg), conteudo) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pid, v, conteudo],
  );
}

// Visão de cada membro guardada até algum documento dele mudar: com 200 pessoas andando pela etapa,
// recalcular todo mundo a cada mudança travava o painel do líder e celular simples.
const cacheVisoes = new WeakMap<Motor, Map<string, { chave: unknown[]; visao: VisaoMembro }>>();
const mesmaChave = (a: unknown[], b: unknown[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Todos os membros da célula (o jogador só enxerga dos outros o que é público). */
export function useMembros(): VisaoMembro[] {
  const m = useMotor();
  const v = useVersaoDocs();
  const conteudo = useConteudo();
  return useMemo(() => {
    const cfg = m.doc(m.t.cfg);
    let cache = cacheVisoes.get(m);
    if (!cache) cacheVisoes.set(m, (cache = new Map()));
    const lista: VisaoMembro[] = [];
    const presentes = new Set<string>();
    for (const [pid, d] of m.docsDosMembros()) {
      presentes.add(pid);
      const chave: unknown[] = [d.perfil, d.priv, d.lider, cfg, conteudo, ...[...d.resp].flat(), ...[...d.lresp].flat()];
      const guardada = cache.get(pid);
      if (guardada && mesmaChave(guardada.chave, chave)) lista.push(guardada.visao);
      else {
        const visao = montarVisao(pid, d, cfg, conteudo);
        cache.set(pid, { chave, visao });
        lista.push(visao);
      }
    }
    for (const pid of cache.keys()) if (!presentes.has(pid)) cache.delete(pid);
    return lista.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, conteudo]);
}

/** Respostas que os líderes enviaram nesta rodada. */
export function useLiberadas(): Map<string, Liberada> {
  const m = useMotor();
  const v = useVersaoDocs();
  return useMemo(
    () => respostasLiberadas(m.docsLib().values(), zeramentos(m.doc(m.t.cfg))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [v],
  );
}

/** Quando o líder apertou "Passar todos" em cada pergunta, nesta rodada. */
export function usePassagens(): Map<string, number> {
  const m = useMotor();
  const v = useVersaoDocs();
  return useMemo(
    () => passagens(m.docsLib().values(), zeramentos(m.doc(m.t.cfg))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [v],
  );
}

/** Segundos para o celular passar sozinho depois que a resposta chega (0 = não passa). */
export function useAvanco(): number {
  const m = useMotor();
  useVersaoDocs();
  return tempoAvanco(m.doc(m.t.cfg));
}

/** Respostas preparadas pelos líderes (só no aparelho de líder). */
export function useGabarito(): Map<string, string> {
  const m = useMotor();
  const v = useVersaoDocs();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => m.gabarito(), [v]);
}

/** Alternativas certas marcadas pelos líderes no editor (só no aparelho de líder). */
export function useCertas(): Map<string, number> {
  const m = useMotor();
  const v = useVersaoDocs();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => m.certas(), [v]);
}

/** Alternativa certa de uma pergunta: a que o líder marcou ou a do conteúdo inicial. */
export function certaDe(q: Pergunta, certas: Map<string, number>): number | undefined {
  if (q.tipo !== "alternativas") return undefined;
  const c = certas.get(q.id) ?? certaBase(q.id, q.opcoes);
  return c !== undefined && c < (q.opcoes?.length ?? 0) ? c : undefined;
}
