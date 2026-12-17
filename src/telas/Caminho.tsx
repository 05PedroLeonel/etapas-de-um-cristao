// Página inicial do membro: um caminho simples com as etapas da sala, de cima para baixo.
// Cada personagem aparece na etapa (o "lugar") que a pessoa escolheu.
import { ArrowRight, ChevronRight } from "lucide-react";
import { useState } from "react";
import type { Conteudo } from "../lib/conteudo";
import { passosDaEtapa, type VisaoMembro } from "../lib/visao";
import { Folha, Personagem, primeiroNome } from "../ui/comum";
import { tocar } from "../ui/efeitos";
import { IconeEtapa, IconePonto } from "../ui/icones";
import { Faixas } from "../ui/marca";

const MAX_NA_PARADA = 8;

export function Caminho({
  visao,
  membros,
  conteudo,
  online,
  abrirEtapa,
  sala,
}: {
  sala?: string;
  visao: VisaoMembro;
  membros: VisaoMembro[];
  conteudo: Conteudo;
  online: (pid: string) => boolean;
  abrirEtapa: (etapaId: string) => void;
}) {
  const [folha, setFolha] = useState<string | null>(null);
  const etapa = visao.etapaId ? conteudo.etapa.get(visao.etapaId) : undefined;
  const p = visao.posicao;
  const aberta = folha ? conteudo.etapa.get(folha) : undefined;
  const gente = (etapaId: string) =>
    membros
      .filter((v) => v.etapaId === etapaId)
      .sort((a, b) => Number(b.pid === visao.pid) - Number(a.pid === visao.pid) || Number(online(b.pid)) - Number(online(a.pid)));

  return (
    <div className="caminho-tela">
      <section className="hero-caminho">
        <Faixas compacto />
        <div className="hero-caminho-conteudo">
          <small>
            OLÁ, {primeiroNome(visao.nome).toUpperCase()}
            {sala ? ` · ${sala.toUpperCase()}` : ""}
          </small>
          {etapa && p ? (
            <>
              <h1>
                Você está na Etapa {etapa.numero}: {etapa.nome}
              </h1>
              <p>
                {p.concluida
                  ? "Você terminou esta etapa nesta rodada."
                  : p.final
                    ? "Falta só a pergunta final."
                    : `Pergunta ${p.indice + 1} de ${p.total}.`}
              </p>
              <button
                className="botao primario"
                onClick={() => {
                  tocar("toque");
                  abrirEtapa(etapa.id);
                }}
              >
                {p.concluida ? "Ver meu resultado" : "Continuar"} <ArrowRight size={18} />
              </button>
            </>
          ) : (
            <>
              <h1>Em qual etapa você acha que está?</h1>
              <p>Toque numa etapa do caminho. O seu personagem vai aparecer lá.</p>
            </>
          )}
        </div>
      </section>

      <h2 className="secao-titulo">O caminho</h2>
      <ol className="caminho">
        {conteudo.etapas.map((e) => {
          const aqui = gente(e.id);
          const minha = e.id === visao.etapaId;
          const extras = aqui.length - MAX_NA_PARADA;
          return (
            <li key={e.id} className={`parada ${minha ? "minha" : ""}`}>
              <span className="parada-marco" aria-hidden="true">
                {e.numero}
              </span>
              <button
                className="parada-cartao"
                onClick={() => {
                  tocar("toque");
                  setFolha(e.id);
                }}
                aria-label={`Etapa ${e.numero}: ${e.nome}. ${aqui.length} ${aqui.length === 1 ? "pessoa" : "pessoas"} aqui.`}
              >
                <span className="parada-topo">
                  <span className="parada-icone">
                    <IconeEtapa nome={String(e.icone)} tamanho={30} />
                  </span>
                  <span className="parada-textos">
                    <small>ETAPA {e.numero}</small>
                    <strong>{e.nome}</strong>
                  </span>
                  <ChevronRight size={20} className="parada-seta" />
                </span>
                <span className="parada-objetivo">{e.objetivo}</span>
                <span className="parada-chao">
                  {aqui.length === 0 ? (
                    <span className="parada-vazia">Ninguém aqui ainda</span>
                  ) : (
                    <>
                      {aqui.slice(0, MAX_NA_PARADA).map((v) => (
                        <Personagem
                          key={v.pid}
                          nome={v.nome}
                          cor={v.cor}
                          tamanho={v.pid === visao.pid ? 40 : 32}
                          voce={v.pid === visao.pid}
                          online={online(v.pid)}
                          rotulo={v.pid === visao.pid ? "Você" : primeiroNome(v.nome)}
                        />
                      ))}
                      {extras > 0 && <span className="parada-mais">+{extras}</span>}
                    </>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <Folha aberta={!!aberta} aoFechar={() => setFolha(null)} titulo={aberta ? `Etapa ${aberta.numero}` : "Etapa"}>
        {aberta && (
          <div className="folha-etapa">
            <div className="folha-etapa-topo">
              <span className="parada-icone grande">
                <IconeEtapa nome={String(aberta.icone)} tamanho={40} />
              </span>
              <div>
                <small>ETAPA {aberta.numero}</small>
                <h2>{aberta.nome}</h2>
              </div>
            </div>
            <p>{aberta.objetivo}</p>
            <h3 className="mini-titulo">Partes desta etapa</h3>
            <div className="chips">
              {aberta.pontos.map((pt) => (
                <span key={pt.id} className="chip">
                  <IconePonto nome={pt.icone} tamanho={14} /> {pt.palavra}
                </span>
              ))}
            </div>
            <p className="dica">{passosDaEtapa(aberta).length} perguntas para refletir e uma pergunta final.</p>
            {gente(aberta.id).length > 0 && (
              <>
                <h3 className="mini-titulo">Quem está aqui</h3>
                <div className="gente-lista">
                  {gente(aberta.id).map((v) => (
                    <Personagem
                      key={v.pid}
                      nome={v.nome}
                      cor={v.cor}
                      tamanho={34}
                      voce={v.pid === visao.pid}
                      online={online(v.pid)}
                      rotulo={v.pid === visao.pid ? "Você" : primeiroNome(v.nome)}
                    />
                  ))}
                </div>
              </>
            )}
            <button
              className="botao primario largo"
              onClick={() => {
                tocar("ok");
                setFolha(null);
                abrirEtapa(aberta.id);
              }}
            >
              {aberta.id === visao.etapaId ? "Continuar" : "Estou nesta etapa"} <ArrowRight size={18} />
            </button>
            {aberta.id !== visao.etapaId && etapa && (
              <p className="dica pequena centro">
                Você sai da Etapa {etapa.numero} e começa esta do início.
              </p>
            )}
          </div>
        )}
      </Folha>
    </div>
  );
}
