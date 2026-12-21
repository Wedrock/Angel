import type { Jardim, Lirio, Ponto } from "./jardim";
import { Malha } from "./malha";
import { misturar, multiplicar, suavizar } from "./matematica";
import type { Vetor } from "./matematica";

type Tipo = "caule" | "folha" | "capim";

interface Ramo {
  inicio: Ponto;
  controle: Ponto;
  fim: Ponto;
  largura: number;
  nascimento: number;
  tipo: Tipo;
}

const VERDE: Vetor = [0.31, 0.54, 0.32];
const VERDE_BASE: Vetor = [0.78, 0.81, 0.54];
const PALHA: Vetor = [0.56, 0.52, 0.35];

export function desenharPlantas(
  malha: Malha,
  jardim: Jardim,
  segundos: number,
  fase: number,
  brisa: number,
) {
  const capim = jardim.capim.map(({ base, ponta, nascimento }): Ramo => ({
    inicio: base,
    controle: [base[0], ponta[1] * 0.65],
    fim: [ponta[0] + brisa * ponta[1] * 0.5, ponta[1]],
    largura: 0.0017,
    nascimento,
    tipo: "capim",
  }));
  const ramos = [...capim, ...jardim.lirios.flatMap(criarRamosDoLirio)];

  for (const ramo of ramos) {
    const crescimento = suavizar(0, 1.6, segundos - ramo.nascimento);
    if (crescimento > 0) desenharRamo(malha, ramo, crescimento, fase);
  }
}

function criarRamosDoLirio(lirio: Lirio): Ramo[] {
  const { base, centro, desvio, inicio, pequeno } = lirio;
  const topo: Ponto = [centro[0] + desvio[0], centro[1] + desvio[1]];
  const controle: Ponto = [
    base[0] + desvio[0] * 0.3,
    base[1] + (centro[1] - base[1]) * 0.6,
  ];
  const caule: Ramo = {
    inicio: base,
    controle,
    fim: topo,
    largura: pequeno ? 0.005 : 0.012,
    nascimento: inicio - 1.3,
    tipo: "caule",
  };
  if (pequeno) return [caule];

  const alturas = [0.02, 0.05, centro[1] * 0.42, centro[1] * 0.6];
  const folhas = alturas.map((altura, indice): Ramo => {
    const lado = indice % 2 === 0 ? 1 : -1;
    const comprimento = indice < 2 ? 0.25 : 0.2;
    const subida = indice < 2 ? 0.22 : 0.13;
    const t = altura / centro[1];
    const x = base[0] + (topo[0] - base[0]) * t ** 2;
    return {
      inicio: [x, altura],
      controle: [x + lado * comprimento * 0.45, altura + subida * 0.75],
      fim: [x + lado * comprimento + desvio[0] * t, altura + subida],
      largura: 0.022,
      nascimento: inicio - 0.8 + 0.2 * indice,
      tipo: "folha",
    };
  });
  return [caule, ...folhas];
}

function desenharRamo(malha: Malha, ramo: Ramo, crescimento: number, fase: number) {
  const { inicio, controle, fim, tipo } = ramo;
  const capim = tipo === "capim";
  const faixas = capim ? 2 : 5;
  const passos = capim ? 12 : 24;
  const vertices: number[][] = [];

  for (let passo = 0; passo <= passos; passo++) {
    const t = (passo / passos) * crescimento;
    const curva = (eixo: 0 | 1) =>
      (1 - t) ** 2 * inicio[eixo] + 2 * t * (1 - t) * controle[eixo] + t ** 2 * fim[eixo];
    const direcao = (eixo: 0 | 1) =>
      (1 - t) * (controle[eixo] - inicio[eixo]) + t * (fim[eixo] - controle[eixo]);

    const comprimento = Math.hypot(direcao(0), direcao(1));
    const balanco = (capim ? 0.02 : 0.004) * Math.sin(fase + inicio[0] * 9) * t ** 2;
    const ondulacao = capim ? 0.01 * Math.sin(10 * t + 40 * inicio[0]) * t : 0;
    const perfil = tipo === "folha"
      ? Math.max(0, Math.sin(Math.PI * (t * 0.93 + 0.07))) ** 0.8
      : 1.15 - 0.3 * t;
    const ponta = Math.exp(-(((crescimento - t) / 0.03) ** 2)) * (1 - crescimento);

    for (let faixa = 0; faixa < faixas; faixa++) {
      const v = (faixa / (faixas - 1)) * 2 - 1;
      const afastamento = (v * ramo.largura * perfil) / comprimento;
      const x = curva(0) - direcao(1) * afastamento + balanco + ondulacao;
      const y = curva(1) + direcao(0) * afastamento;
      const z = -0.5 - 0.1 * Math.abs(v) - (capim ? 0.2 : 0);

      const claro = suavizar(0.32, 0, y);
      const luz = capim ? 0.6 : 0.62 + 0.38 * Math.cos(3 * v) ** 2;
      const cor = multiplicar(misturar(capim ? PALHA : VERDE, VERDE_BASE, claro), luz);
      vertices.push([x, y, z, cor[0] + ponta, cor[1] + ponta, cor[2] + ponta]);
    }
  }
  malha.adicionarGrade(vertices, passos + 1, faixas);
}
