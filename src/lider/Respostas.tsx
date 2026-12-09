// Respostas: o líder prepara e envia a resposta de cada pergunta.
// "Enviar" mostra na hora para quem está na pergunta; vale até a próxima rodada.
// Alternativas: enviar revela a alternativa certa e o site corrige. Resposta livre: o líder vê o que
// cada um escreveu e marca quem acertou.
import { Check, CheckCircle2, ListChecks, MessageCircle, PenLine, Save, Send, TriangleAlert, Undo2, X } from "lucide-react";
import { useEffect, useState } from "react";
import * as Acoes from "../lib/acoes";
import { pontosDaPergunta, ROTULOS_TIPO, tipoDe, type Pergunta, type PontoC } from "../lib/conteudo";
import { sugestaoDeResposta } from "../lib/gabarito";
import { passosDaEtapa, type Liberada, type VisaoMembro } from "../lib/visao";
import { Confirmar, Personagem, primeiroNome, useAvisar } from "../ui/comum";
import { certaDe, useCertas, useConteudo, useGabarito, useLiberadas, useMembros, useMotor } from "../ui/contexto";
import { tocar } from "../ui/efeitos";
import { IconeEtapa, IconePonto } from "../ui/icones";

/**
 * "Recolher todas as respostas": tira dos celulares, de uma vez, as respostas enviadas destas perguntas.
 * Ninguém sai do lugar; quem está nelas volta a esperar e as respostas preparadas continuam guardadas.
 */
export function RecolherTodas({ ids, deOnde }: { ids: string[]; deOnde: string }) {
  const m = useMotor();
  const avisar = useAvisar();
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button className="botao fantasma pequeno" disabled={!ids.length} onClick={() => setAberto(true)}>
        <Undo2 size={16} /> Recolher todas as respostas{ids.length ? ` (${ids.length})` : ""}
      </button>
      <Confirmar
        aberto={aberto}
        titulo={`Recolher todas as respostas ${deOnde}?`}
        texto={
          <p>
            {ids.length === 1 ? "A resposta enviada some" : `As ${ids.length} respostas enviadas somem`} dos celulares e
            quem está nessas perguntas volta a esperar. Ninguém sai do lugar, e o que você preparou continua guardado para
            enviar de novo.
          </p>
        }
        confirmar="Recolher"
        aoConfirmar={() => {
          Acoes.recolherRespostas(m, ids);
          setAberto(false);
          tocar("toque");
          avisar({ texto: ids.length === 1 ? "Resposta recolhida." : "Respostas recolhidas.", tipo: "info" });
        }}
        aoCancelar={() => setAberto(false)}
      />
    </>
  );
}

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
  membrosEtapa,
  mostrarSalvar,
  compacta,
}: {
  pergunta: Pergunta;
  ponto: PontoC;
  /** posição da pergunta na etapa (0 = primeira) */
  indice: number;
  liberada?: Liberada;
  base: string;
  /** quem está nesta pergunta agora */
  nela?: VisaoMembro[];
  /** todos os membros da etapa (para ver as respostas de alternativas e de resposta livre) */
  membrosEtapa?: VisaoMembro[];
  mostrarSalvar?: boolean;
  /** dentro do roteiro do Ao vivo: sem repetir a pergunta e sem a fila de rostinhos (já aparecem em volta) */
  compacta?: boolean;
}) {
  const m = useMotor();
  const avisar = useAvisar();
  const certas = useCertas();
  const tipo = tipoDe(pergunta);
  const certa = certaDe(pergunta, certas);
  const pts = pontosDaPergunta(pergunta);
  const inicial = liberada ? liberada.texto : base;
  const [texto, setTexto] = useState(inicial);
  const [editado, setEditado] = useState(false);
  useEffect(() => {
    if (!editado) setTexto(inicial);
  }, [inicial, editado]);
  const limpo = texto.trim();
  const mudou = limpo !== (liberada?.texto ?? "").trim() || (tipo === "alternativas" && liberada?.c !== certa);
  const podeEnviar = !!limpo || (tipo === "alternativas" && certa !== undefined);
  const esperando = (nela ?? []).length;
  const respondentes = (membrosEtapa ?? []).filter((v) => v.respostas.has(pergunta.id));
  const [todasLivres, setTodasLivres] = useState(false);
  const LIMITE_LIVRES = 4;
  const livresVisiveis = compacta && !todasLivres ? respondentes.slice(0, LIMITE_LIVRES) : respondentes;

  const enviar = () => {
    if (!podeEnviar) return;
    Acoes.enviarResposta(m, pergunta.id, limpo, tipo === "alternativas" ? certa : undefined);
    if (limpo && limpo !== base.trim()) Acoes.salvarGabarito(m, pergunta.id, limpo);
    setEditado(false);
    tocar("ok");
    avisar({ texto: esperando ? `Resposta enviada para ${esperando} ${esperando === 1 ? "pessoa" : "pessoas"}.` : "Resposta enviada.", tipo: "ok" });
  };

  return (
    <div
      className={`caixa-enviar ${compacta ? "compacta" : ""} ${liberada ? "enviada" : ""} ${esperando && !liberada ? "com-espera" : ""}`}
    >
      {!compacta && (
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
      )}
      {!compacta && <p className="caixa-enviar-pergunta">{pergunta.texto}</p>}
      <p className="caixa-enviar-tipo">
        {tipo === "alternativas" ? <ListChecks size={14} /> : tipo === "livre" ? <PenLine size={14} /> : <MessageCircle size={14} />}{" "}
        {ROTULOS_TIPO[tipo]}
        {pts > 0 ? ` · vale ${pts} pontos` : ""}
        {(tipo === "alternativas" || tipo === "livre") && membrosEtapa ? ` · ${respondentes.length} ${respondentes.length === 1 ? "respondeu" : "responderam"}` : ""}
      </p>
      {tipo === "alternativas" && (
        <>
          <ul className="opcoes-lider">
            {(pergunta.opcoes ?? []).map((o, i) => {
              const quem = respondentes.filter((v) => v.respostas.get(pergunta.id)?.o === i);
              return (
                <li key={i} className={i === certa ? "certa" : ""}>
                  <span className="alternativa-letra">{LETRAS[i]}</span>
                  <span className="opcao-lider-texto">{o}</span>
                  {i === certa && <CheckCircle2 size={16} aria-label="Alternativa certa" />}
                  {membrosEtapa && (
                    <span className="opcao-lider-quem" title={quem.map((v) => v.nome).join(", ")}>
                      {quem.slice(0, 4).map((v) => (
                        <Personagem key={v.pid} nome={v.nome} cor={v.cor} tamanho={20} />
                      ))}
                      <b>{quem.length}</b>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          {certa === undefined && (
            <p className="aviso-certa">
              <TriangleAlert size={14} /> Marque a alternativa certa na aba Conteúdo para o site corrigir.
            </p>
          )}
        </>
      )}
      {tipo === "livre" && membrosEtapa && (
        <ul className="respostas-livres">
          {respondentes.length === 0 && <li className="vazia">Ninguém escreveu ainda.</li>}
          {livresVisiveis.map((v) => {
            const r = v.respostas.get(pergunta.id);
            const marca = v.marcas.get(pergunta.id);
            return (
              <li key={v.pid} className={marca === true ? "certa" : marca === false ? "errada" : ""}>
                <Personagem nome={v.nome} cor={v.cor} tamanho={26} />
                <div className="resposta-livre-textos">
                  <strong>{primeiroNome(v.nome)}</strong>
                  <p>{r?.t}</p>
                </div>
                <div className="marcar-acerto">
                  <button
                    className={`botao-icone mini ${marca === true ? "ativo-ok" : ""}`}
                    aria-label={`${primeiroNome(v.nome)} acertou`}
                    aria-pressed={marca === true}
                    onClick={() => {
                      Acoes.marcarAcerto(m, v.pid, pergunta.id, marca === true ? null : true);
                      tocar("toque");
                    }}
                  >
                    <Check size={16} />
                  </button>
                  <button
                    className={`botao-icone mini ${marca === false ? "ativo-erro" : ""}`}
                    aria-label={`${primeiroNome(v.nome)} não acertou`}
                    aria-pressed={marca === false}
                    onClick={() => {
                      Acoes.marcarAcerto(m, v.pid, pergunta.id, marca === false ? null : false);
                      tocar("toque");
                    }}
                  >
                    <X size={16} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {tipo === "livre" && compacta && respondentes.length > LIMITE_LIVRES && (
        <button className="ver-todas-livres" onClick={() => setTodasLivres(!todasLivres)}>
          {todasLivres ? "Mostrar menos" : `Ver todas as ${respondentes.length} respostas`}
        </button>
      )}
      {esperando > 0 && !compacta && (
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
        placeholder={
          tipo === "alternativas"
            ? "Explicação que aparece junto com a alternativa certa (opcional)"
            : "Escreva a resposta que vai aparecer no celular dos membros"
        }
        aria-label={`Resposta para: ${pergunta.texto}`}
      />
      <div className="linha-botoes">
        <button className="botao primario pequeno" disabled={!podeEnviar || (!!liberada && !mudou)} onClick={enviar}>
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

const LETRAS = ["A", "B", "C", "D", "E", "F"];

export function Respostas() {
  const conteudo = useConteudo();
  const membros = useMembros();
  const liberadas = useLiberadas();
  const gab = useGabarito();
  const todasEnviadas = conteudo.etapas.flatMap((e) =>
    passosDaEtapa(e)
      .filter((p) => liberadas.has(p.pergunta.id))
      .map((p) => p.pergunta.id),
  );
  return (
    <div className="respostas">
      <div className="respostas-topo">
        <p className="dica">
          Prepare aqui as respostas. <strong>Enviar</strong> faz a resposta aparecer na hora para quem está na pergunta (e
          para quem chegar nela depois). As respostas enviadas valem até você recolher ou começar uma nova rodada.
        </p>
        <RecolherTodas ids={todasEnviadas} deOnde="de todas as etapas" />
      </div>
      {conteudo.etapas.map((e) => {
        const passos = passosDaEtapa(e);
        const aqui = membros.filter((v) => v.etapaId === e.id);
        const enviadasIds = passos.filter((p) => liberadas.has(p.pergunta.id)).map((p) => p.pergunta.id);
        const enviadas = enviadasIds.length;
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
              {enviadas > 0 && (
                <div className="grupo-respostas-acoes">
                  <RecolherTodas ids={enviadasIds} deOnde={`da etapa ${e.nome}`} />
                </div>
              )}
              {passos.map((p) => (
                <CaixaEnviar
                  key={p.pergunta.id}
                  pergunta={p.pergunta}
                  ponto={p.ponto}
                  indice={p.indice}
                  liberada={liberadas.get(p.pergunta.id)}
                  base={respostaBase(gab, p.pergunta.id)}
                  nela={aqui.filter((v) => !v.posicao?.final && v.posicao?.perguntaId === p.pergunta.id)}
                  membrosEtapa={aqui}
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
