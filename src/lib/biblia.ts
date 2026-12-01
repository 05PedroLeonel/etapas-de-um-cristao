// Abreviações dos livros da Bíblia em português -> nome completo.
const LIVROS: Record<string, string> = {
  gn: "Gênesis", ex: "Êxodo", "êx": "Êxodo", lv: "Levítico", nm: "Números", dt: "Deuteronômio",
  js: "Josué", jz: "Juízes", rt: "Rute", "1sm": "1 Samuel", "2sm": "2 Samuel", "1rs": "1 Reis",
  "2rs": "2 Reis", "1cr": "1 Crônicas", "2cr": "2 Crônicas", ed: "Esdras", ne: "Neemias",
  et: "Ester", "jó": "Jó", jo: "João", sl: "Salmos", pv: "Provérbios", ec: "Eclesiastes",
  ct: "Cânticos", is: "Isaías", jr: "Jeremias", lm: "Lamentações", ez: "Ezequiel", dn: "Daniel",
  os: "Oseias", jl: "Joel", am: "Amós", ob: "Obadias", jn: "Jonas", mq: "Miqueias", na: "Naum",
  hc: "Habacuque", sf: "Sofonias", ag: "Ageu", zc: "Zacarias", ml: "Malaquias", mt: "Mateus",
  mc: "Marcos", lc: "Lucas", at: "Atos", rm: "Romanos", "1co": "1 Coríntios",
  "2co": "2 Coríntios", gl: "Gálatas", ef: "Efésios", fp: "Filipenses", cl: "Colossenses",
  "1ts": "1 Tessalonicenses", "2ts": "2 Tessalonicenses", "1tm": "1 Timóteo", "2tm": "2 Timóteo",
  tt: "Tito", fm: "Filemom", hb: "Hebreus", tg: "Tiago", "1pe": "1 Pedro", "2pe": "2 Pedro",
  "1jo": "1 João", "2jo": "2 João", "3jo": "3 João", jd: "Judas", ap: "Apocalipse",
};

/** "1Rs 19:4-8" -> "1 Reis 19:4-8". Se não reconhecer o livro, devolve o texto como está. */
export function referenciaCompleta(ref: string): string {
  const m = /^\s*([1-3]?\s?[A-Za-zÀ-ÿ]+)\.?\s*(.*)$/.exec(ref);
  if (!m) return ref;
  const chave = m[1].replace(/\s+/g, "").toLowerCase();
  const livro = LIVROS[chave];
  return livro ? `${livro} ${m[2]}`.trim() : ref;
}
