// Membros: todos da célula com a etapa, os pontos, as respostas da rodada e as respostas finais de cada um.
import { CheckCircle2, Users, XCircle } from "lucide-react";
import { ROTULOS, ROTULOS_CURTOS } from "../lib/pontos";
import { passosDaEtapa, ROTULO_STATUS, statusDe } from "../lib/visao";
import { dataHora, Folha, Personagem, tempoRelativo, Vazio } from "../ui/comum";
import { useConteudo, useLiberadas, useMembros, useMotor, useVersao, useVisao } from "../ui/contexto";

export function Membros({ abrirMembro }: { abrirMembro: (pid: string) => void }) {
  const m = useMotor();
  useVersao();
  const membros = useMembros();
  const conteudo = useConteudo();
  if (!membros.length)
    return (
      <Vazio
        icone={<Users size={36} />}
        titulo="Nenhum membro ainda"
        texto="Compartilhe o link da célula (aba Ajustes). Quem entrar aparece aqui."
      />
    );
  return (
    <div className="membros">
      <ul className="lista-membros">
        {membros.map((v) => {
          const e = v.etapaId ? conteudo.etapa.get(v.etapaId) : undefined;
          const ultima = v.finais[0];
          return (
            <li key={v.pid}>
              <button className="linha-membro" onClick={() => abrirMembro(v.pid)}>
                <Personagem nome={v.nome} cor={v.cor} tamanho={32} online={m.estaOnline(v.pid)} />
                <span className="linha-membro-info">
                  <strong>{v.nome}</strong>
                  <small>{e ? `Etapa ${e.numero} · ${e.nome}` : "Ainda escolhendo a etapa"}</small>
                </span>
                <span className="linha-membro-fim">
                  {ultima && (
                    <span className={`resposta-final rf-${ultima.resultado}`}>{ROTULOS_CURTOS[ultima.resultado]}</span>
                  )}
                  <span className="pts">{v.pontos} pts</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function MembroFolha({ pid, aoFechar }: { pid: string | null; aoFechar: () => void }) {
  const m = useMotor();
  useVersao();
  const v = useVisao(pid);
  const conteudo = useConteudo();
  const liberadas = useLiberadas();
  const e = v?.etapaId ? conteudo.etapa.get(v.etapaId) : undefined;
  const p = v?.posicao;
  const passo = e && p && !p.final ? passosDaEtapa(e)[p.indice] : undefined;
  return (
    <Folha aberta={!!pid && !!v} aoFechar={aoFechar} titulo={v?.nome ?? "Membro"}>
      {v && (
        <div className="membro-folha">
          <div className="perfil-topo">
            <Personagem nome={v.nome} cor={v.cor} tamanho={64} online={m.estaOnline(v.pid)} />
            <div>
              <h2>{v.nome}</h2>
              <p className="dica pequena">
                {m.estaOnline(v.pid) ? "Online agora" : `Visto ${tempoRelativo(v.ultimaAtividade)}`}
              </p>
            </div>
            <span className="pontos-pilula grande">
              <b>{v.pontos}</b> pts
            </span>
          </div>
          <dl className="membro-dados">
            <dt>Etapa</dt>
            <dd>{e ? `Etapa ${e.numero} · ${e.nome}` : "Ainda escolhendo"}</dd>
            {e && p && (
              <>
                <dt>Onde está</dt>
                <dd>
                  {p.concluida
                    ? "Terminou a etapa nesta rodada"
                    : p.final
                      ? "Na pergunta final"
                      : `Pergunta ${p.indice + 1} de ${p.total}${passo ? ` · ${passo.ponto.palavra}` : ""}`}
                </dd>
                {passo && (
                  <>
                    <dt>Pergunta</dt>
                    <dd>{passo.pergunta.texto}</dd>
                  </>
                )}
                <dt>Situação</dt>
                <dd>{ROTULO_STATUS[statusDe(v, liberadas)]}</dd>
              </>
            )}
            {v.acertos > 0 && (
              <>
                <dt>Pontos das perguntas</dt>
                <dd>{v.acertos}</dd>
              </>
            )}
            {v.finalDaRodada && (
              <>
                <dt>Resposta final</dt>
                <dd>
                  <span className={`resposta-final rf-${v.finalDaRodada.resultado}`}>{ROTULOS[v.finalDaRodada.resultado]}</span>
                </dd>
              </>
            )}
          </dl>
          {v.respostas.size > 0 && (
            <>
              <h3 className="mini-titulo">Respostas nesta rodada</h3>
              <ul className="lista-respostas-membro">
                {[...v.respostas.entries()].map(([qid, r]) => {
                  const q = conteudo.pergunta.get(qid);
                  if (!q) return null;
                  const rev = liberadas.get(qid);
                  const acertou =
                    q.tipo === "alternativas"
                      ? rev?.c !== undefined
                        ? r.o === rev.c
                        : undefined
                      : v.marcas.get(qid);
                  return (
                    <li key={qid}>
                      <span className="lista-respostas-pergunta">{q.texto}</span>
                      <span className="lista-respostas-resposta">
                        {q.tipo === "alternativas" && r.o !== undefined
                          ? `${"ABCDEF"[r.o]}) ${q.opcoes?.[r.o] ?? ""}`
                          : (r.t ?? "")}
                        {acertou === true && <CheckCircle2 size={16} className="certo" aria-label="Acertou" />}
                        {acertou === false && <XCircle size={16} className="errado" aria-label="Não acertou" />}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          <h3 className="mini-titulo">Respostas finais</h3>
          {v.finais.length === 0 ? (
            <p className="dica">Ainda não respondeu nenhuma pergunta final.</p>
          ) : (
            <ul className="lista-finais">
              {v.finais.map((f) => {
                const et = conteudo.etapa.get(f.etapaId);
                return (
                  <li key={f.id}>
                    <span>
                      {et ? `Etapa ${et.numero} · ${et.nome}` : "Etapa removida"}
                      <small>{dataHora(f.t)}</small>
                    </span>
                    <span className={`resposta-final rf-${f.resultado}`}>{ROTULOS_CURTOS[f.resultado]}</span>
                    <b>+{f.pontos}</b>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </Folha>
  );
}
