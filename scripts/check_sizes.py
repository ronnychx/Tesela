"""Capturas en varios tamaños de pantalla con datos de ejemplo."""
import sys, json, datetime
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8765/"
OUT = sys.argv[2] if len(sys.argv) > 2 else "/tmp/sizes"
t = datetime.date(2026, 12, 9)
d = lambda n: (t - datetime.timedelta(days=n)).isoformat()
habits = [
  {"id": "h1", "name": "Gym", "color": "ambar", "freq": {"kind": "weekly", "times": 3}, "createdAt": d(30)},
  {"id": "h2", "name": "Leer", "color": "rosa", "freq": {"kind": "daily"}, "unit": "páginas", "createdAt": d(30)},
  {"id": "h3", "name": "Meditar", "color": "turquesa", "freq": {"kind": "daily"}, "createdAt": d(20)},
  {"id": "h4", "name": "Sin móvil al despertar", "color": "morado", "freq": {"kind": "daily"}, "createdAt": d(10)},
]
marks = [{"habitId": h, "date": d(n), **({"value": 20} if h == "h2" else {})} for h, ns in [("h1", [1, 3, 6, 8, 10]), ("h2", range(0, 25, 2)), ("h3", range(1, 18, 3)), ("h4", [0, 2, 3])] for n in ns]
goals = [
  {"id": "g1", "name": "Leer 3 libros", "color": "rosa", "period": "month", "target": 3, "unit": "libros", "createdAt": d(9)},
  {"id": "g2", "name": "Hyrox", "color": "ambar", "period": "deadline", "deadline": "2027-03-13", "createdAt": d(30)},
  {"id": "g3", "name": "Correr 40 km", "color": "azul", "period": "month", "target": 40, "unit": "km", "createdAt": d(9)},
]
entries = [{"id": "e1", "goalId": "g1", "date": d(3), "amount": 1}, {"id": "e2", "goalId": "g3", "date": d(2), "amount": 12.5}]
st = {"v": 1, "name": "Ronny", "habits": habits, "marks": marks, "goals": goals, "entries": entries,
      "priorities": [{"date": t.isoformat(), "text": "Enviar el portfolio a tres estudios", "done": False}],
      "demo": False, "settings": {"weekStart": "lun", "reduceMotion": True}, "onboarded": True, "seenVersion": "beta 0.9"}
SIZES = [("320", 320, 568, True), ("375", 375, 667, True), ("430", 430, 932, True), ("768", 768, 1024, False), ("1280", 1280, 800, False)]
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, w, h, mobile in SIZES:
        ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if w < 700 else 1, is_mobile=mobile, has_touch=mobile)
        pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(f"{name}: {e}"))
        pg.goto(URL); pg.evaluate("s => (localStorage.setItem('tesela:v1', s), localStorage.setItem('tesela:open', JSON.stringify({last: new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10), hist: []})))", json.dumps(st)); pg.reload(); pg.wait_for_timeout(2600)
        pg.screenshot(path=f"{OUT}/{name}-hoy.png")
        pg.get_by_role("tab", name="Recaps").click(); pg.wait_for_timeout(700); pg.screenshot(path=f"{OUT}/{name}-recaps.png")
        pg.get_by_role("tab", name="Perfil").click(); pg.wait_for_timeout(700); pg.screenshot(path=f"{OUT}/{name}-perfil.png")
        pg.get_by_label("Crear hábito u objetivo").first.click(); pg.wait_for_timeout(700); pg.screenshot(path=f"{OUT}/{name}-crear.png")
        # ancho de la página = ancho de la ventana (sin desbordes)
        sw = pg.evaluate("document.documentElement.scrollWidth")
        print(name, "desborde horizontal:", sw > w, sw)
        ctx.close()
    b.close()
print("errores:", errs)
