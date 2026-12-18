// Casca do membro: barra de cima, caminho (página inicial) e a etapa pergunta por pergunta.
import { BookOpenCheck, LoaderCircle, Route, UserRound, UserX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as Acoes from "../lib/acoes";
import { Personagem, useAvisar } from "../ui/comum";
import {
  useConteudo,
  useLiberadas,
  useMembros,
  useMotor,
  useSala,
  useVersao,
  useVersaoDocs,
  useVisao,
  useZeramentos,
} from "../ui/contexto";
import { tocar } from "../ui/efeitos";
import { BarraAbas, Topo, TituloTela } from "../ui/casca";
import { StatusConexao } from "../ui/marca";
import { useNav } from "../ui/nav";
import { Caminho } from "./Caminho";
import { TelaEtapa } from "./Etapa";
import { TelaPerfil } from "./MeuPerfil";
import { Sobre } from "./Sobre";

type Tela = { t: "caminho" } | { t: "etapa" } | { t: "perfil" };
type AbaMembro = Tela["t"];

export function Jogo() {
  const m = useMotor();
  useVersao();
  const pid = m.eu?.pid ?? null;
  const visao = useVisao(pid);
  const membros = useMembros();
  const conteudo = useConteudo();
  const liberadas = useLiberadas();
  const z = useZeramentos();
  const { nome: nomeSala } = useSala();
  const nav = useNav<Tela>({ t: "caminho" });
  const avisar = useAvisar();
  const [sobre, setSobre] = useState(false);
  const [removido, setRemovido] = useState(false);
  const rodada = useRef(z.respostas ?? 0);

  const versaoDocs = useVersaoDocs();

  useEffect(() => {
    Acoes.registrarVisita(m);
  }, [m]);

  // Alternativas: quando o líder envia a resposta, este aparelho guarda os pontos de quem acertou.
  useEffect(() => {
    Acoes.registrarAcertos(m);
  }, [m, versaoDocs]);

  useEffect(
    () =>
      m.aoEvento((e) => {
        if (e.tipo === "removido") setRemovido(true);
        if (e.tipo === "erro") avisar({ texto: e.mensagem, tipo: "erro", duracao: 7000 });
      }),
    [m, avisar],
  );

  // O líder começou uma nova rodada: todo mundo volta para a primeira pergunta.
  useEffect(() => {
    const atual = z.respostas ?? 0;
    if (atual !== rodada.current) {
      rodada.current = atual;
      tocar("ok");
      avisar({ texto: "O líder começou uma nova rodada. Todo mundo volta para a primeira pergunta.", duracao: 6000 });
    }
  }, [z.respostas, avisar]);

  if (removido)
    return (
      <div className="tela-centro">
        <div className="cartao centro">
          <UserX size={40} />
          <h2>Você foi removido desta célula</h2>
          <p className="dica">Se foi engano, fale com o seu líder. Você pode entrar de novo com outro jogador.</p>
          <button className="botao primario" onClick={() => void m.esquecerJogador()}>
            Entrar de novo
          </button>
        </div>
      </div>
    );

  if (!visao || !m.temConfiguracao())
    return (
      <div className="carregando-tela">
        <LoaderCircle className="girar" size={36} />
        <p>Carregando a célula…</p>
      </div>
    );

  const online = (id: string) => m.vePresenca() && m.estaOnline(id);
  const etapa = visao.etapaId ? conteudo.etapa.get(visao.etapaId) : undefined;
  const aba: AbaMembro = nav.atual.t;

  const abrirEtapa = (etapaId: string) => {
    if (etapaId !== visao.etapaId) Acoes.escolherEtapa(m, etapaId);
    if (nav.atual.t !== "etapa") nav.ir({ t: "etapa" });
  };
  const irAba = (t: AbaMembro) => {
    tocar("toque");
    if (t === nav.atual.t) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (t === "caminho") nav.inicio();
    else if (nav.profundidade > 1) nav.trocar({ t } as Tela);
    else nav.ir({ t } as Tela);
  };

  let corpo;
  if (aba === "etapa")
    corpo = etapa ? (
      <TelaEtapa visao={visao} etapa={etapa} membros={membros} liberadas={liberadas} online={online} voltar={() => irAba("caminho")} />
    ) : (
      <div className="tela-vazia">
        <TituloTela titulo="Minha etapa" subtitulo="Você ainda não escolheu uma etapa" />
        <div className="vazio">
          <strong>Escolha uma etapa no caminho</strong>
          <p>Toque na etapa em que você acha que está. As perguntas dela aparecem aqui.</p>
          <button className="botao primario" onClick={() => irAba("caminho")}>
            Ver o caminho
          </button>
        </div>
      </div>
    );
  else if (aba === "perfil") corpo = <TelaPerfil visao={visao} conteudo={conteudo} abrirSobre={() => setSobre(true)} />;
  else corpo = <Caminho visao={visao} membros={membros} conteudo={conteudo} online={online} abrirEtapa={abrirEtapa} sala={nomeSala} />;

  return (
    <div className="casca">
      <Topo nome={nomeSala} aoNome={() => irAba("caminho")}>
        <StatusConexao compacto />
        <span className="pontos-pilula" title="Seus pontos">
          <b>{visao.pontos}</b> pts
        </span>
        <button type="button" className="topo-perfil" onClick={() => irAba("perfil")} aria-label="Meu perfil" title="Meu perfil">
          <Personagem nome={visao.nome} cor={visao.cor} tamanho={30} />
        </button>
      </Topo>
      <main className="jogo-corpo">{corpo}</main>
      <BarraAbas<AbaMembro>
        abas={[
          { id: "caminho", nome: "Caminho", icone: Route },
          { id: "etapa", nome: "Minha etapa", icone: BookOpenCheck, aviso: !!etapa && !!visao.posicao && !visao.posicao.concluida },
          { id: "perfil", nome: "Perfil", icone: UserRound },
        ]}
        ativa={aba}
        aoTrocar={irAba}
      />
      <Sobre aberto={sobre} aoFechar={() => setSobre(false)} />
    </div>
  );
}
