/** Guarda os triângulos de um quadro, prontos para enviar à placa de vídeo. */
export class Malha {
  dados: number[] = [];
  indices: number[] = [];
  private total = 0;

  /** Liga uma grade de vértices em triângulos. */
  adicionarGrade(vertices: number[][], linhas: number, colunas: number) {
    for (const vertice of vertices) {
      for (const valor of vertice) this.dados.push(valor);
    }
    for (let linha = 0; linha < linhas - 1; linha++) {
      for (let coluna = 0; coluna < colunas - 1; coluna++) {
        const a = this.total + linha * colunas + coluna;
        const b = a + 1;
        const c = a + colunas;
        const d = c + 1;
        this.indices.push(a, b, c, b, d, c);
      }
    }
    this.total += vertices.length;
  }
}
