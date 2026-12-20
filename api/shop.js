// Vercel serverless function. Needs env vars: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (the SECRET key).
const { createClient } = require("@supabase/supabase-js");
module.exports = async function (req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return res.status(500).json({ error: "Server keys are not set in Vercel" });
  const sb = createClient(url, key, { auth: { persistSession: false } });
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  const u = await sb.auth.getUser(token);
  if (u.error || !u.data.user) return res.status(401).json({ error: "Please login again" });
  const a = await sb.from("admins").select("user_id").eq("user_id", u.data.user.id).maybeSingle();
  if (a.error) return res.status(500).json({ error: "Database access problem: " + a.error.message });
  if (!a.data) return res.status(403).json({ error: "Admins only" });
  const b = req.body || {};
  try {
    if (b.action === "password") {
      if (!b.password || b.password.length < 8) return res.status(400).json({ error: "Password needs 8+ characters" });
      const s = await sb.from("shops").select("owner_id").eq("id", b.shop_id).single();
      if (s.error) return res.status(404).json({ error: "Shop not found" });
      const r = await sb.auth.admin.updateUserById(s.data.owner_id, { password: b.password });
      if (r.error) return res.status(400).json({ error: r.error.message });
      return res.json({ ok: true });
    }
    const name = String(b.name || "").trim(), slug = String(b.slug || "").trim().toLowerCase(), email = String(b.email || "").trim().toLowerCase();
    let wa = String(b.wa || "").replace(/\D/g, ""); if (wa.length === 11 && wa[0] === "0") wa = wa.slice(1); if (wa.length === 10) wa = "91" + wa;
    const upi = String(b.upi || "").trim();
    if (!name || !/^[a-z0-9-]{3,40}$/.test(slug)) return res.status(400).json({ error: "Name and a link name (a-z, 0-9, -) are required" });
    if (!/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(email)) return res.status(400).json({ error: "Enter a valid email address" });
    if (!b.password || b.password.length < 8) return res.status(400).json({ error: "Password needs 8+ characters" });
    if (!/^91[6-9]\d{9}$/.test(wa)) return res.status(400).json({ error: "WhatsApp must be a valid 10-digit Indian mobile number" });
    if (upi && !/^[a-z0-9._-]{2,}@[a-z][a-z0-9]+$/i.test(upi)) return res.status(400).json({ error: "UPI ID looks wrong (example: name@ybl)" });
    const c = await sb.auth.admin.createUser({ email, password: b.password, email_confirm: true });
    if (c.error) return res.status(400).json({ error: c.error.message });
    const ins = await sb.from("shops").insert({ owner_id: c.data.user.id, owner_email: email, slug, name, wa_number: wa, upi_id: upi || null }).select("id").single();
    if (ins.error) { await sb.auth.admin.deleteUser(c.data.user.id); return res.status(400).json({ error: ins.error.message }); }
    return res.json({ ok: true, id: ins.data.id });
  } catch (e) { return res.status(500).json({ error: "Server error" }); }
};
