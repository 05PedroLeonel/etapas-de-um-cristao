// Teste de ponta a ponta pelos relays públicos de verdade (EMQX e Mosquitto).
// Simula um líder e dois aparelhos de jogadores numa célula descartável e limpa tudo no fim.
// Rode com: node tests/rede.integracao.ts
import assert from "node:assert/strict";
import mqtt from "mqtt";
import * as Acoes from "../src/lib/acoes.ts";
import { criarGenese } from "../src/lib/celula.ts";
import { montarConteudo } from "../src/lib/conteudo.ts";
import { Motor } from "../src/lib/motor.ts";
import { RELAYS_PADRAO } from "../src/lib/relay.ts";
import { montarVisao } from "../src/lib/visao.ts";

const SENHA = "senha-de-teste-123";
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
  montarVisao(pid, m.docsDoMembro(pid), m.doc(m.t.aprov), m.doc(m.t.cfg), montarConteudo(m.doc(m.t.cont)));

const g = await criarGenese("Célula de teste", SENHA);
log("célula", g.celula.id);
const motores: Motor[] = [];
try {
  // Líder cria a célula e publica configuração e conteúdo.
  const lider = await Motor.abrir(g.celula);
  motores.push(lider);
  await lider.assumirLideranca(g.segredos, g.docs);
  lider.conectar();
  await esperar("líder conectado a um relay", () => lider.conexao.conectados > 0);

  // Jogador num aparelho novo recebe a célula pelos relays (mensagens retidas).
  const ana = await Motor.abrir(g.celula);
  motores.push(ana);
  ana.conectar();
  await esperar("jogador recebeu configuração e conteúdo", () => ana.temConfiguracao());
  await ana.criarJogador("Ana Teste", "#E0662F");
  const pid = ana.eu!.pid;
  const conteudo = montarConteudo(ana.doc(ana.t.cont));
  const e1 = conteudo.etapas[0];
  Acoes.votar(ana, e1.id);
  const q1 = e1.pontos[0].perguntas[0];
  Acoes.refletir(ana, q1.id, "Ele deu a vida por mim, e isso muda tudo.");

  // Líder vê perfil, voto e resposta (decifra com a chave dos líderes).
  await esperar("líder vê a resposta da Ana", () => visaoDe(lider, pid).reflexoes.get(q1.id)?.texto.startsWith("Ele deu") ?? false);
  await esperar("líder vê a etapa e o XP da Ana", () => {
    const v = visaoDe(lider, pid);
    return v.etapaAtual === e1.id && v.xp.total === visaoDe(ana, pid).xp.total;
  });

  // Líder responde; a Ana recebe em tempo real.
  Acoes.responderMembro(lider, pid, q1.id, "Amém! Que bom que você enxergou isso.");
  await esperar("Ana recebe a resposta do líder", () => visaoDe(ana, pid).respostasLider.has(q1.id));
  assert.equal(visaoDe(ana, pid).naoLidas, 1);

  // Completa a etapa 1, termômetro FIRME, pedido de avanço e aprovação.
  for (const p of e1.pontos) for (const q of p.perguntas) if (q.id !== q1.id) Acoes.refletir(ana, q.id, "");
  const t = Acoes.responderTermometro(ana, e1.id, "sim_80");
  assert.equal(t.pedidoCriado, true);
  await esperar("líder vê o pedido de avanço", () => visaoDe(lider, pid).pedidos.some((p) => !p.decisao));
  const pedido = visaoDe(lider, pid).pedidos.find((p) => !p.decisao)!;
  Acoes.decidirAvanco(lider, pid, pedido.id, e1.id, "aprovado", "Bora pra próxima!");
  await esperar("Ana avança para a etapa 2", () => visaoDe(ana, pid).etapaAtual === conteudo.etapas[1].id);
  assert.ok(visaoDe(ana, pid).medalhas.find((m) => m.id === "s:avancou")?.ganha);

  // Um terceiro aparelho (jogador novo) vê a Ana na etapa 2 no mapa.
  const bia = await Motor.abrir(g.celula);
  motores.push(bia);
  bia.conectar();
  await esperar("aparelho novo vê a Ana no mapa", () => bia.perfis().some((p) => p.pid === pid));
  await esperar("e vê a Ana na etapa 2", () => visaoDe(bia, pid).etapaAtual === conteudo.etapas[1].id);
  assert.equal(visaoDe(bia, pid).reflexoes.size, 0, "outros jogadores não leem as respostas");

  // Senha de líder num aparelho novo: errada não entra, certa entra e lê tudo.
  assert.equal(await bia.entrarComoLider("senha errada"), "senha");
  assert.equal(await bia.entrarComoLider(SENHA), "ok");
  if (process.argv.includes("--depurar")) {
    await new Promise((r) => setTimeout(r, 8000));
    const b = bia as unknown as Record<string, Map<string, unknown>>;
    const curto = (k: string) => k.split("/").slice(3).join("/");
    log("papel", bia.papel, "conexao", bia.conexao);
    log("docs", [...bia.docs.keys()].map(curto));
    log("brutos", b.brutos.size, "pendentes", [...b.pendentes.keys()].map(curto));
  }
  await esperar("novo líder lê as respostas da Ana", () => (visaoDe(bia, pid).reflexoes.get(q1.id)?.texto ?? "").length > 0);

  // Presença online
  await esperar("líder vê a Ana online", () => lider.estaOnline(pid), 40_000);

  // Auto-cura: os relays "perdem" as mensagens retidas da Ana; os aparelhos reenviam sozinhos.
  const daAna = [...ana.docs.keys()].filter((t) => t.includes(`/${pid}`));
  await apagarRetidos(daAna);
  log(`apagados ${daAna.length} documentos da Ana nos relays`);
  await new Promise((r) => setTimeout(r, 9_000));
  const caio = await Motor.abrir(g.celula);
  motores.push(caio);
  caio.conectar();
  await esperar("aparelho novo recebe a configuração", () => caio.temConfiguracao());
  assert.equal(await caio.entrarComoLider(SENHA), "ok");
  await esperar(
    "relays recuperaram as respostas da Ana (auto-cura)",
    () => (visaoDe(caio, pid).reflexoes.get(q1.id)?.texto ?? "").length > 0 && visaoDe(caio, pid).xp.total > 0,
  );
  log("TUDO CERTO ✔");
} finally {
  const topicos = new Set<string>();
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
    RELAYS_PADRAO.map(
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
