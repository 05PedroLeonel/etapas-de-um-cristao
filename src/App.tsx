// Inicialização: lê o link da célula, abre o motor e escolhe a tela pelo papel do aparelho.
import { LoaderCircle, Plus, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import * as A from "./lib/armazenamento";
import { abrirToken, criarGenese, tokenDoEndereco } from "./lib/celula";
import { Motor } from "./lib/motor";
import { RELAYS_PADRAO } from "./lib/relay";
import { Painel } from "./lider/Painel";
import { Entrada, Titulo } from "./telas/Entrada";
import { Jogo } from "./telas/Jogo";
import { ProvedorAvisos } from "./ui/comum";
import { ProvedorMotor, useMotor, useVersao } from "./ui/contexto";
import { tocar } from "./ui/efeitos";
import { Faixas, Marca } from "./ui/marca";

type Estado =
  | { fase: "carregando" }
  | { fase: "sem-celula" }
  | { fase: "erro"; msg: string }
  | { fase: "pronto"; motor: Motor };

const LOCAL = ["localhost", "127.0.0.1"].includes(window.location.hostname);
const PARAMS = new URLSearchParams(window.location.search);
// Em localhost dá para simular vários aparelhos no mesmo navegador (?perfil=2) e usar um relay local.
if (LOCAL && PARAMS.get("perfil")) A.definirPrefixo(`etapas[${PARAMS.get("perfil")}]`);

function relays(): string[] {
  const teste = LOCAL ? PARAMS.get("relay") : null;
  if (teste) {
    const lista = teste.split(",").filter((u) => /^wss?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/mqtt$/.test(u));
    if (lista.length) return lista.slice(0, 2);
  }
  return RELAYS_PADRAO;
}

export function App() {
  const [estado, setEstado] = useState<Estado>({ fase: "carregando" });

  useEffect(() => {
    let cancelado = false;
    let motor: Motor | null = null;
    void (async () => {
      const token = tokenDoEndereco(window.location.hash) ?? A.ler<string>("celula");
      if (!token) {
        setEstado({ fase: "sem-celula" });
        return;
      }
      try {
        const celula = await abrirToken(token);
        A.gravar("celula", celula.token);
        if (!tokenDoEndereco(window.location.hash))
          history.replaceState(history.state, "", `${window.location.pathname}${window.location.search}#c=${celula.token}`);
        motor = await Motor.abrir(celula, relays());
        if (cancelado) {
          motor.fechar();
          return;
        }
        motor.conectar();
        void motor.buscarGenese(document.baseURI);
        setEstado({ fase: "pronto", motor });
      } catch {
        setEstado({ fase: "erro", msg: "Esse link de célula não é válido. Peça o link de novo ao seu líder." });
      }
    })();
    return () => {
      cancelado = true;
      motor?.fechar();
    };
  }, []);

  useEffect(() => {
    const aoMudarHash = () => {
      const t = tokenDoEndereco(window.location.hash);
      if (t && t !== A.ler<string>("celula")) window.location.reload();
    };
    window.addEventListener("hashchange", aoMudarHash);
    return () => window.removeEventListener("hashchange", aoMudarHash);
  }, []);

  let corpo: React.ReactNode;
  if (estado.fase === "pronto")
    corpo = (
      <ProvedorMotor value={estado.motor}>
        <Raiz />
      </ProvedorMotor>
    );
  else if (estado.fase === "sem-celula")
    corpo = <SemCelula aoCriar={(motor) => setEstado({ fase: "pronto", motor })} />;
  else if (estado.fase === "erro")
    corpo = (
      <div className="entrada">
        <Faixas />
        <header className="entrada-topo">
          <Marca />
        </header>
        <main className="entrada-conteudo">
          <Titulo />
          <div className="cartao entrada-cartao">
            <p className="erro">{estado.msg}</p>
          </div>
        </main>
      </div>
    );
  else
    corpo = (
      <div className="carregando-tela">
        <LoaderCircle className="girar" size={36} />
      </div>
    );

  return <ProvedorAvisos>{corpo}</ProvedorAvisos>;
}

function Raiz() {
  const m = useMotor();
  useVersao();
  if (m.papel === "lider" && m.lider) return <Painel />;
  if (m.papel === "jogador" && m.eu) return <Jogo />;
  return <Entrada />;
}

function SemCelula({ aoCriar }: { aoCriar: (m: Motor) => void }) {
  const [criar, setCriar] = useState(false);
  const [nome, setNome] = useState("");
  const [senha, setSenha] = useState("");
  const [senha2, setSenha2] = useState("");
  const [carregando, setCarregando] = useState(false);
  const pronto = nome.trim().length >= 2 && senha.length >= 8 && senha === senha2;
  return (
    <div className="entrada">
      <Faixas />
      <header className="entrada-topo">
        <Marca />
      </header>
      <main className="entrada-conteudo">
        <Titulo />
        {!criar ? (
          <div className="cartao entrada-cartao surgir">
            <h2>Entre pelo link da sua célula</h2>
            <p className="dica">
              O site é aberto pelo link que a liderança da célula compartilha. Peça o link no grupo da sua célula.
            </p>
            <button className="link" onClick={() => setCriar(true)}>
              <Plus size={16} /> Sou líder e quero criar uma célula nova
            </button>
          </div>
        ) : (
          <form
            className="cartao entrada-cartao surgir"
            onSubmit={(e) => {
              e.preventDefault();
              if (!pronto || carregando) return;
              setCarregando(true);
              void (async () => {
                const g = await criarGenese(nome.trim().slice(0, 60), senha);
                A.gravar("celula", g.celula.token);
                history.replaceState(history.state, "", `${window.location.pathname}#c=${g.celula.token}`);
                const motor = await Motor.abrir(g.celula, relays());
                await motor.assumirLideranca(g.segredos, g.docs);
                motor.conectar();
                tocar("conquista");
                aoCriar(motor);
              })();
            }}
          >
            <h2>Criar uma célula</h2>
            <label className="campo">
              <span>Nome da célula</span>
              <input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} autoFocus />
            </label>
            <label className="campo">
              <span>Senha de líder (mínimo 8 caracteres; dá para cadastrar outras depois)</span>
              <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="new-password" />
            </label>
            <label className="campo">
              <span>Repita a senha</span>
              <input type="password" value={senha2} onChange={(e) => setSenha2(e.target.value)} autoComplete="new-password" />
            </label>
            {senha2 && senha !== senha2 && <p className="erro">As senhas não conferem.</p>}
            <p className="dica pequena">
              <ShieldCheck size={14} /> A senha nunca sai deste aparelho: ela tranca as chaves dos líderes num cofre
              criptografado.
            </p>
            <button className="botao primario largo" disabled={!pronto || carregando}>
              {carregando ? <LoaderCircle className="girar" size={20} /> : null} Criar célula
            </button>
            <button type="button" className="link" onClick={() => setCriar(false)}>
              Voltar
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
