// Identidade visual (no jeito da Gestão da Célula): o ícone dos degraus, a marca com o nome e o sinal
// de conexão com os relays.
import { Wifi, WifiOff } from "lucide-react";
import { useMotor, useVersao } from "./contexto";

/** Ícone do site: três degraus subindo (as etapas), no quadrado azul-marinho. */
export function IconeMarca({ tamanho = 40 }: { tamanho?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={tamanho} height={tamanho} aria-hidden className="icone-marca">
      <rect width="64" height="64" rx="16" fill="#0b1f4a" />
      <rect x="12" y="38" width="12" height="14" rx="3" fill="#fff" />
      <rect x="26" y="28" width="12" height="24" rx="3" fill="#ffb648" />
      <rect x="40" y="16" width="12" height="36" rx="3" fill="#ffb648" />
    </svg>
  );
}

export function Marca({ pequena }: { pequena?: boolean }) {
  return (
    <span className={`marca ${pequena ? "pequena" : ""}`} aria-label="Etapas de um Cristão">
      <IconeMarca tamanho={pequena ? 30 : 40} />
      <span>Etapas de um Cristão</span>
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
