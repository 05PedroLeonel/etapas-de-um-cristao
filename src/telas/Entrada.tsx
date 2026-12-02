// Tela de entrada: o membro coloca o nome e escolhe a cor do personagem.
// Líderes entram por "Sou líder", com uma das senhas de líder.
import { KeyRound, LoaderCircle, LockKeyhole, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import * as A from "../lib/armazenamento";
import { CORES_PERSONAGEM, estilo, Modal, Personagem } from "../ui/comum";
import { useMotor, useSala, useVersao } from "../ui/contexto";
import { tocar, vibrar } from "../ui/efeitos";
import { Faixas, Marca, StatusConexao } from "../ui/marca";
import { irParaInicio } from "../ui/navegacao";
import { Sobre } from "./Sobre";

const MAX_TENTATIVAS = 5;
const JANELA = 60_000;

export function Titulo() {
  return (
    <div className="titulo-hero">
      <h1>Etapas de um Cristão</h1>
      <p>Ser cristão nos detalhes.</p>
    </div>
  );
}

export function Entrada() {
  const [passo, setPasso] = useState<"criar" | "recuperar">("criar");
  const [senhaAberta, setSenhaAberta] = useState(false);
  const [sobre, setSobre] = useState(false);
  const { nome, detalhe } = useSala();
  return (
    <div className="entrada">
      <Faixas />
      <header className="entrada-topo">
        <Marca />
        <button className="botao contorno pequeno" onClick={() => setSenhaAberta(true)}>
          <KeyRound size={16} /> Sou líder
        </button>
      </header>
      <main className="entrada-conteudo">
        <Titulo />
        <div className="selo-sala">
          <small>SALA</small>
          <strong>{nome}</strong>
          {detalhe && <span>{detalhe}</span>}
        </div>
        {passo === "criar" ? (
          <CriarJogador recuperar={() => setPasso("recuperar")} />
        ) : (
          <Recuperar voltar={() => setPasso("criar")} />
        )}
      </main>
      <footer className="entrada-rodape">
        <StatusConexao />
        <button className="link" onClick={irParaInicio}>
          Não é a sua sala? Trocar de sala
        </button>
        <button className="link" onClick={() => setSobre(true)}>
          Sobre e privacidade
        </button>
      </footer>
      <LoginLider aberto={senhaAberta} aoFechar={() => setSenhaAberta(false)} />
      <Sobre aberto={sobre} aoFechar={() => setSobre(false)} />
    </div>
  );
}

function tentativasRecentes(): number[] {
  return (A.ler<number[]>("tentativas") ?? []).filter((t) => typeof t === "number" && t > Date.now() - JANELA);
}

export function LoginLider({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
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
      setErro("Muitas tentativas. Espere um minutinho e tente de novo.");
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
      setErro(`Essa senha não confere (${restantes} ${restantes === 1 ? "tentativa" : "tentativas"} neste minuto).`);
    setSenha("");
  };

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Entrar como líder" tremer={tremer}>
      <div className="login-lider">
        <div className="login-icone">
          <LockKeyhole size={28} />
        </div>
        <h2 className="modal-titulo">Área do líder</h2>
        <p className="modal-texto">Digite a sua senha de líder para abrir o painel.</p>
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
              autoCapitalize="none"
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
          <button className="botao primario largo" disabled={!senha || carregando || espera > 0 || !pronta}>
            {carregando ? (
              <>
                <LoaderCircle className="girar" size={20} /> Abrindo…
              </>
            ) : (
              <>
                <KeyRound size={18} /> Entrar no painel
              </>
            )}
          </button>
        </form>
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
      <h2>Continuar no novo celular</h2>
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
