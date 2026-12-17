// A célula: link, chaves dos líderes e o "cofre" que a senha de líder abre.
//
// Link: .../#c=<chave da célula (32 bytes)>.<impressão da chave de assinatura dos líderes (16 bytes)>
// - a chave da célula cifra o que é público dentro da célula (mapa, conteúdo);
// - a impressão fixa quem são os líderes: ninguém consegue se passar por líder trocando a configuração;
// - cada senha de líder abre um cofre (PBKDF2 + AES-GCM) com as chaves privadas dos líderes.
//   Pode haver várias senhas (um cofre para cada), todas abrindo as mesmas chaves.
//   A senha nunca fica no código nem trafega: só quem a digita consegue abrir o cofre.
import { b64u, deB64u, deUtf8, hex, juntar, utf8, type Bytes } from "./b64.ts";
import * as C from "./crypto.ts";
import { conteudoInicial } from "./conteudo.ts";
import { agora, valor, type Doc } from "./doc.ts";
import { selar, type Envelope } from "./envelope.ts";
import { PONTOS_PADRAO } from "./pontos.ts";
import { topicos } from "./topicos.ts";

export const NS = "etapas-cristao/v1";

export interface Celula {
  token: string;
  chave: Bytes;
  fp: Bytes;
  id: string;
  base: string;
}

export async function abrirToken(token: string): Promise<Celula> {
  const m = /^([A-Za-z0-9_-]{43})\.([A-Za-z0-9_-]{22})$/.exec(token.trim());
  if (!m) throw new Error("Link da célula inválido");
  const chave = deB64u(m[1]);
  const fp = deB64u(m[2]);
  const id = hex(await C.sha256(utf8(`${NS}|celula|${m[1]}`))).slice(0, 24);
  return { token: `${m[1]}.${m[2]}`, chave, fp, id, base: `${NS}/${id}` };
}

export function tokenDoEndereco(hash: string): string | null {
  const m = /[#&]c=([A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{22})/.exec(hash);
  return m ? m[1] : null;
}

export function chaveDaCelula(celula: Celula): Promise<CryptoKey> {
  return C.hkdfAes(celula.chave, utf8(celula.id), "celula");
}

export interface ChavesPublicasLider {
  sig: JsonWebKey;
  dh: JsonWebKey;
}
export interface SegredosLider {
  sig: JsonWebKey;
  dh: JsonWebKey;
  /** chave simétrica só dos líderes (gabarito) */
  lk: string;
}
export interface Cofre {
  sal: string;
  iv: string;
  ct: string;
  it: number;
  /** 1 = a senha é comparada sem espaços, acentos ou maiúsculas ("Maria Silva" = "mariasilva") */
  n?: 1;
}

/** Senha "do jeito que a pessoa digita no celular": sem espaços, sem acentos e minúscula. */
export function normalizarSenha(senha: string): string {
  return senha
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}

export const ITERACOES_COFRE = 600_000;

async function chaveDoCofre(celula: Celula, senha: string, sal: Bytes, it: number) {
  const salFinal = await C.sha256(juntar(utf8("cofre|"), celula.chave, sal));
  return C.pbkdf2Aes(senha, salFinal, it);
}

/**
 * Chaves de cofre já derivadas numa conferência de senha. Os cofres de uma célula usam o mesmo sal,
 * então a senha passa pela derivação (lenta de propósito) uma vez só, mesmo com muitas senhas de líder.
 * Vale para uma tentativa só: cada senha digitada usa um cache novo.
 */
export type CacheCofres = Map<string, Promise<CryptoKey>>;

function chaveDoCofreCom(celula: Celula, cofre: Cofre, senha: string, cache?: CacheCofres): Promise<CryptoKey> {
  const normal = cofre.n === 1;
  const gerar = () => chaveDoCofre(celula, normal ? normalizarSenha(senha) : senha, deB64u(cofre.sal), cofre.it);
  if (!cache) return gerar();
  const k = `${cofre.sal}|${cofre.it}|${normal ? 1 : 0}`;
  let p = cache.get(k);
  if (!p) {
    p = gerar();
    cache.set(k, p);
  }
  return p;
}

/** Sal dos cofres que a célula já tem (senhas novas usam o mesmo, para a conferência continuar rápida). */
export function salDosCofres(cofres: Cofre[]): Bytes | undefined {
  try {
    const sal = cofres[0] ? deB64u(cofres[0].sal) : null;
    return sal && sal.length === 16 ? sal : undefined;
  } catch {
    return undefined;
  }
}

export async function fecharCofre(
  celula: Celula,
  segredos: SegredosLider,
  senha: string,
  sal: Bytes = C.aleatorio(16),
): Promise<Cofre> {
  const chave = await chaveDoCofre(celula, normalizarSenha(senha), sal, ITERACOES_COFRE);
  const { iv, ct } = await C.cifrar(chave, utf8(JSON.stringify(segredos)), "cofre-lider");
  return { sal: b64u(sal), iv, ct, it: ITERACOES_COFRE, n: 1 };
}

export async function abrirCofre(
  celula: Celula,
  cofre: Cofre,
  senha: string,
  publicas: ChavesPublicasLider,
  cache?: CacheCofres,
): Promise<SegredosLider | null> {
  if (!cofre || typeof cofre.it !== "number" || cofre.it < 100_000 || cofre.it > 5_000_000) return null;
  try {
    const chave = await chaveDoCofreCom(celula, cofre, senha, cache);
    const s = JSON.parse(deUtf8(await C.decifrar(chave, cofre, "cofre-lider"))) as SegredosLider;
    if (!s?.sig?.d || !s.dh?.d || typeof s.lk !== "string") return null;
    if (s.sig.x !== publicas.sig.x || s.sig.y !== publicas.sig.y) return null;
    return s;
  } catch {
    return null;
  }
}

const cofreValido = (c: unknown): c is Cofre =>
  !!c &&
  typeof c === "object" &&
  typeof (c as Cofre).sal === "string" &&
  typeof (c as Cofre).iv === "string" &&
  typeof (c as Cofre).ct === "string" &&
  typeof (c as Cofre).it === "number";

/** Cofres da configuração: a lista nova ("vaults") ou o cofre único das células antigas ("vault"). */
export function cofresDe(cfg: Doc | undefined): Cofre[] {
  const lista = valor<unknown>(cfg, "vaults");
  const brutos = Array.isArray(lista) ? lista : [valor<unknown>(cfg, "vault")];
  return brutos.filter(cofreValido);
}

/** Cofre de senha geral: só prova que a pessoa sabe a senha (não guarda chave nenhuma). */
export async function fecharCofreGeral(celula: Celula, senha: string, sal: Bytes = C.aleatorio(16)): Promise<Cofre> {
  const chave = await chaveDoCofre(celula, normalizarSenha(senha), sal, ITERACOES_COFRE);
  const { iv, ct } = await C.cifrar(chave, utf8(JSON.stringify({ geral: 1 })), "cofre-geral");
  return { sal: b64u(sal), iv, ct, it: ITERACOES_COFRE, n: 1 };
}

export async function abrirCofreGeral(celula: Celula, cofre: Cofre, senha: string, cache?: CacheCofres): Promise<boolean> {
  if (!cofre || typeof cofre.it !== "number" || cofre.it < 100_000 || cofre.it > 5_000_000) return false;
  try {
    const chave = await chaveDoCofreCom(celula, { ...cofre, n: 1 }, senha, cache);
    const v = JSON.parse(deUtf8(await C.decifrar(chave, cofre, "cofre-geral"))) as { geral?: unknown };
    return v?.geral === 1;
  } catch {
    return false;
  }
}

/** Cofres das senhas gerais (só criam salas temporárias; não abrem o painel). */
export function cofresGeraisDe(cfg: Doc | undefined): Cofre[] {
  const lista = valor<unknown>(cfg, "gerais");
  return Array.isArray(lista) ? lista.filter(cofreValido) : [];
}

export async function abrirAlgumCofreGeral(
  celula: Celula,
  cofres: Cofre[],
  senha: string,
  cache: CacheCofres = new Map(),
): Promise<boolean> {
  const r = await Promise.all(cofres.map((c) => abrirCofreGeral(celula, c, senha, cache)));
  return r.some(Boolean);
}

/** Tenta a senha em todos os cofres ao mesmo tempo. Devolve os segredos e qual cofre abriu. */
export async function abrirAlgumCofre(
  celula: Celula,
  cofres: Cofre[],
  senha: string,
  publicas: ChavesPublicasLider,
  cache: CacheCofres = new Map(),
): Promise<{ segredos: SegredosLider; indice: number } | null> {
  const r = await Promise.all(cofres.map((c) => abrirCofre(celula, c, senha, publicas, cache)));
  const indice = r.findIndex((s) => !!s);
  return indice >= 0 ? { segredos: r[indice] as SegredosLider, indice } : null;
}

/** Identificador público do jogador: derivado da chave de assinatura dele. */
export async function pidDe(sigPub: JsonWebKey): Promise<string> {
  return b64u((await C.impressaoDigital(sigPub)).slice(0, 12));
}

export interface Genese {
  celula: Celula;
  segredos: SegredosLider;
  publicas: ChavesPublicasLider;
  docs: { cfg: Doc; cont: Doc };
  envelopes: { cfg: Envelope; cont: Envelope };
}

/**
 * Cria uma célula nova: chaves, um cofre para cada senha de líder e o conteúdo inicial, já selados.
 * `extras` acrescenta campos à configuração (ex.: a sala fechada), já sabendo qual é a célula.
 */
export async function criarGenese(
  nome: string,
  senhas: string | string[],
  autor = "genese",
  extras?: (celula: Celula) => Promise<Record<string, unknown>>,
  /** senhas gerais (criam só salas temporárias; não abrem o painel) */
  gerais: string[] = [],
): Promise<Genese> {
  const lista = (Array.isArray(senhas) ? senhas : [senhas]).filter((s) => normalizarSenha(s).length > 0);
  if (!lista.length) throw new Error("Informe pelo menos uma senha de líder");
  const chave = C.aleatorio(32);
  const sig = await C.gerarParAssinatura();
  const dh = await C.gerarParDh();
  const fp = (await C.impressaoDigital(sig.pub)).slice(0, 16);
  const celula = await abrirToken(`${b64u(chave)}.${b64u(fp)}`);
  const segredos: SegredosLider = { sig: sig.priv, dh: dh.priv, lk: b64u(C.aleatorio(32)) };
  const publicas: ChavesPublicasLider = { sig: sig.pub, dh: dh.pub };
  const sal = C.aleatorio(16); // o mesmo em todos os cofres: a conferência deriva a senha uma vez só
  const cofres: Cofre[] = [];
  for (const senha of lista) cofres.push(await fecharCofre(celula, segredos, senha, sal));
  const t = agora();
  const cfg: Doc = {
    nome: [t, autor, nome],
    lkeys: [t, autor, publicas],
    vaults: [t, autor, cofres],
    pontos: [t, autor, PONTOS_PADRAO],
    criadoEm: [t, autor, Date.now()],
  };
  const cofresGerais: Cofre[] = [];
  for (const senha of gerais) if (normalizarSenha(senha)) cofresGerais.push(await fecharCofreGeral(celula, senha, sal));
  if (cofresGerais.length) cfg.gerais = [t, autor, cofresGerais];
  if (extras) for (const [k, v] of Object.entries(await extras(celula))) if (!(k in cfg)) cfg[k] = [t, autor, v];
  const cont: Doc = {};
  for (const [k, v] of Object.entries(conteudoInicial())) cont[k] = [t, autor, v];
  const top = topicos(celula.base);
  const chaveCel = await chaveDaCelula(celula);
  const assinante = await C.importarAssinaturaPriv(segredos.sig);
  const envelopes = {
    cfg: await selar(top.cfg, cfg, chaveCel, assinante),
    cont: await selar(top.cont, cont, chaveCel, assinante),
  };
  return { celula, segredos, publicas, docs: { cfg, cont }, envelopes };
}
