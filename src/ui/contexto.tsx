// Liga o Motor ao React.
import { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import { montarConteudo, type Conteudo } from "../lib/conteudo";
import { valor } from "../lib/doc";
import type { Motor } from "../lib/motor";
import { etapaEfetiva, montarVisao, zeramentos, type VisaoMembro } from "../lib/visao";
import { configXp, type ConfigXp } from "../lib/xp";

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

export function useConfigXp(): ConfigXp {
  const m = useMotor();
  useVersaoDocs();
  const cfg = m.doc(m.t.cfg);
  return useMemo(() => configXp(valor(cfg, "xp")), [cfg]);
}

export function useNomeCelula(): string {
  const m = useMotor();
  useVersaoDocs();
  return valor<string>(m.doc(m.t.cfg), "nome") ?? "Célula";
}

export function useVisao(pid: string | null | undefined): VisaoMembro | null {
  const m = useMotor();
  const v = useVersaoDocs();
  const conteudo = useConteudo();
  return useMemo(
    () => (pid ? montarVisao(pid, m.docsDoMembro(pid), m.doc(m.t.aprov), m.doc(m.t.cfg), conteudo) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pid, v, conteudo],
  );
}

export function useMembros(): VisaoMembro[] {
  const m = useMotor();
  const v = useVersaoDocs();
  const conteudo = useConteudo();
  return useMemo(() => {
    const aprov = m.doc(m.t.aprov);
    const cfg = m.doc(m.t.cfg);
    return m
      .perfis()
      .map((p) => montarVisao(p.pid, m.docsDoMembro(p.pid), aprov, cfg, conteudo))
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, conteudo]);
}

export interface JogadorMapa {
  pid: string;
  nome: string;
  cor: string;
  etapaId: string | null;
  online: boolean;
  visto: number;
}

export function useJogadoresMapa(): JogadorMapa[] {
  const m = useMotor();
  const v = useVersao();
  const conteudo = useConteudo();
  return useMemo(() => {
    const aprov = m.doc(m.t.aprov);
    const z = zeramentos(m.doc(m.t.cfg));
    return m.perfis().map(({ pid, perfil, doc }) => ({
      pid,
      nome: perfil.nome,
      cor: perfil.cor,
      etapaId: etapaEfetiva(pid, doc, aprov, z, conteudo)?.id ?? null,
      online: m.estaOnline(pid),
      visto: doc.visto?.[0] ?? perfil.criadoEm,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, conteudo]);
}
