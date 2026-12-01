// Perfil do jogador: XP, nível, sequência, medalhas, termômetros, respostas e ajustes.
import {
  Award,
  ChevronDown,
  Copy,
  Flame,
  History,
  Info,
  KeyRound,
  Lock,
  LogOut,
  MessageCircleHeart,
  Pencil,
  ReceiptText,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useState } from "react";
import * as Acoes from "../lib/acoes";
import type { Medalha, VisaoMembro } from "../lib/visao";
import {
  Avatar,
  Barra,
  Cabecalho,
  CORES_AVATAR,
  Contador,
  dataCurta,
  estilo,
  Folha,
  Selo,
  useAvisar,
} from "../ui/comum";
import { useConteudo, useMotor } from "../ui/contexto";
import { prefs, salvarPrefs, tocar } from "../ui/efeitos";
import { IconeEtapa, IconePonto, PlantaNivel } from "../ui/icones";
import type { Navegar } from "./Jogo";
import { Sobre } from "./Sobre";

export function Perfil({
  visao,
  ir,
  voltar,
  pedirTroca,
}: {
  visao: VisaoMembro;
  ir: Navegar;
  voltar: () => void;
  pedirTroca: () => void;
}) {
  const m = useMotor();
  const conteudo = useConteudo();
  const avisar = useAvisar();
  const [medalha, setMedalha] = useState<Medalha | null>(null);
  const [editar, setEditar] = useState(false);
  const [codigo, setCodigo] = useState(false);
  const [sobre, setSobre] = useState(false);
  const [extrato, setExtrato] = useState(false);
  const [som, setSom] = useState(prefs().som);
  const n = visao.xp.nivel;
  const etapa = visao.etapaAtual ? conteudo.etapa.get(visao.etapaAtual) : undefined;
  const ganhas = visao.medalhas.filter((x) => x.ganha);
  const grade = visao.medalhas.filter((x) => x.ganha || x.tipo !== "missao");

  return (
    <div className="tela perfil">
      <Cabecalho titulo="Meu perfil" voltar={voltar} />
      <section className="perfil-topo">
        <div className="perfil-avatar">
          <Avatar nome={visao.nome} cor={visao.cor} tamanho={96} />
          <button className="botao-icone mini" aria-label="Editar nome e cor" onClick={() => setEditar(true)}>
            <Pencil size={16} />
          </button>
        </div>
        <h2>{visao.nome}</h2>
        {etapa ? (
          <button className="chip-etapa" style={estilo({ "--cor": etapa.cor })} onClick={() => ir({ t: "fase", etapaId: etapa.id })}>
            <IconeEtapa nome={String(etapa.icone)} tamanho={18} /> Etapa {etapa.numero} · {etapa.nome}
          </button>
        ) : (
          <span className="dica">Ainda sem etapa escolhida</span>
        )}
        <small className="dica">Na jornada desde {dataCurta(visao.criadoEm)}</small>
      </section>

      <section className="perfil-numeros">
        <div className="numero">
          <Star size={20} fill="currentColor" className="dourado" />
          <strong>
            <Contador valor={visao.xp.total} />
          </strong>
          <span>XP</span>
        </div>
        <div className="numero">
          <PlantaNivel nivel={n.numero} tamanho={36} />
          <strong>{n.nome}</strong>
          <span>Nível {n.numero}</span>
        </div>
        <div className="numero">
          <Flame size={20} className="laranja" />
          <strong>{visao.seq.atual}</strong>
          <span>dias seguidos (recorde {visao.seq.max})</span>
        </div>
        <div className="numero">
          <Award size={20} className="dourado" />
          <strong>{ganhas.length}</strong>
          <span>medalhas</span>
        </div>
      </section>

      <section className="cartao-claro">
        <div className="linha-nivel">
          <span>
            Nível {n.numero} · <strong>{n.nome}</strong>
          </span>
          <span>{n.proximo ? `faltam ${n.falta} XP para ${n.proximo.nome}` : "nível máximo!"}</span>
        </div>
        <Barra valor={n.progresso} cor="var(--dourado)" rotulo="Progresso de nível" />
        <p className="explica-xp">
          <Info size={16} /> XP e nível medem participação e constância. A etapa mostra o seu momento espiritual. Uma coisa
          não é a outra: alguém pode ter muito XP e ainda estar numa etapa inicial, e está tudo bem.
        </p>
      </section>

      <h3 className="secao-titulo">
        <Award size={18} /> Medalhas
      </h3>
      <div className="grade-medalhas">
        {grade.map((x) => (
          <button
            key={x.id}
            className={`medalha ${x.ganha ? "ganha" : "bloqueada"} ${x.tipo}`}
            style={estilo({ "--cor": x.cor ?? "#F2C14E" })}
            onClick={() => {
              tocar("toque");
              setMedalha(x);
            }}
          >
            <span className="medalha-disco">{x.ganha ? <IconePonto nome={x.icone} tamanho={24} /> : <Lock size={18} />}</span>
            <span className="medalha-nome">{x.titulo}</span>
          </button>
        ))}
      </div>

      <h3 className="secao-titulo">
        <History size={18} /> Termômetros
      </h3>
      <div className="cartao-claro lista-termos">
        {conteudo.etapas.map((e) => {
          const est = visao.etapas.get(e.id);
          return (
            <div key={e.id} className="linha-termo">
              <span className="linha-termo-etapa" style={estilo({ "--cor": e.cor })}>
                {e.numero}
              </span>
              <span className="linha-termo-nome">{e.nome}</span>
              {est?.ultimo ? (
                <span className="linha-termo-res">
                  <Selo resultado={est.ultimo.resultado} pequeno />
                  <small>
                    {dataCurta(est.ultimo.t)}
                    {est.termometros.length > 1 && ` · ${est.termometros.length}x`}
                  </small>
                </span>
              ) : (
                <small className="dica">ainda não</small>
              )}
            </div>
          );
        })}
      </div>

      {visao.historico.length > 0 && (
        <>
          <h3 className="secao-titulo">
            <History size={18} /> Minhas etapas
          </h3>
          <ul className="cartao-claro linha-tempo">
            {visao.historico.map((h, i) => {
              const e = conteudo.etapa.get(h.etapaId);
              return (
                <li key={i}>
                  <span className="ponto-tempo" style={estilo({ "--cor": e?.cor })} />
                  <span>
                    {h.origem === "aprovacao" ? "Avanço aprovado para " : "Escolheu "}
                    <strong>{e ? `Etapa ${e.numero} · ${e.nome}` : "etapa removida"}</strong>
                  </span>
                  <small>{dataCurta(h.t)}</small>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <h3 className="secao-titulo">
        <MessageCircleHeart size={18} /> Minhas respostas
      </h3>
      <div className="minhas-respostas">
        {visao.reflexoes.size === 0 && <p className="dica">Suas reflexões aparecem aqui.</p>}
        {conteudo.etapas.map((e) => {
          const pontos = e.pontos.filter((p) => p.perguntas.some((q) => visao.reflexoes.has(q.id)));
          if (!pontos.length) return null;
          return (
            <details key={e.id} className="grupo-respostas" style={estilo({ "--cor": e.cor })}>
              <summary>
                Etapa {e.numero} · {e.nome} <ChevronDown size={18} />
              </summary>
              {pontos.map((p) => (
                <div key={p.id} className="resposta-ponto">
                  <button className="link forte" onClick={() => ir({ t: "missao", pontoId: p.id })}>
                    {p.palavra}
                  </button>
                  {p.perguntas.map((q) => {
                    const r = visao.reflexoes.get(q.id);
                    const l = visao.respostasLider.get(q.id);
                    if (!r) return null;
                    return (
                      <div key={q.id} className="resposta-item">
                        <p className="resposta-pergunta">{q.texto}</p>
                        <p className={r.texto ? "resposta-texto" : "resposta-texto vazia"}>
                          {r.texto || "Refleti sobre isso (sem resposta escrita)"}
                        </p>
                        {l && (
                          <div className="balao-lider pequeno">
                            <strong>Resposta do líder</strong>
                            <p>{l.texto}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </details>
          );
        })}
      </div>

      <h3 className="secao-titulo">
        <ReceiptText size={18} /> Extrato de XP
      </h3>
      <div className="cartao-claro">
        <ul className="extrato">
          {(extrato ? visao.xp.eventos : visao.xp.eventos.slice(0, 6)).map((ev) => (
            <li key={ev.id}>
              <span>{ev.rotulo}</span>
              <small>{dataCurta(ev.t)}</small>
              <strong>+{ev.valor}</strong>
            </li>
          ))}
          {visao.xp.eventos.length === 0 && <li className="dica">Seu XP aparece aqui.</li>}
        </ul>
        {visao.xp.eventos.length > 6 && (
          <button className="link" onClick={() => setExtrato(!extrato)}>
            {extrato ? "Mostrar menos" : `Ver tudo (${visao.xp.eventos.length})`}
          </button>
        )}
      </div>

      <h3 className="secao-titulo">Ajustes</h3>
      <div className="cartao-claro ajustes-jogador">
        <button
          className="linha-ajuste"
          onClick={() => {
            const novo = !som;
            setSom(novo);
            salvarPrefs({ som: novo });
            if (novo) tocar("ok");
          }}
        >
          {som ? <Volume2 size={20} /> : <VolumeX size={20} />} Sons {som ? "ligados" : "desligados"}
        </button>
        <button className="linha-ajuste" onClick={() => setCodigo(true)}>
          <KeyRound size={20} /> Código de recuperação
        </button>
        <button className="linha-ajuste" onClick={() => setSobre(true)}>
          <Info size={20} /> Sobre e privacidade
        </button>
        <button className="linha-ajuste perigo" onClick={pedirTroca}>
          <LogOut size={20} /> Não é você? Trocar jogador
        </button>
      </div>

      <Folha aberta={!!medalha} aoFechar={() => setMedalha(null)} titulo="Medalha" cor={medalha?.cor}>
        {medalha && (
          <div className="medalha-detalhe">
            <span className={`medalha-disco grande ${medalha.ganha ? "" : "bloqueada"}`} style={estilo({ "--cor": medalha.cor ?? "#F2C14E" })}>
              {medalha.ganha ? <IconePonto nome={medalha.icone} tamanho={44} /> : <Lock size={34} />}
            </span>
            <h2>{medalha.titulo}</h2>
            <p>{medalha.descricao}</p>
            {medalha.ganha ? (
              medalha.t && <small>Conquistada em {dataCurta(medalha.t)}</small>
            ) : (
              <small>Ainda não conquistada</small>
            )}
          </div>
        )}
      </Folha>

      <EditarPerfil aberto={editar} aoFechar={() => setEditar(false)} visao={visao} />

      <Folha aberta={codigo} aoFechar={() => setCodigo(false)} titulo="Código de recuperação">
        <div className="texto-longo">
          <h2>Código de recuperação</h2>
          <p>
            Com este código você continua seu jogador em outro aparelho (ou depois de limpar o navegador).{" "}
            <strong>Não compartilhe com ninguém</strong>: quem tiver o código vira você no jogo.
          </p>
          <textarea className="codigo" readOnly rows={5} value={m.codigoRecuperacao() ?? ""} onFocus={(e) => e.currentTarget.select()} />
          <button
            className="botao primario largo"
            onClick={() => {
              void navigator.clipboard?.writeText(m.codigoRecuperacao() ?? "").then(() => avisar({ texto: "Código copiado. Guarde num lugar seguro.", tipo: "ok" }));
            }}
          >
            <Copy size={18} /> Copiar código
          </button>
        </div>
      </Folha>
      <Sobre aberto={sobre} aoFechar={() => setSobre(false)} />
    </div>
  );
}

function EditarPerfil({ aberto, aoFechar, visao }: { aberto: boolean; aoFechar: () => void; visao: VisaoMembro }) {
  const m = useMotor();
  const [nome, setNome] = useState(visao.nome);
  const [cor, setCor] = useState(visao.cor);
  const limpo = nome.replace(/\s+/g, " ").trim();
  return (
    <Folha aberta={aberto} aoFechar={aoFechar} titulo="Editar perfil">
      <form
        className="editar-perfil"
        onSubmit={(e) => {
          e.preventDefault();
          if (limpo.length < 2) return;
          Acoes.atualizarPerfil(m, limpo.slice(0, 24), cor);
          tocar("ok");
          aoFechar();
        }}
      >
        <div className="previa-avatar">
          <Avatar nome={limpo || "?"} cor={cor} tamanho={80} />
        </div>
        <label className="campo">
          <span>Seu nome</span>
          <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={24} />
        </label>
        <fieldset className="cores">
          <legend>Cor do avatar</legend>
          {CORES_AVATAR.map((c, i) => (
            <button
              type="button"
              key={c}
              className={`cor ${c === cor ? "ativa" : ""}`}
              style={estilo({ "--c": c })}
              aria-label={`Cor ${i + 1}`}
              aria-pressed={c === cor}
              onClick={() => setCor(c)}
            />
          ))}
        </fieldset>
        <button className="botao grande primario largo" disabled={limpo.length < 2}>
          Salvar
        </button>
      </form>
    </Folha>
  );
}
