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

export async function fecharCofre(celula: Celula, segredos: SegredosLider, senha: string): Promise<Cofre> {
  const sal = C.aleatorio(16);
  const chave = await chaveDoCofre(celula, normalizarSenha(senha), sal, ITERACOES_COFRE);
  const { iv, ct } = await C.cifrar(chave, utf8(JSON.stringify(segredos)), "cofre-lider");
  return { sal: b64u(sal), iv, ct, it: ITERACOES_COFRE, n: 1 };
}

export async function abrirCofre(
  celula: Celula,
  cofre: Cofre,
  senha: string,
  publicas: ChavesPublicasLider,
): Promise<SegredosLider | null> {
  if (!cofre || typeof cofre.it !== "number" || cofre.it < 100_000 || cofre.it > 5_000_000) return null;
  try {
    const chave = await chaveDoCofre(celula, cofre.n === 1 ? normalizarSenha(senha) : senha, deB64u(cofre.sal), cofre.it);
    const s = JSON.parse(deUtf8(await C.decifrar(chave, cofre, "cofre-lider"))) as SegredosLider;
    if (!s?.sig?.d || !s.dh?.d || typeof s.lk !== "string") return null;
    if (s.sig.x !== publicas.sig.x || s.sig.y !== publicas.sig.y) return null;
    return s;
  } catch {
    return null;
  }
}

/** Cofres da configuração: a lista nova ("vaults") ou o cofre único das células antigas ("vault"). */
export function cofresDe(cfg: Doc | undefined): Cofre[] {
  const lista = valor<unknown>(cfg, "vaults");
  const brutos = Array.isArray(lista) ? lista : [valor<unknown>(cfg, "vault")];
  return brutos.filter(
    (c): c is Cofre =>
      !!c &&
      typeof c === "object" &&
      typeof (c as Cofre).sal === "string" &&
      typeof (c as Cofre).iv === "string" &&
      typeof (c as Cofre).ct === "string" &&
      typeof (c as Cofre).it === "number",
  );
}

/** Tenta a senha em todos os cofres ao mesmo tempo. Devolve os segredos e qual cofre abriu. */
export async function abrirAlgumCofre(
  celula: Celula,
  cofres: Cofre[],
  senha: string,
  publicas: ChavesPublicasLider,
): Promise<{ segredos: SegredosLider; indice: number } | null> {
  const r = await Promise.all(cofres.map((c) => abrirCofre(celula, c, senha, publicas)));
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
  const cofres: Cofre[] = [];
  for (const senha of lista) cofres.push(await fecharCofre(celula, segredos, senha));
  const t = agora();
  const cfg: Doc = {
    nome: [t, autor, nome],
    lkeys: [t, autor, publicas],
    vaults: [t, autor, cofres],
    pontos: [t, autor, PONTOS_PADRAO],
    criadoEm: [t, autor, Date.now()],
  };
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
