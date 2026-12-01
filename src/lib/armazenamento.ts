// localStorage com prefixo e sem estourar erro (modo privado, cota cheia, etc.).

let prefixo = "etapas";

/** Em localhost dá para simular vários aparelhos no mesmo navegador: ?perfil=2 */
export function definirPrefixo(p: string): void {
  prefixo = p;
}

export function ler<T>(chave: string): T | undefined {
  try {
    const s = localStorage.getItem(`${prefixo}.${chave}`);
    return s ? (JSON.parse(s) as T) : undefined;
  } catch {
    return undefined;
  }
}

export function gravar(chave: string, valor: unknown): boolean {
  try {
    localStorage.setItem(`${prefixo}.${chave}`, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}

export function apagar(chave: string): void {
  try {
    localStorage.removeItem(`${prefixo}.${chave}`);
  } catch {
    /* sem armazenamento */
  }
}

export function apagarComeco(comeco: string): void {
  try {
    const alvo = `${prefixo}.${comeco}`;
    const chaves: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(alvo)) chaves.push(k);
    }
    chaves.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* sem armazenamento */
  }
}
