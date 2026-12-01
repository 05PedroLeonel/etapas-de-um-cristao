// A etapa, pergunta por pergunta: o membro lê em voz alta e responde na conversa,
// o líder envia a resposta e ela aparece aqui. No fim, a pergunta final dá os pontos.
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronLeft, MessageCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as Acoes from "../lib/acoes";
import type { EtapaC } from "../lib/conteudo";
import { PERGUNTA_FINAL, pontosDo, RESULTADOS, ROTULOS, type Resultado } from "../lib/pontos";
import { passosDaEtapa, type Liberada, type VisaoMembro } from "../lib/visao";
import { Contador, useAvisar, Versiculos } from "../ui/comum";
import { useConfigPontos, useMotor } from "../ui/contexto";
import { confete, tocar, vibrar } from "../ui/efeitos";
import { IconePonto } from "../ui/icones";
import { TrilhaEtapa } from "../ui/trilhaEtapa";

export function TelaEtapa({
  visao,
  etapa,
  membros,
  liberadas,
  online,
  voltar,
}: {
  visao: VisaoMembro;
  etapa: EtapaC;
  membros: VisaoMembro[];
  liberadas: Map<string, Liberada>;
  online: (pid: string) => boolean;
  voltar: () => void;
}) {
  const p = visao.posicao;
  const naEtapa = membros.filter((v) => v.etapaId === etapa.id);
  const chave = p ? `${p.indice}|${p.final}|${p.concluida}` : "";

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [chave]);

  return (
    <div className="tela-etapa">
      <header className="cabecalho-etapa">
        <button className="botao-icone" onClick={voltar} aria-label="Voltar ao caminho">
          <ChevronLeft size={24} />
        </button>
        <div className="cabecalho-etapa-textos">
          <small>ETAPA {etapa.numero}</small>
          <strong>{etapa.nome}</strong>
        </div>
      </header>
      <TrilhaEtapa etapa={etapa} membros={naEtapa} euPid={visao.pid} online={online} />
      {!p ? null : p.concluida ? (
        <Resultado visao={visao} etapa={etapa} voltar={voltar} />
      ) : p.final ? (
        <PerguntaFinal visao={visao} etapa={etapa} />
      ) : (
        <CartaoPergunta visao={visao} etapa={etapa} liberadas={liberadas} />
      )}
    </div>
  );
}

function CartaoPergunta({ visao, etapa, liberadas }: { visao: VisaoMembro; etapa: EtapaC; liberadas: Map<string, Liberada> }) {
  const m = useMotor();
  const passos = passosDaEtapa(etapa);
  const p = visao.posicao!;
  const passo = passos[p.indice];
  const liberada = passo ? liberadas.get(passo.pergunta.id) : undefined;
  const parte = passo ? etapa.pontos.findIndex((x) => x.id === passo.ponto.id) : -1;
  const doPonto = passo ? passo.ponto.perguntas.findIndex((q) => q.id === passo.pergunta.id) : -1;

  // Avisa (som e vibração) quando a resposta do líder chega enquanto a pessoa está na pergunta.
  const antes = useRef<{ id?: string; tinha: boolean }>({ tinha: false });
  useEffect(() => {
    const id = passo?.pergunta.id;
    if (antes.current.id === id && !antes.current.tinha && liberada) {
      tocar("ok");
      vibrar(80);
    }
    antes.current = { id, tinha: !!liberada };
  }, [passo?.pergunta.id, liberada]);

  if (!passo) return null;
  const ultima = p.indice === passos.length - 1;
  const ir = (i: number) => {
    tocar("toque");
    const alvo = passos[i];
    Acoes.irPara(m, etapa.id, alvo ? alvo.pergunta.id : null);
  };

  return (
    <>
      <article className="cartao cartao-pergunta" key={passo.pergunta.id}>
        <div className="pergunta-meta">
          <span className="tag">
            <IconePonto nome={passo.ponto.icone} tamanho={14} /> PARTE {parte + 1} DE {etapa.pontos.length} ·{" "}
            {passo.ponto.palavra}
          </span>
          <span className="pergunta-contagem">
            Pergunta {p.indice + 1} de {passos.length}
          </span>
        </div>
        {passo.ponto.descricao && doPonto === 0 && <p className="ponto-descricao">{passo.ponto.descricao}</p>}
        {passo.ponto.descricao && doPonto > 0 && (
          <details className="ponto-descricao-dobra">
            <summary>Sobre {passo.ponto.palavra}</summary>
            <p className="ponto-descricao">{passo.ponto.descricao}</p>
          </details>
        )}
        <Versiculos lista={passo.ponto.versiculos} />
        {passo.ponto.extra && passo.ponto.extra.cards.length > 0 && (
          <details className="extra">
            <summary>{passo.ponto.extra.titulo}</summary>
            <div className="extra-cards">
              {passo.ponto.extra.cards.map((c) => (
                <div key={c.titulo} className="extra-card">
                  <strong>{c.titulo}</strong>
                  <p>{c.texto}</p>
                </div>
              ))}
            </div>
          </details>
        )}
        <h2 className="pergunta-texto">{passo.pergunta.texto}</h2>
        <p className="pergunta-dica">
          <MessageCircle size={16} /> Leia em voz alta e responda na conversa.
        </p>
      </article>

      <section className={`resposta-lider ${liberada ? "chegou" : "esperando"}`} aria-live="polite">
        {liberada ? (
          <>
            <small>RESPOSTA DO LÍDER</small>
            <p>{liberada.texto}</p>
          </>
        ) : (
          <p className="esperando-texto">
            <span className="pulso" aria-hidden="true" /> Aguardando o líder enviar a resposta…
          </p>
        )}
      </section>

      <nav className="navegacao-pergunta">
        <button className="botao fantasma" disabled={p.indice === 0} onClick={() => ir(p.indice - 1)}>
          <ArrowLeft size={18} /> Anterior
        </button>
        <button className="botao primario" disabled={!liberada} onClick={() => ir(p.indice + 1)}>
          {ultima ? "Pergunta final" : "Próxima"} <ArrowRight size={18} />
        </button>
      </nav>
    </>
  );
}

function PerguntaFinal({ visao, etapa }: { visao: VisaoMembro; etapa: EtapaC }) {
  const m = useMotor();
  const avisar = useAvisar();
  const cfg = useConfigPontos();
  const [escolha, setEscolha] = useState<Resultado | null>(null);
  const passos = passosDaEtapa(etapa);
  return (
    <>
      <article className="cartao cartao-final">
        <span className="tag verde">PERGUNTA FINAL</span>
        <h2 className="pergunta-texto">{PERGUNTA_FINAL}</h2>
        <div className="chips">
          {etapa.pontos.map((pt) => (
            <span key={pt.id} className="chip">
              <IconePonto nome={pt.icone} tamanho={14} /> {pt.palavra}
            </span>
          ))}
        </div>
        <div className="opcoes-final" role="radiogroup" aria-label="Sua resposta">
          {RESULTADOS.map((r) => (
            <button
              key={r}
              role="radio"
              aria-checked={escolha === r}
              className={`opcao-final ${escolha === r ? "ativa" : ""}`}
              onClick={() => {
                tocar("toque");
                setEscolha(r);
              }}
            >
              <span className="opcao-bolinha" aria-hidden="true" />
              <span className="opcao-texto">{ROTULOS[r]}</span>
              <span className="opcao-pontos">+{pontosDo(r, cfg)}</span>
            </button>
          ))}
        </div>
        <button
          className="botao primario largo"
          disabled={!escolha}
          onClick={() => {
            if (!escolha) return;
            const r = Acoes.responderFinal(m, etapa.id, escolha);
            if (r.repetida) {
              avisar({ texto: "Você já respondeu esta etapa nesta rodada.", tipo: "info" });
              return;
            }
            tocar("conquista");
            vibrar([40, 60, 90]);
            confete({ quantidade: 140 });
          }}
        >
          Responder
        </button>
        <p className="dica pequena centro">Só você e os líderes veem a sua resposta.</p>
      </article>
      <nav className="navegacao-pergunta">
        <button
          className="botao fantasma"
          disabled={!passos.length}
          onClick={() => {
            tocar("toque");
            const ultimo = passos[passos.length - 1];
            if (ultimo) Acoes.irPara(m, etapa.id, ultimo.pergunta.id);
          }}
        >
          <ArrowLeft size={18} /> Voltar
        </button>
        <span />
      </nav>
      {visao.pontos > 0 && <p className="dica centro">Você tem {visao.pontos} pontos até agora.</p>}
    </>
  );
}

function Resultado({ visao, etapa, voltar }: { visao: VisaoMembro; etapa: EtapaC; voltar: () => void }) {
  const f = visao.finalDaRodada;
  return (
    <article className="cartao cartao-resultado">
      <CheckCircle2 size={44} className="resultado-icone" />
      <span className="tag verde">ETAPA {etapa.numero} CONCLUÍDA</span>
      {f ? (
        <>
          <strong className="pontos-ganhos">
            +<Contador valor={f.pontos} /> pontos
          </strong>
          <p>
            Você respondeu: <b>{ROTULOS[f.resultado]}</b>
          </p>
        </>
      ) : (
        <strong className="pontos-ganhos pequeno">Etapa concluída</strong>
      )}
      <p className="pontos-total">
        Total: <b>{visao.pontos}</b> pontos
      </p>
      <p className="dica">
        Isso é para conversar, não para comparar. O que importa é ser sincero e continuar crescendo nos detalhes.
      </p>
      <button className="botao contorno largo" onClick={voltar}>
        <ChevronLeft size={18} /> Voltar ao caminho
      </button>
    </article>
  );
}
