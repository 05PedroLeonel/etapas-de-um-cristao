// Cria uma célula nova e grava a "gênese" (configuração e conteúdo iniciais, cifrados)
// em public/celulas/<id>.json, para o site carregar mesmo que os relays percam as mensagens.
//
// Uso:  node scripts/criar-celula.ts "Nome da célula"
// A senha de líder é lida da entrada padrão (ex.: digitada ou enviada por pipe) e nunca é gravada.
// O comando mostra o token do link (#c=...). NÃO coloque o token no repositório: ele é a chave da célula.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { criarGenese } from "../src/lib/celula.ts";

const nome = process.argv[2]?.trim() || "Minha célula";

async function lerSenha(): Promise<string> {
  if (!process.stdin.isTTY) {
    let s = "";
    for await (const parte of process.stdin) s += parte;
    return s.replace(/\r?\n$/, "");
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const s = await rl.question("Senha de líder (mínimo 8 caracteres): ");
  rl.close();
  return s;
}

const senha = await lerSenha();
if (senha.length < 8) {
  console.error("A senha precisa ter pelo menos 8 caracteres.");
  process.exit(1);
}

const g = await criarGenese(nome, senha);
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pasta = path.join(raiz, "public", "celulas");
await mkdir(pasta, { recursive: true });
const arquivo = path.join(pasta, `${g.celula.id}.json`);
await writeFile(arquivo, JSON.stringify({ formato: "etapas-genese-1", cfg: g.envelopes.cfg, cont: g.envelopes.cont }));

console.log(`Célula "${nome}" criada.`);
console.log(`Gênese: ${path.relative(raiz, arquivo)}`);
console.log(`Token do link (secreto): ${g.celula.token}`);
console.log(`Link: https://SEU_USUARIO.github.io/SEU_REPOSITORIO/#c=${g.celula.token}`);
