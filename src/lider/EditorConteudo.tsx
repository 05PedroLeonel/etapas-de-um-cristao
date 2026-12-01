// Conteúdo: editar etapas, objetivos, pontos, descrições, versículos, perguntas e cards extras.
// Adicionar, remover e reordenar. As mudanças chegam a todos os aparelhos na hora.
import { ArrowDown, ArrowUp, Check, ChevronDown, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import * as Acoes from "../lib/acoes";
import type { CardExtra, EtapaC, Pergunta, PontoC } from "../lib/conteudo";
import { CORES_ETAPA } from "../lib/conteudo";
import { idAleatorio } from "../lib/crypto";
import { Confirmar, estilo, useAvisar } from "../ui/comum";
import { useConteudo, useMotor } from "../ui/contexto";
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
    avisar({ texto: "Etapa criada no fim da trilha.", tipo: "ok" });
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
            A etapa <strong>{remover?.nome}</strong> e as missões dela somem do mapa para todos. Quem votou nela fica sem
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
        <small>{etapa.pontos.length} missões</small>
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
          <Plus size={18} /> Adicionar missão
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
}

function EditorPonto({ ponto, anterior, proximo }: { ponto: PontoC; anterior?: PontoC; proximo?: PontoC }) {
  const m = useMotor();
  const avisar = useAvisar();
  const base = () => ({
    palavra: ponto.palavra,
    descricao: ponto.descricao,
    versiculos: ponto.versiculos.join("; "),
    icone: ponto.icone,
    perguntas: ponto.perguntas.map((q): PerguntaEditavel => ({ id: q.id, texto: q.texto, ordem: q.ordem })),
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
    f.perguntas.forEach((q, i) => {
      const texto = q.texto.trim().slice(0, 400);
      if (!texto) return;
      ficam.add(q.id);
      const atual = ponto.perguntas.find((x) => x.id === q.id);
      const ordem = (i + 1) * 10;
      if (!atual || atual.texto !== texto || atual.ordem !== ordem) {
        const p: Pergunta = { id: q.id, pontoId: ponto.id, texto, ordem };
        valores[`perg:${q.id}`] = p;
      }
    });
    for (const q of ponto.perguntas) if (!ficam.has(q.id)) valores[`perg:${q.id}`] = null;
    m.escrever(m.t.cont, valores);
    tocar("ok");
    setSalvo(true);
    setTimeout(() => setSalvo(false), 2000);
    avisar({ texto: `Missão ${f.palavra.toUpperCase()} salva.`, tipo: "ok" });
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
            <span>Palavra do ponto</span>
            <input value={f.palavra} onChange={(e) => setF({ ...f, palavra: e.target.value })} maxLength={40} />
          </label>
          <label className="campo">
            <span>Ícone da medalha</span>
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
          <legend>Perguntas de reflexão</legend>
          {f.perguntas.map((q, i) => (
            <div key={q.id} className="linha-pergunta">
              <span className="numero-pergunta">{i + 1}</span>
              <input
                value={q.texto}
                onChange={(e) => {
                  const l = [...f.perguntas];
                  l[i] = { ...q, texto: e.target.value };
                  setF({ ...f, perguntas: l });
                }}
                maxLength={400}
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
          ))}
          <button
            type="button"
            className="botao secundario pequeno"
            onClick={() =>
              setF({
                ...f,
                perguntas: [...f.perguntas, { id: `${ponto.id}-${idAleatorio(3)}`, texto: "", ordem: 0, nova: true }],
              })
            }
          >
            <Plus size={16} /> Pergunta
          </button>
        </fieldset>
        <fieldset className="editor-perguntas">
          <legend>Cards extras (opcional, deslizáveis na missão)</legend>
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
            aria-label="Subir missão"
          >
            <ArrowUp size={16} />
          </button>
          <button
            type="button"
            className="botao secundario pequeno"
            disabled={!proximo}
            onClick={() => proximo && Acoes.trocarOrdem(m, "ponto", ponto, proximo)}
            aria-label="Descer missão"
          >
            <ArrowDown size={16} />
          </button>
          <button type="button" className="botao secundario pequeno perigo-texto" onClick={() => setRemover(true)}>
            <Trash2 size={16} /> Remover
          </button>
          <button className="botao primario pequeno" disabled={!mudou && !salvo}>
            {salvo ? <Check size={16} /> : null} {salvo ? "Salvo" : "Salvar missão"}
          </button>
        </div>
      </form>
      <Confirmar
        aberto={remover}
        titulo="Remover missão?"
        texto={
          <p>
            A missão <strong>{ponto.palavra}</strong> some para todos. As respostas já dadas ficam guardadas, mas deixam de
            aparecer.
          </p>
        }
        confirmar="Remover missão"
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
