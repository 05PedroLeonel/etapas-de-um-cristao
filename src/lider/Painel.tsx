// Painel do líder: ao vivo, respostas, membros, conteúdo e ajustes.
import { Crown, MessageSquareText, PencilRuler, Radio, Settings, Users } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import * as A from "../lib/armazenamento";
import { ROTULOS_CURTOS, type Resultado } from "../lib/pontos";
import { Confirmar, useAvisar } from "../ui/comum";
import { useConteudo, useMembros, useMotor, useSala, useVersao } from "../ui/contexto";
import { tocar, vibrar } from "../ui/efeitos";
import { BarraAbas, Topo, TituloTela } from "../ui/casca";
import { StatusConexao } from "../ui/marca";
import { Ajustes } from "./Ajustes";
import { AoVivo } from "./AoVivo";
import { EditorConteudo } from "./EditorConteudo";
import { MembroFolha, Membros } from "./Membros";
import { Respostas } from "./Respostas";

export type Aba = "aovivo" | "respostas" | "membros" | "conteudo" | "ajustes";

const ABAS = [
  { id: "aovivo", nome: "Ao vivo", icone: Radio, titulo: "Ao vivo" },
  { id: "respostas", nome: "Respostas", icone: MessageSquareText, titulo: "Respostas" },
  { id: "membros", nome: "Membros", icone: Users, titulo: "Membros" },
  { id: "conteudo", nome: "Conteúdo", icone: PencilRuler, titulo: "Conteúdo" },
  { id: "ajustes", nome: "Ajustes", icone: Settings, titulo: "Ajustes" },
] as const satisfies ReadonlyArray<{ id: Aba; nome: string; icone: unknown; titulo: string }>;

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

  const titulo = ABAS.find((a) => a.id === aba)?.titulo ?? "Painel";
  return (
    <div className="casca painel">
      <Topo nome={nomeCelula} aoNome={() => trocarAba("aovivo")}>
        <StatusConexao compacto />
        <span className="topo-selo">Líder</span>
        <button type="button" className="topo-perfil" onClick={() => trocarAba("ajustes")} aria-label="Ajustes do líder" title="Ajustes">
          <span className="avatar-icone">
            <Crown size={17} aria-hidden />
          </span>
        </button>
      </Topo>
      <main className="painel-corpo">
        <TituloTela
          titulo={titulo}
          subtitulo={
            <>
              {nomeCelula}
              {detalhe ? ` · ${detalhe}` : ""} · {membros.length} {membros.length === 1 ? "membro" : "membros"} · {online} online
            </>
          }
        />
        {corpo}
      </main>
      <BarraAbas<Aba> abas={[...ABAS]} ativa={aba} aoTrocar={trocarAba} />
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
