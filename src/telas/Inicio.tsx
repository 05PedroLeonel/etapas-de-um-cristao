// Início (sem sala aberta): entrar como membro (célula padrão), entrar numa sala fechada (nome + senha)
// ou criar a sala de uma célula. Só líderes criam salas: antes do formulário vem a senha de líder.
// "Sou líder", no alto, abre o painel da célula padrão, como antes.
import {
  ArrowRight,
  Check,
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
  Users,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import * as A from "../lib/armazenamento";
import { abrirToken, criarGenese, normalizarSenha, type Celula } from "../lib/celula";
import { conferirLider, type ResultadoLider } from "../lib/lideres";
import { Motor } from "../lib/motor";
import {
  buscarSala,
  chaveDaSala,
  detalheDaSala,
  esquecerSala,
  identidadeValida,
  lembrarSala,
  limparIdentidade,
  MIN_SENHA_SALA,
  salasSalvas,
  selarSala,
  senhaSalaValida,
  type IdentidadeSala,
  type SalaSalva,
} from "../lib/sala";
import { CamposSala } from "../ui/camposSala";
import { Confirmar, Modal } from "../ui/comum";
import { tocar, vibrar } from "../ui/efeitos";
import { Marca } from "../ui/marca";
import { celulaPadrao, irParaSala, relays } from "../ui/navegacao";
import { CamposSenhaLider, useSenhaLider } from "../ui/senhaLider";
import { Titulo } from "./Entrada";
import { Sobre } from "./Sobre";

const VAZIA: IdentidadeSala = { celula: "", setor: "", unidade: "" };

/** Confere a senha nos cofres da célula padrão (as senhas de líder do "Sou líder"). Não grava nada. */
async function conferirNaPadrao(senha: string): Promise<{ celula: Celula | null; r: ResultadoLider }> {
  const padrao = celulaPadrao();
  if (!padrao) return { celula: null, r: { status: "sem-config" } };
  const celula = await abrirToken(padrao.token);
  return { celula, r: await conferirLider(celula, senha, relays(), document.baseURI) };
}

export function Inicio({ aoCriar }: { aoCriar: (m: Motor) => void }) {
  const padrao = celulaPadrao();
  const [tela, setTela] = useState<"menu" | "entrar" | "criar">("menu");
  const [ident, setIdent] = useState<IdentidadeSala>(VAZIA);
  const [lista, setLista] = useState<SalaSalva[]>(() => salasSalvas());
  const [esquecer, setEsquecer] = useState<SalaSalva | null>(null);
  const [sobre, setSobre] = useState(false);
  const [lider, setLider] = useState(false);

  return (
    <div className="entrada">
      <header className="entrada-topo">
        <Marca />
        {padrao && (
          <button className="botao contorno pequeno" onClick={() => setLider(true)}>
            <KeyRound size={16} /> Sou líder
          </button>
        )}
      </header>
      <main className="entrada-conteudo">
        {tela === "menu" && <Titulo />}
        {tela === "menu" && lista.length > 0 && (
          <section className="salas-salvas surgir" aria-label="Suas salas neste celular">
            <h2 className="mini-titulo">Suas salas neste celular</h2>
            <ul>
              {lista.map((s) => (
                <li key={s.id}>
                  <button
                    className="sala-salva destaque"
                    onClick={() => {
                      tocar("toque");
                      irParaSala(s.token, true);
                    }}
                  >
                    <span className="sala-salva-icone">
                      <Users size={20} />
                    </span>
                    <span className="sala-salva-textos">
                      <strong>{s.nome}</strong>
                      <small>{s.detalhe || "Toque para abrir"}</small>
                    </span>
                    <ArrowRight size={18} />
                  </button>
                  <button className="botao-icone mini" aria-label={`Esquecer a sala ${s.nome}`} onClick={() => setEsquecer(s)}>
                    <X size={16} />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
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
      <Confirmar
        aberto={!!esquecer}
        titulo="Esquecer esta sala?"
        texto={
          <p>
            <strong>{esquecer?.nome}</strong> sai da lista e o seu personagem dela é apagado deste celular. Para voltar,
            entre de novo com o nome e a senha da sala.
          </p>
        }
        confirmar="Esquecer"
        perigo
        aoConfirmar={() => {
          if (esquecer) esquecerSala(esquecer.id);
          setLista(salasSalvas());
          setEsquecer(null);
        }}
        aoCancelar={() => setEsquecer(null)}
      />
      <LiderInicio aberto={lider} aoFechar={() => setLider(false)} />
      <Sobre aberto={sobre} aoFechar={() => setSobre(false)} />
    </div>
  );
}

function Recursos() {
  const itens = [
    { icone: Route, titulo: "O caminho em 6 etapas", texto: "Conhecendo, Aprendendo, Sendo formado, Servindo, Liderando e Multiplicando." },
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
                <strong>Entrar como membro</strong>
                <small>{padrao.nome}</small>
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
              <small>Sala fechada de outra célula</small>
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
                <small>Só para líderes</small>
              </span>
              <ArrowRight size={18} />
            </button>
          </li>
        )}
      </ul>
    </section>
  );
}

/** "Sou líder" da página inicial: abre o painel da célula padrão, como o botão de dentro da sala. */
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
        <p className="modal-texto">Digite a sua senha de líder para abrir o painel da {padrao.nome}.</p>
        <CamposSenhaLider
          s={s}
          botao={
            <>
              <KeyRound size={18} /> Entrar no painel
            </>
          }
        />
        <p className="dica pequena">
          Líder de outra sala? Entre na sala da sua célula e toque em <strong>Sou líder</strong> lá dentro.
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
            ? "A sala e o seu personagem ficam salvos aqui para a próxima vez."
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
  const [estado, setEstado] = useState<"" | "buscando" | "nao-achou" | "sem-conexao">("");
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
            const cel = await abrirToken(r.dados.token);
            lembrarSala({ id: cel.id, token: cel.token, nome: r.dados.celula || id.celula, detalhe: detalheDaSala(r.dados) });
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
  const [senhaLider, setSenhaLider] = useState<string | null>(null);
  if (senhaLider === null) return <PortaoLider aoLiberar={setSenhaLider} voltar={voltar} />;
  return <FormCriarSala ident={ident} setIdent={setIdent} senhaLider={senhaLider} aoCriar={aoCriar} voltar={voltar} />;
}

function PortaoLider({ aoLiberar, voltar }: { aoLiberar: (senha: string) => void; voltar: () => void }) {
  const s = useSenhaLider({
    conferir: async (senha) => (await conferirNaPadrao(senha)).r.status,
    aoAcertar: aoLiberar,
    semConfig: "Não consegui conferir a senha agora. Confira a internet e tente de novo.",
  });
  return (
    <div key={s.tremer} className={`cartao entrada-cartao ${s.tremer ? "tremer" : "surgir"}`}>
      <h2>
        <LockKeyhole size={20} /> Criar sala: só para líderes
      </h2>
      <p className="dica">
        Só líderes podem criar sala. Para continuar, digite a sua senha de líder (a mesma do botão <strong>Sou líder</strong>).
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
  aoCriar,
  voltar,
}: {
  ident: IdentidadeSala;
  setIdent: (i: IdentidadeSala) => void;
  senhaLider: string;
  aoCriar: (m: Motor) => void;
  voltar: () => void;
}) {
  const [senhaSala, setSenhaSala] = useState("");
  const [lembrar, setLembrar] = useState(true);
  const [erro, setErro] = useState("");
  const [criando, setCriando] = useState(false);
  const diferentes = !senhaSala || normalizarSenha(senhaSala) !== normalizarSenha(senhaLider);
  const pronto = identidadeValida(ident) && senhaSalaValida(senhaSala) && diferentes;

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
            const g = await criarGenese(id.celula, [senhaLider], "lider", async (celula) => ({
              sala: { ...id, topico, env: await selarSala(chave, topico, { ...id, token: celula.token, criadoEm: Date.now() }) },
            }));
            A.usarSessao(!lembrar);
            A.gravar("celula", g.celula.token);
            lembrarSala({ id: g.celula.id, token: g.celula.token, nome: id.celula, detalhe: detalheDaSala(id) });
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
        <Check size={16} /> Senha de líder conferida
      </p>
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
      {!diferentes && <p className="erro">A senha da sala precisa ser diferente da sua senha de líder.</p>}
      <Lembrar lembrar={lembrar} setLembrar={setLembrar} />
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
      <p className="dica pequena">
        <ShieldCheck size={14} /> O painel desta sala abre com a mesma senha de líder que você acabou de usar. Depois dá
        para cadastrar outras senhas de líder em Ajustes.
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
