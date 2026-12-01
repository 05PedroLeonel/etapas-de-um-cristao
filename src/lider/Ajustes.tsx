// Ajustes: link e QR da célula, nome, valores de XP, senha, remover jogador, zerar e backup.
import qrcode from "qrcode-generator";
import {
  Copy,
  DatabaseBackup,
  Download,
  KeyRound,
  Link2,
  LogOut,
  RotateCcw,
  Share2,
  Upload,
  UserMinus,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import * as Acoes from "../lib/acoes";
import { XP_PADRAO, type ConfigXp } from "../lib/xp";
import type { Zeramentos } from "../lib/visao";
import { Avatar, Confirmar, useAvisar } from "../ui/comum";
import { useConfigXp, useMembros, useMotor, useNomeCelula } from "../ui/contexto";
import { tocar } from "../ui/efeitos";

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
    <svg className="qrcode" viewBox={`0 0 ${caminho.n} ${caminho.n}`} role="img" aria-label="QR Code do link da célula">
      <rect width={caminho.n} height={caminho.n} fill="#fff" />
      <path d={caminho.d} fill="#141A2E" />
    </svg>
  );
}

const CAMPOS_XP: Array<[keyof ConfigXp, string]> = [
  ["inicio", "Criar jogador e votar na 1ª etapa"],
  ["refletiu", "Marcar \"Refleti sobre isso\""],
  ["resposta", "Bônus por resposta escrita"],
  ["respostaMin", "Mínimo de caracteres para o bônus"],
  ["missao", "Concluir uma missão"],
  ["termSim", "Termômetro: Sim (mais de 80%)"],
  ["termMetade", "Termômetro: Metade"],
  ["termMenos", "Termômetro: Menos que a metade"],
  ["leu", "Ler a resposta do líder"],
  ["dia", "Sequência diária (por dia)"],
  ["semanaMax", "Máximo de XP diário por semana"],
  ["seq7", "Bônus de 7 dias seguidos"],
  ["avanco", "Avanço aprovado"],
  ["bonusMin", "Bônus do líder: mínimo"],
  ["bonusMax", "Bônus do líder: máximo"],
  ["termDias", "Dias para refazer o termômetro"],
];

export function Ajustes({ pedirSaida }: { pedirSaida: () => void }) {
  const m = useMotor();
  const avisar = useAvisar();
  const nome = useNomeCelula();
  const cfgXp = useConfigXp();
  const membros = useMembros();
  const link = linkDaCelula(m.celula.token);
  const [nomeCelula, setNomeCelula] = useState(nome);
  const [xp, setXp] = useState<ConfigXp>(cfgXp);
  const [senha, setSenha] = useState("");
  const [senha2, setSenha2] = useState("");
  const [salvandoSenha, setSalvandoSenha] = useState(false);
  const [remover, setRemover] = useState<string | null>(null);
  const [zerar, setZerar] = useState<Array<keyof Zeramentos> | null>(null);
  const [confirmarZerar, setConfirmarZerar] = useState(false);
  const arquivo = useRef<HTMLInputElement>(null);
  const alvoRemover = membros.find((x) => x.pid === remover);

  const copiar = () =>
    void navigator.clipboard?.writeText(link).then(() => avisar({ texto: "Link copiado!", tipo: "ok" }));
  const compartilhar = () => {
    if (navigator.share) void navigator.share({ title: "Etapas de um Cristão", text: "Entre na jornada da nossa célula:", url: link }).catch(() => {});
    else copiar();
  };

  return (
    <div className="ajustes">
      <section className="cartao-claro">
        <h3 className="secao-titulo escuro">
          <Link2 size={18} /> Link da célula
        </h3>
        <p className="dica escuro">
          Só entra quem tem este link. Ele não aparece em buscadores. Compartilhe no grupo da célula ou mostre o QR na
          reunião.
        </p>
        <div className="link-celula">
          <QrCode texto={link} />
          <div>
            <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Link da célula" />
            <div className="linha-botoes">
              <button className="botao primario pequeno" onClick={compartilhar}>
                <Share2 size={16} /> Compartilhar
              </button>
              <button className="botao secundario pequeno" onClick={copiar}>
                <Copy size={16} /> Copiar
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="cartao-claro">
        <h3 className="secao-titulo escuro">Nome da célula</h3>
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

      <section className="cartao-claro">
        <h3 className="secao-titulo escuro">Valores de XP</h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            Acoes.salvarConfigXp(m, xp);
            tocar("ok");
            avisar({ texto: "Valores de XP salvos. Valem para as próximas ações.", tipo: "ok" });
          }}
        >
          <div className="grade-xp">
            {CAMPOS_XP.map(([k, rotulo]) => (
              <label key={k} className="campo">
                <span>{rotulo}</span>
                <input
                  type="number"
                  min={0}
                  max={10000}
                  value={xp[k]}
                  onChange={(e) => setXp({ ...xp, [k]: Math.max(0, Number(e.target.value) || 0) })}
                />
              </label>
            ))}
          </div>
          <div className="linha-botoes">
            <button type="button" className="botao secundario pequeno" onClick={() => setXp(XP_PADRAO)}>
              <RotateCcw size={16} /> Valores padrão
            </button>
            <button className="botao primario pequeno">Salvar valores</button>
          </div>
        </form>
      </section>

      <section className="cartao-claro">
        <h3 className="secao-titulo escuro">
          <KeyRound size={18} /> Trocar a senha de líder
        </h3>
        <p className="dica escuro">
          Vale para quem entrar como líder daqui para a frente. Use uma senha forte (frase longa, números e símbolos). Quem já
          está logado continua logado.
        </p>
        <form
          className="form-senha"
          onSubmit={(e) => {
            e.preventDefault();
            if (senha.length < 8 || senha !== senha2) return;
            setSalvandoSenha(true);
            void m.trocarSenha(senha).then(() => {
              setSalvandoSenha(false);
              setSenha("");
              setSenha2("");
              tocar("ok");
              avisar({ texto: "Senha de líder trocada.", tipo: "ok" });
            });
          }}
        >
          <label className="campo">
            <span>Nova senha (mínimo 8 caracteres)</span>
            <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="new-password" />
          </label>
          <label className="campo">
            <span>Repita a nova senha</span>
            <input type="password" value={senha2} onChange={(e) => setSenha2(e.target.value)} autoComplete="new-password" />
          </label>
          {senha2 && senha !== senha2 && <p className="erro">As senhas não conferem.</p>}
          <button className="botao primario pequeno" disabled={senha.length < 8 || senha !== senha2 || salvandoSenha}>
            {salvandoSenha ? "Trocando…" : "Trocar senha"}
          </button>
        </form>
      </section>

      <section className="cartao-claro">
        <h3 className="secao-titulo escuro">
          <UserMinus size={18} /> Remover jogador
        </h3>
        {membros.length === 0 ? (
          <p className="dica escuro">Nenhum jogador ainda.</p>
        ) : (
          <ul className="lista-remover">
            {membros.map((x) => (
              <li key={x.pid}>
                <Avatar nome={x.nome} cor={x.cor} tamanho={32} />
                <span>{x.nome}</span>
                <button className="botao secundario pequeno perigo-texto" onClick={() => setRemover(x.pid)}>
                  Remover
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="cartao-claro">
        <h3 className="secao-titulo escuro">
          <RotateCcw size={18} /> Zerar
        </h3>
        <p className="dica escuro">Para começar um novo ciclo. Não dá para desfazer.</p>
        <div className="linha-botoes quebra">
          <button className="botao secundario pequeno perigo-texto" onClick={() => setZerar(["votos"])}>
            Zerar votos
          </button>
          <button className="botao secundario pequeno perigo-texto" onClick={() => setZerar(["respostas"])}>
            Zerar respostas
          </button>
          <button className="botao secundario pequeno perigo-texto" onClick={() => setZerar(["xp"])}>
            Zerar XP
          </button>
          <button className="botao perigo pequeno" onClick={() => setZerar(["votos", "respostas", "xp"])}>
            Zerar tudo
          </button>
        </div>
      </section>

      <section className="cartao-claro">
        <h3 className="secao-titulo escuro">
          <DatabaseBackup size={18} /> Backup
        </h3>
        <p className="dica escuro">
          Os relays são gratuitos e sem garantia. Baixe um backup de vez em quando: o arquivo vem criptografado e só abre
          com o link da célula.
        </p>
        <div className="linha-botoes">
          <button
            className="botao secundario pequeno"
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
          <button className="botao secundario pequeno" onClick={() => arquivo.current?.click()}>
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

      <button className="botao secundario largo" onClick={pedirSaida}>
        <LogOut size={18} /> Sair do modo líder
      </button>

      <Confirmar
        aberto={!!remover}
        titulo="Remover jogador?"
        texto={
          <p>
            <strong>{alvoRemover?.nome}</strong> sai do mapa e as respostas dele deixam de aparecer para todos. Não dá para
            desfazer.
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
            Isso vai zerar <strong>{zerar?.join(", ")}</strong> de todos os membros da célula.
          </p>
        }
        confirmar="Continuar"
        perigo
        aoConfirmar={() => setConfirmarZerar(true)}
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
