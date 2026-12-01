// Mapa da jornada: trilha em zigue-zague, de baixo (Etapa 1) para cima (Etapa 6),
// com as etapas como ilhas ligadas por um caminho luminoso e pontilhado.
import { Users } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { EtapaC } from "../lib/conteudo";
import { Avatar, estilo } from "./comum";
import type { JogadorMapa } from "./contexto";
import { movimentoReduzido, tocar } from "./efeitos";
import { IconeEtapa } from "./icones";

const PASSO = 210;
const TOPO = 150;
const BASE = 190;
const XS = [0.5, 0.74, 0.28, 0.72, 0.3, 0.68, 0.34, 0.7];
const VISIVEIS = 4;

interface Ponto2 {
  x: number;
  y: number;
}

function montarCaminho(pos: Ponto2[]): string {
  if (!pos.length) return "";
  const k = PASSO * 0.58;
  let d = `M ${pos[0].x} ${pos[0].y + 110} L ${pos[0].x} ${pos[0].y}`;
  for (let i = 1; i < pos.length; i++) {
    const a = pos[i - 1];
    const b = pos[i];
    d += ` C ${a.x} ${a.y - k}, ${b.x} ${b.y + k}, ${b.x} ${b.y}`;
  }
  const u = pos[pos.length - 1];
  return `${d} L ${u.x} ${u.y - 90}`;
}

/** Comprimento do caminho em que ele passa por cada ilha. */
function comprimentosNasIlhas(path: SVGPathElement, pos: Ponto2[]): number[] {
  const total = path.getTotalLength();
  const out: number[] = [];
  let inicio = 0;
  for (const p of pos) {
    let melhor = inicio;
    let dist = Infinity;
    for (let l = inicio; l <= total; l += 4) {
      const q = path.getPointAtLength(l);
      const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
      if (d < dist) {
        dist = d;
        melhor = l;
      }
      if (d > dist + 40_000) break;
    }
    out.push(melhor);
    inicio = melhor;
  }
  return out;
}

function estrelas(largura: number, altura: number) {
  let s = 7;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  return Array.from({ length: Math.round((largura * altura) / 9000) }, (_, i) => ({
    x: rnd() * largura,
    y: rnd() * altura,
    r: rnd() * 1.3 + 0.3,
    o: rnd() * 0.6 + 0.2,
    piscar: i % 5 === 0,
  }));
}

export interface PropsTrilha {
  etapas: EtapaC[];
  jogadores: JogadorMapa[];
  euPid?: string | null;
  euEtapa?: string | null;
  /** etapa de onde o meu avatar está saindo (dispara a caminhada) */
  andandoDe?: string | null;
  aoTerminarCaminhada?: () => void;
  aoTocarEtapa: (e: EtapaC) => void;
  aoTocarJogador?: (pid: string) => void;
  focarEtapa?: string | null;
  /** rola a página até a etapa do jogador ao abrir (o mapa do líder não rola) */
  rolarAoAbrir?: boolean;
}

export function Trilha(props: PropsTrilha) {
  const { etapas, jogadores, euPid, euEtapa, andandoDe } = props;
  const caixa = useRef<HTMLDivElement>(null);
  const caminho = useRef<SVGPathElement>(null);
  const [largura, setLargura] = useState(380);
  const [posEu, setPosEu] = useState<Ponto2 | null>(null);
  const [andando, setAndando] = useState(false);

  useLayoutEffect(() => {
    const el = caixa.current;
    if (!el) return;
    setLargura(Math.round(el.getBoundingClientRect().width) || 380);
    const ro = new ResizeObserver(([e]) => setLargura(Math.round(e.contentRect.width) || 380));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = etapas.length;
  const altura = TOPO + BASE + Math.max(0, n - 1) * PASSO;
  const pos = useMemo(
    () => etapas.map((_, i) => ({ x: Math.round(largura * XS[i % XS.length]), y: altura - BASE - i * PASSO })),
    [etapas, largura, altura],
  );
  const d = useMemo(() => montarCaminho(pos), [pos]);
  const ceu = useMemo(() => estrelas(largura, altura), [largura, altura]);

  const porEtapa = useMemo(() => {
    const mapa = new Map<string, JogadorMapa[]>();
    for (const j of jogadores) {
      if (!j.etapaId || j.pid === euPid) continue;
      const l = mapa.get(j.etapaId) ?? [];
      l.push(j);
      mapa.set(j.etapaId, l);
    }
    for (const l of mapa.values()) l.sort((a, b) => Number(b.online) - Number(a.online) || b.visto - a.visto);
    return mapa;
  }, [jogadores, euPid]);

  const contagem = (id: string) => jogadores.filter((j) => j.etapaId === id).length;
  const eu = jogadores.find((j) => j.pid === euPid);
  const idxEu = etapas.findIndex((e) => e.id === euEtapa);

  // Rola até a etapa em foco (a do jogador) ao abrir.
  const focoInicial = props.focarEtapa ?? euEtapa;
  useEffect(() => {
    if (props.rolarAoAbrir === false) return;
    const i = etapas.findIndex((e) => e.id === focoInicial);
    const el = caixa.current;
    if (!el) return;
    const alvo = i >= 0 ? pos[i].y : altura - BASE;
    const topo = el.getBoundingClientRect().top + window.scrollY + alvo - window.innerHeight * 0.55;
    window.scrollTo({ top: Math.max(0, topo), behavior: "auto" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focoInicial, largura]);

  // Caminhada do avatar pelo caminho até a nova etapa.
  useEffect(() => {
    if (!andandoDe || !euEtapa || andandoDe === euEtapa) return;
    const path = caminho.current;
    const i0 = etapas.findIndex((e) => e.id === andandoDe);
    const i1 = etapas.findIndex((e) => e.id === euEtapa);
    if (!path || i0 < 0 || i1 < 0 || movimentoReduzido()) {
      props.aoTerminarCaminhada?.();
      return;
    }
    const L = comprimentosNasIlhas(path, pos);
    const a = L[i0];
    const b = L[i1];
    const dur = Math.min(2600, 900 + Math.abs(i1 - i0) * 420);
    const t0 = performance.now();
    let raf = 0;
    let ultimoPasso = 0;
    setAndando(true);
    const el = caixa.current;
    if (el) {
      const topo = el.getBoundingClientRect().top + window.scrollY + pos[i1].y - window.innerHeight * 0.5;
      window.scrollTo({ top: Math.max(0, topo), behavior: "smooth" });
    }
    const anim = (agora: number) => {
      const t = Math.min(1, (agora - t0) / dur);
      const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const p = path.getPointAtLength(a + (b - a) * e);
      setPosEu({ x: p.x, y: p.y });
      if (agora - ultimoPasso > 190) {
        tocar("passo");
        ultimoPasso = agora;
      }
      if (t < 1) raf = requestAnimationFrame(anim);
      else {
        setPosEu(null);
        setAndando(false);
        props.aoTerminarCaminhada?.();
      }
    };
    raf = requestAnimationFrame(anim);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [andandoDe, euEtapa]);

  const gradiente = etapas.map((e, i) => ({ offset: (altura - pos[i].y) / altura, cor: e.cor }));
  const progressoEu = idxEu >= 0 ? (altura - pos[idxEu].y + 40) / altura : 0;

  return (
    <div className="trilha" ref={caixa} style={{ height: altura }}>
      <svg className="trilha-svg" width={largura} height={altura} aria-hidden="true">
        <defs>
          <linearGradient id="gCaminho" gradientUnits="userSpaceOnUse" x1="0" y1={altura} x2="0" y2="0">
            {gradiente.map((g, i) => (
              <stop key={i} offset={Math.max(0, Math.min(1, g.offset))} stopColor={g.cor} />
            ))}
          </linearGradient>
          <linearGradient id="gFeito" gradientUnits="userSpaceOnUse" x1="0" y1={altura} x2="0" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="1" />
            <stop offset={Math.max(0, Math.min(1, progressoEu))} stopColor="#fff" stopOpacity="1" />
            <stop offset={Math.max(0, Math.min(1, progressoEu + 0.0001))} stopColor="#fff" stopOpacity="0.35" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.35" />
          </linearGradient>
          <mask id="mFeito">
            <rect width={largura} height={altura} fill="url(#gFeito)" />
          </mask>
          <filter id="fBrilho" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
        </defs>
        {ceu.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} className={s.piscar ? "piscar" : undefined} />
        ))}
        <g mask="url(#mFeito)">
          <path d={d} className="caminho-brilho" stroke="url(#gCaminho)" filter="url(#fBrilho)" />
          <path d={d} className="caminho-base" />
          <path d={d} className="caminho-pontos" stroke="url(#gCaminho)" ref={caminho} />
        </g>
      </svg>

      {etapas.map((e, i) => {
        const p = pos[i];
        const lado = p.x < largura / 2 ? 1 : -1;
        const outros = porEtapa.get(e.id) ?? [];
        const extras = outros.length - VISIVEIS;
        const qtd = contagem(e.id);
        const minha = e.id === euEtapa;
        return (
          <div key={e.id}>
            <button
              className={`ilha ${minha ? "minha" : ""}`}
              style={estilo({ left: p.x, top: p.y, "--cor": e.cor })}
              onClick={() => {
                tocar("toque");
                props.aoTocarEtapa(e);
              }}
              aria-label={`Etapa ${e.numero}: ${e.nome}. ${qtd} ${qtd === 1 ? "pessoa" : "pessoas"} aqui.`}
            >
              <span className="ilha-sombra" />
              <span className="ilha-anel" />
              <span className="ilha-disco">
                <IconeEtapa nome={String(e.icone)} tamanho={46} />
              </span>
              <span className="ilha-num">{e.numero}</span>
              <span className="ilha-qtd">
                <Users size={12} strokeWidth={2.6} /> {qtd}
              </span>
            </button>
            <div className="ilha-rotulo" style={estilo({ left: p.x, top: p.y + 70, "--cor": e.cor })}>
              <small>ETAPA {e.numero}</small>
              <strong>{e.nome}</strong>
            </div>
            {outros.length > 0 && (
              <div
                className={`ilha-grupo ${lado < 0 ? "esquerda" : ""}`}
                style={{ left: p.x + lado * 74, top: p.y - 6 }}
              >
                {outros.slice(0, VISIVEIS).map((j) => (
                  <button
                    key={j.pid}
                    className="grupo-item"
                    onClick={() => (props.aoTocarJogador ? props.aoTocarJogador(j.pid) : props.aoTocarEtapa(e))}
                    aria-label={`${j.nome}${j.online ? ", online agora" : ""}`}
                  >
                    <Avatar nome={j.nome} cor={j.cor} tamanho={34} online={j.online} />
                  </button>
                ))}
                {extras > 0 && (
                  <button className="grupo-mais" onClick={() => props.aoTocarEtapa(e)} aria-label={`mais ${extras} pessoas`}>
                    +{extras}
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}

      {eu && (posEu || idxEu >= 0) && (
        <div
          className={`eu-marcador ${andando ? "andando" : ""}`}
          style={posEu ? { left: posEu.x, top: posEu.y - 18 } : { left: pos[idxEu].x, top: pos[idxEu].y - 84 }}
        >
          {!andando && <span className="voce-aqui">VOCÊ ESTÁ AQUI</span>}
          <Avatar nome={eu.nome} cor={eu.cor} tamanho={52} online={eu.online} voce />
        </div>
      )}
    </div>
  );
}
