import { router, json, error, db, storage, requireAuth, requireAdminEmailAllowlist } from '@appdeploy/sdk';

const ADMIN_EMAILS = ['tabiepeter58@gmail.com', 'p.tabiegh@gmail.com'];
const ARTICLES = 'unitimes_articles';
const CATEGORIES = 'unitimes_categories';
const BUILT_INS = ['General', 'KNUST', 'Other Campus', 'Scholarship', 'Trends'];
const CURSOR_PATH = 'system/publish-scheduled-cursor.json';
const ARTICLE_TAGS = new Set(['p','div','span','br','hr','h1','h2','h3','h4','h5','h6','strong','b','em','i','u','s','strike','ul','ol','li','blockquote','pre','code','a','img','table','caption','thead','tbody','tfoot','tr','th','td','button','nav','section','article','aside','figure','figcaption','small','mark','sup','sub','dl','dt','dd','details','summary']);
const ARTICLE_ATTRS = new Set(['class','id','style','title','href','src','alt','target','rel','width','height','colspan','rowspan','scope','loading','align','role','type','disabled','open','start','value','datetime']);
function safeCssDeclarations(value: string) {
  return value.split(';').map(part => part.trim()).filter(part => {
    const colon = part.indexOf(':');
    if (colon < 1) return false;
    const property = part.slice(0, colon).trim();
    const content = part.slice(colon + 1).trim();
    return /^[a-z-]+$/i.test(property) && !!content &&
      !/(url\s*\(|expression\s*\(|javascript:|behavior\s*:|-moz-binding|position\s*:\s*(fixed|sticky))/i.test(content);
  }).join(';');
}
function safeArticleStylesheet(value: string) {
  if (/@import|url\s*\(|expression\s*\(|javascript:|behavior\s*:|-moz-binding/i.test(value)) return '';
  return value.replace(/([^{}]+)\{([^{}]*)\}/g, (_rule, selector: string, declarations: string) => {
    if (selector.trim().startsWith('@')) return '';
    const safeDeclarations = safeCssDeclarations(declarations);
    if (!safeDeclarations) return '';
    const scoped = selector.split(',').map(item => {
      const clean = item.trim();
      if (!clean) return '';
      if (/^(html|body|:root)(?=\b|[.#:[\s])/i.test(clean)) return clean.replace(/^(html|body|:root)/i, ':is(.article-body,.preview-rich-body)');
      return ':is(.article-body,.preview-rich-body) ' + clean;
    }).filter(Boolean).join(', ');
    return scoped ? scoped + '{' + safeDeclarations + '}' : '';
  });
}
function sanitizeArticleHtml(input: string) {
  let html = input.replace(/<(script|iframe|object|embed|form|svg|math)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  const styles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)]
    .map(match => safeArticleStylesheet(match[1])).filter(Boolean);
  html = html.replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, '');
  html = html.replace(/<!--([\s\S]*?)-->/g, '');
  html = html.replace(/<\/?([a-z][a-z0-9-]*)\b([^>]*)>/gi, (tag, name: string, rawAttrs: string) => {
    const tagName = name.toLowerCase();
    if (!ARTICLE_TAGS.has(tagName)) return '';
    const closing = /^<\//.test(tag);
    if (closing) return ['br','hr','img'].includes(tagName) ? '' : '</' + tagName + '>';
    let attrs = '';
    rawAttrs.replace(/([a-z_:][a-z0-9:._-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/gi, (_attr, rawName: string, doubleValue?: string, singleValue?: string, bareValue?: string) => {
      const key = rawName.toLowerCase();
      const value = doubleValue ?? singleValue ?? bareValue ?? '';
      if (key.startsWith('on') || (!ARTICLE_ATTRS.has(key) && !key.startsWith('aria-') && !key.startsWith('data-'))) return '';
      if ((key === 'href' || key === 'src') && /^\s*(?:javascript:|data:|vbscript:)/i.test(value)) return '';
      if (key === 'style') {
        const safe = safeCssDeclarations(value);
        if (safe) attrs += ' style="' + safe.replace(/&/g,'&amp;').replace(/"/g,'&quot;') + '"';
      } else {
        attrs += ' ' + key + '="' + value.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;') + '"';
      }
      return '';
    });
    return '<' + tagName + attrs + (['br','hr','img'].includes(tagName) ? '/>' : '>');
  });
  return (styles.length ? '<style>' + styles.join('\n') + '</style>' : '') + html;
}
type Article = { id: string; slug: string; title: string; category: string; excerpt: string; body: string; author: string; image: string; imageAlt: string; status: 'draft' | 'scheduled' | 'published'; publishAt: string | null; createdAt: string; updatedAt: string; publishedAt: string | null; seoTitle: string; metaDescription: string; canonicalUrl: string };
const admin = [requireAuth(), requireAdminEmailAllowlist(ADMIN_EMAILS)];
const str = (v: unknown, max = 20000) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const slugify = (v: string) => v.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const isStorageRef = (v: string) => v.startsWith('storage://');
const storagePath = (v: string) => isStorageRef(v) ? v.slice('storage://'.length) : '';
async function signedUrl(path: string) {
  if (!path) return '';
  const [item] = await storage.url([path]);
  return item?.url || '';
}
function decodeEscapedHtml(value: string) {
  return value.replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/&#(\d+);/g, (_m, code: string) => String.fromCodePoint(Math.min(0x10ffff, Number(code)))).replace(/&#x([0-9a-f]+);/gi, (_m, code: string) => String.fromCodePoint(Math.min(0x10ffff, parseInt(code, 16)))).replace(/&amp;/gi, '&');
}
function htmlEscape(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\"/g, '&quot;').replace(/'/g, '&#39;');
}
function effectiveArticleSlug(article: Article) {
  const titleSlug = slugify(article.title);
  if (article.slug.length === 100 && titleSlug.length > 100 && titleSlug.startsWith(article.slug)) return titleSlug;
  return article.slug;
}
async function findPublishedArticle(requestedSlug: string) {
  let nextToken: string | undefined;
  const prefixMatches: Article[] = [];
  for (let pageNumber = 0; pageNumber < 50; pageNumber += 1) {
    const page = await db.list<Article>(ARTICLES, { limit: 100, nextToken });
    const published = page.items.filter(article => article.status === 'published');
    const exact = published.find(article => article.slug === requestedSlug || effectiveArticleSlug(article) === requestedSlug);
    if (exact) return exact;
    for (const article of published) {
      if (article.slug && requestedSlug.startsWith(article.slug)) prefixMatches.push(article);
    }
    if (!page.nextToken) break;
    nextToken = page.nextToken;
  }
  return prefixMatches.length === 1 ? prefixMatches[0] : null;
}
async function uniqueArticleSlug(baseSlug: string) {
  const used = new Set<string>();
  let nextToken: string | undefined;
  for (let pageNumber = 0; pageNumber < 50; pageNumber += 1) {
    const page = await db.list<Article>(ARTICLES, { limit: 100, nextToken });
    page.items.forEach(article => {
      used.add(article.slug);
      used.add(effectiveArticleSlug(article));
    });
    if (!page.nextToken) break;
    nextToken = page.nextToken;
  }
  if (!used.has(baseSlug)) return baseSlug;
  let suffix = 2;
  while (used.has(baseSlug + '-' + suffix)) suffix += 1;
  return baseSlug + '-' + suffix;
}
async function sharePreview(a: Article) {
  const image = isStorageRef(a.image) ? await signedUrl(storagePath(a.image)) : a.image;
  const title = htmlEscape((a.seoTitle || a.title) + ' | UniTimes Ghana');
  const description = htmlEscape((a.metaDescription || a.excerpt || a.title).slice(0, 300));
  const canonical = 'https://unitimes-ghana-acmmv4.v2.appdeploy.ai/' + slugify(a.category) + '/' + encodeURIComponent(effectiveArticleSlug(a));
  const safeImage = htmlEscape(image || '');
  const safeUrl = htmlEscape(canonical);
  const html = '<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>' + title + '</title><meta name=\"description\" content=\"' + description + '\"><link rel=\"canonical\" href=\"' + safeUrl + '\"><meta property=\"og:type\" content=\"article\"><meta property=\"og:site_name\" content=\"UniTimes Ghana\"><meta property=\"og:title\" content=\"' + title + '\"><meta property=\"og:description\" content=\"' + description + '\"><meta property=\"og:url\" content=\"' + safeUrl + '\">' + (safeImage ? '<meta property=\"og:image\" content=\"' + safeImage + '\"><meta property=\"og:image:alt\" content=\"' + htmlEscape(a.imageAlt || a.title) + '\"><meta name=\"twitter:card\" content=\"summary_large_image\"><meta name=\"twitter:image\" content=\"' + safeImage + '\">' : '<meta name=\"twitter:card\" content=\"summary\">') + '<meta name=\"twitter:title\" content=\"' + title + '\"><meta name=\"twitter:description\" content=\"' + description + '\"><meta http-equiv=\"refresh\" content=\"0;url=' + safeUrl + '\"><script>window.location.replace(' + JSON.stringify(canonical) + ');</script></head><body><p>Opening <a href=\"' + safeUrl + '\">' + title + '</a>…</p></body></html>';
  return { statusCode: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=300' }, body: html };
}
async function publicArticle(a: Article) {
  const image = isStorageRef(a.image) ? await signedUrl(storagePath(a.image)) : a.image;
  const storedBody = (a as Article & { body: string | string[] }).body;
  const rawBody = Array.isArray(storedBody) ? storedBody.join('') : (storedBody || '');
  // Normalize existing records at read time; no republishing or database rewrite is required.
  let body = decodeEscapedHtml(rawBody).replace(/^\s*\x60{3}(?:html)?\s*/i, '').replace(/\s*\x60{3}\s*$/, '');
  if (/<\/?[a-z][a-z0-9-]*\b[^>]*>/i.test(body)) body = sanitizeArticleHtml(body);
  const refs = [...body.matchAll(/data-storage-path=[\"'](storage:\/\/[^\"']+)[\"']/g)].map(match => match[1]);
  for (const ref of refs) {
    const url = await signedUrl(storagePath(ref));
    if (url) body = body.replaceAll(ref, url);
  }
  const legacy = /\[\[image:(storage:\/\/.+?)\|([\s\S]*?)\]\]/g;
  const legacyRefs = [...body.matchAll(legacy)];
  for (const match of legacyRefs) {
    const url = await signedUrl(storagePath(match[1]));
    const replacement = url ? `<img src=\"${url}\" alt=\"${match[2].replace(/[&<>\"']/g, '')}\" style=\"max-width:100%;height:auto\">` : '';
    body = body.replace(match[0], replacement);
  }
  return { ...a, slug: effectiveArticleSlug(a), image, body: [body] };
}
async function adminArticle(a: Article & { __appdeploy_ddb_id?: string }) {
  const imagePreview = isStorageRef(a.image) ? await signedUrl(storagePath(a.image)) : a.image;
  return { ...a, slug: effectiveArticleSlug(a), id: a.__appdeploy_ddb_id || a.id, imagePreview };
}
function parseArticle(value: unknown) {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const title = str(v.title, 180), category = str(v.category, 80), slug = slugify(str(v.slug, 100000) || title);
  if (!title || !category || !slug) return null;
  const status = v.status === 'published' || v.status === 'scheduled' ? v.status : 'draft';
  const rawBody = Array.isArray(v.body) ? v.body.map(p => str(p, 100000)).join('') : str(v.body, 100000);
  const safeBody = sanitizeArticleHtml(rawBody);
  return { slug, title, category, excerpt: str(v.excerpt, 500), body: safeBody, author: str(v.author, 120) || 'UniTimes Editorial Desk', image: str(v.image, 2000), imageAlt: str(v.imageAlt, 300), status, publishAt: status === 'scheduled' ? str(v.publishAt, 80) || null : null, seoTitle: str(v.seoTitle, 180) || title, metaDescription: str(v.metaDescription, 320) || str(v.excerpt, 320), canonicalUrl: str(v.canonicalUrl, 2000) };
}
export const publishScheduledHandler = async (_event: { type: 'cron'; name: string; invocationId: string; scheduledTime: string }) => {
  const [savedCursor] = await storage.read([CURSOR_PATH]);
  let cursor: string | undefined;
  try { cursor = savedCursor?.content ? JSON.parse(savedCursor.content).nextToken || undefined : undefined; } catch { cursor = undefined; }
  let nextToken = cursor;
  let processedPages = 0;
  const now = Date.now();
  while (processedPages < 5) {
    const page = await db.list<Article>(ARTICLES, { limit: 100, nextToken, appdeploy_system_id: true });
    const due = page.items.filter(a => a.status === 'scheduled' && a.publishAt && Date.parse(a.publishAt) <= now);
    if (due.length) {
      const stamp = new Date().toISOString();
      const updates = due.map(a => { const { __appdeploy_ddb_id, ...record } = a; return { id: __appdeploy_ddb_id, record: { ...record, status: 'published' as const, publishedAt: stamp, publishAt: null, updatedAt: stamp } }; });
      await db.update(ARTICLES, updates);
    }
    processedPages += 1;
    nextToken = page.nextToken;
    if (!nextToken) break;
  }
  await storage.write([{ path: CURSOR_PATH, content: JSON.stringify({ nextToken: nextToken || null, checkedAt: new Date().toISOString() }), contentType: 'application/json' }]);
  return { statusCode: 200 };
};
export const handler = router({
  'GET /api/share/:slug': [async ({ params }) => {
    const article = await findPublishedArticle(params.slug);
    return article ? sharePreview(article) : error('Story not found', 404);
  }],
  'GET /api/articles': [async ({ query }) => {
    const page = await db.list<Article>(ARTICLES, { limit: 100 });
    const category = str(query.category, 80), q = str(query.q, 160).toLowerCase();
    const matches = page.items.filter(a => a.status === 'published' && (!category || a.category === category) && (!q || [a.title, a.excerpt, a.body, a.category, a.author].some(x => x.toLowerCase().includes(q)))).sort((a,b) => Date.parse(b.publishedAt || b.createdAt) - Date.parse(a.publishedAt || a.createdAt));
    const articles = await Promise.all(matches.map(publicArticle));
    return json({ articles, nextToken: page.nextToken || null });
  }],
  'GET /api/articles/:slug': [async ({ params }) => {
    const article = await findPublishedArticle(params.slug);
    return article ? json({ article: await publicArticle(article) }) : error('Article not found', 404);
  }],
  'GET /api/categories': [async () => {
    const page = await db.list<{name:string;slug:string}>(CATEGORIES, { limit: 100 });
    return json({ categories: page.items.length ? page.items.map(c => c.name) : BUILT_INS });
  }],
  'GET /api/admin/session': [...admin, async ({ user }) => json({ email: user?.email, authorised: true })],
  'GET /api/admin/articles': [...admin, async () => {
    const page = await db.list<Article>(ARTICLES, { limit: 100, appdeploy_system_id: true });
    const articles = await Promise.all(page.items.map(adminArticle));
    return json({ articles: articles.sort((a,b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)), nextToken: page.nextToken || null });
  }],
  'POST /api/admin/media': [...admin, async ({ body }) => {
    const v = (body || {}) as Record<string, unknown>;
    const contentType = str(v.contentType, 80).toLowerCase();
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const base64 = str(v.base64, 9000000).replace(/^data:[^,]+,/, '');
    if (!allowedTypes.includes(contentType) || !base64 || base64.length > 8500000) return error('Upload a JPG, PNG, WEBP or GIF image up to 6 MB.', 400);
    const ext = contentType === 'image/jpeg' ? 'jpg' : contentType.split('/')[1];
    const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2,10)}.${ext}`;
    const [ok] = await storage.write([{ path, content: base64, contentType }]);
    if (!ok) return error('Image upload failed. Please try again.', 500);
    const url = await signedUrl(path);
    return json({ path: `storage://${path}`, url });
  }],
  'POST /api/admin/articles': [...admin, async ({ body }) => {
    const data = parseArticle(body);
    if (!data) return error('A valid title, slug and category are required.', 400);
    const now = new Date().toISOString();
    const slug = await uniqueArticleSlug(data.slug);
    const record = { ...data, slug, id: slug, createdAt: now, updatedAt: now, publishedAt: data.status === 'published' ? now : null };
    const [saved] = await db.add(ARTICLES, [record]);
    if (!saved) return error('That slug already exists. Choose a unique slug.', 409);
    return json({ article: { ...record, id: saved } }, 201);
  }],
  'PUT /api/admin/articles/:id': [...admin, async ({ params, body }) => {
    const data = parseArticle(body);
    if (!data) return error('A valid title, slug and category are required.', 400);
    const page = await db.list<Article>(ARTICLES, { limit: 100, appdeploy_system_id: true });
    const old = page.items.find(a => a.__appdeploy_ddb_id === params.id || a.id === params.id || a.slug === params.id);
    if (!old) return error('Article not found. Refresh the newsroom and try again.', 404);
    if (page.items.some(a => a.__appdeploy_ddb_id !== old.__appdeploy_ddb_id && a.slug === data.slug)) return error('That slug is already in use.', 409);
    const now = new Date().toISOString(), publishedAt = data.status === 'published' ? (old.publishedAt || now) : null;
    const { __appdeploy_ddb_id, ...stored } = old;
    const record = { ...stored, ...data, id: old.id, createdAt: old.createdAt, updatedAt: now, publishedAt };
    const [updated] = await db.update(ARTICLES, [{ id: old.__appdeploy_ddb_id, record }]);
    return updated ? json({ article: { ...record, id: old.__appdeploy_ddb_id } }) : error('Unable to update article.', 500);
  }],
  'DELETE /api/admin/articles/:id': [...admin, async ({ params }) => {
    const page = await db.list<Article>(ARTICLES, { limit: 100, appdeploy_system_id: true });
    const old = page.items.find(a => a.__appdeploy_ddb_id === params.id || a.id === params.id || a.slug === params.id);
    if (!old) return error('Article not found.', 404);
    const [removed] = await db.delete(ARTICLES, [old.__appdeploy_ddb_id]);
    return removed ? json({ deleted: true }) : error('Article not found.', 404);
  }],
  'GET /api/admin/categories': [...admin, async () => {
    const page = await db.list<{id:string;name:string;slug:string}>(CATEGORIES, { limit: 100 });
    return json({ categories: page.items.length ? page.items : BUILT_INS.map(name => ({ id: slugify(name), name, slug: slugify(name) })) });
  }],
  'POST /api/admin/categories': [...admin, async ({ body }) => {
    const name = str((body as Record<string, unknown>)?.name, 80), slug = slugify(name);
    if (!name || !slug) return error('Category name is required.', 400);
    const page = await db.list<{name:string;slug:string}>(CATEGORIES, { limit: 100 });
    if (page.items.some(c => c.slug === slug)) return error('That category already exists.', 409);
    const [id] = await db.add(CATEGORIES, [{ id: slug, name, slug }]);
    return id ? json({ category: { id, name, slug } }, 201) : error('Unable to create category.', 500);
  }],
  'DELETE /api/admin/categories/:id': [...admin, async ({ params }) => {
    if (BUILT_INS.some(name => slugify(name) === params.id)) return error('Built-in categories cannot be deleted.', 400);
    const [removed] = await db.delete(CATEGORIES, [params.id]);
    return removed ? json({ deleted: true }) : error('Category not found.', 404);
  }]
});