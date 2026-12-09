"""Comprueba el arranque vacío y la limpieza de los datos de ejemplo guardados."""
import json
import sys
from playwright.sync_api import sync_playwright

url, out = sys.argv[1], sys.argv[2]
errors = []
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(url); pg.wait_for_timeout(2500)
    pg.screenshot(path=f"{out}/vacio-hoy.png")
    print("vacío sin Gym:", pg.get_by_text("Gym").count() == 0)
    pg.get_by_role("tab", name="Recaps").click(); pg.wait_for_timeout(600)
    pg.screenshot(path=f"{out}/vacio-recaps.png")

    # Simula a alguien que ya abrió la versión con ejemplo y añadió un hábito propio
    pg.evaluate("""() => {
      const st = {v:1,name:'Alex',demo:true,
        habits:[{id:'gym',name:'Gym',color:'ambar',freq:{kind:'daily'},createdAt:'2026-10-01'},
                {id:'mio',name:'Estirar',color:'lima',freq:{kind:'daily'},createdAt:'2026-12-09'}],
        marks:[{habitId:'gym',date:'2026-12-09'},{habitId:'mio',date:'2026-12-09'}],
        goals:[{id:'hyrox',name:'Hyrox',color:'morado',period:'deadline',deadline:'2027-03-13',createdAt:'2026-10-01'}],
        entries:[], priorities:[{date:'2026-12-09',text:'Enviar el presupuesto a la gestoría',done:false}]};
      localStorage.setItem('tesela:v1', JSON.stringify(st));
    }""")
    pg.reload(); pg.wait_for_timeout(2500)
    print("migración conserva Estirar:", pg.get_by_text("Estirar").count() > 0)
    print("migración quita Gym:", pg.get_by_text("Gym", exact=True).count() == 0)
    print("migración quita Hyrox:", pg.get_by_text("Hyrox").count() == 0)
    pg.screenshot(path=f"{out}/migrado.png")
    b.close()
print("errores:", errors)
