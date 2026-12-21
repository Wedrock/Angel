from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from pygments.lexers import PythonLexer
from pygments.token import Comment, Keyword, Name, Number, Operator, String

FONTE = "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf"
FUNDO = (6, 3, 5)
COLUNAS = 80
ALTURA_LINHA = 30
LETRAS_POR_SEGUNDO = 62
CORES = [
    (Keyword, (244, 114, 160)),
    (Number, (240, 190, 120)),
    (String, (170, 210, 150)),
    (Comment, (120, 105, 115)),
    (Name.Function, (130, 200, 235)),
    (Name.Builtin, (130, 200, 235)),
    (Operator, (200, 170, 190)),
]


def escolher_cor(tipo):
    for grupo, valor in CORES:
        if tipo in grupo:
            return valor
    return (225, 215, 220)


class PainelCodigo:
    def __init__(self, arquivo, primeira_linha, largura, altura):
        self.titulo = arquivo
        self.largura = largura
        self.altura = altura
        self.fonte = ImageFont.truetype(FONTE, 19)
        self.fonte_titulo = ImageFont.truetype(FONTE, 28)
        self.letras = self.posicionar_letras(arquivo, primeira_linha)

    def posicionar_letras(self, arquivo, primeira_linha):
        linhas = Path(__file__).with_name(arquivo).read_text().splitlines()
        codigo = "\n".join(linhas[primeira_linha - 1:])
        letras, numero, linha, coluna = [], primeira_linha, 0, 0
        for tipo, texto in PythonLexer(stripnl=False).get_tokens(codigo):
            for letra in texto:
                if letra == "\n":
                    linha, coluna, numero = linha + 1, 0, numero + 1
                    continue
                if coluna == COLUNAS:
                    linha, coluna = linha + 1, 8
                letras.append((linha, coluna, letra, escolher_cor(tipo), numero))
                coluna += 1
        return letras

    def desenhar(self, segundos):
        imagem = Image.new("RGB", (self.largura, self.altura), FUNDO)
        desenho = ImageDraw.Draw(imagem)
        desenho.text((56, 22), self.titulo, font=self.fonte_titulo, fill=(240, 232, 236))

        # Começa com o painel já cheio, como se a digitação viesse de antes.
        topo, visiveis = 92, (self.altura - 130) // ALTURA_LINHA
        prontas = sum(1 for letra in self.letras if letra[0] < visiveis - 1)
        quantidade = min(prontas + int(segundos * LETRAS_POR_SEGUNDO), len(self.letras))
        ultima = self.letras[quantidade - 1]
        rolagem = max(0, ultima[0] - visiveis + 1)
        largura_letra = self.fonte.getlength("m")

        numeros = set()
        for linha, coluna, letra, tinta, numero in self.letras[:quantidade]:
            if linha < rolagem:
                numeros.add(numero)
                continue
            y = topo + (linha - rolagem) * ALTURA_LINHA
            brilho = 0.35 if linha == rolagem and rolagem else 1
            if numero not in numeros:
                numeros.add(numero)
                desenho.text((56, y), f"{numero:>3}", font=self.fonte, fill=(85, 70, 78))
            fill = tuple(int(canal * brilho) for canal in tinta)
            desenho.text((118 + coluna * largura_letra, y), letra, font=self.fonte, fill=fill)

        cursor_x = 118 + (ultima[1] + 1) * largura_letra
        cursor_y = topo + (ultima[0] - rolagem) * ALTURA_LINHA
        desenho.rectangle((cursor_x, cursor_y, cursor_x + 8, cursor_y + 25), fill=(255, 245, 250))
        return imagem
