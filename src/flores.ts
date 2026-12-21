import type { Lirio } from "./jardim";
import { Malha } from "./malha";
import { VOLTA, criarOrientacao, misturar, suavizar } from "./matematica";
import type { Vetor } from "./matematica";

const CREME: Vetor = [1, 0.95, 0.82];
const VERDE_CLARO: Vetor = [0.67, 0.72, 0.53];
const LARANJA: Vetor = [0.91, 0.54, 0.1];

const DURACAO = 3;
const PASSOS_ESTAME = 12;
const LADOS_ESTAME = 5;

export function desenharLirios(
  petalas: Malha,
  solidos: Malha,
  lirios: Lirio[],
  segundos: number,
  fase: number,
) {
  for (const lirio of lirios) {
    const progresso = (segundos - lirio.inicio) / DURACAO;
    if (progresso <= 0) continue;

    const { centro, desvio, pulso } = lirio;
    const crescimento = suavizar(0, 0.55, progresso);
    const respiracao = 1 + 0.025 * Math.sin(fase + lirio.giro * 5);
    const aberturaDoToque = Math.max(0.15, Math.min(1.25, 1 + 0.9 * pulso));
    const abrir = suavizar(0.3, 1, progresso) * respiracao * aberturaDoToque;
    const escala = lirio.tamanho * (0.12 + 0.88 * crescimento);
    const eixo: Vetor = [
      lirio.eixo[0] + 0.05 * Math.sin(fase + centro[0] * 6) + 5 * desvio[0],
      lirio.eixo[1] + 0.03 * Math.cos(fase + centro[0] * 6) + 3 * desvio[1],
      lirio.eixo[2],
    ];
    const posicao: Vetor = [centro[0] + desvio[0], centro[1] + desvio[1], centro[2]];
    const giro = lirio.giro + 0.35 * pulso;
    const posicionar = criarOrientacao(eixo, giro, escala, posicao);

    const passos = lirio.pequeno ? 14 : 30;
    const faixas = lirio.pequeno ? 7 : 13;
    for (let indice = 0; indice < 6; indice++) {
      const vertices = criarPetala(
        lirio, indice, abrir, crescimento, passos, faixas, posicionar,
      );
      petalas.adicionarGrade(vertices, passos + 1, faixas);
    }

    if (lirio.pequeno) continue;
    for (let indice = 0; indice < 7; indice++) {
      const vertices = criarEstame(indice, abrir, posicionar);
      solidos.adicionarGrade(vertices, PASSOS_ESTAME + 1, LADOS_ESTAME + 1);
    }
  }
}

function criarPetala(
  lirio: Lirio,
  indice: number,
  abrir: number,
  crescimento: number,
  passos: number,
  faixas: number,
  posicionar: (ponto: Vetor) => Vetor,
) {
  const interna = indice % 2 === 0;
  const angulo = (VOLTA * indice) / 6;
  const largura = (interna ? 0.295 : 0.2) * (0.62 + 0.38 * abrir);
  const dobra = interna ? 0.1 : 0.3;
  const vertices: number[][] = [];
  let raio = interna ? -0.02 : -0.01;
  let altura = 0;

  for (let passo = 0; passo <= passos; passo++) {
    const s = passo / passos;

    // Fechada, a pétala curva para dentro; aberta, dobra para trás na ponta.
    const fechada = 0.42 - 0.85 * s;
    const aberta = 0.42 + 1.5 * s ** 0.9 + dobra * s ** 3;
    const curva = fechada + (aberta - fechada) * abrir;
    raio += Math.sin(curva) / passos;
    altura += Math.cos(curva) / passos;

    const cheia = Math.max(0, Math.sin(Math.PI * s ** 0.95)) ** 0.85;
    const perfil = cheia + 0.12 * (1 - s);
    const meiaLargura = largura * perfil;

    for (let faixa = 0; faixa < faixas; faixa++) {
      const v = (faixa / (faixas - 1)) * 2 - 1;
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
      vertices.push([...ponto, s, v, borda, indice, crescimento, lirio.tom]);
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

  for (let passo = 0; passo <= PASSOS_ESTAME; passo++) {
    const t = passo / PASSOS_ESTAME;
    const antera = t > 0.8 && !pistilo;
    const espessura = antera ? 0.022 : 0.009;
    const afastamento = pistilo ? 0.03 : (0.06 + 0.24 * abrir) * t ** 1.5;
    const cor = antera ? LARANJA : misturar(CREME, VERDE_CLARO, t);

    for (let lado = 0; lado <= LADOS_ESTAME; lado++) {
      const volta = (VOLTA * lado) / LADOS_ESTAME;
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
