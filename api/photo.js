// Vercel Function: lưu và phát ảnh (đã thu nhỏ ngay trên máy người tải) trong Upstash Redis.
// GET    /api/photo?id=ID[&v=thumb]  -> ảnh JPEG (công khai)
// GET    /api/photo?list=album       -> danh sách mã ảnh trong album (công khai)
// POST   /api/photo  {kind:'single'|'album', full:<base64>, thumb:<base64>}  (cần mật khẩu quản trị)
// DELETE /api/photo?id=ID            -> xóa ảnh (cần mật khẩu quản trị)
const findEnv = re => { const k = Object.keys(process.env).find(n => re.test(n)); return k ? process.env[k] : undefined; };
const U = findEnv(/^(.*_)?(KV_REST_API_URL|UPSTASH_REDIS_REST_URL)$/);
const T = findEnv(/^(.*_)?(KV_REST_API_TOKEN|UPSTASH_REDIS_REST_TOKEN)$/);
const MAX_B64 = 900000, ALBUM_MAX = 200;

const redis = async (...cmd) => {
  const r = await fetch(U, { method: 'POST', headers: { Authorization: 'Bearer ' + T, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
};
const ipOf = req => String(req.headers['x-forwarded-for'] || 'x').split(',')[0].trim();
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const validId = s => typeof s === 'string' && /^[a-z0-9]{6,30}$/.test(s);
const validJpeg = s => typeof s === 'string' && s.length > 100 && s.length <= MAX_B64 && s.startsWith('/9j/') && /^[A-Za-z0-9+/]+={0,2}$/.test(s);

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
    if (req.method === 'GET') {
      if (q.list === 'album') {
        res.setHeader('Cache-Control', 'public, s-maxage=20, stale-while-revalidate=60');
        return res.status(200).json((await redis('LRANGE', 'album', 0, -1)) || []);
      }
      if (!validId(q.id)) return res.status(404).end();
      let b64 = q.v === 'thumb' ? await redis('GET', 'thumb:' + q.id) : null;
      if (!b64) b64 = await redis('GET', 'photo:' + q.id);
      if (!b64) { res.setHeader('Cache-Control', 'no-store'); return res.status(404).end(); }
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.status(200).send(Buffer.from(b64, 'base64'));
    }

    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'POST') {
      if (!(await isAdmin(req, res))) return;
      const b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (!b || !validJpeg(b.full)) return res.status(400).json({ error: 'Ảnh không hợp lệ hoặc quá lớn.' });
      const album = b.kind === 'album';
      if (album && Number(await redis('LLEN', 'album')) >= ALBUM_MAX) return res.status(400).json({ error: 'Album đã đầy (' + ALBUM_MAX + ' ảnh), hãy xóa bớt ảnh cũ.' });
      const id = newId();
      await redis('SET', 'photo:' + id, b.full);
      if (validJpeg(b.thumb)) await redis('SET', 'thumb:' + id, b.thumb);
      if (album) await redis('RPUSH', 'album', id);
      return res.status(200).json({ ok: true, id });
    }
    if (req.method === 'DELETE') {
      if (!(await isAdmin(req, res))) return;
      if (!validId(q.id)) return res.status(400).json({ error: 'Mã ảnh không hợp lệ.' });
      await redis('LREM', 'album', 0, q.id);
      await redis('DEL', 'photo:' + q.id);
      await redis('DEL', 'thumb:' + q.id);
      return res.status(200).json({ ok: true });
    }
    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ error: 'Không hỗ trợ.' });
  } catch (e) {
    return res.status(500).json({ error: 'Lỗi máy chủ, bạn thử lại sau.' });
  }
};
