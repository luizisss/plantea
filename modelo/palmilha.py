"""Gera a palmilha Plantea (três camadas) no Blender e exporta em GLB.

Uso (sem janela):
    blender --background --factory-startup --python-exit-code 1 \
        --python modelo/palmilha.py -- public/modelos/palmilha.glb

Unidade de trabalho: 1 = 1 mm. O GLB sai em metros (glTF, +Y para cima).
Eixos de trabalho (Blender, +Z para cima): X do calcanhar para a ponta,
Y positivo para o lado medial (pé direito visto de cima).

Construção: o contorno é uma spline fechada; o miolo é triangulado uma vez
(Delaunay restrito ao contorno recuado do raio da borda); cada camada é a
região entre duas superfícies empilhadas na vertical (relevo + espessuras
acumuladas), fechada por uma parede de perfil arredondado.
"""

import math
import sys
import tempfile
from dataclasses import dataclass
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector, geometry, kdtree

# ---------------------------------------------------------------------------
# Parâmetros (ajuste aqui)
# ---------------------------------------------------------------------------

COMPRIMENTO_MM = 270.0
LARGURA_ANTEPE_MM = 99.0
LARGURA_CALCANHAR_MM = 65.0

ALTURA_ARCO_MM = 9.5           # pico do arco, na borda medial do meio do pé
ALTURA_CONCHA_MM = 12.5        # borda levantada em volta do calcanhar
LARGURA_CONCHA_MM = 24.0       # faixa da borda em que a concha sobe
EXPOENTE_CONCHA = 1.5          # perfil da subida: menor = começa a subir mais longe da borda
ALTURA_BORDA_MM = 1.2          # leve aba em todo o contorno (aspecto moldado)
LARGURA_BORDA_MM = 9.0
ALTURA_PONTA_MM = 2.5          # leve elevação da região dos dedos

# Trechos ao longo do comprimento (fração de 0 no calcanhar a 1 na ponta).
FIM_CONCHA = (0.20, 0.43)      # a concha some entre estas frações
SUBIDA_ARCO = (0.12, 0.34)
DESCIDA_ARCO = (0.46, 0.70)
INICIO_LADO_ARCO = 0.30        # fração da largura (0 lateral, 1 medial) em que o arco começa a subir
INICIO_PONTA = 0.80

# Fração do comprimento em que a espessura passa do valor do calcanhar ao da frente.
TRANSICAO_ESPESSURA = (0.30, 0.70)

RAIO_BORDA_MM = 1.0            # quanto a borda arredondada avança para fora
ESPACAMENTO_MALHA_MM = 3.2     # lado aproximado dos triângulos do miolo

CORES = {                      # sRGB, hexadecimal
    "TPU": "#34383D",
    "EVA": "#C8B69A",
    "Tecido": "#ECE7DF",
}

# ---------------------------------------------------------------------------
# Contorno de referência (pé direito, tamanho 42): (x mm a partir do
# calcanhar, y mm; positivo = medial). Ordem anti-horária vista de cima:
# calcanhar -> lado lateral -> ponta -> lado medial.
# Calcanhar: meia elipse. Lado lateral: largura máxima na cabeça do 5º
# metatarso (~0,70 do comprimento), depois desce em diagonal até os dedos.
# Ponta: ápice deslocado para o lado do dedão. Lado medial: quase reto ao
# longo do dedão, com a reentrância do arco no meio do pé.
# ---------------------------------------------------------------------------

CONTORNO_REFERENCIA = (
    (0.0, 0.0), (2.0, -11.1), (8.0, -20.9), (17.0, -28.1), (28.0, -32.0),
    (45.0, -33.0), (70.0, -34.5), (100.0, -37.5), (130.0, -41.5),
    (160.0, -46.0), (185.0, -49.0), (200.0, -48.5), (218.0, -42.5),
    (236.0, -33.0), (251.0, -21.0), (262.0, -8.5), (268.0, 3.5),
    (270.0, 15.0), (268.5, 26.0), (263.0, 35.5), (252.0, 43.0),
    (233.0, 48.0), (210.0, 50.0), (190.0, 49.5), (170.0, 47.0),
    (150.0, 42.0), (130.0, 36.5), (110.0, 32.5), (90.0, 31.0), (70.0, 31.5),
    (50.0, 32.5), (28.0, 32.0), (17.0, 28.1), (8.0, 20.9), (2.0, 11.1),
)
COMPRIMENTO_REFERENCIA_MM = 270.0
LARGURA_ANTEPE_REFERENCIA_MM = 99.0
LARGURA_CALCANHAR_REFERENCIA_MM = 65.0

MM_PARA_METRO = 0.001


@dataclass(frozen=True)
class Camada:
    nome: str
    material: str
    espessura_calcanhar_mm: float
    espessura_frente_mm: float
    segmentos_borda: int
    expoente_borda: float      # 2 = elipse; maior = parede mais reta


CAMADAS = (  # de baixo para cima
    Camada("base", "TPU", 3.5, 1.5, 8, 3.0),
    Camada("amortecimento", "EVA", 2.0, 1.0, 6, 2.6),
    Camada("cobertura", "Tecido", 0.5, 0.5, 4, 2.0),
)

# Ponto das âncoras dos rótulos: borda lateral, nesta fração do comprimento.
FRACAO_ANCORA = 0.56


@dataclass(frozen=True)
class Textura:
    periodo_u_mm: float
    periodo_v_mm: float
    cor: object                # imagem (bpy.types.Image) ou None
    normal: object
    intensidade_normal: float
    rugosidade: float
    brilho_tecido: float = 0.0


# ---------------------------------------------------------------------------
# Funções numéricas
# ---------------------------------------------------------------------------

def suavizar(borda0, borda1, x):
    t = np.clip((x - borda0) / (borda1 - borda0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def maximo_suave(*valores, potencia=4.0):
    soma = sum(np.power(np.maximum(v, 0.0), potencia) for v in valores)
    return np.power(soma, 1.0 / potencia)


def srgb_para_linear(c):
    c = np.asarray(c, dtype=float)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def linear_para_srgb(c):
    c = np.clip(c, 0.0, 1.0)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - 0.055)


def cor_hex_linear(hexa):
    rgb = [int(hexa[i:i + 2], 16) / 255.0 for i in (1, 3, 5)]
    return srgb_para_linear(rgb)


# ---------------------------------------------------------------------------
# Contorno
# ---------------------------------------------------------------------------

def pontos_de_controle():
    """Contorno de referência escalado para comprimento e larguras dos parâmetros."""
    ref = np.array(CONTORNO_REFERENCIA, dtype=float)
    u = ref[:, 0] / COMPRIMENTO_REFERENCIA_MM
    escala_calcanhar = LARGURA_CALCANHAR_MM / LARGURA_CALCANHAR_REFERENCIA_MM
    escala_antepe = LARGURA_ANTEPE_MM / LARGURA_ANTEPE_REFERENCIA_MM
    escala_largura = escala_calcanhar + (escala_antepe - escala_calcanhar) * suavizar(0.15, 0.72, u)
    return np.column_stack((u * COMPRIMENTO_MM, ref[:, 1] * escala_largura))


def catmull_rom_fechada(controle, amostras_por_trecho=48):
    """Spline Catmull-Rom centrípeta fechada (não ultrapassa os pontos de controle)."""
    n = len(controle)
    trechos = []
    for i in range(n):
        p0, p1, p2, p3 = (controle[(i + k) % n] for k in (-1, 0, 1, 2))
        t0 = 0.0
        t1 = t0 + np.linalg.norm(p1 - p0) ** 0.5
        t2 = t1 + np.linalg.norm(p2 - p1) ** 0.5
        t3 = t2 + np.linalg.norm(p3 - p2) ** 0.5
        t = np.linspace(t1, t2, amostras_por_trecho, endpoint=False)[:, None]
        a1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1
        a2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2
        a3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
        b1 = (t2 - t) / (t2 - t0) * a1 + (t - t0) / (t2 - t0) * a2
        b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3
        trechos.append((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2)
    return np.vstack(trechos)


def reamostrar_fechada(polilinha, espacamento):
    """Pontos igualmente espaçados ao longo de uma polilinha fechada."""
    fechada = np.vstack((polilinha, polilinha[:1]))
    comprimentos = np.linalg.norm(np.diff(fechada, axis=0), axis=1)
    acumulado = np.concatenate(([0.0], np.cumsum(comprimentos)))
    quantidade = max(8, int(round(acumulado[-1] / espacamento)))
    alvos = np.linspace(0.0, acumulado[-1], quantidade, endpoint=False)
    return np.column_stack(
        (np.interp(alvos, acumulado, fechada[:, 0]), np.interp(alvos, acumulado, fechada[:, 1]))
    )


def normais_externas(pontos):
    """Normal para fora de um contorno anti-horário, por diferença central."""
    tangente = np.roll(pontos, -1, axis=0) - np.roll(pontos, 1, axis=0)
    tangente /= np.linalg.norm(tangente, axis=1, keepdims=True)
    return np.column_stack((tangente[:, 1], -tangente[:, 0]))


def area_assinada(pontos):
    x, y = pontos[:, 0], pontos[:, 1]
    return 0.5 * np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y)


class Planta:
    """Contorno visto de cima e as medidas derivadas dele."""

    def __init__(self, contorno_denso):
        if area_assinada(contorno_denso) <= 0:
            raise ValueError("O contorno precisa estar em ordem anti-horária.")
        self.contorno = contorno_denso
        self.arvore = kdtree.KDTree(len(contorno_denso))
        for i, (x, y) in enumerate(contorno_denso):
            self.arvore.insert((x, y, 0.0), i)
        self.arvore.balance()
        self.x_min, self.y_min = contorno_denso.min(axis=0)
        self.x_max, self.y_max = contorno_denso.max(axis=0)
        self.lateral, self.medial = self._separar_lados(contorno_denso)

    @staticmethod
    def _separar_lados(contorno):
        """Divide o contorno em lado lateral e medial, ambos com x crescente."""
        inicio, fim = int(np.argmin(contorno[:, 0])), int(np.argmax(contorno[:, 0]))
        ordem = np.roll(np.arange(len(contorno)), -inicio)
        posicao_fim = int(np.where(ordem == fim)[0][0])
        lateral = contorno[ordem[:posicao_fim + 1]]
        medial = contorno[np.concatenate((ordem[posicao_fim:], ordem[:1]))][::-1]
        return (Planta._monotono(lateral), Planta._monotono(medial))

    @staticmethod
    def _monotono(lado):
        x = np.maximum.accumulate(lado[:, 0])
        return np.column_stack((x, lado[:, 1]))

    @property
    def comprimento(self):
        return self.x_max - self.x_min

    @property
    def centro(self):
        return np.array(((self.x_min + self.x_max) / 2, (self.y_min + self.y_max) / 2))

    def fracao_comprimento(self, pontos):
        return (pontos[:, 0] - self.x_min) / self.comprimento

    def fracao_medial(self, pontos):
        """0 na borda lateral, 1 na borda medial, na mesma posição x."""
        x = pontos[:, 0]
        y_lateral = np.interp(x, self.lateral[:, 0], self.lateral[:, 1])
        y_medial = np.interp(x, self.medial[:, 0], self.medial[:, 1])
        largura = np.maximum(y_medial - y_lateral, 1e-6)
        return np.clip((pontos[:, 1] - y_lateral) / largura, 0.0, 1.0)

    def distancia_borda(self, pontos):
        return np.array([self.arvore.find((x, y, 0.0))[2] for x, y in pontos])

    def contem(self, pontos):
        """Teste par-ímpar de ponto dentro do contorno."""
        a = self.contorno
        b = np.roll(a, -1, axis=0)
        px, py = pontos[:, 0:1], pontos[:, 1:2]
        cruza = (a[:, 1] > py) != (b[:, 1] > py)
        x_corte = a[:, 0] + (py - a[:, 1]) * (b[:, 0] - a[:, 0]) / (b[:, 1] - a[:, 1] + 1e-12)
        return np.count_nonzero(cruza & (px < x_corte), axis=1) % 2 == 1


# ---------------------------------------------------------------------------
# Relevo e espessura
# ---------------------------------------------------------------------------

def relevo(planta, pontos):
    """Altura (mm) da face de baixo da base em cada ponto (x, y)."""
    u = planta.fracao_comprimento(pontos)
    distancia = planta.distancia_borda(pontos)

    proximidade_concha = np.clip(1.0 - distancia / LARGURA_CONCHA_MM, 0.0, 1.0)
    regiao_calcanhar = 1.0 - suavizar(*FIM_CONCHA, u)
    concha = ALTURA_CONCHA_MM * proximidade_concha ** EXPOENTE_CONCHA * regiao_calcanhar

    trecho_arco = suavizar(*SUBIDA_ARCO, u) * (1.0 - suavizar(*DESCIDA_ARCO, u))
    lado_medial = suavizar(INICIO_LADO_ARCO, 1.0, planta.fracao_medial(pontos)) ** 1.3
    arco = ALTURA_ARCO_MM * trecho_arco * lado_medial

    aba = ALTURA_BORDA_MM * np.clip(1.0 - distancia / LARGURA_BORDA_MM, 0.0, 1.0) ** 2
    ponta = ALTURA_PONTA_MM * suavizar(INICIO_PONTA, 1.0, u) ** 2
    return maximo_suave(concha, arco, aba) + ponta


def espessura(camada, fracao):
    transicao = suavizar(*TRANSICAO_ESPESSURA, fracao)
    return camada.espessura_calcanhar_mm + (camada.espessura_frente_mm - camada.espessura_calcanhar_mm) * transicao


def superficies(planta, pontos):
    """Alturas das quatro superfícies (fundo da base ... topo da cobertura)."""
    fracao = planta.fracao_comprimento(pontos)
    atual = relevo(planta, pontos)
    alturas = [atual]
    for camada in CAMADAS:
        atual = atual + espessura(camada, fracao)
        alturas.append(atual)
    return alturas


# ---------------------------------------------------------------------------
# Malha
# ---------------------------------------------------------------------------

@dataclass(frozen=True)
class Miolo:
    """Triangulação plana compartilhada por todas as faces de cima e de baixo."""
    vertices: np.ndarray       # (P, 2) mm
    triangulos: np.ndarray     # (T, 3), anti-horários vistos de cima
    borda: np.ndarray          # (N,) índices dos vértices do contorno recuado, em ordem
    normais_borda: np.ndarray  # (N, 2)


DELAUNAY_SO_TRIANGULOS_INTERNOS = 1
# Pontos internos mais perto da borda que isso (em espaçamentos) gerariam triângulos finos.
FOLGA_MINIMA_BORDA = 0.6


def pontos_hexagonais(planta, espacamento, recuo):
    altura_linha = espacamento * math.sqrt(3) / 2
    linhas = np.arange(planta.y_min, planta.y_max + altura_linha, altura_linha)
    candidatos = []
    for j, y in enumerate(linhas):
        xs = np.arange(planta.x_min + (j % 2) * espacamento / 2, planta.x_max, espacamento)
        candidatos.append(np.column_stack((xs, np.full_like(xs, y))))
    candidatos = np.vstack(candidatos)
    dentro = candidatos[planta.contem(candidatos)]
    folga = planta.distancia_borda(dentro) - recuo
    return dentro[folga >= FOLGA_MINIMA_BORDA * espacamento]


def triangular_miolo(planta):
    contorno = reamostrar_fechada(planta.contorno, ESPACAMENTO_MALHA_MM)
    normais = normais_externas(contorno)
    recuado = contorno - normais * RAIO_BORDA_MM
    internos = pontos_hexagonais(planta, ESPACAMENTO_MALHA_MM, RAIO_BORDA_MM)
    entrada = [Vector(p) for p in np.vstack((recuado, internos))]
    n = len(recuado)
    vertices_saida, _, faces_saida, origem_vertices, _, _ = geometry.delaunay_2d_cdt(
        entrada, [], [list(range(n))], DELAUNAY_SO_TRIANGULOS_INTERNOS, 1e-5
    )

    saida_por_entrada = {}
    for indice_saida, origens in enumerate(origem_vertices):
        for origem in origens:
            saida_por_entrada[origem] = indice_saida
    if any(i not in saida_por_entrada for i in range(n)):
        raise RuntimeError("A triangulação perdeu vértices do contorno.")

    vertices = np.array([(v.x, v.y) for v in vertices_saida])
    triangulos = np.array([f for f in faces_saida if len(f) == 3])
    if len(triangulos) != len(faces_saida):
        raise RuntimeError("A triangulação devolveu faces que não são triângulos.")
    a, b, c = (vertices[triangulos[:, k]] for k in range(3))
    area = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
    triangulos[area < 0] = triangulos[area < 0][:, ::-1]
    borda = np.array([saida_por_entrada[i] for i in range(n)])
    return Miolo(vertices, triangulos, borda, normais)


def perfil_borda(camada):
    """Deslocamento para fora (0..1) e altura relativa (1 em cima .. -1 embaixo)."""
    angulos = np.linspace(0.0, math.pi, camada.segmentos_borda + 1)
    potencia = 2.0 / camada.expoente_borda
    para_fora = np.abs(np.sin(angulos)) ** potencia
    altura = np.sign(np.cos(angulos)) * np.abs(np.cos(angulos)) ** potencia
    return para_fora, altura


@dataclass(frozen=True)
class MalhaCamada:
    vertices: np.ndarray       # (V, 3) mm
    faces: list                # tuplas de índices
    uv_por_canto: np.ndarray   # (cantos, 2), na mesma ordem dos cantos das faces


def montar_camada(miolo, alturas, camada, textura):
    """Sólido fechado entre duas superfícies, com parede de borda arredondada."""
    z_baixo, z_cima = alturas
    total = len(miolo.vertices)
    borda, normais = miolo.borda, miolo.normais_borda
    n = len(borda)
    segmentos = camada.segmentos_borda
    para_fora, altura_relativa = perfil_borda(camada)

    pontos_borda = miolo.vertices[borda]
    meio = (z_cima[borda] + z_baixo[borda]) / 2
    metade = (z_cima[borda] - z_baixo[borda]) / 2
    aneis = [
        np.column_stack((pontos_borda + normais * RAIO_BORDA_MM * para_fora[k], meio + metade * altura_relativa[k]))
        for k in range(1, segmentos)
    ]
    vertices = np.vstack([
        np.column_stack((miolo.vertices, z_cima)),
        np.column_stack((miolo.vertices, z_baixo)),
        *aneis,
    ])

    def indice_anel(k, i):
        if k == 0:
            return int(borda[i])
        if k == segmentos:
            return int(total + borda[i])
        return 2 * total + (k - 1) * n + i

    faces, uvs = [], []
    planar = vertices[:, :2] / (textura.periodo_u_mm, textura.periodo_v_mm)
    for tri in miolo.triangulos:
        faces.append(tuple(int(i) for i in tri))
        uvs.extend(planar[tri])
    for tri in miolo.triangulos:
        invertido = [int(total + i) for i in tri[::-1]]
        faces.append(tuple(invertido))
        uvs.extend(planar[invertido])

    passos = np.linalg.norm(np.diff(np.vstack((pontos_borda, pontos_borda[:1])), axis=0), axis=1)
    arco = np.concatenate(([0.0], np.cumsum(passos))) / textura.periodo_u_mm
    descida = descida_na_parede(vertices, indice_anel, segmentos, n)
    v_parede = (z_cima[borda][None, :] - descida) / textura.periodo_v_mm
    for k in range(segmentos):
        for i in range(n):
            seguinte = (i + 1) % n
            # (anel, ponto da borda, posição no arco); i + 1 no arco evita o salto na emenda.
            cantos = ((k, i, i), (k + 1, i, i), (k + 1, seguinte, i + 1), (k, seguinte, i + 1))
            faces.append(tuple(indice_anel(kk, ii) for kk, ii, _ in cantos))
            uvs.extend((arco[posicao], v_parede[kk, ii]) for kk, ii, posicao in cantos)
    return MalhaCamada(vertices, faces, np.array(uvs, dtype=float))


def descida_na_parede(vertices, indice_anel, segmentos, n):
    """Distância (mm) percorrida sobre o perfil da parede, do anel de cima até cada anel.

    Medir a coordenada v da parede por essa distância, e não pela altura, evita
    esticar a textura nas curvas de cima e de baixo, onde a altura quase não muda.
    """
    aneis = np.array([[vertices[indice_anel(k, i)] for i in range(n)] for k in range(segmentos + 1)])
    passos = np.linalg.norm(np.diff(aneis, axis=0), axis=2)
    return np.vstack((np.zeros((1, n)), np.cumsum(passos, axis=0)))


def ponto_ancora(planta, miolo, meio_borda):
    """Ponto da borda lateral, no meio da altura da camada, em FRACAO_ANCORA do comprimento."""
    pontos = miolo.vertices[miolo.borda]
    lateral = np.where(miolo.normais_borda[:, 1] < -0.5)[0]
    alvo_x = planta.x_min + FRACAO_ANCORA * planta.comprimento
    i = lateral[np.argmin(np.abs(pontos[lateral, 0] - alvo_x))]
    xy = pontos[i] + miolo.normais_borda[i] * RAIO_BORDA_MM
    return np.array((xy[0], xy[1], meio_borda[i]))


# ---------------------------------------------------------------------------
# Texturas (geradas aqui, periódicas, gravadas em PNG e embutidas no GLB)
# ---------------------------------------------------------------------------

def normal_de_altura(altura_mm, passo_x_mm, passo_y_mm):
    """Mapa de normal em espaço tangente (+X = u, +Y = v) a partir de um relevo periódico."""
    dx = (np.roll(altura_mm, -1, axis=1) - np.roll(altura_mm, 1, axis=1)) / (2 * passo_x_mm)
    dy = (np.roll(altura_mm, -1, axis=0) - np.roll(altura_mm, 1, axis=0)) / (2 * passo_y_mm)
    normal = np.dstack((-dx, -dy, np.ones_like(dx)))
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    return normal * 0.5 + 0.5


def grade_ladrilho(largura_px, altura_px, largura_mm, altura_mm):
    x = (np.arange(largura_px) + 0.5) / largura_px * largura_mm
    y = (np.arange(altura_px) + 0.5) / altura_px * altura_mm
    return np.meshgrid(x, y)


# Largura da rampa entre o topo da parede e o fundo do alvéolo. Rampa curta e funda
# vira um espelho estreito: com luz de lado, cada parede virada para a luz acende
# como um risco claro.
RAMPA_PAREDE_COLMEIA_MM = 1.1


def colmeia(passo_mm, parede_mm, profundidade_mm, largura_px=256, altura_px=512):
    """Trama hexagonal da base impressa: (relevo em mm, fator 1 na parede e 0 no alvéolo)."""
    altura_ladrilho = passo_mm * math.sqrt(3)
    x, y = grade_ladrilho(largura_px, altura_px, passo_mm, altura_ladrilho)
    centros = ((0, 0), (passo_mm, 0), (0, altura_ladrilho), (passo_mm, altura_ladrilho),
               (passo_mm / 2, altura_ladrilho / 2))
    direcoes = ((1.0, 0.0), (0.5, math.sqrt(3) / 2), (-0.5, math.sqrt(3) / 2))
    menor_distancia = np.full(x.shape, np.inf)
    distancia_parede = np.zeros(x.shape)
    for cx, cy in centros:
        dx, dy = x - cx, y - cy
        distancia = np.hypot(dx, dy)
        mais_perto = distancia < menor_distancia
        projecao = np.max([np.abs(dx * ux + dy * uy) for ux, uy in direcoes], axis=0)
        distancia_parede = np.where(mais_perto, passo_mm / 2 - projecao, distancia_parede)
        menor_distancia = np.minimum(distancia, menor_distancia)
    fator_parede = 1.0 - suavizar(parede_mm / 2, parede_mm / 2 + RAMPA_PAREDE_COLMEIA_MM, distancia_parede)
    relevo_mm = profundidade_mm * fator_parede
    return relevo_mm, fator_parede, (passo_mm / largura_px, altura_ladrilho / altura_px)


def ruido_periodico(tamanho_px, semente, expoente):
    """Ruído periódico de espectro 1/f^expoente, normalizado (desvio 1)."""
    gerador = np.random.default_rng(semente)
    frequencia = np.hypot(*np.meshgrid(np.fft.fftfreq(tamanho_px), np.fft.fftfreq(tamanho_px)))
    frequencia[0, 0] = 1.0
    espectro = gerador.normal(size=frequencia.shape) + 1j * gerador.normal(size=frequencia.shape)
    espectro /= frequencia ** expoente
    espectro[0, 0] = 0.0
    ruido = np.real(np.fft.ifft2(espectro))
    return ruido / ruido.std()


# Quanto o fio afunda ao passar por baixo do outro (0 = grade plana, 1 = afunda tudo).
# O sobe-e-desce forma um xadrez que, de longe, se lê como riscas diagonais;
# ondulação baixa mantém a trama visível de perto sem as riscas.
ONDULACAO_FIO = 0.15


def tecido_plano(fios_por_ladrilho, altura_fio_mm, passo_fio_mm, tamanho_px=256):
    """Trama de tecido (um por cima, um por baixo): (relevo em mm, fator 0..1)."""
    lado_mm = fios_por_ladrilho * passo_fio_mm
    x, y = grade_ladrilho(tamanho_px, tamanho_px, lado_mm, lado_mm)
    u, v = x / passo_fio_mm, y / passo_fio_mm

    def secao_fio(fracao):
        return np.sqrt(np.clip(np.sin(math.pi * fracao), 0.0, 1.0))

    def ondulacao(fase):
        return 1.0 - ONDULACAO_FIO + ONDULACAO_FIO * np.cos(math.pi * fase)

    urdume = secao_fio(u % 1) * ondulacao(v + np.floor(u))
    trama = secao_fio(v % 1) * ondulacao(u + np.floor(v) + 1)
    fator = np.maximum(urdume, trama)
    passo = lado_mm / tamanho_px
    return altura_fio_mm * fator, fator, (passo, passo)


def gravar_imagem(pasta, nome, rgb, cor_srgb):
    """Cria a imagem no Blender, grava em PNG e a embute no .blend (o exportador a lê dali)."""
    altura_px, largura_px, _ = rgb.shape
    imagem = bpy.data.images.new(nome, largura_px, altura_px, alpha=False)
    imagem.colorspace_settings.name = "sRGB" if cor_srgb else "Non-Color"
    rgba = np.concatenate((rgb, np.ones((altura_px, largura_px, 1))), axis=2).astype(np.float32)
    imagem.pixels.foreach_set(rgba.ravel())
    imagem.filepath_raw = str(pasta / f"{nome}.png")
    imagem.file_format = "PNG"
    imagem.save()
    imagem.pack()
    return imagem


def cor_modulada(cor_hex, fator):
    """Cor do parâmetro multiplicada por um fator por pixel, codificada em sRGB."""
    return linear_para_srgb(cor_hex_linear(cor_hex)[None, None, :] * fator[..., None])


def criar_texturas(pasta):
    relevo_tpu, parede, passo_tpu = colmeia(passo_mm=7.0, parede_mm=1.3, profundidade_mm=0.4)
    textura_tpu = Textura(
        periodo_u_mm=7.0, periodo_v_mm=7.0 * math.sqrt(3),
        cor=gravar_imagem(pasta, "tpu_cor", cor_modulada(CORES["TPU"], 0.62 + 0.38 * parede), True),
        normal=gravar_imagem(pasta, "tpu_normal", normal_de_altura(relevo_tpu, *passo_tpu), False),
        intensidade_normal=0.8, rugosidade=0.58,
    )

    lado_eva_mm, tamanho_eva_px = 24.0, 256
    relevo_eva = 0.025 * ruido_periodico(tamanho_eva_px, semente=42, expoente=0.7)
    passo_eva = lado_eva_mm / tamanho_eva_px
    textura_eva = Textura(
        periodo_u_mm=lado_eva_mm, periodo_v_mm=lado_eva_mm, cor=None,
        normal=gravar_imagem(pasta, "eva_normal", normal_de_altura(relevo_eva, passo_eva, passo_eva), False),
        intensidade_normal=0.6, rugosidade=0.88,
    )

    # Fio grosso e pouco contraste: fio fino demais vira moiré (faixas diagonais) de longe.
    fios, passo_fio_mm = 6, 2.2
    relevo_tecido, fio, passo_tecido = tecido_plano(fios, altura_fio_mm=0.08, passo_fio_mm=passo_fio_mm)
    textura_tecido = Textura(
        periodo_u_mm=fios * passo_fio_mm, periodo_v_mm=fios * passo_fio_mm,
        cor=gravar_imagem(pasta, "tecido_cor", cor_modulada(CORES["Tecido"], 0.94 + 0.06 * fio), True),
        normal=gravar_imagem(pasta, "tecido_normal", normal_de_altura(relevo_tecido, *passo_tecido), False),
        intensidade_normal=0.5, rugosidade=0.72, brilho_tecido=0.6,
    )
    return {"TPU": textura_tpu, "EVA": textura_eva, "Tecido": textura_tecido}


# ---------------------------------------------------------------------------
# Objetos do Blender
# ---------------------------------------------------------------------------

def criar_material(nome, textura):
    material = bpy.data.materials.new(nome)
    material.use_nodes = True
    nos, ligacoes = material.node_tree.nodes, material.node_tree.links
    bsdf = nos["Principled BSDF"]
    bsdf.inputs["Roughness"].default_value = textura.rugosidade
    bsdf.inputs["Metallic"].default_value = 0.0

    if textura.cor is None:
        bsdf.inputs["Base Color"].default_value = (*cor_hex_linear(CORES[nome]), 1.0)
    else:
        no_cor = nos.new("ShaderNodeTexImage")
        no_cor.image = textura.cor
        ligacoes.new(no_cor.outputs["Color"], bsdf.inputs["Base Color"])

    no_normal = nos.new("ShaderNodeTexImage")
    no_normal.image = textura.normal
    mapa_normal = nos.new("ShaderNodeNormalMap")
    mapa_normal.inputs["Strength"].default_value = textura.intensidade_normal
    ligacoes.new(no_normal.outputs["Color"], mapa_normal.inputs["Color"])
    ligacoes.new(mapa_normal.outputs["Normal"], bsdf.inputs["Normal"])

    if textura.brilho_tecido > 0:
        bsdf.inputs["Sheen Weight"].default_value = textura.brilho_tecido
        bsdf.inputs["Sheen Roughness"].default_value = 0.45
        bsdf.inputs["Sheen Tint"].default_value = (1.0, 1.0, 1.0, 1.0)
    return material


def para_metros(pontos_mm, centro_mm):
    metros = np.array(pontos_mm, dtype=float)
    metros[..., :2] -= centro_mm
    return metros * MM_PARA_METRO


def verificar_solido_fechado(malha):
    if malha.validate(verbose=False):
        raise RuntimeError(f"Malha '{malha.name}' tinha geometria inválida.")
    estrutura = bmesh.new()
    estrutura.from_mesh(malha)
    abertas = sum(1 for aresta in estrutura.edges if not aresta.is_manifold)
    estrutura.free()
    if abertas:
        raise RuntimeError(f"Malha '{malha.name}' não é fechada: {abertas} arestas abertas.")


def criar_objeto_camada(nome, malha_camada, material, centro_mm):
    malha = bpy.data.meshes.new(nome)
    malha.from_pydata(para_metros(malha_camada.vertices, centro_mm).tolist(), [], malha_camada.faces)
    camada_uv = malha.uv_layers.new(name="UVMap")
    camada_uv.data.foreach_set("uv", malha_camada.uv_por_canto.astype(np.float32).ravel())
    malha.materials.append(material)
    malha.shade_smooth()
    verificar_solido_fechado(malha)
    objeto = bpy.data.objects.new(nome, malha)
    bpy.context.scene.collection.objects.link(objeto)
    return objeto


def criar_ancora(nome_camada, posicao_mm, camada_objeto, centro_mm):
    """Vazio filho da camada: acompanha a camada quando a vista explodida a desloca."""
    ancora = bpy.data.objects.new(f"ancora_{nome_camada}", None)
    ancora.empty_display_type = "SPHERE"
    ancora.empty_display_size = 0.003
    ancora.location = para_metros(posicao_mm, centro_mm).tolist()
    ancora.parent = camada_objeto
    bpy.context.scene.collection.objects.link(ancora)
    return ancora


def limpar_cena():
    for objeto in list(bpy.data.objects):
        bpy.data.objects.remove(objeto)


def exportar_glb(caminho):
    caminho.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(caminho),
        export_format="GLB",
        use_selection=False,
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_tangents=False,
        export_materials="EXPORT",
        export_image_format="AUTO",
        export_cameras=False,
        export_lights=False,
        export_animations=False,
        export_extras=False,
    )


def caminho_de_saida(argumentos):
    depois_do_separador = argumentos[argumentos.index("--") + 1:] if "--" in argumentos else []
    if len(depois_do_separador) != 1:
        raise SystemExit("Uso: blender --background --python modelo/palmilha.py -- <saida.glb>")
    return Path(depois_do_separador[0]).resolve()


def principal():
    saida = caminho_de_saida(sys.argv)
    limpar_cena()
    planta = Planta(catmull_rom_fechada(pontos_de_controle()))
    miolo = triangular_miolo(planta)
    alturas = superficies(planta, miolo.vertices)
    triangulos = 0
    with tempfile.TemporaryDirectory() as pasta:
        texturas = criar_texturas(Path(pasta))
        for indice, camada in enumerate(CAMADAS):
            par_alturas = (alturas[indice], alturas[indice + 1])
            textura = texturas[camada.material]
            malha_camada = montar_camada(miolo, par_alturas, camada, textura)
            objeto = criar_objeto_camada(camada.nome, malha_camada, criar_material(camada.material, textura), planta.centro)
            meio_borda = (par_alturas[0] + par_alturas[1])[miolo.borda] / 2
            criar_ancora(camada.nome, ponto_ancora(planta, miolo, meio_borda), objeto, planta.centro)
            triangulos += sum(len(f) - 2 for f in malha_camada.faces)
        exportar_glb(saida)
    tamanho_kb = saida.stat().st_size / 1024
    print(f"palmilha: {saida} ({tamanho_kb:.0f} KB, {triangulos} triângulos)")


if __name__ == "__main__":
    principal()
