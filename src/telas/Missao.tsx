// Tela da missão: palavra, descrição, versículos e as perguntas uma por vez.
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronLeft, MessageCircleHeart, PenLine, Trophy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as Acoes from "../lib/acoes";
import { MAX_RESPOSTA } from "../lib/acoes";
import * as A from "../lib/armazenamento";
import type { CardExtra, EtapaC, Pergunta } from "../lib/conteudo";
import type { Reflexao, RespostaLider, VisaoMembro } from "../lib/visao";
import { dataCurta, dataHora, estilo, useGanho, Vazio, Versiculos } from "../ui/comum";
import { useConfigXp, useConteudo, useMotor } from "../ui/contexto";
import { confete, tocar, vibrar } from "../ui/efeitos";
import { IconePonto } from "../ui/icones";
import type { Navegar } from "./Jogo";

export function Missao({
  pontoId,
  perguntaInicial,
  visao,
  trocar,
  verEtapa,
  voltar,
}: {
  pontoId: string;
  perguntaInicial?: string;
  visao: VisaoMembro;
  trocar: Navegar;
  verEtapa: (etapaId: string) => void;
  voltar: () => void;
}) {
  const conteudo = useConteudo();
  const ponto = conteudo.ponto.get(pontoId);
  const etapa = conteudo.etapaDoPonto.get(pontoId);
  const perguntas = ponto?.perguntas ?? [];
  const [idx, setIdx] = useState(() => {
    if (perguntaInicial) {
      const i = perguntas.findIndex((q) => q.id === perguntaInicial);
      if (i >= 0) return i;
    }
    const i = perguntas.findIndex((q) => !visao.reflexoes.get(q.id)?.refletiu);
    return i >= 0 ? i : 0;
  });
  const [celebrar, setCelebrar] = useState<number | null>(null);

  if (!ponto || !etapa)
    return <Vazio titulo="Essa missão não existe mais" texto={<button className="link" onClick={voltar}>Voltar</button>} />;

  const q = perguntas[Math.min(idx, perguntas.length - 1)];
  const feitas = perguntas.filter((p) => visao.reflexoes.get(p.id)?.refletiu).length;
  const completa = perguntas.length > 0 && feitas === perguntas.length;
  const proximaMissao = (() => {
    const lista = etapa.pontos;
    const i = lista.findIndex((p) => p.id === ponto.id);
    return lista.slice(i + 1).find((p) => visao.missoes.get(p.id)?.status !== "concluida") ?? lista[i + 1];
  })();

  return (
    <div className="tela missao" style={estilo({ "--cor": etapa.cor })}>
      <header className="missao-topo">
        <button className="botao-icone voltar" onClick={voltar} aria-label="Voltar">
          <ChevronLeft size={24} />
        </button>
        <span className="missao-etapa">
          ETAPA {etapa.numero} · {etapa.nome.toUpperCase()}
        </span>
        <div className="missao-palavra">
          <span className={`medalha-mini grande ${completa ? "ganha" : ""}`}>
            <IconePonto nome={ponto.icone} tamanho={30} />
          </span>
          <h1>{ponto.palavra}</h1>
        </div>
        <p>{ponto.descricao}</p>
        <Versiculos lista={ponto.versiculos} cor={etapa.cor} />
      </header>

      {ponto.extra && ponto.extra.cards.length > 0 && <CardsExtra titulo={ponto.extra.titulo} cards={ponto.extra.cards} />}

      {perguntas.length === 0 ? (
        <Vazio titulo="Essa missão ainda não tem perguntas" />
      ) : (
        <>
          <nav className="pergunta-nav" aria-label="Perguntas">
            {perguntas.map((p, i) => {
              const r = visao.reflexoes.get(p.id);
              return (
                <button
                  key={p.id}
                  className={`${i === idx ? "atual" : ""} ${r?.refletiu ? "feita" : ""}`}
                  onClick={() => setIdx(i)}
                  aria-label={`Pergunta ${i + 1}${r?.refletiu ? " (refletida)" : ""}`}
                  aria-current={i === idx}
                >
                  {r?.refletiu ? <Check size={14} strokeWidth={3} /> : i + 1}
                </button>
              );
            })}
          </nav>
          <CartaoPergunta
            key={q.id}
            pergunta={q}
            indice={idx}
            total={perguntas.length}
            etapa={etapa}
            reflexao={visao.reflexoes.get(q.id)}
            resposta={visao.respostasLider.get(q.id)}
            lidaEm={visao.lidas[`r:${q.id}`] ?? 0}
            aoAnterior={() => setIdx((i) => Math.max(0, i - 1))}
            aoProxima={() => {
              if (idx < perguntas.length - 1) setIdx(idx + 1);
              else verEtapa(etapa.id);
            }}
            aoConcluirMissao={(xp) => setCelebrar(xp)}
          />
          {completa && (
            <div className="missao-completa surgir">
              <CheckCircle2 size={22} /> Missão concluída. Você pode editar suas respostas quando quiser.
            </div>
          )}
        </>
      )}

      {celebrar !== null && (
        <div className="conquista" role="dialog" aria-modal="true" aria-label="Missão concluída">
          <div className="raios" />
          <div className="conquista-conteudo surgir" style={estilo({ "--cor": etapa.cor })}>
            <small>CONQUISTA</small>
            <div className="medalha-grande">
              <IconePonto nome={ponto.icone} tamanho={58} />
            </div>
            <h2>Missão concluída!</h2>
            <p className="conquista-palavra">{ponto.palavra}</p>
            {celebrar > 0 && <span className="conquista-xp">+{celebrar} XP</span>}
            <div className="conquista-acoes">
              {proximaMissao && proximaMissao.id !== ponto.id ? (
                <button
                  className="botao grande primario"
                  onClick={() => {
                    setCelebrar(null);
                    trocar({ t: "missao", pontoId: proximaMissao.id });
                  }}
                >
                  Próxima missão <ArrowRight size={20} />
                </button>
              ) : (
                <button
                  className="botao grande primario"
                  onClick={() => {
                    setCelebrar(null);
                    verEtapa(etapa.id);
                  }}
                >
                  <Trophy size={20} /> Ver a etapa
                </button>
              )}
              <button className="link" onClick={() => setCelebrar(null)}>
                Ficar aqui
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CartaoPergunta({
  pergunta,
  indice,
  total,
  etapa,
  reflexao,
  resposta,
  lidaEm,
  aoAnterior,
  aoProxima,
  aoConcluirMissao,
}: {
  pergunta: Pergunta;
  indice: number;
  total: number;
  etapa: EtapaC;
  reflexao?: Reflexao;
  resposta?: RespostaLider;
  lidaEm: number;
  aoAnterior: () => void;
  aoProxima: () => void;
  aoConcluirMissao: (xp: number) => void;
}) {
  const m = useMotor();
  const c = useConfigXp();
  const ganho = useGanho();
  const chaveRasc = `rasc.${m.celula.id}.${m.eu?.pid}.${pergunta.id}`;
  const salvo = reflexao?.texto ?? "";
  const [texto, setTexto] = useState(() => A.ler<string>(chaveRasc) ?? salvo);
  const [rascunhoSalvo, setRascunhoSalvo] = useState(false);
  const [acabouDe, setAcabouDe] = useState(false);
  const refletiu = !!reflexao?.refletiu;
  const mudou = texto.trim() !== salvo.trim();
  const leuRef = useRef(false);

  useEffect(() => {
    if (!mudou) {
      A.apagar(chaveRasc);
      setRascunhoSalvo(false);
      return;
    }
    const t = setTimeout(() => {
      A.gravar(chaveRasc, texto);
      setRascunhoSalvo(true);
    }, 500);
    return () => clearTimeout(t);
  }, [texto, mudou, chaveRasc]);

  // Ler a resposta do líder (+XP uma vez por resposta)
  useEffect(() => {
    if (!resposta || lidaEm >= resposta.t || leuRef.current) return;
    leuRef.current = true;
    const t = setTimeout(() => {
      const r = Acoes.lerRespostaLider(m, pergunta.id, resposta.t);
      ganho(r.xp);
    }, 900);
    return () => clearTimeout(t);
  }, [resposta, lidaEm, m, pergunta.id, ganho]);

  const salvar = () => {
    const r = Acoes.refletir(m, pergunta.id, texto);
    A.apagar(chaveRasc);
    setRascunhoSalvo(false);
    vibrar(25);
    if (r.missaoConcluida) {
      tocar("conquista");
      confete({ cores: [etapa.cor, "#F2C14E", "#F7F3EC", "#E0662F"] });
      vibrar([50, 40, 80]);
      aoConcluirMissao(r.xp);
      return;
    }
    tocar("ok");
    ganho(r.xp);
    if (!refletiu) {
      setAcabouDe(true);
      setTimeout(() => {
        setAcabouDe(false);
        if (indice < total - 1) aoProxima();
      }, 900);
    }
  };

  const tamanho = texto.trim().length;
  return (
    <section className={`cartao-pergunta ${acabouDe ? "acabou" : ""}`} aria-labelledby={`perg-${pergunta.id}`}>
      <span className="pergunta-contagem">
        {indice + 1} de {total}
      </span>
      <h2 className="pergunta-texto" id={`perg-${pergunta.id}`}>
        {pergunta.texto}
      </h2>
      <label className="campo resposta">
        <span>
          <PenLine size={15} /> Sua resposta (opcional)
        </span>
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value.slice(0, MAX_RESPOSTA))}
          rows={4}
          placeholder="Escreva com sinceridade. Só você e os líderes veem."
        />
        <span className="campo-rodape">
          <span>
            {rascunhoSalvo
              ? "Rascunho salvo neste aparelho"
              : tamanho > 0 && tamanho < c.respostaMin
                ? `Mais ${c.respostaMin - tamanho} caracteres para o bônus de XP`
                : "Escrever vale XP bônus e o líder pode te responder."}
          </span>
          <span>
            {texto.length}/{MAX_RESPOSTA}
          </span>
        </span>
      </label>

      {!refletiu ? (
        <button className="botao grande primario largo refleti" onClick={salvar}>
          <CheckCircle2 size={22} /> Refleti sobre isso
        </button>
      ) : (
        <>
          <div className="refletido">
            <CheckCircle2 size={18} /> Você refletiu sobre isso
            {reflexao?.atualizadoEm ? ` · ${dataCurta(reflexao.atualizadoEm)}` : ""}
          </div>
          {mudou && (
            <button className="botao primario largo" onClick={salvar}>
              Salvar resposta
            </button>
          )}
        </>
      )}

      {resposta && (
        <div className="balao-lider surgir">
          <strong>
            <MessageCircleHeart size={18} /> Resposta do líder
          </strong>
          <p>{resposta.texto}</p>
          <small>{dataHora(resposta.t)}</small>
        </div>
      )}

      <div className="pergunta-acoes">
        <button className="botao secundario" onClick={aoAnterior} disabled={indice === 0}>
          <ArrowLeft size={18} /> Anterior
        </button>
        {refletiu && (
          <button className="botao claro" onClick={aoProxima}>
            {indice < total - 1 ? "Próxima" : "Concluir"} <ArrowRight size={18} />
          </button>
        )}
      </div>
      {!refletiu && <p className="dica centro pequena">Marque "Refleti sobre isso" para avançar.</p>}
    </section>
  );
}

function CardsExtra({ titulo, cards }: { titulo: string; cards: CardExtra[] }) {
  const trilho = useRef<HTMLDivElement>(null);
  const [atual, setAtual] = useState(0);
  return (
    <section className="cards-extra" aria-label={titulo}>
      <h3>{titulo}</h3>
      <div
        className="cards-trilho"
        ref={trilho}
        onScroll={(e) => {
          const el = e.currentTarget;
          const w = el.firstElementChild?.getBoundingClientRect().width ?? 1;
          setAtual(Math.round(el.scrollLeft / (w + 12)));
        }}
      >
        {cards.map((c, i) => (
          <article key={i} className="card-extra">
            <small>
              {i + 1}/{cards.length}
            </small>
            <strong>{c.titulo}</strong>
            <p>{c.texto}</p>
          </article>
        ))}
      </div>
      <div className="pontinhos">
        {cards.map((_, i) => (
          <button
            key={i}
            className={i === atual ? "ativo" : ""}
            aria-label={`Card ${i + 1}`}
            onClick={() => {
              const el = trilho.current;
              const w = el?.firstElementChild?.getBoundingClientRect().width ?? 0;
              el?.scrollTo({ left: i * (w + 12), behavior: "smooth" });
            }}
          />
        ))}
      </div>
    </section>
  );
}
