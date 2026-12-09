// A etapa, pergunta por pergunta. Reflexão: o membro lê em voz alta e responde na conversa.
// Alternativas: escolhe no celular e o site corrige quando o líder envia a resposta. Resposta livre:
// escreve no celular e o líder marca se acertou. No fim, a pergunta final também dá pontos.
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ListChecks,
  MessageCircle,
  PartyPopper,
  PenLine,
  Send,
  XCircle,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as Acoes from "../lib/acoes";
import { pontosDaPergunta, respondeNoCelular, type EtapaC, type Pergunta } from "../lib/conteudo";
import { PERGUNTA_FINAL, pontosDo, RESULTADOS, ROTULOS, type Resultado } from "../lib/pontos";
import { MAX_RESPOSTA_MEMBRO, passosDaEtapa, type Liberada, type RespostaMembro, type VisaoMembro } from "../lib/visao";
import { Contador, useAvisar, Versiculos } from "../ui/comum";
import { useAvanco, useConfigPontos, useMotor, usePassagens } from "../ui/contexto";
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
  const minha = passo ? visao.respostas.get(passo.pergunta.id) : undefined;
  const marca = passo ? visao.marcas.get(passo.pergunta.id) : undefined;

  // Avisa (som e vibração) quando a resposta do líder chega enquanto a pessoa está na pergunta.
  const antes = useRef<{ id?: string; tinha: boolean }>({ tinha: false });
  useEffect(() => {
    const id = passo?.pergunta.id;
    if (antes.current.id === id && !antes.current.tinha && liberada) {
      const acertou = passo?.pergunta.tipo === "alternativas" && liberada.c !== undefined && minha?.o === liberada.c;
      if (acertou) {
        tocar("conquista");
        vibrar([40, 60, 90]);
        confete({ quantidade: 80 });
      } else {
        tocar("ok");
        vibrar(80);
      }
    }
    antes.current = { id, tinha: !!liberada };
  }, [passo?.pergunta.id, passo?.pergunta.tipo, liberada, minha?.o]);

  // Resposta livre: avisa quando o líder marca que acertou.
  const marcaAntes = useRef<{ id?: string; ok?: boolean }>({});
  useEffect(() => {
    const id = passo?.pergunta.id;
    if (marcaAntes.current.id === id && marcaAntes.current.ok !== true && marca === true) {
      tocar("conquista");
      vibrar([40, 60, 90]);
      confete({ quantidade: 80 });
    }
    marcaAntes.current = { id, ok: marca };
  }, [passo?.pergunta.id, marca]);

  // Para onde a pessoa foi por último: voltando para reler, o celular não passa sozinho.
  const direcao = useRef<"frente" | "tras">("frente");
  const ir = (i: number) => {
    tocar("toque");
    direcao.current = i < p.indice ? "tras" : "frente";
    const alvo = passos[i];
    Acoes.irPara(m, etapa.id, alvo ? alvo.pergunta.id : null);
  };
  const irRef = useRef(ir);
  useEffect(() => {
    irRef.current = ir;
  });

  // "Passar todos": vale para quem já estava nesta pergunta quando o líder apertou. O relógio dos
  // documentos respeita a ordem dos acontecimentos: quem chegou depois do aperto fica onde está.
  const passagens = usePassagens();
  const marcaPassar = passo ? passagens.get(passo.pergunta.id) : undefined;
  const passouPor = useRef("");
  useEffect(() => {
    const id = passo?.pergunta.id;
    if (!id || !marcaPassar || marcaPassar <= p.t) return;
    const chave = `${id}:${marcaPassar}`;
    if (passouPor.current === chave) return;
    passouPor.current = chave;
    vibrar(40);
    irRef.current(p.indice + 1);
  }, [passo?.pergunta.id, marcaPassar, p.t, p.indice]);

  // Depois que a resposta chega, o celular conta alguns segundos e passa sozinho.
  const avanco = useAvanco();
  const [contagem, setContagem] = useState<{ id: string; desde: number } | null>(null);
  const [ficar, setFicar] = useState<string | null>(null);
  const idPergunta = passo?.pergunta.id;
  const temResposta = !!liberada;
  useEffect(() => {
    if (!idPergunta || !temResposta || !avanco || direcao.current === "tras" || ficar === idPergunta) {
      setContagem(null);
      return;
    }
    setContagem((c) => (c?.id === idPergunta ? c : { id: idPergunta, desde: Date.now() }));
  }, [idPergunta, temResposta, avanco, ficar]);

  if (!passo) return null;
  const ultima = p.indice === passos.length - 1;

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
        <DicaPergunta pergunta={passo.pergunta} />
        {passo.pergunta.tipo === "alternativas" && <Alternativas pergunta={passo.pergunta} minha={minha} liberada={liberada} />}
        {passo.pergunta.tipo === "livre" && (
          <RespostaLivre key={passo.pergunta.id} pergunta={passo.pergunta} minha={minha} liberada={liberada} />
        )}
        {respondeNoCelular(passo.pergunta) && (
          <ResultadoPergunta pergunta={passo.pergunta} minha={minha} liberada={liberada} marca={marca} />
        )}
      </article>

      {(!liberada || liberada.texto.trim()) && (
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
      )}

      {contagem && contagem.id === passo.pergunta.id && (
        <ContagemAvanco
          key={`${contagem.id}:${contagem.desde}`}
          desde={contagem.desde}
          segundos={avanco}
          ultima={ultima}
          aoTerminar={() => ir(p.indice + 1)}
          aoFicar={() => {
            tocar("toque");
            setFicar(passo.pergunta.id);
          }}
        />
      )}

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

const LETRAS = ["A", "B", "C", "D", "E", "F"];

/** "Indo para a próxima em 12 s", com uma barra que esvazia; no fim, passa sozinho. */
function ContagemAvanco({
  desde,
  segundos,
  ultima,
  aoTerminar,
  aoFicar,
}: {
  desde: number;
  segundos: number;
  ultima: boolean;
  aoTerminar: () => void;
  aoFicar: () => void;
}) {
  const total = segundos * 1000;
  const [resta, setResta] = useState(() => Math.max(0, desde + total - Date.now()));
  const terminar = useRef(aoTerminar);
  useEffect(() => {
    terminar.current = aoTerminar;
  });
  useEffect(() => {
    const t = setInterval(() => {
      const r = Math.max(0, desde + segundos * 1000 - Date.now());
      setResta(r);
      if (r <= 0) {
        clearInterval(t);
        terminar.current();
      }
    }, 250);
    return () => clearInterval(t);
  }, [desde, segundos]);
  const falta = Math.ceil(resta / 1000);
  return (
    <div className="contagem-avanco" role="timer">
      <div className="contagem-avanco-linha">
        <span>
          {ultima ? "Indo para a pergunta final" : "Indo para a próxima"} em <b>{falta} s</b>
        </span>
        <button className="contagem-avanco-ficar" onClick={aoFicar}>
          Ficar aqui
        </button>
      </div>
      <span className="contagem-avanco-barra" aria-hidden="true">
        <span style={{ transform: `scaleX(${total ? resta / total : 0})` }} />
      </span>
    </div>
  );
}

function DicaPergunta({ pergunta }: { pergunta: Pergunta }) {
  const pts = pontosDaPergunta(pergunta);
  const [icone, texto] =
    pergunta.tipo === "alternativas"
      ? [<ListChecks size={16} />, "Escolha uma alternativa. O site corrige quando o líder enviar a resposta."]
      : pergunta.tipo === "livre"
        ? [<PenLine size={16} />, "Escreva a sua resposta. O líder marca quem acertou."]
        : [<MessageCircle size={16} />, "Leia em voz alta e responda na conversa."];
  return (
    <p className="pergunta-dica">
      {icone}
      <span className="pergunta-dica-texto">{texto}</span>
      {pts > 0 && <span className="selo-pontos">+{pts} pts</span>}
    </p>
  );
}

function Alternativas({ pergunta, minha, liberada }: { pergunta: Pergunta; minha?: RespostaMembro; liberada?: Liberada }) {
  const m = useMotor();
  const avisar = useAvisar();
  const revelada = !!liberada;
  return (
    <div className="alternativas" role="radiogroup" aria-label="Alternativas">
      {(pergunta.opcoes ?? []).map((o, i) => {
        const escolhida = minha?.o === i;
        const certa = liberada?.c === i;
        const classe = revelada ? (certa ? "certa" : escolhida ? "errada" : "apagada") : escolhida ? "escolhida" : "";
        return (
          <button
            key={i}
            role="radio"
            aria-checked={escolhida}
            className={`alternativa ${classe}`}
            disabled={revelada}
            onClick={() => {
              if (Acoes.responderPergunta(m, pergunta.id, { o: i })) {
                tocar("toque");
                vibrar(15);
              } else avisar({ texto: "O líder já enviou a resposta desta pergunta.", tipo: "info" });
            }}
          >
            <span className="alternativa-letra">{LETRAS[i]}</span>
            <span className="alternativa-texto">{o}</span>
            {revelada && certa && <CheckCircle2 size={20} />}
            {revelada && escolhida && !certa && <XCircle size={20} />}
          </button>
        );
      })}
      {!revelada && (
        <p className="dica centro">
          {minha?.o !== undefined ? (
            <>
              <Check size={14} className="icone-texto" /> Resposta guardada. Dá para trocar até o líder enviar a resposta.
            </>
          ) : (
            "Toque na alternativa que você acha certa."
          )}
        </p>
      )}
    </div>
  );
}

function RespostaLivre({ pergunta, minha, liberada }: { pergunta: Pergunta; minha?: RespostaMembro; liberada?: Liberada }) {
  const m = useMotor();
  const avisar = useAvisar();
  const [texto, setTexto] = useState(minha?.t ?? "");
  const [editou, setEditou] = useState(false);
  // A resposta guardada pode chegar depois (aparelho abrindo): mostra ela se a pessoa ainda não digitou.
  useEffect(() => {
    if (!editou && minha?.t) setTexto(minha.t);
  }, [minha?.t, editou]);
  const revelada = !!liberada;
  const limpo = texto.trim();
  return (
    <form
      className="resposta-livre"
      onSubmit={(e) => {
        e.preventDefault();
        if (!limpo) return;
        if (Acoes.responderPergunta(m, pergunta.id, { t: limpo })) {
          setEditou(false);
          tocar("ok");
          avisar({ texto: "Resposta enviada.", tipo: "ok" });
        } else avisar({ texto: "O líder já enviou a resposta desta pergunta.", tipo: "info" });
      }}
    >
      <textarea
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setEditou(true);
        }}
        maxLength={MAX_RESPOSTA_MEMBRO}
        rows={3}
        placeholder="Escreva a sua resposta"
        disabled={revelada}
        aria-label="Sua resposta"
      />
      {!revelada && (!minha?.t || limpo !== minha.t) && (
        <button className="botao primario" disabled={!limpo}>
          <Send size={16} /> {minha?.t ? "Atualizar resposta" : "Enviar resposta"}
        </button>
      )}
      {revelada && !minha?.t && <p className="dica">Você não respondeu esta.</p>}
    </form>
  );
}

function ResultadoPergunta({
  pergunta,
  minha,
  liberada,
  marca,
}: {
  pergunta: Pergunta;
  minha?: RespostaMembro;
  liberada?: Liberada;
  marca?: boolean;
}) {
  const pts = pontosDaPergunta(pergunta);
  const acertou = (
    <div className="resultado-pergunta acertou surgir">
      <PartyPopper size={22} /> <strong>{pts > 0 ? `Acertou! +${pts} pontos` : "Acertou!"}</strong>
    </div>
  );
  if (pergunta.tipo === "alternativas") {
    if (!liberada || liberada.c === undefined) return null;
    if (minha?.o === liberada.c) return acertou;
    return (
      <div className="resultado-pergunta errou surgir">
        {minha?.o !== undefined ? "Não foi dessa vez. Bora para a próxima!" : "Você não respondeu esta."}
      </div>
    );
  }
  if (marca === true) return acertou;
  if (marca === false) return <div className="resultado-pergunta errou surgir">Não valeu ponto desta vez.</div>;
  if (minha?.t)
    return (
      <p className="dica centro">
        <Check size={14} className="icone-texto" /> Resposta enviada. O líder vai marcar se acertou
        {liberada ? "." : " (dá para mudar até ele enviar a resposta)."}
      </p>
    );
  return null;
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
