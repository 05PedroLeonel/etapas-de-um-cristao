// Identidade visual no estilo da Central (no tom cinza-escuro e verde suave): fundo com textura de pontos,
// faixas diagonais e duas faixas verdes; o ícone do site (o mesmo do favicon) e o sinal de conexão com os relays.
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

/** Ícone do site (o mesmo do favicon): a faixa verde e o discípulo. */
export function IconeMarca({ tamanho = 40 }: { tamanho?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={tamanho} height={tamanho} aria-hidden className="icone-marca">
      <rect width="64" height="64" rx="16" fill="#1c1d20" />
      <path d="M14 -4 30 -4 14 68 -2 68Z" fill="#3db876" transform="translate(8 0)" />
      <circle cx="40" cy="22" r="7" fill="#fff" />
      <path d="M27 52c0-10 6-17 13-17s13 7 13 17z" fill="#fff" />
    </svg>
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
        title={ok ? `Ao vivo (${conectados} de ${total} relays)` : "Sem conexão: o que você fizer é enviado quando voltar"}
      />
    );
  return (
    <span className={`status-conexao ${ok ? "ok" : "off"}`} title={`${conectados} de ${total} relays conectados`}>
      {ok ? <Wifi size={14} /> : <WifiOff size={14} />}
      {ok ? "Ao vivo" : "Conectando…"}
    </span>
  );
}
