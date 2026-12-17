// Conteúdo base do projeto: as etapas, as partes e as perguntas que toda sala nova recebe (e que o
// botão "Atualizar perguntas desta sala", em Ajustes, coloca numa sala que já existe).
// Veio de uma sala de célula de verdade (dezembro de 2026), com os tipos de pergunta da Célula da Visão:
// reflexão (conversa), alternativas (o site corrige quando o líder envia a resposta) e resposta livre
// (o líder marca quem acertou).
//
// Cada pergunta tem um número fixo: o id fica "p-<parte>-<n>" e não muda quando a ordem muda, para
// salas antigas continuarem achando a resposta preparada certa. Números de perguntas que saíram do
// conteúdo (p-restauracao-1 e p-delegacao-2) não são reaproveitados.
import type { CardExtra, IconeEtapa } from "./conteudo.ts";

export interface PerguntaSemente {
  /** número fixo do id (p-<parte>-<n>) */
  n: number;
  texto: string;
  /** sem tipo = reflexão */
  tipo?: "alternativas" | "livre";
  /** alternativas, na ordem em que aparecem no celular */
  opcoes?: string[];
  /** índice da alternativa certa */
  certa?: number;
  /** resposta preparada para o líder: aparece só no painel, já preenchida, para ele editar e enviar */
  resposta: string;
}

export interface PontoSemente {
  palavra: string;
  icone: string;
  descricao: string;
  versiculos: string[];
  perguntas: PerguntaSemente[];
  extra?: { titulo: string; cards: CardExtra[] };
}

export interface EtapaSemente {
  id: string;
  nome: string;
  objetivo: string;
  icone: IconeEtapa;
  pontos: PontoSemente[];
}

export const SEMENTE: EtapaSemente[] = [
  {
    id: "e1",
    nome: "Conhecendo",
    objetivo: "Conhecer Jesus, entender o Evangelho e começar um relacionamento com Deus.",
    icone: "bussola",
    pontos: [
      {
        palavra: "JESUS",
        icone: "cross",
        descricao: "Quem Ele é de verdade: não só um bom homem ou profeta, mas Deus que veio até nós. A pergunta é pessoal: \"e você, quem diz que Ele é?\"",
        versiculos: ["Mt 16:13-16", "Jo 14:6"],
        perguntas: [
          {
            n: 1,
            texto: "O que Jesus fez por mim?",
            tipo: "livre",
            resposta:
              "Jesus deixou a glória, viveu sem pecado e morreu na cruz no meu lugar, levando o castigo que era meu. Ressuscitou ao terceiro dia e abriu o caminho até o Pai (Jo 14:6). Por causa dEle eu posso ser perdoado, ter uma vida nova e um relacionamento com Deus.",
          },
          {
            n: 2,
            texto: "Qual foi o motivo da morte de Cristo?",
            tipo: "alternativas",
            opcoes: [
              "Mostrar que Ele era só um profeta corajoso",
              "Os nossos pecados: Ele morreu no nosso lugar, por amor",
              "Um erro dos romanos que fugiu do controle de Deus",
              "Cumprir uma tradição religiosa da época",
            ],
            certa: 1,
            resposta:
              "O pecado. Todos pecaram (Rm 3:23) e o salário do pecado é a morte (Rm 6:23). Jesus morreu para pagar essa dívida no nosso lugar, por amor (Jo 3:16; Rm 5:8). Não foi acidente: foi o plano de Deus para nos trazer de volta para perto dEle.",
          },
          {
            n: 3,
            texto: "Quem Ele é?",
            tipo: "alternativas",
            opcoes: [
              "Um profeta como os outros",
              "Um anjo enviado por Deus",
              "O Filho de Deus: Deus que se fez homem",
              "Um bom homem e um grande mestre, só isso",
            ],
            certa: 2,
            resposta:
              "Jesus é o Filho de Deus, Deus que se fez homem e morou entre nós (Jo 1:1,14). Pedro respondeu: \"Tu és o Cristo, o Filho do Deus vivo\" (Mt 16:16). Ele mesmo disse: \"Eu sou o caminho, a verdade e a vida\" (Jo 14:6). Não é só um bom homem ou um profeta: é Senhor e Salvador. E a pergunta é pessoal: quem Ele é para você?",
          },
        ],
      },
      {
        palavra: "EVANGELHO",
        icone: "gift",
        descricao: "A boa notícia: todos pecaram e estão separados de Deus, mas Jesus pagou na cruz. A salvação é presente, não salário.",
        versiculos: ["Rm 3:23", "Rm 6:23", "Ef 2:8-9"],
        perguntas: [
          {
            n: 1,
            texto: "Acha que nós merecemos Deus?",
            tipo: "alternativas",
            opcoes: [
              "Sim, quem vai à igreja todo domingo merece",
              "Sim, quem faz mais coisas boas do que ruins merece",
              "Não: todos pecaram, e a salvação é graça, um presente",
              "Só quem nunca errou merece",
            ],
            certa: 2,
            resposta:
              "Não. Todos pecaram e estão longe da glória de Deus (Rm 3:23). Ninguém merece, e é por isso que se chama graça: um favor que não merecemos. A salvação é presente de Deus, não prêmio por bom comportamento (Ef 2:8-9).",
          },
          {
            n: 3,
            texto: "O que é o pecado?",
            tipo: "livre",
            resposta:
              "Pecado é errar o alvo: desobedecer a Deus em pensamentos, palavras, atitudes ou no bem que deixamos de fazer (Tg 4:17). Não são só \"coisas grandes\": é viver do nosso jeito, longe da vontade dEle. Todos pecaram (Rm 3:23), e o pecado nos separa de Deus (Is 59:2). Vale ponto quem falar em desobedecer a Deus ou errar o alvo.",
          },
          {
            n: 2,
            texto: "Qual é o salário do pecado? E o presente que Deus nos dá?",
            tipo: "alternativas",
            opcoes: [
              "A culpa; uma religião para seguir",
              "A tristeza; a prosperidade",
              "O castigo; o perdão para quem se esforça",
              "A morte; a vida eterna em Cristo Jesus",
            ],
            certa: 3,
            resposta:
              "O salário do pecado é a morte, a separação de Deus. O presente gratuito de Deus é a vida eterna em Cristo Jesus (Rm 6:23). Salário a gente recebe pelo que fez; presente a gente só aceita.",
          },
          {
            n: 4,
            texto: "O que é o Evangelho?",
            tipo: "livre",
            resposta:
              "Evangelho quer dizer \"boa notícia\": todos pecaram e estão separados de Deus, mas Jesus morreu pelos nossos pecados e ressuscitou ao terceiro dia (1Co 15:3-4). Quem se arrepende e crê nEle recebe perdão e vida eterna, de graça (Jo 3:16; Ef 2:8-9). Vale ponto quem falar da morte e da ressurreição de Jesus por nós.",
          },
        ],
      },
      {
        palavra: "DECISÃO",
        icone: "sailboat",
        descricao: "Passar de crer que Jesus existe para segui-lo: deixar Ele entrar no barco e ter a última palavra.",
        versiculos: ["Lc 5:1-11", "Tg 2:19"],
        perguntas: [
          {
            n: 1,
            texto: "O que eu preciso fazer agora para ser salvo?",
            tipo: "alternativas",
            opcoes: [
              "Fazer mais coisas boas do que ruins",
              "Esperar sentir algo especial",
              "Ser batizado e frequentar a igreja",
              "Me arrepender, crer em Jesus e confessá-lo como Senhor",
            ],
            certa: 3,
            resposta:
              "Reconhecer que é pecador, se arrepender (mudar de direção), crer que Jesus morreu e ressuscitou por você e confessar Jesus como Senhor da sua vida (Rm 10:9). Não é ritual nem esforço: é entregar a vida a Ele e passar a segui-lo.",
          },
          {
            n: 2,
            texto: "Em qual área da sua vida Jesus ainda não tem a última palavra?",
            resposta:
              "Resposta pessoal. Pedro só viu o milagre quando obedeceu à palavra de Jesus (Lc 5:5). Crer que Jesus existe até os demônios creem (Tg 2:19); seguir é deixar Ele mandar no barco. Pense numa área concreta (tempo, relacionamentos, dinheiro, celular) e entregue isso a Ele esta semana.",
          },
          {
            n: 3,
            texto: "Eu já aceitei a Jesus?",
            resposta:
              "Resposta pessoal. Aceitar Jesus não é só levantar a mão num culto: é se arrepender, crer e entregar a vida a Ele (Jo 1:12; Rm 10:9). Se você ainda não tomou essa decisão, pode tomar hoje, com a ajuda do seu líder. Se já tomou, lembre como foi e agradeça.",
          },
        ],
      },
      {
        palavra: "DEVOCIONAL",
        icone: "sunrise",
        descricao: "Os primeiros passos a sós com Deus: como começar a ler a Bíblia e como orar sem fórmula.",
        versiculos: ["Mt 6:5-13"],
        perguntas: [
          {
            n: 1,
            texto: "Nós devemos ter contato diário com Deus? Se sim, por quê?",
            tipo: "livre",
            resposta:
              "Sim. Relacionamento se constrói com convivência. Jesus ensinou a orar a sós com o Pai (Mt 6:6) e a pedir o pão de cada dia (Mt 6:11): dependência diária. O devocional não serve para ganhar o amor de Deus; é a resposta a quem já nos ama.",
          },
          {
            n: 2,
            texto: "Você tem costume de ler a Bíblia?",
            resposta:
              "Resposta pessoal. Se ainda não tem, comece simples: um capítulo por dia (Marcos é ótimo para começar), no mesmo horário, com uma pergunta: o que esse texto me mostra sobre Deus e o que eu faço com isso hoje? Constância vale mais que quantidade.",
          },
          {
            n: 3,
            texto: "Qual a importância do devocional?",
            tipo: "alternativas",
            opcoes: [
              "Saber mais versículos que os outros",
              "Ganhar o amor de Deus, que depende disso",
              "Manter um relacionamento diário com Deus, ouvindo e falando com Ele",
              "Cumprir uma obrigação da igreja",
            ],
            certa: 2,
            resposta:
              "O devocional é o tempo diário a sós com Deus: ler a Palavra, orar e ouvir. Não serve para ganhar o amor dEle, que já nos ama, mas para conhecê-lo e se alimentar dEle todos os dias (Mt 4:4; Mt 6:6). É como comida: ninguém come uma vez por semana e fica bem.",
          },
        ],
      },
    ],
  },
  {
    id: "e2",
    nome: "Aprendendo",
    objetivo: "Aprender a Palavra e firmar fundamentos bíblicos.",
    icone: "livro",
    pontos: [
      {
        palavra: "ESTUDO",
        icone: "search",
        descricao: "Aprender a estudar a Bíblia sozinho com o método ler, observar, aplicar.",
        versiculos: ["2Tm 2:15"],
        perguntas: [
          {
            n: 1,
            texto: "Qual a diferença entre ler a Bíblia e estudar a Bíblia?",
            tipo: "alternativas",
            opcoes: [
              "Ler é percorrer o texto; estudar é parar, observar o contexto e aplicar",
              "Ler é para quem tem pressa; estudar é decorar",
              "Estudar é só para pastores e teólogos",
              "Não tem diferença: é a mesma coisa",
            ],
            certa: 0,
            resposta:
              "Ler é percorrer o texto. Estudar é parar, observar e perguntar: quem escreveu, para quem, em que situação, o que significa e como aplicar. Paulo pede que a gente maneje bem a palavra da verdade (2Tm 2:15). Um método simples: ler, observar, aplicar.",
          },
          {
            n: 2,
            texto: "Por que é importante entender o contexto de um texto?",
            tipo: "livre",
            resposta:
              "Porque um versículo fora do contexto pode parecer dizer o que nunca disse. O que vem antes e depois, o livro, a época e para quem foi escrito protegem de interpretações erradas e mostram o sentido que Deus quis comunicar.",
          },
        ],
      },
      {
        palavra: "PROFUNDIDADE",
        icone: "anchor",
        descricao: "Sair do leite para o alimento sólido. Maturidade é ter os sentidos exercitados, não só tempo de igreja.",
        versiculos: ["Hb 5:12-14"],
        perguntas: [
          {
            n: 1,
            texto: "O que é ser maduro na fé?",
            tipo: "alternativas",
            opcoes: [
              "Saber muitos versículos de cor",
              "Praticar o que aprende e saber discernir o bem e o mal",
              "Ter muitos anos de igreja",
              "Nunca ter dúvidas nem problemas",
            ],
            certa: 1,
            resposta:
              "Não é tempo de igreja: é ter os sentidos exercitados para discernir o bem e o mal (Hb 5:14), sair do leite e comer alimento sólido. Maduro é quem pratica o que aprende, se alimenta sozinho da Palavra e já consegue ajudar outros.",
          },
          {
            n: 2,
            texto: "O que você já sabe, mas ainda não pratica?",
            resposta:
              "Resposta pessoal. Hebreus diz que eles já deveriam ser mestres, mas ainda precisavam de leite (Hb 5:12). Conhecimento que não vira prática não amadurece. Escolha uma coisa que você já sabe e coloque em prática esta semana.",
          },
        ],
      },
      {
        palavra: "ORAÇÃO",
        icone: "message-circle-heart",
        descricao: "Usar a Palavra como ponte para orar, com os Salmos como modelo de oração honesta.",
        versiculos: ["Sl 13", "Sl 42", "Sl 51"],
        perguntas: [
          {
            n: 1,
            texto: "O que é orar de verdade?",
            tipo: "livre",
            resposta:
              "Conversar com Deus com sinceridade: falar e ouvir, louvar, agradecer, confessar e pedir. Não é discurso bonito nem fórmula. Os Salmos mostram oração honesta: dor (Sl 13), saudade de Deus (Sl 42) e arrependimento (Sl 51).",
          },
          {
            n: 2,
            texto: "Dá para ser sincero com Deus quando a gente ora?",
            tipo: "alternativas",
            opcoes: [
              "Sim: Ele já conhece o coração e quer sinceridade",
              "Não: oração precisa ser formal e bonita",
              "Só os pastores podem falar de tudo com Deus",
              "Só quando a vida já estiver toda certa",
            ],
            certa: 0,
            resposta:
              "Sim, e Deus quer isso. Davi perguntou \"até quando?\" (Sl 13:1) e confessou o pecado sem esconder (Sl 51). Deus já conhece o coração: sinceridade não O assusta, aproxima. Ele prefere um coração quebrantado a palavras ensaiadas (Sl 51:17).",
          },
          {
            n: 3,
            texto: "Como tenho um devocional de qualidade?",
            tipo: "livre",
            resposta:
              "Qualidade vem de constância e de um coração atento, não de muito tempo: lugar e horário fixos, celular longe, começar orando, ler um trecho com calma (Marcos é ótimo para começar), perguntar \"o que isso me mostra sobre Deus e o que eu faço com isso hoje?\", anotar e orar sobre o que leu (Sl 119:105; Mt 6:6). Vale ponto quem trouxer uma prática concreta.",
          },
        ],
      },
    ],
  },
  {
    id: "e3",
    nome: "Sendo formado",
    objetivo: "Deixar Deus transformar caráter, atitudes, pensamentos e escolhas.",
    icone: "vaso",
    pontos: [
      {
        palavra: "EMOÇÕES",
        icone: "heart",
        descricao: "Levar para Deus a mente e o coração do jeito que estão: medo, culpa, tristeza. Oração não é discurso bonito.",
        versiculos: ["Sl 42"],
        perguntas: [
          {
            n: 1,
            texto: "Deus se importa com o que eu sinto?",
            tipo: "alternativas",
            opcoes: [
              "Só quando estamos felizes",
              "Sentir tristeza é falta de fé",
              "Não: Ele só se importa com o que fazemos",
              "Sim: Ele acolhe e cuida de quem leva tudo a Ele",
            ],
            certa: 3,
            resposta:
              "Sim. O salmista abre o coração diante de Deus e pergunta por que a alma está abatida (Sl 42:5). Deus não pede que a gente finja: Ele acolhe e cuida (1Pe 5:7). Sentir não é pecado; o que importa é o que fazemos com o que sentimos.",
          },
          {
            n: 2,
            texto: "O que você faz quando está mal?",
            resposta:
              "Resposta pessoal. O Salmo 42 mostra um caminho: ser honesto com o que sente, conversar com a própria alma e lembrar quem Deus é (\"espera em Deus\"). E não ficar sozinho: procure alguém da célula ou o seu líder.",
          },
          {
            n: 3,
            texto: "Preciso amar a Deus acima de todas as coisas?",
            tipo: "alternativas",
            opcoes: [
              "Sim: é o primeiro e grande mandamento",
              "Só aos domingos e na célula",
              "Só depois de resolver a minha vida",
              "Não: basta não fazer mal a ninguém",
            ],
            certa: 0,
            resposta:
              "Sim. Jesus disse que o primeiro e grande mandamento é amar a Deus de todo o coração, de toda a alma e de todo o entendimento (Mt 22:37-38). Quando Deus ocupa o primeiro lugar, as emoções, os relacionamentos e as escolhas entram no lugar certo. Amar acima de tudo não é sentir o tempo todo: é escolher confiar e obedecer (Jo 14:15).",
          },
        ],
      },
      {
        palavra: "RESTAURAÇÃO",
        icone: "battery-charging",
        descricao: "Deus cuida antes de enviar. Primeiro descanso e restauração, depois missão.",
        versiculos: ["1Rs 19:4-8", "Is 42:3", "Mt 11:28-30"],
        perguntas: [
          {
            n: 2,
            texto: "O que tem te cansado hoje?",
            resposta:
              "Resposta pessoal. Jesus convida os cansados e sobrecarregados a ir até Ele para encontrar descanso (Mt 11:28-30). Dê nome ao que tem pesado e leve isso a Ele em oração. Descansar também é obediência.",
          },
          {
            n: 3,
            texto: "Já leu Mateus 11:28-30? O que significa?",
            tipo: "livre",
            resposta:
              "Jesus convida os cansados e sobrecarregados: \"Venham a mim, e eu darei descanso a vocês\" (Mt 11:28). O jugo dEle é suave e o fardo é leve: não é viver sem responsabilidade, é carregar a vida junto com Ele e aprender a ser manso e humilde de coração. O descanso de verdade vem da presença de Jesus, não só de dormir ou fugir dos problemas.",
          },
        ],
      },
      {
        palavra: "HÁBITOS",
        icone: "smartphone",
        descricao: "A fé que aparece nos detalhes: escolhas, palavras, uso do tempo e do celular.",
        versiculos: [],
        perguntas: [
          {
            n: 1,
            texto: "Seus hábitos mostram que você é cristão?",
            resposta:
              "A fé aparece nos detalhes: nas escolhas pequenas, no uso do tempo e do celular, no jeito de tratar as pessoas. Hábito é o que fazemos sem pensar, por isso mostra quem somos de verdade. A pergunta não é \"sou perfeito?\", mas \"meus hábitos apontam para Jesus?\" (1Co 10:31).",
          },
          {
            n: 2,
            texto: "Suas palavras mostram quem você segue?",
            resposta:
              "A boca fala do que o coração está cheio (Lc 6:45). Fofoca, palavrão, mentira ou crítica o tempo todo mostram um coração que precisa ser tratado. Que nossas palavras edifiquem e tenham graça (Ef 4:29; Cl 4:6).",
          },
          {
            n: 3,
            texto: "Por que devo ter hábitos condizentes com a Bíblia?",
            tipo: "livre",
            resposta:
              "Porque a fé aparece no dia a dia: fomos chamados para viver de modo digno do Senhor (Cl 1:10) e somos sal da terra e luz do mundo (Mt 5:13-16). Hábitos mostram quem a gente segue de verdade e influenciam quem está perto. Não é para ganhar a salvação: é o fruto de quem já foi salvo (Ef 2:10).",
          },
          {
            n: 4,
            texto: "Devo largar as coisas por obrigação?",
            tipo: "alternativas",
            opcoes: [
              "Só se o líder mandar",
              "Sim: a vida cristã é uma lista de proibições",
              "Não: largamos por amor a Deus, com a ajuda do Espírito",
              "Não precisa largar nada, Deus aceita tudo",
            ],
            certa: 2,
            resposta:
              "Não. Obediência que nasce do amor é diferente de obrigação: \"Se vocês me amam, obedecerão aos meus mandamentos\" (Jo 14:15). Deixamos o que nos afasta de Deus porque encontramos algo melhor nEle (Fp 3:8), e o Espírito nos ajuda a mudar (Gl 5:16). Às vezes a decisão vem antes da vontade, e tudo bem: é Deus quem produz em nós o querer e o realizar (Fp 2:13).",
          },
        ],
      },
      {
        palavra: "CONSTÂNCIA",
        icone: "flame",
        descricao: "Não esfriar. Seguir firme mesmo quando a empolgação passa.",
        versiculos: ["Gl 6:9"],
        perguntas: [
          {
            n: 1,
            texto: "Por que é tão fácil esfriar na fé?",
            tipo: "livre",
            resposta:
              "Porque a empolgação passa, a rotina pesa e as distrações disputam a nossa atenção. Quando deixamos de alimentar a fé (Palavra, oração, comunhão), ela esfria aos poucos. Constância não depende de sentimento: é decisão e hábito diário.",
          },
          {
            n: 2,
            texto: "O que te faz desistir no meio do caminho?",
            resposta:
              "Resposta pessoal. Gálatas 6:9 diz para não nos cansarmos de fazer o bem, porque no tempo certo vamos colher. Identifique o que costuma te fazer parar (cansaço, frustração, comparação) e combine com alguém da célula de um ajudar o outro.",
          },
          {
            n: 3,
            texto: "Seu devocional é constante?",
            resposta:
              "Resposta pessoal. Constância não é nunca falhar: é sempre voltar. Se está difícil, diminua a meta (dez minutos por dia), escolha um horário fixo e combine com alguém da célula de um lembrar o outro. As misericórdias de Deus se renovam a cada manhã (Lm 3:22-23).",
          },
          {
            n: 4,
            texto: "Do que é feito um devocional?",
            tipo: "alternativas",
            opcoes: [
              "Leitura da Bíblia, oração e aplicação na vida",
              "Ler uma frase motivacional",
              "Só pedir coisas para Deus",
              "Só ouvir louvor",
            ],
            certa: 0,
            resposta:
              "Um devocional simples tem três partes: Palavra (ler um trecho da Bíblia com atenção), oração (conversar com Deus sobre o que leu e sobre a vida: agradecer, confessar e pedir) e aplicação (o que eu vou fazer com isso hoje). Louvor e anotações ajudam, mas não substituem a Palavra e a oração (Sl 119:105; Tg 1:22).",
          },
        ],
      },
      {
        palavra: "HUMILDADE",
        icone: "droplets",
        descricao: "Considerar o outro superior a si mesmo. Ter dom ou experiência não dispensa ser ensinado.",
        versiculos: ["Fp 2:3-8", "Jo 13:12-15", "At 18:24-26"],
        perguntas: [
          {
            n: 1,
            texto: "O que é ser humilde de verdade?",
            tipo: "alternativas",
            opcoes: [
              "Aceitar tudo calado, sem opinião",
              "Pensar menos em si e cuidar do outro, como Jesus fez",
              "Nunca falar das próprias qualidades",
              "Achar que eu não valho nada",
            ],
            certa: 1,
            resposta:
              "É considerar o outro superior a si mesmo e cuidar do interesse dele, não só do seu (Fp 2:3-4). Não é se achar menos, é pensar menos em si. Jesus, sendo Deus, se esvaziou e se fez servo (Fp 2:5-8). Humilde também aceita ser ensinado, como Apolo (At 18:24-26).",
          },
          {
            n: 2,
            texto: "Por que Jesus lavou os pés dos discípulos?",
            tipo: "alternativas",
            opcoes: [
              "Para mostrar que era mais forte que eles",
              "Para deixar o exemplo de que quem é grande serve",
              "Porque era um ritual obrigatório da Páscoa",
              "Porque os discípulos não sabiam se lavar",
            ],
            certa: 1,
            resposta:
              "Para deixar um exemplo: quem é grande serve (Jo 13:14-15). Lavar os pés era tarefa de servo, e o Mestre fez isso. Ele mostrou que no Reino a grandeza se mede pelo serviço, e que devemos fazer o mesmo uns pelos outros.",
          },
          {
            n: 3,
            texto: "Como posso amar ao próximo?",
            tipo: "livre",
            resposta:
              "Com atitudes, não só com palavras (1Jo 3:18): servir, ouvir, perdoar, ajudar, falar a verdade com amor. Jesus resumiu: amar o próximo como a si mesmo (Mt 22:39), e o bom samaritano mostra que o próximo é quem precisa de ajuda perto de mim (Lc 10:36-37). Vale ponto quem trouxer uma atitude concreta.",
          },
        ],
      },
    ],
  },
  {
    id: "e4",
    nome: "Servindo",
    objetivo: "Entender o serviço cristão, a importância da igreja, a comunhão e o compromisso com o próximo.",
    icone: "bacia",
    pontos: [
      {
        palavra: "PERTENCIMENTO",
        icone: "house",
        descricao: "Fazer parte da família de Deus, criar raiz e não ficar com um pé dentro e outro fora.",
        versiculos: ["Ef 2:19", "Rm 12:5"],
        perguntas: [
          {
            n: 1,
            texto: "O que é fazer parte da família de Deus?",
            tipo: "livre",
            resposta:
              "É deixar de ser estrangeiro e passar a ser da família de Deus (Ef 2:19): filho, com irmãos, com lugar e com responsabilidade. Pertencer é criar raiz, estar comprometido, e não ficar com um pé dentro e outro fora.",
          },
          {
            n: 2,
            texto: "Por que precisamos da igreja?",
            tipo: "alternativas",
            opcoes: [
              "Não precisamos: dá para seguir Jesus sozinho",
              "Para manter uma tradição de família",
              "Porque a salvação depende de frequentar",
              "Porque ninguém cresce sozinho: somos um só corpo",
            ],
            certa: 3,
            resposta:
              "Porque ninguém cresce sozinho. Somos um só corpo e membros uns dos outros (Rm 12:5). Na igreja somos ensinados, cuidados, corrigidos e usados por Deus para servir. A vida cristã foi feita para ser vivida em comunidade.",
          },
          {
            n: 3,
            texto: "O que é viver em comunhão? Tem vivido isso constantemente?",
            resposta:
              "Comunhão é viver a vida junto como família de Deus: compartilhar, cuidar, orar uns pelos outros e estar presente na alegria e na dificuldade (At 2:42-47). É mais do que estar no mesmo lugar: é se importar. A segunda parte é pessoal: pense com quem da célula você tem vivido isso fora dos encontros.",
          },
        ],
      },
      {
        palavra: "COMUNHÃO",
        icone: "users",
        descricao: "Comunhão é dar prioridade ao momento certo. Mesmo sem vontade, com preguiça ou sem afinidade com alguém, não deixar de ter um momento de comunhão justamente com essa pessoa: assim glorificamos a Deus. É viver em célula, não só ir à célula: estar perto, sair juntos e se reunir além do dia da célula. Levar a comunhão a sério.",
        versiculos: ["Rm 15:7", "1Jo 4:20", "Ef 4:2-3", "At 2:42-47"],
        perguntas: [
          {
            n: 1,
            texto: "Comunhão depende de vontade ou de decisão?",
            tipo: "alternativas",
            opcoes: [
              "De sorte: depende de as pessoas serem legais",
              "De vontade: só com quem temos afinidade",
              "De decisão: escolhemos acolher como Cristo nos acolheu",
              "De tempo livre: só quando sobra tempo",
            ],
            certa: 2,
            resposta:
              "De decisão. Nem sempre teremos vontade ou afinidade, mas escolhemos acolher como Cristo nos acolheu (Rm 15:7) e nos esforçar para manter a unidade (Ef 4:3). A igreja de Atos perseverava na comunhão (At 2:42): era prioridade, não sobra de tempo.",
          },
          {
            n: 2,
            texto: "Existe alguém na célula com quem você evita ter comunhão? Por quê?",
            resposta:
              "Resposta pessoal. 1 João 4:20 é direto: quem diz que ama a Deus, mas não ama o irmão, está mentindo. Pense em quem você tem evitado e dê um passo esta semana: uma mensagem, um convite, uma conversa.",
          },
          {
            n: 3,
            texto: "Você é estratégico para viver comunhão?",
            resposta:
              "Resposta pessoal. Ser estratégico é não esperar sobrar tempo: marcar um lanche, chamar alguém para ir junto ao culto, mandar mensagem para quem faltou, lembrar dos aniversários. A igreja de Atos se reunia nas casas com alegria e sinceridade de coração (At 2:46). Escolha uma pessoa e uma atitude para esta semana.",
          },
        ],
      },
      {
        palavra: "CORPO",
        icone: "puzzle",
        descricao: "A célula faz parte de algo maior, a igreja. Cada membro tem sua função.",
        versiculos: ["1Co 12:12-27"],
        perguntas: [
          {
            n: 1,
            texto: "Qual é a sua função no corpo de Cristo?",
            resposta:
              "Cada membro tem uma função e nenhuma é menos importante (1Co 12:18-22). Sua função tem a ver com os dons que Deus te deu e com as necessidades ao seu redor. Se ainda não sabe, comece servindo onde há necessidade e peça ajuda ao seu líder para descobrir.",
          },
          {
            n: 2,
            texto: "Por que a célula precisa da igreja?",
            tipo: "alternativas",
            opcoes: [
              "Não precisa: a célula é independente",
              "Só para usar o espaço do templo",
              "Porque a igreja controla tudo o que a célula faz",
              "Porque a célula é parte do corpo: a igreja dá direção, ensino e cobertura",
            ],
            certa: 3,
            resposta:
              "Porque a célula é parte de algo maior. Um membro separado do corpo não sobrevive (1Co 12:12-27). A igreja dá direção, ensino, cobertura e unidade; a célula é onde isso vira relacionamento próximo. Uma completa a outra.",
          },
        ],
      },
      {
        palavra: "SERVIÇO",
        icone: "hand-helping",
        descricao: "Servir sem se esvaziar: o fazer para Deus não pode tomar o lugar de estar com Deus.",
        versiculos: ["Lc 10:38-42"],
        perguntas: [
          {
            n: 1,
            texto: "Por que um cristão deve servir?",
            tipo: "livre",
            resposta:
              "Porque Jesus veio para servir, e não para ser servido (Mc 10:45), e nos chamou para fazer o mesmo. Servir é expressão de amor a Deus e ao próximo, não um jeito de ganhar aprovação. Cada um recebeu dons para servir os outros (1Pe 4:10).",
          },
          {
            n: 2,
            texto: "Dá para servir muito e mesmo assim estar longe de Deus?",
            tipo: "alternativas",
            opcoes: [
              "Dá: Marta servia muito, mas se distraiu do essencial",
              "Só quem serve fora da igreja",
              "Não: quem serve está sempre perto de Deus",
              "Não: servir substitui a oração",
            ],
            certa: 0,
            resposta:
              "Dá. Marta estava ocupada servindo Jesus, mas ansiosa e distante do essencial; Maria escolheu a melhor parte: ficar aos pés dEle (Lc 10:41-42). O fazer para Deus nunca pode tomar o lugar do estar com Deus.",
          },
          {
            n: 3,
            texto: "Por que devemos especificamente servir na igreja também?",
            tipo: "livre",
            resposta:
              "Porque a igreja é o corpo de Cristo e cada um recebeu dons para edificar os outros (1Co 12:7; 1Pe 4:10). Servir na igreja fortalece a família da fé (Gl 6:10), forma o caráter e ajuda mais gente a chegar perto de Deus. Servir no mundo e servir na igreja não competem: um alimenta o outro.",
          },
        ],
      },
      {
        palavra: "EXCELÊNCIA",
        icone: "gem",
        descricao: "Fazer tudo para a glória de Deus, nos mínimos detalhes. Cada função da célula tem um propósito, e ninguém fica sozinho, nem visitante nem membro.",
        versiculos: ["Cl 3:23", "1Co 10:31", "Rm 15:7"],
        perguntas: [
          {
            n: 3,
            texto: "Por que um cristão deve ser excelente?",
            tipo: "livre",
            resposta:
              "Porque representamos Jesus em tudo o que fazemos, e o nosso jeito de fazer fala dEle. Daniel se destacou porque nele havia um espírito excelente (Dn 6:3). Excelência não é perfeição: é fazer o melhor com o que temos, de coração, como para o Senhor (Cl 3:23).",
          },
          {
            n: 1,
            texto: "Por que fazer as coisas com excelência glorifica a Deus?",
            tipo: "alternativas",
            opcoes: [
              "Porque fazemos para o Senhor, e não para as pessoas",
              "Para sermos elogiados",
              "Porque Deus só ama quem é perfeito",
              "Porque a igreja exige",
            ],
            certa: 0,
            resposta:
              "Porque fazemos para o Senhor, e não para as pessoas (Cl 3:23). Excelência não é perfeccionismo: é dar o nosso melhor nos detalhes, mostrando que Deus merece o melhor. Até no comer e no beber, tudo para a glória de Deus (1Co 10:31).",
          },
          {
            n: 2,
            texto: "Qual é o propósito da sua função na célula, além de cumprir uma tarefa?",
            resposta:
              "Cada função existe para servir pessoas e aproximá-las de Deus: a dinâmica quebra o gelo, o louvor prepara o coração, o acolhimento faz ninguém ficar sozinho. Quando entendemos o propósito, a tarefa vira ministério.",
          },
          {
            n: 4,
            texto: "Quais funções são voltadas a chamar atenção dos membros?",
            tipo: "alternativas",
            opcoes: [
              "Louvor, palavra e oração",
              "Dinâmica, recepção, lanche, mídia e anfitrião",
              "Só o líder",
              "Só a dinâmica",
            ],
            certa: 1,
            resposta:
              "Dinâmica (quebra o gelo e faz todo mundo participar), recepção (ninguém fica sozinho), lanche (a mesa aproxima), mídia (a célula é lembrada durante a semana) e anfitrião (a casa preparada mostra que a gente esperava cada pessoa), além dos momentos extra célula. Elas aproximam as pessoas para que cheguem até Jesus.",
          },
          {
            n: 5,
            texto: "Quais funções são voltadas à parte espiritual de chamar a presença de Deus?",
            tipo: "livre",
            resposta:
              "Louvor (tira o foco de nós, coloca em Deus e prepara o coração para a Palavra), Palavra (leva a Bíblia para a vida real de quem está ali) e oração (cuida das necessidades reais: ninguém sai sem alguém ter orado por ele). Mas toda função é espiritual quando é feita para Deus (Cl 3:23).",
          },
        ],
        extra: {
          titulo: "O propósito de cada função",
          cards: [
            { titulo: "DINÂMICA", texto: "Não é só para jogar e se divertir. Quebra o gelo, chama a atenção do visitante e faz ele participar mais. Quem conduz pensa na célula durante a semana." },
            { titulo: "LOUVOR", texto: "Tira o foco de nós e coloca em Deus, e prepara o coração para a Palavra." },
            { titulo: "PALAVRA", texto: "Não é palestra, é conversa. Leva a Bíblia para a vida real de quem está ali." },
            { titulo: "ORAÇÃO", texto: "Cuida das necessidades reais. Ninguém sai sem alguém ter orado por ele." },
            { titulo: "RECEPÇÃO", texto: "Receber na porta, chamar pelo nome, sentar perto do visitante e mandar mensagem depois. Ninguém fica sozinho." },
            { titulo: "LANCHE", texto: "A mesa aproxima. É onde as conversas de verdade acontecem." },
            { titulo: "MÍDIA", texto: "Registra e divulga, e faz a célula ser lembrada durante a semana." },
            { titulo: "ANFITRIÃO", texto: "A casa preparada mostra que a gente estava esperando cada pessoa." },
            { titulo: "EXTRA CÉLULA", texto: "Nós precisamos viver momentos fora da célula para não parecer algo que seja para bater ponto" },
          ],
        },
      },
      {
        palavra: "EVANGELISMO",
        icone: "megaphone",
        descricao: "Levar alguém até Jesus de forma simples: testemunhar, convidar, compartilhar a fé.",
        versiculos: ["Jo 1:40-42", "At 1:8", "1Pe 3:15"],
        perguntas: [
          {
            n: 1,
            texto: "Por que devemos falar de Jesus?",
            tipo: "livre",
            resposta:
              "Porque recebemos a melhor notícia do mundo, e ela não é para guardar. Jesus nos fez testemunhas (At 1:8). André encontrou Jesus e logo levou o irmão, Pedro (Jo 1:40-42). Devemos estar prontos para explicar a nossa esperança, com mansidão e respeito (1Pe 3:15).",
          },
          {
            n: 2,
            texto: "Quem te levou até Jesus?",
            resposta:
              "Resposta pessoal. Alguém foi o \"André\" da sua vida. Agradeça a Deus por essa pessoa e pense: para quem você pode ser esse André agora?",
          },
          {
            n: 3,
            texto: "Já ouviu algum testemunho que impactou você?",
            resposta:
              "Resposta pessoal. Testemunho é contar o que Deus fez. O cego curado não sabia explicar tudo, mas disse: \"Eu era cego e agora vejo\" (Jo 9:25). Conte um testemunho que te marcou e o que ele te ensinou sobre Deus.",
          },
          {
            n: 4,
            texto: "Seu testemunho poderia impactar vidas?",
            tipo: "alternativas",
            opcoes: [
              "Só pastores têm testemunho",
              "Não: só testemunhos de milagres impactam",
              "Só se eu souber falar bonito",
              "Sim: o que Deus fez em mim pode alcançar outras pessoas",
            ],
            certa: 3,
            resposta:
              "Sim. A samaritana só contou o que Jesus tinha feito com ela, e muitos da cidade creram (Jo 4:39). Não precisa ser uma história dramática: mudança de caráter, perdão, paz e propósito também são testemunho. Eles venceram pelo sangue do Cordeiro e pela palavra do testemunho (Ap 12:11).",
          },
          {
            n: 5,
            texto: "Como podemos evangelizar dentro da visão da célula?",
            tipo: "livre",
            resposta:
              "Orando pelos amigos que queremos alcançar, convidando para a célula e para os encontros extra célula, recebendo bem quem chega (recepção, lanche e dinâmica fazem diferença), acompanhando depois com mensagem e amizade, e participando juntos dos evangelismos da igreja. Cada membro pode ter uma lista de nomes por quem ora e a quem convida.",
          },
          {
            n: 6,
            texto: "Onde mais podemos evangelizar?",
            tipo: "livre",
            resposta:
              "Em todo lugar onde já estamos: escola, faculdade, trabalho, família, vizinhança, academia, redes sociais e nos evangelismos da igreja. Jesus mandou ser testemunhas em Jerusalém, na Judeia, em Samaria e até os confins da terra (At 1:8): começa perto e vai longe.",
          },
        ],
      },
    ],
  },
  {
    id: "e5",
    nome: "Liderando",
    objetivo: "Desenvolver responsabilidade espiritual e influenciar pelo exemplo.",
    icone: "tocha",
    pontos: [
      {
        palavra: "DELEGAÇÃO",
        icone: "network",
        descricao: "Líder que faz tudo sozinho se esgota e não forma ninguém. Liderar é distribuir.",
        versiculos: ["Êx 18:13-23"],
        perguntas: [
          {
            n: 1,
            texto: "Por que um líder não deve fazer tudo sozinho?",
            tipo: "alternativas",
            opcoes: [
              "Porque fazer sozinho é preguiça",
              "Porque se esgota e não forma ninguém",
              "Porque o líder não precisa trabalhar",
              "Porque os membros mandam no líder",
            ],
            certa: 1,
            resposta:
              "Porque ele se esgota e não forma ninguém. Jetro disse a Moisés que aquilo não era bom e que ele ia se cansar (Êx 18:17-18). Delegar não é se livrar do trabalho: é multiplicar o cuidado e dar a outros a chance de crescer.",
          },
          {
            n: 3,
            texto: "Para quem devo delegar funções?",
            tipo: "livre",
            resposta:
              "Para pessoas capazes, que temem a Deus, verdadeiras e íntegras, como Jetro ensinou a Moisés (Êx 18:21), e fiéis para ensinar outros (2Tm 2:2). Comece com quem é comprometido e tem disposição, mesmo sem experiência, e acompanhe de perto: delegar é formar, não largar.",
          },
          {
            n: 4,
            texto: "Como eu posso ser excelente?",
            resposta:
              "Resposta pessoal. Fazendo tudo como para o Senhor (Cl 3:23): preparar com antecedência, cumprir o que combinou, cuidar dos detalhes, pedir ajuda e continuar aprendendo. Um líder excelente não faz tudo sozinho: faz o que é certo e forma outros para fazer junto.",
          },
        ],
      },
      {
        palavra: "CÉLULA SAUDÁVEL",
        icone: "network",
        descricao: "Líder que faz tudo sozinho se esgota e não forma ninguém. Liderar é distribuir.",
        versiculos: ["Êx 18:13-23"],
        perguntas: [
          {
            n: 1,
            texto: "O que é uma célula saudável?",
            tipo: "livre",
            resposta:
              "É uma célula que funciona mesmo quando o líder não pode estar, tem discipulado (vida na vida), vive comunhão também fora dos encontros, ora constantemente, prega o amor de Cristo e sonha com a multiplicação. A igreja de Atos é o modelo: ensino, comunhão, oração, cuidado uns dos outros e gente nova chegando (At 2:42-47).",
          },
          {
            n: 2,
            texto: "Quais são as 5 submetas?",
            tipo: "livre",
            resposta:
              "São os cinco cards desta parte: 1) discipulado: viver vida na vida, caminhar junto; 2) comunhão: viver junto também fora da célula, dos cultos e dos encontros; 3) sonhar com a multiplicação, confiando nos planos de Deus; 4) pregar o amor de Cristo: ensinar a passar adiante o amor que nos resgatou; 5) orar constantemente, buscando a presença do Senhor acima de tudo. Quando essas cinco acontecem, a célula funciona mesmo quando o líder não pode estar.",
          },
          {
            n: 3,
            texto: "Como formar um núcleo?",
            tipo: "livre",
            resposta:
              "O núcleo são as pessoas mais comprometidas, que sustentam a célula junto com o líder. Jesus escolheu doze para estarem com Ele e investiu ainda mais de perto em três (Mc 3:14; Mc 9:2). Para formar: ore pedindo direção, identifique pessoas fiéis e disponíveis (2Tm 2:2), invista nelas com discipulado, dê responsabilidades e caminhe junto.",
          },
          {
            n: 4,
            texto: "O que é um discipulado?",
            tipo: "alternativas",
            opcoes: [
              "Um curso para virar líder",
              "Uma aula de Bíblia por semana",
              "Caminhar junto com alguém, vida na vida, ajudando a seguir Jesus",
              "Uma conversa marcada só quando tem problema",
            ],
            certa: 2,
            resposta:
              "É caminhar junto com alguém para ajudá-lo a seguir Jesus de perto: ensinar, acompanhar, corrigir com amor e ser exemplo (Mt 28:19-20). Não é só marcar para conversar: é viver vida na vida, até essa pessoa também discipular outras (2Tm 2:2). Depois da presença de Deus, talvez seja o ponto mais importante de uma célula saudável.",
          },
        ],
        extra: {
          titulo: "Uma célula saudável",
          cards: [
            { titulo: "Funciona mesmo sem o líder presente", texto: "Uma célula que está completamente saudável funciona normalmente em um dia que o líder não conseguir participar" },
            { titulo: "Tem discipulado", texto: "Discipulado não é só marcar para conversar mas é viver vida na vida, caminhar junto. Arrisco a dizer que após a presença de Deus seja o ponto mais importante de todos." },
            { titulo: "Vive comunhão junto!", texto: "Viver comunhão faz parte do discipulado mas não se deve viver apenas em célula, cultos ou encontros individuais. Viva célula em dias diferentes." },
            { titulo: "Sonha com a multiplicação", texto: "Devemos sonhar e confiar nos planos de Deus, correr atrás de sempre evoluir" },
            { titulo: "Prega o amor de Cristo junto!", texto: "Ensine a passar esse amor que um dia te resgatou!" },
            { titulo: "Ora constantemente", texto: "Esteja sempre em oração buscando a presença do Senhor acima de todas as coisas!" },
          ],
        },
      },
      {
        palavra: "EXEMPLO",
        icone: "footprints",
        descricao: "Autoridade de verdade se mostra servindo, como Jesus lavando os pés.",
        versiculos: ["Jo 13:12-15"],
        perguntas: [
          {
            n: 1,
            texto: "O que é liderar pelo exemplo?",
            tipo: "livre",
            resposta:
              "É viver primeiro o que você ensina. As pessoas seguem mais o que veem do que o que ouvem. Jesus deu o exemplo para que fizéssemos como Ele fez (Jo 13:15).",
          },
          {
            n: 2,
            texto: "Como Jesus liderou?",
            tipo: "alternativas",
            opcoes: [
              "Fazendo tudo sozinho",
              "Servindo, com amor e presença, andando junto",
              "Dando ordens de longe",
              "Com medo e ameaças",
            ],
            certa: 1,
            resposta:
              "Servindo. Ele tinha toda a autoridade e mesmo assim lavou os pés dos discípulos (Jo 13:3-5). Liderou com amor, verdade, paciência e presença: andou junto, ensinou, corrigiu e enviou.",
          },
        ],
      },
      {
        palavra: "APRENDIZADO",
        icone: "graduation-cap",
        descricao: "O líder continua sendo ensinado. Ser ensinável é sinal de maturidade.",
        versiculos: ["At 18:24-26"],
        perguntas: [
          {
            n: 1,
            texto: "Por que um líder precisa continuar aprendendo?",
            tipo: "alternativas",
            opcoes: [
              "Só para conseguir um cargo maior",
              "Não precisa: o líder já sabe tudo",
              "Porque ninguém sabe tudo, e ser ensinável é sinal de maturidade",
              "Porque a igreja obriga",
            ],
            certa: 2,
            resposta:
              "Porque ninguém sabe tudo, e quem para de aprender para de crescer. Apolo era eloquente e conhecia bem as Escrituras, mas Priscila e Áquila lhe explicaram com mais exatidão o caminho de Deus (At 18:24-26). Ser ensinável é sinal de maturidade.",
          },
          {
            n: 2,
            texto: "Como você reage quando é corrigido?",
            resposta:
              "Resposta pessoal. Apolo recebeu a correção e foi ainda mais útil depois (At 18:27-28). Provérbios diz que quem ama a disciplina ama o conhecimento (Pv 12:1). Correção recebida com humildade vira crescimento.",
          },
        ],
      },
    ],
  },
  {
    id: "e6",
    nome: "Multiplicando",
    objetivo: "Compartilhar a fé, ajudar outros a crescer e formar novos discípulos.",
    icone: "arvore",
    pontos: [
      {
        palavra: "MULTIPLICAÇÃO",
        icone: "sprout",
        descricao: "Formar pessoas que formam outras pessoas: quatro gerações num só versículo.",
        versiculos: ["2Tm 2:2"],
        perguntas: [
          {
            n: 1,
            texto: "O que é fazer discípulos?",
            tipo: "livre",
            resposta:
              "É ajudar alguém a seguir Jesus de perto: ensinar, acompanhar e ser exemplo, até que essa pessoa também ensine outros. 2 Timóteo 2:2 mostra quatro gerações: Paulo, Timóteo, pessoas fiéis e outros. Discípulo de verdade se multiplica.",
          },
          {
            n: 2,
            texto: "Quem investiu em você na fé?",
            resposta:
              "Resposta pessoal. Lembre o nome de quem investiu tempo em você. Agradeça a essa pessoa esta semana e pense em quem você pode começar a acompanhar.",
          },
          {
            n: 3,
            texto: "Como treinar um líder?",
            tipo: "livre",
            resposta:
              "Do jeito de Jesus: chamar para perto, ensinar, mostrar fazendo, deixar fazer junto, depois deixar fazer sozinho acompanhando de perto, e enviar (Mc 3:14; Lc 10:1). Paulo ensinou Timóteo para que ele ensinasse outros (2Tm 2:2). Treinar um líder é dar responsabilidade, corrigir com amor e celebrar cada passo.",
          },
        ],
      },
      {
        palavra: "PASTOREIO",
        icone: "heart-handshake",
        descricao: "Cuidar de quem está frágil. Quem já caiu e foi restaurado entende melhor o outro.",
        versiculos: ["Jo 21:15-17", "Gl 6:1-2", "1Pe 5:2-3"],
        perguntas: [
          {
            n: 1,
            texto: "Por que Jesus restaurou Pedro antes de dizer \"apascenta as minhas ovelhas\"?",
            tipo: "alternativas",
            opcoes: [
              "Porque Pedro não sabia pescar",
              "Porque Pedro pediu um cargo",
              "Para mostrar que Pedro era melhor que os outros",
              "Porque quem foi restaurado cuida dos outros com mansidão",
            ],
            certa: 3,
            resposta:
              "Porque Pedro tinha negado Jesus três vezes, e Jesus o restaurou com três perguntas de amor (Jo 21:15-17). Ninguém cuida bem dos outros carregando culpa. Quem foi restaurado entende a fragilidade do outro e cuida com mansidão (Gl 6:1).",
          },
          {
            n: 2,
            texto: "Quem perto de você está frágil hoje, e como você pode cuidar dessa pessoa?",
            resposta:
              "Resposta pessoal. Levem as cargas uns dos outros (Gl 6:2). Pense num nome e numa atitude prática: uma mensagem, uma visita, uma oração junto. Pastorear é cuidar de boa vontade, não por obrigação (1Pe 5:2).",
          },
          {
            n: 3,
            texto: "Como posso pedir ajuda a minha supervisão ou liderança?",
            resposta:
              "Com sinceridade e sem esperar a situação piorar: procure o seu líder ou supervisor, explique o que está acontecendo, peça oração e direção. A liderança existe para cuidar (Hb 13:17), e na multidão de conselheiros há segurança (Pv 11:14). Pedir ajuda é sinal de maturidade, não de fraqueza.",
          },
        ],
      },
      {
        palavra: "ENVIO",
        icone: "send",
        descricao: "Multiplicar também é enviar: preparar alguém para ir além de você, liderar uma nova célula e celebrar quando ela nasce.",
        versiculos: ["Mt 28:18-20", "At 13:1-3"],
        perguntas: [
          {
            n: 1,
            texto: "O que Jesus quis dizer com \"fazei discípulos de todas as nações\"?",
            tipo: "alternativas",
            opcoes: [
              "Que era só para os doze apóstolos",
              "Que a missão é de todos nós e para todos os povos",
              "Que só vale evangelizar em outro país",
              "Que só missionários devem evangelizar",
            ],
            certa: 1,
            resposta:
              "Que a missão é de todos nós e para todos os povos: ir, batizar e ensinar a obedecer tudo o que Ele ordenou, com a promessa de que Ele está conosco todos os dias (Mt 28:19-20). Começa onde estamos e vai até os confins da terra.",
          },
          {
            n: 2,
            texto: "Quem você está preparando para ir além de você?",
            resposta:
              "Resposta pessoal. A igreja de Antioquia orou e enviou Barnabé e Saulo, dois dos seus melhores (At 13:1-3). Multiplicar é preparar alguém para liderar e celebrar quando ele vai. Quem é essa pessoa para você?",
          },
        ],
      },
    ],
  },
];
