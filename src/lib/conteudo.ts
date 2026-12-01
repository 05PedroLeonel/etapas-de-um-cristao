// Conteúdo das etapas: tipos, conteúdo inicial (seed) e montagem a partir do documento "cont".
import { comPrefixo, type Doc } from "./doc.ts";

export type IconeEtapa = "bussola" | "livro" | "vaso" | "bacia" | "tocha" | "arvore";

export interface Etapa {
  id: string;
  nome: string;
  objetivo: string;
  icone: IconeEtapa | string;
  cor: string;
  ordem: number;
}

export interface CardExtra {
  titulo: string;
  texto: string;
}

export interface Ponto {
  id: string;
  etapaId: string;
  palavra: string;
  descricao: string;
  versiculos: string[];
  icone: string;
  ordem: number;
  extra?: { titulo: string; cards: CardExtra[] } | null;
}

export interface Pergunta {
  id: string;
  pontoId: string;
  texto: string;
  ordem: number;
}

export interface PontoC extends Ponto {
  perguntas: Pergunta[];
}
export interface EtapaC extends Etapa {
  numero: number;
  pontos: PontoC[];
}
export interface Conteudo {
  etapas: EtapaC[];
  etapa: Map<string, EtapaC>;
  ponto: Map<string, PontoC>;
  pergunta: Map<string, Pergunta>;
  /** etapa de cada ponto e de cada pergunta */
  etapaDoPonto: Map<string, EtapaC>;
  pontoDaPergunta: Map<string, PontoC>;
}

const porOrdem = <T extends { ordem: number; id: string }>(a: T, b: T) =>
  a.ordem - b.ordem || (a.id < b.id ? -1 : 1);

export function montarConteudo(cont: Doc | undefined): Conteudo {
  const etapas = comPrefixo<Etapa>(cont, "etapa:").map((i) => i.valor).filter(validaEtapa);
  const pontos = comPrefixo<Ponto>(cont, "ponto:").map((i) => i.valor).filter(validaPonto);
  const perguntas = comPrefixo<Pergunta>(cont, "perg:").map((i) => i.valor).filter(validaPergunta);
  etapas.sort(porOrdem);
  const out: Conteudo = {
    etapas: [],
    etapa: new Map(),
    ponto: new Map(),
    pergunta: new Map(),
    etapaDoPonto: new Map(),
    pontoDaPergunta: new Map(),
  };
  etapas.forEach((e, i) => {
    const ec: EtapaC = { ...e, numero: i + 1, pontos: [] };
    out.etapas.push(ec);
    out.etapa.set(e.id, ec);
  });
  pontos.sort(porOrdem);
  for (const p of pontos) {
    const e = out.etapa.get(p.etapaId);
    if (!e) continue;
    const pc: PontoC = { ...p, versiculos: (p.versiculos ?? []).filter(Boolean), perguntas: [] };
    e.pontos.push(pc);
    out.ponto.set(p.id, pc);
    out.etapaDoPonto.set(p.id, e);
  }
  perguntas.sort(porOrdem);
  for (const q of perguntas) {
    const p = out.ponto.get(q.pontoId);
    if (!p) continue;
    p.perguntas.push(q);
    out.pergunta.set(q.id, q);
    out.pontoDaPergunta.set(q.id, p);
  }
  return out;
}

const texto = (x: unknown, max: number) => typeof x === "string" && x.length <= max;
function validaEtapa(e: Etapa): boolean {
  return !!e && texto(e.id, 40) && texto(e.nome, 60) && texto(e.objetivo, 600) && typeof e.ordem === "number";
}
function validaPonto(p: Ponto): boolean {
  return (
    !!p &&
    texto(p.id, 40) &&
    texto(p.etapaId, 40) &&
    texto(p.palavra, 40) &&
    texto(p.descricao, 1500) &&
    Array.isArray(p.versiculos) &&
    typeof p.ordem === "number"
  );
}
function validaPergunta(q: Pergunta): boolean {
  return !!q && texto(q.id, 60) && texto(q.pontoId, 40) && texto(q.texto, 400) && typeof q.ordem === "number";
}

export function etapaSeguinte(c: Conteudo, etapaId: string): EtapaC | undefined {
  const i = c.etapas.findIndex((e) => e.id === etapaId);
  return i >= 0 ? c.etapas[i + 1] : undefined;
}

// ---------------------------------------------------------------------------
// Conteúdo inicial

export const CORES_ETAPA = ["#F6C445", "#5AA9E6", "#B98AF5", "#2EC4B6", "#FF7A45", "#6CCB7B"];

interface Semente {
  palavra: string;
  icone: string;
  descricao: string;
  versiculos: string[];
  perguntas: string[];
  extra?: { titulo: string; cards: CardExtra[] };
}

const SEMENTE: Array<{ id: string; nome: string; objetivo: string; icone: IconeEtapa; pontos: Semente[] }> = [
  {
    id: "e1",
    nome: "Conhecendo",
    icone: "bussola",
    objetivo: "Conhecer Jesus, entender o Evangelho e começar um relacionamento com Deus.",
    pontos: [
      {
        palavra: "JESUS",
        icone: "cross",
        descricao:
          "Quem Ele é de verdade: não só um bom homem ou profeta, mas Deus que veio até nós. A pergunta é pessoal: \"e você, quem diz que Ele é?\"",
        versiculos: ["Mt 16:13-16", "Jo 14:6"],
        perguntas: ["O que Jesus fez por mim?", "Qual foi o motivo da morte de Cristo?"],
      },
      {
        palavra: "EVANGELHO",
        icone: "gift",
        descricao:
          "A boa notícia: todos pecaram e estão separados de Deus, mas Jesus pagou na cruz. A salvação é presente, não salário.",
        versiculos: ["Rm 3:23", "Rm 6:23", "Ef 2:8-9"],
        perguntas: ["Acha que nós merecemos Deus?", "Qual é o salário do pecado? E o presente que Deus nos dá?"],
      },
      {
        palavra: "DECISÃO",
        icone: "sailboat",
        descricao:
          "Passar de crer que Jesus existe para segui-lo: deixar Ele entrar no barco e ter a última palavra.",
        versiculos: ["Lc 5:1-11", "Tg 2:19"],
        perguntas: [
          "O que eu preciso fazer agora para ser salvo?",
          "Em qual área da sua vida Jesus ainda não tem a última palavra?",
        ],
      },
      {
        palavra: "DEVOCIONAL",
        icone: "sunrise",
        descricao: "Os primeiros passos a sós com Deus: como começar a ler a Bíblia e como orar sem fórmula.",
        versiculos: ["Mt 6:5-13"],
        perguntas: ["Nós devemos ter contato diário com Deus? Se sim, por quê?", "Você tem costume de ler a Bíblia?"],
      },
    ],
  },
  {
    id: "e2",
    nome: "Aprendendo",
    icone: "livro",
    objetivo: "Aprender a Palavra e firmar fundamentos bíblicos.",
    pontos: [
      {
        palavra: "ESTUDO",
        icone: "search",
        descricao: "Aprender a estudar a Bíblia sozinho com o método ler, observar, aplicar.",
        versiculos: ["2Tm 2:15"],
        perguntas: [
          "Qual a diferença entre ler a Bíblia e estudar a Bíblia?",
          "Por que é importante entender o contexto de um texto?",
        ],
      },
      {
        palavra: "PROFUNDIDADE",
        icone: "anchor",
        descricao:
          "Sair do leite para o alimento sólido. Maturidade é ter os sentidos exercitados, não só tempo de igreja.",
        versiculos: ["Hb 5:12-14"],
        perguntas: ["O que é ser maduro na fé?", "O que você já sabe, mas ainda não pratica?"],
      },
      {
        palavra: "ORAÇÃO",
        icone: "message-circle-heart",
        descricao: "Usar a Palavra como ponte para orar, com os Salmos como modelo de oração honesta.",
        versiculos: ["Sl 13", "Sl 42", "Sl 51"],
        perguntas: ["O que é orar de verdade?", "Dá para ser sincero com Deus quando a gente ora?"],
      },
    ],
  },
  {
    id: "e3",
    nome: "Sendo formado",
    icone: "vaso",
    objetivo: "Deixar Deus transformar caráter, atitudes, pensamentos e escolhas.",
    pontos: [
      {
        palavra: "EMOÇÕES",
        icone: "heart",
        descricao:
          "Levar para Deus a mente e o coração do jeito que estão: medo, culpa, tristeza. Oração não é discurso bonito.",
        versiculos: ["Sl 42"],
        perguntas: ["Deus se importa com o que eu sinto?", "O que você faz quando está mal?"],
      },
      {
        palavra: "RESTAURAÇÃO",
        icone: "battery-charging",
        descricao: "Deus cuida antes de enviar. Primeiro descanso e restauração, depois missão.",
        versiculos: ["1Rs 19:4-8", "Is 42:3", "Mt 11:28-30"],
        perguntas: ["Por que Deus cuidou de Elias antes de mandá-lo de volta?", "O que tem te cansado hoje?"],
      },
      {
        palavra: "HÁBITOS",
        icone: "smartphone",
        descricao: "A fé que aparece nos detalhes: escolhas, palavras, uso do tempo e do celular.",
        versiculos: [],
        perguntas: ["Seus hábitos mostram que você é cristão?", "Suas palavras mostram quem você segue?"],
      },
      {
        palavra: "CONSTÂNCIA",
        icone: "flame",
        descricao: "Não esfriar. Seguir firme mesmo quando a empolgação passa.",
        versiculos: ["Gl 6:9"],
        perguntas: ["Por que é tão fácil esfriar na fé?", "O que te faz desistir no meio do caminho?"],
      },
      {
        palavra: "HUMILDADE",
        icone: "droplets",
        descricao:
          "Considerar o outro superior a si mesmo. Ter dom ou experiência não dispensa ser ensinado.",
        versiculos: ["Fp 2:3-8", "Jo 13:12-15", "At 18:24-26"],
        perguntas: ["O que é ser humilde de verdade?", "Por que Jesus lavou os pés dos discípulos?"],
      },
    ],
  },
  {
    id: "e4",
    nome: "Servindo",
    icone: "bacia",
    objetivo:
      "Entender o serviço cristão, a importância da igreja, a comunhão e o compromisso com o próximo.",
    pontos: [
      {
        palavra: "PERTENCIMENTO",
        icone: "house",
        descricao:
          "Fazer parte da família de Deus, criar raiz e não ficar com um pé dentro e outro fora.",
        versiculos: ["Ef 2:19", "Rm 12:5"],
        perguntas: ["O que é fazer parte da família de Deus?", "Por que precisamos da igreja?"],
      },
      {
        palavra: "COMUNHÃO",
        icone: "users",
        descricao:
          "Comunhão é dar prioridade ao momento certo. Mesmo sem vontade, com preguiça ou sem afinidade com alguém, não deixar de ter um momento de comunhão justamente com essa pessoa: assim glorificamos a Deus. É viver em célula, não só ir à célula: estar perto, sair juntos e se reunir além do dia da célula. Levar a comunhão a sério.",
        versiculos: ["Rm 15:7", "1Jo 4:20", "Ef 4:2-3", "At 2:42-47"],
        perguntas: [
          "Comunhão depende de vontade ou de decisão?",
          "Existe alguém na célula com quem você evita ter comunhão? Por quê?",
        ],
      },
      {
        palavra: "CORPO",
        icone: "puzzle",
        descricao: "A célula faz parte de algo maior, a igreja. Cada membro tem sua função.",
        versiculos: ["1Co 12:12-27"],
        perguntas: ["Qual é a sua função no corpo de Cristo?", "Por que a célula precisa da igreja?"],
      },
      {
        palavra: "SERVIÇO",
        icone: "hand-helping",
        descricao: "Servir sem se esvaziar: o fazer para Deus não pode tomar o lugar de estar com Deus.",
        versiculos: ["Lc 10:38-42"],
        perguntas: ["Por que um cristão deve servir?", "Dá para servir muito e mesmo assim estar longe de Deus?"],
      },
      {
        palavra: "EXCELÊNCIA",
        icone: "gem",
        descricao:
          "Fazer tudo para a glória de Deus, nos mínimos detalhes. Cada função da célula tem um propósito, e ninguém fica sozinho, nem visitante nem membro.",
        versiculos: ["Cl 3:23", "1Co 10:31", "Rm 15:7"],
        perguntas: [
          "Por que fazer as coisas com excelência glorifica a Deus?",
          "Qual é o propósito da sua função na célula, além de cumprir uma tarefa?",
        ],
        extra: {
          titulo: "O propósito de cada função",
          cards: [
            {
              titulo: "DINÂMICA",
              texto:
                "Não é só para jogar e se divertir. Quebra o gelo, chama a atenção do visitante e faz ele participar mais. Quem conduz pensa na célula durante a semana.",
            },
            { titulo: "LOUVOR", texto: "Tira o foco de nós e coloca em Deus, e prepara o coração para a Palavra." },
            { titulo: "PALAVRA", texto: "Não é palestra, é conversa. Leva a Bíblia para a vida real de quem está ali." },
            { titulo: "ORAÇÃO", texto: "Cuida das necessidades reais. Ninguém sai sem alguém ter orado por ele." },
            {
              titulo: "ACOLHIMENTO",
              texto:
                "Receber na porta, chamar pelo nome, sentar perto do visitante e mandar mensagem depois. Ninguém fica sozinho.",
            },
            { titulo: "LANCHE", texto: "A mesa aproxima. É onde as conversas de verdade acontecem." },
            { titulo: "MÍDIA", texto: "Registra e divulga, e faz a célula ser lembrada durante a semana." },
            { titulo: "ANFITRIÃO", texto: "A casa preparada mostra que a gente estava esperando cada pessoa." },
          ],
        },
      },
      {
        palavra: "EVANGELISMO",
        icone: "megaphone",
        descricao: "Levar alguém até Jesus de forma simples: testemunhar, convidar, compartilhar a fé.",
        versiculos: ["Jo 1:40-42", "At 1:8", "1Pe 3:15"],
        perguntas: ["Por que devemos falar de Jesus?", "Quem te levou até Jesus?"],
      },
    ],
  },
  {
    id: "e5",
    nome: "Liderando",
    icone: "tocha",
    objetivo: "Desenvolver responsabilidade espiritual e influenciar pelo exemplo.",
    pontos: [
      {
        palavra: "DELEGAÇÃO",
        icone: "network",
        descricao: "Líder que faz tudo sozinho se esgota e não forma ninguém. Liderar é distribuir.",
        versiculos: ["Êx 18:13-23"],
        perguntas: ["Por que um líder não deve fazer tudo sozinho?", "O que Jetro ensinou a Moisés?"],
      },
      {
        palavra: "EXEMPLO",
        icone: "footprints",
        descricao: "Autoridade de verdade se mostra servindo, como Jesus lavando os pés.",
        versiculos: ["Jo 13:12-15"],
        perguntas: ["O que é liderar pelo exemplo?", "Como Jesus liderou?"],
      },
      {
        palavra: "APRENDIZADO",
        icone: "graduation-cap",
        descricao: "O líder continua sendo ensinado. Ser ensinável é sinal de maturidade.",
        versiculos: ["At 18:24-26"],
        perguntas: ["Por que um líder precisa continuar aprendendo?", "Como você reage quando é corrigido?"],
      },
    ],
  },
  {
    id: "e6",
    nome: "Multiplicando",
    icone: "arvore",
    objetivo: "Compartilhar a fé, ajudar outros a crescer e formar novos discípulos.",
    pontos: [
      {
        palavra: "MULTIPLICAÇÃO",
        icone: "sprout",
        descricao: "Formar pessoas que formam outras pessoas: quatro gerações num só versículo.",
        versiculos: ["2Tm 2:2"],
        perguntas: ["O que é fazer discípulos?", "Quem investiu em você na fé?"],
      },
      {
        // Completado com sugestão (o texto original veio cortado). Editável no painel do líder.
        palavra: "PASTOREIO",
        icone: "heart-handshake",
        descricao: "Cuidar de quem está frágil. Quem já caiu e foi restaurado entende melhor o outro.",
        versiculos: ["Jo 21:15-17", "Gl 6:1-2", "1Pe 5:2-3"],
        perguntas: [
          "Por que Jesus restaurou Pedro antes de dizer \"apascenta as minhas ovelhas\"?",
          "Quem perto de você está frágil hoje, e como você pode cuidar dessa pessoa?",
        ],
      },
      {
        // Sugestão para fechar a etapa. Editável ou removível no painel do líder.
        palavra: "ENVIO",
        icone: "send",
        descricao:
          "Multiplicar também é enviar: preparar alguém para ir além de você, liderar uma nova célula e celebrar quando ela nasce.",
        versiculos: ["Mt 28:18-20", "At 13:1-3"],
        perguntas: [
          "O que Jesus quis dizer com \"fazei discípulos de todas as nações\"?",
          "Quem você está preparando para ir além de você?",
        ],
      },
    ],
  },
];

const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

/** Entradas do documento "cont" com o conteúdo inicial. */
export function conteudoInicial(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  SEMENTE.forEach((e, i) => {
    const etapa: Etapa = { id: e.id, nome: e.nome, objetivo: e.objetivo, icone: e.icone, cor: CORES_ETAPA[i], ordem: (i + 1) * 10 };
    out[`etapa:${e.id}`] = etapa;
    e.pontos.forEach((p, j) => {
      const id = `p-${slug(p.palavra)}`;
      const ponto: Ponto = {
        id,
        etapaId: e.id,
        palavra: p.palavra,
        descricao: p.descricao,
        versiculos: p.versiculos,
        icone: p.icone,
        ordem: (j + 1) * 10,
        extra: p.extra ?? null,
      };
      out[`ponto:${id}`] = ponto;
      p.perguntas.forEach((texto, k) => {
        const pergunta: Pergunta = { id: `${id}-${k + 1}`, pontoId: id, texto, ordem: (k + 1) * 10 };
        out[`perg:${pergunta.id}`] = pergunta;
      });
    });
  });
  return out;
}
