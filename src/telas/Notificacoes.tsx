// Notificações do jogador: respostas do líder, avanços e bônus. Tocar abre o item.
import { Bell, CheckCheck, Gift, MessageCircleHeart, Sprout, Trophy } from "lucide-react";
import * as Acoes from "../lib/acoes";
import type { Notificacao, VisaoMembro } from "../lib/visao";
import { Cabecalho, tempoRelativo, Vazio } from "../ui/comum";
import { useMotor } from "../ui/contexto";
import { tocar } from "../ui/efeitos";
import type { Navegar } from "./Jogo";

const ICONE: Record<Notificacao["tipo"], React.ReactNode> = {
  resposta: <MessageCircleHeart size={22} />,
  avanco: <Trophy size={22} />,
  ainda_nao: <Sprout size={22} />,
  bonus: <Gift size={22} />,
};

export function Notificacoes({ visao, ir, voltar }: { visao: VisaoMembro; ir: Navegar; voltar: () => void }) {
  const m = useMotor();
  const abrir = (n: Notificacao) => {
    tocar("toque");
    if (n.tipo !== "resposta") Acoes.marcarLidas(m, [n]);
    if (n.tipo === "resposta" && n.alvo?.pontoId) ir({ t: "missao", pontoId: n.alvo.pontoId, perguntaId: n.alvo.perguntaId });
    else if ((n.tipo === "avanco" || n.tipo === "ainda_nao") && n.alvo?.etapaId) ir({ t: "fase", etapaId: n.alvo.etapaId });
    else if (n.tipo === "bonus") ir({ t: "perfil" });
  };
  const naoLidas = visao.notificacoes.filter((n) => !n.lida);
  return (
    <div className="tela notificacoes">
      <Cabecalho
        titulo="Notificações"
        sub={naoLidas.length ? `${naoLidas.length} ${naoLidas.length === 1 ? "nova" : "novas"}` : "Tudo em dia"}
        voltar={voltar}
        direita={
          naoLidas.length > 0 && (
            <button className="botao-icone" aria-label="Marcar todas como lidas" onClick={() => Acoes.marcarLidas(m, naoLidas)}>
              <CheckCheck size={22} />
            </button>
          )
        }
      />
      {visao.notificacoes.length === 0 ? (
        <Vazio
          icone={<Bell size={40} />}
          titulo="Nada por aqui ainda"
          texto="Quando o líder responder suas missões ou aprovar um avanço, aparece aqui."
        />
      ) : (
        <ul className="lista-notificacoes">
          {visao.notificacoes.map((n) => (
            <li key={n.id}>
              <button className={`notificacao ${n.lida ? "" : "nova"} ${n.tipo}`} onClick={() => abrir(n)}>
                <span className="notificacao-icone">{ICONE[n.tipo]}</span>
                <span className="notificacao-texto">
                  <strong>{n.titulo}</strong>
                  {n.texto && <span>{n.texto}</span>}
                  <small>{tempoRelativo(n.t)}</small>
                </span>
                {!n.lida && <span className="ponto-novo" aria-label="nova" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
