// Vercel Function: lưu lịch trình ngày cưới trong Upstash Redis.
// GET /api/schedule  -> danh sách [["14:00","Đón dâu"], ...] (công khai)
// PUT /api/schedule  -> lưu lịch trình mới, cần header x-admin-password khớp biến ADMIN_PASSWORD
const findEnv = re => { const k = Object.keys(process.env).find(n => re.test(n)); return k ? process.env[k] : undefined; };
const U = findEnv(/^(.*_)?(KV_REST_API_URL|UPSTASH_REDIS_REST_URL)$/);
const T = findEnv(/^(.*_)?(KV_REST_API_TOKEN|UPSTASH_REDIS_REST_TOKEN)$/);
const redis = async (...cmd) => {
  const r = await fetch(U, { method: 'POST', headers: { Authorization: 'Bearer ' + T, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
};
const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const clean = a => (Array.isArray(a) ? a : []).slice(0, 30).map(s => [str(s && s[0], 10), str(s && s[1], 120)]).filter(s => s[1]);
const parse = raw => { try { return JSON.parse(raw); } catch (e) { return null; } };

module.exports = async (req, res) => {
  if (!U || !T) return res.status(503).json({ error: 'Chưa kết nối kho dữ liệu Upstash Redis cho dự án này.' });
  try {
    if (req.method === 'GET') {
      res.setHeader('Cache-Control', 'public, s-maxage=20, stale-while-revalidate=60');
      const v = await redis('GET', 'schedule');
      if (v !== null) return res.status(200).json(clean(parse(v)));
      const old = parse(await redis('GET', 'wedding-config'));   // lấy lịch trình đã lưu ở phiên bản trước (nếu có)
      return res.status(200).json(old ? clean(old.schedule) : []);
    }
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'PUT' && req.method !== 'POST') { res.setHeader('Allow', 'GET, PUT'); return res.status(405).json({ error: 'Không hỗ trợ.' }); }
    const ip = String(req.headers['x-forwarded-for'] || 'x').split(',')[0].trim(), fk = 'fail:' + ip;
    const fails = Number(await redis('GET', fk));
    if (fails >= 8) return res.status(429).json({ error: 'Nhập sai quá nhiều lần, hãy đợi 15 phút rồi thử lại.' });
    const pw = process.env.ADMIN_PASSWORD;
    if (!pw || req.headers['x-admin-password'] !== pw) {
      await redis('INCR', fk); await redis('EXPIRE', fk, 900);
      return res.status(401).json({ error: 'Sai mật khẩu quản trị.' });
    }
    if (fails > 0) await redis('DEL', fk);
    const body = typeof req.body === 'string' ? parse(req.body) : req.body;
    const list = Array.isArray(body) ? body : body && body.schedule;
    if (!Array.isArray(list)) return res.status(400).json({ error: 'Dữ liệu không hợp lệ.' });
    await redis('SET', 'schedule', JSON.stringify(clean(list)));
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: 'Lỗi máy chủ, bạn thử lại sau.' });
  }
};
