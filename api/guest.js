// Vercel Function: sổ lưu bút và xác nhận tham dự, lưu trong Upstash Redis.
// GET    /api/guest?type=wishes          -> danh sách lời chúc (công khai)
// GET    /api/guest?type=rsvp            -> danh sách xác nhận tham dự (cần mật khẩu quản trị)
// POST   /api/guest  {type:'wish'|'rsvp', ...} -> khách gửi lời chúc / xác nhận
// DELETE /api/guest?type=wishes|rsvp&id=  -> xóa một mục (cần mật khẩu quản trị)
const findEnv = re => { const k = Object.keys(process.env).find(n => re.test(n)); return k ? process.env[k] : undefined; };
const U = findEnv(/^(.*_)?(KV_REST_API_URL|UPSTASH_REDIS_REST_URL)$/);
const T = findEnv(/^(.*_)?(KV_REST_API_TOKEN|UPSTASH_REDIS_REST_TOKEN)$/);
const KEYS = { wishes: 'wishes', rsvp: 'rsvp' };

const redis = async (...cmd) => {
  const r = await fetch(U, { method: 'POST', headers: { Authorization: 'Bearer ' + T, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
};
const str = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
const ipOf = req => String(req.headers['x-forwarded-for'] || 'x').split(',')[0].trim();
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const parse = raw => { try { return JSON.parse(raw); } catch (e) { return null; } };

async function isAdmin(req, res) {
  const fk = 'fail:' + ipOf(req);
  if (Number(await redis('GET', fk)) >= 8) { res.status(429).json({ error: 'Nhập sai quá nhiều lần, hãy đợi 15 phút rồi thử lại.' }); return false; }
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || req.headers['x-admin-password'] !== pw) {
    await redis('INCR', fk); await redis('EXPIRE', fk, 900);
    res.status(401).json({ error: 'Sai mật khẩu quản trị.' }); return false;
  }
  await redis('DEL', fk);
  return true;
}

module.exports = async (req, res) => {
  if (!U || !T) return res.status(503).json({ error: 'Chưa kết nối kho dữ liệu.' });
  try {
    const q = req.query || {};
    const key = KEYS[q.type];

    if (req.method === 'GET') {
      if (!key) return res.status(400).json({ error: 'Thiếu loại dữ liệu.' });
      if (key === 'rsvp') {
        res.setHeader('Cache-Control', 'no-store');
        if (!(await isAdmin(req, res))) return;
      } else {
        res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=30');
      }
      const rows = (await redis('LRANGE', key, 0, key === 'wishes' ? 99 : 999)) || [];
      return res.status(200).json(rows.map(parse).filter(Boolean));
    }

    res.setHeader('Cache-Control', 'no-store');

    if (req.method === 'POST') {
      const ip = ipOf(req), rk = 'rl:' + ip;
      const n = await redis('INCR', rk);
      if (n === 1) await redis('EXPIRE', rk, 600);
      if (n > 6) return res.status(429).json({ error: 'Bạn gửi hơi nhiều, hãy thử lại sau ít phút nhé.' });
      const b = typeof req.body === 'string' ? parse(req.body) : req.body;
      if (!b || typeof b !== 'object') return res.status(400).json({ error: 'Dữ liệu không hợp lệ.' });
      if (b.type === 'wish') {
        const name = str(b.name, 40), text = str(b.text, 300);
        if (!name || !text) return res.status(400).json({ error: 'Vui lòng nhập tên và lời chúc.' });
        const item = { id: newId(), name, text, ts: Date.now() };
        await redis('LPUSH', 'wishes', JSON.stringify(item));
        await redis('LTRIM', 'wishes', 0, 499);
        return res.status(200).json({ ok: true, item });
      }
      if (b.type === 'rsvp') {
        const name = str(b.name, 60);
        if (!name) return res.status(400).json({ error: 'Vui lòng nhập họ tên.' });
        const item = { id: newId(), name, attend: b.attend === 'no' ? 'no' : 'yes', guests: str(b.guests, 20), ts: Date.now() };
        await redis('LPUSH', 'rsvp', JSON.stringify(item));
        await redis('LTRIM', 'rsvp', 0, 999);
        return res.status(200).json({ ok: true });
      }
      return res.status(400).json({ error: 'Loại dữ liệu không hợp lệ.' });
    }

    if (req.method === 'DELETE') {
      if (!key || !q.id) return res.status(400).json({ error: 'Thiếu thông tin cần xóa.' });
      if (!(await isAdmin(req, res))) return;
      const rows = (await redis('LRANGE', key, 0, -1)) || [];
      const hit = rows.find(r => { const o = parse(r); return o && o.id === q.id; });
      if (hit) await redis('LREM', key, 0, hit);
      return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ error: 'Không hỗ trợ.' });
  } catch (e) {
    return res.status(500).json({ error: 'Lỗi máy chủ, bạn thử lại sau.' });
  }
};
