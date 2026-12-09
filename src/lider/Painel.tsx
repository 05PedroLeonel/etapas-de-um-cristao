// Painel do líder: ao vivo, respostas, membros, conteúdo e ajustes.
import { LogOut, MessageSquareText, PencilRuler, Radio, Settings, Users } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import * as A from "../lib/armazenamento";
import { ROTULOS_CURTOS, type Resultado } from "../lib/pontos";
import { Confirmar, useAvisar } from "../ui/comum";
import { useConteudo, useMembros, useMotor, useSala, useVersao } from "../ui/contexto";
import { tocar, vibrar } from "../ui/efeitos";
import { Marca, StatusConexao } from "../ui/marca";
import { Ajustes } from "./Ajustes";
import { AoVivo } from "./AoVivo";
import { EditorConteudo } from "./EditorConteudo";
import { MembroFolha, Membros } from "./Membros";
import { Respostas } from "./Respostas";

export type Aba = "aovivo" | "respostas" | "membros" | "conteudo" | "ajustes";

const ABAS: Array<{ id: Aba; rotulo: string; icone: ReactNode }> = [
  { id: "aovivo", rotulo: "Ao vivo", icone: <Radio size={18} /> },
  { id: "respostas", rotulo: "Respostas", icone: <MessageSquareText size={18} /> },
  { id: "membros", rotulo: "Membros", icone: <Users size={18} /> },
  { id: "conteudo", rotulo: "Conteúdo", icone: <PencilRuler size={18} /> },
  { id: "ajustes", rotulo: "Ajustes", icone: <Settings size={18} /> },
];

export function Painel() {
  const m = useMotor();
  useVersao();
  const membros = useMembros();
  const conteudo = useConteudo();
  const { nome: nomeCelula, detalhe } = useSala();
  const avisar = useAvisar();
  const salva = A.ler<Aba>("abaLider");
  const [aba, setAba] = useState<Aba>(ABAS.some((a) => a.id === salva) ? (salva as Aba) : "aovivo");
  const [membro, setMembro] = useState<string | null>(null);
  // Tocar de novo em "Ao vivo" volta para a lista das etapas.
  const [reinicioAoVivo, setReinicioAoVivo] = useState(0);
  const [sair, setSair] = useState(false);
  const online = membros.filter((x) => m.estaOnline(x.pid)).length;

  // Avisa quando alguém responde a pergunta final.
  useEffect(
    () =>
      m.aoEvento((e) => {
        if (e.tipo === "erro") avisar({ texto: e.mensagem, tipo: "erro" });
        if (e.tipo !== "doc" || !e.remoto || !e.c.pid || e.c.tipo !== "priv") return;
        const chave = e.novas.find((k) => k.startsWith("fin:"));
        if (!chave) return;
        const v = m.doc(e.topico)?.[chave]?.[2] as { e?: string; r?: Resultado } | undefined;
        const nome = m.perfilBase(e.c.pid)?.nome ?? "Alguém";
        const et = v?.e ? conteudo.etapa.get(v.e) : undefined;
        tocar("ok");
        vibrar(60);
        avisar({
          texto: `${nome} terminou ${et ? `a Etapa ${et.numero}` : "a etapa"}${v?.r ? `: ${ROTULOS_CURTOS[v.r]}` : ""}`,
          tipo: "ok",
        });
      }),
    [m, avisar, conteudo],
  );

  const trocarAba = (a: Aba) => {
    tocar("toque");
    if (a === "aovivo" && aba === "aovivo") {
      A.apagar("etapaAoVivo");
      setReinicioAoVivo((n) => n + 1);
    }
    A.gravar("abaLider", a);
    setAba(a);
    window.scrollTo({ top: 0 });
  };

  let corpo: ReactNode;
  if (aba === "aovivo") corpo = <AoVivo key={reinicioAoVivo} abrirMembro={setMembro} />;
  else if (aba === "respostas") corpo = <Respostas />;
  else if (aba === "membros") corpo = <Membros abrirMembro={setMembro} />;
  else if (aba === "conteudo") corpo = <EditorConteudo />;
  else corpo = <Ajustes pedirSaida={() => setSair(true)} />;

  return (
    <div className="painel">
      <header className="painel-topo">
        <Marca pequena />
        <div className="painel-marca">
          <strong>Painel do líder</strong>
          <span>
            {nomeCelula}
            {detalhe ? ` · ${detalhe}` : ""} · {membros.length} {membros.length === 1 ? "membro" : "membros"} · {online}{" "}
            online
          </span>
        </div>
        <StatusConexao />
        <button className="botao fantasma pequeno" onClick={() => setSair(true)} aria-label="Sair do modo líder">
          <LogOut size={16} /> <span className="some-celular">Sair</span>
        </button>
      </header>
      <nav className="abas" role="tablist" aria-label="Abas do painel">
        {ABAS.map((a) => (
          <button key={a.id} role="tab" aria-selected={aba === a.id} className={aba === a.id ? "ativa" : ""} onClick={() => trocarAba(a.id)}>
            {a.icone}
            <span>{a.rotulo}</span>
          </button>
        ))}
      </nav>
      <main className="painel-corpo">{corpo}</main>
      <MembroFolha pid={membro} aoFechar={() => setMembro(null)} />
      <Confirmar
        aberto={sair}
        titulo="Sair do modo líder?"
        texto={<p>Este aparelho deixa de ter acesso ao painel. Para entrar de novo, é preciso uma senha de líder.</p>}
        confirmar="Sair"
        aoConfirmar={() => {
          setSair(false);
          A.apagar("abaLider");
          void m.sairDoModoLider();
        }}
        aoCancelar={() => setSair(false)}
      />
    </div>
  );
}
