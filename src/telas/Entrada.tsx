// Tela de entrada: "Você é líder ou LT?" → senha (líder) ou criação do jogador.
import { KeyRound, LoaderCircle, LockKeyhole, ShieldCheck, Wifi, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import * as A from "../lib/armazenamento";
import { Avatar, CORES_AVATAR, estilo, Modal } from "../ui/comum";
import { useMotor, useNomeCelula, useVersao } from "../ui/contexto";
import { tocar, vibrar } from "../ui/efeitos";
import { Sobre } from "./Sobre";

const MAX_TENTATIVAS = 5;
const JANELA = 60_000;

export function TituloAnimado({ pequeno }: { pequeno?: boolean }) {
  const palavras = ["ETAPAS", "DE", "UM", "CRISTÃO"];
  return (
    <div className={`titulo-jogo ${pequeno ? "pequeno" : ""}`}>
      <h1 aria-label="Etapas de um Cristão">
        {palavras.map((p, i) => (
          <span key={p} className="titulo-palavra" style={estilo({ "--i": i })} aria-hidden="true">
            {p}
          </span>
        ))}
      </h1>
      <p className="subtitulo-jogo">Ser cristão nos detalhes</p>
    </div>
  );
}

export function StatusConexao({ compacto }: { compacto?: boolean }) {
  const m = useMotor();
  useVersao();
  const { conectados, total } = m.conexao;
  const ok = conectados > 0;
  if (compacto)
    return (
      <span
        className={`status-conexao compacto ${ok ? "ok" : "off"}`}
        role="img"
        aria-label={ok ? "Ao vivo" : "Conectando"}
        title={ok ? `Ao vivo (${conectados} de ${total} relays)` : "Conectando…"}
      />
    );
  return (
    <span className={`status-conexao ${ok ? "ok" : "off"}`} title={`${conectados} de ${total} relays conectados`}>
      {ok ? <Wifi size={14} /> : <WifiOff size={14} />}
      {ok ? "Ao vivo" : "Conectando…"}
    </span>
  );
}

export function Entrada() {
  const [passo, setPasso] = useState<"inicio" | "criar" | "recuperar">("inicio");
  const [senhaAberta, setSenhaAberta] = useState(false);
  const [sobre, setSobre] = useState(false);
  const nome = useNomeCelula();
  return (
    <div className="entrada">
      <div className="entrada-conteudo">
        <TituloAnimado />
        {passo === "inicio" && (
          <div className="entrada-cartao surgir">
            <p className="pergunta-lider">Você é líder ou LT?</p>
            <div className="sim-nao">
              <button
                className="botao grande primario"
                onClick={() => {
                  tocar("toque");
                  setSenhaAberta(true);
                }}
              >
                SIM
              </button>
              <button
                className="botao grande claro"
                onClick={() => {
                  tocar("toque");
                  setPasso("criar");
                }}
              >
                NÃO
              </button>
            </div>
          </div>
        )}
        {passo === "criar" && <CriarJogador voltar={() => setPasso("inicio")} recuperar={() => setPasso("recuperar")} />}
        {passo === "recuperar" && <Recuperar voltar={() => setPasso("criar")} />}
        <footer className="entrada-rodape">
          <span>{nome}</span>
          <StatusConexao />
          <button className="link" onClick={() => setSobre(true)}>
            Sobre e privacidade
          </button>
        </footer>
      </div>
      <LoginLider aberto={senhaAberta} aoFechar={() => setSenhaAberta(false)} />
      <Sobre aberto={sobre} aoFechar={() => setSobre(false)} />
    </div>
  );
}

function tentativasRecentes(): number[] {
  return (A.ler<number[]>("tentativas") ?? []).filter((t) => typeof t === "number" && t > Date.now() - JANELA);
}

function LoginLider({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const m = useMotor();
  useVersao();
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [tremer, setTremer] = useState(0);
  const [carregando, setCarregando] = useState(false);
  const [espera, setEspera] = useState(0);
  const pronta = m.temConfiguracao();

  useEffect(() => {
    if (!aberto) {
      setSenha("");
      setErro("");
    }
  }, [aberto]);

  useEffect(() => {
    if (!espera) return;
    const i = setInterval(() => {
      const lista = tentativasRecentes();
      const resta = lista.length >= MAX_TENTATIVAS ? Math.ceil((lista[0] + JANELA - Date.now()) / 1000) : 0;
      setEspera(Math.max(0, resta));
      if (resta <= 0) setErro("");
    }, 1000);
    return () => clearInterval(i);
  }, [espera]);

  const entrar = async () => {
    const lista = tentativasRecentes();
    if (lista.length >= MAX_TENTATIVAS) {
      setEspera(Math.ceil((lista[0] + JANELA - Date.now()) / 1000));
      setErro("Muitas tentativas. Respira, espera um minutinho e tenta de novo.");
      setTremer((x) => x + 1);
      return;
    }
    setCarregando(true);
    setErro("");
    const r = await m.entrarComoLider(senha);
    setCarregando(false);
    if (r === "ok") {
      tocar("ok");
      A.apagar("tentativas");
      aoFechar();
      return;
    }
    if (r === "sem-config") {
      setErro("A célula ainda está carregando. Confira a internet e tente de novo em alguns segundos.");
      return;
    }
    const novas = [...lista, Date.now()];
    A.gravar("tentativas", novas);
    setTremer((x) => x + 1);
    tocar("erro");
    vibrar([60, 40, 60]);
    const restantes = MAX_TENTATIVAS - novas.length;
    if (restantes <= 0) {
      setEspera(60);
      setErro("Senha não confere. Muitas tentativas: espere um minuto para tentar de novo.");
    } else
      setErro(
        `Hmm, essa senha não confere. Confira com a liderança e tente de novo (${restantes} ${restantes === 1 ? "tentativa" : "tentativas"} neste minuto).`,
      );
    setSenha("");
  };

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Entrar como líder" tremer={tremer}>
      <div className="login-lider">
        <div className="login-icone">
          <LockKeyhole size={30} />
        </div>
        <h2 className="modal-titulo">Área dos líderes</h2>
        <p className="modal-texto">Digite a senha de líder ou LT para abrir o painel.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (senha && !carregando && !espera) void entrar();
          }}
        >
          <label className="campo">
            <span>Senha</span>
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              autoComplete="current-password"
              autoFocus
              disabled={carregando || espera > 0}
            />
          </label>
          {erro && (
            <p className="erro" role="alert">
              {erro}
              {espera > 0 && ` (${espera}s)`}
            </p>
          )}
          {!pronta && <p className="dica">Carregando a célula…</p>}
          <button className="botao grande primario largo" disabled={!senha || carregando || espera > 0 || !pronta}>
            {carregando ? (
              <>
                <LoaderCircle className="girar" size={20} /> Abrindo o cofre…
              </>
            ) : (
              <>
                <KeyRound size={20} /> Entrar
              </>
            )}
          </button>
        </form>
        <p className="dica pequena">
          <ShieldCheck size={14} /> A senha não fica guardada no site: ela só abre as chaves dos líderes neste aparelho.
        </p>
      </div>
    </Modal>
  );
}

function CriarJogador({ voltar, recuperar }: { voltar: () => void; recuperar: () => void }) {
  const m = useMotor();
  const [nome, setNome] = useState("");
  const [cor, setCor] = useState(CORES_AVATAR[Math.floor(Math.random() * CORES_AVATAR.length)]);
  const [carregando, setCarregando] = useState(false);
  const limpo = nome.replace(/\s+/g, " ").trim();
  const pronto = limpo.length >= 2;
  return (
    <form
      className="entrada-cartao surgir"
      onSubmit={(e) => {
        e.preventDefault();
        if (!pronto || carregando) return;
        setCarregando(true);
        void m.criarJogador(limpo.slice(0, 24), cor).then(() => tocar("ok"));
      }}
    >
      <h2>Crie seu jogador</h2>
      <div className="previa-avatar">
        <Avatar nome={limpo || "?"} cor={cor} tamanho={92} />
      </div>
      <label className="campo">
        <span>Seu nome</span>
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={24}
          autoComplete="given-name"
          placeholder="Como te chamam na célula?"
          required
          autoFocus
        />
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
            onClick={() => {
              tocar("toque");
              setCor(c);
            }}
          />
        ))}
      </fieldset>
      <button className="botao grande primario largo" disabled={!pronto || carregando}>
        {carregando ? <LoaderCircle className="girar" size={20} /> : null} Começar a jornada
      </button>
      <div className="entrada-links">
        <button type="button" className="link" onClick={voltar}>
          Voltar
        </button>
        <button type="button" className="link" onClick={recuperar}>
          Já jogo em outro aparelho
        </button>
      </div>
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
      className="entrada-cartao surgir"
      onSubmit={(e) => {
        e.preventDefault();
        setCarregando(true);
        void m.recuperarJogador(codigo).then((ok) => {
          setCarregando(false);
          if (ok) tocar("ok");
          else {
            tocar("erro");
            setErro("Esse código não funcionou. Copie de novo o código inteiro do seu perfil, no outro aparelho.");
          }
        });
      }}
    >
      <h2>Continuar meu jogador</h2>
      <p className="dica">
        No aparelho antigo, abra <strong>Perfil → Código de recuperação</strong>, copie e cole aqui.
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
      <button className="botao grande primario largo" disabled={!codigo.trim() || carregando}>
        Continuar
      </button>
      <div className="entrada-links">
        <button type="button" className="link" onClick={voltar}>
          Voltar
        </button>
      </div>
    </form>
  );
}
