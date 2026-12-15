import json, os, sys
from datetime import date, timedelta, datetime
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/'
OUT = '/tmp/v016'; os.makedirs(OUT, exist_ok=True)
t = date.today(); D = lambda n: (t + timedelta(n)).isoformat()
H = lambda i, n, c, f={"kind": "weekly", "times": 3}, **k: dict({"id": i, "name": n, "color": c, "freq": f, "createdAt": "2026-10-01"}, **k)
marks = []
for i, d in enumerate(["2026-10-03", "2026-10-07", "2026-10-10", "2026-10-15", "2026-10-21", "2026-10-28"]):
    marks.append({"habitId": "h1", "date": d, "value": 5 + i * 0.5, "unit": "km", "note": "Primera semana, me costó" if i == 0 else None})
for d in ["2026-11-02", "2026-11-20", "2026-11-24", "2026-11-28"]:
    marks.append({"habitId": "h1", "date": d})
for i, d in enumerate(["2026-12-01", "2026-12-04", "2026-12-08", "2026-12-11", "2026-12-14"]):
    marks.append({"habitId": "h1", "date": d, "value": 8 + i, "unit": "km", "note": "12 km, ya casi" if i == 4 else None})
marks = [{k: v for k, v in m.items() if v is not None} for m in marks]
base = {"name": "Ronny", "gender": "m", "onboarded": True, "onboardedAt": "2026-10-01", "installedAt": "2026-10-01", "seenVersion": "beta 0.16",
  "habits": [H("h1", "Correr", "azul", metaId="m1"), H("h2", "Piano", "rosa", {"kind": "daily"})],
  "metas": [{"id": "m1", "name": "Media maratón", "why": "Demostrarme que puedo", "color": "azul", "createdAt": "2026-10-01"}],
  "marks": marks, "goals": [], "entries": [], "priorities": [], "settings": {"weekStart": "lun", "reduceMotion": False}}
errs = []
S = lambda p: p.evaluate("JSON.parse(localStorage.getItem('tesela:v1'))")
with sync_playwright() as pw:
    b = pw.chromium.launch()
    c = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, timezone_id="Europe/Madrid")
    c.add_init_script(f"if(!sessionStorage.getItem('x')){{sessionStorage.setItem('x',1);localStorage.setItem('tesela:v1',{json.dumps(json.dumps(base))});localStorage.setItem('tesela:open',JSON.stringify({{last:'{t}',hist:[]}}))}}")
    p = c.new_page(); p.on("pageerror", lambda e: errs.append(str(e))); p.goto(URL); p.wait_for_timeout(2500)
    # 1) Crear meta → ritual
    p.get_by_label("Crear hábito o meta").click(); p.wait_for_timeout(600)
    p.get_by_role("button", name="Una meta", exact=True).last.click(); p.wait_for_timeout(700)
    p.get_by_label("¿Qué quieres conseguir?").fill("Tocar un concierto")
    p.get_by_role("checkbox", name="Piano").click()
    p.get_by_role("button", name="Crear meta").click(); p.wait_for_timeout(1300)
    p.screenshot(path=f"{OUT}/01-ritual.png")
    print("1 ritual:", p.get_by_text("Pinta el primer ojo.").count())
    p.get_by_label("Pintar el primer ojo").click(); p.wait_for_timeout(700); p.screenshot(path=f"{OUT}/02-ojo.png")
    mid = [m for m in S(p)["metas"] if m["name"] == "Tocar un concierto"][0]
    print("  ojo uno:", mid.get("ojos"))
    p.wait_for_timeout(1300); p.screenshot(path=f"{OUT}/03-carta.png")
    print("2 carta:", p.get_by_text("Escríbete algo para el día que lo consigas.").count())
    p.get_by_label("Tu carta").fill("Si lees esto, lo hiciste. Acuérdate de los días que no te apetecía.")
    p.get_by_role("button", name="Cerrar la carta").click(); p.wait_for_timeout(900)
    mid = [m for m in S(p)["metas"] if m["name"] == "Tocar un concierto"][0]
    print("  carta guardada:", bool(mid.get("carta", {}).get("texto")), "| toast:", p.get_by_text("Carta cerrada.", exact=False).count())
    # 2) Lista de metas
    p.get_by_role("tab", name="Metas").click(); p.wait_for_timeout(1200); p.screenshot(path=f"{OUT}/04-metas.png")
    # 3) Detalle con capítulos
    p.get_by_label("Ver Media maratón").click(); p.wait_for_timeout(1300)
    p.screenshot(path=f"{OUT}/05-detalle.png", full_page=True)
    caps = p.get_by_text("Capítulo", exact=False)
    print("3 capítulos:", caps.count(), [caps.nth(i).inner_text() for i in range(caps.count())])
    print("  textos:", [x for x in ["Empezaste el 1 de octubre.", "Paraste y volviste.", "De 8 km a 12 km.", "«12 km, ya casi»", "Escríbete una carta"] if p.get_by_text(x, exact=False).count()])
    p.get_by_label("Daruma sin ojos: pinta el primero").first.click(); p.wait_for_timeout(1200)
    print("  ojo desde detalle:", [m.get("ojos") for m in S(p)["metas"] if m["id"] == "m1"])
    p.evaluate("window.scrollTo(0,0)"); p.screenshot(path=f"{OUT}/06-detalle-ojo.png")
    # 4) Conseguir «Tocar un concierto»
    p.get_by_label("Volver").click(); p.wait_for_timeout(800)
    p.get_by_label("Ver Tocar un concierto").click(); p.wait_for_timeout(1000)
    p.get_by_label("Cerrar esta meta").click(); p.wait_for_timeout(700)
    p.get_by_role("button", name="Sí, la conseguí").click(); p.wait_for_timeout(1200); p.screenshot(path=f"{OUT}/07-otro-ojo.png")
    print("4 otro ojo:", p.get_by_text("Pinta el otro ojo.").count())
    p.get_by_label("Pintar el otro ojo").click(); p.wait_for_timeout(700); p.screenshot(path=f"{OUT}/08-dos-ojos.png")
    p.wait_for_timeout(2200); p.screenshot(path=f"{OUT}/09-fiesta.png")
    print("  fiesta:", p.get_by_text("Conseguida.").count(), "| carta:", p.get_by_text("Tienes una carta tuya.").count())
    p.get_by_label("Abrir tu carta").click(); p.wait_for_timeout(900)
    p.get_by_role("button", name="Abrirla").click(); p.wait_for_timeout(900); p.screenshot(path=f"{OUT}/10-carta-abierta.png")
    print("5 carta leída:", p.get_by_text("Si lees esto, lo hiciste.", exact=False).count())
    p.get_by_label("Tu respuesta").fill("Lo hicimos. Y no fue fácil.")
    p.get_by_role("button", name="Guardar respuesta").click(); p.wait_for_timeout(800)
    mid = [m for m in S(p)["metas"] if m["name"] == "Tocar un concierto"][0]
    print("  ojos:", mid.get("ojos"), "| leída:", mid["carta"].get("leida"), "| respuesta:", mid["carta"].get("respuesta"))
    p.get_by_role("button", name="Ver su Tesela").last.click(); p.wait_for_timeout(1800); p.screenshot(path=f"{OUT}/11-tesela.png")
    p.get_by_label("Volver").click(); p.wait_for_timeout(1200); p.screenshot(path=f"{OUT}/12-cerrada.png", full_page=True)
    print("6 carta en historia:", p.get_by_text("Tu respuesta, del", exact=False).count())
    print("errores:", errs)
