// Casca do membro: barra de cima, caminho (página inicial) e a etapa pergunta por pergunta.
import { LoaderCircle, UserX } from "lucide-react";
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
import { Marca, StatusConexao } from "../ui/marca";
import { useNav } from "../ui/nav";
import { Caminho } from "./Caminho";
import { TelaEtapa } from "./Etapa";
import { MeuPerfil } from "./MeuPerfil";
import { Sobre } from "./Sobre";

type Tela = { t: "caminho" } | { t: "etapa" };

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
  const [perfil, setPerfil] = useState(false);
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

  const online = (id: string) => m.estaOnline(id);
  const etapa = visao.etapaId ? conteudo.etapa.get(visao.etapaId) : undefined;
  const naEtapa = nav.atual.t === "etapa" && etapa;

  const abrirEtapa = (etapaId: string) => {
    if (etapaId !== visao.etapaId) Acoes.escolherEtapa(m, etapaId);
    if (nav.atual.t !== "etapa") nav.ir({ t: "etapa" });
  };

  return (
    <div className="jogo">
      <header className="barra-jogador">
        <Marca pequena />
        <StatusConexao compacto />
        <span className="pontos-pilula" title="Seus pontos">
          <b>{visao.pontos}</b> pts
        </span>
        <button className="botao-perfil" onClick={() => setPerfil(true)} aria-label="Meu perfil">
          <Personagem nome={visao.nome} cor={visao.cor} tamanho={32} />
        </button>
      </header>
      <main className="jogo-corpo">
        {naEtapa ? (
          <TelaEtapa
            visao={visao}
            etapa={etapa}
            membros={membros}
            liberadas={liberadas}
            online={online}
            voltar={nav.voltar}
          />
        ) : (
          <Caminho visao={visao} membros={membros} conteudo={conteudo} online={online} abrirEtapa={abrirEtapa} sala={nomeSala} />
        )}
      </main>
      <MeuPerfil
        aberto={perfil}
        aoFechar={() => setPerfil(false)}
        visao={visao}
        conteudo={conteudo}
        abrirSobre={() => setSobre(true)}
      />
      <Sobre aberto={sobre} aoFechar={() => setSobre(false)} />
    </div>
  );
}
