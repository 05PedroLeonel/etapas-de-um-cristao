// Meu perfil: trocar nome e cor, pontos, som, código de recuperação e trocar de jogador.
import { Copy, DoorOpen, Info, LogOut, Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";
import * as Acoes from "../lib/acoes";
import type { Conteudo } from "../lib/conteudo";
import { ROTULOS_CURTOS } from "../lib/pontos";
import type { VisaoMembro } from "../lib/visao";
import { Confirmar, CORES_PERSONAGEM, corVisivel, dataCurta, estilo, Folha, Personagem, useAvisar } from "../ui/comum";
import { useMotor } from "../ui/contexto";
import { prefs, salvarPrefs, tocar } from "../ui/efeitos";
import { TituloTela } from "../ui/casca";
import { irParaInicio } from "../ui/navegacao";

/** Perfil como tela (aba "Perfil" do membro). */
export function TelaPerfil({ visao, conteudo, abrirSobre }: { visao: VisaoMembro; conteudo: Conteudo; abrirSobre: () => void }) {
  return (
    <div className="tela-perfil">
      <TituloTela titulo="Meu perfil" subtitulo="Seu personagem, seus pontos e este celular" />
      <MeuPerfil aberto comoTela aoFechar={() => undefined} visao={visao} conteudo={conteudo} abrirSobre={abrirSobre} />
    </div>
  );
}

export function MeuPerfil({
  aberto,
  aoFechar,
  visao,
  conteudo,
  abrirSobre,
  comoTela,
}: {
  aberto: boolean;
  aoFechar: () => void;
  visao: VisaoMembro;
  conteudo: Conteudo;
  abrirSobre: () => void;
  /** sem a folha: o conteúdo vai direto na tela */
  comoTela?: boolean;
}) {
  const m = useMotor();
  const avisar = useAvisar();
  const [nome, setNome] = useState(visao.nome);
  const [cor, setCor] = useState(corVisivel(visao.cor));
  const [som, setSom] = useState(prefs().som);
  const [mostrarCodigo, setMostrarCodigo] = useState(false);
  const [trocar, setTrocar] = useState(false);
  useEffect(() => {
    if (aberto) {
      setNome(visao.nome);
      setCor(corVisivel(visao.cor));
      setMostrarCodigo(false);
    }
  }, [aberto, visao.nome, visao.cor]);
  const limpo = nome.replace(/\s+/g, " ").trim();
  const mudou = (limpo !== visao.nome && limpo.length >= 2) || cor !== corVisivel(visao.cor);
  const codigo = m.codigoRecuperacao() ?? "";

  const corpo = (
    <>
      <div className={`perfil${comoTela ? " perfil-tela" : ""}`}>
        <div className="perfil-topo">
          <Personagem nome={limpo || visao.nome} cor={cor} tamanho={72} />
          <div>
            <h2>{visao.nome}</h2>
            <p className="perfil-pontos">
              <b>{visao.pontos}</b> pontos
            </p>
          </div>
        </div>

        <form
          className="perfil-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!mudou) return;
            Acoes.atualizarPerfil(m, limpo.slice(0, 24), cor);
            tocar("ok");
            avisar({ texto: "Perfil atualizado.", tipo: "ok" });
          }}
        >
          <label className="campo">
            <span>Nome</span>
            <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={24} />
          </label>
          <fieldset className="cores">
            <legend>Cor do personagem</legend>
            <div className="cores-lista">
              {CORES_PERSONAGEM.map((c, i) => (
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
            </div>
          </fieldset>
          <button className="botao primario pequeno" disabled={!mudou}>
            Salvar
          </button>
        </form>

        {visao.finais.length > 0 && (
          <section>
            <h3 className="mini-titulo">Minhas respostas finais</h3>
            <ul className="lista-finais">
              {visao.finais.slice(0, 12).map((f) => {
                const e = conteudo.etapa.get(f.etapaId);
                return (
                  <li key={f.id}>
                    <span>
                      {e ? `Etapa ${e.numero} · ${e.nome}` : "Etapa"}
                      <small>{dataCurta(f.t)}</small>
                    </span>
                    <span className={`resposta-final rf-${f.resultado}`}>{ROTULOS_CURTOS[f.resultado]}</span>
                    <b>+{f.pontos}</b>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <div className="perfil-acoes">
          <button
            className="botao fantasma"
            onClick={() => {
              const novo = !som;
              setSom(novo);
              salvarPrefs({ som: novo });
              if (novo) tocar("ok");
            }}
          >
            {som ? <Volume2 size={18} /> : <VolumeX size={18} />} Sons {som ? "ligados" : "desligados"}
          </button>
          <button className="botao fantasma" onClick={() => setMostrarCodigo((x) => !x)}>
            <Copy size={18} /> Código de recuperação
          </button>
          {mostrarCodigo && (
            <div className="codigo-recuperacao">
              <p className="dica pequena">
                Use este código para continuar com o mesmo personagem em outro celular. Não compartilhe com ninguém.
              </p>
              <textarea readOnly value={codigo} rows={3} onFocus={(e) => e.currentTarget.select()} />
              <button
                className="botao contorno pequeno"
                onClick={() =>
                  void navigator.clipboard?.writeText(codigo).then(() => avisar({ texto: "Código copiado.", tipo: "ok" }))
                }
              >
                <Copy size={16} /> Copiar
              </button>
            </div>
          )}
          <button
            className="botao fantasma"
            onClick={() => {
              aoFechar();
              abrirSobre();
            }}
          >
            <Info size={18} /> Sobre e privacidade
          </button>
          <button className="botao fantasma" onClick={irParaInicio}>
            <DoorOpen size={18} /> Trocar de sala
          </button>
          <button className="botao fantasma perigo-texto" onClick={() => setTrocar(true)}>
            <LogOut size={18} /> Não sou eu: trocar de jogador
          </button>
        </div>
      </div>
      <Confirmar
        aberto={trocar}
        titulo="Trocar de jogador?"
        texto={
          <p>
            Este celular deixa de ser o de <strong>{visao.nome}</strong>. Para voltar depois, use o código de recuperação.
          </p>
        }
        confirmar="Trocar"
        perigo
        aoConfirmar={() => {
          setTrocar(false);
          aoFechar();
          void m.esquecerJogador();
        }}
        aoCancelar={() => setTrocar(false)}
      />
    </>
  );
  if (comoTela) return corpo;
  return (
    <Folha aberta={aberto} aoFechar={aoFechar} titulo="Meu perfil">
      {corpo}
    </Folha>
  );
}
