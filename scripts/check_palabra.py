import json, os, sys, math
from datetime import date, timedelta, datetime
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/'
OUT = '/tmp/v015'; os.makedirs(OUT, exist_ok=True)
t = date.today(); D = lambda n: (t + timedelta(n)).isoformat()
H = lambda i, n, c, f={"kind": "daily"}, **k: dict({"id": i, "name": n, "color": c, "freq": f, "createdAt": D(-60)}, **k)
base = {"name": "Ronny", "gender": "m", "onboarded": True, "onboardedAt": D(-60), "installedAt": D(-60), "seenVersion": "beta 0.17",
  "habits": [H("h1", "Leer", "morado"), H("h2", "Correr", "azul", {"kind": "weekly", "times": 3})],
  "metas": [], "marks": [{"habitId": "h1", "date": D(-1)}], "goals": [], "entries": [], "priorities": [], "settings": {"weekStart": "lun", "reduceMotion": False}}
errs = []
S = lambda p: p.evaluate("JSON.parse(localStorage.getItem('tesela:v1'))")
def ctx(b, day, hour=11, last=None):
    c = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, timezone_id="Europe/Madrid", accept_downloads=True)
    c.add_init_script(f"if(!sessionStorage.getItem('x')){{sessionStorage.setItem('x',1);localStorage.setItem('tesela:v1',{json.dumps(json.dumps(base))});localStorage.setItem('tesela:open',JSON.stringify({{last:'LAST',hist:[]}}))}}".replace('LAST', (last or day).isoformat()))
    p = c.new_page(); p.on("pageerror", lambda e: errs.append(str(e)))
    p.clock.set_fixed_time(datetime(day.year, day.month, day.day, hour, 0, 0).astimezone())
    return c, p
with sync_playwright() as pw:
    b = pw.chromium.launch()
    # 1) Hoy (15 dic): no hay tarjeta; Perfil «Se acerca 2027»
    c, p = ctx(b, t)
    p.goto(URL); p.wait_for_timeout(2600)
    print("1 sin tarjeta el 15 dic:", p.get_by_text("Tu palabra de 2027.").count() == 0)
    p.get_by_role("tab", name="Perfil").click(); p.wait_for_timeout(900); p.screenshot(path=f"{OUT}/01-perfil-antes.png")
    print("  perfil:", p.get_by_text("Se acerca 2027.").count())
    c.close()
    # 2) 27 dic: tarjeta en Hoy y flujo completo
    c, p = ctx(b, date(2026, 12, 27))
    p.goto(URL); p.wait_for_timeout(2600); p.screenshot(path=f"{OUT}/02-hoy.png")
    print("2 tarjeta 27 dic:", p.get_by_text("Tu palabra de 2027.").count())
    p.get_by_label("Escribir tu palabra de 2027").click(); p.wait_for_timeout(900); p.screenshot(path=f"{OUT}/03-palabra.png")
    p.get_by_role("button", name="Constancia").click(); p.wait_for_timeout(200)
    p.get_by_role("button", name="Siguiente").click(); p.wait_for_timeout(900); p.screenshot(path=f"{OUT}/04-lienzo.png")
    box = p.get_by_label("Lienzo: dibuja un trazo con el dedo").bounding_box()
    cx, cy, rx, ry = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2, box["width"] * 0.42, box["height"] * 0.4
    # un ensō: círculo casi cerrado, que acelera
    p.mouse.move(cx + rx * math.cos(-2.2), cy + ry * math.sin(-2.2)); p.mouse.down()
    N = 70
    for i in range(1, N):
        a = -2.2 + (2 * math.pi * 0.92) * (i / N) ** 1.4
        p.mouse.move(cx + rx * math.cos(a), cy + ry * math.sin(a))
        p.wait_for_timeout(12)
    p.mouse.up(); p.wait_for_timeout(500); p.screenshot(path=f"{OUT}/05-trazo.png")
    p.get_by_role("button", name="Guardar").first.click(); p.wait_for_timeout(1600); p.screenshot(path=f"{OUT}/06-sello.png")
    pal = (S(p).get("palabras") or {}).get("2027")
    print("3 guardada:", pal and pal["w"], "| puntos:", pal and len(pal.get("trazo", [])) // 2, "| texto:", p.get_by_text("Te acompaña todo el año.", exact=False).count())
    with p.expect_download() as dl:
        p.get_by_role("button", name="Compartir").click()
    dl.value.save_as(f"{OUT}/story.png"); print("4 imagen:", os.path.getsize(f"{OUT}/story.png") > 20000)
    p.screenshot(path=f"{OUT}/06b.png")
    print("  labels:", p.evaluate("() => [...document.querySelectorAll('[aria-label]')].map(e => e.getAttribute('aria-label') + ':' + (e.getBoundingClientRect().width>0)).filter(x=>/errar|×/.test(x))"))
    p.get_by_label("Cerrar", exact=True).last.click(); p.wait_for_timeout(700)
    print("5 tarjeta fuera:", p.get_by_text("Una sola, para que te acompañe todo el año.").count() == 0)
    p.get_by_role("tab", name="Perfil").click(); p.wait_for_timeout(1000); p.screenshot(path=f"{OUT}/07-perfil.png")
    print("6 perfil con palabra:", p.get_by_label("Tu palabra de 2027: Constancia").count())
    c.close()
    # 3) 1 de enero: apertura
    c, p = ctx(b, date(2027, 1, 1), 9, last=date(2026, 12, 31))
    p.add_init_script("") 
    p.goto(URL); p.wait_for_timeout(800); p.screenshot(path=f"{OUT}/08-apertura.png")
    print("7 apertura 1 ene:", p.get_by_text("Página en blanco. ¿Cuál es tu palabra?").count())
    c.close()
    print("errores:", errs)
