import subprocess
import sys
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageFilter

from cenario import desenhar_fumaca, desenhar_plantas
from flores import Lirio
from matematica import TAU, suavizar
from painel_codigo import PainelCodigo

LARGURA, ALTURA = 1080, 1920
QUADROS_POR_SEGUNDO = 30
SEGUNDOS_INTRO, SEGUNDOS_CICLO = 5, 10
PEDRA_LARGURA, PEDRA_ALTURA = 6, 7
COLUNAS, LINHAS = LARGURA // PEDRA_LARGURA, 168
ALTURA_ARTE = LINHAS * PEDRA_ALTURA
AMOSTRAS = 2

LIRIOS = [
    Lirio((0.655, 0.315, 0.1), (0.42, 1, 0.25), 0.5, 0.31, 2.0, 2.6, abertura=0.0),
    Lirio((0.53, 0.70, 0.2), (0.12, 0.62, 0.85), 0.52, 0.395, 2.3, 3.2),
    Lirio((0.355, 0.385, 0.5), (-0.42, 0.5, 0.85), 0.32, 0.38, 1.6, 3.2),
]
PAINEL = PainelCodigo("flores.py", 62, LARGURA, ALTURA - ALTURA_ARTE)

sorteio = np.random.default_rng(3)
FACETAS = sorteio.uniform(0, TAU, (LINHAS, COLUNAS))
ESTRELAS = sorteio.uniform((0.03, 0.05, 0, 5), (0.97, 1.03, TAU, 13), (46, 4))


def criar_pedra():
    y, x = np.mgrid[0:PEDRA_ALTURA, 0:PEDRA_LARGURA]
    x = np.abs((x + 0.5) / PEDRA_LARGURA * 2 - 1)
    y = np.abs((y + 0.5) / PEDRA_ALTURA * 2 - 1)
    pedra = suavizar(1.02, 0.6, x) * suavizar(0.98, 0.35, y)
    return 0.1 + 1.2 * pedra


PEDRA = np.tile(criar_pedra(), (LINHAS, COLUNAS))[..., None]


def projetar(partes, fundo):
    pontos = np.concatenate([parte[0] for parte in partes])
    cores = np.concatenate([parte[1] for parte in partes])
    linhas, colunas = LINHAS * AMOSTRAS, COLUNAS * AMOSTRAS
    coluna = (pontos[:, 0] * colunas).astype(int)
    linha = (linhas - pontos[:, 1] * linhas * LARGURA / ALTURA_ARTE).astype(int)
    dentro = (coluna >= 0) & (coluna < colunas) & (linha >= 0) & (linha < linhas)

    # Do mais distante ao mais próximo: o último a pintar fica na frente.
    ordem = np.argsort(pontos[dentro, 2])
    tela = fundo.repeat(AMOSTRAS, 0).repeat(AMOSTRAS, 1)
    tela[linha[dentro][ordem], coluna[dentro][ordem]] = cores[dentro][ordem]
    return tela.reshape(LINHAS, AMOSTRAS, COLUNAS, AMOSTRAS, 3).mean((1, 3))


def espalhar_luz(pedras):
    pequena = Image.fromarray((np.clip(pedras, 0, 1) * 255).astype(np.uint8))
    halo = np.zeros((ALTURA_ARTE, LARGURA, 3))
    for raio, forca in ((1.6, 0.32), (6, 0.26)):
        borrada = pequena.filter(ImageFilter.GaussianBlur(raio))
        grande = borrada.resize((LARGURA, ALTURA_ARTE), Image.Resampling.BICUBIC)
        halo += np.asarray(grande) / 255 * forca
    return halo


def desenhar_estrelas(arte, segundos, fase):
    surgir = suavizar(3.5, 5, segundos)
    for x, y, atraso, tamanho in ESTRELAS:
        brilho = surgir * max(0, np.sin(2 * fase + atraso)) ** 4
        if brilho < 0.02:
            continue
        coluna, linha = int(x * LARGURA), int(ALTURA_ARTE - y * LARGURA)
        alcance = int(tamanho * 1.6)
        for passo in range(-alcance, alcance + 1):
            luz = brilho * (1 - abs(passo) / (alcance + 1)) ** 2
            for i, j in ((linha + passo, coluna), (linha, coluna + passo)):
                if 0 <= i < ALTURA_ARTE and 0 <= j < LARGURA - 1:
                    arte[i, j:j + 2] += luz


def desenhar_quadro(numero):
    segundos = numero / QUADROS_POR_SEGUNDO
    fase = TAU * (segundos - SEGUNDOS_INTRO) / SEGUNDOS_CICLO
    y, x = np.mgrid[0:LINHAS, 0:COLUNAS]
    fumaca = desenhar_fumaca(
        x / COLUNAS, (LINHAS - y) * PEDRA_ALTURA / LARGURA, segundos, fase
    )

    partes = desenhar_plantas(segundos, fase)
    for lirio in LIRIOS:
        partes += lirio.desenhar(segundos, fase)
    pedras = projetar(partes, fumaca) if partes else fumaca

    cintilar = 0.88 + 0.12 * np.sin(FACETAS + 3 * fase)
    faisca = np.maximum(0, np.sin(FACETAS * 7 + 2 * fase)) ** 60
    pedras = pedras * (cintilar + 0.9 * faisca)[..., None]

    grade = pedras.repeat(PEDRA_ALTURA, 0).repeat(PEDRA_LARGURA, 1)
    arte = grade * PEDRA + espalhar_luz(pedras)
    desenhar_estrelas(arte, segundos, fase)
    arte = np.clip(arte, 0, 1) * 255

    painel = np.asarray(PAINEL.desenhar(segundos))
    return np.vstack([np.maximum(arte, (6, 3, 5)), painel]).astype(np.uint8)


def gravar_video(destino):
    total = (SEGUNDOS_INTRO + SEGUNDOS_CICLO) * QUADROS_POR_SEGUNDO
    comando = [
        "ffmpeg", "-y", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{LARGURA}x{ALTURA}",
        "-r", str(QUADROS_POR_SEGUNDO), "-i", "-",
        "-c:v", "libx264", "-crf", "20", "-preset", "medium",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", destino,
    ]
    ffmpeg = subprocess.Popen(comando, stdin=subprocess.PIPE)
    with Pool() as processos:
        for quadro in processos.imap(desenhar_quadro, range(total)):
            ffmpeg.stdin.write(quadro.tobytes())
    ffmpeg.stdin.close()
    if ffmpeg.wait() != 0:
        raise SystemExit("O ffmpeg não conseguiu gravar o vídeo.")


if __name__ == "__main__":
    gravar_video(sys.argv[1] if len(sys.argv) > 1 else "lirios.mp4")
