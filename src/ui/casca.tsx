// Casca no jeito da Gestão da Célula: topo azul com a seta ‹ (volta para a página inicial), o nome da
// sala (leva ao início) e o perfil no canto; abas embaixo; título de cada tela.
import { ChevronLeft, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { tocar } from "./efeitos";
import { IconeMarca } from "./marca";
import { irParaInicio } from "./navegacao";

export function Topo({ nome, aoNome, children }: { nome: string; aoNome?: () => void; children?: ReactNode }) {
  return (
    <header className="topo">
      <button
        type="button"
        className="topo-voltar"
        onClick={() => {
          tocar("toque");
          irParaInicio();
        }}
        aria-label="Voltar para a página inicial"
        title="Página inicial"
      >
        <ChevronLeft size={24} strokeWidth={2.4} aria-hidden />
      </button>
      <button type="button" className="topo-marca" onClick={aoNome} disabled={!aoNome}>
        <IconeMarca tamanho={28} />
        <span>{nome}</span>
      </button>
      <div className="topo-direita">{children}</div>
    </header>
  );
}

export interface AbaBaixo<T extends string> {
  id: T;
  nome: string;
  icone: LucideIcon;
  aviso?: boolean;
}

export function BarraAbas<T extends string>({ abas, ativa, aoTrocar }: { abas: Array<AbaBaixo<T>>; ativa: T | null; aoTrocar: (id: T) => void }) {
  return (
    <nav className="barra-abas" aria-label="Seções" style={{ gridTemplateColumns: `repeat(${abas.length}, 1fr)` }}>
      {abas.map((a) => (
        <button
          key={a.id}
          type="button"
          className={`barra-aba${ativa === a.id ? " ativa" : ""}`}
          aria-current={ativa === a.id ? "page" : undefined}
          onClick={() => aoTrocar(a.id)}
        >
          <span className="barra-aba-icone">
            <a.icone size={21} strokeWidth={ativa === a.id ? 2.4 : 1.8} aria-hidden />
            {a.aviso && <span className="barra-aba-ponto" />}
          </span>
          <span>{a.nome}</span>
        </button>
      ))}
    </nav>
  );
}

/** Título da tela (como nas telas da Gestão). */
export function TituloTela({ titulo, subtitulo, voltar, acoes }: { titulo: string; subtitulo?: ReactNode; voltar?: () => void; acoes?: ReactNode }) {
  return (
    <header className="tela-topo">
      {voltar && (
        <button type="button" className="tela-voltar" onClick={voltar} aria-label="Voltar">
          <ChevronLeft size={22} aria-hidden />
        </button>
      )}
      <div className="tela-titulos">
        <h1>{titulo}</h1>
        {subtitulo && <p className="subtitulo">{subtitulo}</p>}
      </div>
      {acoes && <div className="tela-acoes">{acoes}</div>}
    </header>
  );
}
