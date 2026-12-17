// Início (sem sala aberta): testar na sala de teste, entrar na sala da célula (nome + senha) ou criar a
// sala de uma célula. Não há atalho para nenhuma sala de célula: só pelo QR Code dela ou pelo nome e senha.
// Só líderes com senha criam salas: antes do formulário vem a senha de líder (da sala de teste). Toda sala
// tem a sua própria senha de líder e não abre com a senha de outra. Senha pessoal: sala permanente.
// Senha geral: sala temporária (3 dias).
// "Sou líder", no alto, abre o painel da sala de teste.
import {
  ArrowRight,
  Check,
  Hourglass,
  KeyRound,
  LoaderCircle,
  Lock,
  LockKeyhole,
  MessageCircleQuestion,
  Plus,
  Radio,
  Route,
  ShieldCheck,
  User,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as A from "../lib/armazenamento";
import { abrirToken, criarGenese, normalizarSenha, type Celula } from "../lib/celula";
import { conferirLider, type ResultadoLider } from "../lib/lideres";
import { Motor } from "../lib/motor";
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
import { CamposSala } from "../ui/camposSala";
import { Modal } from "../ui/comum";
import { tocar, vibrar } from "../ui/efeitos";
import { Marca } from "../ui/marca";
import { MenuSite, type DuvidaMenu } from "../ui/menuSite";
import { celulaPadrao, irParaSala, relays } from "../ui/navegacao";
import { CamposSenhaLider, useSenhaLider } from "../ui/senhaLider";
import { Titulo } from "./Entrada";
import { Sobre } from "./Sobre";

const VAZIA: IdentidadeSala = { celula: "", setor: "", unidade: "" };

/** Menu: como funciona para o membro. */
const COMO_FUNCIONA = [
  "Entre na sala da sua célula pelo QR Code que o líder mostrar, ou em Entrar em sala, com o nome da célula e a senha.",
  "Coloque o seu nome e escolha a cor do seu personagem.",
  "Escolha a etapa e responda as perguntas no celular, uma de cada vez.",
  "O líder acompanha ao vivo, envia as respostas e marca quem acertou. Cada acerto vale pontos.",
];

/** Menu: dúvidas. */
const DUVIDAS: DuvidaMenu[] = [
  { p: "Preciso de cadastro ou e-mail?", r: "Não. Você só coloca o seu nome e entra com o QR Code ou com o nome e a senha da sala." },
  {
    p: "Quem vê as minhas respostas?",
    r: "Só você e os líderes da sala. Os outros veem o seu nome, o seu personagem e em que etapa você está.",
  },
  {
    p: "Como entro na sala da minha célula?",
    r: "Pelo QR Code que o líder mostrar, ou em Entrar em sala, com o nome da célula e a senha que o líder passou.",
  },
  {
    p: "Posso usar o celular de outra pessoa?",
    r: "Pode. Ao entrar, desmarque “Lembrar neste celular”: nada fica salvo quando você fechar o site.",
  },
  {
    p: "Quero experimentar antes",
    r: "Toque em Testar como membro, na página inicial. É uma sala de teste, aberta para todo mundo.",
  },
  {
    p: "Sou líder: como crio a sala da minha célula?",
    r: "Em Criar sala, com a senha de líder que você recebeu. Você escolhe o nome da célula, a senha dos membros e a senha de líder da sala, e monta as etapas e as perguntas do jeito da sua célula.",
  },
];

/** Confere a senha nos cofres da sala de teste (as senhas de líder que liberam o "Criar sala"). Não grava nada. */
async function conferirNaPadrao(senha: string): Promise<{ celula: Celula | null; r: ResultadoLider }> {
  const padrao = celulaPadrao();
  if (!padrao) return { celula: null, r: { status: "sem-config" } };
  const celula = await abrirToken(padrao.token);
  return { celula, r: await conferirLider(celula, senha, relays(), document.baseURI) };
}

/** Salas criadas com a senha geral duram 3 dias. */
export const DURACAO_TEMPORARIA = 3 * 24 * 60 * 60 * 1000;
type TipoCriador = "pessoal" | "geral";

export function Inicio({ aoCriar }: { aoCriar: (m: Motor) => void }) {
  const padrao = celulaPadrao();
  const [tela, setTela] = useState<"menu" | "entrar" | "criar">("menu");
  const [ident, setIdent] = useState<IdentidadeSala>(VAZIA);
  const [sobre, setSobre] = useState(false);
  const [lider, setLider] = useState(false);

  return (
    <div className="entrada">
      <header className="entrada-topo cabecalho-site">
        <div className="cabecalho-esquerda">
          <MenuSite
            atual="discipulado"
            nome="Discipulado Interativo"
            aoSouLider={() => setLider(true)}
            aoSobre={() => setSobre(true)}
            comoFunciona={COMO_FUNCIONA}
            duvidas={DUVIDAS}
          />
          <Marca />
        </div>
        {padrao && (
          <button type="button" className="botao-sou-lider" onClick={() => setLider(true)}>
            <KeyRound size={16} aria-hidden /> Sou líder
          </button>
        )}
      </header>
      <main className="entrada-conteudo">
        {tela === "menu" && <Titulo />}
        {tela === "menu" ? (
          <>
            <Opcoes irEntrar={() => setTela("entrar")} irCriar={() => setTela("criar")} />
            <Recursos />
          </>
        ) : tela === "entrar" ? (
          <EntrarNaSala
            ident={ident}
            setIdent={setIdent}
            voltar={() => setTela("menu")}
            irCriar={
              padrao
                ? () => {
                    tocar("toque");
                    setTela("criar");
                  }
                : undefined
            }
          />
        ) : (
          <CriarSala ident={ident} setIdent={setIdent} aoCriar={aoCriar} voltar={() => setTela("menu")} />
        )}
      </main>
      <footer className="entrada-rodape">
        <span>
          <ShieldCheck size={14} aria-hidden /> Sem custo e sem servidor: as respostas viajam criptografadas entre os celulares da célula.
        </span>
        <button className="link" onClick={() => setSobre(true)}>
          Sobre e privacidade
        </button>
      </footer>
      <LiderInicio aberto={lider} aoFechar={() => setLider(false)} />
      <Sobre aberto={sobre} aoFechar={() => setSobre(false)} />
    </div>
  );
}

function Recursos() {
  const itens = [
    { icone: Route, titulo: "Etapas do seu jeito", texto: "O líder monta as etapas, as partes e as perguntas do jeito da célula." },
    { icone: MessageCircleQuestion, titulo: "Perguntas no celular", texto: "Reflexão, alternativas e resposta livre. Cada acerto vale pontos." },
    { icone: Radio, titulo: "O líder acompanha ao vivo", texto: "Vê quem está em cada pergunta, envia as respostas e marca os acertos." },
    { icone: Lock, titulo: "Sala fechada da célula", texto: "Cada célula tem a sua sala, com senha. Uma não vê a outra." },
  ];
  return (
    <section className="recursos" aria-label="O que tem no site">
      {itens.map(({ icone: I, titulo, texto }) => (
        <div key={titulo} className="recurso">
          <I size={20} aria-hidden />
          <div>
            <strong>{titulo}</strong>
            <p>{texto}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

function Opcoes({ irEntrar, irCriar }: { irEntrar: () => void; irCriar: () => void }) {
  const padrao = celulaPadrao();
  return (
    <section className="salas-salvas opcoes-inicio surgir" aria-label="Como você quer entrar">
      <ul>
        {padrao && (
          <li>
            <button
              className="sala-salva destaque"
              onClick={() => {
                tocar("toque");
                irParaSala(padrao.token, true);
              }}
            >
              <span className="sala-salva-icone">
                <User size={20} />
              </span>
              <span className="sala-salva-textos">
                <strong>Testar como membro</strong>
                <small>Sala de teste: entre e experimente</small>
              </span>
              <ArrowRight size={18} />
            </button>
          </li>
        )}
        <li>
          <button
            className="sala-salva"
            onClick={() => {
              tocar("toque");
              irEntrar();
            }}
          >
            <span className="sala-salva-icone">
              <Lock size={20} />
            </span>
            <span className="sala-salva-textos">
              <strong>Entrar em sala</strong>
              <small>A sala da sua célula, com nome e senha</small>
            </span>
            <ArrowRight size={18} />
          </button>
        </li>
        {padrao && (
          <li>
            <button
              className="sala-salva"
              onClick={() => {
                tocar("toque");
                irCriar();
              }}
            >
              <span className="sala-salva-icone">
                <Plus size={20} />
              </span>
              <span className="sala-salva-textos">
                <strong>Criar sala</strong>
                <small>Só líderes com senha</small>
              </span>
              <ArrowRight size={18} />
            </button>
          </li>
        )}
      </ul>
    </section>
  );
}

/** "Sou líder" da página inicial: abre o painel da sala de teste, como o botão de dentro da sala. */
function LiderInicio({ aberto, aoFechar }: { aberto: boolean; aoFechar: () => void }) {
  const padrao = celulaPadrao();
  const s = useSenhaLider({
    conferir: async (senha) => {
      const { celula, r } = await conferirNaPadrao(senha);
      if (r.status !== "ok") return r.status;
      if (!celula) return "sem-config";
      A.usarSessao(false);
      Motor.guardarLideranca(celula.id, r.segredos, r.indice);
      irParaSala(celula.token, true);
      return "ok";
    },
    semConfig: "Não consegui carregar a célula agora. Confira a internet e tente de novo.",
    geral: "Essa é a senha geral de líder: ela não abre este painel. Ela serve para criar uma sala temporária em “Criar sala”.",
  });
  const { limpar } = s;

  useEffect(() => {
    if (!aberto) limpar();
  }, [aberto, limpar]);

  if (!padrao) return null;
  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Entrar como líder" tremer={s.tremer}>
      <div className="login-lider">
        <div className="login-icone">
          <LockKeyhole size={28} />
        </div>
        <h2 className="modal-titulo">Área do líder</h2>
        <p className="modal-texto">Digite a senha de líder da sala de teste para abrir o painel dela.</p>
        <CamposSenhaLider
          s={s}
          botao={
            <>
              <KeyRound size={18} /> Entrar no painel
            </>
          }
        />
        <p className="dica pequena">
          Líder de outra sala? Entre na sala da sua célula e toque em <strong>Sou líder</strong> lá dentro. Com a senha
          geral, use <strong>Criar sala</strong>.
        </p>
        <p className="dica pequena">
          <ShieldCheck size={14} /> A senha não fica guardada no site. Espaços e maiúsculas não fazem diferença.
        </p>
      </div>
    </Modal>
  );
}

function Lembrar({ lembrar, setLembrar }: { lembrar: boolean; setLembrar: (v: boolean) => void }) {
  return (
    <label className="caixa-marcar">
      <input type="checkbox" checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} />
      <span>
        <strong>Lembrar neste celular</strong>
        <small>
          {lembrar
            ? "O seu personagem fica salvo neste celular para a próxima vez."
            : "Nada fica salvo: ao fechar o site, este celular esquece a sala. Bom para celular emprestado."}
        </small>
      </span>
    </label>
  );
}

function EntrarNaSala({
  ident,
  setIdent,
  irCriar,
  voltar,
}: {
  ident: IdentidadeSala;
  setIdent: (i: IdentidadeSala) => void;
  irCriar?: () => void;
  voltar: () => void;
}) {
  const [senha, setSenha] = useState("");
  const [lembrar, setLembrar] = useState(true);
  const [estado, setEstado] = useState<"" | "buscando" | "nao-achou" | "sem-conexao" | "expirou">("");
  const pronto = identidadeValida(ident) && senhaSalaValida(senha);

  return (
    <form
      className="cartao entrada-cartao surgir"
      onSubmit={(e) => {
        e.preventDefault();
        if (!pronto || estado === "buscando") return;
        setEstado("buscando");
        void (async () => {
          const id = limparIdentidade(ident);
          const { topico, chave } = await chaveDaSala(id, senha);
          const r = await buscarSala(topico, chave, relays());
          if (r.status === "achou") {
            tocar("ok");
            A.usarSessao(!lembrar);
            irParaSala(r.dados.token, lembrar);
            return;
          }
          tocar("erro");
          vibrar([60, 40, 60]);
          setEstado(r.status);
        })();
      }}
    >
      <h2>
        <Lock size={20} /> Entrar na sala da sua célula
      </h2>
      <p className="dica">Use os dados que o seu líder passou. Cada célula tem a sua sala, fechada com senha.</p>
      <CamposSala ident={ident} setIdent={setIdent} />
      <label className="campo">
        <span>Senha da sala</span>
        <input
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="A senha que o líder passou"
        />
      </label>
      <Lembrar lembrar={lembrar} setLembrar={setLembrar} />
      {estado === "nao-achou" && (
        <p className="erro" role="alert">
          Não encontrei essa sala. Confira se o nome da célula, o setor, a unidade e a senha estão iguais aos que o
          líder passou (o que ele deixou em branco, deixe em branco também).
        </p>
      )}
      {estado === "sem-conexao" && (
        <p className="erro" role="alert">
          Não consegui me conectar agora. Confira a internet e tente de novo.
        </p>
      )}
      {estado === "expirou" && (
        <p className="erro" role="alert">
          Essa sala era temporária e já venceu. Peça ao líder para criar uma nova.
        </p>
      )}
      <button className="botao primario largo" disabled={!pronto || estado === "buscando"}>
        {estado === "buscando" ? (
          <>
            <LoaderCircle className="girar" size={20} /> Procurando a sala…
          </>
        ) : (
          <>
            Entrar <ArrowRight size={18} />
          </>
        )}
      </button>
      {irCriar && (
        <button type="button" className="link" onClick={irCriar}>
          <KeyRound size={15} /> Sou líder: criar a sala da minha célula
        </button>
      )}
      <button type="button" className="link" onClick={voltar}>
        Voltar
      </button>
      <p className="dica pequena centro">Recebeu um link do líder? É só abrir o link: ele já entra na sala certa.</p>
    </form>
  );
}

/** Criar sala: primeiro a senha de líder (só líderes criam salas), depois o nome da célula e a senha da sala. */
function CriarSala({
  ident,
  setIdent,
  aoCriar,
  voltar,
}: {
  ident: IdentidadeSala;
  setIdent: (i: IdentidadeSala) => void;
  aoCriar: (m: Motor) => void;
  voltar: () => void;
}) {
  const [liberado, setLiberado] = useState<{ senha: string; tipo: TipoCriador } | null>(null);
  if (liberado === null) return <PortaoLider aoLiberar={(senha, tipo) => setLiberado({ senha, tipo })} voltar={voltar} />;
  return (
    <FormCriarSala
      ident={ident}
      setIdent={setIdent}
      senhaLider={liberado.senha}
      tipo={liberado.tipo}
      aoCriar={aoCriar}
      voltar={voltar}
    />
  );
}

function PortaoLider({
  aoLiberar,
  voltar,
}: {
  aoLiberar: (senha: string, tipo: TipoCriador) => void;
  voltar: () => void;
}) {
  const tipo = useRef<TipoCriador>("pessoal");
  const s = useSenhaLider({
    conferir: async (senha) => {
      const { r } = await conferirNaPadrao(senha);
      if (r.status === "ok" || r.status === "geral") {
        tipo.current = r.status === "ok" ? "pessoal" : "geral";
        return "ok";
      }
      return r.status;
    },
    aoAcertar: (senha) => aoLiberar(senha, tipo.current),
    semConfig: "Não consegui conferir a senha agora. Confira a internet e tente de novo.",
  });
  return (
    <div key={s.tremer} className={`cartao entrada-cartao ${s.tremer ? "tremer" : "surgir"}`}>
      <h2>
        <LockKeyhole size={20} /> Criar sala: só para líderes
      </h2>
      <p className="dica">
        Só líderes com senha criam sala. Digite a senha de líder que você recebeu para criar a sala da sua célula (com a
        senha geral, a sala dura 3 dias).
      </p>
      <CamposSenhaLider
        s={s}
        rotulo="Senha de líder"
        textoConferindo="Conferindo…"
        botao={
          <>
            Continuar <ArrowRight size={18} />
          </>
        }
      />
      <button type="button" className="link" onClick={voltar}>
        Voltar
      </button>
    </div>
  );
}

function FormCriarSala({
  ident,
  setIdent,
  senhaLider,
  tipo,
  aoCriar,
  voltar,
}: {
  ident: IdentidadeSala;
  setIdent: (i: IdentidadeSala) => void;
  senhaLider: string;
  tipo: TipoCriador;
  aoCriar: (m: Motor) => void;
  voltar: () => void;
}) {
  const [senhaSala, setSenhaSala] = useState("");
  const [senhaPropria, setSenhaPropria] = useState("");
  const [senhaPropria2, setSenhaPropria2] = useState("");
  const [lembrar, setLembrar] = useState(true);
  const [erro, setErro] = useState("");
  const [criando, setCriando] = useState(false);
  const temporaria = tipo === "geral";
  // Toda sala tem a sua própria senha de líder, separada da senha que liberou o "Criar sala":
  // assim uma célula não abre o painel da outra. É ela que se passa para os outros líderes da sala.
  const igualAutorizacao = !!senhaPropria && normalizarSenha(senhaPropria) === normalizarSenha(senhaLider);
  const propriaOk = normalizarSenha(senhaPropria).length >= 8 && senhaPropria === senhaPropria2 && !igualAutorizacao;
  const diferentes = !senhaSala || !senhaPropria || normalizarSenha(senhaSala) !== normalizarSenha(senhaPropria);
  const pronto = identidadeValida(ident) && senhaSalaValida(senhaSala) && diferentes && propriaOk;

  return (
    <form
      className="cartao entrada-cartao surgir"
      onSubmit={(e) => {
        e.preventDefault();
        if (!pronto || criando) return;
        setCriando(true);
        setErro("");
        void (async () => {
          try {
            const id = limparIdentidade(ident);
            const { topico, chave } = await chaveDaSala(id, senhaSala);
            const r = await buscarSala(topico, chave, relays());
            if (r.status === "achou") {
              setErro("Já existe uma sala com esse nome e essa senha. Entre nela, ou escolha outra senha para criar uma nova.");
              setCriando(false);
              return;
            }
            if (r.status === "sem-conexao") {
              setErro("Não consegui me conectar agora. Confira a internet e tente de novo.");
              setCriando(false);
              return;
            }
            const expiraEm = temporaria ? Date.now() + DURACAO_TEMPORARIA : undefined;
            const g = await criarGenese(id.celula, [senhaPropria], "lider", async (celula) => ({
              sala: {
                ...id,
                topico,
                env: await selarSala(chave, topico, { ...id, token: celula.token, criadoEm: Date.now(), ...(expiraEm ? { expiraEm } : {}) }),
              },
              ...(expiraEm ? { expiraEm, temporaria: true } : {}),
            }));
            A.usarSessao(!lembrar);
            A.gravar("celula", g.celula.token);
            history.replaceState(null, "", `${window.location.pathname}${window.location.search}#c=${g.celula.token}`);
            const motor = await Motor.abrir(g.celula, relays());
            await motor.assumirLideranca(g.segredos, g.docs);
            motor.definirSala(motor.sala(), senhaSala);
            motor.conectar();
            tocar("conquista");
            aoCriar(motor);
          } catch {
            setErro("Não deu para criar a sala agora. Tente de novo.");
            setCriando(false);
          }
        })();
      }}
    >
      <h2>
        <Plus size={20} /> Criar a sala da célula
      </h2>
      <p className="ok-linha">
        <Check size={16} /> {temporaria ? "Senha geral conferida" : "Senha de líder conferida"}
      </p>
      {temporaria && (
        <p className="aviso-temporaria-texto">
          <Hourglass size={16} />
          <span>
            Com a senha geral, a sala é <strong>temporária</strong>: fica disponível por 3 dias e depois some sozinha.
          </span>
        </p>
      )}
      <p className="dica">
        Preencha o nome da célula e a senha da sala. Só entra quem souber esses dados, e cada célula fica separada das
        outras.
      </p>
      <CamposSala ident={ident} setIdent={setIdent} foco />
      <label className="campo">
        <span>Senha da sala (para os membros entrarem, mínimo {MIN_SENHA_SALA} caracteres)</span>
        <input
          value={senhaSala}
          onChange={(e) => setSenhaSala(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Você vai passar para os membros"
        />
      </label>
      <label className="campo">
        <span>Senha de líder desta sala (mínimo 8 caracteres)</span>
        <input
          type="password"
          value={senhaPropria}
          onChange={(e) => setSenhaPropria(e.target.value)}
          autoComplete="new-password"
          placeholder="Abre o painel desta sala"
        />
      </label>
      <label className="campo">
        <span>Repita a senha de líder desta sala</span>
        <input
          type="password"
          value={senhaPropria2}
          onChange={(e) => setSenhaPropria2(e.target.value)}
          autoComplete="new-password"
        />
      </label>
      {igualAutorizacao && (
        <p className="erro">
          {temporaria
            ? "Use uma senha diferente da senha geral: muita gente sabe a geral."
            : "Escolha uma senha de líder só desta sala, diferente da senha que liberou o “Criar sala”."}
        </p>
      )}
      {!!senhaPropria2 && senhaPropria !== senhaPropria2 && <p className="erro">As duas senhas de líder não estão iguais.</p>}
      {!diferentes && <p className="erro">A senha da sala (dos membros) precisa ser diferente da senha de líder.</p>}
      <Lembrar lembrar={lembrar} setLembrar={setLembrar} />
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
      <p className="dica pequena">
        <ShieldCheck size={14} /> O painel desta sala abre só com a senha de líder desta sala. Depois dá para cadastrar
        outras senhas de líder em Ajustes.
      </p>
      <button className="botao primario largo" disabled={!pronto || criando}>
        {criando ? (
          <>
            <LoaderCircle className="girar" size={20} /> Criando a sala…
          </>
        ) : (
          "Criar sala"
        )}
      </button>
      <button type="button" className="link" onClick={voltar}>
        Voltar
      </button>
    </form>
  );
}
