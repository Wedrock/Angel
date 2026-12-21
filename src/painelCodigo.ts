import codigoDasFlores from "./flores.ts?raw";

const LINHAS = codigoDasFlores.trimEnd().split("\n");
const LINHA_INICIAL = LINHAS.findIndex((linha) => linha.includes("function criarPetala"));
const LINHAS_VISIVEIS = 60;
const LETRAS_POR_SEGUNDO = 45;

const PARTES = /(?<comentario>\/\/.*)|(?<texto>"[^"]*")|(?<palavra>\b(?:import|from|type|interface|const|let|for|if|of|return|function|export|continue)\b)|(?<valor>\b\d+(?:\.\d+)?\b)|(?<funcao>\b\w+(?=\())/g;

export function mostrarCodigo(painel: HTMLElement, segundos: number) {
  let restantes = Math.floor(segundos * LETRAS_POR_SEGUNDO);
  let atual = LINHA_INICIAL;
  while (atual < LINHAS.length - 1 && restantes > LINHAS[atual].length) {
    restantes -= LINHAS[atual].length + 1;
    atual++;
  }

  const digitado = LINHAS[atual].slice(0, Math.max(0, restantes));
  const posicao = `${atual}:${digitado.length}`;
  if (painel.dataset.posicao === posicao) return;
  painel.dataset.posicao = posicao;

  const primeira = Math.max(0, atual - LINHAS_VISIVEIS);
  const prontas = LINHAS.slice(primeira, atual);
  const elementos = [...prontas, digitado].map((texto, indice) =>
    criarLinha(texto, primeira + indice + 1),
  );
  elementos.at(-1)?.lastElementChild?.classList.add("cursor");
  painel.replaceChildren(...elementos);
}

function criarLinha(texto: string, numero: number) {
  const linha = document.createElement("div");
  linha.className = "linha";
  linha.append(criarTrecho(String(numero), "numero"), colorir(texto));
  return linha;
}

function colorir(texto: string) {
  const codigo = document.createElement("code");
  let fim = 0;
  for (const parte of texto.matchAll(PARTES)) {
    const [classe] = Object.entries(parte.groups ?? {}).find(([, valor]) => valor) ?? [""];
    codigo.append(texto.slice(fim, parte.index), criarTrecho(parte[0], classe));
    fim = parte.index + parte[0].length;
  }
  codigo.append(texto.slice(fim));
  return codigo;
}

function criarTrecho(texto: string, classe: string) {
  const trecho = document.createElement("span");
  trecho.className = classe;
  trecho.textContent = texto;
  return trecho;
}
