// Pedaços do painel do líder usados em várias abas.
import { Check, LoaderCircle, Send, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import * as Acoes from "../lib/acoes";
import { MAX_RESPOSTA_LIDER } from "../lib/acoes";
import * as A from "../lib/armazenamento";
import type { Pedido, RespostaLider, VisaoMembro } from "../lib/visao";
import { dataHora, useAvisar } from "../ui/comum";
import { useConteudo, useMotor } from "../ui/contexto";
import { tocar } from "../ui/efeitos";

// ------------------------------------------------------------------ "vistos" (por aparelho)

type Vistos = Record<string, number>;
const ouvintes = new Set<() => void>();
let cache: { chave: string; v: Vistos } | null = null;

function lerVistos(chave: string): Vistos {
  if (cache?.chave !== chave) cache = { chave, v: A.ler<Vistos>(chave) ?? {} };
  return cache.v;
}

export function useVistos() {
  const m = useMotor();
  const chave = `vistos.${m.celula.id}`;
  const vistos = useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => lerVistos(chave),
  );
  const marcar = useCallback(
    (itens: Array<{ pid: string; perguntaId: string; t: number }>) => {
      const atual = { ...lerVistos(chave) };
      let mudou = false;
      for (const i of itens) {
        const k = `${i.pid}:${i.perguntaId}`;
        if ((atual[k] ?? 0) < i.t) {
          atual[k] = i.t;
          mudou = true;
        }
      }
      if (!mudou) return;
      cache = { chave, v: atual };
      A.gravar(chave, atual);
      ouvintes.forEach((f) => f());
    },
    [chave],
  );
  const eNova = useCallback((pid: string, perguntaId: string, t: number) => (vistos[`${pid}:${perguntaId}`] ?? 0) < t, [vistos]);
  return { vistos, marcar, eNova };
}

export function contarNovas(membro: VisaoMembro, eNova: (pid: string, q: string, t: number) => boolean): number {
  let n = 0;
  for (const r of membro.reflexoes.values()) if (eNova(membro.pid, r.perguntaId, r.atualizadoEm)) n++;
  return n;
}

// ------------------------------------------------------------------ responder ao membro

export function CampoResposta({ pid, perguntaId, resposta }: { pid: string; perguntaId: string; resposta?: RespostaLider }) {
  const m = useMotor();
  const avisar = useAvisar();
  const [editando, setEditando] = useState(!resposta);
  const [texto, setTexto] = useState(resposta?.texto ?? "");
  const [enviado, setEnviado] = useState(false);
  useEffect(() => {
    if (!editando) setTexto(resposta?.texto ?? "");
  }, [resposta?.texto, editando]);
  const salvar = (valor: string) => {
    Acoes.responderMembro(m, pid, perguntaId, valor);
    tocar("ok");
    setEditando(false);
    setEnviado(true);
    setTimeout(() => setEnviado(false), 2500);
    avisar({ texto: valor.trim() ? "Resposta enviada. O membro é avisado na hora." : "Resposta apagada.", tipo: "ok" });
  };
  if (!editando && resposta)
    return (
      <div className="resposta-lider-salva">
        <div className="balao-lider pequeno">
          <strong>
            Sua resposta {enviado && <Check size={14} />}
          </strong>
          <p>{resposta.texto}</p>
          <small>{dataHora(resposta.t)}</small>
        </div>
        <div className="linha-botoes">
          <button className="botao secundario pequeno" onClick={() => setEditando(true)}>
            Editar
          </button>
          <button className="botao secundario pequeno" onClick={() => salvar("")} aria-label="Apagar resposta">
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    );
  return (
    <form
      className="campo-resposta-lider"
      onSubmit={(e) => {
        e.preventDefault();
        if (texto.trim()) salvar(texto);
      }}
    >
      <label className="campo">
        <span>Responder ao membro</span>
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value.slice(0, MAX_RESPOSTA_LIDER))}
          rows={3}
          placeholder="Uma palavra de cuidado, uma pergunta, um versículo…"
        />
      </label>
      <div className="linha-botoes">
        {resposta && (
          <button type="button" className="botao secundario pequeno" onClick={() => setEditando(false)}>
            Cancelar
          </button>
        )}
        <button className="botao primario pequeno" disabled={!texto.trim()}>
          <Send size={16} /> {resposta ? "Salvar" : "Responder"}
        </button>
      </div>
    </form>
  );
}

// ------------------------------------------------------------------ decisão de avanço

export function DecisaoAvanco({ membro, pedido }: { membro: VisaoMembro; pedido: Pedido }) {
  const m = useMotor();
  const conteudo = useConteudo();
  const avisar = useAvisar();
  const [modo, setModo] = useState<"botoes" | "ainda" | "enviando">("botoes");
  const [msg, setMsg] = useState("");
  const de = conteudo.etapa.get(pedido.etapaId);
  const para = useMemo(() => {
    const i = conteudo.etapas.findIndex((e) => e.id === pedido.etapaId);
    return i >= 0 ? conteudo.etapas[i + 1] : undefined;
  }, [conteudo, pedido.etapaId]);
  if (pedido.decisao)
    return (
      <div className={`decisao ${pedido.decisao.status}`}>
        {pedido.decisao.status === "aprovado" ? <Check size={16} /> : <X size={16} />}
        {pedido.decisao.status === "aprovado" ? "Avanço aprovado" : "Ainda não"} · {dataHora(pedido.decisao.t)}
        {pedido.decisao.mensagem && <p>"{pedido.decisao.mensagem}"</p>}
      </div>
    );
  const decidir = (status: "aprovado" | "ainda_nao") => {
    setModo("enviando");
    Acoes.decidirAvanco(m, membro.pid, pedido.id, pedido.etapaId, status, msg);
    tocar(status === "aprovado" ? "conquista" : "ok");
    avisar({
      texto: status === "aprovado" ? `${membro.nome} avançou para a Etapa ${para?.numero ?? ""}!` : "Resposta enviada ao membro.",
      tipo: "ok",
    });
  };
  return (
    <div className="decisao-avanco">
      <p className="dica">
        Termômetro "FIRME" em {dataHora(pedido.t)}: pedido para ir da <strong>Etapa {de?.numero}</strong> para a{" "}
        <strong>Etapa {para?.numero ?? "?"}</strong>.
      </p>
      {modo === "ainda" ? (
        <>
          <label className="campo">
            <span>Mensagem (opcional)</span>
            <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={2} placeholder="Ex.: Vamos conversar no domingo?" />
          </label>
          <div className="linha-botoes">
            <button className="botao secundario pequeno" onClick={() => setModo("botoes")}>
              Voltar
            </button>
            <button className="botao primario pequeno" onClick={() => decidir("ainda_nao")}>
              Enviar "Ainda não"
            </button>
          </div>
        </>
      ) : (
        <div className="linha-botoes">
          <button className="botao secundario pequeno" disabled={modo === "enviando"} onClick={() => setModo("ainda")}>
            Ainda não
          </button>
          <button className="botao primario pequeno" disabled={modo === "enviando" || !para} onClick={() => decidir("aprovado")}>
            {modo === "enviando" ? <LoaderCircle className="girar" size={16} /> : <Check size={16} />} Aprovar avanço
          </button>
        </div>
      )}
    </div>
  );
}
