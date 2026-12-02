// Ao vivo: onde está o personagem de cada membro nas partes da etapa, a resposta de cada um
// e as perguntas em que tem gente agora, já com a resposta pronta para enviar.
import { RotateCcw } from "lucide-react";
import { useState } from "react";
import * as Acoes from "../lib/acoes";
import type { EtapaC } from "../lib/conteudo";
import { ROTULOS_CURTOS } from "../lib/pontos";
import { passosDaEtapa, ROTULO_STATUS, statusDe, type Liberada, type VisaoMembro } from "../lib/visao";
import { Confirmar, dataHora, Personagem, primeiroNome, useAvisar, Vazio } from "../ui/comum";
import { useConteudo, useGabarito, useLiberadas, useMembros, useMotor, useVersao, useZeramentos } from "../ui/contexto";
import { IconeEtapa } from "../ui/icones";
import { TrilhaEtapa } from "../ui/trilhaEtapa";
import { CaixaEnviar, respostaBase } from "./Respostas";

export function AoVivo({ abrirMembro }: { abrirMembro: (pid: string) => void }) {
  const m = useMotor();
  useVersao();
  const conteudo = useConteudo();
  const membros = useMembros();
  const liberadas = useLiberadas();
  const gab = useGabarito();
  const z = useZeramentos();
  const avisar = useAvisar();
  const [confirmar, setConfirmar] = useState(false);
  const online = (pid: string) => m.estaOnline(pid);
  const semEtapa = membros.filter((v) => !v.etapaId);
  const etapas = conteudo.etapas.filter((e) => membros.some((v) => v.etapaId === e.id));
  const nOnline = membros.filter((v) => online(v.pid)).length;
  const terminaram = membros.filter((v) => v.posicao?.concluida).length;

  return (
    <div className="ao-vivo">
      <section className="faixa-rodada">
        <div className="faixa-rodada-texto">
          <small>RODADA ATUAL</small>
          <strong>{z.respostas ? `Desde ${dataHora(z.respostas)}` : "Primeira rodada"}</strong>
        </div>
        <div className="faixa-rodada-numeros">
          <span>
            <b>{membros.length}</b> {membros.length === 1 ? "membro" : "membros"}
          </span>
          <span>
            <b>{nOnline}</b> online
          </span>
          <span>
            <b>{terminaram}</b> {terminaram === 1 ? "terminou" : "terminaram"}
          </span>
        </div>
        <button className="botao contorno pequeno" onClick={() => setConfirmar(true)}>
          <RotateCcw size={16} /> Nova rodada
        </button>
      </section>

      {membros.length === 0 && (
        <Vazio
          titulo="Ninguém entrou ainda"
          texto="Compartilhe o link da célula com os membros (aba Ajustes). Assim que alguém entrar, aparece aqui."
        />
      )}

      {semEtapa.length > 0 && (
        <section className="escolhendo">
          <small>ESCOLHENDO A ETAPA</small>
          <div className="gente-lista">
            {semEtapa.map((v) => (
              <button key={v.pid} className="trilha-pessoa" onClick={() => abrirMembro(v.pid)}>
                <Personagem nome={v.nome} cor={v.cor} tamanho={30} online={online(v.pid)} rotulo={primeiroNome(v.nome)} />
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="etapas-vivo">
        {etapas.map((e) => (
          <EtapaAoVivo
            key={e.id}
            etapa={e}
            membros={membros.filter((v) => v.etapaId === e.id)}
            liberadas={liberadas}
            gab={gab}
            online={online}
            abrirMembro={abrirMembro}
          />
        ))}
      </div>

      <Confirmar
        aberto={confirmar}
        titulo="Começar uma nova rodada?"
        texto={
          <p>
            Todo mundo volta para a primeira pergunta da etapa que escolheu e as respostas enviadas somem dos celulares.
            Os pontos e as etapas escolhidas continuam.
          </p>
        }
        confirmar="Nova rodada"
        aoConfirmar={() => {
          setConfirmar(false);
          Acoes.novaRodada(m);
          avisar({ texto: "Nova rodada começou.", tipo: "ok" });
        }}
        aoCancelar={() => setConfirmar(false)}
      />
    </div>
  );
}

function EtapaAoVivo({
  etapa,
  membros,
  liberadas,
  gab,
  online,
  abrirMembro,
}: {
  etapa: EtapaC;
  membros: VisaoMembro[];
  liberadas: Map<string, Liberada>;
  gab: Map<string, string>;
  online: (pid: string) => boolean;
  abrirMembro: (pid: string) => void;
}) {
  const passos = passosDaEtapa(etapa);
  const porPergunta = new Map<string, VisaoMembro[]>();
  for (const v of membros) {
    const p = v.posicao;
    if (!p || p.final || !p.perguntaId) continue;
    porPergunta.set(p.perguntaId, [...(porPergunta.get(p.perguntaId) ?? []), v]);
  }
  const atuais = passos.filter((p) => porPergunta.has(p.pergunta.id));
  const ordem = [...membros].sort((a, b) => (b.posicao?.indice ?? 0) - (a.posicao?.indice ?? 0) || a.nome.localeCompare(b.nome, "pt-BR"));

  return (
    <section className="cartao etapa-vivo">
      <header className="etapa-vivo-topo">
        <span className="parada-icone">
          <IconeEtapa nome={String(etapa.icone)} tamanho={26} />
        </span>
        <div>
          <small>ETAPA {etapa.numero}</small>
          <h3>{etapa.nome}</h3>
        </div>
        <span className="contador">
          {membros.length} {membros.length === 1 ? "pessoa" : "pessoas"}
        </span>
      </header>

      <TrilhaEtapa etapa={etapa} membros={membros} online={online} lider aoTocarMembro={abrirMembro} />

      <div className="para-responder">
        <h4 className="mini-titulo">Perguntas em que tem gente agora</h4>
        {atuais.length === 0 ? (
          <p className="dica">Ninguém está numa pergunta desta etapa agora.</p>
        ) : (
          atuais.map((p) => (
            <CaixaEnviar
              key={p.pergunta.id}
              pergunta={p.pergunta}
              ponto={p.ponto}
              indice={p.indice}
              liberada={liberadas.get(p.pergunta.id)}
              base={respostaBase(gab, p.pergunta.id)}
              nela={porPergunta.get(p.pergunta.id)}
              membrosEtapa={membros}
            />
          ))
        )}
      </div>

      <h4 className="mini-titulo">Cada membro</h4>
      <ul className="lista-vivo">
        {ordem.map((v) => {
          const s = statusDe(v, liberadas);
          const p = v.posicao;
          const onde = !p
            ? ""
            : p.concluida
              ? "Terminou a etapa"
              : p.final
                ? "Na pergunta final"
                : `Pergunta ${p.indice + 1} de ${p.total} · ${passos[p.indice]?.ponto.palavra ?? ""}`;
          return (
            <li key={v.pid}>
              <button className="linha-membro" onClick={() => abrirMembro(v.pid)}>
                <Personagem nome={v.nome} cor={v.cor} tamanho={30} online={online(v.pid)} feito={p?.concluida} />
                <span className="linha-membro-info">
                  <strong>{v.nome}</strong>
                  <small>{onde}</small>
                </span>
                <span className="linha-membro-fim">
                  {v.finalDaRodada ? (
                    <span className={`resposta-final rf-${v.finalDaRodada.resultado}`}>
                      {ROTULOS_CURTOS[v.finalDaRodada.resultado]}
                    </span>
                  ) : (
                    <span className={`status status-${s}`}>{ROTULO_STATUS[s]}</span>
                  )}
                  <span className="pts">{v.pontos} pts</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
