// Avisos de Tesela. «save»/«delete»: el móvil guarda su lista. «tick»: el reloj (cada 5 min) envía los que tocan.
// Dos tipos en la lista: recordatorios de hábito («Hoy toca Correr.», cada día que toca) y avisos de un día
// concreto con su texto («Tu bonsái de diciembre está listo.», «Mañana es Media maratón.»).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-cron",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

let cfg: Record<string, string> | null = null;
async function config() {
  if (cfg) return cfg;
  const { data } = await db.from("push_config").select("key,value");
  cfg = Object.fromEntries((data ?? []).map((r: any) => [r.key, r.value]));
  webpush.setVapidDetails(cfg.subject, cfg.vapid_public, cfg.vapid_private);
  return cfg;
}

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const validTz = (tz: string) => { try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; } };

function clean(body: any) {
  const sub = body?.sub;
  if (!sub || typeof sub.endpoint !== "string" || !sub.endpoint.startsWith("https://") || sub.endpoint.length > 1000 || !sub.keys?.p256dh || !sub.keys?.auth) return null;
  const tz = typeof body.tz === "string" && validTz(body.tz) ? body.tz : "Europe/Madrid";
  const reminders = (Array.isArray(body.reminders) ? body.reminders : []).slice(0, 60).filter((r: any) => typeof r?.id === "string" && typeof r?.time === "string" && HORA.test(r.time))
    .map((r: any) => typeof r.text === "string" && typeof r.date === "string" && FECHA.test(r.date)
      ? { id: r.id.slice(0, 64), time: r.time, date: r.date, text: r.text.slice(0, 120) }
      : { id: r.id.slice(0, 64), name: String(r.name ?? "").slice(0, 60), time: r.time,
          skip: (Array.isArray(r.skip) ? r.skip : []).filter((d: any) => typeof d === "string" && FECHA.test(d)).slice(0, 14),
          ...(Array.isArray(r.days) ? { days: r.days.filter((n: any) => Number.isInteger(n) && n >= 0 && n <= 6).slice(0, 7) } : {}) });
  return { endpoint: sub.endpoint, sub: { endpoint: sub.endpoint, keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) } }, tz, reminders };
}

// Fecha, minuto del día y día de la semana (0 = lunes) en la zona del móvil
function local(tz: string, now: Date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now).map((x) => [x.type, x.value]));
  const date = `${p.year}-${p.month}-${p.day}`;
  const wd = (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7;
  return { date, min: Number(p.hour) * 60 + Number(p.minute), wd };
}
const lista = (n: string[]) => (n.length <= 1 ? n.join("") : `${n.slice(0, -1).join(", ")} y ${n[n.length - 1]}`);
const inWindow = (time: string, min: number) => { const [h, m] = time.split(":").map(Number); const t = h * 60 + m; return min >= t && min < t + 15; };

async function tick() {
  await config();
  const now = new Date();
  const { data: rows } = await db.from("push_subs").select("*");
  let sent = 0, gone = 0;
  for (const row of rows ?? []) {
    const { date, min, wd } = local(row.tz, now);
    const was = row.sent ?? {};
    const all = row.reminders ?? [];
    const due = all.filter((r: any) => !r.text && inWindow(r.time, min) && was[r.id] !== date && !(r.skip ?? []).includes(date) && (!r.days || r.days.includes(wd)));
    const notes = all.filter((r: any) => r.text && r.date === date && inWindow(r.time, min) && was[r.id] !== date);
    const msgs = [
      ...(due.length ? [{ ids: due.map((r: any) => r.id), body: { title: "Tesela", body: `Hoy toca ${lista(due.map((r: any) => r.name))}.`, tag: `tesela-${date}-${due.map((r: any) => r.id).join("-")}` } }] : []),
      ...notes.map((r: any) => ({ ids: [r.id], body: { title: "Tesela", body: r.text, tag: `tesela-${r.id}` } })),
    ];
    if (!msgs.length) continue;
    const next = { ...was };
    let dead = false;
    for (const m of msgs) {
      try {
        await webpush.sendNotification(row.sub, JSON.stringify(m.body), { TTL: 3600 });
        sent++;
        m.ids.forEach((id: string) => { next[id] = date; });
      } catch (e: any) {
        if (e?.statusCode === 404 || e?.statusCode === 410) { dead = true; break; }
        console.error("push", e?.statusCode, e?.body ?? String(e));
      }
    }
    if (dead) { await db.from("push_subs").delete().eq("endpoint", row.endpoint); gone++; }
    else {
      // se olvida lo enviado hace más de 3 días
      const cut = new Date(Date.parse(`${date}T12:00:00Z`) - 3 * 86400000).toISOString().slice(0, 10);
      const keep = Object.fromEntries(Object.entries(next).filter(([, v]) => String(v) >= cut));
      await db.from("push_subs").update({ sent: keep }).eq("endpoint", row.endpoint);
    }
  }
  return { rows: rows?.length ?? 0, sent, gone };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let body: any = {};
  try { body = await req.json(); } catch { return json({ error: "json" }, 400); }
  if (body.action === "tick") {
    const c = await config();
    if (req.headers.get("x-cron") !== c.cron) return json({ error: "forbidden" }, 403);
    return json(await tick());
  }
  const row = clean(body);
  if (!row) return json({ error: "sub" }, 400);
  if (body.action === "delete") {
    await db.from("push_subs").delete().eq("endpoint", row.endpoint);
    return json({ ok: true });
  }
  if (body.action === "save") {
    // conserva lo ya enviado para no repetir
    const { data: old } = await db.from("push_subs").select("sent").eq("endpoint", row.endpoint).maybeSingle();
    const { error } = await db.from("push_subs").upsert({ ...row, sent: old?.sent ?? {}, updated_at: new Date().toISOString() });
    if (error) return json({ error: error.message }, 500);
    return json({ ok: true, reminders: row.reminders.length });
  }
  return json({ error: "action" }, 400);
});
