import "./estilo.css";
import { desenharLirios } from "./flores";
import { Malha } from "./malha";
import { VOLTA } from "./matematica";
import { mostrarCodigo } from "./painelCodigo";
import { desenharPlantas } from "./plantas";
import { COLUNAS, LINHAS, Renderizador } from "./renderizador";

const SEGUNDOS_POR_CICLO = 10;
const SEGUNDOS_FLOR_ABERTA = 7;

const canvas = document.querySelector<HTMLCanvasElement>("#arte")!;
const painel = document.querySelector<HTMLElement>("#codigo")!;
const botao = document.querySelector<HTMLButtonElement>("#replantar")!;
const renderizador = new Renderizador(canvas);
const movimentoReduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;

const mouse = { x: 0, y: 0 };
const inclinacao = { x: 0, y: 0 };
let inicio = performance.now();

function ajustarTamanho() {
  const deitada = innerWidth >= 900 && innerWidth > innerHeight;
  const largura = deitada ? innerWidth * 0.6 : innerWidth;
  const altura = deitada ? innerHeight : innerHeight * 0.62;

  // Pedrinhas com tamanho inteiro em pixels evitam falhas na grade.
  const proporcao = 7 / 6;
  const pedra = Math.min(
    (largura * devicePixelRatio) / COLUNAS,
    (altura * devicePixelRatio) / (LINHAS * proporcao),
  );
  const larguraPedra = Math.max(2, Math.floor(pedra));
  const alturaPedra = Math.max(2, Math.floor(larguraPedra * proporcao));
  canvas.width = COLUNAS * larguraPedra;
  canvas.height = LINHAS * alturaPedra;
  canvas.style.width = `${canvas.width / devicePixelRatio}px`;
  canvas.style.height = `${canvas.height / devicePixelRatio}px`;
}

function desenharQuadro(segundos: number) {
  const fase = (VOLTA * segundos) / SEGUNDOS_POR_CICLO;
  const petalas = new Malha();
  const solidos = new Malha();

  inclinacao.x += (mouse.x - inclinacao.x) * 0.06;
  inclinacao.y += (mouse.y - inclinacao.y) * 0.06;
  desenharPlantas(solidos, segundos, fase);
  desenharLirios(petalas, solidos, { segundos, fase, inclinacao });
  renderizador.desenhar({ petalas, solidos, segundos, fase });
  mostrarCodigo(painel, segundos);
}

function animar(agora: number) {
  desenharQuadro(Math.max(0, agora - inicio) / 1000);
  requestAnimationFrame(animar);
}

function handleRedimensionar() {
  ajustarTamanho();
  if (movimentoReduzido) desenharQuadro(SEGUNDOS_FLOR_ABERTA);
}

function handleMoverMouse(evento: PointerEvent) {
  mouse.x = (evento.clientX / innerWidth) * 2 - 1;
  mouse.y = 1 - (evento.clientY / innerHeight) * 2;
}

function handleReplantar() {
  inicio = performance.now();
}

addEventListener("resize", handleRedimensionar);
handleRedimensionar();

if (movimentoReduzido) {
  botao.hidden = true;
} else {
  addEventListener("pointermove", handleMoverMouse);
  botao.addEventListener("click", handleReplantar);
  requestAnimationFrame(animar);
}
