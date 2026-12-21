import numpy as np

from matematica import TAU, cor, misturar, normalizar, orientar, suavizar

ROSA = cor("#e0306f")
VINHO = cor("#7d1440")
LILAS = cor("#b95fe0")
BRANCO = cor("#fff2f6")
CREME = cor("#fff3d2")
VERDE_CLARO = cor("#c9d8a0")
LARANJA = cor("#e88a1a")

LUZ = normalizar(np.array([-0.4, 0.6, 0.7]))
PASSOS = 170
FAIXAS = 110
ESPESSURA_BORDA = 0.0062


class Lirio:
    def __init__(self, centro, eixo, giro, tamanho, inicio, duracao, abertura=1.0):
        self.centro = np.array(centro)
        self.eixo = np.array(eixo)
        self.giro = giro
        self.tamanho = tamanho
        self.inicio = inicio
        self.duracao = duracao
        self.abertura = abertura
        self.s, self.v = np.meshgrid(
            np.linspace(0, 1, PASSOS), np.linspace(-1, 1, FAIXAS), indexing="ij"
        )

    def desenhar(self, segundos, fase):
        progresso = (segundos - self.inicio) / self.duracao
        if progresso <= 0:
            return []

        crescimento = suavizar(0, 0.55, progresso)
        abrir = self.abertura * suavizar(0.3, 1, progresso)
        abrir *= 1 + 0.025 * np.sin(fase + self.giro)
        escala = self.tamanho * (0.12 + 0.88 * crescimento)
        balanco = np.array([0.05 * np.sin(fase), 0.03 * np.cos(fase), 0])
        matriz = orientar(self.eixo + balanco, self.giro) * escala

        partes = [
            self.petala(indice, abrir, crescimento, fase) for indice in range(6)
        ]
        if self.abertura > 0.5:
            partes += [self.estame(indice, abrir) for indice in range(7)]
        return [
            (pontos @ matriz + self.centro, cores) for pontos, cores in partes
        ]

    def petala(self, indice, abrir, crescimento, fase):
        s, v = self.s, self.v
        interna = indice % 2 == 0
        angulo = TAU * indice / 6
        largura = (0.295 if interna else 0.2) * (0.62 + 0.38 * abrir)
        perfil = np.sin(np.pi * s ** 0.95) ** 0.85 + 0.12 * (1 - s)

        # Fechada, a pétala curva para dentro; aberta, dobra para trás na ponta.
        s_linha = s[:, 0]
        fechada = 0.42 - 0.85 * s_linha
        dobra = 0.1 if interna else 0.3
        aberta = 0.42 + 1.5 * s_linha ** 0.9 + dobra * s_linha ** 3
        inclinacao = fechada + (aberta - fechada) * abrir
        raio = np.cumsum(np.sin(inclinacao))[:, None] / PASSOS + 0.02
        altura = np.cumsum(np.cos(inclinacao))[:, None] / PASSOS

        concavidade = (0.1 - 0.16 * s * abrir) * v ** 2 * perfil
        onda = 0.035 * abrir * np.sin(9 * s + 2 * indice) * v ** 3
        elevacao = concavidade + onda
        raio = raio - elevacao * np.cos(inclinacao)[:, None]
        altura = altura + elevacao * np.sin(inclinacao)[:, None]
        if not interna:
            raio = raio + 0.012

        lateral = v * largura * perfil
        pontos = np.stack([
            raio * np.cos(angulo) - lateral * np.sin(angulo),
            raio * np.sin(angulo) + lateral * np.cos(angulo),
            altura,
        ], axis=-1)

        meia_largura = largura * perfil
        cores = self.pintar_petala(pontos, lateral, meia_largura, indice, fase)
        cores += BRANCO * (0.9 * (1 - crescimento))
        return pontos.reshape(-1, 3), cores.reshape(-1, 3)

    def pintar_petala(self, pontos, lateral, meia_largura, indice, fase):
        s, v = self.s, self.v
        normal = normalizar(np.cross(
            np.gradient(pontos, axis=0), np.gradient(pontos, axis=1)
        ))
        luz = 0.45 + 0.55 * np.abs(normal @ LUZ)

        miolo = np.exp(-((np.abs(v) - 0.42) / 0.3) ** 2)
        miolo = miolo * suavizar(0.2, 0.55, s)
        cores = misturar(ROSA, VINHO, 0.75 * miolo)
        reflexo = 0.5 + 0.5 * np.sin(5 * s + 3 * v + 1.7 * indice + fase)
        cores = misturar(cores, LILAS, 0.55 * reflexo ** 3)

        veias = (0.5 + 0.5 * np.cos(np.pi * 9 * v)) ** 8 * suavizar(0.1, 0.4, s)
        nervura = np.exp(-(v / 0.06) ** 2) * suavizar(0.98, 0.4, s)
        cores = misturar(cores, BRANCO, 0.16 * veias + 0.4 * nervura)
        cores = cores * luz[..., None]

        garganta = suavizar(0.42, 0.12, s + 0.12 * np.abs(v))
        cores = misturar(cores, CREME, (0.35 + 0.6 * self.abertura) * garganta)
        distancia = (meia_largura - np.abs(lateral)) * self.tamanho
        borda = np.maximum(distancia < ESPESSURA_BORDA, s > 0.985)
        return misturar(cores, BRANCO * 1.15, borda * 0.95)

    def estame(self, indice, abrir):
        pistilo = indice == 6
        t = np.repeat(np.linspace(0, 1, 120), 10)
        volta = np.tile(np.linspace(0, TAU, 10, endpoint=False), 120)
        angulo = TAU * (indice + 0.5) / 6
        comprimento = 0.68 if pistilo else 0.56
        afastamento = 0.03 if pistilo else (0.06 + 0.24 * abrir) * t ** 1.5

        antera = (t > 0.86) & (not pistilo)
        espessura = np.where(antera, 0.022, 0.009)
        pontos = np.stack([
            afastamento * np.cos(angulo) + espessura * np.cos(volta),
            afastamento * np.sin(angulo) + espessura * np.sin(volta),
            comprimento * t,
        ], axis=-1)
        cores = misturar(CREME * 0.95, VERDE_CLARO * 0.85, t)
        cores[antera] = LARANJA
        return pontos, cores
