// Tela da fase: cabeçalho com a cor da etapa, missões e o termômetro no fim.
import { CheckCircle2, ChevronLeft, ChevronRight, Lock, MessageCircleHeart, Thermometer } from "lucide-react";
import { SELOS } from "../lib/xp";
import type { EstadoMissao, VisaoMembro } from "../lib/visao";
import { Barra, dataCurta, estilo, Selo, Vazio, Versiculos } from "../ui/comum";
import { useConteudo } from "../ui/contexto";
import { tocar } from "../ui/efeitos";
import { IconeEtapa, IconePonto } from "../ui/icones";
import type { Navegar } from "./Jogo";

export function RotuloStatus({ estado }: { estado: EstadoMissao }) {
  if (estado.temResposta)
    return (
      <span className={`status respondida ${estado.respostaNaoLida ? "nova" : ""}`}>
        <MessageCircleHeart size={14} /> Líder respondeu
      </span>
    );
  if (estado.status === "concluida")
    return (
      <span className="status concluida">
        <CheckCircle2 size={14} /> Concluída
      </span>
    );
  if (estado.status === "andamento")
    return (
      <span className="status andamento">
        Em andamento {estado.feitas}/{estado.total}
      </span>
    );
  return <span className="status nova">Nova</span>;
}

export function Fase({
  etapaId,
  visao,
  ir,
  voltar,
  aoVotar,
}: {
  etapaId: string;
  visao: VisaoMembro;
  ir: Navegar;
  voltar: () => void;
  aoVotar: (id: string) => void;
}) {
  const conteudo = useConteudo();
  const e = conteudo.etapa.get(etapaId);
  if (!e) return <Vazio titulo="Essa etapa não existe mais" texto={<button className="link" onClick={voltar}>Voltar</button>} />;
  const est = visao.etapas.get(e.id);
  const minha = visao.etapaAtual === e.id;
  const total = est?.total ?? 0;
  const feitas = est?.concluidas ?? 0;
  return (
    <div className="tela fase" style={estilo({ "--cor": e.cor })}>
      <header className="fase-topo">
        <button className="botao-icone voltar" onClick={voltar} aria-label="Voltar">
          <ChevronLeft size={24} />
        </button>
        <div className="fase-icone">
          <IconeEtapa nome={String(e.icone)} tamanho={54} />
        </div>
        <small>ETAPA {e.numero}</small>
        <h1>{e.nome}</h1>
        <p>{e.objetivo}</p>
        <div className="fase-progresso">
          <Barra valor={total ? feitas / total : 0} cor="#fff" rotulo="Missões concluídas" />
          <span>
            {feitas}/{total} missões
          </span>
        </div>
        {minha ? (
          <span className="tag-voce">
            <CheckCircle2 size={18} /> Você está aqui
          </span>
        ) : (
          <button className="botao claro" onClick={() => aoVotar(e.id)}>
            ESTOU AQUI
          </button>
        )}
      </header>
      <div className="missoes">
        {e.pontos.map((p, i) => {
          const st = visao.missoes.get(p.id);
          return (
            <article
              key={p.id}
              className={`cartao-missao ${st?.status ?? "nova"}`}
              style={estilo({ "--i": i })}
              role="button"
              tabIndex={0}
              onClick={() => {
                tocar("toque");
                ir({ t: "missao", pontoId: p.id });
              }}
              onKeyDown={(ev) => {
                if (ev.key === "Enter" || ev.key === " ") {
                  ev.preventDefault();
                  ir({ t: "missao", pontoId: p.id });
                }
              }}
            >
              <div className="cartao-missao-topo">
                <span className={`medalha-mini ${st?.status === "concluida" ? "ganha" : ""}`}>
                  <IconePonto nome={p.icone} tamanho={22} />
                </span>
                <div className="cartao-missao-titulo">
                  <small>MISSÃO {i + 1}</small>
                  <strong>{p.palavra}</strong>
                </div>
                <ChevronRight size={20} className="seta" />
              </div>
              <p>{p.descricao}</p>
              <Versiculos lista={p.versiculos} cor={e.cor} />
              <div className="cartao-missao-rodape">
                {st && <RotuloStatus estado={st} />}
                {st && st.total > 0 && (
                  <span className="perguntas-pontos" aria-label={`${st.feitas} de ${st.total} perguntas`}>
                    {Array.from({ length: st.total }, (_, k) => (
                      <i key={k} className={k < st.feitas ? "feito" : ""} />
                    ))}
                  </span>
                )}
              </div>
            </article>
          );
        })}
        <article
          className={`cartao-termometro ${est?.liberado ? "liberado" : "bloqueado"}`}
          role="button"
          tabIndex={0}
          aria-disabled={!est?.liberado}
          onClick={() => est?.liberado && ir({ t: "termometro", etapaId: e.id })}
          onKeyDown={(ev) => {
            if ((ev.key === "Enter" || ev.key === " ") && est?.liberado) ir({ t: "termometro", etapaId: e.id });
          }}
        >
          <span className="termometro-icone">{est?.liberado ? <Thermometer size={30} /> : <Lock size={26} />}</span>
          <div>
            <small>FIM DA ETAPA</small>
            <strong>Termômetro</strong>
            {est?.liberado ? (
              est.ultimo ? (
                <p>
                  Último: <Selo resultado={est.ultimo.resultado} pequeno /> em {dataCurta(est.ultimo.t)}
                </p>
              ) : (
                <p>Liberado! Hora de olhar com sinceridade para a sua vida.</p>
              )
            ) : (
              <p>Conclua todas as missões da etapa para liberar.</p>
            )}
          </div>
          {est?.liberado && <ChevronRight size={20} className="seta" />}
        </article>
        {est?.ultimo && (
          <p className="dica centro">
            {SELOS[est.ultimo.resultado].selo === "FIRME"
              ? "Você está firme nessa etapa."
              : "Cada passo conta. Continue caminhando."}
          </p>
        )}
      </div>
    </div>
  );
}
