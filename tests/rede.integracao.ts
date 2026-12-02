// Teste de ponta a ponta pelos relays públicos de verdade (EMQX e Mosquitto).
// Simula um líder e dois aparelhos de jogadores numa célula descartável e limpa tudo no fim.
// Rode com: node tests/rede.integracao.ts
// (para testar com brokers locais: RELAYS=ws://127.0.0.1:1883/mqtt,ws://127.0.0.1:1884/mqtt node tests/rede.integracao.ts)
import assert from "node:assert/strict";
import mqtt from "mqtt";
import * as Acoes from "../src/lib/acoes.ts";
import { criarGenese } from "../src/lib/celula.ts";
import { montarConteudo } from "../src/lib/conteudo.ts";
import { Motor } from "../src/lib/motor.ts";
import { RELAYS_PADRAO } from "../src/lib/relay.ts";
import { buscarSala, chaveDaSala, selarSala } from "../src/lib/sala.ts";
import { montarVisao, passosDaEtapa, respostasLiberadas, statusDe, zeramentos } from "../src/lib/visao.ts";

const SENHAS = ["Lider Um Teste", "LiderDoisTeste"];
const inicio = Date.now();
const log = (...a: unknown[]) => console.log(`[${((Date.now() - inicio) / 1000).toFixed(1)}s]`, ...a);

async function esperar(desc: string, cond: () => boolean, ms = 25_000) {
  const t0 = Date.now();
  while (!cond()) {
    if (Date.now() - t0 > ms) throw new Error(`Tempo esgotado esperando: ${desc}`);
    await new Promise((r) => setTimeout(r, 200));
  }
  log("ok:", desc, `(${Date.now() - t0} ms)`);
}

const visaoDe = (m: Motor, pid: string) =>
  montarVisao(pid, m.docsDoMembro(pid), m.doc(m.t.cfg), montarConteudo(m.doc(m.t.cont)));
const liberadasDe = (m: Motor) => respostasLiberadas(m.docsLib().values(), zeramentos(m.doc(m.t.cfg)));

const URLS = process.env.RELAYS ? process.env.RELAYS.split(",").filter(Boolean) : RELAYS_PADRAO;

const SALA = { celula: "Célula Teste", setor: "9", unidade: "Integração" };
const SENHA_SALA = "sala de teste 123";
const ks = await chaveDaSala(SALA, SENHA_SALA);
const g = await criarGenese("Célula de teste", SENHAS, "genese", async (celula) => ({
  sala: { ...SALA, topico: ks.topico, env: await selarSala(ks.chave, ks.topico, { ...SALA, token: celula.token, criadoEm: Date.now() }) },
}));
log("célula", g.celula.id);
const motores: Motor[] = [];
try {
  // Líder cria a célula e publica configuração e conteúdo.
  const lider = await Motor.abrir(g.celula, URLS);
  motores.push(lider);
  await lider.assumirLideranca(g.segredos, g.docs);
  lider.conectar();
  await esperar("líder conectado a um relay", () => lider.conexao.conectados > 0);

  // Sala fechada: com o nome e a senha certos, qualquer aparelho acha o link; com a senha errada, não.
  const achada = await buscarSala(ks.topico, ks.chave, URLS);
  assert.equal(achada.status === "achou" ? achada.dados.token : achada.status, g.celula.token);
  const outra = await chaveDaSala(SALA, "senha errada 999");
  assert.equal((await buscarSala(outra.topico, outra.chave, URLS, { espera: 2_500 })).status, "nao-achou");
  log("ok: sala fechada achada pelo nome e senha (e não com senha errada)");

  // Jogador num aparelho novo recebe a célula pelos relays (mensagens retidas).
  const ana = await Motor.abrir(g.celula, URLS);
  motores.push(ana);
  ana.conectar();
  await esperar("jogador recebeu configuração e conteúdo", () => ana.temConfiguracao());
  await ana.criarJogador("Ana Teste", "#00E067");
  const pid = ana.eu!.pid;
  const conteudo = montarConteudo(ana.doc(ana.t.cont));
  const e1 = conteudo.etapas[0];
  const passos = passosDaEtapa(e1);
  Acoes.escolherEtapa(ana, e1.id);

  // Líder vê a Ana na primeira pergunta, esperando a resposta.
  await esperar("líder vê a Ana na 1ª pergunta", () => visaoDe(lider, pid).posicao?.perguntaId === passos[0].pergunta.id);
  assert.equal(statusDe(visaoDe(lider, pid), liberadasDe(lider)), "esperando");

  // Líder envia a resposta; a Ana recebe em tempo real.
  Acoes.enviarResposta(lider, passos[0].pergunta.id, "Ele morreu no meu lugar e ressuscitou.");
  await esperar("Ana recebe a resposta do líder", () => liberadasDe(ana).has(passos[0].pergunta.id));

  // Ana anda pelas perguntas e responde a pergunta final.
  Acoes.irPara(ana, e1.id, passos[1].pergunta.id);
  await esperar("líder vê a Ana na 2ª pergunta", () => visaoDe(lider, pid).posicao?.indice === 1);
  Acoes.irPara(ana, e1.id, null);
  const r = Acoes.responderFinal(ana, e1.id, "sim_80");
  assert.equal(r.repetida, false);
  await esperar("líder vê a resposta final e os pontos da Ana", () => {
    const v = visaoDe(lider, pid);
    return v.finalDaRodada?.resultado === "sim_80" && v.pontos === r.pontos;
  });

  // Um terceiro aparelho (jogador novo) vê a Ana no caminho, mas não a resposta final dela.
  const bia = await Motor.abrir(g.celula, URLS);
  motores.push(bia);
  bia.conectar();
  await esperar("aparelho novo vê a Ana no caminho", () => bia.perfis().some((p) => p.pid === pid));
  await esperar("e vê que a Ana terminou a etapa 1", () => visaoDe(bia, pid).posicao?.concluida === true);
  assert.equal(visaoDe(bia, pid).finalDaRodada, undefined, "outros jogadores não leem a resposta final");

  // Senhas de líder num aparelho novo: errada não entra, qualquer uma das certas entra e lê tudo.
  assert.equal(await bia.entrarComoLider("senha errada"), "senha");
  assert.equal(await bia.entrarComoLider("liderdoisteste"), "ok");
  await esperar("novo líder lê a resposta final da Ana", () => visaoDe(bia, pid).finalDaRodada?.resultado === "sim_80");

  // Presença online
  await esperar("líder vê a Ana online", () => lider.estaOnline(pid), 40_000);

  // Nova rodada: a Ana volta para a 1ª pergunta e a resposta enviada some.
  Acoes.novaRodada(lider);
  await esperar("Ana volta para a 1ª pergunta", () => visaoDe(ana, pid).posicao?.indice === 0 && liberadasDe(ana).size === 0);

  // Auto-cura: os relays "perdem" as mensagens retidas da Ana; os aparelhos reenviam sozinhos.
  const daAna = [...ana.docs.keys()].filter((t) => t.includes(`/${pid}`));
  await apagarRetidos(daAna);
  log(`apagados ${daAna.length} documentos da Ana nos relays`);
  await new Promise((r) => setTimeout(r, 9_000));
  const caio = await Motor.abrir(g.celula, URLS);
  motores.push(caio);
  caio.conectar();
  await esperar("aparelho novo recebe a configuração", () => caio.temConfiguracao());
  assert.equal(await caio.entrarComoLider(SENHAS[0]), "ok");
  await esperar("relays recuperaram os pontos da Ana (auto-cura)", () => visaoDe(caio, pid).pontos === r.pontos);
  log("TUDO CERTO ✔");
} finally {
  const topicos = new Set<string>([ks.topico]);
  for (const m of motores) {
    for (const t of m.docs.keys()) topicos.add(t);
    m.fechar();
  }
  await apagarRetidos([...topicos]);
  log(`limpeza: ${topicos.size} tópicos apagados`);
  setTimeout(() => process.exit(process.exitCode ?? 0), 300);
}

/** Apaga mensagens retidas nos dois relays (publica carga vazia com retain). */
async function apagarRetidos(topicos: string[]) {
  await Promise.all(
    URLS.map(
      (url) =>
        new Promise<void>((res) => {
          const c = mqtt.connect(url, { connectTimeout: 15_000, reconnectPeriod: 0 });
          const fim = setTimeout(() => {
            c.end(true);
            res();
          }, 20_000);
          c.on("connect", () => {
            let n = topicos.length;
            if (!n) return res();
            for (const t of topicos)
              c.publish(t, "", { qos: 1, retain: true }, () => {
                if (--n === 0) {
                  clearTimeout(fim);
                  c.end();
                  res();
                }
              });
          });
        }),
    ),
  );
}
