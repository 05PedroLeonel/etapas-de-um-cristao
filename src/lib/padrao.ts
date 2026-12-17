// Sala de teste (homologação): é a opção "Testar como membro" da página inicial. Qualquer pessoa pode
// entrar nela para experimentar o site. Nenhuma célula de verdade fica aqui: cada célula tem a sua sala,
// que só se acessa pelo QR Code dela ou pelo "Entrar em sala" (nome e senha).
// As senhas pessoais de líder da sala de teste valem no "Sou líder" da página inicial e liberam o
// "Criar sala" (só líderes com senha criam salas). A senha geral (líder central) só libera o "Criar sala"
// para salas temporárias (3 dias) e não abre painel nenhum. As senhas não ficam no código: cada uma é
// um cofre cifrado na gênese da sala de teste (public/celulas/<id>.json).
// O token abaixo é a chave da sala de teste: quem abrir o site entra nela, e é para ser assim.
// Sem esta constante (null), somem "Testar como membro", "Sou líder" e "Criar sala" da página inicial.
export const CELULA_PADRAO: { nome: string; token: string } | null = {
  nome: "Sala de teste",
  token: "EPzYE56xwKpmtKMuPc8yd9sN_-K4pdyJESp-q918Q54.GuDKg9wGcqnCkwVzXLEewQ",
};
