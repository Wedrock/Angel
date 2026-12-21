import "./estilo.css";
import { desenharLirios } from "./flores";
import { criarJardim } from "./jardim";
import type { Jardim, Ponto } from "./jardim";
import { Malha } from "./malha";
import { VOLTA } from "./matematica";
import { desenharPlantas } from "./plantas";
import { Renderizador } from "./renderizador";
import { Toque } from "./toque";

const SEGUNDOS_POR_CICLO = 10;
const SEGUNDOS_JARDIM_PRONTO = 12;
const ALTURA_DEITADA = 1.15;
const PEDRAS_POR_UNIDADE = 180;

const canvas = document.querySelector<HTMLCanvasElement>("#jardim")!;
const renderizador = new Renderizador(canvas);
const toque = new Toque();
const dedos = new Map<number, Ponto>();
const movimentoReduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;

let jardim: Jardim;
let pixelsPorUnidade = 1;
let inicio: number | null = null;
let anterior = 0;

function handleRedimensionar() {
  // Em pé, a largura da tela vale 1; deitada, a altura vale ALTURA_DEITADA.
  const unidade = innerHeight > innerWidth ? innerWidth : innerHeight / ALTURA_DEITADA;
  const pedra = Math.max(2, Math.round((unidade * devicePixelRatio) / PEDRAS_POR_UNIDADE));
  const colunas = Math.ceil((innerWidth * devicePixelRatio) / pedra);
  const linhas = Math.ceil((innerHeight * devicePixelRatio) / pedra);

  canvas.width = colunas * pedra;
  canvas.height = linhas * pedra;
  canvas.style.width = `${canvas.width / devicePixelRatio}px`;
  canvas.style.height = `${canvas.height / devicePixelRatio}px`;
  pixelsPorUnidade = unidade;
  jardim = criarJardim(innerWidth / unidade, innerHeight / unidade);
  renderizador.ajustar(colunas, linhas, [
    canvas.width / devicePixelRatio / unidade,
    canvas.height / devicePixelRatio / unidade,
  ]);
}

function lerPonto(evento: PointerEvent): Ponto {
  return [
    evento.clientX / pixelsPorUnidade,
    (innerHeight - evento.clientY) / pixelsPorUnidade,
  ];
}

function handleTocar(evento: PointerEvent) {
  const ponto = lerPonto(evento);
  dedos.set(evento.pointerId, ponto);
  toque.tocar(jardim, ponto);
}

function handleArrastar(evento: PointerEvent) {
  const ponto = lerPonto(evento);
  const ultimo = dedos.get(evento.pointerId) ?? ponto;
  const movimento: Ponto = [ponto[0] - ultimo[0], ponto[1] - ultimo[1]];
  dedos.set(evento.pointerId, ponto);
  toque.arrastar(jardim, ponto, movimento);
  if (evento.buttons > 0) toque.soltarBrilhos(ponto, 1, 0.12);
}

function handleSoltar(evento: PointerEvent) {
  dedos.delete(evento.pointerId);
}

function animar(agora: number) {
  inicio ??= agora;
  const tempo = Math.min(0.033, Math.max(0, agora - anterior) / 1000);
  anterior = agora;

  const segundos = movimentoReduzido ? SEGUNDOS_JARDIM_PRONTO : (agora - inicio) / 1000;
  const fase = (VOLTA * segundos) / SEGUNDOS_POR_CICLO;
  const petalas = new Malha();
  const solidos = new Malha();

  toque.atualizar(jardim, tempo);
  desenharPlantas(solidos, jardim, segundos, fase, toque.brisa);
  desenharLirios(petalas, solidos, jardim.lirios, segundos, fase);
  toque.desenhar(solidos);
  renderizador.desenhar({ petalas, solidos, segundos, fase });
  requestAnimationFrame(animar);
}

addEventListener("resize", handleRedimensionar);
canvas.addEventListener("pointerdown", handleTocar);
canvas.addEventListener("pointermove", handleArrastar);
canvas.addEventListener("pointerup", handleSoltar);
canvas.addEventListener("pointercancel", handleSoltar);
canvas.addEventListener("pointerleave", handleSoltar);
handleRedimensionar();
requestAnimationFrame(animar);
