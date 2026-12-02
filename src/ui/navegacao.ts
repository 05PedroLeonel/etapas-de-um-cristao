// Para onde o site vai: abrir uma sala, voltar ao início, quais relays usar.
// Também liga o modo de armazenamento desta aba antes de qualquer leitura.
import * as A from "../lib/armazenamento";
import { tokenDoEndereco } from "../lib/celula";
import { CELULA_PADRAO } from "../lib/padrao";
import { RELAYS_PADRAO } from "../lib/relay";

const LOCAL = ["localhost", "127.0.0.1"].includes(window.location.hostname);
const PARAMS = new URLSearchParams(window.location.search);
// Em localhost dá para simular vários aparelhos no mesmo navegador (?perfil=2) e usar um relay local.
if (LOCAL && PARAMS.get("perfil")) A.definirPrefixo(`etapas[${PARAMS.get("perfil")}]`);
A.iniciarModo();

export function relays(): string[] {
  const teste = LOCAL ? PARAMS.get("relay") : null;
  if (teste) {
    const lista = teste.split(",").filter((u) => /^wss?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/mqtt$/.test(u));
    if (lista.length) return lista.slice(0, 2);
  }
  return RELAYS_PADRAO;
}

/**
 * Célula do botão "Entrar como membro"; as senhas de líder dela valem no "Sou líder" da página inicial
 * e liberam o "Criar sala". Em localhost dá para testar com outra célula: ?padrao=<token>.
 */
export function celulaPadrao(): { nome: string; token: string } | null {
  const teste = LOCAL ? PARAMS.get("padrao") : null;
  if (teste && tokenDoEndereco(`#c=${teste}`) === teste) return { nome: "Célula de teste", token: teste };
  return CELULA_PADRAO;
}

/** Abre uma sala. lembrar = false: nada fica neste celular depois que a aba fechar. */
export function irParaSala(token: string, lembrar: boolean): void {
  A.usarSessao(!lembrar);
  A.gravar("celula", token);
  history.replaceState(null, "", `${window.location.pathname}${window.location.search}#c=${token}`);
  window.location.reload();
}

/** Volta para o início (a sala continua na lista, se foi lembrada). */
export function irParaInicio(): void {
  A.apagar("celula");
  history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
  window.location.reload();
}
