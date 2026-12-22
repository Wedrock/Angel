import type { Vetor } from "./matematica";

export type Ponto = [number, number];

export interface Lirio {
  centro: Vetor;
  eixo: Vetor;
  giro: number;
  tamanho: number;
  inicio: number;
  tom: number;
  base: Ponto;
  pequeno: boolean;
  // Movimento causado pelo toque
  desvio: Ponto;
  velocidade: Ponto;
  pulso: number;
  velocidadePulso: number;
}

export interface Fio {
  base: Ponto;
  ponta: Ponto;
  nascimento: number;
}

export interface Jardim {
  largura: number;
  altura: number;
  lirios: Lirio[];
  capim: Fio[];
}

// Posição no jardim: fração da largura, altura e tamanho.
const LIRIOS_EM_PE = [
  [0.29, 0.21, 0.36],
  [0.74, 0.27, 0.35],
  [0.4, 0.43, 0.38],
  [0.77, 0.54, 0.33],
  [0.3, 0.66, 0.35],
];
const ESPACO_ENTRE_LIRIOS = 0.36;
const MARGEM = 0.27;
const ALTURAS_DEITADAS = [0.42, 0.74, 0.5, 0.8, 0.45, 0.7];

/** Sorteio que sempre dá o mesmo resultado, para o jardim não mudar sozinho. */
function sortear(semente: number) {
  const valor = Math.sin(semente * 127.1 + 11.7) * 43758.5453;
  return valor - Math.floor(valor);
}

export function criarJardim(largura: number, altura: number): Jardim {
  const lugares = altura > largura
    ? LIRIOS_EM_PE.map(([x, y, tamanho]) => [x * largura, y * altura, tamanho])
    : espalharDeitado(largura);

  const lirios = lugares.map(([x, y, tamanho], indice) =>
    criarLirio(x, y, tamanho, indice, largura, false),
  );
  const pequenos = Array.from({ length: Math.round(largura / 0.15) }, (_, indice) => {
    const x = (indice + 0.3 + 0.4 * sortear(indice)) * 0.15;
    const y = 0.07 + 0.11 * sortear(indice + 50);
    return criarLirio(x, y, 0.1 + 0.04 * sortear(indice + 90), indice, largura, true);
  });
  const capim = Array.from({ length: Math.round(largura * 80) }, (_, indice) =>
    criarFio(sortear(indice + 200) * largura, indice),
  );
  return { largura, altura, lirios: [...lirios, ...pequenos], capim };
}

function espalharDeitado(largura: number) {
  const quantidade = Math.max(3, Math.round(largura / ESPACO_ENTRE_LIRIOS));
  return Array.from({ length: quantidade }, (_, indice) => [
    MARGEM + (indice / (quantidade - 1)) * (largura - 2 * MARGEM),
    ALTURAS_DEITADAS[indice % ALTURAS_DEITADAS.length],
    0.31 + 0.04 * sortear(indice + 30),
  ]);
}

function criarLirio(
  x: number,
  y: number,
  tamanho: number,
  indice: number,
  largura: number,
  pequeno: boolean,
): Lirio {
  const lado = x / largura - 0.5;
  const base: Ponto = pequeno ? [x, -0.03] : [x + (largura / 2 - x) * 0.3, -0.03];
  return {
    // As flores mais baixas ficam na frente das mais altas.
    centro: [x, y, pequeno ? 1.6 : 1.2 - 0.7 * y],
    eixo: [lado * 0.9, 0.6, 0.85],
    giro: 0.2 + 0.8 * sortear(indice + 7),
    tamanho,
    inicio: pequeno ? 2.6 + 1.6 * sortear(indice + 3) : 1.5 + 0.45 * indice,
    tom: pequeno ? 1 + (indice % 2) : 0,
    base,
    pequeno,
    desvio: [0, 0],
    velocidade: [0, 0],
    pulso: 0,
    velocidadePulso: 0,
  };
}

function criarFio(x: number, indice: number): Fio {
  const altura = 0.1 + 0.3 * sortear(indice + 400) ** 2;
  const abertura = (sortear(indice + 600) - 0.5) * 0.25;
  return {
    base: [x, -0.03],
    ponta: [x + abertura, altura],
    nascimento: 0.2 + 1.4 * sortear(indice + 800),
  };
}
