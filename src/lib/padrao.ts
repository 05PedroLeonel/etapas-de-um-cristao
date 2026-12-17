// Sala de teste (homologação): é a opção "Testar como membro" da página inicial. Qualquer pessoa pode
// entrar nela para experimentar o site. Nenhuma célula de verdade fica aqui: cada célula tem a sua sala,
// que só se acessa pelo QR Code dela ou pelo "Entrar em sala" (nome e senha).
// As senhas de líder da sala de teste valem no "Sou líder" da página inicial e são as que liberam o
// "Criar sala" (só líderes com senha criam salas).
// O token abaixo é a chave da sala de teste: quem abrir o site entra nela, e é para ser assim.
// Sem esta constante (null), somem "Testar como membro", "Sou líder" e "Criar sala" da página inicial.
export const CELULA_PADRAO: { nome: string; token: string } | null = {
  nome: "Sala de teste",
  token: "mWpdh7wOUNnbKU-Wocexo0H5c4BAEUQY5J_Zqb4OprQ.VMT1Guf78wzjgxeuZyazNw",
};
