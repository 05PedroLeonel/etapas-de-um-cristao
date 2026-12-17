// Inicialização: abre a sala (célula) pelo link ou pela última sala lembrada neste celular,
// ou mostra o início para entrar numa sala fechada (nome + senha) ou criar uma.
import { irParaInicio, relays } from "./ui/navegacao";
import { Hourglass, LoaderCircle } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import * as A from "./lib/armazenamento";
import { abrirToken, tokenDoEndereco } from "./lib/celula";
import { Motor } from "./lib/motor";
import { esquecerSala } from "./lib/sala";
import { Painel } from "./lider/Painel";
import { Entrada, Titulo } from "./telas/Entrada";
import { Inicio } from "./telas/Inicio";
import { Jogo } from "./telas/Jogo";
import { ProvedorAvisos } from "./ui/comum";
import { ProvedorMotor, useMotor, useVersao } from "./ui/contexto";
import { Faixas, Marca } from "./ui/marca";

type Estado =
  | { fase: "carregando" }
  | { fase: "inicio" }
  | { fase: "erro"; msg: string }
  | { fase: "pronto"; motor: Motor };

export function App() {
  const [estado, setEstado] = useState<Estado>({ fase: "carregando" });

  useEffect(() => {
    let cancelado = false;
    let motor: Motor | null = null;
    void (async () => {
      const token = tokenDoEndereco(window.location.hash) ?? A.ler<string>("celula");
      if (!token) {
        setEstado({ fase: "inicio" });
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
        setEstado({ fase: "erro", msg: "Esse link de sala não é válido. Peça o link de novo ao seu líder." });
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

  let corpo: ReactNode;
  if (estado.fase === "pronto")
    corpo = (
      <ProvedorMotor value={estado.motor}>
        <Raiz />
      </ProvedorMotor>
    );
  else if (estado.fase === "inicio") corpo = <Inicio aoCriar={(motor) => setEstado({ fase: "pronto", motor })} />;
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
            <button className="botao contorno largo" onClick={irParaInicio}>
              Ir para o início
            </button>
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
  const vencida = m.expirada();
  // Nenhuma sala fica numa lista de atalhos: para voltar, é pelo QR Code dela ou pelo "Entrar em sala".

  if (vencida) return <SalaVencida />;
  if (m.papel === "lider" && m.lider) return <Painel />;
  if (m.papel === "jogador" && m.eu) return <Jogo />;
  return <Entrada />;
}

/** Sala temporária que já venceu: some deste celular e dos relays. */
function SalaVencida() {
  const m = useMotor();
  useEffect(() => {
    esquecerSala(m.celula.id);
    const t = setTimeout(() => m.apagarDosRelays(), 2500);
    return () => clearTimeout(t);
  }, [m]);
  return (
    <div className="entrada">
      <Faixas />
      <header className="entrada-topo">
        <Marca />
      </header>
      <main className="entrada-conteudo">
        <Titulo />
        <div className="cartao entrada-cartao centro">
          <Hourglass size={36} />
          <h2>Esta sala era temporária e já venceu</h2>
          <p className="dica">Salas criadas com a senha geral duram 3 dias. Peça ao líder para criar uma nova.</p>
          <button className="botao primario largo" onClick={irParaInicio}>
            Ir para o início
          </button>
        </div>
      </main>
    </div>
  );
}
