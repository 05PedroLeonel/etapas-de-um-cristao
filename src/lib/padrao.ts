// Célula padrão: é a opção "Entrar como membro" da página inicial.
// As senhas de líder dela também valem no "Sou líder" da página inicial e são as que liberam
// o "Criar sala" (só líderes criam salas).
// ATENÇÃO: este token é a chave da célula. Quem abrir o site vê o botão e entra nela.
// Sem esta constante (null), somem "Entrar como membro", "Sou líder" e "Criar sala" da página inicial.
export const CELULA_PADRAO: { nome: string; token: string } | null = {
  nome: "Célula de jovens",
  token: "abCjsIw7xyEGHSUb4SJEY7EGAlejnz5DXrCuUqn0qTc.495JLxN1_kkyKdDcDw3yUw",
};
