// Teste de carga: 200 pessoas (200 aparelhos) numa sala do Discipulado Interativo, pelos relays.
// Cada "aparelho" é um motor de verdade (o mesmo do site), com as suas chaves e as suas conexões.
// O líder acompanha tudo; no fim, mede tempos, tamanhos e o que um celular novo precisa baixar.
//
// Rode com brokers locais (não use os relays públicos para isto):
//   RELAYS=ws://127.0.0.1:18831/mqtt,ws://127.0.0.1:18832/mqtt node tests/carga.integracao.ts
// CARGA_N muda a quantidade de pessoas (padrão 200).
import assert from "node:assert/strict";
import mqtt from "mqtt";
import * as Acoes from "../src/lib/acoes.ts";
import { criarGenese } from "../src/lib/celula.ts";
import { montarConteudo, type Pergunta } from "../src/lib/conteudo.ts";
import { LIMITE_ENVELOPE } from "../src/lib/envelope.ts";
import { Motor } from "../src/lib/motor.ts";
import type { Resultado } from "../src/lib/pontos.ts";
import { Relay } from "../src/lib/relay.ts";
import { montarVisao, passosDaEtapa, respostasLiberadas, zeramentos } from "../src/lib/visao.ts";

const N = Number(process.env.CARGA_N ?? 200);
const LOTE = 20;
const URLS = (process.env.RELAYS ?? "").split(",").filter(Boolean);
if (!URLS.length || URLS.some((u) => !/^ws:\/\/(127\.0\.0\.1|localhost)/.test(u))) {
  console.error("Use brokers locais: RELAYS=ws://127.0.0.1:18831/mqtt,ws://127.0.0.1:18832/mqtt");
  process.exit(2);
}

const inicio = Date.now();
const log = (...a: unknown[]) => console.log(`[${((Date.now() - inicio) / 1000).toFixed(1)}s]`, ...a);
const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function esperar(desc: string, cond: () => boolean, ms = 180_000): Promise<number> {
  const t0 = Date.now();
  while (!cond()) {
    if (Date.now() - t0 > ms) throw new Error(`Tempo esgotado esperando: ${desc}`);
    await dormir(250);
  }
  const dt = Date.now() - t0;
  log("ok:", desc, `(${(dt / 1000).toFixed(1)} s)`);
  return dt;
}

// ------------------------------------------------------------------ medidas (sem mudar o site)
const pub = { n: 0, bytes: 0, maior: 0, maiorTopico: "" };
const recebido = new WeakMap<object, { msgs: number; bytes: number; pres: number }>();
const publicarOriginal = Relay.prototype.publicar;
Relay.prototype.publicar = function (this: Relay, topico: string, carga: string, opcoes?: Parameters<Relay["publicar"]>[2]) {
  pub.n++;
  pub.bytes += carga.length;
  if (carga.length > pub.maior) {
    pub.maior = carga.length;
    pub.maiorTopico = topico;
  }
  return publicarOriginal.call(this, topico, carga, opcoes);
};
const proto = Relay.prototype as unknown as { conectar(url: string, idx: number): mqtt.MqttClient };
const conectarOriginal = proto.conectar;
proto.conectar = function (this: object, url: string, idx: number) {
  const c = conectarOriginal.call(this, url, idx);
  c.on("message", (t: string, carga: Uint8Array) => {
    let r = recebido.get(this);
    if (!r) recebido.set(this, (r = { msgs: 0, bytes: 0, pres: 0 }));
    r.msgs++;
    r.bytes += carga.length;
    if (t.endsWith("/pres")) r.pres++;
  });
  return c;
};
const relayDe = (m: Motor) => (m as unknown as { relay: object | null }).relay;
const recebidoPor = (m: Motor) => recebido.get(relayDe(m) ?? {}) ?? { msgs: 0, bytes: 0, pres: 0 };
const brutosKB = (m: Motor) => {
  const b = (m as unknown as { brutos: Map<string, unknown> }).brutos;
  return JSON.stringify(Object.fromEntries(b)).length / 1024;
};
const erros: string[] = [];
const kb = (n: number) => `${(n / 1024).toFixed(0)} KB`;
const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;

const visaoDe = (m: Motor, pid: string) => montarVisao(pid, m.docsDoMembro(pid), m.doc(m.t.cfg), montarConteudo(m.doc(m.t.cont)));
const liberadasDe = (m: Motor) => respostasLiberadas(m.docsLib().values(), zeramentos(m.doc(m.t.cfg)));

const g = await criarGenese("Carga", ["Lider Da Carga 1"]);
log(`sala de carga ${g.celula.id}, ${N} pessoas, ${URLS.length} relays`);
const motores: Motor[] = [];
const resumo: Array<[string, string]> = [];
const cpu0 = process.cpuUsage();
try {
  const lider = await Motor.abrir(g.celula, URLS);
  motores.push(lider);
  lider.aoEvento((e) => e.tipo === "erro" && erros.push(`líder: ${e.mensagem}`));
  await lider.assumirLideranca(g.segredos, g.docs);
  lider.conectar();
  await esperar("líder conectado", () => lider.conexao.conectados === URLS.length);

  const conteudo = montarConteudo(lider.doc(lider.t.cont));
  const e1 = conteudo.etapas[0];
  const passos = passosDaEtapa(e1);
  const alt = passos.find((p) => p.pergunta.tipo === "alternativas")?.pergunta as Pergunta & { opcoes: string[] };
  const livre = passos.find((p) => p.pergunta.tipo === "livre")?.pergunta;
  assert.ok(alt && livre, "a etapa de exemplo tem alternativas e resposta livre");

  // 1) 200 pessoas chegam em lotes de 20 (como num encontro: todo mundo escaneando o QR Code)
  const membros: Motor[] = [];
  const entrada: number[] = [];
  const tChegada = Date.now();
  for (let l = 0; l < N; l += LOTE) {
    await Promise.all(
      Array.from({ length: Math.min(LOTE, N - l) }, async (_, k) => {
        const i = l + k;
        const t0 = Date.now();
        const m = await Motor.abrir(g.celula, URLS);
        motores.push(m);
        membros[i] = m;
        m.aoEvento((e) => e.tipo === "erro" && erros.push(`membro ${i}: ${e.mensagem}`));
        m.conectar();
        while (!m.temConfiguracao()) await dormir(100);
        await m.criarJogador(`Pessoa ${String(i + 1).padStart(3, "0")}`, ["#00E067", "#FFFFFF", "#FFB648"][i % 3]);
        Acoes.escolherEtapa(m, e1.id);
        entrada.push(Date.now() - t0);
      }),
    );
    await dormir(1_500);
  }
  entrada.sort((a, b) => a - b);
  log(`chegada: ${N} aparelhos entraram em ${((Date.now() - tChegada) / 1000).toFixed(1)} s`);
  resumo.push(["Entrar na sala (do link até poder jogar)", `mediana ${(entrada[N >> 1] / 1000).toFixed(1)} s · pior ${(entrada[N - 1] / 1000).toFixed(1)} s`]);
  const pids = membros.map((m) => m.eu!.pid);

  // 2) o líder vê as 200 na 1ª pergunta
  const q1 = passos[0].pergunta.id;
  let dt = await esperar(`líder vê as ${N} pessoas na 1ª pergunta`, () => pids.every((p) => visaoDe(lider, p).posicao?.perguntaId === q1));
  resumo.push([`Líder vê as ${N} pessoas no painel`, `${(dt / 1000).toFixed(1)} s depois do último entrar`]);

  // 3) todas respondem a pergunta de alternativas e a livre
  const tResp = Date.now();
  for (const [i, m] of membros.entries()) {
    Acoes.irPara(m, e1.id, alt.id);
    assert.ok(Acoes.responderPergunta(m, alt.id, { o: i % alt.opcoes.length }));
    assert.ok(Acoes.responderPergunta(m, livre!.id, { t: `Resposta livre da pessoa ${i + 1}` }));
  }
  dt = await esperar(`líder recebe as ${N * 2} respostas`, () =>
    pids.every((p) => {
      const v = visaoDe(lider, p);
      return v.respostas.get(alt.id)?.o !== undefined && !!v.respostas.get(livre!.id)?.t;
    }),
  );
  resumo.push([`Líder recebe as ${N * 2} respostas`, `${((Date.now() - tResp) / 1000).toFixed(1)} s`]);

  // 4) o líder revela a alternativa certa: chega a todos, e quem acertou ganha os pontos
  const certa = 0;
  const tRev = Date.now();
  Acoes.enviarResposta(lider, alt.id, "Explicação da resposta", certa);
  await esperar(`as ${N} pessoas recebem a revelação`, () => membros.every((m) => liberadasDe(m).get(alt.id)?.c === certa));
  resumo.push([`Revelação chega às ${N} pessoas`, `${((Date.now() - tRev) / 1000).toFixed(1)} s`]);
  for (const m of membros) Acoes.registrarAcertos(m);
  const acertaram = pids.filter((_, i) => i % alt.opcoes.length === certa);
  dt = await esperar(`líder vê os pontos de quem acertou (${acertaram.length})`, () =>
    pids.every((p, i) => (visaoDe(lider, p).acertos > 0) === (i % alt.opcoes.length === certa)),
  );

  // 5) pergunta final da etapa
  const resultados: Resultado[] = ["sim_80", "metade", "menos_metade"];
  const tFim = Date.now();
  for (const [i, m] of membros.entries()) {
    Acoes.irPara(m, e1.id, null);
    assert.equal(Acoes.responderFinal(m, e1.id, resultados[i % 3]).repetida, false);
  }
  await esperar(`líder vê as ${N} respostas finais`, () => pids.every((p, i) => visaoDe(lider, p).finalDaRodada?.resultado === resultados[i % 3]));
  resumo.push([`Líder recebe as ${N} respostas finais`, `${((Date.now() - tFim) / 1000).toFixed(1)} s`]);

  // 6) presença: em ~20 s o líder vê todo mundo online
  dt = await esperar(`líder vê as ${N} pessoas online`, () => pids.every((p) => lider.estaOnline(p)), 60_000);
  const amostra = membros[0];
  const pres0 = recebidoPor(amostra).pres;
  const presL0 = recebidoPor(lider).pres;
  await dormir(30_000);
  const presPorSeg = (recebidoPor(amostra).pres - pres0) / 30;
  resumo.push(["Avisos de presença por segundo", `celular de membro ${presPorSeg.toFixed(1)} · celular do líder ${((recebidoPor(lider).pres - presL0) / 30).toFixed(1)}`]);

  // 7) o painel do líder: quanto custa montar a lista das 200 pessoas (uma "renderização")
  const t7 = performance.now();
  for (let k = 0; k < 5; k++) for (const p of pids) visaoDe(lider, p);
  resumo.push([`Painel do líder (montar as ${N} pessoas)`, `${((performance.now() - t7) / 5).toFixed(0)} ms por vez neste computador`]);

  // 8) um celular novo chega agora: quanto tempo e quantos dados até ver todo mundo
  const r0 = Date.now();
  const novo = await Motor.abrir(g.celula, URLS);
  motores.push(novo);
  novo.conectar();
  await esperar(`celular novo vê as ${N} pessoas`, () => novo.temConfiguracao() && novo.perfis().length === N);
  await dormir(3_000);
  const rn = recebidoPor(novo);
  resumo.push(["Celular que chega depois (vê todo mundo)", `${((Date.now() - r0 - 3_000) / 1000).toFixed(1)} s · baixa ${mb(rn.bytes)} (2 relays)`]);

  // 9) tamanhos
  resumo.push(["Maior mensagem publicada", `${kb(pub.maior)} (${pub.maiorTopico.slice(lider.t.base.length + 1)}) · limite ${kb(LIMITE_ENVELOPE)}`]);
  resumo.push(["Guardado no celular do líder", `${brutosKB(lider).toFixed(0)} KB (limite do navegador ~5 MB)`]);
  resumo.push(["Guardado no celular de um membro", `${brutosKB(amostra).toFixed(0)} KB`]);
  const cpu = process.cpuUsage(cpu0);
  resumo.push([`CPU deste computador simulando os ${N + 2} aparelhos`, `${((cpu.user + cpu.system) / 1e6).toFixed(0)} s`]);
  assert.ok(pub.maior <= LIMITE_ENVELOPE, "nenhuma mensagem passou do limite");
  assert.deepEqual(erros, [], "nenhum aparelho deu erro");
  log("TUDO CERTO ✔");
} finally {
  console.log("\nResumo (" + N + " pessoas):");
  for (const [k, v] of resumo) console.log(`  - ${k}: ${v}`);
  if (erros.length) console.log("  - Erros:", erros.slice(0, 5));
  const topicos = new Set<string>();
  for (const m of motores) {
    for (const t of m.docs.keys()) topicos.add(t);
    m.fechar();
  }
  await apagarRetidos([...topicos]);
  log(`limpeza: ${topicos.size} tópicos apagados`);
  setTimeout(() => process.exit(process.exitCode ?? 0), 300);
}

/** Apaga mensagens retidas nos relays (publica carga vazia com retain). */
async function apagarRetidos(topicos: string[]) {
  await Promise.all(
    URLS.map(
      (url) =>
        new Promise<void>((res) => {
          const c = mqtt.connect(url, { connectTimeout: 15_000, reconnectPeriod: 0 });
          const fim = setTimeout(() => {
            c.end(true);
            res();
          }, 30_000);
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
