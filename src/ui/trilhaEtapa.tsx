// Trilha de uma etapa: as partes em linha (como paradas de um caminho) e a pergunta final.
// Cada personagem aparece na parte em que está. Usada pelo jogador e pelo painel do líder.
import { Check, Flag } from "lucide-react";
import { useEffect, useRef } from "react";
import type { EtapaC } from "../lib/conteudo";
import { passosDaEtapa, type VisaoMembro } from "../lib/visao";
import { Personagem, primeiroNome } from "./comum";
import { IconePonto } from "./icones";

const FINAL = "__final__";
const MAX_POR_COLUNA = 5;

export function TrilhaEtapa({
  etapa,
  membros,
  euPid,
  online,
  lider,
  aoTocarMembro,
}: {
  etapa: EtapaC;
  /** membros que estão nesta etapa */
  membros: VisaoMembro[];
  euPid?: string | null;
  online?: (pid: string) => boolean;
  /** no painel do líder todos aparecem com o nome */
  lider?: boolean;
  aoTocarMembro?: (pid: string) => void;
}) {
  const caixa = useRef<HTMLDivElement>(null);
  const passos = passosDaEtapa(etapa);
  const eu = membros.find((v) => v.pid === euPid);
  const minha = eu?.posicao;

  const colunaDe = (v: VisaoMembro) => (!v.posicao ? null : v.posicao.final ? FINAL : v.posicao.pontoId);
  const porColuna = new Map<string, VisaoMembro[]>();
  for (const v of membros) {
    const c = colunaDe(v);
    if (!c) continue;
    const l = porColuna.get(c) ?? [];
    l.push(v);
    porColuna.set(c, l);
  }
  // o próprio jogador sempre primeiro; depois quem está online
  for (const l of porColuna.values())
    l.sort((a, b) => Number(b.pid === euPid) - Number(a.pid === euPid) || Number(online?.(b.pid)) - Number(online?.(a.pid)));

  const estadoParte = (pontoId: string): "feito" | "atual" | "futuro" | "" => {
    if (!minha) return "";
    if (minha.final) return "feito";
    const meus = passos.filter((p) => p.ponto.id === pontoId).map((p) => p.indice);
    if (!meus.length) return minha.indice > 0 ? "feito" : "futuro";
    if (meus.includes(minha.indice)) return "atual";
    return Math.max(...meus) < minha.indice ? "feito" : "futuro";
  };
  const estadoFinal = !minha ? "" : minha.concluida ? "feito" : minha.final ? "atual" : "futuro";
  const primeiraComGente = [...etapa.pontos.map((p) => p.id), FINAL].find((id) => porColuna.has(id)) ?? null;
  const atual = minha ? (minha.final ? FINAL : minha.pontoId) : primeiraComGente;

  useEffect(() => {
    const el = caixa.current?.querySelector<HTMLElement>('[data-atual="1"]');
    const trilho = caixa.current;
    if (!el || !trilho) return;
    const r = el.getBoundingClientRect();
    const rt = trilho.getBoundingClientRect();
    const alvo = trilho.scrollLeft + (r.left - rt.left) - trilho.clientWidth / 2 + r.width / 2;
    trilho.scrollTo({ left: Math.max(0, alvo), behavior: "smooth" });
  }, [atual]);

  const colunas = [
    ...etapa.pontos.map((p) => ({
      id: p.id,
      nome: p.palavra,
      icone: <IconePonto nome={p.icone} tamanho={18} />,
      estado: estadoParte(p.id),
    })),
    { id: FINAL, nome: "FINAL", icone: <Flag size={17} strokeWidth={2.4} />, estado: estadoFinal },
  ];

  return (
    <div className={`trilha-etapa ${lider ? "lider" : ""}`} ref={caixa}>
      <ol>
        {colunas.map((c) => {
          const gente = porColuna.get(c.id) ?? [];
          const extras = gente.length - MAX_POR_COLUNA;
          return (
            <li key={c.id} className={`trilha-coluna ${c.estado} ${gente.length ? "com-gente" : ""}`}>
              <div className="trilha-gente">
                {gente.slice(0, MAX_POR_COLUNA).map((v) => {
                  const fig = (
                    <Personagem
                      nome={v.nome}
                      cor={v.cor}
                      tamanho={v.pid === euPid ? 38 : lider ? 30 : 22}
                      voce={v.pid === euPid}
                      online={online?.(v.pid)}
                      feito={v.posicao?.concluida}
                      rotulo={lider || v.pid === euPid ? (v.pid === euPid ? "Você" : primeiroNome(v.nome)) : undefined}
                    />
                  );
                  return aoTocarMembro ? (
                    <button key={v.pid} className="trilha-pessoa" onClick={() => aoTocarMembro(v.pid)}>
                      {fig}
                    </button>
                  ) : (
                    <span key={v.pid} className="trilha-pessoa">
                      {fig}
                    </span>
                  );
                })}
                {extras > 0 && <span className="trilha-mais">+{extras}</span>}
              </div>
              <span className="trilha-marco" data-atual={c.id === atual ? "1" : undefined}>
                <span className="trilha-bola">{c.estado === "feito" ? <Check size={18} strokeWidth={3} /> : c.icone}</span>
              </span>
              <span className="trilha-nome">{c.nome}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
