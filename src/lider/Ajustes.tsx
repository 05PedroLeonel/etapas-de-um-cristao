// Ajustes: link e QR da célula, nome, pontos, senhas de líder, perguntas do projeto, remover jogador,
// zerar e backup.
import qrcode from "qrcode-generator";
import {
  BookCheck,
  Check,
  Copy,
  DatabaseBackup,
  DoorOpen,
  Download,
  Eye,
  EyeOff,
  Hourglass,
  KeyRound,
  Link2,
  LoaderCircle,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Share2,
  Star,
  Upload,
  UserMinus,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as Acoes from "../lib/acoes";
import { diferencasDoInicial } from "../lib/conteudo";
import { PONTOS_PADRAO, ROTULOS, type ConfigPontos } from "../lib/pontos";
import {
  buscarSala,
  chaveDaSala,
  identidadeValida,
  limparIdentidade,
  MIN_SENHA_SALA,
  selarSala,
  senhaSalaValida,
  type IdentidadeSala,
} from "../lib/sala";
import type { Zeramentos } from "../lib/visao";
import { CamposSala } from "../ui/camposSala";
import { Confirmar, dataHora, Personagem, useAvisar } from "../ui/comum";
import { useConfigPontos, useMembros, useMotor, useNomeCelula, useSala, useVersaoDocs } from "../ui/contexto";
import { tocar } from "../ui/efeitos";
import { celulaPadrao, irParaInicio, relays } from "../ui/navegacao";

export function linkDaCelula(token: string): string {
  const u = new URL(window.location.href);
  u.hash = `c=${token}`;
  u.search = "";
  return u.toString();
}

function QrCode({ texto }: { texto: string }) {
  const caminho = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(texto);
    qr.make();
    const n = qr.getModuleCount();
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
    return { d, n: n + 8 };
  }, [texto]);
  return (
    <svg className="qrcode" viewBox={`0 0 ${caminho.n} ${caminho.n}`} role="img" aria-label="QR Code do link da sala">
      <rect width={caminho.n} height={caminho.n} fill="#fff" />
      <path d={caminho.d} fill="#000" />
    </svg>
  );
}

const CAMPOS_PONTOS: Array<[keyof ConfigPontos, string]> = [
  ["sim", ROTULOS.sim_80],
  ["metade", ROTULOS.metade],
  ["menos", ROTULOS.menos_metade],
];

const NOMES_ZERAR: Record<keyof Zeramentos, string> = {
  respostas: "a rodada (todo mundo volta para a 1ª pergunta e as respostas enviadas somem)",
  votos: "as etapas escolhidas (todo mundo escolhe de novo)",
  xp: "os pontos de todos",
};

function FormSenha({
  titulo,
  texto,
  botao,
  icone,
  aoSalvar,
}: {
  titulo: string;
  texto: string;
  botao: string;
  icone: ReactNode;
  aoSalvar: (senha: string) => Promise<void>;
}) {
  const [senha, setSenha] = useState("");
  const [senha2, setSenha2] = useState("");
  const [salvando, setSalvando] = useState(false);
  const ok = senha.trim().length >= 8 && senha === senha2;
  return (
    <form
      className="form-senha"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok || salvando) return;
        setSalvando(true);
        void aoSalvar(senha).finally(() => {
          setSalvando(false);
          setSenha("");
          setSenha2("");
        });
      }}
    >
      <h4>
        {icone} {titulo}
      </h4>
      <p className="dica pequena">{texto}</p>
      <label className="campo">
        <span>Senha (mínimo 8 caracteres)</span>
        <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="new-password" />
      </label>
      <label className="campo">
        <span>Repita a senha</span>
        <input type="password" value={senha2} onChange={(e) => setSenha2(e.target.value)} autoComplete="new-password" />
      </label>
      {senha2 && senha !== senha2 && <p className="erro">As senhas não conferem.</p>}
      <button className="botao primario pequeno" disabled={!ok || salvando}>
        {salvando ? "Salvando…" : botao}
      </button>
    </form>
  );
}

export function Ajustes({ pedirSaida }: { pedirSaida: () => void }) {
  const m = useMotor();
  useVersaoDocs();
  const avisar = useAvisar();
  const nome = useNomeCelula();
  const cfgPontos = useConfigPontos();
  const membros = useMembros();
  const link = linkDaCelula(m.celula.token);
  const [nomeCelula, setNomeCelula] = useState(nome);
  const [pontos, setPontos] = useState<ConfigPontos>(cfgPontos);
  const [remover, setRemover] = useState<string | null>(null);
  const [zerar, setZerar] = useState<Array<keyof Zeramentos> | null>(null);
  const [confirmarZerar, setConfirmarZerar] = useState(false);
  const arquivo = useRef<HTMLInputElement>(null);
  const alvoRemover = membros.find((x) => x.pid === remover);
  const senhas = m.quantidadeSenhas();
  const expiraEm = m.expiraEm();
  const ehPadrao = celulaPadrao()?.token === m.celula.token;
  const gerais = m.quantidadeSenhasGerais();

  useEffect(() => setNomeCelula(nome), [nome]);
  useEffect(() => setPontos(cfgPontos), [cfgPontos]);

  const copiar = () =>
    void navigator.clipboard?.writeText(link).then(() => avisar({ texto: "Link copiado!", tipo: "ok" }));
  const compartilhar = () => {
    if (navigator.share)
      void navigator.share({ title: "Discipulado Interativo", text: "Entre no discipulado da nossa célula:", url: link }).catch(() => {});
    else copiar();
  };

  return (
    <div className="ajustes">
      {expiraEm && (
        <section className="cartao aviso-temporaria">
          <h3 className="secao-titulo">
            <Hourglass size={18} /> Sala temporária
          </h3>
          <p className="dica">
            Esta sala foi criada com a senha geral e some sozinha em <strong>{dataHora(expiraEm)}</strong>. Depois disso,
            ninguém mais entra e ela é apagada dos celulares e dos relays.
          </p>
        </section>
      )}
      <section className="cartao">
        <h3 className="secao-titulo">
          <Link2 size={18} /> Link da sala
        </h3>
        <p className="dica">
          Quem abre este link entra direto na sala, sem digitar a senha. Ele não aparece em buscadores. Mande só no
          grupo da célula ou mostre o QR na reunião.
        </p>
        <div className="link-celula">
          <QrCode texto={link} />
          <div>
            <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Link da sala" />
            <div className="linha-botoes">
              <button className="botao primario pequeno" onClick={compartilhar}>
                <Share2 size={16} /> Compartilhar
              </button>
              <button className="botao contorno pequeno" onClick={copiar}>
                <Copy size={16} /> Copiar
              </button>
            </div>
          </div>
        </div>
      </section>

      <SecaoSala />

      <section className="cartao">
        <h3 className="secao-titulo">Nome da célula</h3>
        <form
          className="linha-form"
          onSubmit={(e) => {
            e.preventDefault();
            Acoes.renomearCelula(m, nomeCelula);
            tocar("ok");
            avisar({ texto: "Nome salvo.", tipo: "ok" });
          }}
        >
          <input value={nomeCelula} onChange={(e) => setNomeCelula(e.target.value)} maxLength={60} aria-label="Nome da célula" />
          <button className="botao primario pequeno" disabled={!nomeCelula.trim() || nomeCelula === nome}>
            Salvar
          </button>
        </form>
      </section>

      <section className="cartao">
        <h3 className="secao-titulo">
          <Star size={18} /> Pontos da pergunta final
        </h3>
        <p className="dica">Quantos pontos cada resposta vale. Muda só para as próximas respostas.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            Acoes.salvarConfigPontos(m, pontos);
            tocar("ok");
            avisar({ texto: "Pontos salvos.", tipo: "ok" });
          }}
        >
          <div className="grade-pontos">
            {CAMPOS_PONTOS.map(([k, rotulo]) => (
              <label key={k} className="campo">
                <span>{rotulo}</span>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={pontos[k]}
                  onChange={(e) => setPontos({ ...pontos, [k]: Math.max(0, Number(e.target.value) || 0) })}
                />
              </label>
            ))}
          </div>
          <div className="linha-botoes">
            <button type="button" className="botao fantasma pequeno" onClick={() => setPontos(PONTOS_PADRAO)}>
              <RotateCcw size={16} /> Valores padrão
            </button>
            <button className="botao primario pequeno">Salvar pontos</button>
          </div>
        </form>
      </section>

      <section className="cartao">
        <h3 className="secao-titulo">
          <KeyRound size={18} /> Senhas de líder
        </h3>
        <p className="dica">
          Esta célula tem <strong>{senhas}</strong> {senhas === 1 ? "senha de líder" : "senhas de líder"}. Qualquer uma
          abre o painel. Espaços, acentos e maiúsculas não fazem diferença.
        </p>
        {ehPadrao && (
          <p className="dica">
            Esta é a <strong>sala de teste</strong>: as senhas de líder dela também liberam o <strong>Criar sala</strong>
            na página inicial (salas permanentes). Passe só para líderes de confiança.
          </p>
        )}
        <div className="grade-senhas">
          <FormSenha
            titulo="Trocar a minha senha"
            texto="Troca só a senha com que você entrou neste aparelho. As outras continuam valendo."
            botao="Trocar senha"
            icone={<KeyRound size={16} />}
            aoSalvar={async (s) => {
              await m.trocarSenha(s);
              tocar("ok");
              avisar({ texto: "Sua senha de líder foi trocada.", tipo: "ok" });
            }}
          />
          <FormSenha
            titulo="Adicionar outra senha"
            texto="Para um novo líder ou LT. Ele entra com essa senha pelo botão Sou líder."
            botao="Adicionar senha"
            icone={<Plus size={16} />}
            aoSalvar={async (s) => {
              await m.adicionarSenha(s);
              tocar("ok");
              avisar({ texto: "Nova senha de líder adicionada.", tipo: "ok" });
            }}
          />
        </div>
      </section>

      {ehPadrao && (
        <section className="cartao">
          <h3 className="secao-titulo">
            <Users size={18} /> Senha geral (líder central)
          </h3>
          <p className="dica">
            {gerais
              ? "A senha geral está cadastrada. Ela serve só para outras pessoas criarem salas temporárias (3 dias) pela página inicial. Ela não abre este painel."
              : "Nenhuma senha geral cadastrada. Com ela, outras pessoas criam salas temporárias (3 dias) pela página inicial, sem acesso a este painel."}
          </p>
          <FormSenha
            titulo={gerais ? "Trocar a senha geral" : "Cadastrar senha geral"}
            texto="A senha antiga para de funcionar na hora. Salas temporárias já criadas continuam até vencer."
            botao={gerais ? "Trocar senha geral" : "Cadastrar"}
            icone={<KeyRound size={16} />}
            aoSalvar={async (s) => {
              await m.definirSenhaGeral(s);
              tocar("ok");
              avisar({ texto: "Senha geral salva.", tipo: "ok" });
            }}
          />
        </section>
      )}

      <SecaoConteudoInicial />

      <section className="cartao">
        <h3 className="secao-titulo">
          <RotateCcw size={18} /> Começar de novo
        </h3>
        <p className="dica">Não dá para desfazer.</p>
        <div className="linha-botoes quebra">
          <button className="botao contorno pequeno" onClick={() => setZerar(["respostas"])}>
            Nova rodada
          </button>
          <button className="botao fantasma pequeno perigo-texto" onClick={() => setZerar(["votos"])}>
            Zerar etapas escolhidas
          </button>
          <button className="botao fantasma pequeno perigo-texto" onClick={() => setZerar(["xp"])}>
            Zerar pontos
          </button>
          <button className="botao perigo pequeno" onClick={() => setZerar(["respostas", "votos", "xp"])}>
            Zerar tudo
          </button>
        </div>
      </section>

      <section className="cartao">
        <h3 className="secao-titulo">
          <UserMinus size={18} /> Remover jogador
        </h3>
        {membros.length === 0 ? (
          <p className="dica">Nenhum jogador ainda.</p>
        ) : (
          <ul className="lista-remover">
            {membros.map((x) => (
              <li key={x.pid}>
                <Personagem nome={x.nome} cor={x.cor} tamanho={28} />
                <span>{x.nome}</span>
                <button className="botao fantasma pequeno perigo-texto" onClick={() => setRemover(x.pid)}>
                  Remover
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="cartao">
        <h3 className="secao-titulo">
          <DatabaseBackup size={18} /> Backup
        </h3>
        <p className="dica">
          Os relays são gratuitos e sem garantia. Baixe um backup de vez em quando: o arquivo vem criptografado e só abre
          com o link da célula.
        </p>
        <div className="linha-botoes">
          <button
            className="botao contorno pequeno"
            onClick={() => {
              const blob = new Blob([JSON.stringify(m.exportarBackup())], { type: "application/json" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `etapas-backup-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 2000);
            }}
          >
            <Download size={16} /> Baixar backup
          </button>
          <button className="botao contorno pequeno" onClick={() => arquivo.current?.click()}>
            <Upload size={16} /> Restaurar backup
          </button>
          <input
            ref={arquivo}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              void f
                .text()
                .then((t) => m.importarBackup(JSON.parse(t)))
                .then((n) =>
                  avisar({
                    texto: n ? `Backup restaurado (${n} documentos). Reenviando aos relays…` : "Esse arquivo não é um backup desta célula.",
                    tipo: n ? "ok" : "erro",
                  }),
                )
                .catch(() => avisar({ texto: "Não consegui ler esse arquivo.", tipo: "erro" }));
            }}
          />
        </div>
      </section>

      <div className="linha-botoes quebra">
        <button className="botao contorno" onClick={irParaInicio}>
          <DoorOpen size={18} /> Ir para outra sala
        </button>
        <button className="botao contorno" onClick={pedirSaida}>
          <LogOut size={18} /> Sair do modo líder
        </button>
      </div>

      <Confirmar
        aberto={!!remover}
        titulo="Remover jogador?"
        texto={
          <p>
            <strong>{alvoRemover?.nome}</strong> sai do caminho e do painel. Não dá para desfazer.
          </p>
        }
        confirmar="Remover"
        perigo
        aoConfirmar={() => {
          if (remover) m.removerJogador(remover);
          setRemover(null);
          avisar({ texto: "Jogador removido.", tipo: "ok" });
        }}
        aoCancelar={() => setRemover(null)}
      />
      <Confirmar
        aberto={!!zerar && !confirmarZerar}
        titulo="Tem certeza?"
        texto={
          <p>
            Isso vai zerar {zerar?.map((z) => NOMES_ZERAR[z]).join("; ")}.
          </p>
        }
        confirmar="Continuar"
        perigo={!(zerar?.length === 1 && zerar[0] === "respostas")}
        aoConfirmar={() => {
          if (zerar?.length === 1 && zerar[0] === "respostas") {
            Acoes.novaRodada(m);
            setZerar(null);
            avisar({ texto: "Nova rodada começou.", tipo: "ok" });
          } else setConfirmarZerar(true);
        }}
        aoCancelar={() => setZerar(null)}
      />
      <Confirmar
        aberto={!!zerar && confirmarZerar}
        titulo="Confirmação final"
        texto={<p>Última chance: não dá para desfazer.</p>}
        confirmar="Zerar agora"
        perigo
        digitar="ZERAR"
        aoConfirmar={() => {
          if (zerar) Acoes.zerar(m, zerar);
          setZerar(null);
          setConfirmarZerar(false);
          avisar({ texto: "Pronto, zerado.", tipo: "ok" });
        }}
        aoCancelar={() => {
          setZerar(null);
          setConfirmarZerar(false);
        }}
      />
    </div>
  );
}

/** Entrada por nome e senha: os membros acham a sala digitando célula, setor, unidade e a senha. */
function SecaoSala() {
  const m = useMotor();
  const avisar = useAvisar();
  const { nome, sala } = useSala();
  const senhaAtual = m.senhaDaSala();
  const [editando, setEditando] = useState(false);
  const [ident, setIdent] = useState<IdentidadeSala>({ celula: "", setor: "", unidade: "" });
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [verSenha, setVerSenha] = useState(false);
  const [desativar, setDesativar] = useState(false);
  const pronto = identidadeValida(ident) && senhaSalaValida(senha);
  const abrirEdicao = () => {
    setIdent(sala ? { celula: sala.celula, setor: sala.setor, unidade: sala.unidade } : { celula: nome, setor: "", unidade: "" });
    setSenha("");
    setErro("");
    setEditando(true);
  };

  const salvar = async () => {
    setSalvando(true);
    setErro("");
    try {
      const id = limparIdentidade(ident);
      const { topico, chave } = await chaveDaSala(id, senha);
      const r = await buscarSala(topico, chave, relays());
      if (r.status === "sem-conexao") {
        setErro("Não consegui me conectar agora. Confira a internet e tente de novo.");
        return;
      }
      if (r.status === "achou" && r.dados.token !== m.celula.token) {
        setErro("Já existe outra sala com esse nome e essa senha. Escolha outra senha.");
        return;
      }
      const env = await selarSala(chave, topico, { ...id, token: m.celula.token, criadoEm: Date.now() });
      m.definirSala({ ...id, topico, env }, senha.trim());
      tocar("ok");
      avisar({ texto: "Pronto: os membros já podem entrar com o nome e a senha da sala.", tipo: "ok" });
      setEditando(false);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <section className="cartao">
      <h3 className="secao-titulo">
        <Lock size={18} /> Sala fechada
      </h3>
      {!editando ? (
        sala ? (
          <>
            <p className="dica">
              Os membros entram pelo site digitando estes dados e a senha da sala, sem precisar do link. Nenhuma outra
              célula vê esta sala.
            </p>
            <dl className="membro-dados">
              <dt>Célula</dt>
              <dd>{sala.celula}</dd>
              {sala.setor && (
                <>
                  <dt>Setor</dt>
                  <dd>{sala.setor}</dd>
                </>
              )}
              {sala.unidade && (
                <>
                  <dt>Unidade</dt>
                  <dd>{sala.unidade}</dd>
                </>
              )}
              <dt>Senha da sala</dt>
              <dd>
                {senhaAtual ? (
                  <span className="senha-sala">
                    {verSenha ? senhaAtual : "•".repeat(Math.min(12, senhaAtual.length))}
                    <button className="botao-icone mini" onClick={() => setVerSenha((x) => !x)} aria-label={verSenha ? "Esconder senha" : "Mostrar senha"}>
                      {verSenha ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </span>
                ) : (
                  "Definida por outro aparelho de líder"
                )}
              </dd>
            </dl>
            <div className="linha-botoes">
              <button className="botao contorno pequeno" onClick={abrirEdicao}>
                Mudar nome ou senha
              </button>
              <button className="botao fantasma pequeno perigo-texto" onClick={() => setDesativar(true)}>
                Desativar
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="dica">
              Ative para os membros entrarem pelo site digitando o nome da célula (e, se tiver, setor e unidade) e uma
              senha, sem precisar do link. A sala é fechada: outras células não veem nem se misturam com a sua.
            </p>
            <button className="botao primario pequeno" onClick={abrirEdicao}>
              <Lock size={16} /> Ativar sala fechada
            </button>
          </>
        )
      ) : (
        <form
          className="form-sala"
          onSubmit={(e) => {
            e.preventDefault();
            if (pronto && !salvando) void salvar();
          }}
        >
          {sala && <p className="dica pequena">Ao salvar, o nome e a senha antigos deixam de funcionar para quem ainda não entrou.</p>}
          <CamposSala ident={ident} setIdent={setIdent} foco />
          <label className="campo">
            <span>Senha da sala (para todos entrarem, mínimo {MIN_SENHA_SALA} caracteres)</span>
            <input value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} />
          </label>
          {erro && (
            <p className="erro" role="alert">
              {erro}
            </p>
          )}
          <div className="linha-botoes">
            <button type="button" className="botao fantasma pequeno" onClick={() => setEditando(false)}>
              Cancelar
            </button>
            <button className="botao primario pequeno" disabled={!pronto || salvando}>
              {salvando ? <LoaderCircle className="girar" size={16} /> : <Lock size={16} />} Salvar sala
            </button>
          </div>
        </form>
      )}
      <Confirmar
        aberto={desativar}
        titulo="Desativar a sala fechada?"
        texto={<p>Ninguém mais consegue entrar digitando o nome e a senha. Quem já está na sala continua, e o link segue funcionando.</p>}
        confirmar="Desativar"
        perigo
        aoConfirmar={() => {
          m.definirSala(null);
          setDesativar(false);
          avisar({ texto: "Sala fechada desativada.", tipo: "ok" });
        }}
        aoCancelar={() => setDesativar(false)}
      />
    </section>
  );
}

/**
 * Perguntas do projeto: salas criadas antes de uma mudança no conteúdo inicial continuam com as
 * perguntas antigas (o site não consegue mudar o conteúdo de uma sala sozinho). Aqui o líder atualiza.
 */
function SecaoConteudoInicial() {
  const m = useMotor();
  useVersaoDocs();
  const avisar = useAvisar();
  const [confirmar, setConfirmar] = useState(false);
  const diferencas = diferencasDoInicial(m.doc(m.t.cont));
  return (
    <section className="cartao">
      <h3 className="secao-titulo">
        <BookCheck size={18} /> Perguntas do projeto
      </h3>
      {diferencas === 0 ? (
        <p className="ok-linha">
          <Check size={16} /> Esta sala está com as perguntas do projeto.
        </p>
      ) : (
        <>
          <p className="dica">
            As etapas, as partes e as perguntas desta sala estão diferentes das do projeto ({diferencas}{" "}
            {diferencas === 1 ? "diferença" : "diferenças"}). As do projeto têm perguntas de reflexão, de alternativas e de
            resposta livre, já com as respostas prontas para os líderes.
          </p>
          <button className="botao contorno pequeno" onClick={() => setConfirmar(true)}>
            <RefreshCw size={16} /> Atualizar perguntas desta sala
          </button>
        </>
      )}
      <Confirmar
        aberto={confirmar}
        titulo="Atualizar as perguntas desta sala?"
        texto={
          <p>
            As etapas, as partes e as perguntas ficam iguais às do projeto. O que vocês criaram aqui e não está no projeto
            sai. Membros, respostas finais e pontos continuam.
          </p>
        }
        confirmar="Atualizar"
        digitar="ATUALIZAR"
        aoConfirmar={() => {
          Acoes.usarConteudoInicial(m);
          setConfirmar(false);
          tocar("ok");
          avisar({ texto: "Perguntas atualizadas: esta sala está igual ao projeto.", tipo: "ok" });
        }}
        aoCancelar={() => setConfirmar(false)}
      />
    </section>
  );
}
