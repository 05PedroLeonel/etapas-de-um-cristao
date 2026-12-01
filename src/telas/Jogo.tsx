// Casca do jogador: barra superior, Mapa | Lista, folha da etapa (voto), tutorial e celebrações.
import {
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Flame,
  ListChecks,
  Map as IconeMapa,
  Rows3,
  Star,
  Thermometer,
  Users,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as Acoes from "../lib/acoes";
import * as A from "../lib/armazenamento";
import type { Conteudo, EtapaC } from "../lib/conteudo";
import type { VisaoMembro } from "../lib/visao";
import {
  Avatar,
  Barra,
  Confirmar,
  Contador,
  estilo,
  Folha,
  Modal,
  useAvisar,
  useGanho,
  Versiculos,
} from "../ui/comum";
import { useConteudo, useJogadoresMapa, useMotor, useVisao, type JogadorMapa } from "../ui/contexto";
import { confete, prefs, salvarPrefs, tocar, vibrar } from "../ui/efeitos";
import { IconeEtapa, IconePonto, PlantaNivel } from "../ui/icones";
import { useNav } from "../ui/nav";
import { Trilha } from "../ui/trilha";
import { StatusConexao } from "./Entrada";
import { Fase, RotuloStatus } from "./Fase";
import { Missao } from "./Missao";
import { Notificacoes } from "./Notificacoes";
import { Perfil } from "./Perfil";
import { Termometro } from "./Termometro";

export type Tela =
  | { t: "mapa" }
  | { t: "fase"; etapaId: string }
  | { t: "missao"; pontoId: string; perguntaId?: string }
  | { t: "termometro"; etapaId: string }
  | { t: "perfil" }
  | { t: "notificacoes" };

export type Navegar = (t: Tela) => void;

const INICIO_SESSAO = Date.now();

export function Jogo() {
  const m = useMotor();
  const pid = m.eu?.pid ?? null;
  const visao = useVisao(pid);
  const conteudo = useConteudo();
  const jogadores = useJogadoresMapa();
  const nav = useNav<Tela>({ t: "mapa" });
  const avisar = useAvisar();
  const ganho = useGanho();
  const [modo, setModo] = useState<"mapa" | "lista">(() => (A.ler("modoMapa") === "lista" ? "lista" : "mapa"));
  const [folha, setFolha] = useState<string | null>(null);
  const [trocarPara, setTrocarPara] = useState<string | null>(null);
  const [andandoDe, setAndandoDe] = useState<string | null>(null);
  const [tutorial, setTutorial] = useState(() => !prefs().tutorial);
  const [nivelNovo, setNivelNovo] = useState<number | null>(null);
  const [removido, setRemovido] = useState(false);
  const [boasVindas, setBoasVindas] = useState(() => !!m.eu && m.eu.criadoEm < INICIO_SESSAO - 60_000);
  const [confirmaTroca, setConfirmaTroca] = useState(false);
  const nivelRef = useRef<number | null>(null);
  const etapaRef = useRef<string | null | undefined>(undefined);
  const votouRef = useRef(false);

  // Avanço aprovado pelo líder: o avatar também caminha até a nova etapa.
  const etapaAtual = visao?.etapaAtual;
  useEffect(() => {
    if (etapaAtual === undefined) return;
    const antes = etapaRef.current;
    if (antes && etapaAtual && antes !== etapaAtual && !votouRef.current) setAndandoDe(antes);
    votouRef.current = false;
    etapaRef.current = etapaAtual;
  }, [etapaAtual]);

  const nivel = visao?.xp.nivel.numero;
  useEffect(() => {
    if (nivel === undefined) return;
    if (nivelRef.current !== null && nivel > nivelRef.current) {
      setNivelNovo(nivel);
      tocar("nivel");
      confete({ quantidade: 200 });
      vibrar([40, 60, 40, 60, 90]);
    }
    nivelRef.current = nivel;
  }, [nivel]);

  useEffect(
    () =>
      m.aoEvento((e) => {
        if (e.tipo === "removido") setRemovido(true);
        if (e.tipo === "erro") avisar({ texto: e.mensagem, tipo: "erro", duracao: 7000 });
        if (e.tipo === "doc" && e.remoto && pid && e.c.pid === pid) {
          if (e.c.tipo === "lresp" && e.novas.some((k) => k.startsWith("r:"))) {
            tocar("ok");
            vibrar(80);
            avisar({
              texto: "O líder respondeu uma missão sua!",
              acao: { rotulo: "Ver", fazer: () => nav.ir({ t: "notificacoes" }) },
            });
          }
          if (e.c.tipo === "lider" && e.novas.some((k) => k.startsWith("d:") || k.startsWith("g:"))) {
            tocar("ok");
            vibrar(80);
            avisar({ texto: "Novidade do seu líder!", acao: { rotulo: "Ver", fazer: () => nav.ir({ t: "notificacoes" }) } });
          }
        }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [m, pid],
  );

  useEffect(() => {
    Acoes.registrarVisita(m);
  }, [m, pid]);

  useEffect(() => {
    if (!boasVindas) return;
    const t = setTimeout(() => setBoasVindas(false), 9000);
    return () => clearTimeout(t);
  }, [boasVindas]);

  if (!visao || !pid) return null;

  const votar = (etapaId: string) => {
    const de = visao.etapaAtual;
    votouRef.current = true;
    const r = Acoes.votar(m, etapaId);
    setFolha(null);
    setTrocarPara(null);
    ganho(r.xp);
    vibrar(30);
    if (de && de !== etapaId) setAndandoDe(de);
    else {
      tocar("conquista");
      confete({ quantidade: 90 });
    }
    if (nav.atual.t !== "mapa") nav.inicio();
    setModo("mapa");
  };

  const pedirVoto = (etapaId: string) => {
    if (visao.etapaAtual && visao.etapaAtual !== etapaId) setTrocarPara(etapaId);
    else votar(etapaId);
  };

  const ir: Navegar = (t) => {
    setFolha(null);
    nav.ir(t);
  };
  /** Troca a tela atual (sem empilhar), ex.: "Próxima missão". */
  const trocar: Navegar = (t) => {
    nav.trocar(t);
    window.scrollTo({ top: 0 });
  };
  /** Volta para a tela da etapa sem deixar telas repetidas na pilha. */
  const verEtapa = (etapaId: string) => {
    const ant = nav.anterior;
    if (ant?.t === "fase" && ant.etapaId === etapaId) nav.voltar();
    else trocar({ t: "fase", etapaId });
  };

  const tela = nav.atual;
  let corpo: React.ReactNode;
  if (tela.t === "fase") corpo = <Fase etapaId={tela.etapaId} visao={visao} ir={ir} voltar={nav.voltar} aoVotar={pedirVoto} />;
  else if (tela.t === "missao")
    corpo = (
      <Missao
        key={tela.pontoId}
        pontoId={tela.pontoId}
        perguntaInicial={tela.perguntaId}
        visao={visao}
        trocar={trocar}
        verEtapa={verEtapa}
        voltar={nav.voltar}
      />
    );
  else if (tela.t === "termometro") corpo = <Termometro etapaId={tela.etapaId} visao={visao} voltar={nav.voltar} />;
  else if (tela.t === "perfil") corpo = <Perfil visao={visao} ir={ir} voltar={nav.voltar} pedirTroca={() => setConfirmaTroca(true)} />;
  else if (tela.t === "notificacoes") corpo = <Notificacoes visao={visao} ir={ir} voltar={nav.voltar} />;
  else
    corpo = (
      <>
        <Hud visao={visao} ir={ir} />
        <div className="alternar-fixo">
          <div className="alternar" role="tablist" aria-label="Visualização">
            {(["mapa", "lista"] as const).map((x) => (
              <button
                key={x}
                role="tab"
                aria-selected={modo === x}
                className={modo === x ? "ativo" : ""}
                onClick={() => {
                  tocar("toque");
                  setModo(x);
                  A.gravar("modoMapa", x);
                }}
              >
                {x === "mapa" ? <IconeMapa size={17} /> : <Rows3 size={17} />} {x === "mapa" ? "Mapa" : "Lista"}
              </button>
            ))}
          </div>
        </div>
        {boasVindas && (
          <div className="boas-vindas surgir">
            <span>
              Que bom te ver de novo, <strong>{visao.nome}</strong>!
            </span>
            <button className="link" onClick={() => setConfirmaTroca(true)}>
              Não é você? Trocar jogador
            </button>
          </div>
        )}
        {!visao.etapaAtual && modo === "mapa" && (
          <div className="dica-mapa surgir">
            <Star size={16} fill="currentColor" /> Toque na fase em que você está hoje
          </div>
        )}
        {modo === "mapa" ? (
          <Trilha
            etapas={conteudo.etapas}
            jogadores={jogadores}
            euPid={pid}
            euEtapa={visao.etapaAtual}
            andandoDe={andandoDe}
            aoTerminarCaminhada={() => {
              setAndandoDe(null);
              tocar("conquista");
            }}
            aoTocarEtapa={(e) => setFolha(e.id)}
          />
        ) : (
          <Lista conteudo={conteudo} visao={visao} ir={ir} />
        )}
        <p className="nota-xp">
          XP mede participação e constância. A etapa mostra o seu momento espiritual. Dá para ter muito XP e estar numa
          etapa inicial, e está tudo bem.
        </p>
      </>
    );

  const etapaFolha = folha ? conteudo.etapa.get(folha) : undefined;
  return (
    <div className="jogo">
      {corpo}
      <FolhaEtapa
        etapa={etapaFolha}
        visao={visao}
        jogadores={jogadores}
        aoFechar={() => setFolha(null)}
        aoVotar={pedirVoto}
        ir={ir}
      />
      <Confirmar
        aberto={!!trocarPara}
        titulo="Mudar de etapa?"
        texto={
          <p>
            Você está na <strong>{rotuloEtapa(conteudo, visao.etapaAtual)}</strong>. Quer mudar para a{" "}
            <strong>{rotuloEtapa(conteudo, trocarPara)}</strong>? Seu histórico fica salvo.
          </p>
        }
        confirmar="Mudar de etapa"
        aoConfirmar={() => trocarPara && votar(trocarPara)}
        aoCancelar={() => setTrocarPara(null)}
      />
      <Confirmar
        aberto={confirmaTroca}
        titulo="Trocar jogador?"
        texto={
          <p>
            Este aparelho vai sair do jogador <strong>{visao.nome}</strong>. Para voltar depois, use o{" "}
            <strong>código de recuperação</strong> do perfil.
          </p>
        }
        confirmar="Trocar jogador"
        perigo
        aoConfirmar={() => {
          setConfirmaTroca(false);
          void m.esquecerJogador();
        }}
        aoCancelar={() => setConfirmaTroca(false)}
      />
      {tutorial && (
        <Tutorial
          aoFechar={() => {
            salvarPrefs({ tutorial: true });
            setTutorial(false);
          }}
        />
      )}
      {nivelNovo && <SubiuNivel nivel={nivelNovo} visao={visao} aoFechar={() => setNivelNovo(null)} />}
      <Modal aberto={removido} titulo="Você saiu da célula">
        <h2 className="modal-titulo">Seu jogador foi removido</h2>
        <p className="modal-texto">
          A liderança removeu este jogador da célula. Se foi engano, fale com seu líder. Você pode criar um jogador novo.
        </p>
        <div className="modal-acoes">
          <button className="botao primario" onClick={() => void m.esquecerJogador()}>
            Criar jogador novo
          </button>
        </div>
      </Modal>
    </div>
  );
}

function rotuloEtapa(c: Conteudo, id: string | null | undefined): string {
  const e = id ? c.etapa.get(id) : undefined;
  return e ? `Etapa ${e.numero} · ${e.nome}` : "etapa";
}

function Hud({ visao, ir }: { visao: VisaoMembro; ir: Navegar }) {
  const n = visao.xp.nivel;
  return (
    <header className="hud">
      <button className="hud-avatar" onClick={() => ir({ t: "perfil" })} aria-label="Abrir meu perfil">
        <Avatar nome={visao.nome} cor={visao.cor} tamanho={46} />
        <span className="hud-nv">{n.numero}</span>
      </button>
      <button className="hud-info" onClick={() => ir({ t: "perfil" })}>
        <span className="hud-nome">
          {visao.nome} <StatusConexao compacto />
        </span>
        <span className="hud-nivel">
          <span>
            Nv {n.numero} · {n.nome}
          </span>
          <Barra valor={n.progresso} cor="var(--dourado)" rotulo={`Progresso até o nível ${n.numero + 1}`} />
        </span>
      </button>
      <div className="hud-pilulas">
        <span className="pilula xp" title="XP total">
          <Star size={16} fill="currentColor" />
          <Contador valor={visao.xp.total} />
        </span>
        <span className={`pilula seq ${visao.seq.hoje ? "acesa" : ""}`} title="Sequência de dias">
          <Flame size={16} fill={visao.seq.hoje ? "currentColor" : "none"} />
          {visao.seq.atual}
        </span>
        <button
          className="pilula sino"
          onClick={() => ir({ t: "notificacoes" })}
          aria-label={`Notificações: ${visao.naoLidas} novas`}
        >
          <Bell size={18} />
          {visao.naoLidas > 0 && <span className="badge">{visao.naoLidas}</span>}
        </button>
      </div>
    </header>
  );
}

function FolhaEtapa({
  etapa,
  visao,
  jogadores,
  aoFechar,
  aoVotar,
  ir,
}: {
  etapa: EtapaC | undefined;
  visao: VisaoMembro;
  jogadores: JogadorMapa[];
  aoFechar: () => void;
  aoVotar: (id: string) => void;
  ir: Navegar;
}) {
  const ultima = useRef<EtapaC | undefined>(etapa);
  if (etapa) ultima.current = etapa;
  const e = etapa ?? ultima.current;
  if (!e) return null;
  const aqui = jogadores.filter((j) => j.etapaId === e.id).sort((a, b) => Number(b.online) - Number(a.online));
  const minha = visao.etapaAtual === e.id;
  const est = visao.etapas.get(e.id);
  return (
    <Folha aberta={!!etapa} aoFechar={aoFechar} titulo={`Etapa ${e.numero}: ${e.nome}`} cor={e.cor}>
      <div className="folha-etapa" style={estilo({ "--cor": e.cor })}>
        <div className="folha-etapa-topo">
          <span className="folha-etapa-icone">
            <IconeEtapa nome={String(e.icone)} tamanho={44} />
          </span>
          <div>
            <small>ETAPA {e.numero}</small>
            <h2>{e.nome}</h2>
          </div>
        </div>
        <p className="folha-etapa-objetivo">{e.objetivo}</p>
        <div className="folha-etapa-pessoas">
          <Users size={16} />
          <span>
            {aqui.length} {aqui.length === 1 ? "pessoa está" : "pessoas estão"} aqui
          </span>
          <div className="pilha">
            {aqui.slice(0, 8).map((j) => (
              <Avatar key={j.pid} nome={j.nome} cor={j.cor} tamanho={30} online={j.online} voce={j.pid === visao.pid} />
            ))}
            {aqui.length > 8 && <span className="grupo-mais pequeno">+{aqui.length - 8}</span>}
          </div>
        </div>
        <h3 className="secao-titulo">
          <ListChecks size={18} /> Missões {est && `(${est.concluidas}/${est.total})`}
        </h3>
        <ul className="folha-missoes">
          {e.pontos.map((p) => {
            const st = visao.missoes.get(p.id);
            return (
              <li key={p.id}>
                <button onClick={() => ir({ t: "missao", pontoId: p.id })}>
                  <span className="ponto-icone">
                    <IconePonto nome={p.icone} tamanho={18} />
                  </span>
                  <strong>{p.palavra}</strong>
                  {st && <RotuloStatus estado={st} />}
                  <ChevronRight size={18} />
                </button>
              </li>
            );
          })}
          <li>
            <button onClick={() => ir({ t: "fase", etapaId: e.id })} className="termometro-linha">
              <span className="ponto-icone">
                <Thermometer size={18} />
              </span>
              <strong>Termômetro</strong>
              <span className="status">{est?.liberado ? "Liberado" : "Depois das missões"}</span>
              <ChevronRight size={18} />
            </button>
          </li>
        </ul>
        <div className="folha-acoes">
          {minha ? (
            <span className="tag-voce">
              <CheckCircle2 size={18} /> Você está aqui
            </span>
          ) : (
            <button className="botao grande primario" onClick={() => aoVotar(e.id)}>
              ESTOU AQUI
            </button>
          )}
          <button className="botao grande claro" onClick={() => ir({ t: "fase", etapaId: e.id })}>
            <BookOpen size={20} /> Ver missões
          </button>
        </div>
      </div>
    </Folha>
  );
}

function Lista({ conteudo, visao, ir }: { conteudo: Conteudo; visao: VisaoMembro; ir: Navegar }) {
  return (
    <div className="lista-etapas">
      {conteudo.etapas.map((e) => (
        <section key={e.id} className="lista-etapa" style={estilo({ "--cor": e.cor })}>
          <button className="lista-etapa-topo" onClick={() => ir({ t: "fase", etapaId: e.id })}>
            <span className="lista-num">{e.numero}</span>
            <span className="lista-etapa-nome">
              <small>ETAPA {e.numero}</small>
              <strong>{e.nome}</strong>
            </span>
            {visao.etapaAtual === e.id && <span className="tag-voce pequena">Você</span>}
            <span className="lista-etapa-icone">
              <IconeEtapa nome={String(e.icone)} tamanho={30} />
            </span>
          </button>
          <p className="lista-objetivo">{e.objetivo}</p>
          <div className="lista-pontos">
            {e.pontos.map((p) => {
              const st = visao.missoes.get(p.id);
              return (
                <article
                  key={p.id}
                  className="cartao-ponto"
                  role="button"
                  tabIndex={0}
                  onClick={() => ir({ t: "missao", pontoId: p.id })}
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter" || ev.key === " ") {
                      ev.preventDefault();
                      ir({ t: "missao", pontoId: p.id });
                    }
                  }}
                >
                  <div className="cartao-ponto-topo">
                    <span className="ponto-icone">
                      <IconePonto nome={p.icone} tamanho={18} />
                    </span>
                    <strong className="palavra">{p.palavra}</strong>
                    {st && <RotuloStatus estado={st} />}
                  </div>
                  <p>{p.descricao}</p>
                  <Versiculos lista={p.versiculos} cor={e.cor} />
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

function Tutorial({ aoFechar }: { aoFechar: () => void }) {
  const [i, setI] = useState(0);
  const passos = [
    {
      icone: <IconeMapa size={44} />,
      titulo: "Escolha sua fase",
      texto: "No mapa, toque na etapa em que você está hoje e aperte ESTOU AQUI. Dá para mudar depois.",
    },
    {
      icone: <ListChecks size={44} />,
      titulo: "Faça as missões",
      texto: "Cada ponto da etapa é uma missão com perguntas para refletir. Escrever vale XP bônus e o líder pode te responder.",
    },
    {
      icone: <Thermometer size={44} />,
      titulo: "Responda ao termômetro",
      texto: "Terminou as missões? O termômetro mostra seu momento real na etapa. Ser sincero também vale XP.",
    },
  ];
  const p = passos[i];
  return (
    <div className="tutorial" role="dialog" aria-modal="true" aria-label="Como funciona">
      <div className="tutorial-cartao surgir" key={i}>
        <div className="tutorial-passos">
          {passos.map((_, j) => (
            <span key={j} className={j <= i ? "ativo" : ""} />
          ))}
        </div>
        <div className="tutorial-icone">{p.icone}</div>
        <small>PASSO {i + 1} DE 3</small>
        <h2>{p.titulo}</h2>
        <p>{p.texto}</p>
        {i === 2 && (
          <p className="dica">
            XP mede participação e constância. A etapa mostra seu momento espiritual. Uma coisa não é a outra.
          </p>
        )}
        <div className="tutorial-acoes">
          <button className="link" onClick={aoFechar}>
            Pular
          </button>
          <button
            className="botao grande primario"
            onClick={() => {
              tocar("toque");
              if (i < 2) setI(i + 1);
              else aoFechar();
            }}
          >
            {i < 2 ? "Próximo" : "Bora!"}
          </button>
        </div>
      </div>
    </div>
  );
}

function SubiuNivel({ nivel, visao, aoFechar }: { nivel: number; visao: VisaoMembro; aoFechar: () => void }) {
  return (
    <div className="subiu-nivel" role="dialog" aria-modal="true" aria-label="Novo nível" onClick={aoFechar}>
      <div className="raios" />
      <div className="subiu-conteudo" onClick={(e) => e.stopPropagation()}>
        <small>NOVO NÍVEL</small>
        <PlantaNivel nivel={nivel} tamanho={190} />
        <h2>
          Nível {nivel} · {visao.xp.nivel.nome}
        </h2>
        <p>Sua constância está dando fruto. Continue firme nos detalhes!</p>
        <button className="botao grande primario" onClick={aoFechar}>
          Continuar
        </button>
      </div>
    </div>
  );
}
