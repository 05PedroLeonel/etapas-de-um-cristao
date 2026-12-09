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
import { conteudoInicial, diferencasDoInicial, montarConteudo, perguntasBase, PONTOS_PERGUNTA } from "../src/lib/conteudo.ts";
import * as C from "../src/lib/crypto.ts";
import { agora, atrasado, mesclar, type Doc } from "../src/lib/doc.ts";
import { abrirEnvelope, verificarEnvelope } from "../src/lib/envelope.ts";
import { certaBase, sugestaoDeResposta } from "../src/lib/gabarito.ts";
import { configuracaoDe, senhaDeLider } from "../src/lib/lideres.ts";
import type { Motor } from "../src/lib/motor.ts";
import { PONTOS_PADRAO } from "../src/lib/pontos.ts";
import {
  abrirSala,
  chaveDaSala,
  detalheDaSala,
  identidadeNormalizada,
  identidadeValida,
  salaCfgValida,
  selarSala,
  senhaSalaValida,
} from "../src/lib/sala.ts";
import { classificar, topicos } from "../src/lib/topicos.ts";
import {
  AVANCO_PADRAO,
  montarVisao,
  passagens,
  passosDaEtapa,
  respostasLiberadas,
  statusDe,
  tempoAvanco,
  zeramentos,
} from "../src/lib/visao.ts";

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
  assert.equal(conteudo.etapas[3].pontos.find((p) => p.palavra === "EXCELÊNCIA")?.extra?.cards.length, 9);
  assert.equal(conteudo.etapas[5].pontos.length, 3);
  assert.equal(conteudo.etapas.reduce((n, e) => n + e.pontos.length, 0), 25);
  assert.equal(conteudo.pergunta.size, 77);
  assert.ok(
    [...conteudo.pergunta.keys()].every((id) => !!sugestaoDeResposta(id)),
    "toda pergunta inicial tem resposta pronta para o líder",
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

const A_CONTEUDO = () => conteudoInicial();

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
  const mapa = (prefixo: string) =>
    new Map([...docs.entries()].filter(([k]) => k.startsWith(prefixo)).map(([k, d]) => [k.slice(prefixo.length), d]));
  const visao = () =>
    montarVisao(
      pid,
      {
        perfil: docs.get(t.perfil(pid)),
        priv: docs.get(t.priv(pid)),
        resp: mapa(`${t.base}/resp/${pid}/`),
        lresp: mapa(`${t.base}/lider/${pid}/`),
      },
      docs.get(t.cfg),
      conteudo(),
    );
  const liberadas = () =>
    respostasLiberadas(
      [...docs.entries()].filter(([k]) => k.startsWith(`${t.base}/lib/`)).map(([, d]) => d),
      zeramentos(docs.get(t.cfg)),
    );
  const passou = () =>
    passagens(
      [...docs.entries()].filter(([k]) => k.startsWith(`${t.base}/lib/`)).map(([, d]) => d),
      zeramentos(docs.get(t.cfg)),
    );
  return { m: m as unknown as Motor, visao, liberadas, passou, conteudo: conteudo(), docs, t, pid };
}

test("rodada: escolher etapa, esperar a resposta do líder, pergunta final e pontos", async () => {
  const { m, visao, liberadas, conteudo } = await motorFalso();
  assert.equal(visao().etapaId, null);
  assert.equal(statusDe(visao(), liberadas()), "escolhendo");

  const e1 = conteudo.etapas[0];
  const passos = passosDaEtapa(e1);
  assert.equal(passos.length, 13);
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

test("sala fechada: nome + senha acham sempre a mesma sala, e só ela", async () => {
  const a = { celula: "Célula Ágape", setor: "Setor 2", unidade: "Unidade Boulevard" };
  const b = { celula: "  ágape ", setor: "2", unidade: "boulevard" };
  assert.equal(identidadeNormalizada(a), "agape|2|boulevard");
  assert.equal(identidadeNormalizada(b), identidadeNormalizada(a));
  assert.equal(identidadeValida({ celula: "", setor: "2", unidade: "" }), false);
  assert.equal(senhaSalaValida("12345"), false);
  assert.equal(senhaSalaValida("Minha Sala"), true);
  assert.equal(detalheDaSala(a), "Setor 2 · Unidade Boulevard");
  assert.equal(detalheDaSala({ celula: "X", setor: "", unidade: "Centro" }), "Unidade Centro");

  const k1 = await chaveDaSala(a, "Senha Da Sala");
  const k2 = await chaveDaSala(b, "senhadasala");
  assert.equal(k1.topico, k2.topico, "maiúsculas, espaços e acentos não importam");
  assert.match(k1.topico, /^etapas-cristao\/v1\/sala\/[0-9a-f]{32}$/);
  assert.notEqual((await chaveDaSala(a, "outra senha")).topico, k1.topico, "senha diferente, sala diferente");
  assert.notEqual((await chaveDaSala({ ...a, setor: "3" }, "Senha Da Sala")).topico, k1.topico, "setor diferente, sala diferente");

  const g = await criarGenese("Ágape", "lider-forte-123", "lider", async (celula) => ({
    sala: { ...a, topico: k1.topico, env: await selarSala(k1.chave, k1.topico, { ...a, token: celula.token, criadoEm: 1 }) },
  }));
  const sala = g.docs.cfg.sala?.[2];
  assert.ok(salaCfgValida(sala), "a sala vai junto na configuração da célula");
  const dados = await abrirSala(k2.chave, k2.topico, sala.env);
  assert.equal(dados?.token, g.celula.token, "a sala leva ao link da célula");
  const errada = await chaveDaSala(a, "outra senha");
  assert.equal(await abrirSala(errada.chave, k1.topico, sala.env), null, "senha errada não abre");
  assert.equal(salaCfgValida({ topico: "etapas-cristao/v1/x/cfg", env: sala.env }), false);
});

test("só senha de líder libera o criar sala; configuração de outra célula não conta", async () => {
  const g = await criarGenese("Teste", ["senha-boa-123"], "lider");
  const outra = await criarGenese("Outra", ["outra-senha-9"], "lider");
  const cfg = await configuracaoDe(g.celula, [outra.envelopes.cfg, { lixo: 1 }, g.envelopes.cfg, undefined]);
  assert.ok(cfg);
  assert.equal((await senhaDeLider(g.celula, cfg, " Senha-Boa-123 ")).status, "ok");
  assert.equal((await senhaDeLider(g.celula, cfg, "outra-senha-9")).status, "senha");
  assert.equal(await configuracaoDe(g.celula, [outra.envelopes.cfg]), null);
  assert.equal((await senhaDeLider(g.celula, null, "senha-boa-123")).status, "sem-config");
  // envelope adulterado (assinatura não bate) é ignorado
  const env = structuredClone(g.envelopes.cfg) as unknown as Record<string, string>;
  const chave = Object.keys(env).find((k) => typeof env[k] === "string" && env[k].length > 40) ?? "";
  env[chave] = env[chave].slice(0, -4) + (env[chave].endsWith("AAAA") ? "BBBB" : "AAAA");
  assert.equal(await configuracaoDe(g.celula, [env]), null);
});

test("conteúdo inicial: ids antigos continuam nas mesmas perguntas e alternativas têm a certa", () => {
  const base = perguntasBase();
  const c = montarConteudo(Object.fromEntries(Object.entries(A_CONTEUDO()).map(([k, v]) => [k, [1, "t", v]])));
  // Os números das perguntas que já existiam não mudam (salas antigas continuam batendo).
  assert.equal(c.pergunta.get("p-evangelho-2")?.texto, "Qual é o salário do pecado? E o presente que Deus nos dá?");
  assert.equal(c.pergunta.get("p-restauracao-2")?.texto, "O que tem te cansado hoje?");
  assert.equal(c.pergunta.get("p-delegacao-1")?.texto, "Por que um líder não deve fazer tudo sozinho?");
  assert.equal(c.pergunta.get("p-restauracao-1"), undefined, "a do Elias saiu");
  assert.ok(sugestaoDeResposta("p-restauracao-1")?.includes("Elias"), "salas antigas ainda veem a resposta preparada");
  assert.ok(sugestaoDeResposta("p-delegacao-2")?.includes("Êx 18:21"));
  // Ordem segue a sala: no Evangelho, "O que é o pecado?" vem em segundo.
  assert.deepEqual(
    c.ponto.get("p-evangelho")?.perguntas.map((q) => q.id),
    ["p-evangelho-1", "p-evangelho-3", "p-evangelho-2", "p-evangelho-4"],
  );
  const tipos = { reflexao: 0, alternativas: 0, livre: 0 };
  for (const q of c.pergunta.values()) {
    tipos[q.tipo ?? "reflexao"]++;
    const b = base.get(q.id);
    assert.ok(b, q.id);
    if (q.tipo === "alternativas") {
      assert.ok(q.opcoes && q.opcoes.length >= 2 && q.opcoes.length <= 6, q.id);
      assert.equal(q.pontos, PONTOS_PERGUNTA);
      const certa = certaBase(q.id, q.opcoes);
      assert.ok(certa !== undefined && certa >= 0 && certa < q.opcoes.length, q.id);
      assert.equal(certaBase(q.id, [...q.opcoes].reverse()), q.opcoes.length > 1 ? undefined : certa, "alternativas mudadas: vale a do líder");
    } else assert.equal(q.opcoes, undefined);
  }
  assert.deepEqual(tipos, { reflexao: 23, alternativas: 28, livre: 26 });
  const certas = [...c.pergunta.values()].filter((q) => q.tipo === "alternativas").map((q) => certaBase(q.id, q.opcoes));
  assert.ok(new Set(certas).size >= 3, "a certa não fica sempre na mesma letra");
});

test("perguntas: tipos estranhos viram reflexão e alternativas precisam de 2 opções", () => {
  const doc: Doc = {
    "etapa:e1": [1, "t", { id: "e1", nome: "E", objetivo: "", icone: "bussola", cor: "#fff", ordem: 10 }],
    "ponto:p1": [1, "t", { id: "p1", etapaId: "e1", palavra: "P", descricao: "", versiculos: [], icone: "star", ordem: 10 }],
    "perg:q1": [1, "t", { id: "q1", pontoId: "p1", texto: "a", ordem: 10 }],
    "perg:q2": [1, "t", { id: "q2", pontoId: "p1", texto: "b", ordem: 20, tipo: "alternativas", opcoes: ["só uma"], pontos: 5 }],
    "perg:q3": [1, "t", { id: "q3", pontoId: "p1", texto: "c", ordem: 30, tipo: "alternativas", opcoes: ["x", 3, "y"], pontos: 9999 }],
    "perg:q4": [1, "t", { id: "q4", pontoId: "p1", texto: "d", ordem: 40, tipo: "livre", pontos: "10" }],
    "perg:q5": [1, "t", { id: "q5", pontoId: "p1", texto: "e", ordem: 50, tipo: "quiz" }],
  };
  const c = montarConteudo(doc);
  assert.equal(c.pergunta.get("q1")?.tipo, undefined);
  assert.equal(c.pergunta.get("q2")?.tipo, undefined, "uma alternativa só vira reflexão");
  assert.deepEqual(c.pergunta.get("q3")?.opcoes, ["x", "y"]);
  assert.equal(c.pergunta.get("q3")?.pontos, 1000);
  assert.equal(c.pergunta.get("q4")?.tipo, "livre");
  assert.equal(c.pergunta.get("q4")?.pontos, 0);
  assert.equal(c.pergunta.get("q5")?.tipo, undefined);
});

test("alternativas: escolhe, o líder envia a certa, o acerto vale pontos e fica depois da nova rodada", async () => {
  const { m, visao, liberadas, conteudo } = await motorFalso();
  const e1 = conteudo.etapas[0];
  A.escolherEtapa(m, e1.id);
  const q = conteudo.pergunta.get("p-jesus-2")!;
  const certa = certaBase(q.id, q.opcoes)!;
  const errada = (certa + 1) % q.opcoes!.length;

  assert.equal(A.responderPergunta(m, "p-jesus-1", { o: 0 }), false, "pergunta de resposta livre não aceita alternativa");
  assert.equal(A.responderPergunta(m, q.id, { o: 9 }), false, "alternativa que não existe");
  assert.ok(A.responderPergunta(m, q.id, { o: errada }));
  assert.ok(A.responderPergunta(m, q.id, { o: certa }), "dá para trocar antes da resposta");
  assert.equal(visao().respostas.get(q.id)?.o, certa);
  A.registrarAcertos(m);
  assert.equal(visao().pontos, 0, "sem a resposta do líder ainda não vale");

  A.enviarResposta(m, q.id, "", certa);
  assert.equal(liberadas().get(q.id)?.c, certa, "dá para enviar só a alternativa certa");
  assert.equal(A.responderPergunta(m, q.id, { o: errada }), false, "depois da resposta não muda mais");
  A.registrarAcertos(m);
  assert.equal(visao().pontos, PONTOS_PERGUNTA);
  assert.equal(visao().acertos, PONTOS_PERGUNTA);
  A.registrarAcertos(m);
  assert.equal(visao().pontos, PONTOS_PERGUNTA, "não conta duas vezes");

  // O líder errou e recolheu: os pontos saem.
  A.enviarResposta(m, q.id, "");
  A.registrarAcertos(m);
  assert.equal(visao().pontos, 0);
  A.enviarResposta(m, q.id, "Ele morreu pelos nossos pecados.", certa);
  A.registrarAcertos(m);
  assert.equal(visao().pontos, PONTOS_PERGUNTA);

  // Nova rodada: resposta e revelação somem, pontos ficam; pode acertar de novo.
  A.novaRodada(m);
  A.registrarAcertos(m);
  assert.equal(visao().respostas.size, 0);
  assert.equal(liberadas().size, 0);
  assert.equal(visao().pontos, PONTOS_PERGUNTA);
  assert.ok(A.responderPergunta(m, q.id, { o: errada }));
  A.enviarResposta(m, q.id, "", certa);
  A.registrarAcertos(m);
  assert.equal(visao().pontos, PONTOS_PERGUNTA, "errou nesta rodada");

  A.zerar(m, ["xp"]);
  assert.equal(visao().pontos, 0);
});

test("resposta livre: escreve, o líder marca quem acertou e pode desmarcar", async () => {
  const { m, visao, conteudo, pid } = await motorFalso();
  A.escolherEtapa(m, conteudo.etapas[0].id);
  const q = conteudo.pergunta.get("p-evangelho-3")!;
  assert.equal(q.tipo, "livre");
  assert.equal(A.responderPergunta(m, q.id, { t: "   " }), false);
  assert.ok(A.responderPergunta(m, q.id, { t: "  Errar o alvo: desobedecer a Deus.  " }));
  assert.equal(visao().respostas.get(q.id)?.t, "Errar o alvo: desobedecer a Deus.");
  A.marcarAcerto(m, pid, q.id, true);
  assert.equal(visao().marcas.get(q.id), true);
  assert.equal(visao().pontos, PONTOS_PERGUNTA);
  A.marcarAcerto(m, pid, q.id, false);
  assert.equal(visao().pontos, 0);
  A.marcarAcerto(m, pid, q.id, true);
  A.novaRodada(m);
  assert.equal(visao().marcas.size, 0, "marcas valem por rodada");
  assert.equal(visao().pontos, PONTOS_PERGUNTA, "mas os pontos ficam");
});

test("atualizar sala antiga para o conteúdo do projeto", async () => {
  const { m, docs, t } = await motorFalso();
  // Sala antiga: só perguntas de reflexão, uma pergunta criada pelo líder e uma parte que saiu.
  const antiga: Doc = {};
  for (const [k, e] of Object.entries(docs.get(t.cont)!)) {
    const v = e[2] as Record<string, unknown>;
    antiga[k] = k.startsWith("perg:") ? [e[0], e[1], { id: v.id, pontoId: v.pontoId, texto: v.texto, ordem: v.ordem }] : e;
  }
  antiga["perg:p-jesus-xyz"] = [1, "t", { id: "p-jesus-xyz", pontoId: "p-jesus", texto: "Minha pergunta", ordem: 99 }];
  delete antiga["ponto:p-celula-saudavel"];
  docs.set(t.cont, antiga);
  assert.ok(diferencasDoInicial(docs.get(t.cont)) > 0);
  A.usarConteudoInicial(m);
  assert.equal(diferencasDoInicial(docs.get(t.cont)), 0);
  const c = montarConteudo(docs.get(t.cont));
  assert.equal(c.pergunta.get("p-jesus-xyz"), undefined, "o que não está no projeto sai");
  assert.ok(c.ponto.get("p-celula-saudavel"));
  const q = c.pergunta.get("p-jesus-2")!;
  const gab = docs.get(t.gab("e1"));
  assert.equal(gab?.["c:p-jesus-2"]?.[2], certaBase(q.id, q.opcoes), "a certa vai para o gabarito da sala");
});

test("líder: passar todos, recolher todas as respostas da etapa e tempo para passar sozinho", async () => {
  const { m, visao, liberadas, passou, conteudo, docs, t } = await motorFalso();
  const e1 = conteudo.etapas[0];
  const passos = passosDaEtapa(e1);
  A.escolherEtapa(m, e1.id);
  A.irPara(m, e1.id, passos[2].pergunta.id);
  const chegou = visao().posicao!.t;

  // Passar todos: a marca é mais nova que a chegada de quem já estava na pergunta.
  A.passarTodos(m, passos[2].pergunta.id);
  const marca = passou().get(passos[2].pergunta.id)!;
  assert.ok(marca > chegou, "quem já estava na pergunta passa");
  A.irPara(m, e1.id, passos[3].pergunta.id);
  A.irPara(m, e1.id, passos[2].pergunta.id);
  assert.ok(visao().posicao!.t > marca, "quem volta depois do aperto não é empurrado de novo");

  // Recolher todas: só as perguntas pedidas somem; nada mais muda.
  A.enviarResposta(m, passos[0].pergunta.id, "um");
  A.enviarResposta(m, passos[1].pergunta.id, "dois");
  A.enviarResposta(m, passos[2].pergunta.id, "três");
  assert.equal(liberadas().size, 3);
  A.recolherRespostas(m, [passos[0].pergunta.id, passos[1].pergunta.id]);
  assert.deepEqual([...liberadas().keys()], [passos[2].pergunta.id]);
  assert.equal(visao().posicao?.perguntaId, passos[2].pergunta.id, "ninguém sai do lugar");
  assert.equal(statusDe(visao(), liberadas()), "liberada");
  A.recolherRespostas(m, [passos[2].pergunta.id]);
  assert.equal(statusDe(visao(), liberadas()), "esperando");

  // Nova rodada apaga as marcas de "passar todos".
  A.novaRodada(m);
  assert.equal(passou().size, 0);

  // Tempo para passar sozinho: padrão, valores aceitos e 0 = desligado.
  assert.equal(tempoAvanco(docs.get(t.cfg)), AVANCO_PADRAO);
  A.salvarAvanco(m, 30);
  assert.equal(tempoAvanco(docs.get(t.cfg)), 30);
  A.salvarAvanco(m, 0);
  assert.equal(tempoAvanco(docs.get(t.cfg)), 0);
  A.salvarAvanco(m, 17);
  assert.equal(tempoAvanco(docs.get(t.cfg)), 0, "valor fora da lista é ignorado");
});
