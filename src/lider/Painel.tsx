// Painel do líder: abas, tempo real e "Sair do modo líder".
import {
  BookKey,
  Inbox,
  LogOut,
  Map as IconeMapa,
  PencilRuler,
  Settings,
  TrendingUp,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import * as A from "../lib/armazenamento";
import { Avatar, Confirmar, estilo, Folha, tempoRelativo, useAvisar, Vazio } from "../ui/comum";
import { useConteudo, useJogadoresMapa, useMembros, useMotor, useNomeCelula } from "../ui/contexto";
import { tocar, vibrar } from "../ui/efeitos";
import { IconeEtapa } from "../ui/icones";
import { useNav } from "../ui/nav";
import { Trilha } from "../ui/trilha";
import { StatusConexao } from "../telas/Entrada";
import { Ajustes } from "./Ajustes";
import { Caixa } from "./Caixa";
import { contarNovas, DecisaoAvanco, useVistos } from "./comumLider";
import { EditorConteudo } from "./EditorConteudo";
import { Gabarito } from "./Gabarito";
import { MembroDetalhe, Membros } from "./Membros";

export type Aba = "mapa" | "membros" | "caixa" | "avancos" | "gabarito" | "conteudo" | "ajustes";
type TelaLider = { aba: Aba; membro?: string };

const ABAS: Array<{ id: Aba; rotulo: string; icone: ReactNode }> = [
  { id: "mapa", rotulo: "Mapa ao vivo", icone: <IconeMapa size={18} /> },
  { id: "membros", rotulo: "Membros", icone: <Users size={18} /> },
  { id: "caixa", rotulo: "Caixa de entrada", icone: <Inbox size={18} /> },
  { id: "avancos", rotulo: "Avanços", icone: <TrendingUp size={18} /> },
  { id: "gabarito", rotulo: "Gabarito", icone: <BookKey size={18} /> },
  { id: "conteudo", rotulo: "Conteúdo", icone: <PencilRuler size={18} /> },
  { id: "ajustes", rotulo: "Ajustes", icone: <Settings size={18} /> },
];

export function Painel() {
  const m = useMotor();
  const membros = useMembros();
  const nomeCelula = useNomeCelula();
  const avisar = useAvisar();
  const { eNova } = useVistos();
  const inicial = (A.ler<Aba>("abaLider") ?? "mapa") as Aba;
  const nav = useNav<TelaLider>({ aba: ABAS.some((a) => a.id === inicial) ? inicial : "mapa" });
  const [sair, setSair] = useState(false);
  const tela = nav.atual;

  const novas = useMemo(() => membros.reduce((n, x) => n + contarNovas(x, eNova), 0), [membros, eNova]);
  const pendentes = useMemo(() => membros.reduce((n, x) => n + x.pedidos.filter((p) => !p.decisao).length, 0), [membros]);
  const online = membros.filter((x) => m.estaOnline(x.pid)).length;

  useEffect(
    () =>
      m.aoEvento((e) => {
        if (e.tipo === "erro") avisar({ texto: e.mensagem, tipo: "erro" });
        if (e.tipo !== "doc" || !e.remoto || !e.c.pid) return;
        const nome = m.perfilBase(e.c.pid)?.nome ?? "Alguém";
        if (e.c.tipo === "resp" && e.novas.length) {
          tocar("toque");
          avisar({
            texto: `${nome} respondeu uma missão`,
            acao: { rotulo: "Ver", fazer: () => nav.ir({ aba: "membros", membro: e.c.pid }) },
          });
        }
        if (e.c.tipo === "priv" && e.novas.some((k) => k.startsWith("ped:"))) {
          tocar("ok");
          vibrar(80);
          avisar({ texto: `${nome} pediu para avançar de etapa`, acao: { rotulo: "Ver", fazer: () => nav.ir({ aba: "avancos" }) } });
        }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [m],
  );

  const trocarAba = (a: Aba) => {
    tocar("toque");
    A.gravar("abaLider", a);
    if (tela.membro) nav.trocar({ aba: a });
    else nav.trocar({ aba: a });
    window.scrollTo({ top: 0 });
  };
  const abrirMembro = (pid: string) => nav.ir({ aba: tela.aba, membro: pid });

  let corpo: ReactNode;
  if (tela.membro) corpo = <MembroDetalhe pid={tela.membro} voltar={nav.voltar} />;
  else if (tela.aba === "mapa") corpo = <MapaVivo abrirMembro={abrirMembro} />;
  else if (tela.aba === "membros") corpo = <Membros abrirMembro={abrirMembro} />;
  else if (tela.aba === "caixa") corpo = <Caixa abrirMembro={abrirMembro} />;
  else if (tela.aba === "avancos") corpo = <Avancos abrirMembro={abrirMembro} />;
  else if (tela.aba === "gabarito") corpo = <Gabarito />;
  else if (tela.aba === "conteudo") corpo = <EditorConteudo />;
  else corpo = <Ajustes pedirSaida={() => setSair(true)} />;

  return (
    <div className="painel">
      <header className="painel-topo">
        <div className="painel-marca">
          <strong>Painel do líder</strong>
          <span>
            {nomeCelula} · {membros.length} {membros.length === 1 ? "membro" : "membros"} · {online} online
          </span>
        </div>
        <StatusConexao />
        <button className="botao secundario pequeno" onClick={() => setSair(true)}>
          <LogOut size={16} /> <span className="some-celular">Sair do modo líder</span>
        </button>
      </header>
      <nav className="abas" role="tablist" aria-label="Abas do painel">
        {ABAS.map((a) => {
          const badge = a.id === "caixa" ? novas : a.id === "avancos" ? pendentes : 0;
          return (
            <button
              key={a.id}
              role="tab"
              aria-selected={tela.aba === a.id && !tela.membro}
              className={tela.aba === a.id ? "ativa" : ""}
              onClick={() => trocarAba(a.id)}
            >
              {a.icone}
              <span>{a.rotulo}</span>
              {badge > 0 && <span className="badge">{badge}</span>}
            </button>
          );
        })}
      </nav>
      <main className="painel-corpo">{corpo}</main>
      <Confirmar
        aberto={sair}
        titulo="Sair do modo líder?"
        texto={<p>Este aparelho deixa de ter acesso ao painel. Para entrar de novo, é preciso a senha.</p>}
        confirmar="Sair"
        aoConfirmar={() => {
          setSair(false);
          A.apagar("abaLider");
          void m.sairDoModoLider();
        }}
        aoCancelar={() => setSair(false)}
      />
    </div>
  );
}

function MapaVivo({ abrirMembro }: { abrirMembro: (pid: string) => void }) {
  const conteudo = useConteudo();
  const jogadores = useJogadoresMapa();
  const [etapa, setEtapa] = useState<string | null>(null);
  const online = jogadores.filter((j) => j.online);
  const semEtapa = jogadores.filter((j) => !j.etapaId);
  const e = etapa ? conteudo.etapa.get(etapa) : undefined;
  const naEtapa = jogadores.filter((j) => j.etapaId === etapa).sort((a, b) => Number(b.online) - Number(a.online));
  return (
    <div className="mapa-vivo">
      <div className="resumo-etapas">
        <div className="resumo-total">
          <strong>{jogadores.length}</strong>
          <span>jogadores</span>
        </div>
        <div className="resumo-total online">
          <strong>{online.length}</strong>
          <span>online agora</span>
        </div>
        {conteudo.etapas.map((x) => (
          <button key={x.id} className="resumo-etapa" style={estilo({ "--cor": x.cor })} onClick={() => setEtapa(x.id)}>
            <span>{x.numero}</span>
            <strong>{jogadores.filter((j) => j.etapaId === x.id).length}</strong>
            <small>{x.nome}</small>
          </button>
        ))}
      </div>
      {semEtapa.length > 0 && (
        <p className="dica">
          Ainda sem etapa: {semEtapa.map((j) => j.nome).join(", ")}
        </p>
      )}
      <div className="mapa-vivo-trilha">
        <Trilha
          etapas={conteudo.etapas}
          jogadores={jogadores}
          aoTocarEtapa={(x) => setEtapa(x.id)}
          aoTocarJogador={abrirMembro}
          rolarAoAbrir={false}
        />
      </div>
      <Folha aberta={!!e} aoFechar={() => setEtapa(null)} titulo={e ? `Etapa ${e.numero}` : "Etapa"} cor={e?.cor}>
        {e && (
          <div className="folha-etapa" style={estilo({ "--cor": e.cor })}>
            <div className="folha-etapa-topo">
              <span className="folha-etapa-icone">
                <IconeEtapa nome={String(e.icone)} tamanho={40} />
              </span>
              <div>
                <small>ETAPA {e.numero}</small>
                <h2>{e.nome}</h2>
              </div>
            </div>
            {naEtapa.length === 0 ? (
              <p className="dica">Ninguém nesta etapa agora.</p>
            ) : (
              <ul className="lista-pessoas">
                {naEtapa.map((j) => (
                  <li key={j.pid}>
                    <button
                      onClick={() => {
                        setEtapa(null);
                        abrirMembro(j.pid);
                      }}
                    >
                      <Avatar nome={j.nome} cor={j.cor} tamanho={36} online={j.online} />
                      <strong>{j.nome}</strong>
                      <small>{j.online ? "online agora" : tempoRelativo(j.visto)}</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Folha>
    </div>
  );
}

function Avancos({ abrirMembro }: { abrirMembro: (pid: string) => void }) {
  const membros = useMembros();
  const conteudo = useConteudo();
  const pendentes = membros.flatMap((x) => x.pedidos.filter((p) => !p.decisao).map((p) => ({ membro: x, pedido: p })));
  const decididos = membros
    .flatMap((x) => x.pedidos.filter((p) => p.decisao).map((p) => ({ membro: x, pedido: p })))
    .sort((a, b) => (b.pedido.decisao?.t ?? 0) - (a.pedido.decisao?.t ?? 0))
    .slice(0, 30);
  return (
    <div className="avancos">
      <h2 className="secao-titulo">Pedidos de avanço</h2>
      {pendentes.length === 0 && (
        <Vazio
          icone={<TrendingUp size={36} />}
          titulo="Nenhum pedido pendente"
          texto='Quando alguém marcar "Sim (mais de 80%)" no termômetro da etapa em que está, o pedido aparece aqui.'
        />
      )}
      {pendentes.map(({ membro, pedido }) => {
        const e = conteudo.etapa.get(pedido.etapaId);
        return (
          <article key={pedido.id} className="cartao-lider" style={estilo({ "--cor": e?.cor })}>
            <button className="cartao-lider-topo" onClick={() => abrirMembro(membro.pid)}>
              <Avatar nome={membro.nome} cor={membro.cor} tamanho={40} />
              <span>
                <strong>{membro.nome}</strong>
                <small>
                  Etapa {e?.numero} · {e?.nome} · {membro.xp.total} XP
                </small>
              </span>
            </button>
            <DecisaoAvanco membro={membro} pedido={pedido} />
          </article>
        );
      })}
      {decididos.length > 0 && (
        <>
          <h3 className="secao-titulo">Decididos</h3>
          {decididos.map(({ membro, pedido }) => (
            <article key={pedido.id} className="cartao-lider compacto">
              <button className="cartao-lider-topo" onClick={() => abrirMembro(membro.pid)}>
                <Avatar nome={membro.nome} cor={membro.cor} tamanho={32} />
                <strong>{membro.nome}</strong>
              </button>
              <DecisaoAvanco membro={membro} pedido={pedido} />
            </article>
          ))}
        </>
      )}
    </div>
  );
}
