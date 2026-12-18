"""Renderiza prévias do GLB exportado (o mesmo arquivo que o site carrega).

Uso (sem janela):
    blender --background --factory-startup --python-exit-code 1 \
        --python modelo/render_previas.py -- public/modelos/palmilha.glb shots

Grava modelo-montado.png, modelo-aberto.png, modelo-ancoras.png,
modelo-topo.png e modelo-calcanhar.png na pasta de saída, mais os closes de
cada material: modelo-close-tecido.png (costura e furos), modelo-close-logo.png,
modelo-close-eva.png e modelo-close-colmeia.png. Para cada uso (dia a dia, corrida,
trabalho) grava modelo-uso-<uso>-lado.png (vista de lado, pelo lado medial, onde
o arco aparece no perfil) e modelo-uso-<uso>-3-4.png (3/4 de cima, onde a largura
da frente aparece).
Eixos do Blender depois da importação: X para a ponta, +Y medial, +Z para cima.
"""

import sys
from dataclasses import dataclass
from pathlib import Path

import bpy
from mathutils import Vector

NOMES_CAMADAS = ("base", "amortecimento", "cobertura")  # de baixo para cima
AFASTAMENTO_ABERTO_M = 0.028                             # entre camadas, na vista aberta
COR_FUNDO = (0.62, 0.61, 0.59)                           # linear
RESOLUCAO = (1400, 875)
AMOSTRAS = 24


@dataclass(frozen=True)
class Vista:
    arquivo: str
    posicao: tuple
    alvo: tuple
    lente_mm: float = 50.0
    ortografica_m: float = 0.0   # > 0: câmera ortográfica com essa largura


VISTA_MONTADO = Vista("modelo-montado.png", (-0.20, 0.30, 0.21), (0.012, 0.0, 0.004))
VISTA_ABERTO = Vista("modelo-aberto.png", (0.05, -0.40, 0.20), (0.0, 0.0, 0.03))
VISTA_ANCORAS = Vista("modelo-ancoras.png", (0.05, -0.40, 0.20), (0.0, 0.0, 0.03))
VISTA_TOPO = Vista("modelo-topo.png", (0.0, 0.0, 0.6), (0.0, 0.0, 0.0), ortografica_m=0.32)
ALVOS_DE_USO = ("uso_corrida", "uso_trabalho")
USOS = (("dia-a-dia", {}), ("corrida", {"uso_corrida": 1.0}), ("trabalho", {"uso_trabalho": 1.0}))
VISTA_USO_LADO = (0.0, 0.70, 0.045), (0.0, 0.0, 0.012), 70.0   # posição, alvo, lente
VISTA_USO_3_4 = (0.22, 0.30, 0.26), (0.02, 0.0, 0.004), 55.0

VISTA_CALCANHAR = Vista("modelo-calcanhar.png", (-0.30, 0.17, 0.09), (-0.075, 0.0, 0.006), lente_mm=60.0)

# Closes (cerca de 6 cm de largura de quadro), um por material.
VISTA_CLOSE_TECIDO = Vista("modelo-close-tecido.png", (0.080, -0.095, 0.075), (0.065, -0.030, 0.004), lente_mm=60.0)
VISTA_CLOSE_LOGO = Vista("modelo-close-logo.png", (-0.080, -0.055, 0.100), (-0.089, 0.0, 0.003), lente_mm=70.0)
VISTA_CLOSE_EVA = Vista("modelo-close-eva.png", (0.075, -0.100, 0.085), (0.060, -0.030, 0.031), lente_mm=60.0)
VISTA_CLOSE_COLMEIA = Vista("modelo-close-colmeia.png", (0.020, -0.085, 0.070), (0.0, -0.010, 0.003), lente_mm=60.0)


def argumentos():
    depois = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if len(depois) != 2:
        raise SystemExit("Uso: blender --background --python modelo/render_previas.py -- <modelo.glb> <pasta>")
    return Path(depois[0]).resolve(), Path(depois[1]).resolve()


def importar_camadas(caminho_glb):
    for objeto in list(bpy.data.objects):
        bpy.data.objects.remove(objeto)
    bpy.ops.import_scene.gltf(filepath=str(caminho_glb))
    faltando = [nome for nome in NOMES_CAMADAS if nome not in bpy.data.objects]
    if faltando:
        raise RuntimeError(f"GLB sem as camadas: {', '.join(faltando)}")
    return [bpy.data.objects[nome] for nome in NOMES_CAMADAS]


def configurar_render():
    cena = bpy.context.scene
    # Cycles na CPU: o EEVEE precisa de contexto de GPU, que o modo sem janela nem sempre tem.
    cena.render.engine = "CYCLES"
    cena.cycles.device = "CPU"
    cena.cycles.samples = AMOSTRAS
    cena.cycles.use_denoising = True
    cena.cycles.max_bounces = 4
    cena.render.resolution_x, cena.render.resolution_y = RESOLUCAO
    cena.render.resolution_percentage = 100
    cena.render.image_settings.file_format = "PNG"
    cena.view_settings.view_transform = "AgX"

    mundo = bpy.data.worlds.new("estudio")
    mundo.use_nodes = True
    fundo = mundo.node_tree.nodes["Background"]
    fundo.inputs["Color"].default_value = (*COR_FUNDO, 1.0)
    fundo.inputs["Strength"].default_value = 0.3
    cena.world = mundo


def criar_piso():
    bpy.ops.mesh.primitive_plane_add(size=6.0, location=(0.0, 0.0, -0.0002))
    piso = bpy.context.active_object
    material = bpy.data.materials.new("piso")
    material.use_nodes = True
    bsdf = material.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*COR_FUNDO, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.9
    piso.data.materials.append(material)


def criar_luz(nome, posicao, energia_w, tamanho_m):
    luz = bpy.data.lights.new(nome, type="AREA")
    luz.energy = energia_w
    luz.size = tamanho_m
    objeto = bpy.data.objects.new(nome, luz)
    objeto.location = posicao
    apontar(objeto, Vector((0.0, 0.0, 0.0)))
    bpy.context.scene.collection.objects.link(objeto)


def criar_luzes_estudio():
    criar_luz("principal", (-0.55, 0.45, 0.40), 22.0, 0.45)
    criar_luz("preenchimento", (0.7, -0.6, 0.5), 4.0, 1.2)
    criar_luz("contorno", (0.6, 0.2, 0.5), 6.0, 0.6)


def apontar(objeto, alvo):
    direcao = alvo - objeto.location
    objeto.rotation_euler = direcao.to_track_quat("-Z", "Y").to_euler()


def criar_camera():
    camera = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
    bpy.context.scene.collection.objects.link(camera)
    bpy.context.scene.camera = camera
    return camera


def renderizar(camera, vista, pasta):
    camera.location = vista.posicao
    apontar(camera, Vector(vista.alvo))
    if vista.ortografica_m > 0:
        camera.data.type = "ORTHO"
        camera.data.ortho_scale = vista.ortografica_m
        camera.rotation_euler = (0.0, 0.0, 0.0)
    else:
        camera.data.type = "PERSP"
        camera.data.lens = vista.lente_mm
    camera.data.clip_start = 0.01
    bpy.context.scene.render.filepath = str(pasta / vista.arquivo)
    bpy.ops.render.render(write_still=True)
    print(f"prévia: {pasta / vista.arquivo}")


def afastar_camadas(camadas, afastamento_m):
    for indice, camada in enumerate(camadas):
        camada.location.z = indice * afastamento_m


def renderizar_so(camadas_visiveis, camadas, camera, vista, pasta):
    """Renderiza só as camadas pedidas (as de cima escondem a textura das de baixo)."""
    for camada in camadas:
        camada.hide_render = camada not in camadas_visiveis
    renderizar(camera, vista, pasta)
    for camada in camadas:
        camada.hide_render = False


def marcar_ancoras():
    """Esferas vermelhas nas âncoras, só para conferir a posição dos rótulos."""
    material = bpy.data.materials.new("marcador")
    material.use_nodes = True
    material.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.8, 0.05, 0.03, 1.0)
    for nome in NOMES_CAMADAS:
        ancora = bpy.data.objects[f"ancora_{nome}"]
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0025, location=ancora.matrix_world.translation)
        bpy.context.active_object.data.materials.append(material)


def aplicar_pesos_de_uso(camadas, pesos):
    """Pesos dos alvos de deformação em cada camada (alvo fora de `pesos` fica em 0)."""
    for camada in camadas:
        alvos = camada.data.shape_keys.key_blocks
        for nome in ALVOS_DE_USO:
            alvos[nome].value = pesos.get(nome, 0.0)


def renderizar_usos(camadas, camera, pasta):
    for nome_do_uso, pesos in USOS:
        aplicar_pesos_de_uso(camadas, pesos)
        for sufixo, (posicao, alvo, lente) in (("lado", VISTA_USO_LADO), ("3-4", VISTA_USO_3_4)):
            renderizar(camera, Vista(f"modelo-uso-{nome_do_uso}-{sufixo}.png", posicao, alvo, lente), pasta)
    aplicar_pesos_de_uso(camadas, {})


def principal():
    caminho_glb, pasta = argumentos()
    pasta.mkdir(parents=True, exist_ok=True)
    camadas = importar_camadas(caminho_glb)
    configurar_render()
    criar_piso()
    criar_luzes_estudio()
    camera = criar_camera()

    for vista in (VISTA_MONTADO, VISTA_TOPO, VISTA_CALCANHAR, VISTA_CLOSE_TECIDO, VISTA_CLOSE_LOGO):
        renderizar(camera, vista, pasta)
    base, amortecimento, _ = camadas
    renderizar_so([base], camadas, camera, VISTA_CLOSE_COLMEIA, pasta)
    renderizar_usos(camadas, camera, pasta)

    afastar_camadas(camadas, AFASTAMENTO_ABERTO_M)
    bpy.context.view_layer.update()
    renderizar(camera, VISTA_ABERTO, pasta)
    renderizar_so([base, amortecimento], camadas, camera, VISTA_CLOSE_EVA, pasta)
    marcar_ancoras()
    renderizar(camera, VISTA_ANCORAS, pasta)


if __name__ == "__main__":
    principal()
