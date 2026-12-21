import numpy as np

TAU = 2 * np.pi


def suavizar(inicio, fim, valor):
    t = np.clip((valor - inicio) / (fim - inicio), 0, 1)
    return t * t * (3 - 2 * t)


def misturar(cor_a, cor_b, peso):
    peso = np.asarray(peso)[..., None]
    return cor_a * (1 - peso) + cor_b * peso


def cor(hexadecimal):
    valores = [int(hexadecimal[i:i + 2], 16) for i in (1, 3, 5)]
    return np.array(valores) / 255


def normalizar(vetor):
    tamanho = np.linalg.norm(vetor, axis=-1, keepdims=True)
    return vetor / np.maximum(tamanho, 1e-9)


def orientar(eixo, giro):
    """Matriz que aponta o eixo z da flor para a direção pedida."""
    frente = normalizar(np.array(eixo, dtype=float))
    lado = normalizar(np.cross([0, 1, 0], frente))
    cima = np.cross(frente, lado)
    seno, cosseno = np.sin(giro), np.cos(giro)
    return np.array([
        lado * cosseno + cima * seno,
        cima * cosseno - lado * seno,
        frente,
    ])
