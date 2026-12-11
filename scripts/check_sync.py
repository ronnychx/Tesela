"""Prueba la cuenta y la sincronización con un Supabase simulado (dos dispositivos)."""
import sys, json, base64, time, re
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8765/"
OUT = sys.argv[2] if len(sys.argv) > 2 else "/tmp"
SB = "https://fpspujyyqmocuvfkzeai.supabase.co"
db = {}  # user_id -> {data, updated_at}
calls = []
def b64(d): return base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip("=")
UID, EMAIL = "11111111-2222-3333-4444-555555555555", "ronny@example.com"
now = int(time.time())
JWT = b64({"alg": "HS256", "typ": "JWT"}) + "." + b64({"sub": UID, "email": EMAIL, "role": "authenticated", "aud": "authenticated", "exp": now + 3600, "iat": now, "session_id": "s1"}) + ".sig"
USER = {"id": UID, "email": EMAIL, "aud": "authenticated", "role": "authenticated", "app_metadata": {"provider": "email"}, "user_metadata": {}, "created_at": "2026-12-09T00:00:00Z"}
SESSION = {"access_token": JWT, "token_type": "bearer", "expires_in": 3600, "expires_at": now + 3600, "refresh_token": "r1", "user": USER}
tick = [0]

def handle(route, request):
    u, m = request.url, request.method
    path = u.replace(SB, "")
    calls.append(f"{m} {path.split('?')[0]}")
    hdr = request.headers
    j = lambda body, status=200: route.fulfill(status=status, content_type="application/json", body=json.dumps(body), headers={"access-control-allow-origin": "*"})
    if m == "OPTIONS":
        return route.fulfill(status=200, headers={"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"})
    if path.startswith("/auth/v1/otp"): return j({})
    if path.startswith("/auth/v1/verify"):
        body = json.loads(request.post_data or "{}")
        if body.get("token") != "123456": return j({"code": 403, "error_code": "otp_expired", "msg": "Token has expired or is invalid"}, 403)
        return j(SESSION)
    if path.startswith("/auth/v1/user"): return j(USER)
    if path.startswith("/auth/v1/token"): return j(SESSION)
    if path.startswith("/auth/v1/logout"): return route.fulfill(status=204, headers={"access-control-allow-origin": "*"})
    if path.startswith("/rest/v1/user_state"):
        obj = "vnd.pgrst.object" in hdr.get("accept", "")
        if m == "GET":
            row = db.get(UID)
            rows = [{"data": row["data"], "updated_at": row["updated_at"]}] if row else []
            if obj:
                return j(rows[0]) if rows else j({"code": "PGRST116", "message": "0 rows"}, 406)
            return j(rows)
        if m == "POST":
            body = json.loads(request.post_data)
            body = body[0] if isinstance(body, list) else body
            tick[0] += 1
            ts = f"2026-12-09T12:00:{tick[0]:02d}.000000+00:00"
            db[body["user_id"]] = {"data": body["data"], "updated_at": ts}
            return j({"updated_at": ts} if obj else [{"updated_at": ts}], 201)
    return j({}, 404)

errs = []
def log(*a): print(*a, flush=True)
with sync_playwright() as p:
    b = p.chromium.launch()
    def device():
        ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        ctx.route(f"{SB}/**", handle)
        pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(2400)
        return pg
    # Dispositivo A: empieza sin cuenta, crea un hábito y luego entra
    A = device()
    A.get_by_label("Empezar", exact=True).click(); A.wait_for_timeout(300)
    A.get_by_label("Tu nombre").fill("Ronny"); A.get_by_label("Continuar").click(); A.wait_for_timeout(300)
    A.get_by_role("button", name="Correr una carrera").click(); A.wait_for_timeout(300); A.get_by_label("Continuar").click(); A.wait_for_timeout(600)
    A.get_by_label("Me olvido").click(); A.wait_for_timeout(600)
    A.get_by_label("Elegir Gym").click(); A.wait_for_timeout(300)
    A.get_by_label("Continuar con 1").click(); A.wait_for_timeout(600)
    A.get_by_label("Hoy no").click(); A.wait_for_timeout(1400)
    A.wait_for_timeout(500)
    if A.get_by_text("De momento, esto es una beta.").count(): A.get_by_label("Ahora no").click(); A.wait_for_timeout(500)
    A.get_by_label("Marcar Gym").click(); A.wait_for_timeout(600)
    log("A antes de entrar, llamadas a Supabase:", len([c for c in calls if "rest" in c]))
    A.get_by_role("tab", name="Perfil").click(); A.wait_for_timeout(500)
    A.screenshot(path=f"{OUT}/s1-perfil-sin-cuenta.png")
    A.get_by_label("Conectar tu cuenta").click(); A.wait_for_timeout(500)
    A.get_by_role("textbox", name="Email").fill("Ronny@Example.com"); A.get_by_label("Enviarme el código").click(); A.wait_for_timeout(600)
    A.screenshot(path=f"{OUT}/s2-codigo.png")
    A.get_by_role("textbox", name="Código").fill("999999"); A.get_by_label("Entrar").click(); A.wait_for_timeout(600)
    log("código malo muestra error:", A.get_by_text("Código incorrecto o caducado").count() == 1)
    A.get_by_role("textbox", name="Código").fill("123456"); A.get_by_label("Entrar").click(); A.wait_for_timeout(1500)
    remote = db.get(UID, {}).get("data", {})
    log("nube tras entrar A:", [h["name"] for h in remote.get("habits", [])], "marcas:", len(remote.get("marks", [])), "nombre:", remote.get("name"))
    A.get_by_label("Volver").first.click() if A.get_by_label("Volver").count() else None; A.wait_for_timeout(600)
    log("Prepara: cuenta hecha:", A.get_by_label("Conectar tu cuenta, hecho").count() == 1, "| 1 de 2:", A.get_by_text("1 de 2 hechos").count() == 1)
    A.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('tesela:v1'));s.installedAt=s.onboardedAt;localStorage.setItem('tesela:v1',JSON.stringify(s))})()")
    A.reload(); A.wait_for_timeout(2600); A.get_by_role("tab", name="Perfil").click(); A.wait_for_timeout(600)
    log("Prepara desaparece con todo hecho:", A.get_by_text("Prepara tu Tesela").count() == 0)
    A.screenshot(path=f"{OUT}/s3-perfil-con-cuenta.png")
    # Dispositivo B: entra con la misma cuenta desde la bienvenida
    B = device()
    B.get_by_label("Ya tengo cuenta").click(); B.wait_for_timeout(500)
    B.get_by_role("textbox", name="Email").fill("ronny@example.com"); B.get_by_label("Enviarme el código").click(); B.wait_for_timeout(500)
    B.get_by_role("textbox", name="Código").fill("123456"); B.get_by_label("Entrar").click(); B.wait_for_timeout(1800)
    log("B ve Gym marcado:", B.get_by_label("Desmarcar Gym").count() == 1, "| saludo Ronny:", B.evaluate("JSON.parse(localStorage.getItem('tesela:v1')).name")=="Ronny")
    B.screenshot(path=f"{OUT}/s4-B-hoy.png")
    # B crea un hábito; A lo recibe al volver a la app
    B.get_by_label("Crear hábito o meta").click(); B.wait_for_timeout(500); B.get_by_role("button", name="Un hábito", exact=True).last.click(); B.wait_for_timeout(600)
    B.get_by_label("Nombre").fill("Leer"); B.get_by_text("Crear", exact=True).last.click(); B.wait_for_timeout(2200)
    log("nube tras B:", [h["name"] for h in db[UID]["data"]["habits"]], "| metas en la nube:", [m["name"] for m in db[UID]["data"].get("metas", [])])
    A.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); A.wait_for_timeout(1500)
    A.get_by_role("tab", name="Hoy").click(); A.wait_for_timeout(700)
    log("A recibe Leer:", A.get_by_label("Marcar Leer").count() == 1)
    # A borra Gym; B lo pierde al sincronizar, y no reaparece
    A.get_by_label("Ver Gym").click(); A.wait_for_timeout(500)
    A.get_by_label("Borrar hábito").click(); A.wait_for_timeout(300)
    A.get_by_label("Borrar", exact=True).click(); A.wait_for_timeout(2200)
    B.reload(); B.wait_for_timeout(3000)
    log("B tras borrar en A, Gym ausente:", B.get_by_label("Marcar Gym").count() + B.get_by_label("Desmarcar Gym").count() == 0, "| Leer sigue:", B.get_by_label("Marcar Leer").count() == 1)
    # Cerrar sesión en B
    B.get_by_role("tab", name="Perfil").click(); B.wait_for_timeout(500)
    B.get_by_label("Cuenta", exact=True).click(); B.wait_for_timeout(500)
    B.screenshot(path=f"{OUT}/s5-cuenta.png")
    B.get_by_label("Cerrar sesión").first.click(); B.wait_for_timeout(300)
    B.get_by_label("Cerrar sesión").last.click(); B.wait_for_timeout(800)
    log("B sesión cerrada:", B.get_by_label("Enviarme el código").count() == 1)
    b.close()
print("errores:", errs)
