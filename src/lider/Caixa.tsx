// Caixa de entrada: respostas novas e pedidos de avanço, em tempo real, com filtros.
import { Inbox, MessageSquareReply } from "lucide-react";
import { useMemo, useState } from "react";
import { montarCaixa } from "../lib/visao";
import { Avatar, estilo, tempoRelativo, Vazio } from "../ui/comum";
import { useConteudo, useMembros } from "../ui/contexto";
import { CampoResposta, DecisaoAvanco, useVistos } from "./comumLider";

type Filtro = "todas" | "nao" | "pedidos";

export function Caixa({ abrirMembro }: { abrirMembro: (pid: string) => void }) {
  const membros = useMembros();
  const conteudo = useConteudo();
  const { eNova, marcar } = useVistos();
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [etapa, setEtapa] = useState<string | null>(null);
  const [limite, setLimite] = useState(40);
  const itens = useMemo(() => montarCaixa(membros, conteudo), [membros, conteudo]);
  const porPid = useMemo(() => new Map(membros.map((x) => [x.pid, x])), [membros]);
  const filtrados = itens.filter((i) => {
    if (etapa && i.etapa?.id !== etapa) return false;
    if (filtro === "pedidos") return i.tipo === "pedido";
    if (filtro === "nao") return i.tipo === "resposta" ? !i.respondida && !!i.texto?.trim() : !i.respondida;
    return true;
  });
  const naoRespondidas = itens.filter((i) => i.tipo === "resposta" && !i.respondida && i.texto?.trim()).length;
  const novas = itens.filter((i) => i.tipo === "resposta" && i.perguntaId && eNova(i.pid, i.perguntaId, i.t));

  return (
    <div className="caixa">
      <div className="filtros" role="group" aria-label="Filtros">
        {(
          [
            ["todas", "Todas"],
            ["nao", `Não respondidas (${naoRespondidas})`],
            ["pedidos", "Pedidos de avanço"],
          ] as const
        ).map(([id, rotulo]) => (
          <button key={id} className={`chip grande ${filtro === id ? "ativo" : ""}`} onClick={() => setFiltro(id)}>
            {rotulo}
          </button>
        ))}
      </div>
      <div className="filtros" role="group" aria-label="Filtrar por etapa">
        <button className={`chip ${!etapa ? "ativo" : ""}`} onClick={() => setEtapa(null)}>
          Todas as etapas
        </button>
        {conteudo.etapas.map((e) => (
          <button
            key={e.id}
            className={`chip ${etapa === e.id ? "ativo" : ""}`}
            style={estilo({ "--cor": e.cor })}
            onClick={() => setEtapa(etapa === e.id ? null : e.id)}
          >
            {e.numero} · {e.nome}
          </button>
        ))}
      </div>
      {novas.length > 0 && (
        <button
          className="link"
          onClick={() => marcar(novas.map((i) => ({ pid: i.pid, perguntaId: i.perguntaId as string, t: i.t })))}
        >
          Marcar {novas.length} como vistas
        </button>
      )}
      {filtrados.length === 0 ? (
        <Vazio icone={<Inbox size={40} />} titulo="Nada por aqui" texto="Respostas e pedidos chegam aqui em tempo real." />
      ) : (
        <ul className="lista-caixa">
          {filtrados.slice(0, limite).map((i) => {
            const membro = porPid.get(i.pid);
            const ponto = i.pontoId ? conteudo.ponto.get(i.pontoId) : undefined;
            const pergunta = i.perguntaId ? conteudo.pergunta.get(i.perguntaId) : undefined;
            const nova = i.tipo === "resposta" && i.perguntaId ? eNova(i.pid, i.perguntaId, i.t) : !i.respondida;
            return (
              <li key={i.id} className={`item-caixa ${nova ? "nova" : ""}`} style={estilo({ "--cor": i.etapa?.cor })}>
                <button className="item-caixa-topo" onClick={() => abrirMembro(i.pid)}>
                  <Avatar nome={i.nome} cor={i.cor} tamanho={38} />
                  <span>
                    <strong>{i.nome}</strong>
                    <small>
                      {i.tipo === "pedido" ? "Pedido de avanço" : `Etapa ${i.etapa?.numero} · ${ponto?.palavra ?? ""}`} ·{" "}
                      {tempoRelativo(i.t)}
                    </small>
                  </span>
                  {nova && <span className="tag-nova">nova</span>}
                  {i.tipo === "resposta" && i.respondida && (
                    <span className="status respondida">
                      <MessageSquareReply size={14} /> respondida
                    </span>
                  )}
                </button>
                {i.tipo === "resposta" ? (
                  <>
                    <p className="resposta-pergunta">{pergunta?.texto}</p>
                    <p className={i.texto ? "resposta-texto" : "resposta-texto vazia"}>
                      {i.texto || 'Só marcou "Refleti sobre isso"'}
                    </p>
                    {i.perguntaId && membro && (
                      <CampoResposta pid={i.pid} perguntaId={i.perguntaId} resposta={membro.respostasLider.get(i.perguntaId)} />
                    )}
                  </>
                ) : (
                  membro && i.pedido && <DecisaoAvanco membro={membro} pedido={i.pedido} />
                )}
              </li>
            );
          })}
        </ul>
      )}
      {filtrados.length > limite && (
        <button className="botao secundario largo" onClick={() => setLimite(limite + 40)}>
          Carregar mais
        </button>
      )}
    </div>
  );
}
