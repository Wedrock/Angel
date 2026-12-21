import { Malha } from "./malha";
import { VOLTA, criarOrientacao, misturar, suavizar } from "./matematica";
import type { Vetor } from "./matematica";

interface Lirio {
  centro: Vetor;
  eixo: Vetor;
  giro: number;
  tamanho: number;
  inicio: number;
  duracao: number;
  abertura: number;
}

interface Momento {
  segundos: number;
  fase: number;
  inclinacao: { x: number; y: number };
}

const CREME: Vetor = [1, 0.95, 0.82];
const VERDE_CLARO: Vetor = [0.67, 0.72, 0.53];
const LARANJA: Vetor = [0.91, 0.54, 0.1];

const PASSOS = 48;
const FAIXAS = 25;

const LIRIOS: Lirio[] = [
  {
    centro: [0.655, 0.315, 0.1],
    eixo: [0.42, 1, 0.25],
    giro: 0.5,
    tamanho: 0.31,
    inicio: 2,
    duracao: 2.6,
    abertura: 0,
  },
  {
    centro: [0.53, 0.7, 0.2],
    eixo: [0.12, 0.62, 0.85],
    giro: 0.52,
    tamanho: 0.395,
    inicio: 2.3,
    duracao: 3.2,
    abertura: 1,
  },
  {
    centro: [0.37, 0.385, 0.5],
    eixo: [-0.42, 0.5, 0.85],
    giro: 0.32,
    tamanho: 0.375,
    inicio: 1.6,
    duracao: 3.2,
    abertura: 1,
  },
];

export function desenharLirios(petalas: Malha, solidos: Malha, momento: Momento) {
  const { segundos, fase, inclinacao } = momento;

  for (const lirio of LIRIOS) {
    const progresso = (segundos - lirio.inicio) / lirio.duracao;
    if (progresso <= 0) continue;

    const crescimento = suavizar(0, 0.55, progresso);
    const respiracao = 1 + 0.025 * Math.sin(fase + lirio.giro);
    const abrir = lirio.abertura * suavizar(0.3, 1, progresso) * respiracao;
    const escala = lirio.tamanho * (0.12 + 0.88 * crescimento);
    const eixo: Vetor = [
      lirio.eixo[0] + 0.05 * Math.sin(fase) + 0.3 * inclinacao.x,
      lirio.eixo[1] + 0.03 * Math.cos(fase) + 0.25 * inclinacao.y,
      lirio.eixo[2],
    ];
    const posicionar = criarOrientacao(eixo, lirio.giro, escala, lirio.centro);

    for (let indice = 0; indice < 6; indice++) {
      const vertices = criarPetala(lirio, indice, abrir, crescimento, posicionar);
      petalas.adicionarGrade(vertices, PASSOS + 1, FAIXAS);
    }

    if (lirio.abertura === 0) continue;
    for (let indice = 0; indice < 7; indice++) {
      const vertices = criarEstame(indice, abrir, posicionar);
      solidos.adicionarGrade(vertices, 25, 7);
    }
  }
}

function criarPetala(
  lirio: Lirio,
  indice: number,
  abrir: number,
  crescimento: number,
  posicionar: (ponto: Vetor) => Vetor,
) {
  const interna = indice % 2 === 0;
  const angulo = (VOLTA * indice) / 6;
  const largura = (interna ? 0.295 : 0.2) * (0.62 + 0.38 * abrir);
  const dobra = interna ? 0.1 : 0.3;
  const vertices: number[][] = [];
  let raio = interna ? 0.02 : 0.032;
  let altura = 0;

  for (let passo = 0; passo <= PASSOS; passo++) {
    const s = passo / PASSOS;

    // Fechada, a pétala curva para dentro; aberta, dobra para trás na ponta.
    const fechada = 0.42 - 0.85 * s;
    const aberta = 0.42 + 1.5 * s ** 0.9 + dobra * s ** 3;
    const curva = fechada + (aberta - fechada) * abrir;
    raio += Math.sin(curva) / PASSOS;
    altura += Math.cos(curva) / PASSOS;

    const cheia = Math.max(0, Math.sin(Math.PI * s ** 0.95)) ** 0.85;
    const perfil = cheia + 0.12 * (1 - s);
    const meiaLargura = largura * perfil;

    for (let faixa = 0; faixa < FAIXAS; faixa++) {
      const v = (faixa / (FAIXAS - 1)) * 2 - 1;
      const lateral = v * meiaLargura;
      const concavidade = (0.1 - 0.16 * s * abrir) * v ** 2 * perfil;
      const onda = 0.035 * abrir * Math.sin(9 * s + 2 * indice) * v ** 3;
      const distancia = raio - (concavidade + onda) * Math.cos(curva);

      const ponto = posicionar([
        distancia * Math.cos(angulo) - lateral * Math.sin(angulo),
        distancia * Math.sin(angulo) + lateral * Math.cos(angulo),
        altura + (concavidade + onda) * Math.sin(curva),
      ]);
      const borda = meiaLargura * lirio.tamanho;
      vertices.push([
        ...ponto, s, v, borda, indice, crescimento, lirio.abertura,
      ]);
    }
  }
  return vertices;
}

function criarEstame(
  indice: number,
  abrir: number,
  posicionar: (ponto: Vetor) => Vetor,
) {
  const pistilo = indice === 6;
  const angulo = (VOLTA * (indice + 0.5)) / 6;
  const comprimento = pistilo ? 0.68 : 0.56;
  const vertices: number[][] = [];

  for (let passo = 0; passo <= 24; passo++) {
    const t = passo / 24;
    const antera = t > 0.84 && !pistilo;
    const espessura = antera ? 0.022 : 0.009;
    const afastamento = pistilo ? 0.03 : (0.06 + 0.24 * abrir) * t ** 1.5;
    const cor = antera ? LARANJA : misturar(CREME, VERDE_CLARO, t);

    for (let lado = 0; lado <= 6; lado++) {
      const volta = (VOLTA * lado) / 6;
      const ponto = posicionar([
        afastamento * Math.cos(angulo) + espessura * Math.cos(volta),
        afastamento * Math.sin(angulo) + espessura * Math.sin(volta),
        comprimento * t,
      ]);
      vertices.push([...ponto, ...cor]);
    }
  }
  return vertices;
}
