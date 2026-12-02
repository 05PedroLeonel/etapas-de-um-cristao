// Conteúdo: editar etapas, objetivos, pontos, descrições, versículos, perguntas e cards extras.
// Adicionar, remover e reordenar. As mudanças chegam a todos os aparelhos na hora.
// Cada pergunta tem um tipo (reflexão, alternativas ou resposta livre) e, se valer, os pontos.
// A alternativa certa fica num documento só dos líderes.
import { ArrowDown, ArrowUp, Check, ChevronDown, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import * as Acoes from "../lib/acoes";
import type { CardExtra, EtapaC, Pergunta, PontoC, TipoPergunta } from "../lib/conteudo";
import {
  CORES_ETAPA,
  DICAS_TIPO,
  LIMITES_PERGUNTA,
  normalizarPergunta,
  PONTOS_PERGUNTA,
  ROTULOS_TIPO,
  tipoDe,
  TIPOS_PERGUNTA,
} from "../lib/conteudo";
import { idAleatorio } from "../lib/crypto";
import { Confirmar, estilo, useAvisar } from "../ui/comum";
import { certaDe, useCertas, useConteudo, useMotor } from "../ui/contexto";
import { tocar } from "../ui/efeitos";
import { ICONES_PONTO, IconeEtapa, IconePonto, NOMES_ICONES_ETAPA } from "../ui/icones";

const NOMES_ETAPA_ICONE: Record<string, string> = {
  bussola: "Bússola/estrela",
  livro: "Livro aberto",
  vaso: "Vaso de oleiro",
  bacia: "Bacia e toalha",
  tocha: "Tocha",
  arvore: "Árvore com sementes",
};

export function EditorConteudo() {
  const m = useMotor();
  const conteudo = useConteudo();
  const avisar = useAvisar();
  const [remover, setRemover] = useState<EtapaC | null>(null);
  const novaEtapa = () => {
    const ordem = Math.max(0, ...conteudo.etapas.map((e) => e.ordem)) + 10;
    Acoes.salvarEtapa(m, {
      id: `e-${idAleatorio(4)}`,
      nome: "Nova etapa",
      objetivo: "Escreva o objetivo desta etapa.",
      icone: "bussola",
      cor: CORES_ETAPA[conteudo.etapas.length % CORES_ETAPA.length],
      ordem,
    });
    tocar("ok");
    avisar({ texto: "Etapa criada no fim do caminho.", tipo: "ok" });
  };
  return (
    <div className="editor">
      <p className="dica">
        Edite à vontade: as mudanças chegam a todos os aparelhos na hora. Respostas já dadas continuam guardadas.
      </p>
      {conteudo.etapas.map((e, i) => (
        <EditorEtapa
          key={e.id}
          etapa={e}
          anterior={conteudo.etapas[i - 1]}
          proxima={conteudo.etapas[i + 1]}
          aoRemover={() => setRemover(e)}
        />
      ))}
      <button className="botao secundario largo" onClick={novaEtapa}>
        <Plus size={18} /> Adicionar etapa
      </button>
      <Confirmar
        aberto={!!remover}
        titulo="Remover etapa?"
        texto={
          <p>
            A etapa <strong>{remover?.nome}</strong> e as partes dela somem do caminho para todos. Quem estava nela fica sem
            etapa até escolher outra.
          </p>
        }
        confirmar="Remover etapa"
        perigo
        digitar="REMOVER"
        aoConfirmar={() => {
          if (remover) Acoes.apagarConteudo(m, "etapa", remover.id);
          setRemover(null);
        }}
        aoCancelar={() => setRemover(null)}
      />
    </div>
  );
}

function EditorEtapa({
  etapa,
  anterior,
  proxima,
  aoRemover,
}: {
  etapa: EtapaC;
  anterior?: EtapaC;
  proxima?: EtapaC;
  aoRemover: () => void;
}) {
  const m = useMotor();
  const [nome, setNome] = useState(etapa.nome);
  const [objetivo, setObjetivo] = useState(etapa.objetivo);
  const [cor, setCor] = useState(etapa.cor);
  const [icone, setIcone] = useState(String(etapa.icone));
  const [salvo, setSalvo] = useState(false);
  useEffect(() => {
    setNome(etapa.nome);
    setObjetivo(etapa.objetivo);
    setCor(etapa.cor);
    setIcone(String(etapa.icone));
  }, [etapa.nome, etapa.objetivo, etapa.cor, etapa.icone]);
  const mudou = nome !== etapa.nome || objetivo !== etapa.objetivo || cor !== etapa.cor || icone !== String(etapa.icone);
  const novaMissao = () => {
    const ordem = Math.max(0, ...etapa.pontos.map((p) => p.ordem)) + 10;
    const id = `p-${idAleatorio(4)}`;
    Acoes.salvarPonto(m, { id, etapaId: etapa.id, palavra: "NOVA", descricao: "", versiculos: [], icone: "star", ordem });
    Acoes.salvarPergunta(m, { id: `${id}-1`, pontoId: id, texto: "Escreva a pergunta", ordem: 10 });
    tocar("ok");
  };
  return (
    <details className="editor-etapa" style={estilo({ "--cor": etapa.cor })}>
      <summary>
        <span className="lista-num">{etapa.numero}</span>
        <IconeEtapa nome={String(etapa.icone)} tamanho={24} />
        <strong>{etapa.nome}</strong>
        <small>{etapa.pontos.length} partes</small>
        <ChevronDown size={18} />
      </summary>
      <form
        className="editor-form"
        onSubmit={(e) => {
          e.preventDefault();
          Acoes.salvarEtapa(m, {
            id: etapa.id,
            nome: nome.trim().slice(0, 60) || etapa.nome,
            objetivo: objetivo.trim().slice(0, 600),
            cor,
            icone,
            ordem: etapa.ordem,
          });
          tocar("ok");
          setSalvo(true);
          setTimeout(() => setSalvo(false), 2000);
        }}
      >
        <div className="linha-campos">
          <label className="campo">
            <span>Nome</span>
            <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} />
          </label>
          <label className="campo estreito">
            <span>Cor</span>
            <input type="color" value={cor} onChange={(e) => setCor(e.target.value)} />
          </label>
          <label className="campo">
            <span>Ícone</span>
            <select value={icone} onChange={(e) => setIcone(e.target.value)}>
              {NOMES_ICONES_ETAPA.map((n) => (
                <option key={n} value={n}>
                  {NOMES_ETAPA_ICONE[n]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="campo">
          <span>Objetivo</span>
          <textarea value={objetivo} onChange={(e) => setObjetivo(e.target.value)} rows={2} maxLength={600} />
        </label>
        <div className="linha-botoes">
          <button
            type="button"
            className="botao secundario pequeno"
            disabled={!anterior}
            onClick={() => anterior && Acoes.trocarOrdem(m, "etapa", etapa, anterior)}
            aria-label="Subir etapa"
          >
            <ArrowUp size={16} />
          </button>
          <button
            type="button"
            className="botao secundario pequeno"
            disabled={!proxima}
            onClick={() => proxima && Acoes.trocarOrdem(m, "etapa", etapa, proxima)}
            aria-label="Descer etapa"
          >
            <ArrowDown size={16} />
          </button>
          <button type="button" className="botao secundario pequeno perigo-texto" onClick={aoRemover}>
            <Trash2 size={16} /> Remover
          </button>
          <button className="botao primario pequeno" disabled={!mudou && !salvo}>
            {salvo ? <Check size={16} /> : null} {salvo ? "Salvo" : "Salvar etapa"}
          </button>
        </div>
      </form>
      <div className="editor-pontos">
        {etapa.pontos.map((p, i) => (
          <EditorPonto key={p.id} ponto={p} anterior={etapa.pontos[i - 1]} proximo={etapa.pontos[i + 1]} />
        ))}
        <button className="botao secundario largo" onClick={novaMissao}>
          <Plus size={18} /> Adicionar parte
        </button>
      </div>
    </details>
  );
}

interface PerguntaEditavel {
  id: string;
  texto: string;
  ordem: number;
  nova?: boolean;
  tipo: TipoPergunta;
  opcoes: string[];
  /** índice da alternativa certa (-1 = nenhuma marcada) */
  certa: number;
  pontos: number;
}

const LETRAS = ["A", "B", "C", "D", "E", "F"];
const limitarPontos = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.min(LIMITES_PERGUNTA.pontos, Math.round(n))) : 0);

function EditorPonto({ ponto, anterior, proximo }: { ponto: PontoC; anterior?: PontoC; proximo?: PontoC }) {
  const m = useMotor();
  const avisar = useAvisar();
  const certas = useCertas();
  const base = () => ({
    palavra: ponto.palavra,
    descricao: ponto.descricao,
    versiculos: ponto.versiculos.join("; "),
    icone: ponto.icone,
    perguntas: ponto.perguntas.map(
      (q): PerguntaEditavel => ({
        id: q.id,
        texto: q.texto,
        ordem: q.ordem,
        tipo: tipoDe(q),
        opcoes: q.opcoes ?? [],
        certa: certaDe(q, certas) ?? -1,
        pontos: q.pontos ?? PONTOS_PERGUNTA,
      }),
    ),
    extraTitulo: ponto.extra?.titulo ?? "",
    cards: (ponto.extra?.cards ?? []).map((c) => ({ ...c })),
  });
  const [f, setF] = useState(base);
  const [remover, setRemover] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const assinatura = JSON.stringify(base());
  useEffect(() => setF(base()), [assinatura]); // eslint-disable-line react-hooks/exhaustive-deps
  const mudou = JSON.stringify(f) !== assinatura;

  const salvar = () => {
    const versiculos = f.versiculos
      .split(/[;\n]/)
      .map((v) => v.trim())
      .filter(Boolean)
      .slice(0, 12);
    const cards: CardExtra[] = f.cards
      .map((c) => ({ titulo: c.titulo.trim().slice(0, 40), texto: c.texto.trim().slice(0, 400) }))
      .filter((c) => c.titulo || c.texto);
    const valores: Record<string, unknown> = {
      [`ponto:${ponto.id}`]: {
        id: ponto.id,
        etapaId: ponto.etapaId,
        palavra: f.palavra.trim().toUpperCase().slice(0, 40) || ponto.palavra,
        descricao: f.descricao.trim().slice(0, 1500),
        versiculos,
        icone: f.icone,
        ordem: ponto.ordem,
        extra: cards.length ? { titulo: f.extraTitulo.trim() || "Saiba mais", cards } : null,
      },
    };
    const ficam = new Set<string>();
    const novasCertas = new Map<string, number | null>();
    const erros: string[] = [];
    f.perguntas.forEach((q, i) => {
      const texto = q.texto.trim().slice(0, LIMITES_PERGUNTA.texto);
      if (!texto) return;
      ficam.add(q.id);
      const ordem = (i + 1) * 10;
      let nova: Pergunta = { id: q.id, pontoId: ponto.id, texto, ordem };
      if (q.tipo === "alternativas") {
        const pares = q.opcoes.map((o, k) => ({ o: o.trim().slice(0, LIMITES_PERGUNTA.opcao), k })).filter((x) => x.o);
        if (pares.length < 2) {
          erros.push(`A pergunta ${i + 1} precisa de pelo menos 2 alternativas.`);
          return;
        }
        const certa = pares.findIndex((x) => x.k === q.certa);
        if (certa < 0) {
          erros.push(`Marque a alternativa certa da pergunta ${i + 1}.`);
          return;
        }
        nova = { ...nova, tipo: "alternativas", opcoes: pares.map((x) => x.o), pontos: limitarPontos(q.pontos) };
        if (certas.get(q.id) !== certa) novasCertas.set(q.id, certa);
      } else {
        if (q.tipo === "livre") nova = { ...nova, tipo: "livre", pontos: limitarPontos(q.pontos) };
        if (certas.has(q.id)) novasCertas.set(q.id, null);
      }
      const atual = ponto.perguntas.find((x) => x.id === q.id);
      if (!atual || JSON.stringify(normalizarPergunta(atual)) !== JSON.stringify(nova)) valores[`perg:${q.id}`] = nova;
    });
    if (erros.length) {
      tocar("erro");
      avisar({ texto: erros[0], tipo: "erro", duracao: 6000 });
      return;
    }
    for (const q of ponto.perguntas) {
      if (ficam.has(q.id)) continue;
      valores[`perg:${q.id}`] = null;
      if (certas.has(q.id)) novasCertas.set(q.id, null);
    }
    m.escrever(m.t.cont, valores);
    for (const [id, c] of novasCertas) Acoes.salvarCerta(m, id, c);
    tocar("ok");
    setSalvo(true);
    setTimeout(() => setSalvo(false), 2000);
    avisar({ texto: `Parte ${f.palavra.toUpperCase()} salva.`, tipo: "ok" });
  };

  const moverPergunta = (i: number, d: -1 | 1) => {
    const l = [...f.perguntas];
    const j = i + d;
    if (j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j], l[i]];
    setF({ ...f, perguntas: l });
  };

  return (
    <details className="editor-ponto">
      <summary>
        <IconePonto nome={ponto.icone} tamanho={18} />
        <strong>{ponto.palavra}</strong>
        <small>{ponto.perguntas.length} perguntas</small>
        <ChevronDown size={18} />
      </summary>
      <form
        className="editor-form"
        onSubmit={(e) => {
          e.preventDefault();
          salvar();
        }}
      >
        <div className="linha-campos">
          <label className="campo">
            <span>Palavra da parte</span>
            <input value={f.palavra} onChange={(e) => setF({ ...f, palavra: e.target.value })} maxLength={40} />
          </label>
          <label className="campo">
            <span>Ícone</span>
            <select value={f.icone} onChange={(e) => setF({ ...f, icone: e.target.value })}>
              {Object.keys(ICONES_PONTO).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <span className="previa-icone" aria-hidden="true">
            <IconePonto nome={f.icone} tamanho={26} />
          </span>
        </div>
        <label className="campo">
          <span>Descrição</span>
          <textarea value={f.descricao} onChange={(e) => setF({ ...f, descricao: e.target.value })} rows={3} maxLength={1500} />
        </label>
        <label className="campo">
          <span>Versículos (separe com ponto e vírgula)</span>
          <input value={f.versiculos} onChange={(e) => setF({ ...f, versiculos: e.target.value })} placeholder="Mt 16:13-16; Jo 14:6" />
        </label>
        <fieldset className="editor-perguntas">
          <legend>Perguntas</legend>
          {f.perguntas.map((q, i) => {
            const mudar = (novo: Partial<PerguntaEditavel>) => {
              const l = [...f.perguntas];
              l[i] = { ...q, ...novo };
              setF({ ...f, perguntas: l });
            };
            return (
              <div key={q.id} className={`pergunta-editor tipo-${q.tipo}`}>
                <div className="linha-pergunta">
                  <span className="numero-pergunta">{i + 1}</span>
                  <input
                    value={q.texto}
                    onChange={(e) => mudar({ texto: e.target.value })}
                    maxLength={LIMITES_PERGUNTA.texto}
                    aria-label={`Pergunta ${i + 1}`}
                  />
                  <button type="button" className="botao-icone mini" onClick={() => moverPergunta(i, -1)} aria-label="Subir">
                    <ArrowUp size={15} />
                  </button>
                  <button type="button" className="botao-icone mini" onClick={() => moverPergunta(i, 1)} aria-label="Descer">
                    <ArrowDown size={15} />
                  </button>
                  <button
                    type="button"
                    className="botao-icone mini"
                    onClick={() => setF({ ...f, perguntas: f.perguntas.filter((_, j) => j !== i) })}
                    aria-label="Remover pergunta"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <div className="pergunta-config">
                  <label className="campo-mini">
                    <span>Tipo</span>
                    <select
                      value={q.tipo}
                      onChange={(e) => {
                        const tipo = e.target.value as TipoPergunta;
                        mudar({ tipo, opcoes: tipo === "alternativas" && q.opcoes.length < 2 ? ["", "", "", ""] : q.opcoes });
                      }}
                      aria-label={`Tipo da pergunta ${i + 1}`}
                    >
                      {TIPOS_PERGUNTA.map((t) => (
                        <option key={t} value={t}>
                          {ROTULOS_TIPO[t]}
                        </option>
                      ))}
                    </select>
                  </label>
                  {q.tipo !== "reflexao" && (
                    <label className="campo-mini estreito">
                      <span>Pontos</span>
                      <input
                        type="number"
                        min={0}
                        max={LIMITES_PERGUNTA.pontos}
                        value={q.pontos}
                        onChange={(e) => mudar({ pontos: Number(e.target.value) })}
                        aria-label={`Pontos da pergunta ${i + 1}`}
                      />
                    </label>
                  )}
                  <small className="pergunta-config-dica">{DICAS_TIPO[q.tipo]}</small>
                </div>
                {q.tipo === "alternativas" && (
                  <div className="editor-opcoes">
                    {q.opcoes.map((o, k) => (
                      <div key={k} className={`linha-opcao ${q.certa === k ? "certa" : ""}`}>
                        <span className="alternativa-letra">{LETRAS[k]}</span>
                        <input
                          value={o}
                          onChange={(e) => {
                            const opcoes = [...q.opcoes];
                            opcoes[k] = e.target.value;
                            mudar({ opcoes });
                          }}
                          maxLength={LIMITES_PERGUNTA.opcao}
                          placeholder={`Alternativa ${LETRAS[k]}`}
                          aria-label={`Alternativa ${LETRAS[k]} da pergunta ${i + 1}`}
                        />
                        <button
                          type="button"
                          className="marcar-certa"
                          aria-pressed={q.certa === k}
                          aria-label={`Alternativa ${LETRAS[k]} é a certa`}
                          onClick={() => mudar({ certa: k })}
                        >
                          <Check size={14} /> <span>Certa</span>
                        </button>
                        <button
                          type="button"
                          className="botao-icone mini"
                          disabled={q.opcoes.length <= 2}
                          aria-label={`Remover a alternativa ${LETRAS[k]}`}
                          onClick={() =>
                            mudar({
                              opcoes: q.opcoes.filter((_, j) => j !== k),
                              certa: q.certa === k ? -1 : q.certa > k ? q.certa - 1 : q.certa,
                            })
                          }
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                    {q.opcoes.length < LIMITES_PERGUNTA.opcoes && (
                      <button type="button" className="botao secundario pequeno" onClick={() => mudar({ opcoes: [...q.opcoes, ""] })}>
                        <Plus size={14} /> Alternativa
                      </button>
                    )}
                    {q.certa < 0 && <p className="aviso-certa">Toque em “Certa” na alternativa correta.</p>}
                  </div>
                )}
              </div>
            );
          })}
          <button
            type="button"
            className="botao secundario pequeno"
            onClick={() =>
              setF({
                ...f,
                perguntas: [
                  ...f.perguntas,
                  {
                    id: `${ponto.id}-${idAleatorio(3)}`,
                    texto: "",
                    ordem: 0,
                    nova: true,
                    tipo: "reflexao",
                    opcoes: [],
                    certa: -1,
                    pontos: PONTOS_PERGUNTA,
                  },
                ],
              })
            }
          >
            <Plus size={16} /> Pergunta
          </button>
        </fieldset>
        <fieldset className="editor-perguntas">
          <legend>Cards extras (opcional, aparecem na pergunta)</legend>
          <label className="campo">
            <span>Título dos cards</span>
            <input
              value={f.extraTitulo}
              onChange={(e) => setF({ ...f, extraTitulo: e.target.value })}
              placeholder="Ex.: O propósito de cada função"
            />
          </label>
          {f.cards.map((c, i) => (
            <div key={i} className="linha-card">
              <input
                value={c.titulo}
                onChange={(e) => {
                  const l = [...f.cards];
                  l[i] = { ...c, titulo: e.target.value };
                  setF({ ...f, cards: l });
                }}
                placeholder="TÍTULO"
                maxLength={40}
                aria-label={`Título do card ${i + 1}`}
              />
              <textarea
                value={c.texto}
                onChange={(e) => {
                  const l = [...f.cards];
                  l[i] = { ...c, texto: e.target.value };
                  setF({ ...f, cards: l });
                }}
                rows={2}
                maxLength={400}
                aria-label={`Texto do card ${i + 1}`}
              />
              <button
                type="button"
                className="botao-icone mini"
                onClick={() => setF({ ...f, cards: f.cards.filter((_, j) => j !== i) })}
                aria-label="Remover card"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
          <button type="button" className="botao secundario pequeno" onClick={() => setF({ ...f, cards: [...f.cards, { titulo: "", texto: "" }] })}>
            <Plus size={16} /> Card
          </button>
        </fieldset>
        <div className="linha-botoes">
          <button
            type="button"
            className="botao secundario pequeno"
            disabled={!anterior}
            onClick={() => anterior && Acoes.trocarOrdem(m, "ponto", ponto, anterior)}
            aria-label="Subir parte"
          >
            <ArrowUp size={16} />
          </button>
          <button
            type="button"
            className="botao secundario pequeno"
            disabled={!proximo}
            onClick={() => proximo && Acoes.trocarOrdem(m, "ponto", ponto, proximo)}
            aria-label="Descer parte"
          >
            <ArrowDown size={16} />
          </button>
          <button type="button" className="botao secundario pequeno perigo-texto" onClick={() => setRemover(true)}>
            <Trash2 size={16} /> Remover
          </button>
          <button className="botao primario pequeno" disabled={!mudou && !salvo}>
            {salvo ? <Check size={16} /> : null} {salvo ? "Salvo" : "Salvar parte"}
          </button>
        </div>
      </form>
      <Confirmar
        aberto={remover}
        titulo="Remover parte?"
        texto={
          <p>
            A parte <strong>{ponto.palavra}</strong> e as perguntas dela somem para todos. As respostas finais já dadas
            continuam valendo.
          </p>
        }
        confirmar="Remover parte"
        perigo
        aoConfirmar={() => {
          Acoes.apagarConteudo(m, "ponto", ponto.id);
          setRemover(false);
        }}
        aoCancelar={() => setRemover(false)}
      />
    </details>
  );
}
