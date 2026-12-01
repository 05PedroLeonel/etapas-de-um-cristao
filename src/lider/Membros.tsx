// Membros: lista e detalhe (respostas, réplicas, gabarito, histórico, extrato e bônus).
import { BookKey, ChevronLeft, Flame, Gift, History, Search, Star, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import * as Acoes from "../lib/acoes";
import { estilo, Avatar, dataCurta, dataHora, Folha, Selo, tempoRelativo, useAvisar, Vazio } from "../ui/comum";
import { useConfigXp, useConteudo, useMembros, useMotor, useVisao, useVersao } from "../ui/contexto";
import { tocar } from "../ui/efeitos";
import { IconeEtapa, IconePonto } from "../ui/icones";
import { CampoResposta, contarNovas, DecisaoAvanco, useVistos } from "./comumLider";

export function Membros({ abrirMembro }: { abrirMembro: (pid: string) => void }) {
  const m = useMotor();
  useVersao();
  const membros = useMembros();
  const conteudo = useConteudo();
  const { eNova } = useVistos();
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<"novas" | "nome" | "xp" | "acesso">("novas");
  const lista = useMemo(() => {
    const b = busca.trim().toLowerCase();
    const l = membros.filter((x) => !b || x.nome.toLowerCase().includes(b));
    const novas = (x: (typeof l)[number]) => contarNovas(x, eNova) + x.pedidos.filter((p) => !p.decisao).length * 10;
    return [...l].sort((a, z) =>
      ordem === "nome"
        ? a.nome.localeCompare(z.nome, "pt-BR")
        : ordem === "xp"
          ? z.xp.total - a.xp.total
          : ordem === "acesso"
            ? z.ultimaAtividade - a.ultimaAtividade
            : novas(z) - novas(a) || z.ultimaAtividade - a.ultimaAtividade,
    );
  }, [membros, busca, ordem, eNova]);

  if (!membros.length)
    return (
      <Vazio
        icone={<Users size={40} />}
        titulo="Ninguém entrou ainda"
        texto="Compartilhe o link da célula (aba Ajustes). Quem entrar aparece aqui na hora."
      />
    );

  return (
    <div className="membros">
      <div className="barra-ferramentas">
        <label className="busca">
          <Search size={18} />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar membro" aria-label="Buscar membro" />
        </label>
        <select value={ordem} onChange={(e) => setOrdem(e.target.value as typeof ordem)} aria-label="Ordenar">
          <option value="novas">Novidades primeiro</option>
          <option value="nome">Nome</option>
          <option value="xp">XP</option>
          <option value="acesso">Último acesso</option>
        </select>
      </div>
      <ul className="lista-membros">
        {lista.map((x) => {
          const e = x.etapaAtual ? conteudo.etapa.get(x.etapaAtual) : undefined;
          const novas = contarNovas(x, eNova);
          const pend = x.pedidos.filter((p) => !p.decisao).length;
          const online = m.estaOnline(x.pid);
          const visto = Math.max(x.ultimaAtividade, m.doc(m.t.perfil(x.pid))?.visto?.[0] ?? 0);
          return (
            <li key={x.pid}>
              <button className="membro-linha" onClick={() => abrirMembro(x.pid)}>
                <Avatar nome={x.nome} cor={x.cor} tamanho={44} online={online} />
                <span className="membro-info">
                  <strong>{x.nome}</strong>
                  <span className="membro-meta">
                    {e ? (
                      <span className="chip-etapa pequeno" style={estilo({ "--cor": e.cor })}>
                        {e.numero} · {e.nome}
                      </span>
                    ) : (
                      <span className="dica">sem etapa</span>
                    )}
                    {x.ultimoTermo && <Selo resultado={x.ultimoTermo.resultado} pequeno />}
                  </span>
                  <small>
                    <Star size={12} fill="currentColor" /> {x.xp.total} XP · Nv {x.xp.nivel.numero} {x.xp.nivel.nome} ·{" "}
                    {online ? "online agora" : tempoRelativo(visto)}
                  </small>
                </span>
                {(novas > 0 || pend > 0) && (
                  <span className="badges-membro">
                    {novas > 0 && <span className="badge">{novas}</span>}
                    {pend > 0 && <span className="badge avanco">avanço</span>}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function MembroDetalhe({ pid, voltar }: { pid: string; voltar: () => void }) {
  const m = useMotor();
  useVersao();
  const x = useVisao(pid);
  const conteudo = useConteudo();
  const c = useConfigXp();
  const avisar = useAvisar();
  const gab = useMemo(() => m.gabarito(), [m, m.versaoDocs]);
  const { marcar, eNova } = useVistos();
  const [bonus, setBonus] = useState(false);
  const [valor, setValor] = useState(20);
  const [motivo, setMotivo] = useState("");
  const [tudo, setTudo] = useState(false);
  const [extrato, setExtrato] = useState(false);

  // Abrir o membro marca as respostas como vistas (neste aparelho).
  useEffect(() => {
    if (!x) return;
    const t = setTimeout(
      () => marcar([...x.reflexoes.values()].map((r) => ({ pid, perguntaId: r.perguntaId, t: r.atualizadoEm }))),
      1500,
    );
    return () => clearTimeout(t);
  }, [x, pid, marcar]);

  if (!x) return <Vazio titulo="Membro não encontrado" texto={<button className="link" onClick={voltar}>Voltar</button>} />;
  const e = x.etapaAtual ? conteudo.etapa.get(x.etapaAtual) : undefined;
  const online = m.estaOnline(pid);
  const pendentes = x.pedidos.filter((p) => !p.decisao);

  return (
    <div className="membro-detalhe">
      <header className="membro-topo" style={estilo({ "--cor": e?.cor ?? "#E0662F" })}>
        <button className="botao-icone" onClick={voltar} aria-label="Voltar">
          <ChevronLeft size={24} />
        </button>
        <Avatar nome={x.nome} cor={x.cor} tamanho={64} online={online} />
        <div>
          <h1>{x.nome}</h1>
          <p>
            {e ? `Etapa ${e.numero} · ${e.nome}` : "Sem etapa"} · {online ? "online agora" : `visto ${tempoRelativo(x.ultimaAtividade)}`}
          </p>
          <p className="membro-numeros">
            <span>
              <Star size={14} fill="currentColor" /> {x.xp.total} XP
            </span>
            <span>
              Nv {x.xp.nivel.numero} · {x.xp.nivel.nome}
            </span>
            <span>
              <Flame size={14} /> {x.seq.atual} {x.seq.atual === 1 ? "dia" : "dias"}
            </span>
            <span>{x.medalhas.filter((md) => md.ganha).length} medalhas</span>
          </p>
        </div>
      </header>

      {pendentes.map((p) => (
        <article key={p.id} className="cartao-lider destaque">
          <h3>Pedido de avanço</h3>
          <DecisaoAvanco membro={x} pedido={p} />
        </article>
      ))}

      <section className="membro-secao">
        <h3 className="secao-titulo">
          <History size={18} /> Histórico
        </h3>
        <div className="colunas-historico">
          <div>
            <h4>Etapas</h4>
            {x.historico.length === 0 && <p className="dica">Ainda não votou.</p>}
            <ul className="linha-tempo">
              {x.historico.map((h, i) => {
                const he = conteudo.etapa.get(h.etapaId);
                return (
                  <li key={i}>
                    <span className="ponto-tempo" style={estilo({ "--cor": he?.cor })} />
                    <span>
                      {h.origem === "aprovacao" ? "Avanço aprovado: " : "Votou: "}
                      <strong>{he ? `${he.numero} · ${he.nome}` : "removida"}</strong>
                    </span>
                    <small>{dataCurta(h.t)}</small>
                  </li>
                );
              })}
            </ul>
          </div>
          <div>
            <h4>Termômetros</h4>
            {conteudo.etapas.every((et) => !x.etapas.get(et.id)?.termometros.length) && <p className="dica">Nenhum ainda.</p>}
            <ul className="linha-tempo">
              {conteudo.etapas.flatMap((et) =>
                (x.etapas.get(et.id)?.termometros ?? []).map((t) => (
                  <li key={t.id}>
                    <span className="ponto-tempo" style={estilo({ "--cor": et.cor })} />
                    <span>
                      Etapa {et.numero}: <Selo resultado={t.resultado} pequeno />
                    </span>
                    <small>{dataCurta(t.t)}</small>
                  </li>
                )),
              )}
            </ul>
          </div>
        </div>
      </section>

      <section className="membro-secao">
        <div className="secao-cabeca">
          <h3 className="secao-titulo">Respostas</h3>
          <label className="alternador">
            <input type="checkbox" checked={tudo} onChange={(ev) => setTudo(ev.target.checked)} /> Mostrar perguntas não feitas
          </label>
        </div>
        {x.reflexoes.size === 0 && !tudo && <p className="dica">Ainda não respondeu nenhuma missão.</p>}
        {conteudo.etapas.map((et) => {
          const pontos = et.pontos.filter((p) => tudo || p.perguntas.some((q) => x.reflexoes.has(q.id)));
          if (!pontos.length) return null;
          return (
            <details key={et.id} className="grupo-respostas" open style={estilo({ "--cor": et.cor })}>
              <summary>
                <IconeEtapa nome={String(et.icone)} tamanho={20} /> Etapa {et.numero} · {et.nome}
              </summary>
              {pontos.map((p) => (
                <div key={p.id} className="resposta-ponto">
                  <h4>
                    <IconePonto nome={p.icone} tamanho={16} /> {p.palavra}
                    {x.missoes.get(p.id)?.status === "concluida" && <span className="status concluida">concluída</span>}
                  </h4>
                  {p.perguntas.map((q) => {
                    const r = x.reflexoes.get(q.id);
                    if (!r && !tudo) return null;
                    const g = gab.get(q.id);
                    const nova = r ? eNova(pid, q.id, r.atualizadoEm) : false;
                    return (
                      <div key={q.id} className={`resposta-item lider ${nova ? "nova" : ""}`}>
                        <p className="resposta-pergunta">
                          {q.texto} {nova && <span className="tag-nova">nova</span>}
                        </p>
                        <div className="resposta-e-gabarito">
                          <div>
                            {r ? (
                              <>
                                <p className={r.texto ? "resposta-texto" : "resposta-texto vazia"}>
                                  {r.texto || 'Só marcou "Refleti sobre isso"'}
                                </p>
                                <small className="dica">{dataHora(r.atualizadoEm)}</small>
                              </>
                            ) : (
                              <p className="resposta-texto vazia">Ainda não refletiu</p>
                            )}
                          </div>
                          {g && (
                            <aside className="gabarito-box">
                              <strong>
                                <BookKey size={14} /> Gabarito
                              </strong>
                              <p>{g}</p>
                            </aside>
                          )}
                        </div>
                        {r && <CampoResposta pid={pid} perguntaId={q.id} resposta={x.respostasLider.get(q.id)} />}
                      </div>
                    );
                  })}
                </div>
              ))}
            </details>
          );
        })}
      </section>

      <section className="membro-secao">
        <div className="secao-cabeca">
          <h3 className="secao-titulo">
            <Star size={18} /> Extrato de XP · {x.xp.total}
          </h3>
          <button className="botao primario pequeno" onClick={() => setBonus(true)}>
            <Gift size={16} /> Dar bônus de XP
          </button>
        </div>
        <ul className="extrato cartao-claro">
          {(extrato ? x.xp.eventos : x.xp.eventos.slice(0, 8)).map((ev) => (
            <li key={ev.id}>
              <span>{ev.rotulo}</span>
              <small>{dataCurta(ev.t)}</small>
              <strong>+{ev.valor}</strong>
            </li>
          ))}
          {x.xp.eventos.length === 0 && <li className="dica">Sem XP ainda.</li>}
        </ul>
        {x.xp.eventos.length > 8 && (
          <button className="link" onClick={() => setExtrato(!extrato)}>
            {extrato ? "Mostrar menos" : `Ver tudo (${x.xp.eventos.length})`}
          </button>
        )}
      </section>

      <Folha aberta={bonus} aoFechar={() => setBonus(false)} titulo="Dar bônus de XP">
        <form
          className="form-bonus"
          onSubmit={(ev) => {
            ev.preventDefault();
            if (!motivo.trim()) return;
            Acoes.darBonus(m, pid, valor, motivo);
            tocar("conquista");
            avisar({ texto: `+${valor} XP para ${x.nome}`, tipo: "ok" });
            setBonus(false);
            setMotivo("");
          }}
        >
          <h2>Bônus para {x.nome}</h2>
          <div className="opcoes-bonus">
            {[10, 20, 30, 40, 50]
              .filter((v) => v >= c.bonusMin && v <= c.bonusMax)
              .map((v) => (
                <button type="button" key={v} className={`chip grande ${valor === v ? "ativo" : ""}`} onClick={() => setValor(v)}>
                  +{v}
                </button>
              ))}
          </div>
          <label className="campo">
            <span>Motivo (aparece para o membro)</span>
            <input
              value={motivo}
              onChange={(ev) => setMotivo(ev.target.value)}
              maxLength={200}
              placeholder="Ex.: participou muito bem da célula"
              required
            />
          </label>
          <button className="botao grande primario largo" disabled={!motivo.trim()}>
            Dar +{valor} XP
          </button>
        </form>
      </Folha>
    </div>
  );
}
