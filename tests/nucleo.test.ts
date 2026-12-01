// Testes do núcleo (sem rede): rode com `npm test` (Node 22.18+ executa TypeScript direto).
import assert from "node:assert/strict";
import { test } from "node:test";
import * as A from "../src/lib/acoes.ts";
import { referenciaCompleta } from "../src/lib/biblia.ts";
import { abrirCofre, abrirToken, chaveDaCelula, criarGenese, pidDe, tokenDoEndereco } from "../src/lib/celula.ts";
import { montarConteudo } from "../src/lib/conteudo.ts";
import * as C from "../src/lib/crypto.ts";
import { agora, atrasado, mesclar, type Doc } from "../src/lib/doc.ts";
import { abrirEnvelope, verificarEnvelope } from "../src/lib/envelope.ts";
import type { Motor } from "../src/lib/motor.ts";
import { classificar, topicos } from "../src/lib/topicos.ts";
import { montarVisao } from "../src/lib/visao.ts";
import { calcularSequencia, diaLocal, nivelDe, semanaIso, XP_PADRAO } from "../src/lib/xp.ts";

test("documentos convergem em qualquer ordem", () => {
  const a: Doc = { x: [1, "a", 1], y: [5, "a", "velho"] };
  const b: Doc = { y: [7, "b", "novo"], z: [2, "b", true] };
  const ab = mesclar(a, b).doc;
  const ba = mesclar(b, a).doc;
  assert.deepEqual(ab, ba);
  assert.equal(ab.y[2], "novo");
  assert.equal(atrasado(b, ab), true);
  assert.equal(atrasado(ab, b), false);
  assert.equal(mesclar(ab, b).mudou, false);
});

test("relógio lógico nunca anda para trás", () => {
  const t1 = agora();
  const t2 = agora();
  assert.ok(t2 > t1);
});

test("canal ECDH é igual dos dois lados e assinatura confere", async () => {
  const a = await C.gerarParDh();
  const b = await C.gerarParDh();
  const sal = C.aleatorio(8);
  const kab = await C.canalCompartilhado(await C.importarDhPriv(a.priv), await C.importarDhPub(b.pub), sal, "t");
  const kba = await C.canalCompartilhado(await C.importarDhPriv(b.priv), await C.importarDhPub(a.pub), sal, "t");
  const cif = await C.cifrar(kab, new TextEncoder().encode("olá") as Uint8Array<ArrayBuffer>, "aad");
  assert.equal(new TextDecoder().decode(await C.decifrar(kba, cif, "aad")), "olá");
  await assert.rejects(() => C.decifrar(kba, cif, "outro"));
  const s = await C.gerarParAssinatura();
  const dados = new TextEncoder().encode("x") as Uint8Array<ArrayBuffer>;
  const sig = await C.assinar(await C.importarAssinaturaPriv(s.priv), dados);
  assert.ok(await C.verificar(await C.importarAssinaturaPub(s.pub), sig, dados));
  assert.ok(!(await C.verificar(await C.importarAssinaturaPub(a.pub as JsonWebKey), sig, dados)));
});

test("gênese: senha certa abre o cofre, errada não; envelopes conferem", async () => {
  const g = await criarGenese("Célula teste", "Senha-Forte-123");
  const cel = await abrirToken(g.celula.token);
  assert.equal(cel.id, g.celula.id);
  assert.equal(tokenDoEndereco(`#c=${g.celula.token}`), g.celula.token);
  const cofre = g.docs.cfg.vault[2] as Parameters<typeof abrirCofre>[1];
  assert.ok(await abrirCofre(cel, cofre, "Senha-Forte-123", g.publicas));
  assert.equal(await abrirCofre(cel, cofre, "senha-errada", g.publicas), null);
  const t = topicos(cel.base);
  const ver = await C.importarAssinaturaPub(g.publicas.sig);
  assert.ok(await verificarEnvelope(t.cfg, g.envelopes.cfg, ver));
  assert.ok(!(await verificarEnvelope(t.cont, g.envelopes.cfg, ver)), "assinatura presa ao tópico");
  const cont = await abrirEnvelope(t.cont, g.envelopes.cont, await chaveDaCelula(cel));
  assert.ok(cont);
  const conteudo = montarConteudo(cont);
  assert.equal(conteudo.etapas.length, 6);
  assert.equal(conteudo.etapas[3].pontos.find((p) => p.palavra === "EXCELÊNCIA")?.extra?.cards.length, 8);
  assert.equal(conteudo.etapas[5].pontos.length, 3);
  assert.ok(conteudo.etapas.every((e) => e.pontos.every((p) => p.perguntas.length === 2)));
  assert.ok(JSON.stringify(g.envelopes.cfg).length < 90_000);
  assert.ok(JSON.stringify(g.envelopes.cont).length < 90_000);
});

test("tópicos e referências bíblicas", () => {
  const t = topicos("ns/abc");
  assert.deepEqual(classificar("ns/abc", t.lresp("p1", "e2")), { tipo: "lresp", pid: "p1", etapa: "e2" });
  assert.deepEqual(classificar("ns/abc", t.resp("p1", "e2")), { tipo: "resp", pid: "p1", etapa: "e2" });
  assert.equal(classificar("ns/abc", "ns/abc/perfil/../x"), null);
  assert.equal(referenciaCompleta("1Rs 19:4-8"), "1 Reis 19:4-8");
  assert.equal(referenciaCompleta("Jo 14:6"), "João 14:6");
  assert.equal(referenciaCompleta("Êx 18:13-23"), "Êxodo 18:13-23");
});

test("níveis, semanas e sequência", () => {
  assert.equal(nivelDe(0).nome, "Semente");
  assert.equal(nivelDe(99).nome, "Semente");
  assert.equal(nivelDe(100).nome, "Broto");
  assert.equal(nivelDe(5000).nome, "Pomar");
  assert.equal(semanaIso("2026-12-01"), "2026-W49");
  assert.equal(semanaIso("2027-01-01"), "2026-W53");
  const dias = ["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06", "2026-11-07", "2026-11-09"];
  const s = calcularSequencia(dias, XP_PADRAO, "2026-11-10");
  assert.equal(s.max, 7);
  assert.equal(s.atual, 1);
  const xp = s.ganhos.reduce((n, g) => n + g.xp + g.bonus, 0);
  assert.equal(xp, 8 * 10 + 50);
});

/** Motor de mentira: só o necessário para as ações rodarem sem rede. */
async function motorFalso() {
  const g = await criarGenese("Teste", "x".repeat(12));
  const sig = await C.gerarParAssinatura();
  const pid = await pidDe(sig.pub);
  const t = topicos(g.celula.base);
  const docs = new Map<string, Doc>([
    [t.cfg, g.docs.cfg],
    [t.cont, g.docs.cont],
  ]);
  const m = {
    eu: { pid },
    t,
    papel: "jogador",
    doc: (topico: string) => docs.get(topico),
    escrever(topico: string, valores: Record<string, unknown>) {
      const d: Doc = { ...(docs.get(topico) ?? {}) };
      const ts = agora();
      for (const [k, v] of Object.entries(valores)) d[k] = [ts, "teste", v === undefined ? null : v];
      docs.set(topico, d);
    },
  };
  m.escrever(t.perfil(pid), { p: { nome: "Ana", cor: "#E0662F", sigPub: sig.pub, dhPub: sig.pub, criadoEm: Date.now() } });
  const visao = () => {
    const resp = new Map<string, Doc>();
    const lresp = new Map<string, Doc>();
    for (const [k, d] of docs) {
      if (k.startsWith(`${t.base}/resp/${pid}/`)) resp.set(k.split("/").pop()!, d);
      if (k.startsWith(`${t.base}/lider/${pid}/`)) lresp.set(k.split("/").pop()!, d);
    }
    return montarVisao(
      pid,
      { perfil: docs.get(t.perfil(pid)), priv: docs.get(t.priv(pid)), resp, lider: docs.get(t.lider(pid)), lresp },
      docs.get(t.aprov),
      docs.get(t.cfg),
      montarConteudo(docs.get(t.cont)),
    );
  };
  // ações do líder escrevem nos mesmos documentos
  return { m: m as unknown as Motor, pid, visao, conteudo: montarConteudo(docs.get(t.cont)) };
}

test("jornada do jogador: XP uma vez só, missão, termômetro e avanço", async () => {
  const { m, pid, visao, conteudo } = await motorFalso();
  assert.equal(visao().xp.total, 0);
  assert.equal(A.votar(m, "e1").xp, 20);
  assert.equal(A.votar(m, "e1").xp, 0, "XP de início é uma vez só");
  assert.equal(visao().etapaAtual, "e1");

  const e1 = conteudo.etapas[0];
  const [q1, q2] = e1.pontos[0].perguntas;
  let r = A.refletir(m, q1.id, "curta");
  assert.equal(r.xp, 5);
  assert.equal(r.missaoConcluida, false);
  r = A.refletir(m, q1.id, "Agora uma resposta bem mais longa que vinte caracteres");
  assert.equal(r.xp, 15, "bônus de escrita vem quando escreve 20+ caracteres");
  r = A.refletir(m, q1.id, "Editando de novo a resposta longa, sem ganhar mais XP");
  assert.equal(r.xp, 0);
  r = A.refletir(m, q2.id, "");
  assert.equal(r.xp, 5 + 25);
  assert.equal(r.missaoConcluida, true);
  let v = visao();
  assert.equal(v.missoes.get(e1.pontos[0].id)?.status, "concluida");
  assert.equal(v.etapas.get("e1")?.liberado, false);
  assert.ok(v.medalhas.some((x) => x.id === `m:${e1.pontos[0].id}`));
  assert.ok(v.medalhas.find((x) => x.id === "s:primeira")?.ganha);

  for (const p of e1.pontos.slice(1)) for (const q of p.perguntas) A.refletir(m, q.id, "");
  v = visao();
  assert.equal(v.etapas.get("e1")?.liberado, true);

  let t = A.responderTermometro(m, "e1", "metade");
  assert.equal(t.xp, 60);
  assert.equal(t.pedidoCriado, false);
  t = A.responderTermometro(m, "e1", "sim_80");
  assert.equal(t.xp, 40, "refazer paga só a diferença");
  assert.equal(t.pedidoCriado, true);
  t = A.responderTermometro(m, "e1", "sim_80");
  assert.equal(t.xp, 0);
  assert.equal(t.pedidoCriado, false, "não duplica pedido pendente");
  v = visao();
  const pedido = v.pedidos.find((p) => !p.decisao);
  assert.ok(pedido);
  const antes = v.xp.total;

  // líder aprova (o motor falso aceita qualquer escrita)
  A.decidirAvanco(m, pid, pedido!.id, "e1", "aprovado", "Parabéns!");
  v = visao();
  assert.equal(v.etapaAtual, "e2");
  assert.equal(v.xp.total, antes + 200);
  assert.ok(v.medalhas.find((x) => x.id === "s:avancou")?.ganha);
  assert.equal(v.notificacoes.filter((n) => !n.lida).length, 1);

  A.responderMembro(m, pid, q1.id, "Que bom ver você crescendo!");
  v = visao();
  assert.equal(v.naoLidas, 2);
  assert.equal(A.lerRespostaLider(m, q1.id).xp, 5);
  assert.equal(A.lerRespostaLider(m, q1.id).xp, 0);
  A.marcarLidas(m, v.notificacoes);
  assert.equal(visao().naoLidas, 0);

  A.darBonus(m, pid, 999, "Participou muito bem da célula");
  assert.equal(visao().grants.find((g) => g.acao === "bonus")?.valor, 50, "bônus limitado ao máximo");

  const xpAntes = visao().xp.total;
  A.zerar(m, ["xp"]);
  assert.equal(visao().xp.total, 0, "zerar XP");
  assert.ok(xpAntes > 0);
  assert.equal(visao().etapaAtual, "e2", "zerar XP não mexe na etapa");
  assert.equal(diaLocal().length, 10);
});
