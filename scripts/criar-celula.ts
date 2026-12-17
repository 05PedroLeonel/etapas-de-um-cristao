// Cria uma célula nova e grava a "gênese" (configuração e conteúdo iniciais, cifrados)
// em public/celulas/<id>.json, para o site carregar mesmo que os relays percam as mensagens.
//
// Uso:  node scripts/criar-celula.ts "Nome da célula"
// As senhas são lidas da entrada padrão, uma por linha (digitadas ou enviadas por pipe), e nunca são gravadas.
// - cada linha comum é uma senha de líder pessoal (abre o painel);
// - linhas que começam com "geral:" são senhas gerais (só criam salas temporárias, não abrem o painel).
// O comando mostra o token do link (#c=...). Ele é a chave da célula: só coloque no código se a célula
// for a sala de teste (src/lib/padrao.ts), que qualquer pessoa que abrir o site pode acessar.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { criarGenese, normalizarSenha } from "../src/lib/celula.ts";

const nome = process.argv[2]?.trim() || "Minha célula";

async function lerLinhas(): Promise<string[]> {
  if (!process.stdin.isTTY) {
    let s = "";
    for await (const parte of process.stdin) s += parte;
    return s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const lista: string[] = [];
  for (;;) {
    const s = (await rl.question(`Senha ${lista.length + 1} (comece com "geral:" para senha geral; Enter vazio termina): `)).trim();
    if (!s) break;
    lista.push(s);
  }
  rl.close();
  return lista;
}

const linhas = await lerLinhas();
const gerais = linhas.filter((l) => /^geral:/i.test(l)).map((l) => l.replace(/^geral:\s*/i, ""));
const pessoais = linhas.filter((l) => !/^geral:/i.test(l));
if (!pessoais.length || [...pessoais, ...gerais].some((s) => normalizarSenha(s).length < 8)) {
  console.error("Informe pelo menos uma senha pessoal, cada senha com 8 caracteres ou mais (sem contar espaços).");
  process.exit(1);
}

const g = await criarGenese(nome, pessoais, "genese", undefined, gerais);
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pasta = path.join(raiz, "public", "celulas");
await mkdir(pasta, { recursive: true });
const arquivo = path.join(pasta, `${g.celula.id}.json`);
await writeFile(arquivo, JSON.stringify({ formato: "etapas-genese-1", cfg: g.envelopes.cfg, cont: g.envelopes.cont }));

console.log(
  `Célula "${nome}" criada com ${pessoais.length} ${pessoais.length === 1 ? "senha pessoal" : "senhas pessoais"} e ${gerais.length} ${gerais.length === 1 ? "senha geral" : "senhas gerais"}.`,
);
console.log(`Gênese: ${path.relative(raiz, arquivo)}`);
console.log(`Token do link (secreto): ${g.celula.token}`);
console.log(`Link: https://SEU_USUARIO.github.io/SEU_REPOSITORIO/#c=${g.celula.token}`);
