// Ao vivo: primeiro a lista das etapas (quantos estão em cada uma e quantos esperam resposta); ao
// tocar numa etapa, o líder vê a etapa inteira: as partes e as perguntas em ordem, quem está em cada
// pergunta, quantos responderam, se a resposta já foi enviada. Dali ele envia, recolhe, passa todos
// para a próxima e acompanha cada membro.
import { ChevronDown, ChevronRight, CircleCheck, FastForward, Flag, Hourglass, RotateCcw, Search, Users } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as A from "../lib/armazenamento";
import * as Acoes from "../lib/acoes";
import type { EtapaC } from "../lib/conteudo";
import { ROTULOS_CURTOS } from "../lib/pontos";
import {
  OPCOES_AVANCO,
  passosDaEtapa,
  ROTULO_STATUS,
  statusDe,
  type Liberada,
  type PassoEtapa,
  type VisaoMembro,
} from "../lib/visao";
import { Cabecalho, Confirmar, dataHora, Personagem, primeiroNome, useAvisar, Vazio } from "../ui/comum";
import { useAvanco, useConteudo, useGabarito, useLiberadas, useMembros, useMotor, useVersao, useZeramentos } from "../ui/contexto";
import { tocar } from "../ui/efeitos";
import { IconeEtapa, IconePonto } from "../ui/icones";
import { TrilhaEtapa } from "../ui/trilhaEtapa";
import { CaixaEnviar, RecolherTodas, respostaBase } from "./Respostas";

const CHAVE_ETAPA = "etapaAoVivo";

/** Quem está em cada pergunta da etapa agora (fora quem já está na final ou terminou). */
function gentePorPergunta(membros: VisaoMembro[]): Map<string, VisaoMembro[]> {
  const out = new Map<string, VisaoMembro[]>();
  for (const v of membros) {
    const p = v.posicao;
    if (!p || p.final || p.concluida || !p.perguntaId) continue;
    const lista = out.get(p.perguntaId);
    if (lista) lista.push(v);
    else out.set(p.perguntaId, [v]);
  }
  return out;
}

function resumoEtapa(etapa: EtapaC, membros: VisaoMembro[], liberadas: Map<string, Liberada>) {
  const passos = passosDaEtapa(etapa);
  const aqui = membros.filter((v) => v.etapaId === etapa.id);
  const esperando = aqui.filter((v) => statusDe(v, liberadas) === "esperando").length;
  const naFinal = aqui.filter((v) => v.posicao?.final && !v.posicao.concluida).length;
  const terminaram = aqui.filter((v) => v.posicao?.concluida).length;
  const enviadas = passos.filter((p) => liberadas.has(p.pergunta.id)).length;
  return { passos, aqui, esperando, naFinal, terminaram, enviadas };
}

export function AoVivo({ abrirMembro }: { abrirMembro: (pid: string) => void }) {
  const m = useMotor();
  useVersao();
  const conteudo = useConteudo();
  const membros = useMembros();
  const liberadas = useLiberadas();
  const z = useZeramentos();
  const avisar = useAvisar();
  const [confirmar, setConfirmar] = useState(false);
  const [etapaId, setEtapaId] = useState<string | null>(() => A.ler<string>(CHAVE_ETAPA) ?? null);
  const online = (pid: string) => m.estaOnline(pid);
  const semEtapa = membros.filter((v) => !v.etapaId);
  const nOnline = membros.filter((v) => online(v.pid)).length;
  const terminaram = membros.filter((v) => v.posicao?.concluida).length;
  const etapa = conteudo.etapas.find((e) => e.id === etapaId);
  const todasEnviadas = conteudo.etapas.flatMap((e) =>
    passosDaEtapa(e)
      .filter((p) => liberadas.has(p.pergunta.id))
      .map((p) => p.pergunta.id),
  );
  const escolher = (id: string | null) => {
    tocar("toque");
    if (id) A.gravar(CHAVE_ETAPA, id);
    else A.apagar(CHAVE_ETAPA);
    setEtapaId(id);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="ao-vivo">
      {etapa ? (
        <EtapaPainel etapa={etapa} membros={membros} online={online} voltar={() => escolher(null)} abrirMembro={abrirMembro} />
      ) : (
        <>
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
              <small>
                ESCOLHENDO A ETAPA ({semEtapa.length})
              </small>
              <PilhaPessoas pessoas={semEtapa} max={14} online={online} abrirMembro={abrirMembro} />
            </section>
          )}

          <p className="dica">Toque numa etapa para acompanhar as perguntas e quem está em cada uma.</p>
          <ul className="lista-etapas-vivo">
            {conteudo.etapas.map((e) => {
              const r = resumoEtapa(e, membros, liberadas);
              return (
                <li key={e.id}>
                  <button className={`cartao-etapa-vivo ${r.aqui.length ? "com-gente" : ""}`} onClick={() => escolher(e.id)}>
                    <span className="parada-icone">
                      <IconeEtapa nome={String(e.icone)} tamanho={24} />
                    </span>
                    <span className="cartao-etapa-vivo-textos">
                      <small>ETAPA {e.numero}</small>
                      <strong>{e.nome}</strong>
                      <span className="cartao-etapa-vivo-numeros">
                        {r.aqui.length ? (
                          <>
                            <span>
                              <Users size={13} /> {r.aqui.length} {r.aqui.length === 1 ? "pessoa" : "pessoas"}
                            </span>
                            {r.esperando > 0 && (
                              <span className="alerta">
                                <Hourglass size={13} /> {r.esperando} esperando resposta
                              </span>
                            )}
                            {r.terminaram > 0 && (
                              <span>
                                <CircleCheck size={13} /> {r.terminaram} {r.terminaram === 1 ? "terminou" : "terminaram"}
                              </span>
                            )}
                          </>
                        ) : (
                          <span>Ninguém aqui</span>
                        )}
                        <span>
                          {r.enviadas}/{r.passos.length} respostas enviadas
                        </span>
                      </span>
                    </span>
                    <ChevronRight size={20} />
                  </button>
                </li>
              );
            })}
          </ul>
          {todasEnviadas.length > 0 && (
            <div className="ao-vivo-rodape">
              <RecolherTodas ids={todasEnviadas} deOnde="de todas as etapas" />
            </div>
          )}
        </>
      )}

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

/** Rostinhos lado a lado; passando do limite, mostra "+N". */
function PilhaPessoas({
  pessoas,
  max,
  online,
  abrirMembro,
  tamanho = 30,
}: {
  pessoas: VisaoMembro[];
  max: number;
  online: (pid: string) => boolean;
  abrirMembro: (pid: string) => void;
  tamanho?: number;
}) {
  const [todas, setTodas] = useState(false);
  const mostrar = todas ? pessoas : pessoas.slice(0, max);
  return (
    <div className="gente-lista">
      {mostrar.map((v) => (
        <button key={v.pid} className="trilha-pessoa" onClick={() => abrirMembro(v.pid)}>
          <Personagem nome={v.nome} cor={v.cor} tamanho={tamanho} online={online(v.pid)} rotulo={primeiroNome(v.nome)} />
        </button>
      ))}
      {pessoas.length > max && (
        <button className="botao fantasma pequeno" onClick={() => setTodas(!todas)}>
          {todas ? "Mostrar menos" : `+${pessoas.length - max}`}
        </button>
      )}
    </div>
  );
}

/** A etapa inteira: partes e perguntas em ordem, com quem está em cada uma. */
function EtapaPainel({
  etapa,
  membros,
  online,
  voltar,
  abrirMembro,
}: {
  etapa: EtapaC;
  membros: VisaoMembro[];
  online: (pid: string) => boolean;
  voltar: () => void;
  abrirMembro: (pid: string) => void;
}) {
  const m = useMotor();
  const liberadas = useLiberadas();
  const gab = useGabarito();
  const avanco = useAvanco();
  const r = resumoEtapa(etapa, membros, liberadas);
  const porPergunta = gentePorPergunta(r.aqui);
  const enviadasIds = r.passos.filter((p) => liberadas.has(p.pergunta.id)).map((p) => p.pergunta.id);
  // "Agora": a primeira pergunta com gente esperando a resposta (ou, se ninguém espera, a com mais gente).
  const comGente = r.passos.filter((p) => porPergunta.has(p.pergunta.id));
  const agora =
    comGente.find((p) => !liberadas.has(p.pergunta.id)) ??
    [...comGente].sort((a, b) => (porPergunta.get(b.pergunta.id)?.length ?? 0) - (porPergunta.get(a.pergunta.id)?.length ?? 0))[0];
  const naFinal = r.aqui.filter((v) => v.posicao?.final && !v.posicao.concluida);
  const terminaram = r.aqui.filter((v) => v.posicao?.concluida);

  return (
    <div className="etapa-painel">
      <Cabecalho
        titulo={etapa.nome}
        sub={`Etapa ${etapa.numero} · ${r.aqui.length} ${r.aqui.length === 1 ? "pessoa" : "pessoas"}`}
        voltar={voltar}
      />

      <section className="cartao etapa-vivo">
        <div className="etapa-numeros">
          <span>
            <b>{r.esperando}</b> esperando resposta
          </span>
          <span>
            <b>{naFinal.length}</b> na pergunta final
          </span>
          <span>
            <b>{r.terminaram}</b> {r.terminaram === 1 ? "terminou" : "terminaram"}
          </span>
          <span>
            <b>
              {r.enviadas}/{r.passos.length}
            </b>{" "}
            respostas enviadas
          </span>
        </div>
        <TrilhaEtapa etapa={etapa} membros={r.aqui} online={online} lider aoTocarMembro={abrirMembro} />
        <div className="ferramentas-etapa">
          <label className="campo-inline">
            <span>Depois da resposta, passam sozinhos em</span>
            <select
              value={avanco}
              onChange={(e) => {
                Acoes.salvarAvanco(m, Number(e.target.value));
                tocar("toque");
              }}
            >
              {OPCOES_AVANCO.map((s) => (
                <option key={s} value={s}>
                  {s ? `${s} s` : "não passam sozinhos"}
                </option>
              ))}
            </select>
          </label>
          <RecolherTodas ids={enviadasIds} deOnde="desta etapa" />
        </div>
      </section>

      <div className="roteiro">
        {etapa.pontos.map((ponto) => {
          const doPonto = r.passos.filter((p) => p.ponto.id === ponto.id);
          if (!doPonto.length) return null;
          return (
            <section key={ponto.id} className="roteiro-parte">
              <h3 className="roteiro-parte-titulo">
                <span className="roteiro-parte-icone">
                  <IconePonto nome={ponto.icone} tamanho={16} />
                </span>
                {ponto.palavra}
              </h3>
              <ol className="roteiro-perguntas">
                {doPonto.map((p) => (
                  <LinhaPergunta
                    key={p.pergunta.id}
                    passo={p}
                    total={r.passos.length}
                    nela={porPergunta.get(p.pergunta.id) ?? []}
                    membrosEtapa={r.aqui}
                    liberada={liberadas.get(p.pergunta.id)}
                    base={respostaBase(gab, p.pergunta.id)}
                    agora={agora?.pergunta.id === p.pergunta.id}
                    avanco={avanco}
                    online={online}
                    abrirMembro={abrirMembro}
                  />
                ))}
              </ol>
            </section>
          );
        })}
        {!r.passos.length && <p className="dica">Esta etapa ainda não tem perguntas (aba Conteúdo).</p>}

        <section className="roteiro-parte">
          <h3 className="roteiro-parte-titulo">
            <span className="roteiro-parte-icone">
              <Flag size={16} />
            </span>
            Pergunta final
          </h3>
          <div className="pergunta-vivo-final">
            <span>
              <b>{naFinal.length}</b> respondendo agora · <b>{terminaram.length}</b>{" "}
              {terminaram.length === 1 ? "já respondeu" : "já responderam"}
            </span>
            {terminaram.length > 0 && (
              <span className="finais-resumo">
                {(["sim_80", "metade", "menos_metade"] as const).map((res) => {
                  const n = terminaram.filter((v) => v.finalDaRodada?.resultado === res).length;
                  return n ? (
                    <span key={res} className={`resposta-final rf-${res}`}>
                      {ROTULOS_CURTOS[res]}: {n}
                    </span>
                  ) : null;
                })}
              </span>
            )}
          </div>
          {naFinal.length > 0 && <PilhaPessoas pessoas={naFinal} max={12} online={online} abrirMembro={abrirMembro} tamanho={26} />}
        </section>
      </div>

      <CadaMembro membros={r.aqui} passos={r.passos} liberadas={liberadas} online={online} abrirMembro={abrirMembro} />
    </div>
  );
}

/** Uma pergunta da etapa: quem está nela, quantos responderam e a caixa para enviar a resposta. */
function LinhaPergunta({
  passo,
  total,
  nela,
  membrosEtapa,
  liberada,
  base,
  agora,
  avanco,
  online,
  abrirMembro,
}: {
  passo: PassoEtapa;
  total: number;
  nela: VisaoMembro[];
  membrosEtapa: VisaoMembro[];
  liberada?: Liberada;
  base: string;
  agora: boolean;
  avanco: number;
  online: (pid: string) => boolean;
  abrirMembro: (pid: string) => void;
}) {
  const m = useMotor();
  const avisar = useAvisar();
  // Abre sozinha quando vira a pergunta "agora" ou quando tem gente parada numa resposta já enviada
  // (para o botão "Passar todos"); depois disso, quem manda é o líder.
  const relevante = agora || (!!liberada && nela.length > 0);
  const [expandida, setExpandida] = useState(relevante);
  const antes = useRef(relevante);
  useEffect(() => {
    if (relevante && !antes.current) setExpandida(true);
    antes.current = relevante;
  }, [relevante]);
  const q = passo.pergunta;
  const responderam = membrosEtapa.filter((v) => v.respostas.has(q.id)).length;
  const respondeNoCelular = q.tipo === "alternativas" || q.tipo === "livre";

  return (
    <li className={`pergunta-vivo ${agora ? "agora" : ""} ${liberada ? "enviada" : ""} ${nela.length ? "com-gente" : ""}`}>
      <button className="pergunta-vivo-topo" onClick={() => setExpandida(!expandida)} aria-expanded={expandida}>
        <span className="pergunta-vivo-numero">{passo.indice + 1}</span>
        <span className="pergunta-vivo-textos">
          {agora && <small className="selo-agora">AGORA</small>}
          <strong>{q.texto}</strong>
          <span className="pergunta-vivo-numeros">
            {liberada ? (
              <span className="ok">
                <CircleCheck size={13} /> Resposta enviada
              </span>
            ) : (
              <span>Resposta não enviada</span>
            )}
            {nela.length > 0 && (
              <span className={liberada ? "" : "alerta"}>
                <Users size={13} /> {nela.length} {liberada ? "aqui" : "esperando"}
              </span>
            )}
            {respondeNoCelular && responderam > 0 && <span>{responderam} responderam</span>}
          </span>
          {!expandida && nela.length > 0 && (
            <span className="pilha-mini" aria-hidden="true">
              {nela.slice(0, 6).map((v) => (
                <Personagem key={v.pid} nome={v.nome} cor={v.cor} tamanho={20} />
              ))}
              {nela.length > 6 && <b>+{nela.length - 6}</b>}
            </span>
          )}
        </span>
        <ChevronDown size={18} className={`seta ${expandida ? "aberta" : ""}`} />
      </button>
      {expandida && (
        <div className="pergunta-vivo-corpo">
          {nela.length > 0 && <PilhaPessoas pessoas={nela} max={12} online={online} abrirMembro={abrirMembro} tamanho={26} />}
          <CaixaEnviar
            pergunta={q}
            ponto={passo.ponto}
            indice={passo.indice}
            liberada={liberada}
            base={base}
            nela={nela}
            membrosEtapa={membrosEtapa}
            compacta
          />
          {liberada && nela.length > 0 && (
            <div className="passar-todos">
              <button
                className="botao primario pequeno"
                onClick={() => {
                  Acoes.passarTodos(m, q.id);
                  tocar("passo");
                  avisar({
                    texto: `${nela.length} ${nela.length === 1 ? "pessoa foi" : "pessoas foram"} para ${
                      passo.indice + 1 < total ? "a próxima pergunta" : "a pergunta final"
                    }.`,
                    tipo: "ok",
                  });
                }}
              >
                <FastForward size={16} /> Passar todos para {passo.indice + 1 < total ? "a próxima" : "a pergunta final"} (
                {nela.length})
              </button>
              <small>
                {avanco
                  ? `Se você não passar, eles vão sozinhos ${avanco} s depois de ver a resposta.`
                  : "Eles só passam quando você apertar ou quando cada um tocar em Próxima."}
              </small>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

/** Lista de cada membro da etapa, com busca. Fechada quando tem muita gente. */
function CadaMembro({
  membros,
  passos,
  liberadas,
  online,
  abrirMembro,
}: {
  membros: VisaoMembro[];
  passos: PassoEtapa[];
  liberadas: Map<string, Liberada>;
  online: (pid: string) => boolean;
  abrirMembro: (pid: string) => void;
}) {
  const [busca, setBusca] = useState("");
  const termo = busca.trim().toLocaleLowerCase("pt-BR");
  const ordem = [...membros]
    .filter((v) => !termo || v.nome.toLocaleLowerCase("pt-BR").includes(termo))
    .sort((a, b) => (b.posicao?.indice ?? 0) - (a.posicao?.indice ?? 0) || a.nome.localeCompare(b.nome, "pt-BR"));
  if (!membros.length) return null;
  return (
    <details className="cada-membro" open={membros.length <= 20}>
      <summary>
        <Users size={18} /> Cada membro ({membros.length})
      </summary>
      {membros.length > 8 && (
        <label className="busca-membros">
          <Search size={16} aria-hidden="true" />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Procurar pelo nome" aria-label="Procurar membro" />
        </label>
      )}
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
                    <span className={`resposta-final rf-${v.finalDaRodada.resultado}`}>{ROTULOS_CURTOS[v.finalDaRodada.resultado]}</span>
                  ) : (
                    <span className={`status status-${s}`}>{ROTULO_STATUS[s]}</span>
                  )}
                  <span className="pts">{v.pontos} pts</span>
                </span>
              </button>
            </li>
          );
        })}
        {!ordem.length && <li className="dica">Ninguém com esse nome.</li>}
      </ul>
    </details>
  );
}
