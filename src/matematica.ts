export type Vetor = [number, number, number];

export const VOLTA = Math.PI * 2;

export function suavizar(inicio: number, fim: number, valor: number) {
  const t = Math.min(1, Math.max(0, (valor - inicio) / (fim - inicio)));
  return t * t * (3 - 2 * t);
}

export function misturar(a: Vetor, b: Vetor, peso: number): Vetor {
  return [
    a[0] + (b[0] - a[0]) * peso,
    a[1] + (b[1] - a[1]) * peso,
    a[2] + (b[2] - a[2]) * peso,
  ];
}

export function multiplicar(vetor: Vetor, valor: number): Vetor {
  return [vetor[0] * valor, vetor[1] * valor, vetor[2] * valor];
}

function normalizar(vetor: Vetor): Vetor {
  return multiplicar(vetor, 1 / Math.hypot(...vetor));
}

function produtoVetorial(a: Vetor, b: Vetor): Vetor {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/** Cria a função que leva um ponto da flor para o lugar dela na cena. */
export function criarOrientacao(
  eixo: Vetor,
  giro: number,
  escala: number,
  centro: Vetor,
) {
  const frente = normalizar(eixo);
  const lado = normalizar(produtoVetorial([0, 1, 0], frente));
  const cima = produtoVetorial(frente, lado);
  const seno = Math.sin(giro);
  const cosseno = Math.cos(giro);

  return ([x, y, z]: Vetor): Vetor => {
    const a = (x * cosseno - y * seno) * escala;
    const b = (x * seno + y * cosseno) * escala;
    const c = z * escala;
    return [
      centro[0] + a * lado[0] + b * cima[0] + c * frente[0],
      centro[1] + a * lado[1] + b * cima[1] + c * frente[1],
      centro[2] + a * lado[2] + b * cima[2] + c * frente[2],
    ];
  };
}
