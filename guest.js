// Vercel Function: sổ lưu bút (có duyệt) và xác nhận tham dự, lưu trong Upstash Redis.
// Khách:  POST {type:'wish'|'rsvp'}   GET ?type=wishes (chỉ lời chúc đã duyệt)
// Admin (header x-admin-password):
//   GET ?type=pending|blocked|rsvp      POST {type:'approve'|'reject'|'unblock'|'rsvp-accept',id[,hours]}
//   DELETE ?type=wishes|rsvp|pending&id=
const crypto = require('crypto');
const findEnv = re => { const k = Object.keys(process.env).find(n => re.test(n)); return k ? process.env[k] : undefined; };
const U = findEnv(/^(.*_)?(KV_REST_API_URL|UPSTASH_REDIS_REST_URL)$/);
const T = findEnv(/^(.*_)?(KV_REST_API_TOKEN|UPSTASH_REDIS_REST_TOKEN)$/);
const PENDING = 'wishes:pending';
const redis = async (...cmd) => {
  const r = await fetch(U, { method: 'POST', headers: { Authorization: 'Bearer ' + T, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
};
const str = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
const ipOf = req => String(req.headers['x-forwarded-for'] || 'x').split(',')[0].trim();
// Chỉ lưu bản băm của IP (không lưu IP gốc)
const hashIp = req => crypto.createHash('sha256').update(ipOf(req) + '|' + (process.env.ADMIN_PASSWORD || '')).digest('hex').slice(0, 20);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const parse = raw => { try { return JSON.parse(raw); } catch (e) { return null; } };
const hasLink = t => /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|vn|xyz|info|top|ru|cn|me|io)\b)/i.test(t);

async function isAdmin(req, res) {
  const fk = 'fail:' + ipOf(req);
  const fails = Number(await redis('GET', fk));
  if (fails >= 8) { res.status(429).json({ error: 'Nhập sai quá nhiều lần, hãy đợi 15 phút rồi thử lại.' }); return false; }
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || req.headers['x-admin-password'] !== pw) {
    await redis('INCR', fk); await redis('EXPIRE', fk, 900);
    res.status(401).json({ error: 'Sai mật khẩu quản trị.' }); return false;
  }
  if (fails > 0) await redis('DEL', fk);
  return true;
}
async function findPending(id) {
  const rows = (await redis('LRANGE', PENDING, 0, -1)) || [];
  const raw = rows.find(r => { const o = parse(r); return o && o.id === id; });
  return raw ? { raw, o: parse(raw) } : null;
}

module.exports = async (req, res) => {
  if (!U || !T) return res.status(503).json({ error: 'Chưa kết nối kho dữ liệu.' });
  try {
    const q = req.query || {};
    if (req.method === 'GET') {
      if (q.type === 'wishes') {
        res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=30');
        return res.status(200).json(((await redis('LRANGE', 'wishes', 0, 99)) || []).map(parse).filter(Boolean));
      }
      res.setHeader('Cache-Control', 'no-store');
      if (!['pending', 'blocked', 'rsvp'].includes(q.type)) return res.status(400).json({ error: 'Thiếu loại dữ liệu.' });
      if (!(await isAdmin(req, res))) return;
      if (q.type === 'rsvp') return res.status(200).json(((await redis('LRANGE', 'rsvp', 0, 999)) || []).map(parse).filter(Boolean));
      if (q.type === 'pending') return res.status(200).json(((await redis('LRANGE', PENDING, 0, -1)) || []).map(parse).filter(Boolean).map(w => ({ id: w.id, name: w.name, text: w.text, ts: w.ts, tag: String(w.h || '').slice(0, 4) })));
      const flat = (await redis('HGETALL', 'blocked')) || [], out = [];
      for (let i = 0; i < flat.length; i += 2) {
        const v = parse(flat[i + 1]);
        if (v && v.until > Date.now()) out.push({ id: flat[i], name: v.name, until: v.until, tag: String(v.h).slice(0, 4) });
        else await redis('HDEL', 'blocked', flat[i]);
      }
      return res.status(200).json(out);
    }

    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'POST') {
      const b = typeof req.body === 'string' ? parse(req.body) : req.body;
      if (!b || typeof b !== 'object') return res.status(400).json({ error: 'Dữ liệu không hợp lệ.' });

      if (['approve', 'reject', 'unblock', 'rsvp-accept'].includes(b.type)) {
        if (!(await isAdmin(req, res))) return;
        if (b.type === 'unblock') {
          const v = parse(await redis('HGET', 'blocked', String(b.id)));
          if (v) await redis('DEL', 'ipb:' + v.h);
          await redis('HDEL', 'blocked', String(b.id));
          return res.status(200).json({ ok: true });
        }
        if (b.type === 'rsvp-accept') {   // admin chấp nhận một lượt xác nhận tham dự
          const rows = (await redis('LRANGE', 'rsvp', 0, -1)) || [];
          const i = rows.findIndex(r => { const o = parse(r); return o && o.id === String(b.id); });
          if (i < 0) return res.status(404).json({ error: 'Không tìm thấy lượt xác nhận này.' });
          const o = parse(rows[i]); o.status = 'accepted';
          await redis('LSET', 'rsvp', i, JSON.stringify(o));
          return res.status(200).json({ ok: true });
        }
        const p = await findPending(String(b.id));
        if (!p) return res.status(404).json({ error: 'Không tìm thấy lời chúc (có thể đã được xử lý).' });
        await redis('LREM', PENDING, 0, p.raw);
        if (b.type === 'approve') {
          await redis('LPUSH', 'wishes', JSON.stringify({ id: p.o.id, name: p.o.name, text: p.o.text, ts: p.o.ts }));
          await redis('LTRIM', 'wishes', 0, 499);
          await redis('SET', 'ipw:' + p.o.h, 'a', 'EX', 7776000);   // đã được duyệt: IP này không viết thêm
        } else {
          const hours = Math.min(720, Math.max(1, Number(b.hours) || 24));
          await redis('SET', 'ipb:' + p.o.h, '1', 'EX', hours * 3600);   // chặn viết lời chúc trong thời gian đã chọn
          await redis('DEL', 'ipw:' + p.o.h);                            // hết hạn chặn thì được viết lại
          await redis('HSET', 'blocked', p.o.id, JSON.stringify({ h: p.o.h, name: p.o.name, until: Date.now() + hours * 3600e3 }));
        }
        return res.status(200).json({ ok: true });
      }

      if (b.type === 'wish') {
        const name = str(b.name, 40), text = str(b.text, 300);
        if (!name || !text) return res.status(400).json({ error: 'Vui lòng nhập tên và lời chúc.' });
        if (hasLink(name + ' ' + text)) return res.status(400).json({ error: 'Lời chúc không được chứa đường link.' });
        const h = hashIp(req);
        const [blocked, state] = await redis('MGET', 'ipb:' + h, 'ipw:' + h);
        if (blocked) return res.status(403).json({ error: 'Bạn tạm thời chưa thể gửi lời chúc. Vui lòng thử lại sau.' });
        if (state) return res.status(409).json({ error: state === 'a' ? 'Lời chúc của bạn đã có trong sổ lưu bút rồi, cảm ơn bạn!' : 'Lời chúc của bạn đang chờ duyệt, cảm ơn bạn!' });
        if (!(await redis('SET', 'ipw:' + h, 'p', 'NX', 'EX', 604800))) return res.status(409).json({ error: 'Lời chúc của bạn đang chờ duyệt, cảm ơn bạn!' });
        await redis('LPUSH', PENDING, JSON.stringify({ id: newId(), name, text, ts: Date.now(), h }));
        await redis('LTRIM', PENDING, 0, 99);
        return res.status(200).json({ ok: true, pending: true });
      }

      if (b.type === 'rsvp') {
        const rk = 'rr:' + ipOf(req), n = await redis('INCR', rk);
        if (n === 1) await redis('EXPIRE', rk, 600);
        if (n > 6) return res.status(429).json({ error: 'Bạn gửi hơi nhiều, hãy thử lại sau ít phút nhé.' });
        const name = str(b.name, 60);
        if (!name) return res.status(400).json({ error: 'Vui lòng nhập họ tên.' });
        await redis('LPUSH', 'rsvp', JSON.stringify({ id: newId(), name, attend: b.attend === 'no' ? 'no' : 'yes', guests: str(b.guests, 20), status: 'pending', ts: Date.now() }));
        await redis('LTRIM', 'rsvp', 0, 999);
        return res.status(200).json({ ok: true });
      }
      return res.status(400).json({ error: 'Loại dữ liệu không hợp lệ.' });
    }

    if (req.method === 'DELETE') {
      const key = { wishes: 'wishes', rsvp: 'rsvp', pending: PENDING }[q.type];
      if (!key || !q.id) return res.status(400).json({ error: 'Thiếu thông tin cần xóa.' });
      if (!(await isAdmin(req, res))) return;
      const rows = (await redis('LRANGE', key, 0, -1)) || [];
      const raw = rows.find(r => { const o = parse(r); return o && o.id === q.id; });
      if (raw) {
        await redis('LREM', key, 0, raw);
        if (key === PENDING) { const o = parse(raw); if (o && o.h) await redis('DEL', 'ipw:' + o.h); }   // xóa không chặn: IP được viết lại
      }
      return res.status(200).json({ ok: true });
    }
    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ error: 'Không hỗ trợ.' });
  } catch (e) {
    return res.status(500).json({ error: 'Lỗi máy chủ, bạn thử lại sau.' });
  }
};
