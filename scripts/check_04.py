"""Beta 0.4: pantalla vacía, prioridad dorada, celebración, editar."""
import sys
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8765/"
OUT = sys.argv[2] if len(sys.argv) > 2 else "/tmp/s04"
W = int(sys.argv[3]) if len(sys.argv) > 3 else 390
H = int(sys.argv[4]) if len(sys.argv) > 4 else 844
errs = []
def log(*a): print(*a, flush=True)
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=2, is_mobile=W < 700, has_touch=True)
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(2400)
    pg.get_by_label("Empezar", exact=True).click(); pg.wait_for_timeout(300)
    pg.get_by_label("Tu nombre").fill("Ronny"); pg.get_by_label("Continuar").click(); pg.wait_for_timeout(300)
    pg.get_by_label("Ponerme en forma").click(); pg.wait_for_timeout(600)
    pg.get_by_label("Me olvido").click(); pg.wait_for_timeout(600)
    pg.get_by_label("Ahora no").click(); pg.wait_for_timeout(900)
    pg.screenshot(path=f"{OUT}/01-aviso-beta.png")
    if pg.get_by_label("Ahora no").count():
        pg.get_by_label("Ahora no").first.click(); pg.wait_for_timeout(600)
    pg.screenshot(path=f"{OUT}/02-vacio.png")
    log("pantalla vacía:", pg.get_by_text("¿Empezamos?").count() == 1)
    # Prioridad: ampliar, escribir, fijar
    pg.get_by_label("Escribir la prioridad de hoy").click(); pg.wait_for_timeout(700)
    pg.screenshot(path=f"{OUT}/03-prioridad-editor.png")
    pg.get_by_role("textbox", name="Prioridad de hoy").fill("Enviar el portfolio a tres estudios")
    pg.get_by_label("Fijar prioridad").click(); pg.wait_for_timeout(250)
    pg.screenshot(path=f"{OUT}/04-sello.png")
    pg.wait_for_timeout(1200)
    pg.screenshot(path=f"{OUT}/05-fijada.png")
    log("prioridad fijada:", pg.get_by_text("Enviar el portfolio a tres estudios").count() == 1)
    pg.get_by_label("Marcar prioridad como hecha").click(); pg.wait_for_timeout(450)
    pg.screenshot(path=f"{OUT}/06-celebracion.png")
    pg.wait_for_timeout(2200)
    log("prioridad hecha:", pg.get_by_label("Desmarcar prioridad").count() == 1)
    # Crear y editar hábito
    pg.get_by_label("Crear tu primer hábito u objetivo").click(); pg.wait_for_timeout(500)
    pg.get_by_role("textbox", name="Nombre").fill("Corer"); pg.get_by_label("Crear", exact=True).last.click(); pg.wait_for_timeout(900)
    pg.get_by_label("Ver Corer").click(); pg.wait_for_timeout(500)
    pg.get_by_label("Editar", exact=True).click(); pg.wait_for_timeout(500)
    pg.screenshot(path=f"{OUT}/07-editar.png")
    pg.get_by_role("textbox", name="Nombre").fill("Correr"); pg.get_by_text("Veces por semana", exact=True).click()
    pg.get_by_label("Guardar cambios").click(); pg.wait_for_timeout(700)
    log("editado:", pg.get_by_text("Correr", exact=True).count() >= 1, "| frecuencia:", pg.get_by_text("3 veces por semana", exact=False).count() >= 1)
    pg.screenshot(path=f"{OUT}/08-detalle-editado.png")
    b.close()
print("errores:", errs)
