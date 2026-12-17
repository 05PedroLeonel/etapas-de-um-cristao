// Tela de entrada: o membro coloca o nome e escolhe a cor do personagem.
// Líderes entram por "Sou líder", com uma das senhas de líder.
import { KeyRound, LoaderCircle, LockKeyhole, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { CORES_PERSONAGEM, estilo, Modal, Personagem } from "../ui/comum";
import { useMotor, useSala, useVersao } from "../ui/contexto";
import { tocar } from "../ui/efeitos";
import { Topo, TituloTela } from "../ui/casca";
import { Faixas, StatusConexao } from "../ui/marca";
import { irParaInicio } from "../ui/navegacao";
import { CamposSenhaLider, useSenhaLider } from "../ui/senhaLider";
import { Sobre } from "./Sobre";

export function Titulo() {
  return (
    <section className="hero-caminho entrada-heroi">
      <Faixas compacto />
      <div className="hero-caminho-conteudo">
        <small>PERGUNTAS E RESPOSTAS AO VIVO</small>
        <h1>Discipulado Interativo</h1>
        <p>
          O líder monta as etapas e as perguntas do jeito da célula. Cada um responde no próprio celular e o líder
          acompanha todos, ao vivo, no encontro.
        </p>
      </div>
    </section>
  );
}

export function Entrada() {
  const [passo, setPasso] = useState<"criar" | "recuperar">("criar");
  const [senhaAberta, setSenhaAberta] = useState(false);
  const [sobre, setSobre] = useState(false);
  const { nome, detalhe } = useSala();
  return (
    <div className="casca">
      <Topo nome={nome}>
        <StatusConexao compacto />
        <button type="button" className="topo-botao" onClick={() => setSenhaAberta(true)}>
          <KeyRound size={16} aria-hidden /> Sou líder
        </button>
      </Topo>
      <main className="jogo-corpo">
        <TituloTela
          titulo={passo === "criar" ? "Entrar na sala" : "Continuar no novo celular"}
          subtitulo={detalhe ? `${nome} · ${detalhe}` : nome}
        />
        {passo === "criar" ? (
          <CriarJogador recuperar={() => setPasso("recuperar")} />
        ) : (
          <Recuperar voltar={() => setPasso("criar")} />
        )}
        <div className="entrada-links">
          <button className="link" onClick={irParaInicio}>
            Não é a sua sala? Trocar de sala
          </button>
          <button className="link" onClick={() => setSobre(true)}>
            Sobre e privacidade
          </button>
        </div>
      </main>
      <LoginLider aberto={senhaAberta} aoFechar={() => setSenhaAberta(false)} />
      <Sobre aberto={sobre} aoFechar={() => setSobre(false)} />
    </div>
  );
}

export function LoginLider({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const m = useMotor();
  useVersao();
  const pronta = m.temConfiguracao();
  const s = useSenhaLider({ conferir: (senha) => m.entrarComoLider(senha), aoAcertar: aoFechar });
  const { limpar } = s;

  useEffect(() => {
    if (!aberto) limpar();
  }, [aberto, limpar]);

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Entrar como líder" tremer={s.tremer}>
      <div className="login-lider">
        <div className="login-icone">
          <LockKeyhole size={28} />
        </div>
        <h2 className="modal-titulo">Área do líder</h2>
        <p className="modal-texto">Digite a sua senha de líder para abrir o painel.</p>
        <CamposSenhaLider
          s={s}
          bloqueado={!pronta}
          avisoBloqueado="Carregando a célula…"
          botao={
            <>
              <KeyRound size={18} /> Entrar no painel
            </>
          }
        />
        <p className="dica pequena">
          <ShieldCheck size={14} /> A senha não fica guardada no site: ela só abre as chaves dos líderes neste aparelho.
          Espaços e maiúsculas não fazem diferença.
        </p>
      </div>
    </Modal>
  );
}

function CriarJogador({ recuperar }: { recuperar: () => void }) {
  const m = useMotor();
  const [nome, setNome] = useState("");
  const [cor, setCor] = useState(CORES_PERSONAGEM[0]);
  const [carregando, setCarregando] = useState(false);
  const limpo = nome.replace(/\s+/g, " ").trim();
  const pronto = limpo.length >= 2;
  return (
    <form
      className="cartao entrada-cartao surgir"
      onSubmit={(e) => {
        e.preventDefault();
        if (!pronto || carregando) return;
        setCarregando(true);
        void m.criarJogador(limpo.slice(0, 24), cor).then(() => tocar("ok"));
      }}
    >
      <div className="entrada-personagem">
        <Personagem nome={limpo || "?"} cor={cor} tamanho={84} />
      </div>
      <label className="campo">
        <span>Qual é o seu nome?</span>
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={24}
          autoComplete="given-name"
          placeholder="Como te chamam na célula"
          required
        />
      </label>
      <fieldset className="cores">
        <legend>Cor do seu personagem</legend>
        <div className="cores-lista">
          {CORES_PERSONAGEM.map((c, i) => (
            <button
              type="button"
              key={c}
              className={`cor ${c === cor ? "ativa" : ""}`}
              style={estilo({ "--c": c })}
              aria-label={`Cor ${i + 1}`}
              aria-pressed={c === cor}
              onClick={() => {
                tocar("toque");
                setCor(c);
              }}
            />
          ))}
        </div>
      </fieldset>
      <button className="botao primario largo" disabled={!pronto || carregando}>
        {carregando ? <LoaderCircle className="girar" size={20} /> : null} Entrar
      </button>
      <button type="button" className="link" onClick={recuperar}>
        Já entrei em outro celular
      </button>
    </form>
  );
}

function Recuperar({ voltar }: { voltar: () => void }) {
  const m = useMotor();
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  return (
    <form
      className="cartao entrada-cartao surgir"
      onSubmit={(e) => {
        e.preventDefault();
        setCarregando(true);
        void m.recuperarJogador(codigo).then((ok) => {
          setCarregando(false);
          if (ok) tocar("ok");
          else {
            tocar("erro");
            setErro("Esse código não funcionou. Copie de novo o código inteiro, no outro celular.");
          }
        });
      }}
    >
      <p className="dica">
        No celular antigo, toque no seu personagem (no alto da tela) e copie o <strong>código de recuperação</strong>.
        Depois cole aqui.
      </p>
      <label className="campo">
        <span>Código de recuperação</span>
        <textarea value={codigo} onChange={(e) => setCodigo(e.target.value)} rows={4} placeholder="ETAPAS1.…" />
      </label>
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
      <button className="botao primario largo" disabled={!codigo.trim() || carregando}>
        Continuar
      </button>
      <button type="button" className="link" onClick={voltar}>
        Voltar
      </button>
    </form>
  );
}
