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

Acabamento: TPU e EVA usam ladrilhos periódicos (colmeia; espuma com poros).
A cobertura usa uma textura de detalhe NÃO repetida, projetada de cima sobre a
planta, porque furos de ventilação e logotipo não são periódicos; a mesma
textura guarda uma ilha de alta resolução para o logotipo e uma amostra da
linha torcida. Os pespontos da costura são geometria (pequenos sólidos sobre
a cobertura), mapeados nessa amostra.
"""

import math
import sys
import tempfile
from dataclasses import dataclass, field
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
ESPACAMENTO_MALHA_MM = 4.2     # lado aproximado dos triângulos do miolo; mais fino estoura 1,5 MB com os alvos de deformação

CORES = {                      # sRGB, hexadecimal
    "TPU": "#34383D",
    "EVA": "#C8B69A",
    "Tecido": "#ECE7DF",
}
COR_LINHA_COSTURA = "#9A8C7A"  # tom sobre tom, mais escuro que o tecido

# Costura (pespontos de geometria sobre a cobertura).
DISTANCIA_COSTURA_MM = 3.4     # da borda externa da cobertura ao eixo da costura
PASSO_PONTO_MM = 3.6           # de um ponto ao seguinte
COMPRIMENTO_PONTO_MM = 2.7     # parte visível da linha em cada ponto
LARGURA_LINHA_MM = 0.8
ALTURA_LINHA_MM = 0.2          # acima do tecido
AFUNDAMENTO_LINHA_MM = 0.1     # a base do ponto entra no tecido (sem fresta)
TORCOES_POR_PONTO = 6          # cabos da linha torcida ao longo de um ponto
ALTURA_CABO_LINHA_MM = 0.04
CONTRASTE_CABOS_LINHA = 0.18   # o vão entre cabos fica 18% mais escuro
OCLUSAO_BASE_LINHA = 0.3       # a linha escurece onde encosta no tecido
ESPACAMENTO_TRAJETO_COSTURA_MM = 0.25

# Perfuração de ventilação (furos na textura do tecido).
PASSO_FUROS_MM = 5.0
RAIO_FURO_MM = 0.75
TRECHO_FUROS = (0.40, 0.95)    # fração do comprimento: meio do pé e antepé (eixo da área oval)
SEMIEIXO_LARGURA_FUROS = 0.38  # meia largura da área oval, em fração da largura
FOLGA_FUROS_BORDA_MM = 11.0    # nenhum furo mais perto da borda que isso

# Logotipo gravado no calcanhar da cobertura (fonte embutida do Blender).
TEXTO_LOGOTIPO = "Plantea"
LARGURA_LOGOTIPO_MM = 30.0
FRACAO_LOGOTIPO = 0.17         # centro do logotipo, fração do comprimento
PROFUNDIDADE_LOGOTIPO_MM = 0.14
ESPACAMENTO_LETRAS_LOGOTIPO = 1.06  # 1 = o da fonte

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
    fracao_ancora: float       # âncora do rótulo: borda lateral, nesta fração do comprimento


# Âncoras espalhadas ao longo da borda lateral (cerca de 60 mm entre vizinhas),
# para os rótulos da vista explodida não se empilharem.
CAMADAS = (  # de baixo para cima
    Camada("base", "TPU", 3.5, 1.5, 8, 3.0, fracao_ancora=0.32),
    Camada("amortecimento", "EVA", 2.0, 1.0, 6, 2.6, fracao_ancora=0.54),
    Camada("cobertura", "Tecido", 0.5, 0.5, 4, 2.0, fracao_ancora=0.76),
)


@dataclass(frozen=True)
class Uso:
    """Forma da palmilha para um uso; a base do GLB é o dia a dia, os outros viram alvos de deformação."""
    nome: str
    altura_arco_mm: float
    altura_concha_mm: float
    alargamento_antepe: float                                # fração a mais de largura no antepé
    espessuras: dict = field(default_factory=dict)           # nome da camada -> (calcanhar, frente) em mm


USO_DIA_A_DIA = Uso("dia_a_dia", ALTURA_ARCO_MM, ALTURA_CONCHA_MM, 0.0)
# Corrida: arco mais alto, concha mais funda, espuma mais firme (fina) na frente.
USO_CORRIDA = Uso("uso_corrida", 15.0, 16.5, 0.0, {"amortecimento": (2.0, 0.7)})
# Trabalho: antepé mais largo, espuma mais grossa.
USO_TRABALHO = Uso("uso_trabalho", ALTURA_ARCO_MM, ALTURA_CONCHA_MM, 0.12, {"amortecimento": (2.6, 1.7)})
USOS_ALVO = (USO_CORRIDA, USO_TRABALHO)

# Trecho do comprimento (fração) em que o antepé alarga por inteiro.
TRECHO_ALARGAMENTO = (0.45, 0.80)


@dataclass(frozen=True)
class Textura:
    """Imagens e parâmetros do material (o mapeamento UV fica em outro objeto)."""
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

    def _lados_em(self, x):
        return np.interp(x, self.lateral[:, 0], self.lateral[:, 1]), np.interp(x, self.medial[:, 0], self.medial[:, 1])

    def fracao_medial(self, pontos):
        """0 na borda lateral, 1 na borda medial, na mesma posição x."""
        y_lateral, y_medial = self._lados_em(pontos[:, 0])
        largura = np.maximum(y_medial - y_lateral, 1e-6)
        return np.clip((pontos[:, 1] - y_lateral) / largura, 0.0, 1.0)

    def meio_da_largura(self, x):
        y_lateral, y_medial = self._lados_em(x)
        return (y_lateral + y_medial) / 2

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

def relevo(planta, pontos, uso):
    """Altura (mm) da face de baixo da base em cada ponto (x, y), para o uso."""
    u = planta.fracao_comprimento(pontos)
    distancia = planta.distancia_borda(pontos)

    proximidade_concha = np.clip(1.0 - distancia / LARGURA_CONCHA_MM, 0.0, 1.0)
    regiao_calcanhar = 1.0 - suavizar(*FIM_CONCHA, u)
    concha = uso.altura_concha_mm * proximidade_concha ** EXPOENTE_CONCHA * regiao_calcanhar

    trecho_arco = suavizar(*SUBIDA_ARCO, u) * (1.0 - suavizar(*DESCIDA_ARCO, u))
    lado_medial = suavizar(INICIO_LADO_ARCO, 1.0, planta.fracao_medial(pontos)) ** 1.3
    arco = uso.altura_arco_mm * trecho_arco * lado_medial

    aba = ALTURA_BORDA_MM * np.clip(1.0 - distancia / LARGURA_BORDA_MM, 0.0, 1.0) ** 2
    ponta = ALTURA_PONTA_MM * suavizar(INICIO_PONTA, 1.0, u) ** 2
    return maximo_suave(concha, arco, aba) + ponta


def espessura(camada, fracao, uso):
    calcanhar, frente = uso.espessuras.get(camada.nome, (camada.espessura_calcanhar_mm, camada.espessura_frente_mm))
    return calcanhar + (frente - calcanhar) * suavizar(*TRANSICAO_ESPESSURA, fracao)


def superficies(planta, pontos, uso):
    """Alturas das quatro superfícies (fundo da base ... topo da cobertura), para o uso."""
    fracao = planta.fracao_comprimento(pontos)
    atual = relevo(planta, pontos, uso)
    alturas = [atual]
    for camada in CAMADAS:
        atual = atual + espessura(camada, fracao, uso)
        alturas.append(atual)
    return alturas


def alargar_antepe(planta, vertices, uso):
    """Vértices (x, y, z) com o antepé alargado em y, sem mudar o comprimento nem a altura."""
    alargados = vertices.copy()
    fator = 1.0 + uso.alargamento_antepe * suavizar(*TRECHO_ALARGAMENTO, planta.fracao_comprimento(vertices))
    alargados[:, 1] *= fator
    return alargados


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
class Solido:
    """Geometria fechada de uma camada, antes do mapeamento UV."""
    vertices: np.ndarray       # (V, 3) mm
    faces: list                # tuplas de índices: faces de cima, faces de baixo, faces da parede
    faces_de_cima: int         # as faces de baixo vêm logo depois, na mesma quantidade
    parede_por_canto: np.ndarray  # (cantos da parede, 2) mm: posição ao longo da borda e altura sobre o perfil


@dataclass(frozen=True)
class MalhaCamada:
    vertices: np.ndarray       # (V, 3) mm
    faces: list                # tuplas de índices
    uv_por_canto: np.ndarray   # (cantos, 2), na mesma ordem dos cantos das faces


def juntar_malhas(primeira, segunda):
    deslocamento = len(primeira.vertices)
    faces = primeira.faces + [tuple(i + deslocamento for i in face) for face in segunda.faces]
    return MalhaCamada(
        np.vstack((primeira.vertices, segunda.vertices)),
        faces,
        np.vstack((primeira.uv_por_canto, segunda.uv_por_canto)),
    )


def montar_camada(miolo, alturas, camada):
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

    faces = [tuple(int(i) for i in tri) for tri in miolo.triangulos]
    faces += [tuple(int(total + i) for i in tri[::-1]) for tri in miolo.triangulos]

    passos = np.linalg.norm(np.diff(np.vstack((pontos_borda, pontos_borda[:1])), axis=0), axis=1)
    arco = np.concatenate(([0.0], np.cumsum(passos)))
    altura_no_perfil = z_cima[borda][None, :] - descida_na_parede(vertices, indice_anel, segmentos, n)
    parede = []
    for k in range(segmentos):
        for i in range(n):
            seguinte = (i + 1) % n
            # (anel, ponto da borda, posição no arco); i + 1 no arco evita o salto na emenda.
            cantos = ((k, i, i), (k + 1, i, i), (k + 1, seguinte, i + 1), (k, seguinte, i + 1))
            faces.append(tuple(indice_anel(kk, ii) for kk, ii, _ in cantos))
            parede.extend((arco[posicao], altura_no_perfil[kk, ii]) for kk, ii, posicao in cantos)
    return Solido(vertices, faces, len(miolo.triangulos), np.array(parede, dtype=float))


def descida_na_parede(vertices, indice_anel, segmentos, n):
    """Distância (mm) percorrida sobre o perfil da parede, do anel de cima até cada anel.

    Medir a coordenada v da parede por essa distância, e não pela altura, evita
    esticar a textura nas curvas de cima e de baixo, onde a altura quase não muda.
    """
    aneis = np.array([[vertices[indice_anel(k, i)] for i in range(n)] for k in range(segmentos + 1)])
    passos = np.linalg.norm(np.diff(aneis, axis=0), axis=2)
    return np.vstack((np.zeros((1, n)), np.cumsum(passos, axis=0)))


def ponto_ancora(planta, miolo, meio_borda, fracao_comprimento):
    """Ponto da borda lateral, no meio da altura da camada, na fração do comprimento pedida."""
    pontos = miolo.vertices[miolo.borda]
    lateral = np.where(miolo.normais_borda[:, 1] < -0.5)[0]
    alvo_x = planta.x_min + fracao_comprimento * planta.comprimento
    i = lateral[np.argmin(np.abs(pontos[lateral, 0] - alvo_x))]
    xy = pontos[i] + miolo.normais_borda[i] * RAIO_BORDA_MM
    return np.array((xy[0], xy[1], meio_borda[i]))


# ---------------------------------------------------------------------------
# Acabamento por material: mapeamento UV (e, na cobertura, a costura)
# ---------------------------------------------------------------------------

def cantos_das_faces(faces):
    return np.array([i for face in faces for i in face], dtype=int)


class AcabamentoLadrilhado:
    """Ladrilho periódico: projeção de cima nas faces de cima e de baixo; na parede,
    posição ao longo da borda e altura sobre o perfil."""

    def __init__(self, textura, periodo_u_mm, periodo_v_mm):
        self.textura = textura
        self.periodo = np.array((periodo_u_mm, periodo_v_mm))

    def malha(self, solido):
        planas = solido.faces[:2 * solido.faces_de_cima]
        planar = solido.vertices[cantos_das_faces(planas), :2] / self.periodo
        parede = solido.parede_por_canto / self.periodo
        return MalhaCamada(solido.vertices, solido.faces, np.vstack((planar, parede)))


class AcabamentoCobertura:
    """Projeção de cima na textura de detalhe da cobertura, mais os pontos da costura.

    As faces de cima que cabem inteiras na ilha do logotipo usam a região de alta
    resolução; as demais, a região da planta. As duas mostram o mesmo desenho em mm,
    então a emenda entre elas só muda a nitidez.
    """

    def __init__(self, textura, regioes, planta, miolo):
        self.textura = textura
        self.regioes = regioes
        self.planta = planta
        self.miolo = miolo

    def malha(self, solido):
        cantos = cantos_das_faces(solido.faces)
        uv = self.regioes.planta.uv(solido.vertices[cantos])
        inicio = 0
        for face in solido.faces[:solido.faces_de_cima]:
            pontos = solido.vertices[list(face)]
            if self.regioes.logotipo.cobre(pontos):
                uv[inicio:inicio + len(face)] = self.regioes.logotipo.uv(pontos)
            inicio += len(face)
        topo = solido.vertices[:len(self.miolo.vertices), 2]
        costura = montar_costura(self.planta, SuperficieTriangulada(self.miolo, topo), self.regioes.linha)
        return juntar_malhas(MalhaCamada(solido.vertices, solido.faces, uv), costura)


# ---------------------------------------------------------------------------
# Costura: pontos de linha como pequenos sólidos sobre a cobertura
# ---------------------------------------------------------------------------

class SuperficieTriangulada:
    """Altura (mm) de uma face de cima, interpolada nos mesmos triângulos da malha."""

    VIZINHOS_PROCURADOS = 12

    def __init__(self, miolo, z):
        self.vertices, self.triangulos, self.z = miolo.vertices, miolo.triangulos, z
        centros = self.vertices[self.triangulos].mean(axis=1)
        self.arvore = kdtree.KDTree(len(centros))
        for indice, (x, y) in enumerate(centros):
            self.arvore.insert((x, y, 0.0), indice)
        self.arvore.balance()

    def altura(self, ponto):
        for _, indice, _ in self.arvore.find_n((ponto[0], ponto[1], 0.0), self.VIZINHOS_PROCURADOS):
            a, b, c = self.vertices[self.triangulos[indice]]
            l1, l2 = np.linalg.solve(np.column_stack((b - a, c - a)), np.asarray(ponto) - a)
            pesos = np.array((1.0 - l1 - l2, l1, l2))
            if pesos.min() >= -1e-9:
                return float(pesos @ self.z[self.triangulos[indice]])
        raise RuntimeError(f"Ponto {tuple(ponto)} fora da face de cima.")


class Trajeto:
    """Polilinha fechada percorrida pelo comprimento de arco, com uma direção por ponto."""

    def __init__(self, pontos, direcoes):
        self.pontos = np.vstack((pontos, pontos[:1]))
        self.direcoes = np.vstack((direcoes, direcoes[:1]))
        passos = np.linalg.norm(np.diff(self.pontos, axis=0), axis=1)
        self.acumulado = np.concatenate(([0.0], np.cumsum(passos)))

    @property
    def comprimento(self):
        return self.acumulado[-1]

    def em(self, posicao_mm):
        """Ponto (mm) e direção unitária na posição pedida (dá a volta no fim)."""
        s = posicao_mm % self.comprimento
        ponto = np.array([np.interp(s, self.acumulado, self.pontos[:, k]) for k in (0, 1)])
        direcao = np.array([np.interp(s, self.acumulado, self.direcoes[:, k]) for k in (0, 1)])
        return ponto, direcao / np.linalg.norm(direcao)


# Seção de um ponto, da base do lado de fora à do lado de dentro passando pelo topo:
# (posição na largura de -1 a 1, altura de 0 a 1); altura None = base afundada no tecido.
SECAO_PONTO = ((-1.0, None), (-0.55, 0.84), (0.0, 1.0), (0.55, 0.84), (1.0, None))
# Anéis ao longo do ponto: (fração do comprimento, escala da largura, escala da altura).
# As pontas se estreitam e descem, como a linha entrando no furo da agulha.
ANEIS_PONTO = ((0.0, 0.45, 0.25), (0.2, 1.0, 1.0), (0.8, 1.0, 1.0), (1.0, 0.45, 0.25))


def secao_ponto_mm():
    """Pontos (largura, altura) da seção em mm; a base afundada fica abaixo de zero."""
    return np.array([
        (largura * LARGURA_LINHA_MM / 2, -AFUNDAMENTO_LINHA_MM if altura is None else altura * ALTURA_LINHA_MM)
        for largura, altura in SECAO_PONTO
    ])


def contorno_da_secao_mm():
    """Distância (mm) de cada ponto da seção ao primeiro, por fora da linha (a volta da amostra)."""
    passos = np.linalg.norm(np.diff(secao_ponto_mm(), axis=0), axis=1)
    return np.concatenate(([0.0], np.cumsum(passos)))


def topologia_ponto():
    """Faces de um ponto (índices locais) e, por canto, a posição (mm) na amostra da linha.

    Ordem dos cantos: vista de trás (de quem anda pela costura), a seção vai no
    sentido anti-horário, então as faces assim montadas apontam para fora.
    """
    lados, aneis = len(SECAO_PONTO), len(ANEIS_PONTO)
    volta = contorno_da_secao_mm()

    def canto(anel, k):
        return anel * lados + k, (ANEIS_PONTO[anel][0] * COMPRIMENTO_PONTO_MM, volta[k])

    faces, amostra = [], []
    for anel in range(aneis - 1):
        for k in range(lados):
            seguinte = (k + 1) % lados
            cantos = [canto(anel, k), canto(anel + 1, k), canto(anel + 1, seguinte), canto(anel, seguinte)]
            faces.append(tuple(indice for indice, _ in cantos))
            amostra.extend(posicao for _, posicao in cantos)
    for anel, ordem in ((0, range(lados)), (aneis - 1, reversed(range(lados)))):
        cantos = [canto(anel, k) for k in ordem]
        faces.append(tuple(indice for indice, _ in cantos))
        amostra.extend(posicao for _, posicao in cantos)
    return faces, np.array(amostra)


def vertices_ponto(trajeto, superficie, inicio_mm):
    """Vértices (mm) de um ponto que começa nessa posição do trajeto, assentados no tecido."""
    secao = secao_ponto_mm()
    vertices = []
    for fracao, escala_largura, escala_altura in ANEIS_PONTO:
        centro, para_dentro = trajeto.em(inicio_mm + fracao * COMPRIMENTO_PONTO_MM)
        for largura, altura in secao:
            xy = centro + para_dentro * largura * escala_largura
            acima = altura if altura < 0 else altura * escala_altura
            vertices.append((xy[0], xy[1], superficie.altura(xy) + acima))
    return vertices


def montar_costura(planta, superficie, regiao_linha):
    """Pespontos a DISTANCIA_COSTURA_MM da borda, em volta de toda a cobertura."""
    contorno = reamostrar_fechada(planta.contorno, ESPACAMENTO_TRAJETO_COSTURA_MM)
    para_dentro = -normais_externas(contorno)
    trajeto = Trajeto(contorno + para_dentro * DISTANCIA_COSTURA_MM, para_dentro)
    quantidade = round(trajeto.comprimento / PASSO_PONTO_MM)
    passo = trajeto.comprimento / quantidade          # fecha a volta sem um ponto torto
    faces_ponto, amostra_ponto = topologia_ponto()
    uv_ponto = regiao_linha.uv(amostra_ponto)
    vertices, faces = [], []
    for indice in range(quantidade):
        inicio = (indice + 0.5) * passo - COMPRIMENTO_PONTO_MM / 2
        deslocamento = len(vertices)
        vertices.extend(vertices_ponto(trajeto, superficie, inicio))
        faces.extend(tuple(i + deslocamento for i in face) for face in faces_ponto)
    return MalhaCamada(np.array(vertices), faces, np.tile(uv_ponto, (quantidade, 1)))


# ---------------------------------------------------------------------------
# Texturas: geradas aqui, gravadas em PNG ou JPEG e embutidas no GLB
# ---------------------------------------------------------------------------

SUPERAMOSTRAGEM = 2            # amostras por pixel em cada eixo (antisserrilhado)
QUALIDADE_JPEG = 90


def normal_de_altura(altura_mm, passo_x_mm, passo_y_mm):
    """Mapa de normal em espaço tangente (+X = u, +Y = v) a partir de um relevo.

    As diferenças dão a volta nas bordas: exato num ladrilho periódico; numa região
    não periódica, a borda errada cai na margem que nenhuma face usa.
    """
    dx = (np.roll(altura_mm, -1, axis=1) - np.roll(altura_mm, 1, axis=1)) / (2 * passo_x_mm)
    dy = (np.roll(altura_mm, -1, axis=0) - np.roll(altura_mm, 1, axis=0)) / (2 * passo_y_mm)
    normal = np.dstack((-dx, -dy, np.ones_like(dx)))
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    return normal * 0.5 + 0.5


def reduzir(imagem, fator):
    """Média de blocos fator x fator (de amostras para pixels)."""
    altura, largura = imagem.shape[0] // fator, imagem.shape[1] // fator
    blocos = imagem.reshape(altura, fator, largura, fator, *imagem.shape[2:])
    return blocos.mean(axis=(1, 3))


def normal_em_pixels(altura_mm, passo_amostra_mm):
    """Normal calculada nas amostras e reduzida a pixels (preserva o relevo fino)."""
    normal = reduzir(normal_de_altura(altura_mm, passo_amostra_mm, passo_amostra_mm) * 2 - 1, SUPERAMOSTRAGEM)
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    return normal * 0.5 + 0.5


def desfocar(imagem, sigma_px):
    """Desfoque gaussiano pela FFT (as bordas dão a volta, por isso só onde há margem)."""
    fy = np.fft.fftfreq(imagem.shape[0])[:, None]
    fx = np.fft.fftfreq(imagem.shape[1])[None, :]
    filtro = np.exp(-2.0 * (math.pi * sigma_px) ** 2 * (fx ** 2 + fy ** 2))
    return np.real(np.fft.ifft2(np.fft.fft2(imagem) * filtro))


def grade_ladrilho(largura_px, altura_px, largura_mm, altura_mm):
    x = (np.arange(largura_px) + 0.5) / largura_px * largura_mm
    y = (np.arange(altura_px) + 0.5) / altura_px * altura_mm
    return np.meshgrid(x, y)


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


def cor_modulada(cor_hex, fator):
    """Cor do parâmetro (linear) multiplicada por um fator por pixel."""
    return cor_hex_linear(cor_hex)[None, None, :] * np.asarray(fator)[..., None]


def gravar_imagem(pasta, nome, rgb, espaco_de_cor, formato):
    """Cria a imagem no Blender, grava no formato pedido ("PNG" ou "JPEG") e a embute no .blend.

    O exportador de glTF (formato de imagem AUTO) copia os bytes embutidos como estão:
    JPEG vale para o que tem ruído (o PNG cresceria demais), PNG para o que é liso.
    """
    altura_px, largura_px, _ = rgb.shape
    imagem = bpy.data.images.new(nome, largura_px, altura_px, alpha=False)
    imagem.colorspace_settings.name = espaco_de_cor
    rgba = np.concatenate((np.clip(rgb, 0.0, 1.0), np.ones((altura_px, largura_px, 1))), axis=2)
    imagem.pixels.foreach_set(rgba.astype(np.float32).ravel())
    extensao = {"PNG": "png", "JPEG": "jpg"}[formato]
    imagem.filepath_raw = str(pasta / f"{nome}.{extensao}")
    imagem.file_format = formato
    imagem.save(quality=QUALIDADE_JPEG)
    imagem.pack()
    return imagem


def gravar_cor(pasta, nome, cor_linear, formato):
    return gravar_imagem(pasta, nome, linear_para_srgb(cor_linear), "sRGB", formato)


def gravar_normal(pasta, nome, normal, formato):
    return gravar_imagem(pasta, nome, normal, "Non-Color", formato)


# --- TPU: colmeia impressa -------------------------------------------------

# Largura da rampa entre o topo da parede e o fundo do alvéolo. Rampa curta e funda
# vira um espelho estreito: com luz de lado, cada parede virada para a luz acende
# como um risco claro.
RAMPA_PAREDE_COLMEIA_MM = 1.1
PASSO_COLMEIA_MM = 7.0
PAREDE_COLMEIA_MM = 1.3
PROFUNDIDADE_COLMEIA_MM = 0.4
# O fundo do alvéolo é uma cuba rasa: a luz varia do pé da parede ao centro.
CONCAVIDADE_ALVEOLO_MM = 0.1
# Escurecimento junto ao pé da parede (oclusão), no mapa de cor.
OCLUSAO_ALVEOLO = 0.45
ALCANCE_OCLUSAO_MM = 0.6


@dataclass(frozen=True)
class CampoColmeia:
    distancia_parede: np.ndarray   # mm, do ponto ao eixo da parede mais próxima
    distancia_centro: np.ndarray   # mm, do ponto ao centro do alvéolo
    passo_px: tuple                # mm por pixel em x e y


def campo_colmeia(largura_px, altura_px):
    """Distâncias da trama hexagonal num ladrilho periódico (largura = passo, altura = passo·√3)."""
    passo = PASSO_COLMEIA_MM
    altura_ladrilho = passo * math.sqrt(3)
    x, y = grade_ladrilho(largura_px, altura_px, passo, altura_ladrilho)
    centros = ((0, 0), (passo, 0), (0, altura_ladrilho), (passo, altura_ladrilho), (passo / 2, altura_ladrilho / 2))
    direcoes = ((1.0, 0.0), (0.5, math.sqrt(3) / 2), (-0.5, math.sqrt(3) / 2))
    menor_distancia = np.full(x.shape, np.inf)
    distancia_parede = np.zeros(x.shape)
    for cx, cy in centros:
        dx, dy = x - cx, y - cy
        distancia = np.hypot(dx, dy)
        mais_perto = distancia < menor_distancia
        projecao = np.max([np.abs(dx * ux + dy * uy) for ux, uy in direcoes], axis=0)
        distancia_parede = np.where(mais_perto, passo / 2 - projecao, distancia_parede)
        menor_distancia = np.minimum(distancia, menor_distancia)
    return CampoColmeia(distancia_parede, menor_distancia, (passo / largura_px, altura_ladrilho / altura_px))


def textura_colmeia(pasta):
    campo = campo_colmeia(largura_px=512, altura_px=1024)
    inicio_rampa = PAREDE_COLMEIA_MM / 2
    fator_parede = 1.0 - suavizar(inicio_rampa, inicio_rampa + RAMPA_PAREDE_COLMEIA_MM, campo.distancia_parede)
    no_fundo = 1.0 - fator_parede
    raio_interno = PASSO_COLMEIA_MM / 2
    cuba = CONCAVIDADE_ALVEOLO_MM * (1.0 - np.clip(campo.distancia_centro / raio_interno, 0.0, 1.0) ** 2)
    relevo_mm = PROFUNDIDADE_COLMEIA_MM * fator_parede - no_fundo * cuba

    alem_da_rampa = np.maximum(campo.distancia_parede - inicio_rampa - RAMPA_PAREDE_COLMEIA_MM, 0.0)
    oclusao = 1.0 - OCLUSAO_ALVEOLO * no_fundo * np.exp(-alem_da_rampa / ALCANCE_OCLUSAO_MM)
    brilho = (0.72 + 0.28 * fator_parede) * oclusao
    textura = Textura(
        cor=gravar_cor(pasta, "tpu_cor", cor_modulada(CORES["TPU"], brilho), "JPEG"),
        normal=gravar_normal(pasta, "tpu_normal", normal_de_altura(relevo_mm, *campo.passo_px), "PNG"),
        intensidade_normal=0.8, rugosidade=0.58,
    )
    return AcabamentoLadrilhado(textura, PASSO_COLMEIA_MM, PASSO_COLMEIA_MM * math.sqrt(3))


# --- EVA: espuma com poros ---------------------------------------------------

LADO_EVA_MM = 16.0
TAMANHO_EVA_PX = 512
CELULA_POROS_MM = 0.75         # um poro sorteado por célula (algumas ficam vazias)
CELULAS_SEM_PORO = 0.4
RAIO_MEDIANO_PORO_MM = 0.11
RAIO_PORO_MM = (0.05, 0.34)
PROFUNDIDADE_POR_RAIO = 0.6
ESCURECIMENTO_PORO = 0.3


def poros_periodicos(semente):
    """Fundo (0..1) e profundidade (mm) dos poros num ladrilho periódico da espuma."""
    passo = LADO_EVA_MM / TAMANHO_EVA_PX
    gerador = np.random.default_rng(semente)
    fundo = np.zeros((TAMANHO_EVA_PX, TAMANHO_EVA_PX))
    profundidade = np.zeros_like(fundo)
    celulas = int(LADO_EVA_MM / CELULA_POROS_MM)
    tamanho_celula = LADO_EVA_MM / celulas
    for i in range(celulas):
        for j in range(celulas):
            if gerador.random() < CELULAS_SEM_PORO:
                continue
            centro = (np.array((i, j)) + gerador.random(2)) * tamanho_celula
            raio = float(np.clip(gerador.lognormal(math.log(RAIO_MEDIANO_PORO_MM), 0.4), *RAIO_PORO_MM))
            alcance = int(raio / passo) + 2
            colunas = np.arange(int(centro[0] / passo) - alcance, int(centro[0] / passo) + alcance + 1)
            linhas = np.arange(int(centro[1] / passo) - alcance, int(centro[1] / passo) + alcance + 1)
            xs, ys = np.meshgrid((colunas + 0.5) * passo, (linhas + 0.5) * passo)
            perfil = np.clip(1.0 - (np.hypot(xs - centro[0], ys - centro[1]) / raio) ** 2, 0.0, 1.0)
            janela = np.ix_(linhas % TAMANHO_EVA_PX, colunas % TAMANHO_EVA_PX)
            fundo[janela] = np.maximum(fundo[janela], perfil)
            profundidade[janela] = np.maximum(profundidade[janela], PROFUNDIDADE_POR_RAIO * raio * perfil)
    return fundo, profundidade


def textura_eva(pasta):
    passo = LADO_EVA_MM / TAMANHO_EVA_PX
    fundo_poro, profundidade_poro = poros_periodicos(semente=7)
    relevo_mm = 0.02 * ruido_periodico(TAMANHO_EVA_PX, semente=42, expoente=1.2) - profundidade_poro
    mancha = 1.0 + 0.03 * ruido_periodico(TAMANHO_EVA_PX, semente=3, expoente=1.6)
    brilho = mancha * (1.0 - ESCURECIMENTO_PORO * fundo_poro)
    textura = Textura(
        cor=gravar_cor(pasta, "eva_cor", cor_modulada(CORES["EVA"], brilho), "JPEG"),
        normal=gravar_normal(pasta, "eva_normal", normal_de_altura(relevo_mm, passo, passo), "JPEG"),
        intensidade_normal=0.7, rugosidade=0.88,
    )
    return AcabamentoLadrilhado(textura, LADO_EVA_MM, LADO_EVA_MM)


# --- Tecido: textura de detalhe da cobertura -------------------------------

TAMANHO_TEXTURA_TECIDO_PX = 2048
MM_POR_PX_PLANTA = 0.1375      # 16 px por fio de 2,2 mm
ALTURA_REGIAO_PLANTA_PX = 768  # 105,6 mm: cobre a largura da palmilha com folga
LARGURA_ILHA_LOGOTIPO_MM = 52.0
ALTURA_REGIAO_LOGOTIPO_PX = 864
LINHA_REGIAO_LOGOTIPO_PX = 800
LINHA_REGIAO_LINHA_PX = 1720
LARGURA_REGIAO_LINHA_PX = 512
MARGEM_ILHA_PX = 6             # a ilha usa só faces a essa folga da borda da região

PASSO_FIO_MM = 2.2
ALTURA_FIO_MM = 0.15
# Quanto o fio afunda ao passar por baixo do outro (0 = grade plana, 1 = afunda tudo).
# O sobe-e-desce forma um xadrez que, de longe, se lê como riscas diagonais;
# ondulação baixa mantém a trama visível de perto sem as riscas.
ONDULACAO_FIO = 0.15
PROFUNDIDADE_FURO_MM = 0.5     # atravessa a cobertura
SUAVIDADE_FURO_MM = 0.08
PROFUNDIDADE_SULCO_COSTURA_MM = 0.06
LARGURA_SULCO_COSTURA_MM = 0.7
DESFOQUE_LOGOTIPO_MM = 0.06
ACHATAMENTO_TRAMA_LOGOTIPO = 0.7  # a prensa quente achata a trama dentro das letras
SOMBRA_FUNDO_FURO = 0.35       # a EVA vista pelo furo, na sombra
CONTRASTE_TRAMA = 0.12         # o vão entre fios fica 12% mais escuro
ESCURECIMENTO_LOGOTIPO = 0.16
ESCURECIMENTO_SULCO = 0.08


@dataclass(frozen=True)
class RegiaoTextura:
    """Retângulo da textura de detalhe que mostra, sem distorção, um retângulo de um plano em mm."""
    origem_mm: tuple
    mm_por_px: float
    coluna_px: int
    linha_px: int
    largura_px: int
    altura_px: int

    def uv(self, pontos_mm):
        pixel = (np.asarray(pontos_mm)[:, :2] - self.origem_mm) / self.mm_por_px
        return (pixel + (self.coluna_px, self.linha_px)) / TAMANHO_TEXTURA_TECIDO_PX

    def cobre(self, pontos_mm):
        pixel = (np.asarray(pontos_mm)[:, :2] - self.origem_mm) / self.mm_por_px
        limite = np.array((self.largura_px, self.altura_px)) - MARGEM_ILHA_PX
        return bool(np.all(pixel >= MARGEM_ILHA_PX) and np.all(pixel <= limite))

    def grade(self):
        """Coordenadas (mm) das amostras: SUPERAMOSTRAGEM por pixel em cada eixo."""
        passo = self.mm_por_px / SUPERAMOSTRAGEM
        x = self.origem_mm[0] + (np.arange(self.largura_px * SUPERAMOSTRAGEM) + 0.5) * passo
        y = self.origem_mm[1] + (np.arange(self.altura_px * SUPERAMOSTRAGEM) + 0.5) * passo
        return np.meshgrid(x, y)


@dataclass(frozen=True)
class RegioesTecido:
    planta: RegiaoTextura      # a palmilha inteira vista de cima
    logotipo: RegiaoTextura    # ilha de alta resolução em volta do logotipo
    linha: RegiaoTextura       # amostra da linha da costura (comprimento do ponto x volta da seção)


def centro_logotipo(planta):
    x = planta.x_min + FRACAO_LOGOTIPO * planta.comprimento
    return np.array((x, float(planta.meio_da_largura(np.array([x]))[0])))


def regioes_tecido(planta):
    largura_planta_mm = TAMANHO_TEXTURA_TECIDO_PX * MM_POR_PX_PLANTA
    altura_planta_mm = ALTURA_REGIAO_PLANTA_PX * MM_POR_PX_PLANTA
    regiao_planta = RegiaoTextura(
        tuple(planta.centro - (largura_planta_mm / 2, altura_planta_mm / 2)), MM_POR_PX_PLANTA,
        0, 0, TAMANHO_TEXTURA_TECIDO_PX, ALTURA_REGIAO_PLANTA_PX,
    )
    mm_por_px_logotipo = LARGURA_ILHA_LOGOTIPO_MM / TAMANHO_TEXTURA_TECIDO_PX
    meia_ilha = np.array((LARGURA_ILHA_LOGOTIPO_MM, ALTURA_REGIAO_LOGOTIPO_PX * mm_por_px_logotipo)) / 2
    regiao_logotipo = RegiaoTextura(
        tuple(centro_logotipo(planta) - meia_ilha), mm_por_px_logotipo,
        0, LINHA_REGIAO_LOGOTIPO_PX, TAMANHO_TEXTURA_TECIDO_PX, ALTURA_REGIAO_LOGOTIPO_PX,
    )
    mm_por_px_linha = COMPRIMENTO_PONTO_MM / LARGURA_REGIAO_LINHA_PX
    regiao_linha = RegiaoTextura(
        (0.0, 0.0), mm_por_px_linha, 0, LINHA_REGIAO_LINHA_PX,
        LARGURA_REGIAO_LINHA_PX, math.ceil(contorno_da_secao_mm()[-1] / mm_por_px_linha),
    )
    return RegioesTecido(regiao_planta, regiao_logotipo, regiao_linha)


def triangulos_logotipo(planta):
    """Triângulos (T, 3, 2) em mm do texto do logotipo, na fonte embutida do Blender.

    O texto corre ao longo do comprimento (para a ponta) com o topo das letras para o
    lado medial: lê-se de cima com a ponta à direita, e de lado pelo lado lateral.
    """
    curva = bpy.data.curves.new("logotipo", "FONT")
    curva.body = TEXTO_LOGOTIPO
    curva.align_x, curva.align_y = "CENTER", "CENTER"
    curva.space_character = ESPACAMENTO_LETRAS_LOGOTIPO
    objeto = bpy.data.objects.new("logotipo", curva)
    bpy.context.scene.collection.objects.link(objeto)
    avaliado = objeto.evaluated_get(bpy.context.evaluated_depsgraph_get())
    malha = avaliado.to_mesh()
    malha.calc_loop_triangles()
    vertices = np.array([v.co[:2] for v in malha.vertices])
    triangulos = vertices[np.array([t.vertices[:] for t in malha.loop_triangles])]
    avaliado.to_mesh_clear()
    bpy.data.objects.remove(objeto)
    bpy.data.curves.remove(curva)

    minimo, maximo = vertices.min(axis=0), vertices.max(axis=0)
    escala = LARGURA_LOGOTIPO_MM / (maximo[0] - minimo[0])
    return (triangulos - (minimo + maximo) / 2) * escala + centro_logotipo(planta)


def mascara_triangulos(triangulos, x, y):
    """1 nas amostras (grade regular) dentro de algum triângulo, 0 fora."""
    eixo_x, eixo_y = x[0], y[:, 0]
    mascara = np.zeros(x.shape)
    for a, b, c in triangulos:
        minimo, maximo = np.minimum.reduce((a, b, c)), np.maximum.reduce((a, b, c))
        colunas = slice(np.searchsorted(eixo_x, minimo[0]), np.searchsorted(eixo_x, maximo[0]))
        linhas = slice(np.searchsorted(eixo_y, minimo[1]), np.searchsorted(eixo_y, maximo[1]))
        px, py = x[linhas, colunas], y[linhas, colunas]
        lados = [(q[0] - p[0]) * (py - p[1]) - (q[1] - p[1]) * (px - p[0]) for p, q in ((a, b), (b, c), (c, a))]
        dentro = (np.minimum.reduce(lados) >= 0) | (np.maximum.reduce(lados) <= 0)
        mascara[linhas, colunas] = np.maximum(mascara[linhas, colunas], dentro)
    return mascara


def fator_trama(x, y):
    """Trama de tecido (um por cima, um por baixo) em (x, y) mm: 0 no vão, 1 no topo do fio."""
    u, v = x / PASSO_FIO_MM, y / PASSO_FIO_MM

    def secao_fio(fracao):
        return np.sqrt(np.clip(np.sin(math.pi * fracao), 0.0, 1.0))

    def ondulacao(fase):
        return 1.0 - ONDULACAO_FIO + ONDULACAO_FIO * np.cos(math.pi * fase)

    urdume = secao_fio(u % 1) * ondulacao(v + np.floor(u))
    trama = secao_fio(v % 1) * ondulacao(u + np.floor(v) + 1)
    return np.maximum(urdume, trama)


def furos_permitidos(planta, centros):
    """Furos numa área oval do meio do pé ao antepé, longe da borda (sem corte reto)."""
    inicio, fim = TRECHO_FUROS
    ao_longo = (planta.fracao_comprimento(centros) - (inicio + fim) / 2) / ((fim - inicio) / 2)
    na_largura = (planta.fracao_medial(centros) - 0.5) / SEMIEIXO_LARGURA_FUROS
    na_area = ao_longo ** 2 + na_largura ** 2 <= 1.0
    return na_area & planta.contem(centros) & (planta.distancia_borda(centros) >= FOLGA_FUROS_BORDA_MM)


def centro_furo_mais_proximo(x, y):
    """Centro (mm) do furo mais próximo de cada amostra, na grade hexagonal dos furos.

    A grade hexagonal é a união de duas sub-redes retangulares, a segunda deslocada
    meio passo nos dois eixos; basta arredondar em cada uma e ficar com o mais perto.
    """
    linha_dupla = PASSO_FUROS_MM * math.sqrt(3)
    (ax, ay), (bx, by) = (
        ((np.round(x / PASSO_FUROS_MM - meio) + meio) * PASSO_FUROS_MM,
         (np.round(y / linha_dupla - meio) + meio) * linha_dupla)
        for meio in (0.0, 0.5)
    )
    usa_segunda = np.hypot(x - bx, y - by) < np.hypot(x - ax, y - ay)
    return np.where(usa_segunda, bx, ax), np.where(usa_segunda, by, ay)


def mascara_furos(planta, x, y):
    """1 dentro dos furos de ventilação, 0 fora, com borda suave."""
    cx, cy = centro_furo_mais_proximo(x, y)
    centros, indice = np.unique(np.column_stack((cx.ravel(), cy.ravel())), axis=0, return_inverse=True)
    permitido = furos_permitidos(planta, centros)[indice.ravel()].reshape(x.shape)
    distancia = np.hypot(x - cx, y - cy)
    borda = 1.0 - suavizar(RAIO_FURO_MM - SUAVIDADE_FURO_MM, RAIO_FURO_MM + SUAVIDADE_FURO_MM, distancia)
    return borda * permitido


def amostras_tecido(planta, regiao, glifos):
    """Relevo (mm) e cor (linear) da cobertura nas amostras da região."""
    x, y = regiao.grade()
    passo = regiao.mm_por_px / SUPERAMOSTRAGEM
    distancia = planta.distancia_borda(np.column_stack((x.ravel(), y.ravel()))).reshape(x.shape)
    trama = fator_trama(x, y)
    logotipo = np.clip(desfocar(mascara_triangulos(glifos, x, y), DESFOQUE_LOGOTIPO_MM / passo), 0.0, 1.0)
    furo = mascara_furos(planta, x, y)
    sulco = np.exp(-((distancia - DISTANCIA_COSTURA_MM) / LARGURA_SULCO_COSTURA_MM) ** 2)

    relevo_mm = (ALTURA_FIO_MM * trama * (1.0 - ACHATAMENTO_TRAMA_LOGOTIPO * logotipo)
                 - PROFUNDIDADE_LOGOTIPO_MM * logotipo
                 - PROFUNDIDADE_SULCO_COSTURA_MM * sulco)
    relevo_mm = relevo_mm * (1.0 - furo) - PROFUNDIDADE_FURO_MM * furo
    brilho = ((1.0 - CONTRASTE_TRAMA * (1.0 - trama))
              * (1.0 - ESCURECIMENTO_LOGOTIPO * logotipo)
              * (1.0 - ESCURECIMENTO_SULCO * sulco))
    tecido = cor_modulada(CORES["Tecido"], brilho)
    fundo_furo = cor_hex_linear(CORES["EVA"]) * SOMBRA_FUNDO_FURO
    cor = tecido * (1.0 - furo[..., None]) + fundo_furo * furo[..., None]
    return relevo_mm, cor


def amostras_linha(regiao):
    """Relevo (mm) e cor (linear) da linha torcida: cabos em diagonal, mais escura nas bases."""
    x, y = regiao.grade()
    periodo = COMPRIMENTO_PONTO_MM / TORCOES_POR_PONTO
    cabo = np.sqrt(np.clip(np.sin(math.pi * (((x + y) / periodo) % 1)), 0.0, 1.0))
    volta = np.clip(y / contorno_da_secao_mm()[-1], 0.0, 1.0)
    oclusao_base = 1.0 - OCLUSAO_BASE_LINHA * (1.0 - np.sin(math.pi * volta))
    brilho = (1.0 - CONTRASTE_CABOS_LINHA * (1.0 - cabo)) * oclusao_base
    return ALTURA_CABO_LINHA_MM * cabo, cor_modulada(COR_LINHA_COSTURA, brilho)


def textura_tecido(pasta, planta, glifos):
    regioes = regioes_tecido(planta)
    tamanho = TAMANHO_TEXTURA_TECIDO_PX
    cor = np.broadcast_to(cor_hex_linear(CORES["Tecido"]), (tamanho, tamanho, 3)).copy()
    normal = np.broadcast_to((0.5, 0.5, 1.0), (tamanho, tamanho, 3)).copy()
    amostras = (
        (regioes.planta, amostras_tecido(planta, regioes.planta, glifos)),
        (regioes.logotipo, amostras_tecido(planta, regioes.logotipo, glifos)),
        (regioes.linha, amostras_linha(regioes.linha)),
    )
    for regiao, (relevo_mm, cor_amostras) in amostras:
        janela = (slice(regiao.linha_px, regiao.linha_px + regiao.altura_px),
                  slice(regiao.coluna_px, regiao.coluna_px + regiao.largura_px))
        cor[janela] = reduzir(cor_amostras, SUPERAMOSTRAGEM)
        normal[janela] = normal_em_pixels(relevo_mm, regiao.mm_por_px / SUPERAMOSTRAGEM)
    textura = Textura(
        cor=gravar_cor(pasta, "tecido_cor", cor, "JPEG"),
        normal=gravar_normal(pasta, "tecido_normal", normal, "JPEG"),
        intensidade_normal=1.0, rugosidade=0.72, brilho_tecido=0.6,
    )
    return textura, regioes


def criar_acabamentos(pasta, planta, miolo):
    """Acabamento de cada material (texturas, UV e, na cobertura, a costura)."""
    textura, regioes = textura_tecido(pasta, planta, triangulos_logotipo(planta))
    return {
        "TPU": textura_colmeia(pasta),
        "EVA": textura_eva(pasta),
        "Tecido": AcabamentoCobertura(textura, regioes, planta, miolo),
    }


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


def adicionar_alvos_de_deformacao(objeto, vertices_por_alvo_m):
    """Alvos (shape keys) com os vértices de cada forma; a malha do objeto é a forma base."""
    objeto.shape_key_add(name="Basis", from_mix=False)
    for nome, vertices_m in vertices_por_alvo_m.items():
        alvo = objeto.shape_key_add(name=nome, from_mix=False)
        alvo.data.foreach_set("co", vertices_m.astype(np.float32).ravel())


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
        export_morph=True,
        export_morph_normal=False,
        export_morph_tangent=False,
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


def vertices_do_uso(planta, miolo, acabamento, indice_camada, uso):
    """Vértices (mm) da camada na forma do uso: mesma ordem e quantidade que na forma base."""
    alturas = superficies(planta, miolo.vertices, uso)
    par_alturas = (alturas[indice_camada], alturas[indice_camada + 1])
    solido = montar_camada(miolo, par_alturas, CAMADAS[indice_camada])
    return alargar_antepe(planta, acabamento.malha(solido).vertices, uso)


def principal():
    saida = caminho_de_saida(sys.argv)
    limpar_cena()
    planta = Planta(catmull_rom_fechada(pontos_de_controle()))
    miolo = triangular_miolo(planta)
    alturas = superficies(planta, miolo.vertices, USO_DIA_A_DIA)
    triangulos = 0
    with tempfile.TemporaryDirectory() as pasta:
        acabamentos = criar_acabamentos(Path(pasta), planta, miolo)
        for indice, camada in enumerate(CAMADAS):
            par_alturas = (alturas[indice], alturas[indice + 1])
            acabamento = acabamentos[camada.material]
            malha_camada = acabamento.malha(montar_camada(miolo, par_alturas, camada))
            material = criar_material(camada.material, acabamento.textura)
            objeto = criar_objeto_camada(camada.nome, malha_camada, material, planta.centro)
            adicionar_alvos_de_deformacao(objeto, {
                uso.nome: para_metros(vertices_do_uso(planta, miolo, acabamento, indice, uso), planta.centro)
                for uso in USOS_ALVO
            })
            meio_borda = (par_alturas[0] + par_alturas[1])[miolo.borda] / 2
            posicao_ancora = ponto_ancora(planta, miolo, meio_borda, camada.fracao_ancora)
            criar_ancora(camada.nome, posicao_ancora, objeto, planta.centro)
            triangulos += sum(len(f) - 2 for f in malha_camada.faces)
        exportar_glb(saida)
    tamanho_kb = saida.stat().st_size / 1024
    print(f"palmilha: {saida} ({tamanho_kb:.0f} KB, {triangulos} triângulos)")


if __name__ == "__main__":
    principal()
