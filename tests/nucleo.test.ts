// Testes do núcleo (sem rede): rode com `npm test` (Node 22.18+ executa TypeScript direto).
import assert from "node:assert/strict";
import { test } from "node:test";
import * as A from "../src/lib/acoes.ts";
import { referenciaCompleta } from "../src/lib/biblia.ts";
import {
  abrirAlgumCofre,
  abrirCofre,
  abrirToken,
  chaveDaCelula,
  cofresDe,
  criarGenese,
  normalizarSenha,
  pidDe,
  tokenDoEndereco,
} from "../src/lib/celula.ts";
import { montarConteudo } from "../src/lib/conteudo.ts";
import * as C from "../src/lib/crypto.ts";
import { agora, atrasado, mesclar, type Doc } from "../src/lib/doc.ts";
import { abrirEnvelope, verificarEnvelope } from "../src/lib/envelope.ts";
import { sugestaoDeResposta } from "../src/lib/gabarito.ts";
import type { Motor } from "../src/lib/motor.ts";
import { PONTOS_PADRAO } from "../src/lib/pontos.ts";
import { classificar, topicos } from "../src/lib/topicos.ts";
import { montarVisao, passosDaEtapa, respostasLiberadas, statusDe, zeramentos } from "../src/lib/visao.ts";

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

test("gênese com várias senhas: cada uma abre, errada não; envelopes conferem", async () => {
  const g = await criarGenese("Célula teste", ["Senha-Forte-123", "Outra Senha Ção"]);
  const cel = await abrirToken(g.celula.token);
  assert.equal(cel.id, g.celula.id);
  assert.equal(tokenDoEndereco(`#c=${g.celula.token}`), g.celula.token);
  const cofres = cofresDe(g.docs.cfg);
  assert.equal(cofres.length, 2);
  assert.ok(await abrirCofre(cel, cofres[0], "Senha-Forte-123", g.publicas));
  assert.ok(await abrirCofre(cel, cofres[0], "senha-forte-123", g.publicas), "não diferencia maiúsculas");
  assert.equal((await abrirAlgumCofre(cel, cofres, "outrasenhacao", g.publicas))?.indice, 1, "sem espaços e acentos");
  assert.equal(await abrirAlgumCofre(cel, cofres, "senha-errada", g.publicas), null);
  assert.equal(normalizarSenha(" Maria  Silvá "), "mariasilva");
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
  assert.ok(
    [...conteudo.pergunta.keys()].every((id) => !!sugestaoDeResposta(id)),
    "toda pergunta inicial tem resposta sugerida para o líder",
  );
  assert.ok(JSON.stringify(g.envelopes.cfg).length < 90_000);
  assert.ok(JSON.stringify(g.envelopes.cont).length < 90_000);
});

test("célula antiga (um cofre só, senha exata) continua abrindo", async () => {
  const g = await criarGenese("Antiga", "senha-antiga-123");
  const semNormalizar = { ...cofresDe(g.docs.cfg)[0] };
  delete semNormalizar.n;
  const antigo: Doc = { ...g.docs.cfg, vault: [1, "x", semNormalizar] };
  delete antigo.vaults;
  const cofres = cofresDe(antigo);
  assert.equal(cofres.length, 1);
  const cel = await abrirToken(g.celula.token);
  assert.ok(await abrirAlgumCofre(cel, cofres, "senha-antiga-123", g.publicas));
  assert.equal(await abrirAlgumCofre(cel, cofres, "SENHA-ANTIGA-123", g.publicas), null, "antiga diferencia maiúsculas");
});

test("tópicos e referências bíblicas", () => {
  const t = topicos("ns/abc");
  assert.deepEqual(classificar("ns/abc", t.lresp("p1", "e2")), { tipo: "lresp", pid: "p1", etapa: "e2" });
  assert.deepEqual(classificar("ns/abc", t.lib("e2")), { tipo: "lib", etapa: "e2" });
  assert.equal(classificar("ns/abc", "ns/abc/perfil/../x"), null);
  assert.equal(referenciaCompleta("1Rs 19:4-8"), "1 Reis 19:4-8");
  assert.equal(referenciaCompleta("Jo 14:6"), "João 14:6");
  assert.equal(referenciaCompleta("Êx 18:13-23"), "Êxodo 18:13-23");
});

/** Motor de mentira: só o necessário para as ações rodarem sem rede (aceita escrita de qualquer um). */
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
  m.escrever(t.perfil(pid), { p: { nome: "Ana", cor: "#00E067", sigPub: sig.pub, dhPub: sig.pub, criadoEm: Date.now() } });
  const conteudo = () => montarConteudo(docs.get(t.cont));
  const visao = () => montarVisao(pid, { perfil: docs.get(t.perfil(pid)), priv: docs.get(t.priv(pid)) }, docs.get(t.cfg), conteudo());
  const liberadas = () =>
    respostasLiberadas(
      [...docs.entries()].filter(([k]) => k.startsWith(`${t.base}/lib/`)).map(([, d]) => d),
      zeramentos(docs.get(t.cfg)),
    );
  return { m: m as unknown as Motor, visao, liberadas, conteudo: conteudo() };
}

test("rodada: escolher etapa, esperar a resposta do líder, pergunta final e pontos", async () => {
  const { m, visao, liberadas, conteudo } = await motorFalso();
  assert.equal(visao().etapaId, null);
  assert.equal(statusDe(visao(), liberadas()), "escolhendo");

  const e1 = conteudo.etapas[0];
  const passos = passosDaEtapa(e1);
  assert.equal(passos.length, 8);
  A.escolherEtapa(m, e1.id);
  let v = visao();
  assert.equal(v.etapaId, e1.id);
  assert.equal(v.posicao?.indice, 0);
  assert.equal(v.posicao?.perguntaId, passos[0].pergunta.id);
  assert.equal(statusDe(v, liberadas()), "esperando");

  // O líder envia a resposta da primeira pergunta: o membro vê.
  A.enviarResposta(m, passos[0].pergunta.id, "  Ele morreu no meu lugar.  ");
  assert.equal(liberadas().get(passos[0].pergunta.id)?.texto, "Ele morreu no meu lugar.");
  assert.equal(statusDe(visao(), liberadas()), "liberada");

  A.irPara(m, e1.id, passos[3].pergunta.id);
  v = visao();
  assert.equal(v.posicao?.indice, 3);
  assert.equal(v.posicao?.pontoId, passos[3].ponto.id);
  assert.equal(statusDe(v, liberadas()), "esperando");

  A.irPara(m, e1.id, null);
  assert.equal(statusDe(visao(), liberadas()), "final");
  let r = A.responderFinal(m, e1.id, "metade");
  assert.deepEqual(r, { pontos: PONTOS_PADRAO.metade, repetida: false });
  r = A.responderFinal(m, e1.id, "sim_80");
  assert.equal(r.repetida, true, "uma vez por rodada");
  v = visao();
  assert.equal(v.pontos, PONTOS_PADRAO.metade);
  assert.equal(v.finalDaRodada?.resultado, "metade");
  assert.equal(statusDe(v, liberadas()), "terminou");

  // Nova rodada: volta para a 1ª pergunta, respostas enviadas somem, pontos ficam.
  A.novaRodada(m);
  v = visao();
  assert.equal(v.posicao?.indice, 0);
  assert.equal(v.posicao?.concluida, false);
  assert.equal(v.finalDaRodada, undefined);
  assert.equal(liberadas().size, 0);
  assert.equal(v.pontos, PONTOS_PADRAO.metade);
  assert.equal(A.responderFinal(m, e1.id, "sim_80").pontos, PONTOS_PADRAO.sim);
  assert.equal(visao().pontos, PONTOS_PADRAO.metade + PONTOS_PADRAO.sim);

  // Pontos configuráveis e zeráveis
  A.salvarConfigPontos(m, { sim: 5, metade: 3, menos: 1 });
  A.novaRodada(m);
  assert.equal(A.responderFinal(m, e1.id, "menos_metade").pontos, 1);
  A.zerar(m, ["xp"]);
  assert.equal(visao().pontos, 0);
  assert.equal(visao().etapaId, e1.id, "zerar pontos não mexe na etapa");

  // Trocar de etapa vai para a primeira pergunta da nova etapa
  const e2 = conteudo.etapas[1];
  A.escolherEtapa(m, e2.id);
  v = visao();
  assert.equal(v.etapaId, e2.id);
  assert.equal(v.posicao?.perguntaId, passosDaEtapa(e2)[0].pergunta.id);
  A.zerar(m, ["votos"]);
  assert.equal(visao().etapaId, null);
});
