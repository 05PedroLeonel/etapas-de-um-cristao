// Sugestões de resposta para cada pergunta do conteúdo inicial.
// Aparecem só no painel do líder, já preenchidas e editáveis, para ele enviar na hora certa.
// Perguntas pessoais começam com "Resposta pessoal": servem de guia para o líder conduzir a conversa.

const SUGESTOES: Record<string, string> = {
  // Etapa 1 · Conhecendo
  "p-jesus-1":
    "Jesus deixou a glória, viveu sem pecado e morreu na cruz no meu lugar, levando o castigo que era meu. Ressuscitou ao terceiro dia e abriu o caminho até o Pai (Jo 14:6). Por causa dEle eu posso ser perdoado, ter uma vida nova e um relacionamento com Deus.",
  "p-jesus-2":
    "O pecado. Todos pecaram (Rm 3:23) e o salário do pecado é a morte (Rm 6:23). Jesus morreu para pagar essa dívida no nosso lugar, por amor (Jo 3:16; Rm 5:8). Não foi acidente: foi o plano de Deus para nos trazer de volta para perto dEle.",
  "p-evangelho-1":
    "Não. Todos pecaram e estão longe da glória de Deus (Rm 3:23). Ninguém merece, e é por isso que se chama graça: um favor que não merecemos. A salvação é presente de Deus, não prêmio por bom comportamento (Ef 2:8-9).",
  "p-evangelho-2":
    "O salário do pecado é a morte, a separação de Deus. O presente gratuito de Deus é a vida eterna em Cristo Jesus (Rm 6:23). Salário a gente recebe pelo que fez; presente a gente só aceita.",
  "p-decisao-1":
    "Reconhecer que é pecador, se arrepender (mudar de direção), crer que Jesus morreu e ressuscitou por você e confessar Jesus como Senhor da sua vida (Rm 10:9). Não é ritual nem esforço: é entregar a vida a Ele e passar a segui-lo.",
  "p-decisao-2":
    "Resposta pessoal. Pedro só viu o milagre quando obedeceu à palavra de Jesus (Lc 5:5). Crer que Jesus existe até os demônios creem (Tg 2:19); seguir é deixar Ele mandar no barco. Pense numa área concreta (tempo, relacionamentos, dinheiro, celular) e entregue isso a Ele esta semana.",
  "p-devocional-1":
    "Sim. Relacionamento se constrói com convivência. Jesus ensinou a orar a sós com o Pai (Mt 6:6) e a pedir o pão de cada dia (Mt 6:11): dependência diária. O devocional não serve para ganhar o amor de Deus; é a resposta a quem já nos ama.",
  "p-devocional-2":
    "Resposta pessoal. Se ainda não tem, comece simples: um capítulo por dia (Marcos é ótimo para começar), no mesmo horário, com uma pergunta: o que esse texto me mostra sobre Deus e o que eu faço com isso hoje? Constância vale mais que quantidade.",

  // Etapa 2 · Aprendendo
  "p-estudo-1":
    "Ler é percorrer o texto. Estudar é parar, observar e perguntar: quem escreveu, para quem, em que situação, o que significa e como aplicar. Paulo pede que a gente maneje bem a palavra da verdade (2Tm 2:15). Um método simples: ler, observar, aplicar.",
  "p-estudo-2":
    "Porque um versículo fora do contexto pode parecer dizer o que nunca disse. O que vem antes e depois, o livro, a época e para quem foi escrito protegem de interpretações erradas e mostram o sentido que Deus quis comunicar.",
  "p-profundidade-1":
    "Não é tempo de igreja: é ter os sentidos exercitados para discernir o bem e o mal (Hb 5:14), sair do leite e comer alimento sólido. Maduro é quem pratica o que aprende, se alimenta sozinho da Palavra e já consegue ajudar outros.",
  "p-profundidade-2":
    "Resposta pessoal. Hebreus diz que eles já deveriam ser mestres, mas ainda precisavam de leite (Hb 5:12). Conhecimento que não vira prática não amadurece. Escolha uma coisa que você já sabe e coloque em prática esta semana.",
  "p-oracao-1":
    "Conversar com Deus com sinceridade: falar e ouvir, louvar, agradecer, confessar e pedir. Não é discurso bonito nem fórmula. Os Salmos mostram oração honesta: dor (Sl 13), saudade de Deus (Sl 42) e arrependimento (Sl 51).",
  "p-oracao-2":
    "Sim, e Deus quer isso. Davi perguntou \"até quando?\" (Sl 13:1) e confessou o pecado sem esconder (Sl 51). Deus já conhece o coração: sinceridade não O assusta, aproxima. Ele prefere um coração quebrantado a palavras ensaiadas (Sl 51:17).",

  // Etapa 3 · Sendo formado
  "p-emocoes-1":
    "Sim. O salmista abre o coração diante de Deus e pergunta por que a alma está abatida (Sl 42:5). Deus não pede que a gente finja: Ele acolhe e cuida (1Pe 5:7). Sentir não é pecado; o que importa é o que fazemos com o que sentimos.",
  "p-emocoes-2":
    "Resposta pessoal. O Salmo 42 mostra um caminho: ser honesto com o que sente, conversar com a própria alma e lembrar quem Deus é (\"espera em Deus\"). E não ficar sozinho: procure alguém da célula ou o seu líder.",
  "p-restauracao-1":
    "Porque Elias estava esgotado, com medo e querendo morrer (1Rs 19:4). Antes de qualquer cobrança, Deus deu sono, comida e presença: cuidou do corpo e da alma. Deus não quebra a cana quebrada (Is 42:3). Primeiro restauração, depois missão.",
  "p-restauracao-2":
    "Resposta pessoal. Jesus convida os cansados e sobrecarregados a ir até Ele para encontrar descanso (Mt 11:28-30). Dê nome ao que tem pesado e leve isso a Ele em oração. Descansar também é obediência.",
  "p-habitos-1":
    "A fé aparece nos detalhes: nas escolhas pequenas, no uso do tempo e do celular, no jeito de tratar as pessoas. Hábito é o que fazemos sem pensar, por isso mostra quem somos de verdade. A pergunta não é \"sou perfeito?\", mas \"meus hábitos apontam para Jesus?\" (1Co 10:31).",
  "p-habitos-2":
    "A boca fala do que o coração está cheio (Lc 6:45). Fofoca, palavrão, mentira ou crítica o tempo todo mostram um coração que precisa ser tratado. Que nossas palavras edifiquem e tenham graça (Ef 4:29; Cl 4:6).",
  "p-constancia-1":
    "Porque a empolgação passa, a rotina pesa e as distrações disputam a nossa atenção. Quando deixamos de alimentar a fé (Palavra, oração, comunhão), ela esfria aos poucos. Constância não depende de sentimento: é decisão e hábito diário.",
  "p-constancia-2":
    "Resposta pessoal. Gálatas 6:9 diz para não nos cansarmos de fazer o bem, porque no tempo certo vamos colher. Identifique o que costuma te fazer parar (cansaço, frustração, comparação) e combine com alguém da célula de um ajudar o outro.",
  "p-humildade-1":
    "É considerar o outro superior a si mesmo e cuidar do interesse dele, não só do seu (Fp 2:3-4). Não é se achar menos, é pensar menos em si. Jesus, sendo Deus, se esvaziou e se fez servo (Fp 2:5-8). Humilde também aceita ser ensinado, como Apolo (At 18:24-26).",
  "p-humildade-2":
    "Para deixar um exemplo: quem é grande serve (Jo 13:14-15). Lavar os pés era tarefa de servo, e o Mestre fez isso. Ele mostrou que no Reino a grandeza se mede pelo serviço, e que devemos fazer o mesmo uns pelos outros.",

  // Etapa 4 · Servindo
  "p-pertencimento-1":
    "É deixar de ser estrangeiro e passar a ser da família de Deus (Ef 2:19): filho, com irmãos, com lugar e com responsabilidade. Pertencer é criar raiz, estar comprometido, e não ficar com um pé dentro e outro fora.",
  "p-pertencimento-2":
    "Porque ninguém cresce sozinho. Somos um só corpo e membros uns dos outros (Rm 12:5). Na igreja somos ensinados, cuidados, corrigidos e usados por Deus para servir. A vida cristã foi feita para ser vivida em comunidade.",
  "p-comunhao-1":
    "De decisão. Nem sempre teremos vontade ou afinidade, mas escolhemos acolher como Cristo nos acolheu (Rm 15:7) e nos esforçar para manter a unidade (Ef 4:3). A igreja de Atos perseverava na comunhão (At 2:42): era prioridade, não sobra de tempo.",
  "p-comunhao-2":
    "Resposta pessoal. 1 João 4:20 é direto: quem diz que ama a Deus, mas não ama o irmão, está mentindo. Pense em quem você tem evitado e dê um passo esta semana: uma mensagem, um convite, uma conversa.",
  "p-corpo-1":
    "Cada membro tem uma função e nenhuma é menos importante (1Co 12:18-22). Sua função tem a ver com os dons que Deus te deu e com as necessidades ao seu redor. Se ainda não sabe, comece servindo onde há necessidade e peça ajuda ao seu líder para descobrir.",
  "p-corpo-2":
    "Porque a célula é parte de algo maior. Um membro separado do corpo não sobrevive (1Co 12:12-27). A igreja dá direção, ensino, cobertura e unidade; a célula é onde isso vira relacionamento próximo. Uma completa a outra.",
  "p-servico-1":
    "Porque Jesus veio para servir, e não para ser servido (Mc 10:45), e nos chamou para fazer o mesmo. Servir é expressão de amor a Deus e ao próximo, não um jeito de ganhar aprovação. Cada um recebeu dons para servir os outros (1Pe 4:10).",
  "p-servico-2":
    "Dá. Marta estava ocupada servindo Jesus, mas ansiosa e distante do essencial; Maria escolheu a melhor parte: ficar aos pés dEle (Lc 10:41-42). O fazer para Deus nunca pode tomar o lugar do estar com Deus.",
  "p-excelencia-1":
    "Porque fazemos para o Senhor, e não para as pessoas (Cl 3:23). Excelência não é perfeccionismo: é dar o nosso melhor nos detalhes, mostrando que Deus merece o melhor. Até no comer e no beber, tudo para a glória de Deus (1Co 10:31).",
  "p-excelencia-2":
    "Cada função existe para servir pessoas e aproximá-las de Deus: a dinâmica quebra o gelo, o louvor prepara o coração, o acolhimento faz ninguém ficar sozinho. Quando entendemos o propósito, a tarefa vira ministério.",
  "p-evangelismo-1":
    "Porque recebemos a melhor notícia do mundo, e ela não é para guardar. Jesus nos fez testemunhas (At 1:8). André encontrou Jesus e logo levou o irmão, Pedro (Jo 1:40-42). Devemos estar prontos para explicar a nossa esperança, com mansidão e respeito (1Pe 3:15).",
  "p-evangelismo-2":
    "Resposta pessoal. Alguém foi o \"André\" da sua vida. Agradeça a Deus por essa pessoa e pense: para quem você pode ser esse André agora?",

  // Etapa 5 · Liderando
  "p-delegacao-1":
    "Porque ele se esgota e não forma ninguém. Jetro disse a Moisés que aquilo não era bom e que ele ia se cansar (Êx 18:17-18). Delegar não é se livrar do trabalho: é multiplicar o cuidado e dar a outros a chance de crescer.",
  "p-delegacao-2":
    "A escolher homens capazes, tementes a Deus, verdadeiros e íntegros, e colocá-los à frente de grupos de mil, cem, cinquenta e dez (Êx 18:21). Moisés ficaria com os casos difíceis e ensinaria o caminho ao povo. Assim todos seriam atendidos e ele aguentaria.",
  "p-exemplo-1":
    "É viver primeiro o que você ensina. As pessoas seguem mais o que veem do que o que ouvem. Jesus deu o exemplo para que fizéssemos como Ele fez (Jo 13:15).",
  "p-exemplo-2":
    "Servindo. Ele tinha toda a autoridade e mesmo assim lavou os pés dos discípulos (Jo 13:3-5). Liderou com amor, verdade, paciência e presença: andou junto, ensinou, corrigiu e enviou.",
  "p-aprendizado-1":
    "Porque ninguém sabe tudo, e quem para de aprender para de crescer. Apolo era eloquente e conhecia bem as Escrituras, mas Priscila e Áquila lhe explicaram com mais exatidão o caminho de Deus (At 18:24-26). Ser ensinável é sinal de maturidade.",
  "p-aprendizado-2":
    "Resposta pessoal. Apolo recebeu a correção e foi ainda mais útil depois (At 18:27-28). Provérbios diz que quem ama a disciplina ama o conhecimento (Pv 12:1). Correção recebida com humildade vira crescimento.",

  // Etapa 6 · Multiplicando
  "p-multiplicacao-1":
    "É ajudar alguém a seguir Jesus de perto: ensinar, acompanhar e ser exemplo, até que essa pessoa também ensine outros. 2 Timóteo 2:2 mostra quatro gerações: Paulo, Timóteo, pessoas fiéis e outros. Discípulo de verdade se multiplica.",
  "p-multiplicacao-2":
    "Resposta pessoal. Lembre o nome de quem investiu tempo em você. Agradeça a essa pessoa esta semana e pense em quem você pode começar a acompanhar.",
  "p-pastoreio-1":
    "Porque Pedro tinha negado Jesus três vezes, e Jesus o restaurou com três perguntas de amor (Jo 21:15-17). Ninguém cuida bem dos outros carregando culpa. Quem foi restaurado entende a fragilidade do outro e cuida com mansidão (Gl 6:1).",
  "p-pastoreio-2":
    "Resposta pessoal. Levem as cargas uns dos outros (Gl 6:2). Pense num nome e numa atitude prática: uma mensagem, uma visita, uma oração junto. Pastorear é cuidar de boa vontade, não por obrigação (1Pe 5:2).",
  "p-envio-1":
    "Que a missão é de todos nós e para todos os povos: ir, batizar e ensinar a obedecer tudo o que Ele ordenou, com a promessa de que Ele está conosco todos os dias (Mt 28:19-20). Começa onde estamos e vai até os confins da terra.",
  "p-envio-2":
    "Resposta pessoal. A igreja de Antioquia orou e enviou Barnabé e Saulo, dois dos seus melhores (At 13:1-3). Multiplicar é preparar alguém para liderar e celebrar quando ele vai. Quem é essa pessoa para você?",
};

/** Sugestão de resposta para uma pergunta do conteúdo inicial (perguntas novas não têm). */
export function sugestaoDeResposta(perguntaId: string): string | undefined {
  return SUGESTOES[perguntaId];
}

export const TOTAL_SUGESTOES = Object.keys(SUGESTOES).length;
