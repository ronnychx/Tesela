import sys
from playwright.sync_api import sync_playwright
url, out = sys.argv[1], sys.argv[2]
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":390,"height":844},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(url); pg.wait_for_timeout(2000)
    pg.get_by_label("Prioridad de hoy").fill("Terminar el informe"); pg.keyboard.press("Enter"); pg.wait_for_timeout(300)
    pg.get_by_label("Crear hábito u objetivo").click(); pg.wait_for_timeout(500)
    pg.get_by_label("Nombre").fill("Correr"); pg.get_by_text("Veces por semana").click()
    pg.get_by_label("Dato que quieres apuntar (opcional): km, páginas, min…").fill("km")
    pg.get_by_text("Crear", exact=True).last.click(); pg.wait_for_timeout(600)
    pg.get_by_label("Marcar Correr").click(); pg.wait_for_timeout(500)
    pg.get_by_label("Dato de hoy (km), opcional").fill("5,2"); pg.get_by_text("Guardar", exact=True).click(); pg.wait_for_timeout(500)
    pg.get_by_label("Crear hábito u objetivo").click(); pg.wait_for_timeout(500)
    pg.get_by_text("Objetivo", exact=True).click(); pg.get_by_label("Nombre").fill("Leer 2 libros")
    pg.get_by_label("Meta").fill("2"); pg.get_by_label("Unidad").fill("libros")
    pg.get_by_text("Crear", exact=True).last.click(); pg.wait_for_timeout(2900)
    pg.screenshot(path=f"{out}/flujo-hoy.png")
    pg.get_by_role("tab", name="Recaps").click(); pg.wait_for_timeout(700)
    pg.screenshot(path=f"{out}/flujo-recap.png")
    b.close()
print("errores:", errs)
