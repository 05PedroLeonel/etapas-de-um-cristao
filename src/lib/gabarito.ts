// Respostas preparadas e alternativas certas das perguntas do conteúdo inicial (src/lib/semente.ts).
// Aparecem só no painel do líder, já preenchidas e editáveis, para ele enviar na hora certa.
// Perguntas pessoais começam com "Resposta pessoal": servem de guia para o líder conduzir a conversa.
import { perguntasBase } from "./conteudo.ts";

/**
 * Perguntas que saíram do conteúdo inicial, mas continuam nas salas que não foram atualizadas:
 * a resposta preparada continua aparecendo para os líderes delas.
 */
const LEGADO: Record<string, string> = {
  // Etapa 3 · Restauração: "Por que Deus cuidou de Elias antes de mandá-lo de volta?"
  "p-restauracao-1":
    "Porque Elias estava esgotado, com medo e querendo morrer (1Rs 19:4). Antes de qualquer cobrança, Deus deu sono, comida e presença: cuidou do corpo e da alma. Deus não quebra a cana quebrada (Is 42:3). Primeiro restauração, depois missão.",
  // Etapa 5 · Delegação: "O que Jetro ensinou a Moisés?"
  "p-delegacao-2":
    "A escolher homens capazes, tementes a Deus, verdadeiros e íntegros, e colocá-los à frente de grupos de mil, cem, cinquenta e dez (Êx 18:21). Moisés ficaria com os casos difíceis e ensinaria o caminho ao povo. Assim todos seriam atendidos e ele aguentaria.",
};

/** Resposta preparada de uma pergunta do conteúdo inicial (perguntas criadas na sala não têm). */
export function sugestaoDeResposta(perguntaId: string): string | undefined {
  const r = perguntasBase().get(perguntaId)?.resposta ?? LEGADO[perguntaId];
  return r ? r : undefined;
}

/**
 * Alternativa certa de uma pergunta do conteúdo inicial, se as alternativas da sala continuam iguais
 * às do projeto (se o líder mudou as alternativas, vale o que ele marcou no editor).
 */
export function certaBase(perguntaId: string, opcoes: string[] | undefined): number | undefined {
  const b = perguntasBase().get(perguntaId);
  if (!b || b.certa === undefined || !b.opcoes || !opcoes) return undefined;
  return b.opcoes.length === opcoes.length && b.opcoes.every((o, i) => o === opcoes[i]) ? b.certa : undefined;
}

export const TOTAL_SUGESTOES = [...perguntasBase().values()].filter((p) => p.resposta).length;
