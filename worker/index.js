/* Serves the site's files and sends the contact form to the studio's inbox.
   CONTACT_TO is a secret on the Worker (Settings, Variables and Secrets), so the address never appears in this public repository. */
const TOPICS = {
  painting: 'A painting, drawing or print',
  commission: 'A commission',
  mural: 'A mural or wall finish',
  home: 'A home or interior project',
  furniture: 'Custom furniture',
  exhibition: 'An exhibition or press',
  other: 'Something else'
};
const LIMIT = { name: 120, email: 200, message: 6000 };
const reply = (status, body) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});
const oneLine = v => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();

async function contact(request, env) {
  if (request.method !== 'POST') return reply(405, { ok: false, error: 'method' });
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return reply(403, { ok: false, error: 'origin' });
  if (!/^application\/json\b/i.test(request.headers.get('content-type') || '')) return reply(415, { ok: false, error: 'type' });

  const raw = await request.text();
  if (raw.length > 20000) return reply(413, { ok: false, error: 'size' });
  let d;
  try { d = JSON.parse(raw); } catch { return reply(400, { ok: false, error: 'json' }); }
  if (!d || typeof d !== 'object') return reply(400, { ok: false, error: 'json' });

  /* the hidden field is only ever filled in by spam bots: answer as if it worked, send nothing */
  if (oneLine(d.website)) return reply(200, { ok: true });

  const name = oneLine(d.name).slice(0, LIMIT.name);
  const email = oneLine(d.email).slice(0, LIMIT.email);
  const topic = Object.hasOwn(TOPICS, d.topic) ? TOPICS[d.topic] : TOPICS.other;
  const message = String(d.message ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, LIMIT.message);
  if (!name || !message || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email)) return reply(400, { ok: false, error: 'fields' });

  if (env.LIMITER) {
    const { success } = await env.LIMITER.limit({ key: request.headers.get('cf-connecting-ip') || 'unknown' });
    if (!success) return reply(429, { ok: false, error: 'rate' });
  }
  if (!env.EMAIL || !env.CONTACT_TO) { console.error('contact form: EMAIL binding or CONTACT_TO is missing'); return reply(503, { ok: false, error: 'setup' }); }

  try {
    await env.EMAIL.send({
      from: { email: env.CONTACT_FROM, name: 'Sylesh Studio website' },
      to: env.CONTACT_TO,
      replyTo: { email, name },
      subject: `Website message from ${name}: ${topic}`,
      text: `${message}\n\n--\nFrom: ${name}\nEmail: ${email}\nAbout: ${topic}\n\nReply to this email to answer ${name} directly.\n`
    });
  } catch (e) {
    console.error('contact form: send failed', e && (e.code || e.message));
    return reply(502, { ok: false, error: 'send' });
  }
  return reply(200, { ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), { pathname } = url;
    /* one public address: www and plain http both lead to https://syleshstudio.com */
    if (request.method === 'GET' && /(^|\.)syleshstudio\.com$/.test(url.hostname) && (url.hostname !== 'syleshstudio.com' || url.protocol === 'http:')) {
      return Response.redirect(`https://syleshstudio.com${pathname}${url.search}`, 301);
    }
    if (pathname === '/api/contact') return contact(request, env);
    if (pathname.startsWith('/api/')) return reply(404, { ok: false, error: 'not found' });
    return env.ASSETS.fetch(request);
  }
};
