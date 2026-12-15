import json, os, sys
from datetime import date, timedelta
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/'
OUT = '/tmp/v017'; os.makedirs(OUT, exist_ok=True)
t = date.today(); D = lambda n: (t + timedelta(n)).isoformat()
H = lambda i, n, c, f={"kind": "daily"}, **k: dict({"id": i, "name": n, "color": c, "freq": f, "createdAt": D(-40)}, **k)
marks = [{"habitId": "h1", "date": D(-i)} for i in (9, 8, 7, 6)]  # Leer: paró 5 días
marks += [{"habitId": "h2", "date": D(-i)} for i in (13, 12, 11, 1)]  # Correr: 10 días parado, volvió ayer
base = {"name": "Ronny", "gender": "m", "onboarded": True, "onboardedAt": D(-40), "installedAt": D(-40), "seenVersion": "beta 0.17",
  "habits": [H("h1", "Leer", "morado"), H("h2", "Correr", "azul", {"kind": "weekly", "times": 3}, metaId="m1")],
  "metas": [{"id": "m1", "name": "Media maratón", "color": "azul", "createdAt": D(-40), "ojos": {"uno": D(-40)}}],
  "marks": marks, "goals": [], "entries": [], "priorities": [], "settings": {"weekStart": "lun", "reduceMotion": False}}
errs = []
with sync_playwright() as pw:
    b = pw.chromium.launch()
    c = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, timezone_id="Europe/Madrid")
    c.add_init_script(f"if(!sessionStorage.getItem('x')){{sessionStorage.setItem('x',1);localStorage.setItem('tesela:v1',{json.dumps(json.dumps(base))});localStorage.setItem('tesela:open',JSON.stringify({{last:'{t}',hist:[]}}))}}")
    p = c.new_page(); p.on("pageerror", lambda e: errs.append(str(e))); p.goto(URL); p.wait_for_timeout(2600)
    print("1 sin vena aún:", p.get_by_role("img", name="vena de oro").count() == 0)
    p.get_by_label("Marcar Leer").click(); p.wait_for_timeout(400)
    print("2 aviso:", p.get_by_text("Volviste a Leer tras 5 días. Lo roto, unido con oro.").count())
    p.wait_for_timeout(1800); p.screenshot(path=f"{OUT}/01-hoy.png")
    print("  vena en Hoy:", p.locator("[aria-label*='vena de oro']").count())
    p.get_by_label("Ver Leer").first.click(); p.wait_for_timeout(1200); p.screenshot(path=f"{OUT}/02-habito.png")
    print("3 hábito:", p.get_by_text("Volviste una vez. Unida con oro.").count())
    p.get_by_label("Volver").click(); p.wait_for_timeout(600)
    p.get_by_role("tab", name="Metas").click(); p.wait_for_timeout(900)
    p.get_by_label("Ver Media maratón").click(); p.wait_for_timeout(1200); p.screenshot(path=f"{OUT}/03-meta.png")
    print("4 meta:", p.get_by_text("En oro, las veces que paraste y volviste.", exact=False).count())
    p.get_by_label("Volver").click(); p.wait_for_timeout(600)
    p.get_by_role("tab", name="Recaps").click(); p.wait_for_timeout(3500); p.screenshot(path=f"{OUT}/04-recap.png")
    print("5 recap:", p.get_by_text("Unidas con oro.", exact=False).count() + p.get_by_text("Unida con oro.", exact=False).count(), "| venas:", p.locator("[aria-label*='de oro']").count())
    p.get_by_role("button", name="Tu bonsái de fondo de pantalla").click(); p.wait_for_timeout(2500)
    src = p.evaluate("() => { const i=[...document.querySelectorAll('img')].find(x=>x.src.startsWith('data:image/png') && x.naturalHeight>x.naturalWidth); return i ? i.src : null }")
    if src:
        import base64; open(f"{OUT}/fondo.png", "wb").write(base64.b64decode(src.split(",")[1])); print("6 fondo ok")
    print("errores:", errs)
