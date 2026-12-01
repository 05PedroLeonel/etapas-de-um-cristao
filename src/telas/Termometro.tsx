// Termômetro da etapa: autoavaliação sincera, com selo e histórico.
import { CalendarClock, ChevronLeft, Lock, Send } from "lucide-react";
import { useState } from "react";
import * as Acoes from "../lib/acoes";
import type { VisaoMembro } from "../lib/visao";
import { RESULTADOS, SELOS, type Resultado } from "../lib/xp";
import { dataCurta, estilo, Selo, useGanho, Vazio } from "../ui/comum";
import { useConfigXp, useConteudo, useMotor } from "../ui/contexto";
import { confete, tocar, vibrar } from "../ui/efeitos";
import { IconeEtapa } from "../ui/icones";

const NIVEL: Record<Resultado, number> = { sim_80: 0.9, metade: 0.55, menos_metade: 0.25 };

function GraficoTermometro({ valor, cor }: { valor: number; cor: string }) {
  const altura = 150;
  const nivel = Math.max(0.06, valor) * altura;
  return (
    <svg className="grafico-termometro" width="70" height="210" viewBox="0 0 70 210" aria-hidden="true">
      <rect x="22" y="14" width="26" height="162" rx="13" fill="rgba(27,31,42,.07)" stroke="rgba(27,31,42,.2)" strokeWidth="2" />
      <rect className="mercurio" x="27" y={170 - nivel} width="16" height={nivel + 10} rx="8" fill={cor} />
      <circle cx="35" cy="182" r="20" fill={cor} stroke="rgba(27,31,42,.15)" strokeWidth="2" />
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1="50" x2="58" y1={170 - f * altura} y2={170 - f * altura} stroke="rgba(27,31,42,.3)" strokeWidth="2" />
      ))}
    </svg>
  );
}

const MENSAGENS: Record<Resultado, string> = {
  sim_80: "Parece que você está pronto para avançar. Converse com seu líder!",
  metade:
    "Você está em construção, e isso é crescimento de verdade. Continue nessa etapa, revise as missões que ainda pesam e caminhe junto com a célula.",
  menos_metade:
    "Obrigado pela sinceridade: isso já é um passo enorme. Ninguém está sendo reprovado aqui. Que tal revisar as missões com seu líder? Ele vai caminhar com você.",
};

export function Termometro({ etapaId, visao, voltar }: { etapaId: string; visao: VisaoMembro; voltar: () => void }) {
  const m = useMotor();
  const conteudo = useConteudo();
  const c = useConfigXp();
  const ganho = useGanho();
  const [escolha, setEscolha] = useState<Resultado | null>(null);
  const [res, setRes] = useState<{ r: Resultado; xp: number; pedido: boolean; seguinte: boolean } | null>(null);
  const e = conteudo.etapa.get(etapaId);
  const est = visao.etapas.get(etapaId);
  if (!e || !est) return <Vazio titulo="Etapa não encontrada" />;
  const podeRefazer = !est.ultimo || (est.proximoEm ?? 0) <= Date.now();
  const diasFaltam = est.proximoEm ? Math.ceil((est.proximoEm - Date.now()) / 86_400_000) : 0;
  const mostrar = res?.r ?? escolha ?? (!podeRefazer ? est.ultimo?.resultado : null) ?? null;

  const enviar = () => {
    if (!escolha) return;
    const r = Acoes.responderTermometro(m, etapaId, escolha);
    setRes({ r: escolha, xp: r.xp, pedido: !!r.pedidoCriado, seguinte: !!r.temSeguinte });
    ganho(r.xp);
    vibrar([40, 30, 60]);
    if (escolha === "sim_80") {
      tocar("conquista");
      confete({ cores: [e.cor, "#F2C14E", "#3DDC84", "#F7F3EC"] });
    } else tocar("ok");
  };

  return (
    <div className="tela termometro" style={estilo({ "--cor": e.cor })}>
      <header className="missao-topo">
        <button className="botao-icone voltar" onClick={voltar} aria-label="Voltar">
          <ChevronLeft size={24} />
        </button>
        <span className="missao-etapa">
          ETAPA {e.numero} · {e.nome.toUpperCase()}
        </span>
        <div className="missao-palavra">
          <span className="medalha-mini grande ganha">
            <IconeEtapa nome={String(e.icone)} tamanho={32} />
          </span>
          <h1>Termômetro</h1>
        </div>
        <p>Olhe com sinceridade para as perguntas desta etapa. Não existe resposta "certa": existe a sua verdade hoje.</p>
      </header>

      {!est.liberado ? (
        <div className="cartao-pergunta">
          <Vazio
            icone={<Lock size={36} />}
            titulo="Ainda bloqueado"
            texto={`Conclua todas as missões da etapa (${est.concluidas}/${est.total}) para liberar o termômetro.`}
          />
        </div>
      ) : (
        <div className="cartao-pergunta termometro-cartao">
          <div className="termometro-corpo">
            <GraficoTermometro valor={mostrar ? NIVEL[mostrar] : 0.06} cor={e.cor} />
            <div className="termometro-lado">
              {res ? (
                <div className="resultado surgir">
                  <Selo resultado={res.r} />
                  <p className="resultado-msg">{MENSAGENS[res.r]}</p>
                  {res.r === "sim_80" && (
                    <p className="dica">
                      {res.pedido
                        ? "Seu pedido de avanço foi para a liderança. Você recebe a resposta aqui."
                        : !res.seguinte
                          ? "Você está firme na última etapa. Continue multiplicando!"
                          : visao.etapaAtual === etapaId
                            ? "Já existe um pedido seu esperando a liderança."
                            : "Você está firme nesta etapa."}
                    </p>
                  )}
                  {res.xp > 0 && <span className="conquista-xp">+{res.xp} XP</span>}
                  {res.xp === 0 && <p className="dica pequena">Refazer só dá XP de novo quando o resultado melhora.</p>}
                </div>
              ) : !podeRefazer && est.ultimo ? (
                <div className="resultado">
                  <Selo resultado={est.ultimo.resultado} />
                  <p className="resultado-msg">{MENSAGENS[est.ultimo.resultado]}</p>
                  <p className="dica">
                    <CalendarClock size={16} /> Você poderá refazer em {diasFaltam} {diasFaltam === 1 ? "dia" : "dias"} (
                    {dataCurta(est.proximoEm)}), para medir sua evolução.
                  </p>
                </div>
              ) : (
                <fieldset className="opcoes-termometro">
                  <legend className="pergunta-texto">A maioria dessas perguntas faz parte da sua vida?</legend>
                  {RESULTADOS.map((r) => (
                    <label key={r} className={`opcao ${escolha === r ? "marcada" : ""}`}>
                      <input
                        type="radio"
                        name="termometro"
                        value={r}
                        checked={escolha === r}
                        onChange={() => {
                          tocar("toque");
                          setEscolha(r);
                        }}
                      />
                      <span className="opcao-bolinha" />
                      <span>{SELOS[r].rotulo}</span>
                    </label>
                  ))}
                  <button className="botao grande primario largo" disabled={!escolha} onClick={enviar}>
                    <Send size={20} /> Enviar
                  </button>
                  <p className="dica pequena">
                    Vale {c.termSim} / {c.termMetade} / {c.termMenos} XP. Ser sincero também vale.
                  </p>
                </fieldset>
              )}
            </div>
          </div>
        </div>
      )}

      {est.termometros.length > 0 && (
        <section className="historico">
          <h3 className="secao-titulo">Histórico desta etapa</h3>
          <ul>
            {[...est.termometros].reverse().map((t) => (
              <li key={t.id}>
                <Selo resultado={t.resultado} pequeno /> <span>{dataCurta(t.t)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
