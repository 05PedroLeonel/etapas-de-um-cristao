// Identidade visual no estilo da Central: fundo preto com textura de pontos, faixas diagonais
// pretas e duas faixas verdes. Também o selo "Ao vivo" da conexão com os relays.
import { Wifi, WifiOff } from "lucide-react";
import { useMotor, useVersao } from "./contexto";

/** Fundo decorativo com faixas diagonais (vai atrás do conteúdo, sem interação). */
export function Faixas({ compacto }: { compacto?: boolean }) {
  return (
    <div className={`faixas ${compacto ? "compacto" : ""}`} aria-hidden="true">
      <span className="faixa preta f1" />
      <span className="faixa preta f2" />
      <span className="faixa preta f3" />
      <span className="faixa preta f4" />
      <span className="faixa preta f5" />
      <span className="faixa verde v1" />
      <span className="faixa verde v2" />
    </div>
  );
}

export function Marca({ pequena }: { pequena?: boolean }) {
  return (
    <span className={`marca ${pequena ? "pequena" : ""}`} aria-label="Etapas de um Cristão">
      <span className="marca-ponto" aria-hidden="true" />
      etapas
    </span>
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
