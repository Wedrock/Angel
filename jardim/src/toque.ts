import type { Jardim, Ponto } from "./jardim";
import { Malha } from "./malha";
import { VOLTA } from "./matematica";
import type { Vetor } from "./matematica";

interface Brilho {
  posicao: Ponto;
  velocidade: Ponto;
  giro: number;
  tamanho: number;
  vida: number;
  cor: Vetor;
}

const CORES: Vetor[] = [[1, 0.45, 0.7], [1, 0.93, 0.96], [0.85, 0.55, 1], [1, 0.8, 0.45]];
const DESVIO_MAXIMO = 0.16;
const ALCANCE = 0.24;
const LIMITE_DE_BRILHOS = 240;

/** Guarda a reação do jardim ao toque: flores que balançam e brilhos soltos. */
export class Toque {
  brisa = 0;
  private velocidadeBrisa = 0;
  private brilhos: Brilho[] = [];

  tocar(jardim: Jardim, [x, y]: Ponto) {
    for (const lirio of jardim.lirios) {
      const distanciaX = lirio.centro[0] + lirio.desvio[0] - x;
      const distanciaY = lirio.centro[1] + lirio.desvio[1] - y;
      const distancia = Math.hypot(distanciaX, distanciaY);
      const forca = calcularForca(distancia);
      lirio.velocidade[0] += (distanciaX / (distancia + 0.05)) * 1.3 * forca;
      lirio.velocidade[1] += (distanciaY / (distancia + 0.05)) * 0.9 * forca;
      lirio.velocidadePulso -= 6 * forca;
    }
    this.soltarBrilhos([x, y], 22, 0.55);
  }

  arrastar(jardim: Jardim, [x, y]: Ponto, [movimentoX, movimentoY]: Ponto) {
    for (const lirio of jardim.lirios) {
      const distancia = Math.hypot(lirio.centro[0] - x, lirio.centro[1] - y);
      const forca = calcularForca(distancia);
      lirio.velocidade[0] += movimentoX * 9 * forca;
      lirio.velocidade[1] += movimentoY * 9 * forca;
    }
    this.velocidadeBrisa += movimentoX * 3;
  }

  soltarBrilhos(origem: Ponto, quantidade: number, impulso: number) {
    for (let indice = 0; indice < quantidade; indice++) {
      const angulo = Math.random() * VOLTA;
      const rapidez = impulso * (0.25 + 0.75 * Math.random());
      this.brilhos.push({
        posicao: [...origem],
        velocidade: [Math.cos(angulo) * rapidez, Math.sin(angulo) * rapidez + 0.15],
        giro: Math.random() * VOLTA,
        tamanho: 0.006 + 0.012 * Math.random(),
        vida: 0.7 + 0.8 * Math.random(),
        cor: CORES[Math.floor(Math.random() * CORES.length)],
      });
    }
    this.brilhos = this.brilhos.slice(-LIMITE_DE_BRILHOS);
  }

  atualizar(jardim: Jardim, tempo: number) {
    // Cada flor se comporta como uma mola que volta para o lugar.
    for (const lirio of jardim.lirios) {
      for (const eixo of [0, 1] as const) {
        const aceleracao = -70 * lirio.desvio[eixo] - 4 * lirio.velocidade[eixo];
        lirio.velocidade[eixo] += aceleracao * tempo;
        const desvio = lirio.desvio[eixo] + lirio.velocidade[eixo] * tempo;
        lirio.desvio[eixo] = Math.max(-DESVIO_MAXIMO, Math.min(DESVIO_MAXIMO, desvio));
      }
      lirio.velocidadePulso += (-90 * lirio.pulso - 5 * lirio.velocidadePulso) * tempo;
      lirio.pulso += lirio.velocidadePulso * tempo;
    }

    this.velocidadeBrisa += (-30 * this.brisa - 3 * this.velocidadeBrisa) * tempo;
    this.brisa = Math.max(-1, Math.min(1, this.brisa + this.velocidadeBrisa * tempo));

    for (const brilho of this.brilhos) {
      brilho.velocidade[0] *= 1 - 1.8 * tempo;
      brilho.velocidade[1] -= 0.55 * tempo;
      brilho.posicao[0] += brilho.velocidade[0] * tempo;
      brilho.posicao[1] += brilho.velocidade[1] * tempo;
      brilho.giro += 5 * tempo;
      brilho.vida -= tempo;
    }
    this.brilhos = this.brilhos.filter((brilho) => brilho.vida > 0);
  }

  desenhar(malha: Malha) {
    for (const { posicao, giro, tamanho, vida, cor } of this.brilhos) {
      const raio = tamanho * Math.min(1, vida * 2);
      const cantos = [0, 1, 3, 2].map((canto) => {
        const angulo = giro + (VOLTA * canto) / 4;
        const alongado = canto % 2 === 0 ? raio : raio * 0.55;
        return [
          posicao[0] + Math.cos(angulo) * alongado,
          posicao[1] + Math.sin(angulo) * alongado,
          1.9,
          ...cor,
        ];
      });
      malha.adicionarGrade(cantos, 2, 2);
    }
  }
}

function calcularForca(distancia: number) {
  return Math.exp(-((distancia / ALCANCE) ** 2));
}
