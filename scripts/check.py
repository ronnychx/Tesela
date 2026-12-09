"""Abre la app exportada en tamaño móvil, recorre las pantallas y guarda capturas."""
import pathlib
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1]
out = pathlib.Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True)
errors = []

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    pg.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    pg.goto(url); pg.wait_for_timeout(2500)
    pg.screenshot(path=str(out / "1-hoy.png"))

    # marcar Leer (tiene dato) -> hoja de dato
    pg.get_by_label("Marcar Leer").click(); pg.wait_for_timeout(700)
    pg.screenshot(path=str(out / "2-marcar-dato.png"))
    pg.get_by_label("Dato de hoy (páginas), opcional").fill("32")
    pg.get_by_text("Guardar", exact=True).click(); pg.wait_for_timeout(600)

    # detalle Running compartido
    pg.get_by_label("Ver Running").click(); pg.wait_for_timeout(800)
    pg.screenshot(path=str(out / "3-running.png"))
    pg.get_by_label("Volver").click(); pg.wait_for_timeout(400)

    # objetivo
    pg.get_by_label("Ver Leer 3 libros").click(); pg.wait_for_timeout(600)
    pg.screenshot(path=str(out / "4-objetivo.png"))
    pg.get_by_label("Volver").click(); pg.wait_for_timeout(400)

    # pestañas
    pg.get_by_role("tab", name="Hábitos").click(); pg.wait_for_timeout(600)
    pg.screenshot(path=str(out / "5-habitos.png"))
    pg.get_by_role("tab", name="Recaps").click(); pg.wait_for_timeout(900)
    pg.screenshot(path=str(out / "6-recap-mes.png"))
    pg.get_by_role("button", name="Crear imagen para stories").click(); pg.wait_for_timeout(3500)
    pg.screenshot(path=str(out / "7-recap-imagen.png"))
    pg.get_by_text("Cerrar", exact=True).click(); pg.wait_for_timeout(400)
    pg.get_by_text("Semana", exact=True).click(); pg.wait_for_timeout(600)
    pg.screenshot(path=str(out / "8-recap-semana.png"))

    # crear
    pg.get_by_label("Crear hábito u objetivo").click(); pg.wait_for_timeout(700)
    pg.screenshot(path=str(out / "9-crear.png"))
    pg.get_by_label("Nombre").fill("Estirar")
    pg.get_by_text("Crear", exact=True).last.click(); pg.wait_for_timeout(700)
    pg.get_by_role("tab", name="Perfil").click(); pg.wait_for_timeout(500)
    pg.screenshot(path=str(out / "10-perfil.png"))

    # persistencia: recargar y comprobar que «Estirar» sigue
    pg.reload(); pg.wait_for_timeout(2000)
    pg.get_by_role("tab", name="Hábitos").click(); pg.wait_for_timeout(500)
    print("persistencia:", pg.get_by_text("Estirar").count() > 0)
    b.close()

print("errores/avisos de consola:", len(errors))
for e in errors[:20]:
    print(" -", e[:300])
