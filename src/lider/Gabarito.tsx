// Gabarito: resposta-base opcional para cada pergunta. Só líderes veem (cifrado com a chave dos líderes).
import { BookKey, Check, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import * as Acoes from "../lib/acoes";
import { estilo } from "../ui/comum";
import { useConteudo, useMotor, useVersaoDocs } from "../ui/contexto";
import { tocar } from "../ui/efeitos";
import { IconeEtapa, IconePonto } from "../ui/icones";

export function Gabarito() {
  const m = useMotor();
  const v = useVersaoDocs();
  const conteudo = useConteudo();
  const gab = useMemo(() => m.gabarito(), [m, v]);
  const preenchidas = [...gab.keys()].filter((k) => conteudo.pergunta.has(k)).length;
  return (
    <div className="gabarito">
      <p className="dica">
        <ShieldCheck size={16} /> O gabarito é opcional e fica visível só para líderes (os jogadores nunca recebem). Ele
        aparece ao lado das respostas de cada membro. {preenchidas}/{conteudo.pergunta.size} preenchidas.
      </p>
      {conteudo.etapas.map((e) => (
        <details key={e.id} className="grupo-respostas" style={estilo({ "--cor": e.cor })}>
          <summary>
            <IconeEtapa nome={String(e.icone)} tamanho={20} /> Etapa {e.numero} · {e.nome}
          </summary>
          {e.pontos.map((p) => (
            <div key={p.id} className="resposta-ponto">
              <h4>
                <IconePonto nome={p.icone} tamanho={16} /> {p.palavra}
              </h4>
              {p.perguntas.map((q) => (
                <CampoGabarito key={q.id} perguntaId={q.id} pergunta={q.texto} valor={gab.get(q.id) ?? ""} />
              ))}
            </div>
          ))}
        </details>
      ))}
    </div>
  );
}

function CampoGabarito({ perguntaId, pergunta, valor }: { perguntaId: string; pergunta: string; valor: string }) {
  const m = useMotor();
  const [texto, setTexto] = useState(valor);
  const [salvo, setSalvo] = useState(false);
  const mudou = texto.trim() !== valor.trim();
  return (
    <form
      className="campo-gabarito"
      onSubmit={(e) => {
        e.preventDefault();
        Acoes.salvarGabarito(m, perguntaId, texto);
        tocar("ok");
        setSalvo(true);
        setTimeout(() => setSalvo(false), 2000);
      }}
    >
      <label className="campo">
        <span>{pergunta}</span>
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={2} placeholder="Resposta-base (opcional)" />
      </label>
      {(mudou || salvo) && (
        <button className="botao primario pequeno" disabled={!mudou}>
          {salvo ? (
            <>
              <Check size={16} /> Salvo
            </>
          ) : (
            <>
              <BookKey size={16} /> Salvar
            </>
          )}
        </button>
      )}
    </form>
  );
}
