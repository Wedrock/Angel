import numpy as np

from matematica import TAU, cor, misturar, suavizar

VERDE = cor("#4f8a52")
VERDE_BASE = cor("#c8cf8a")
PALHA = cor("#8f8558")
FUMACA = cor("#7a3448")
FUMACA_CLARA = cor("#e0a0b4")

BASE = (0.565, -0.03)

# início, controle, fim, largura, momento em que nasce, é folha
RAMOS = [
    (BASE, (0.555, 0.35), (0.53, 0.71), 0.013, 0.3, False),
    (BASE, (0.49, 0.2), (0.37, 0.38), 0.011, 0.5, False),
    (BASE, (0.60, 0.16), (0.655, 0.32), 0.011, 0.7, False),
    ((0.545, 0.44), (0.64, 0.54), (0.82, 0.62), 0.026, 1.6, True),
    ((0.57, 0.02), (0.47, 0.17), (0.31, 0.27), 0.024, 0.9, True),
    ((0.57, 0.03), (0.68, 0.16), (0.83, 0.34), 0.022, 1.1, True),
    ((0.57, 0.02), (0.66, 0.12), (0.80, 0.19), 0.020, 1.3, True),
    ((0.56, 0.02), (0.44, 0.10), (0.33, 0.12), 0.016, 1.2, True),
]


def curva(inicio, controle, fim, t):
    t = t[:, None]
    pontos = [np.array(ponto) for ponto in (inicio, controle, fim)]
    return (1 - t) ** 2 * pontos[0] + 2 * t * (1 - t) * pontos[1] + t ** 2 * pontos[2]


def montar_capim():
    sorteio = np.random.default_rng(7)
    fios = []
    for _ in range(60):
        x = sorteio.uniform(-0.3, 0.33)
        altura = sorteio.uniform(0.2, 0.56) * (1 - 0.8 * abs(x))
        controle = (BASE[0] + x * 0.35, altura * 0.65)
        fim = (BASE[0] + x, altura)
        fios.append((BASE, controle, fim, 0.0011, sorteio.uniform(0.4, 1.6), False))
    return fios


CAPIM = montar_capim()


def desenhar_plantas(segundos, fase):
    partes = [desenhar_ramo(fio, segundos, fase, True) for fio in CAPIM]
    partes += [desenhar_ramo(ramo, segundos, fase, False) for ramo in RAMOS]
    return [parte for parte in partes if parte is not None]


def desenhar_ramo(ramo, segundos, fase, capim):
    inicio, controle, fim, largura, nascimento, folha = ramo
    crescimento = suavizar(0, 1.6, segundos - nascimento)
    if crescimento <= 0:
        return None

    faixas = np.linspace(-1, 1, 3 if capim else 25)
    t = np.linspace(0, crescimento, 420)
    centro = curva(inicio, controle, fim, t)
    direcao = np.gradient(centro, axis=0)
    direcao /= np.linalg.norm(direcao, axis=1, keepdims=True)
    lado = np.stack([-direcao[:, 1], direcao[:, 0]], axis=1)

    perfil = np.sin(np.pi * np.clip(t * 0.93 + 0.07, 0, 1)) ** 0.8 if folha else 1.15 - 0.3 * t
    meia_largura = (largura * perfil * np.ones_like(t))[:, None]
    pontos = centro[:, None] + (faixas * meia_largura)[..., None] * lado[:, None]
    if capim:
        pontos[..., 0] += (0.012 * np.sin(14 * t + 40 * fim[0]) * t)[:, None]
    pontos[..., 0] += (0.02 if capim else 0.004) * np.sin(fase + fim[0] * 9) * t[:, None] ** 2
    profundidade = -0.5 - 0.1 * np.abs(faixas) - (0.2 if capim else 0)
    profundidade = np.broadcast_to(profundidade, pontos.shape[:2])

    claro = suavizar(0.32, 0.0, pontos[..., 1])
    cores = misturar(PALHA if capim else VERDE, VERDE_BASE, claro)
    luz = 0.6 if capim else 0.62 + 0.38 * np.cos(3 * faixas) ** 2
    ponta = np.exp(-((crescimento - t) / 0.03) ** 2) * (1 - crescimento)
    cores = cores * luz if capim else cores * luz[:, None]
    cores = cores + ponta[:, None, None]
    return np.dstack([pontos, profundidade]).reshape(-1, 3), cores.reshape(-1, 3)


def desenhar_fumaca(x, y, segundos, fase):
    seno, cosseno = np.sin(fase), np.cos(fase)
    dobra_x = np.sin(9 * y + 1.5 * cosseno) + 0.6 * np.sin(19 * x + 8 * y + seno)
    dobra_y = np.sin(9 * x - 1.2 * seno) + 0.6 * np.sin(17 * y - 9 * x + cosseno)
    onda = 0.5 + 0.5 * np.cos(TAU * (2.6 * x + 0.35 * dobra_x + 0.18 * dobra_y) - fase)
    fios = 0.5 + 0.5 * np.cos(TAU * (3.4 * x + 0.5 * y + 0.4 * dobra_y) + fase)
    mancha = 0.5 + 0.5 * np.sin(4.3 * x + 2.2 * dobra_y + 5 * y + 0.8 * seno)

    veu = suavizar(0.5, 0.95, onda) * suavizar(0.3, 0.85, mancha)
    contorno = np.exp(-((onda - 0.55) / 0.07) ** 2) * mancha
    fiapo = fios ** 26 * suavizar(0.2, 0.7, mancha)
    chegada = suavizar(0, 1.4, segundos - 1.4 - 1.4 * y)
    margem = suavizar(0.0, 0.1, y)
    cores = FUMACA * (0.55 * veu + 0.03)[..., None]
    cores = cores + FUMACA_CLARA * (0.26 * contorno + 0.24 * fiapo)[..., None]
    return cores * (chegada * margem)[..., None]
