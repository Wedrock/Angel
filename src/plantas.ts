import { Malha } from "./malha";
import { misturar, multiplicar, suavizar } from "./matematica";
import type { Vetor } from "./matematica";

type Ponto = [number, number];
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
const BASE: Ponto = [0.565, -0.03];
const PASSOS = 40;

const RAMOS: Ramo[] = [
  criarRamo(BASE, [0.555, 0.35], [0.53, 0.71], 0.013, 0.3, "caule"),
  criarRamo(BASE, [0.49, 0.2], [0.37, 0.38], 0.011, 0.5, "caule"),
  criarRamo(BASE, [0.6, 0.16], [0.655, 0.32], 0.011, 0.7, "caule"),
  criarRamo([0.545, 0.44], [0.64, 0.54], [0.82, 0.62], 0.026, 1.6, "folha"),
  criarRamo([0.57, 0.02], [0.47, 0.17], [0.31, 0.27], 0.024, 0.9, "folha"),
  criarRamo([0.57, 0.03], [0.68, 0.16], [0.83, 0.34], 0.022, 1.1, "folha"),
  criarRamo([0.57, 0.02], [0.66, 0.12], [0.8, 0.19], 0.02, 1.3, "folha"),
  criarRamo([0.56, 0.02], [0.44, 0.1], [0.33, 0.12], 0.016, 1.2, "folha"),
  ...Array.from({ length: 60 }, criarCapim),
];

function criarRamo(
  inicio: Ponto,
  controle: Ponto,
  fim: Ponto,
  largura: number,
  nascimento: number,
  tipo: Tipo,
): Ramo {
  return { inicio, controle, fim, largura, nascimento, tipo };
}

function criarCapim() {
  const x = Math.random() * 0.63 - 0.3;
  const altura = (0.2 + Math.random() * 0.36) * (1 - 0.8 * Math.abs(x));
  const controle: Ponto = [BASE[0] + x * 0.35, altura * 0.65];
  const fim: Ponto = [BASE[0] + x, altura];
  return criarRamo(BASE, controle, fim, 0.0017, 0.4 + Math.random() * 1.2, "capim");
}

export function desenharPlantas(malha: Malha, segundos: number, fase: number) {
  for (const ramo of RAMOS) {
    const crescimento = suavizar(0, 1.6, segundos - ramo.nascimento);
    if (crescimento > 0) desenharRamo(malha, ramo, crescimento, fase);
  }
}

function desenharRamo(malha: Malha, ramo: Ramo, crescimento: number, fase: number) {
  const { inicio, controle, fim, tipo } = ramo;
  const capim = tipo === "capim";
  const faixas = capim ? 2 : 7;
  const vertices: number[][] = [];

  for (let passo = 0; passo <= PASSOS; passo++) {
    const t = (passo / PASSOS) * crescimento;
    const curva = (eixo: 0 | 1) =>
      (1 - t) ** 2 * inicio[eixo] + 2 * t * (1 - t) * controle[eixo] + t ** 2 * fim[eixo];
    const direcao = (eixo: 0 | 1) =>
      (1 - t) * (controle[eixo] - inicio[eixo]) + t * (fim[eixo] - controle[eixo]);

    const comprimento = Math.hypot(direcao(0), direcao(1));
    const balanco = (capim ? 0.02 : 0.004) * Math.sin(fase + fim[0] * 9) * t ** 2;
    const ondulacao = capim ? 0.012 * Math.sin(14 * t + 40 * fim[0]) * t : 0;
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
  malha.adicionarGrade(vertices, PASSOS + 1, faixas);
}
