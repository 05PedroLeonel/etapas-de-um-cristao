// Início (sem sala aberta): salas salvas neste celular, entrar na sala da célula (nome + senha)
// ou, para líderes, criar a sala da célula. Cada sala é fechada e separada das outras.
import { ArrowRight, KeyRound, LoaderCircle, Lock, Plus, ShieldCheck, User, Users, X } from "lucide-react";
import { useState } from "react";
import * as A from "../lib/armazenamento";
import { abrirToken, criarGenese, normalizarSenha } from "../lib/celula";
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
import { CELULA_PADRAO } from "../lib/padrao";
import { CamposSala } from "../ui/camposSala";
import { Confirmar } from "../ui/comum";
import { tocar, vibrar } from "../ui/efeitos";
import { Faixas, Marca } from "../ui/marca";
import { irParaSala, relays } from "../ui/navegacao";
import { Titulo } from "./Entrada";
import { Sobre } from "./Sobre";

const VAZIA: IdentidadeSala = { celula: "", setor: "", unidade: "" };

export function Inicio({ aoCriar }: { aoCriar: (m: Motor) => void }) {
  const [tela, setTela] = useState<"menu" | "entrar" | "criar">("menu");
  const [ident, setIdent] = useState<IdentidadeSala>(VAZIA);
  const [lista, setLista] = useState<SalaSalva[]>(() => salasSalvas());
  const [esquecer, setEsquecer] = useState<SalaSalva | null>(null);
  const [sobre, setSobre] = useState(false);

  return (
    <div className="entrada">
      <Faixas />
      <header className="entrada-topo">
        <Marca />
      </header>
      <main className="entrada-conteudo">
        <Titulo />
        {tela === "menu" ? (
          <Opcoes irEntrar={() => setTela("entrar")} irCriar={() => setTela("criar")} />
        ) : tela === "entrar" ? (
          <EntrarNaSala
            ident={ident}
            setIdent={setIdent}
            voltar={() => setTela("menu")}
            irCriar={() => {
              tocar("toque");
              setTela("criar");
            }}
          />
        ) : (
          <CriarSala ident={ident} setIdent={setIdent} aoCriar={aoCriar} voltar={() => setTela("menu")} />
        )}
        {tela === "menu" && lista.length > 0 && (
          <section className="salas-salvas surgir" aria-label="Salas salvas neste celular">
            <h2 className="mini-titulo">Salas salvas neste celular</h2>
            <ul>
              {lista.map((s) => (
                <li key={s.id}>
                  <button
                    className="sala-salva"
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
                      {s.detalhe && <small>{s.detalhe}</small>}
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
      </main>
      <footer className="entrada-rodape">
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
      <Sobre aberto={sobre} aoFechar={() => setSobre(false)} />
    </div>
  );
}

function Opcoes({ irEntrar, irCriar }: { irEntrar: () => void; irCriar: () => void }) {
  const padrao = CELULA_PADRAO;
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
              <small>Para líderes: sala nova e fechada</small>
            </span>
            <ArrowRight size={18} />
          </button>
        </li>
      </ul>
    </section>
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
  irCriar: () => void;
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
      <button type="button" className="link" onClick={irCriar}>
        <KeyRound size={15} /> Sou líder: criar a sala da minha célula
      </button>
      <button type="button" className="link" onClick={voltar}>
        Voltar
      </button>
      <p className="dica pequena centro">Recebeu um link do líder? É só abrir o link: ele já entra na sala certa.</p>
    </form>
  );
}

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
  const [senhaSala, setSenhaSala] = useState("");
  const [senhaLider, setSenhaLider] = useState("");
  const [senhaLider2, setSenhaLider2] = useState("");
  const [lembrar, setLembrar] = useState(true);
  const [erro, setErro] = useState("");
  const [criando, setCriando] = useState(false);
  const liderOk = normalizarSenha(senhaLider).length >= 8;
  const iguais = senhaLider === senhaLider2;
  const diferentes = !senhaSala || normalizarSenha(senhaSala) !== normalizarSenha(senhaLider);
  const pronto = identidadeValida(ident) && senhaSalaValida(senhaSala) && liderOk && iguais && diferentes;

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
      <p className="dica">
        A sala é fechada: só entra quem souber o nome e a senha. Cada célula fica separada e não se mistura com as outras.
      </p>
      <CamposSala ident={ident} setIdent={setIdent} foco />
      <label className="campo">
        <span>Senha da sala (para todos entrarem, mínimo {MIN_SENHA_SALA} caracteres)</span>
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
        <span>Senha de líder (só para quem conduz, mínimo 8 caracteres)</span>
        <input type="password" value={senhaLider} onChange={(e) => setSenhaLider(e.target.value)} autoComplete="new-password" />
      </label>
      <label className="campo">
        <span>Repita a senha de líder</span>
        <input type="password" value={senhaLider2} onChange={(e) => setSenhaLider2(e.target.value)} autoComplete="new-password" />
      </label>
      {senhaLider2 && !iguais && <p className="erro">As senhas de líder não conferem.</p>}
      {!diferentes && <p className="erro">A senha de líder precisa ser diferente da senha da sala.</p>}
      <Lembrar lembrar={lembrar} setLembrar={setLembrar} />
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
      <p className="dica pequena">
        <ShieldCheck size={14} /> As senhas não ficam no site: a da sala tranca o caminho até ela e a de líder tranca as
        chaves do painel. Depois dá para cadastrar outras senhas de líder em Ajustes.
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
