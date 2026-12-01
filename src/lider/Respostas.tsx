// Respostas: o líder prepara e envia a resposta de cada pergunta.
// "Enviar" mostra na hora para quem está na pergunta; vale até a próxima rodada.
import { Check, Save, Send, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";
import * as Acoes from "../lib/acoes";
import type { Pergunta, PontoC } from "../lib/conteudo";
import { sugestaoDeResposta } from "../lib/gabarito";
import { passosDaEtapa, type Liberada, type VisaoMembro } from "../lib/visao";
import { Personagem, primeiroNome, useAvisar } from "../ui/comum";
import { useConteudo, useGabarito, useLiberadas, useMembros, useMotor } from "../ui/contexto";
import { tocar } from "../ui/efeitos";
import { IconeEtapa, IconePonto } from "../ui/icones";

/** Texto que já vem no campo: o que o líder salvou ou a sugestão do conteúdo inicial. */
export function respostaBase(gab: Map<string, string>, perguntaId: string): string {
  return gab.get(perguntaId) ?? sugestaoDeResposta(perguntaId) ?? "";
}

export function CaixaEnviar({
  pergunta,
  ponto,
  indice,
  liberada,
  base,
  nela,
  mostrarSalvar,
}: {
  pergunta: Pergunta;
  ponto: PontoC;
  /** posição da pergunta na etapa (0 = primeira) */
  indice: number;
  liberada?: Liberada;
  base: string;
  /** quem está nesta pergunta agora */
  nela?: VisaoMembro[];
  mostrarSalvar?: boolean;
}) {
  const m = useMotor();
  const avisar = useAvisar();
  const inicial = liberada?.texto ?? base;
  const [texto, setTexto] = useState(inicial);
  const [editado, setEditado] = useState(false);
  useEffect(() => {
    if (!editado) setTexto(inicial);
  }, [inicial, editado]);
  const limpo = texto.trim();
  const mudou = limpo !== (liberada?.texto ?? "").trim();
  const esperando = (nela ?? []).length;

  const enviar = () => {
    if (!limpo) return;
    Acoes.enviarResposta(m, pergunta.id, limpo);
    if (limpo !== base.trim()) Acoes.salvarGabarito(m, pergunta.id, limpo);
    setEditado(false);
    tocar("ok");
    avisar({ texto: esperando ? `Resposta enviada para ${esperando} ${esperando === 1 ? "pessoa" : "pessoas"}.` : "Resposta enviada.", tipo: "ok" });
  };

  return (
    <div className={`caixa-enviar ${liberada ? "enviada" : ""} ${esperando && !liberada ? "com-espera" : ""}`}>
      <div className="caixa-enviar-topo">
        <span className="tag">
          <IconePonto nome={ponto.icone} tamanho={13} /> {ponto.palavra} · Pergunta {indice + 1}
        </span>
        {liberada ? (
          <span className="selo-enviada">
            <Check size={14} strokeWidth={3} /> Enviada
          </span>
        ) : esperando ? (
          <span className="selo-esperando">
            <span className="pulso" aria-hidden="true" /> {esperando} esperando
          </span>
        ) : null}
      </div>
      <p className="caixa-enviar-pergunta">{pergunta.texto}</p>
      {esperando > 0 && (
        <div className="caixa-enviar-gente">
          {(nela ?? []).map((v) => (
            <Personagem key={v.pid} nome={v.nome} cor={v.cor} tamanho={22} rotulo={primeiroNome(v.nome)} />
          ))}
        </div>
      )}
      <textarea
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setEditado(true);
        }}
        rows={4}
        maxLength={Acoes.MAX_RESPOSTA_LIDER}
        placeholder="Escreva a resposta que vai aparecer no celular dos membros"
        aria-label={`Resposta para: ${pergunta.texto}`}
      />
      <div className="linha-botoes">
        <button className="botao primario pequeno" disabled={!limpo || (!!liberada && !mudou)} onClick={enviar}>
          {liberada && !mudou ? (
            <>
              <Check size={16} /> Enviada
            </>
          ) : (
            <>
              <Send size={16} /> {liberada ? "Reenviar" : "Enviar resposta"}
            </>
          )}
        </button>
        {liberada && (
          <button
            className="botao fantasma pequeno"
            onClick={() => {
              Acoes.enviarResposta(m, pergunta.id, "");
              tocar("toque");
              avisar({ texto: "Resposta recolhida.", tipo: "info" });
            }}
          >
            <Undo2 size={16} /> Recolher
          </button>
        )}
        {mostrarSalvar && (
          <button
            className="botao fantasma pequeno"
            disabled={limpo === base.trim()}
            onClick={() => {
              Acoes.salvarGabarito(m, pergunta.id, limpo);
              setEditado(false);
              tocar("ok");
              avisar({ texto: "Resposta guardada (ainda não enviada).", tipo: "ok" });
            }}
          >
            <Save size={16} /> Guardar sem enviar
          </button>
        )}
      </div>
    </div>
  );
}

export function Respostas() {
  const conteudo = useConteudo();
  const membros = useMembros();
  const liberadas = useLiberadas();
  const gab = useGabarito();
  return (
    <div className="respostas">
      <p className="dica">
        Prepare aqui as respostas. <strong>Enviar</strong> faz a resposta aparecer na hora para quem está na pergunta (e
        para quem chegar nela depois). As respostas enviadas valem até você começar uma nova rodada.
      </p>
      {conteudo.etapas.map((e) => {
        const passos = passosDaEtapa(e);
        const aqui = membros.filter((v) => v.etapaId === e.id);
        const enviadas = passos.filter((p) => liberadas.has(p.pergunta.id)).length;
        return (
          <details key={e.id} className="grupo-respostas" open={aqui.length > 0}>
            <summary>
              <span className="parada-icone pequeno">
                <IconeEtapa nome={String(e.icone)} tamanho={20} />
              </span>
              <span className="grupo-respostas-titulo">
                <small>ETAPA {e.numero}</small>
                <strong>{e.nome}</strong>
              </span>
              <span className="grupo-respostas-info">
                {enviadas}/{passos.length} enviadas{aqui.length ? ` · ${aqui.length} aqui` : ""}
              </span>
            </summary>
            <div className="grupo-respostas-corpo">
              {passos.map((p) => (
                <CaixaEnviar
                  key={p.pergunta.id}
                  pergunta={p.pergunta}
                  ponto={p.ponto}
                  indice={p.indice}
                  liberada={liberadas.get(p.pergunta.id)}
                  base={respostaBase(gab, p.pergunta.id)}
                  nela={aqui.filter((v) => !v.posicao?.final && v.posicao?.perguntaId === p.pergunta.id)}
                  mostrarSalvar
                />
              ))}
              {passos.length === 0 && <p className="dica">Esta etapa ainda não tem perguntas (aba Conteúdo).</p>}
            </div>
          </details>
        );
      })}
    </div>
  );
}
