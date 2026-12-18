// Motor de sincronização da célula.
//
// Não existe servidor. Cada aparelho guarda o que é seu e o que já viu, e troca documentos
// cifrados pelos relays. A versão mais recente de cada documento fica "retida" nos relays,
// funcionando como caixa postal: quem abre o app depois recebe tudo na hora.
// Se um relay perder as mensagens retidas, qualquer aparelho que tenha uma cópia reenvia
// sozinho (anti-entropia). Documentos usam "último que escreveu vence" por chave, então
// todos convergem para o mesmo estado.
import { b64u, deB64u, deUtf8, utf8 } from "./b64.ts";
import * as A from "./armazenamento.ts";
import {
  abrirAlgumCofre,
  abrirAlgumCofreGeral,
  chaveDaCelula,
  type CacheCofres,
  cofresDe,
  cofresGeraisDe,
  fecharCofre,
  fecharCofreGeral,
  pidDe,
  salDosCofres,
  type Celula,
  type ChavesPublicasLider,
  type SegredosLider,
} from "./celula.ts";
import * as C from "./crypto.ts";
import { agora, atrasado, docValido, mesclar, revisao, valor, type Doc } from "./doc.ts";
import {
  abrirEnvelope,
  envelopeValido,
  LIMITE_ENVELOPE,
  selar,
  verificarEnvelope,
  type Envelope,
} from "./envelope.ts";
import { Relay, RELAYS_PADRAO } from "./relay.ts";
import { salaCfgValida, type SalaCfg } from "./sala.ts";
import { classificar, TIPOS_JOGADOR, TIPOS_LIDER, topicos, type Classificado, type Topicos } from "./topicos.ts";

export type Papel = "jogador" | "lider";

export interface Identidade {
  pid: string;
  sigPriv: JsonWebKey;
  sigPub: JsonWebKey;
  dhPriv: JsonWebKey;
  dhPub: JsonWebKey;
  criadoEm: number;
}

export interface PerfilBase {
  nome: string;
  cor: string;
  sigPub: JsonWebKey;
  dhPub: JsonWebKey;
  criadoEm: number;
}

export interface Presenca {
  t: number;
  papel: "j" | "l";
}

export type EventoMotor =
  | { tipo: "doc"; topico: string; c: Classificado; novas: string[]; remoto: boolean }
  | { tipo: "erro"; mensagem: string }
  | { tipo: "removido" };

interface Bruto {
  env: Envelope;
  rev: number;
}

export interface DocsMembro {
  perfil?: Doc;
  priv?: Doc;
  resp: Map<string, Doc>;
  lider?: Doc;
  lresp: Map<string, Doc>;
}

const LIMITE_RECEBIDO = 200_000;
const ONLINE_MS = 40_000;
/** Em sala grande o aviso vai a cada 30 s (num relay por vez): quem está online demora um pouco mais para "sair". */
const ONLINE_MS_SALA_GRANDE = 75_000;
/** Até quantas pessoas na sala todo mundo vê quem está online (acima disso, só os líderes). */
const PRESENCA_PARA_TODOS_ATE = 40;

export class Motor {
  readonly celula: Celula;
  readonly t: Topicos;
  readonly dispositivo: string;
  papel: Papel | null = null;
  eu: Identidade | null = null;
  lider: SegredosLider | null = null;
  readonly docs = new Map<string, Doc>();
  readonly online = new Map<string, Presenca>();
  conexao = { conectados: 0, total: 0 };
  /** muda a cada atualização (inclui presença) */
  versao = 0;
  /** muda só quando algum documento muda */
  versaoDocs = 0;
  private presencaTodos = true;
  private salaGrande = false;
  private rodadaPresenca = 0;

  private readonly chaveCel: CryptoKey;
  private readonly urls: string[];
  private readonly arm: string;
  private brutos = new Map<string, Bruto>();
  private relay: Relay | null = null;
  private vistos: Set<string>[] = [];
  private sujos: Set<string>[] = [];
  private bloqueados = new Set<string>();
  private pendentes = new Map<string, Array<{ env: Envelope; idx: number }>>();
  private filas = new Map<string, Promise<void>>();
  private timersPub = new Map<string, ReturnType<typeof setTimeout>>();
  private timersReenvio = new Map<string, ReturnType<typeof setTimeout>>();
  private timersAusentes: Array<ReturnType<typeof setTimeout> | undefined> = [];
  private cacheChaves = new Map<string, Promise<CryptoKey | null>>();
  private ouvintes = new Set<() => void>();
  private ouvintesEventos = new Set<(e: EventoMotor) => void>();
  private timerNotificar: ReturnType<typeof setTimeout> | null = null;
  private ultimaNotificacao = 0;
  private timerPresenca: ReturnType<typeof setInterval> | null = null;
  private timerVarredura: ReturnType<typeof setInterval> | null = null;
  private timerProprios: ReturnType<typeof setTimeout> | null = null;
  private timerBrutos: ReturnType<typeof setTimeout> | null = null;
  private cargaSaida: string | null = null;
  private avisouRemocao = false;
  private fechado = false;

  private constructor(celula: Celula, chaveCel: CryptoKey, urls: string[]) {
    this.celula = celula;
    this.chaveCel = chaveCel;
    this.urls = urls;
    this.t = topicos(celula.base);
    this.arm = `c.${celula.id}`;
    let disp = A.ler<string>("dispositivo");
    if (!disp || !/^[A-Za-z0-9_-]{6,20}$/.test(disp)) {
      disp = C.idAleatorio(6);
      A.gravar("dispositivo", disp);
    }
    this.dispositivo = disp;
  }

  static async abrir(celula: Celula, urls: string[] = RELAYS_PADRAO): Promise<Motor> {
    const m = new Motor(celula, await chaveDaCelula(celula), urls);
    await m.carregar();
    return m;
  }

  // ------------------------------------------------------------------ assinaturas de mudança

  assinar = (fn: () => void): (() => void) => {
    this.ouvintes.add(fn);
    return () => this.ouvintes.delete(fn);
  };

  aoEvento(fn: (e: EventoMotor) => void): () => void {
    this.ouvintesEventos.add(fn);
    return () => this.ouvintesEventos.delete(fn);
  }

  private emitir(e: EventoMotor) {
    for (const f of this.ouvintesEventos) {
      try {
        f(e);
      } catch (err) {
        console.warn(err);
      }
    }
  }

  /**
   * Avisa a tela que algo mudou. Mudanças soltas aparecem em ~30 ms; quando chega muita coisa junta
   * (200 pessoas andando pela etapa ao mesmo tempo), a tela redesenha no máximo ~5 vezes por segundo.
   */
  private notificar() {
    if (this.timerNotificar) return;
    const espera = Math.max(30, 200 - (Date.now() - this.ultimaNotificacao));
    this.timerNotificar = setTimeout(() => {
      this.timerNotificar = null;
      this.ultimaNotificacao = Date.now();
      this.ajustarPresenca();
      this.versao++;
      for (const f of this.ouvintes) f();
    }, espera);
  }

  // ------------------------------------------------------------------ carregar / persistir

  private async carregar() {
    this.eu = A.ler<Identidade>(`${this.arm}.eu`) ?? null;
    this.lider = A.ler<SegredosLider>(`${this.arm}.lider`) ?? null;
    const modo = A.ler<Papel | null>(`${this.arm}.modo`);
    if (modo === "lider" && this.lider) this.papel = "lider";
    else if (this.eu) this.papel = "jogador";
    else this.papel = null;

    const proprios = A.ler<Record<string, Doc>>(`${this.arm}.proprios`) ?? {};
    for (const [t, d] of Object.entries(proprios)) {
      if (classificar(this.celula.base, t) && docValido(d)) this.docs.set(t, d);
    }
    const brutos = A.ler<Record<string, Bruto>>(`${this.arm}.brutos`) ?? {};
    for (const [t, b] of Object.entries(brutos)) {
      const c = classificar(this.celula.base, t);
      if (c && b && envelopeValido(b.env)) this.enfileirar(t, () => this.processar(t, c, b.env, -1));
    }
    await this.aguardarFilas();
    void this.prepararSaida();
  }

  private async aguardarFilas() {
    for (let i = 0; i < 20 && this.filas.size; i++) await Promise.all([...this.filas.values()]);
  }

  private persistirProprios() {
    if (this.timerProprios) return;
    this.timerProprios = setTimeout(() => {
      this.timerProprios = null;
      this.salvarProprios();
    }, 250);
  }

  private salvarProprios() {
    const out: Record<string, Doc> = {};
    for (const [t, d] of this.docs) {
      const c = classificar(this.celula.base, t);
      if (c && this.souEscritor(c)) out[t] = d;
    }
    A.gravar(`${this.arm}.proprios`, out);
  }

  private persistirBrutos() {
    if (this.timerBrutos) return;
    this.timerBrutos = setTimeout(() => {
      this.timerBrutos = null;
      this.salvarBrutos();
    }, 1200);
  }

  private salvarBrutos() {
    const out: Record<string, Bruto> = {};
    for (const [t, b] of this.brutos) {
      const c = classificar(this.celula.base, t);
      if (c && this.interessa(c)) out[t] = b;
    }
    if (!A.gravar(`${this.arm}.brutos`, out)) {
      // Sem espaço: guarda pelo menos o essencial.
      const essencial: Record<string, Bruto> = {};
      for (const t of [this.t.cfg, this.t.cont, this.t.aprov]) {
        const b = this.brutos.get(t);
        if (b) essencial[t] = b;
      }
      A.gravar(`${this.arm}.brutos`, essencial);
    }
  }

  /** Grava tudo já (antes de a página sumir). */
  salvarAgora(): void {
    if (this.timerProprios) clearTimeout(this.timerProprios);
    if (this.timerBrutos) clearTimeout(this.timerBrutos);
    this.timerProprios = this.timerBrutos = null;
    this.salvarProprios();
    this.salvarBrutos();
  }

  // ------------------------------------------------------------------ conexão

  conectar(): void {
    if (this.relay || this.fechado) return;
    this.vistos = this.urls.map(() => new Set());
    this.sujos = this.urls.map(() => new Set());
    this.relay = new Relay(this.urls, {
      mensagem: (t, carga, idx) => this.receber(t, carga, idx),
      status: (conectados, total) => {
        this.conexao = { conectados, total };
        this.notificar();
      },
      conectou: (idx) => this.aoConectar(idx),
    });
    this.relay.inscrever(this.inscricoes());
    this.conexao = { conectados: 0, total: this.urls.length };
    this.timerPresenca = setInterval(() => void this.publicarPresenca(), 15_000);
    this.timerVarredura = setInterval(() => this.varrerPresenca(), 10_000);
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.aoVisibilidade);
      window.addEventListener("pagehide", this.aoSair);
      window.addEventListener("online", this.aoVoltarRede);
    }
  }

  private desconectar() {
    this.relay?.fechar();
    this.relay = null;
    if (this.timerPresenca) clearInterval(this.timerPresenca);
    if (this.timerVarredura) clearInterval(this.timerVarredura);
    this.timerPresenca = this.timerVarredura = null;
    for (const t of this.timersReenvio.values()) clearTimeout(t);
    this.timersReenvio.clear();
    for (const t of this.timersAusentes) clearTimeout(t);
    this.timersAusentes = [];
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.aoVisibilidade);
      window.removeEventListener("pagehide", this.aoSair);
      window.removeEventListener("online", this.aoVoltarRede);
    }
  }

  fechar(): void {
    this.salvarAgora();
    this.desconectar();
    this.fechado = true;
  }

  private reiniciarConexao() {
    if (!this.relay) return;
    this.desconectar();
    this.conectar();
  }

  private aoVisibilidade = () => {
    if (document.visibilityState === "visible") {
      this.relay?.reconectarJa();
      void this.publicarPresenca(true);
    } else {
      this.salvarAgora();
      this.enviarSaida();
    }
  };

  private aoSair = () => {
    this.salvarAgora();
    this.enviarSaida();
  };

  private aoVoltarRede = () => this.relay?.reconectarJa();

  private inscricoes(): string[] {
    const t = this.t;
    if (this.papel === "lider") return [`${t.base}/#`];
    const lista = [t.cfg, t.cont, t.aprov, `${t.base}/perfil/+`, `${t.base}/lib/+`];
    if (this.papel === "jogador" && this.eu) {
      const p = this.eu.pid;
      lista.push(t.priv(p), `${t.base}/resp/${p}/+`, `${t.base}/lider/${p}/#`);
    }
    // Quem está online: em sala grande, só os líderes recebem (com 200 pessoas seriam ~40 avisos por segundo em cada celular).
    this.salaGrande = this.qtdPerfis() > PRESENCA_PARA_TODOS_ATE;
    this.presencaTodos = !this.salaGrande;
    if (this.presencaTodos) lista.push(t.pres);
    return lista;
  }

  /** Bate com as inscrições: só assim dá para saber se o relay "perdeu" algo. */
  private interessa(c: Classificado): boolean {
    if (this.papel === "lider") return true;
    if (c.tipo === "cfg" || c.tipo === "cont" || c.tipo === "aprov" || c.tipo === "perfil" || c.tipo === "lib") return true;
    if (this.papel === "jogador" && this.eu && c.pid === this.eu.pid)
      return c.tipo === "priv" || c.tipo === "resp" || c.tipo === "lider" || c.tipo === "lresp";
    return false;
  }

  private aoConectar(idx: number) {
    this.vistos[idx] = new Set();
    for (const t of [...(this.sujos[idx] ?? [])]) this.agendarReenvio(t, idx, 300 + Math.random() * 700);
    clearTimeout(this.timersAusentes[idx]);
    this.timersAusentes[idx] = setTimeout(() => this.verificarAusentes(idx), 7_000 + Math.random() * 5_000);
    void this.publicarPresenca(true);
    this.publicarSala(idx);
  }

  // ------------------------------------------------------------------ sala fechada (nome + senha)

  /** Dados da sala (célula, setor, unidade) se os líderes ativaram a entrada por nome e senha. */
  sala(): SalaCfg | null {
    const s = valor<unknown>(this.docs.get(this.t.cfg), "sala");
    return salaCfgValida(s) ? s : null;
  }

  /** Todo aparelho da célula reenvia a sala aos relays ao conectar: se um relay perder, volta sozinha. */
  private publicarSala(idx?: number): void {
    const s = this.sala();
    if (s && this.relay && !this.expirada()) this.relay.publicar(s.topico, JSON.stringify(s.env), { reter: true, somente: idx });
  }

  /**
   * Líder: ativa, troca ou desativa a entrada por nome e senha (a sala antiga deixa de funcionar).
   * A senha da sala fica guardada só para os líderes (cifrada com a chave deles), para poderem consultar.
   */
  definirSala(nova: SalaCfg | null, senha?: string): void {
    if (!this.lider) throw new Error("Só líderes");
    const antiga = this.sala();
    this.escrever(this.t.cfg, { sala: nova });
    this.escrever(this.t.gab("sala"), { senha: nova && senha ? senha : null });
    if (antiga && antiga.topico !== nova?.topico) this.relay?.publicar(antiga.topico, "", { reter: true });
    this.publicarSala();
  }

  /** Senha da sala (só no aparelho de líder). */
  senhaDaSala(): string | null {
    const v = valor<unknown>(this.docs.get(this.t.gab("sala")), "senha");
    return typeof v === "string" && v ? v : null;
  }

  private verificarAusentes(idx: number) {
    if (!this.relay?.estaConectado(idx)) return;
    for (const topico of this.topicosGuardados()) {
      if (!this.vistos[idx]?.has(topico)) this.agendarReenvio(topico, idx, Math.random() * 4_000);
    }
  }

  private topicosGuardados(): string[] {
    const r = new Set<string>();
    const removidos = this.removidos();
    for (const [t, d] of this.docs) {
      const c = classificar(this.celula.base, t);
      if (c && this.souEscritor(c) && Object.keys(d).length && !(c.pid && removidos.has(c.pid))) r.add(t);
    }
    for (const t of this.brutos.keys()) {
      const c = classificar(this.celula.base, t);
      if (c && this.interessa(c) && !(c.pid && removidos.has(c.pid))) r.add(t);
    }
    return [...r];
  }

  // ------------------------------------------------------------------ recebimento

  private receber(topico: string, carga: Uint8Array, idx: number) {
    const c = classificar(this.celula.base, topico);
    if (!c) return;
    if (c.tipo === "pres") {
      void this.receberPresenca(carga);
      return;
    }
    if (carga.length === 0) {
      // Mensagem retida apagada neste relay: se temos uma cópia (e não foi remoção), reenviamos.
      this.vistos[idx]?.delete(topico);
      if (!(c.pid && this.removidos().has(c.pid)) && (this.docs.has(topico) || this.brutos.has(topico)) && this.interessa(c))
        this.agendarReenvio(topico, idx, 2_000 + Math.random() * 3_000);
      return;
    }
    if (carga.length > LIMITE_RECEBIDO) return;
    this.vistos[idx]?.add(topico);
    let env: unknown;
    try {
      env = JSON.parse(deUtf8(carga));
    } catch {
      return;
    }
    if (!envelopeValido(env)) return;
    this.enfileirar(topico, () => this.processar(topico, c, env, idx));
  }

  private enfileirar(topico: string, tarefa: () => Promise<void>) {
    const anterior = this.filas.get(topico) ?? Promise.resolve();
    const prox: Promise<void> = anterior
      .then(tarefa)
      .catch((e) => console.warn("etapas: falha ao processar", e))
      .finally(() => {
        if (this.filas.get(topico) === prox) this.filas.delete(topico);
      });
    this.filas.set(topico, prox);
  }

  private async processar(topico: string, c: Classificado, env: Envelope, idx: number) {
    const doc = await this.abrir(topico, c, env);
    if (doc === "pendente") {
      const lista = this.pendentes.get(topico) ?? [];
      if (lista.length < 4) lista.push({ env, idx });
      this.pendentes.set(topico, lista);
      return;
    }
    if (!doc) return;
    if (c.pid && this.removidos().has(c.pid)) return;
    const rev = revisao(doc);
    const bruto = this.brutos.get(topico);
    if (!bruto || rev > bruto.rev) {
      this.brutos.set(topico, { env, rev });
      this.persistirBrutos();
    }
    const local = this.docs.get(topico) ?? {};
    const { doc: mesclado, mudou, novas } = mesclar(local, doc);
    if (mudou) {
      this.docs.set(topico, mesclado);
      if (this.souEscritor(c)) this.persistirProprios();
      this.aoMudar(topico, c, novas, idx >= 0);
    }
    if (idx >= 0) {
      const atras = this.souEscritor(c)
        ? atrasado(doc, mesclado)
        : rev < (this.brutos.get(topico)?.rev ?? 0);
      if (atras) this.agendarReenvio(topico, idx, 1_500 + Math.random() * 2_500);
      else this.cancelarReenvio(topico, idx);
    }
  }

  private async abrir(topico: string, c: Classificado, env: Envelope): Promise<Doc | null | "pendente"> {
    switch (c.tipo) {
      case "cfg": {
        const doc = await abrirEnvelope(topico, env, this.chaveCel);
        if (!doc) return null;
        const lk = valor<ChavesPublicasLider>(doc, "lkeys");
        if (!lk?.sig?.x || !lk.dh?.x) return null;
        const fp = (await C.impressaoDigital(lk.sig)).slice(0, 16);
        if (b64u(fp) !== b64u(this.celula.fp)) return null;
        const ver = await this.memo(`vlider|${lk.sig.x}`, () => C.importarAssinaturaPub(lk.sig));
        return ver && (await verificarEnvelope(topico, env, ver)) ? doc : null;
      }
      case "perfil": {
        const doc = await abrirEnvelope(topico, env, this.chaveCel);
        if (!doc || !c.pid) return null;
        const p = valor<PerfilBase>(doc, "p");
        if (!p?.sigPub?.x || !p.dhPub?.x) return null;
        if ((await pidDe(p.sigPub)) !== c.pid) return null;
        const ver = await this.memo(`vm|${c.pid}|${p.sigPub.x}`, () => C.importarAssinaturaPub(p.sigPub));
        return ver && (await verificarEnvelope(topico, env, ver)) ? doc : null;
      }
      case "cont":
      case "aprov":
      case "lib":
      case "gab":
      case "lider":
      case "lresp": {
        const ver = await this.verificadorLider();
        if (!ver) return "pendente";
        if (!(await verificarEnvelope(topico, env, ver))) return null;
        const chave = await this.chaveDoTopico(c);
        if (!chave) return c.tipo === "gab" ? null : "pendente";
        return abrirEnvelope(topico, env, chave);
      }
      case "priv":
      case "resp": {
        if (!c.pid) return null;
        const p = this.perfilBase(c.pid);
        if (!p) return "pendente";
        const ver = await this.memo(`vm|${c.pid}|${p.sigPub.x}`, () => C.importarAssinaturaPub(p.sigPub));
        if (!ver || !(await verificarEnvelope(topico, env, ver))) return null;
        const chave = await this.chaveDoTopico(c);
        if (!chave) return "pendente";
        return abrirEnvelope(topico, env, chave);
      }
      default:
        return null;
    }
  }

  private aoMudar(topico: string, c: Classificado, novas: string[], remoto: boolean) {
    if (c.tipo === "cfg" || c.tipo === "perfil") {
      this.repetirPendentes();
      if (c.tipo === "cfg") for (const t of [...this.bloqueados]) this.agendarPublicacao(t, 50);
    }
    if (c.tipo === "aprov") this.aplicarRemocoes();
    this.versaoDocs++;
    this.emitir({ tipo: "doc", topico, c, novas, remoto });
    this.notificar();
  }

  private repetirPendentes() {
    const todos = [...this.pendentes.entries()];
    this.pendentes.clear();
    for (const [t, lista] of todos) {
      const c = classificar(this.celula.base, t);
      if (!c) continue;
      for (const p of lista) this.enfileirar(t, () => this.processar(t, c, p.env, p.idx));
    }
  }

  removidos(): Set<string> {
    const r = new Set<string>();
    const aprov = this.docs.get(this.t.aprov);
    if (aprov) for (const k of Object.keys(aprov)) if (k.startsWith("rm:") && aprov[k][2]) r.add(k.slice(3));
    return r;
  }

  private aplicarRemocoes() {
    const removidos = this.removidos();
    if (!removidos.size) return;
    let mudou = false;
    for (const mapa of [this.docs, this.brutos] as Map<string, unknown>[]) {
      for (const t of [...mapa.keys()]) {
        const c = classificar(this.celula.base, t);
        if (c?.pid && removidos.has(c.pid)) {
          mapa.delete(t);
          mudou = true;
        }
      }
    }
    if (mudou) {
      this.persistirBrutos();
      this.persistirProprios();
    }
    if (this.eu && removidos.has(this.eu.pid) && !this.avisouRemocao) {
      this.avisouRemocao = true;
      this.emitir({ tipo: "removido" });
    }
  }

  // ------------------------------------------------------------------ chaves

  private memo(chave: string, f: () => Promise<CryptoKey | null>): Promise<CryptoKey | null> {
    let p = this.cacheChaves.get(chave);
    if (!p) {
      p = f().catch(() => null);
      this.cacheChaves.set(chave, p);
      void p.then((k) => {
        if (!k) this.cacheChaves.delete(chave);
      });
    }
    return p;
  }

  chavesPublicasLider(): ChavesPublicasLider | null {
    return valor<ChavesPublicasLider>(this.docs.get(this.t.cfg), "lkeys") ?? null;
  }

  private verificadorLider(): Promise<CryptoKey | null> {
    const lk = this.chavesPublicasLider();
    if (!lk) return Promise.resolve(null);
    return this.memo(`vlider|${lk.sig.x}`, () => C.importarAssinaturaPub(lk.sig));
  }

  perfilBase(pid: string): PerfilBase | undefined {
    return valor<PerfilBase>(this.docs.get(this.t.perfil(pid)), "p");
  }

  private chaveCanal(pid: string): Promise<CryptoKey | null> {
    const sal = utf8(this.celula.id);
    if (this.papel === "lider" && this.lider) {
      const p = this.perfilBase(pid);
      const segredo = this.lider;
      if (!p) return Promise.resolve(null);
      return this.memo(`canal|L|${pid}|${p.dhPub.x}`, async () =>
        C.canalCompartilhado(await C.importarDhPriv(segredo.dh), await C.importarDhPub(p.dhPub), sal, `canal|${pid}`),
      );
    }
    if (this.eu && this.eu.pid === pid) {
      const lk = this.chavesPublicasLider();
      const eu = this.eu;
      if (!lk) return Promise.resolve(null);
      return this.memo(`canal|J|${pid}|${lk.dh.x}`, async () =>
        C.canalCompartilhado(await C.importarDhPriv(eu.dhPriv), await C.importarDhPub(lk.dh), sal, `canal|${pid}`),
      );
    }
    return Promise.resolve(null);
  }

  private chaveDoTopico(c: Classificado): Promise<CryptoKey | null> {
    switch (c.tipo) {
      case "cfg":
      case "cont":
      case "aprov":
      case "lib":
      case "perfil":
      case "pres":
        return Promise.resolve(this.chaveCel);
      case "gab": {
        const s = this.lider;
        if (!s) return Promise.resolve(null);
        return this.memo(`gab|${s.lk.slice(0, 10)}`, () => C.hkdfAes(deB64u(s.lk), utf8(this.celula.id), "gabarito"));
      }
      default:
        return c.pid ? this.chaveCanal(c.pid) : Promise.resolve(null);
    }
  }

  private assinanteDe(c: Classificado): Promise<CryptoKey | null> {
    if (TIPOS_LIDER.has(c.tipo)) {
      const s = this.lider;
      if (!s) return Promise.resolve(null);
      return this.memo(`alider|${s.sig.x}`, () => C.importarAssinaturaPriv(s.sig));
    }
    const eu = this.eu;
    if (!eu) return Promise.resolve(null);
    return this.memo(`aeu|${eu.pid}`, () => C.importarAssinaturaPriv(eu.sigPriv));
  }

  souEscritor(c: Classificado): boolean {
    if (this.papel === "lider" && this.lider) return TIPOS_LIDER.has(c.tipo);
    if (this.papel === "jogador" && this.eu)
      return TIPOS_JOGADOR.has(c.tipo) && c.pid === this.eu.pid && !this.removidos().has(this.eu.pid);
    return false;
  }

  // ------------------------------------------------------------------ escrita e publicação

  /** Grava valores num documento próprio e agenda a publicação (cifrada e assinada). */
  escrever(topico: string, valores: Record<string, unknown>): void {
    const c = classificar(this.celula.base, topico);
    if (!c || !this.souEscritor(c)) throw new Error("Sem permissão para escrever aqui");
    const doc: Doc = { ...(this.docs.get(topico) ?? {}) };
    const t = agora();
    for (const [k, v] of Object.entries(valores)) doc[k] = [t, this.dispositivo, v === undefined ? null : v];
    this.docs.set(topico, doc);
    this.persistirProprios();
    this.agendarPublicacao(topico);
    this.aoMudar(topico, c, Object.keys(valores), false);
  }

  private agendarPublicacao(topico: string, atraso = 350) {
    clearTimeout(this.timersPub.get(topico));
    this.timersPub.set(
      topico,
      setTimeout(() => {
        this.timersPub.delete(topico);
        void this.publicar(topico);
      }, atraso),
    );
  }

  private async publicar(topico: string, somente?: number): Promise<void> {
    // sala temporária vencida: só a configuração (que diz que venceu) volta para os relays
    if (this.expirada() && topico !== this.t.cfg) return;
    const c = classificar(this.celula.base, topico);
    const doc = this.docs.get(topico);
    if (!c || !doc || !this.souEscritor(c)) return;
    const chave = await this.chaveDoTopico(c);
    const assinante = await this.assinanteDe(c);
    if (!chave || !assinante) {
      this.bloqueados.add(topico);
      return;
    }
    this.bloqueados.delete(topico);
    const env = await selar(topico, doc, chave, assinante);
    const carga = JSON.stringify(env);
    if (carga.length > LIMITE_ENVELOPE) {
      this.emitir({
        tipo: "erro",
        mensagem: "Algumas respostas ficaram grandes demais para sincronizar. Encurte um pouco os textos.",
      });
      return;
    }
    const rev = revisao(doc);
    const b = this.brutos.get(topico);
    if (!b || rev >= b.rev) {
      this.brutos.set(topico, { env, rev });
      this.persistirBrutos();
    }
    const enviados = this.relay ? this.relay.publicar(topico, carga, { reter: true, somente }) : [];
    this.urls.forEach((_, i) => {
      if (somente !== undefined && somente !== i) return;
      if (enviados[i]) this.sujos[i]?.delete(topico);
      else this.sujos[i]?.add(topico);
    });
  }

  private agendarReenvio(topico: string, idx: number, atraso: number) {
    const k = `${idx}|${topico}`;
    if (this.timersReenvio.has(k)) return;
    this.timersReenvio.set(
      k,
      setTimeout(() => {
        this.timersReenvio.delete(k);
        if (this.fechado || (this.expirada() && topico !== this.t.cfg)) return;
        const c = classificar(this.celula.base, topico);
        if (!c || (c.pid && this.removidos().has(c.pid))) return;
        if (!this.relay?.estaConectado(idx)) {
          this.sujos[idx]?.add(topico);
          return;
        }
        if (this.souEscritor(c)) void this.publicar(topico, idx);
        else {
          const b = this.brutos.get(topico);
          if (!b) return;
          this.relay.publicar(topico, JSON.stringify(b.env), { reter: true, somente: idx });
          this.sujos[idx]?.delete(topico);
        }
      }, atraso),
    );
  }

  private cancelarReenvio(topico: string, idx: number) {
    const k = `${idx}|${topico}`;
    const timer = this.timersReenvio.get(k);
    if (timer) {
      clearTimeout(timer);
      this.timersReenvio.delete(k);
    }
  }

  // ------------------------------------------------------------------ presença

  private idPresenca(): string | null {
    if (this.papel === "lider") return `L-${this.dispositivo}`;
    if (this.papel === "jogador" && this.eu) return this.eu.pid;
    return null;
  }

  private async cargaPresenca(saindo: boolean): Promise<string | null> {
    const id = this.idPresenca();
    if (!id) return null;
    const dados = utf8(JSON.stringify({ id, p: this.papel === "lider" ? "l" : "j", s: saindo ? 1 : 0 }));
    return JSON.stringify(await C.cifrar(this.chaveCel, dados, this.t.pres));
  }

  private async prepararSaida() {
    this.cargaSaida = await this.cargaPresenca(true);
  }

  private enviarSaida() {
    if (this.cargaSaida && this.relay) this.relay.publicar(this.t.pres, this.cargaSaida, { qos: 0 });
  }

  private onlineMs(): number {
    return this.salaGrande ? ONLINE_MS_SALA_GRANDE : ONLINE_MS;
  }

  private async publicarPresenca(sempre = false) {
    const id = this.idPresenca();
    if (!id || !this.relay) return;
    // Sala grande: aviso a cada 30 s e num relay por vez (o líder recebe de todos; assim chegam 4x menos avisos).
    const grande = this.salaGrande && !sempre;
    const rodada = this.rodadaPresenca++;
    if (grande && rodada % 2 === 1) return;
    const carga = await this.cargaPresenca(false);
    if (!carga || !this.relay) return;
    let somente: number | undefined;
    if (grande) {
      const ligados = [...Array(this.relay.total).keys()].filter((i) => this.relay!.estaConectado(i));
      if (ligados.length) somente = ligados[(rodada / 2) % ligados.length];
    }
    this.relay.publicar(this.t.pres, carga, { qos: 0, somente });
    if (this.relay.conectados() > 0) this.marcarOnline(id, this.papel === "lider" ? "l" : "j");
  }

  /**
   * Atualiza a presença. A tela só redesenha quando alguém aparece (ou muda de papel), não a cada aviso:
   * com 200 pessoas chegam ~27 avisos por segundo, e redesenhar tudo a cada um trava celular simples.
   */
  private marcarOnline(id: string, papel: "l" | "j") {
    const antes = this.online.get(id);
    const agora = Date.now();
    this.online.set(id, { t: agora, papel });
    if (!antes || antes.t <= agora - this.onlineMs() || antes.papel !== papel) this.notificar();
  }

  private async receberPresenca(carga: Uint8Array) {
    if (carga.length > 2_000) return;
    try {
      const x = JSON.parse(deUtf8(carga)) as { iv?: unknown; ct?: unknown };
      if (typeof x.iv !== "string" || typeof x.ct !== "string") return;
      const d = JSON.parse(deUtf8(await C.decifrar(this.chaveCel, { iv: x.iv, ct: x.ct }, this.t.pres))) as {
        id?: unknown;
        p?: unknown;
        s?: unknown;
      };
      if (typeof d.id !== "string" || d.id.length > 40) return;
      if (d.s) {
        if (this.online.delete(d.id)) this.notificar();
      } else this.marcarOnline(d.id, d.p === "l" ? "l" : "j");
    } catch {
      /* presença inválida */
    }
  }

  private varrerPresenca() {
    const limite = Date.now() - this.onlineMs();
    let mudou = false;
    for (const [id, p] of this.online) {
      if (p.t < limite) {
        this.online.delete(id);
        mudou = true;
      }
    }
    if (mudou) this.notificar();
  }

  estaOnline(id: string): boolean {
    const p = this.online.get(id);
    return !!p && p.t > Date.now() - this.onlineMs();
  }

  lideresOnline(): number {
    let n = 0;
    for (const [, p] of this.online) if (p.papel === "l" && p.t > Date.now() - this.onlineMs()) n++;
    return n;
  }

  // ------------------------------------------------------------------ papéis

  async definirPapel(p: Papel | null): Promise<void> {
    if (this.papel !== p) this.enviarSaida();
    const antes = this.relay ? this.inscricoes() : null;
    this.papel = p;
    A.gravar(`${this.arm}.modo`, p);
    this.cacheChaves.clear();
    this.avisouRemocao = false;
    for (const [t, b] of this.brutos) {
      const c = classificar(this.celula.base, t);
      if (c) this.enfileirar(t, () => this.processar(t, c, b.env, -1));
    }
    // Quem só ganha inscrições novas (o membro que acabou de entrar) continua na mesma conexão:
    // reconectar faria o celular baixar de novo os perfis de todo mundo.
    const depois = this.inscricoes();
    if (this.relay && antes && antes.every((t) => depois.includes(t))) this.relay.inscrever(depois);
    else this.reiniciarConexao();
    this.persistirProprios();
    this.notificar();
    await this.prepararSaida();
    await this.aguardarFilas();
  }

  async criarJogador(nome: string, cor: string): Promise<void> {
    const sig = await C.gerarParAssinatura();
    const dh = await C.gerarParDh();
    const pid = await pidDe(sig.pub);
    const eu: Identidade = { pid, sigPriv: sig.priv, sigPub: sig.pub, dhPriv: dh.priv, dhPub: dh.pub, criadoEm: Date.now() };
    this.eu = eu;
    A.gravar(`${this.arm}.eu`, eu);
    await this.definirPapel("jogador");
    const perfil: PerfilBase = { nome, cor, sigPub: sig.pub, dhPub: dh.pub, criadoEm: eu.criadoEm };
    this.escrever(this.t.perfil(pid), { p: perfil });
  }

  codigoRecuperacao(): string | null {
    return this.eu ? `ETAPAS1.${b64u(utf8(JSON.stringify(this.eu)))}` : null;
  }

  async recuperarJogador(codigo: string): Promise<boolean> {
    try {
      const m = /^ETAPAS1\.([A-Za-z0-9_-]+)$/.exec(codigo.replace(/\s+/g, ""));
      if (!m) return false;
      const eu = JSON.parse(deUtf8(deB64u(m[1]))) as Identidade;
      if (!eu?.sigPriv?.d || !eu.dhPriv?.d || !eu.sigPub?.x || !eu.dhPub?.x) return false;
      if ((await pidDe(eu.sigPub)) !== eu.pid) return false;
      await C.importarAssinaturaPriv(eu.sigPriv);
      await C.importarDhPriv(eu.dhPriv);
      this.eu = eu;
      A.gravar(`${this.arm}.eu`, eu);
      await this.definirPapel("jogador");
      return true;
    } catch {
      return false;
    }
  }

  /** "Não é você? Trocar jogador": desliga este aparelho do jogador atual. */
  async esquecerJogador(): Promise<void> {
    const antigo = this.eu?.pid;
    this.salvarAgora();
    this.eu = null;
    A.apagar(`${this.arm}.eu`);
    if (antigo) {
      for (const mapa of [this.docs, this.brutos] as Map<string, unknown>[]) {
        for (const t of [...mapa.keys()]) {
          const c = classificar(this.celula.base, t);
          if (c?.pid === antigo && c.tipo !== "perfil") mapa.delete(t);
        }
      }
    }
    await this.definirPapel(this.papel === "lider" && this.lider ? "lider" : null);
    this.salvarAgora();
  }

  /**
   * Tenta a senha em todos os cofres (uma senha por líder).
   * "geral" = é uma senha geral: ela só cria salas temporárias, não abre o painel.
   */
  async entrarComoLider(senha: string): Promise<"ok" | "senha" | "sem-config" | "geral"> {
    const cfg = this.docs.get(this.t.cfg);
    const cofres = cofresDe(cfg);
    const lk = this.chavesPublicasLider();
    if (!cofres.length || !lk) return "sem-config";
    const cache: CacheCofres = new Map();
    const [r, geral] = await Promise.all([
      abrirAlgumCofre(this.celula, cofres, senha, lk, cache),
      abrirAlgumCofreGeral(this.celula, cofresGeraisDe(cfg), senha, cache),
    ]);
    if (!r) return geral ? "geral" : "senha";
    this.lider = r.segredos;
    A.gravar(`${this.arm}.lider`, r.segredos);
    A.gravar(`${this.arm}.cofre`, r.indice);
    await this.definirPapel("lider");
    return "ok";
  }

  /** Deixa este aparelho como líder da célula a partir do próximo carregamento (senha já conferida fora). */
  static guardarLideranca(celulaId: string, segredos: SegredosLider, indice: number): void {
    const arm = `c.${celulaId}`;
    A.gravar(`${arm}.lider`, segredos);
    A.gravar(`${arm}.cofre`, indice);
    A.gravar(`${arm}.modo`, "lider" satisfies Papel);
  }

  async sairDoModoLider(): Promise<void> {
    this.salvarAgora();
    this.lider = null;
    A.apagar(`${this.arm}.lider`);
    A.apagar(`${this.arm}.cofre`);
    await this.definirPapel(this.eu ? "jogador" : null);
  }

  /** Quantas senhas de líder a célula tem. */
  quantidadeSenhas(): number {
    return cofresDe(this.docs.get(this.t.cfg)).length;
  }

  /** Troca a senha com que este aparelho entrou (as outras senhas continuam valendo). */
  async trocarSenha(nova: string): Promise<void> {
    if (!this.lider) throw new Error("Só líderes");
    const cofres = cofresDe(this.docs.get(this.t.cfg));
    const indice = A.ler<number>(`${this.arm}.cofre`);
    const novo = await fecharCofre(this.celula, this.lider, nova, salDosCofres(cofres));
    if (typeof indice === "number" && indice >= 0 && indice < cofres.length) cofres[indice] = novo;
    else {
      cofres.push(novo);
      A.gravar(`${this.arm}.cofre`, cofres.length - 1);
    }
    this.escrever(this.t.cfg, { vaults: cofres, vault: null });
  }

  /** Quantas senhas gerais (só criam salas temporárias) a célula tem. */
  quantidadeSenhasGerais(): number {
    return cofresGeraisDe(this.docs.get(this.t.cfg)).length;
  }

  /** Cadastra (ou troca) a senha geral: substitui as anteriores. */
  async definirSenhaGeral(nova: string | null): Promise<void> {
    if (!this.lider) throw new Error("Só líderes");
    const sal = salDosCofres(cofresDe(this.docs.get(this.t.cfg)));
    this.escrever(this.t.cfg, { gerais: nova ? [await fecharCofreGeral(this.celula, nova, sal)] : [] });
  }

  /** Cadastra mais uma senha de líder. */
  async adicionarSenha(nova: string): Promise<void> {
    if (!this.lider) throw new Error("Só líderes");
    const cofres = cofresDe(this.docs.get(this.t.cfg));
    cofres.push(await fecharCofre(this.celula, this.lider, nova, salDosCofres(cofres)));
    this.escrever(this.t.cfg, { vaults: cofres, vault: null });
  }

  /** Assume o papel de líder com segredos já em mãos (quem acabou de criar a célula). */
  async assumirLideranca(segredos: SegredosLider, docs: { cfg: Doc; cont: Doc }): Promise<void> {
    this.lider = segredos;
    A.gravar(`${this.arm}.lider`, segredos);
    A.gravar(`${this.arm}.cofre`, 0);
    this.docs.set(this.t.cfg, docs.cfg);
    this.docs.set(this.t.cont, docs.cont);
    await this.definirPapel("lider");
    this.agendarPublicacao(this.t.cfg, 100);
    this.agendarPublicacao(this.t.cont, 150);
  }

  // ------------------------------------------------------------------ gênese, backup, remoção

  async carregarGenese(g: Record<string, unknown>): Promise<void> {
    const mapa: Record<string, string> = { cfg: this.t.cfg, cont: this.t.cont, aprov: this.t.aprov };
    const antes = new Map(Object.values(mapa).map((t) => [t, revisao(this.docs.get(t))]));
    for (const [nome, topico] of Object.entries(mapa)) {
      const env = g[nome];
      const c = classificar(this.celula.base, topico);
      if (c && envelopeValido(env)) this.enfileirar(topico, () => this.processar(topico, c, env, -1));
    }
    await this.aguardarFilas();
    // A gênese trouxe algo mais novo (ex.: uma senha de líder acrescentada): reenvia aos relays,
    // para chegar também a quem já está com o site aberto.
    for (const topico of Object.values(mapa)) {
      if (revisao(this.docs.get(topico)) > (antes.get(topico) ?? 0))
        this.urls.forEach((_, idx) => this.agendarReenvio(topico, idx, 1_500 + Math.random() * 2_500));
    }
  }

  /** Sempre confere a gênese publicada no site: ela pode ter mudado (ex.: senhas de líder novas). */
  async buscarGenese(base: string): Promise<void> {
    try {
      const r = await fetch(new URL(`celulas/${this.celula.id}.json`, base), { cache: "no-cache" });
      if (r.ok) await this.carregarGenese((await r.json()) as Record<string, unknown>);
    } catch {
      /* sem gênese publicada: tudo bem, vem pelos relays */
    }
  }

  exportarBackup(): unknown {
    const envelopes: Record<string, Envelope> = {};
    for (const [t, b] of this.brutos) envelopes[t] = b.env;
    return { formato: "etapas-backup-1", celula: this.celula.id, criadoEm: new Date().toISOString(), envelopes };
  }

  async importarBackup(x: unknown): Promise<number> {
    const b = x as { formato?: unknown; celula?: unknown; envelopes?: Record<string, unknown> };
    if (b?.formato !== "etapas-backup-1" || b.celula !== this.celula.id || !b.envelopes) return 0;
    let n = 0;
    for (const [t, env] of Object.entries(b.envelopes)) {
      const c = classificar(this.celula.base, t);
      if (!c || !envelopeValido(env)) continue;
      n++;
      this.enfileirar(t, () => this.processar(t, c, env, -1));
    }
    await this.aguardarFilas();
    this.urls.forEach((_, idx) => this.verificarAusentes(idx));
    return n;
  }

  removerJogador(pid: string): void {
    this.escrever(this.t.aprov, { [`rm:${pid}`]: true });
    const alvos = new Set<string>();
    for (const t of [...this.docs.keys(), ...this.brutos.keys()]) {
      if (classificar(this.celula.base, t)?.pid === pid) alvos.add(t);
    }
    setTimeout(() => {
      for (const t of alvos) this.relay?.publicar(t, "", { reter: true });
    }, 2_500);
    this.aplicarRemocoes();
    this.notificar();
  }

  // ------------------------------------------------------------------ leitura

  private qtdPerfis(): number {
    const prefixo = `${this.t.base}/perfil/`;
    let n = 0;
    for (const t of this.docs.keys()) if (t.startsWith(prefixo)) n++;
    return n;
  }

  /** O membro vê quem está online? (sempre para líderes; para membros, só em sala pequena) */
  vePresenca(): boolean {
    return this.papel === "lider" || this.presencaTodos;
  }

  /** Sala cresceu (ou diminuiu): o membro para (ou volta) de receber a presença de todo mundo. */
  private ajustarPresenca() {
    this.salaGrande = this.qtdPerfis() > PRESENCA_PARA_TODOS_ATE;
    if (!this.relay || this.papel === "lider") return;
    const todos = !this.salaGrande;
    if (todos === this.presencaTodos) return;
    this.presencaTodos = todos;
    if (todos) this.relay.inscrever([this.t.pres]);
    else {
      this.relay.desinscrever([this.t.pres]);
      const meu = this.idPresenca();
      for (const id of [...this.online.keys()]) if (id !== meu) this.online.delete(id);
    }
  }

  doc(topico: string): Doc | undefined {
    return this.docs.get(topico);
  }

  perfis(): Array<{ pid: string; perfil: PerfilBase; doc: Doc }> {
    const out: Array<{ pid: string; perfil: PerfilBase; doc: Doc }> = [];
    const removidos = this.removidos();
    const prefixo = `${this.t.base}/perfil/`;
    for (const [t, doc] of this.docs) {
      if (!t.startsWith(prefixo)) continue;
      const pid = t.slice(prefixo.length);
      const perfil = valor<PerfilBase>(doc, "p");
      if (perfil && !removidos.has(pid)) out.push({ pid, perfil, doc });
    }
    return out;
  }

  /** Documentos de todos os membros de uma vez (uma passada só, em vez de uma por membro). */
  docsDosMembros(): Map<string, DocsMembro> {
    const out = new Map<string, DocsMembro>();
    for (const p of this.perfis()) out.set(p.pid, { perfil: p.doc, priv: undefined, resp: new Map(), lider: undefined, lresp: new Map() });
    const pr = `${this.t.base}/resp/`;
    const pl = `${this.t.base}/lider/`;
    for (const [t, d] of this.docs) {
      const resp = t.startsWith(pr);
      if (!resp && !t.startsWith(pl)) continue;
      const resto = t.slice(resp ? pr.length : pl.length);
      const barra = resto.indexOf("/");
      if (barra < 0) continue;
      const x = out.get(resto.slice(0, barra));
      if (x) (resp ? x.resp : x.lresp).set(resto.slice(barra + 1), d);
    }
    for (const [pid, x] of out) {
      x.priv = this.docs.get(this.t.priv(pid));
      x.lider = this.docs.get(this.t.lider(pid));
    }
    return out;
  }

  docsDoMembro(pid: string): DocsMembro {
    const resp = new Map<string, Doc>();
    const lresp = new Map<string, Doc>();
    const pr = `${this.t.base}/resp/${pid}/`;
    const pl = `${this.t.base}/lider/${pid}/`;
    for (const [t, d] of this.docs) {
      if (t.startsWith(pr)) resp.set(t.slice(pr.length), d);
      else if (t.startsWith(pl)) lresp.set(t.slice(pl.length), d);
    }
    return {
      perfil: this.docs.get(this.t.perfil(pid)),
      priv: this.docs.get(this.t.priv(pid)),
      resp,
      lider: this.docs.get(this.t.lider(pid)),
      lresp,
    };
  }

  /** Respostas que os líderes enviaram, por etapa. */
  docsLib(): Map<string, Doc> {
    const out = new Map<string, Doc>();
    const prefixo = `${this.t.base}/lib/`;
    for (const [t, d] of this.docs) if (t.startsWith(prefixo)) out.set(t.slice(prefixo.length), d);
    return out;
  }

  gabarito(): Map<string, string> {
    const out = new Map<string, string>();
    const prefixo = `${this.t.base}/gab/`;
    for (const [t, d] of this.docs) {
      if (!t.startsWith(prefixo)) continue;
      for (const k of Object.keys(d)) {
        const v = d[k][2];
        if (k.startsWith("g:") && typeof v === "string" && v.trim()) out.set(k.slice(2), v);
      }
    }
    return out;
  }

  /** Alternativas certas que os líderes marcaram no editor (só no aparelho de líder). */
  certas(): Map<string, number> {
    const out = new Map<string, number>();
    const prefixo = `${this.t.base}/gab/`;
    for (const [t, d] of this.docs) {
      if (!t.startsWith(prefixo)) continue;
      for (const k of Object.keys(d)) {
        const v = d[k][2];
        if (k.startsWith("c:") && typeof v === "number" && Number.isInteger(v) && v >= 0) out.set(k.slice(2), v);
      }
    }
    return out;
  }

  // ------------------------------------------------------------------ salas temporárias

  /** Validade da sala (só salas temporárias, criadas com a senha geral). */
  expiraEm(): number | null {
    const v = valor<unknown>(this.docs.get(this.t.cfg), "expiraEm");
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  }

  expirada(): boolean {
    const e = this.expiraEm();
    return e !== null && e < Date.now();
  }

  /**
   * Sala vencida: apaga dos relays tudo o que este aparelho conhece dela (e a sala fechada), menos a
   * configuração, que fica para quem abrir o link ou o QR Code saber que a sala venceu.
   */
  apagarDosRelays(): void {
    const alvos = new Set<string>([...this.docs.keys(), ...this.brutos.keys()]);
    const s = this.sala();
    if (s) alvos.add(s.topico);
    alvos.delete(this.t.cfg);
    for (const t of alvos) this.relay?.publicar(t, "", { reter: true });
  }

  temConfiguracao(): boolean {
    return this.docs.has(this.t.cfg) && this.docs.has(this.t.cont);
  }
}
