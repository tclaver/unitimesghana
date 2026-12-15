import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ClipboardEvent } from 'react';
import { api, auth } from '@appdeploy/client';
import {
  Activity, AlignCenter, AlignLeft, AlignRight, ArrowDownUp, ArrowLeft, ArrowUpRight,
  Bold, BookOpen, CalendarClock, CheckCircle2, ChevronDown, Clock3, FilePenLine,
  FolderOpen, Heading2, Italic, Link2, List, ListOrdered, LogOut, Plus, Quote,
  RefreshCw, Search, Settings2, ShieldCheck, Sparkles, Strikethrough, Tags,
  Trash2, Underline, X, Undo2, Redo2, ImagePlus, Code2, Eye, Minus,
  Indent, Outdent, Palette, AlignJustify, Type, ListChecks
} from 'lucide-react';
import { LayoutDashboard } from 'lucide-react';

type Status = 'draft' | 'scheduled' | 'published';
type Article = {
  id: string; slug: string; category: string; title: string; excerpt: string;
  author: string; image: string; imageAlt: string; body: string | string[];
  status: Status; publishAt: string | null; seoTitle: string;
  metaDescription: string; canonicalUrl: string; createdAt?: string; updatedAt?: string; imagePreview?: string;
};

const builtIns = ['General', 'KNUST', 'Other Campus', 'Scholarship', 'Trends'];
const emptyArticle = (): Article => ({
  id: '', slug: '', category: 'General', title: '', excerpt: '',
  author: 'UniTimes Editorial Desk', image: '', imageAlt: '', body: '',
  status: 'draft', publishAt: null, seoTitle: '', metaDescription: '', canonicalUrl: ''
});
const messageOf = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;
const slugifyTitle = (value: string) => value
  .toLowerCase()
  .normalize('NFKD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');
const dateLabel = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString('en-GH', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not set';

// Some rich-text/chat sources copy HTML with Markdown-style escape slashes.
// Remove only slashes used to escape HTML tags or line breaks; preserve URLs and other content.
const normalizePastedHtml = (value: string) => value
  .replace(/\+(?=<\/?[a-z][^>]*>)/gi, '')
  .replace(/\\r?\n/g, '\n')
  .replace(/\r\n/g, '\n');

export default function AdminDashboard({ notice }: { notice: (message: string) => void }) {
  const [email, setEmail] = useState('');
  const [allowed, setAllowed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [articles, setArticles] = useState<Article[]>([]);
  const [categories, setCategories] = useState<string[]>(builtIns);
  const [filter, setFilter] = useState('All');
  const [tab, setTab] = useState('Articles');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<Article>(emptyArticle());
  const [bodyText, setBodyText] = useState('');
  const [htmlMode, setHtmlMode] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [editing, setEditing] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [lastSynced, setLastSynced] = useState<Date | null>(null);
  const [uploading, setUploading] = useState(false);
  const [imagePreview, setImagePreview] = useState('');
  const featuredInput = useRef<HTMLInputElement>(null);
  const inlineInput = useRef<HTMLInputElement>(null);
  const bodyTextarea = useRef<HTMLTextAreaElement>(null);
  const bodyEditor = useRef<HTMLDivElement>(null);
  const bodyCursor = useRef(0);

  const handleHtmlPaste = (event: ClipboardEvent<HTMLTextAreaElement | HTMLDivElement>) => {
    const pasted = event.clipboardData.getData('text/plain');
    if (!pasted || !/<\/?[a-z][^>]*>/i.test(pasted)) return;
    const normalized = normalizePastedHtml(pasted);
    if (event.currentTarget instanceof HTMLTextAreaElement) {
      if (normalized !== pasted) {
        event.preventDefault();
        const field = event.currentTarget;
        const start = field.selectionStart;
        const end = field.selectionEnd;
        const next = bodyText.slice(0, start) + normalized + bodyText.slice(end);
        setBodyText(next);
        requestAnimationFrame(() => { field.focus(); field.setSelectionRange(start + normalized.length, start + normalized.length); });
      }
      return;
    }
    // In Compose mode, treat pasted HTML source as markup, not literal text.
    event.preventDefault();
    const editor = event.currentTarget;
    editor.focus();
    document.execCommand('insertHTML', false, normalized);
    setBodyText(editor.innerHTML);
  };

  const runEditorCommand = (command: string, value?: string) => {
    bodyEditor.current?.focus();
    document.execCommand(command, false, value);
    if (bodyEditor.current) setBodyText(bodyEditor.current.innerHTML);
  };

  const applyBodyFormat = (before: string, after = before, block = false) => {
    const field = bodyTextarea.current;
    if (!field) return;
    const start = field.selectionStart;
    const end = field.selectionEnd;
    const selected = bodyText.slice(start, end);
    const prefix = block && start > 0 && bodyText[start - 1] !== '\n' ? '\n' : '';
    const suffix = block && end < bodyText.length && bodyText[end] !== '\n' ? '\n' : '';
    const sample = selected || (block ? 'Write here' : 'text');
    const replacement = prefix + before + sample + after + suffix;
    setBodyText(bodyText.slice(0, start) + replacement + bodyText.slice(end));
    requestAnimationFrame(() => {
      field.focus();
      const selectionStart = start + prefix.length + before.length;
      field.setSelectionRange(selectionStart, selectionStart + sample.length);
      bodyCursor.current = selectionStart + sample.length;
    });
  };

  const insertBodyLink = () => {
    const field = bodyTextarea.current;
    if (!field) return;
    const selected = bodyText.slice(field.selectionStart, field.selectionEnd);
    if (!selected) { setErrorText('Select the text you want to link first.'); return; }
    const url = window.prompt('Enter the full link URL (https://…)');
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) { setErrorText('Please enter a valid http or https link.'); return; }
    applyBodyFormat('[', '](' + url + ')');
  };

  const prefixBodyLines = (prefix: string) => {
    const field = bodyTextarea.current;
    if (!field) return;
    const start = field.selectionStart;
    const end = field.selectionEnd;
    const from = bodyText.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
    const lineEnd = bodyText.indexOf('\n', end);
    const to = lineEnd < 0 ? bodyText.length : lineEnd;
    const selected = bodyText.slice(from, to);
    const updated = selected.split('\n').map(line => line ? prefix + line : line).join('\n');
    setBodyText(bodyText.slice(0, from) + updated + bodyText.slice(to));
    requestAnimationFrame(() => { field.focus(); field.setSelectionRange(from, from + updated.length); });
  };

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    setErrorText('');
    try {
      const [session, articleResponse, categoryResponse] = await Promise.all([
        api.get('/api/admin/session'),
        api.get('/api/admin/articles'),
        api.get('/api/admin/categories')
      ]);
      setEmail(session.data.email || 'Approved administrator');
      setArticles(articleResponse.data.articles || []);
      setCategories((categoryResponse.data.categories || []).map((item: { name: string } | string) =>
        typeof item === 'string' ? item : item.name
      ));
      setAllowed(true);
      setLastSynced(new Date());
    } catch (error) {
      setAllowed(false);
      setErrorText(messageOf(error, 'Sign in with an authorised administrator account.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    auth.getUser()
      .then(user => {
        if (!active) return;
        if (user?.email) void load();
        else setLoading(false);
      })
      .catch(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [load]);

  const signIn = async () => {
    setErrorText('');
    try {
      await auth.signInWithRedirect();
    } catch (error) {
      setErrorText(messageOf(error, 'Sign-in did not complete. Please try again.'));
    }
  };

  const signOut = async () => {
    await auth.signOut();
    setAllowed(false);
    setEmail('');
    setArticles([]);
    setShowEditor(false);
  };

  const beginNew = () => {
    setForm(emptyArticle());
    setImagePreview('');
    setBodyText('');
    setHtmlMode(false);
    setShowPreview(false);
    setEditing(false);
    setShowEditor(true);
    setErrorText('');
  };

  const editArticle = (article: Article) => {
    setForm({ ...article });
    setImagePreview(article.imagePreview || (article.image.startsWith('http') ? article.image : ''));
    setBodyText(Array.isArray(article.body) ? article.body.join('') : article.body || '');
    setHtmlMode(false);
    setShowPreview(false);
    setEditing(true);
    setShowEditor(true);
    setErrorText('');
  };

  const uploadImage = async (file?: File, target: 'featured' | 'inline' = 'featured') => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type) || file.size > 6 * 1024 * 1024) {
      setErrorText('Choose a JPG, PNG, WEBP or GIF image up to 6 MB.'); return;
    }
    setUploading(true); setErrorText('');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('Could not read this image.')); reader.readAsDataURL(file); });
      const result = await api.post('/api/admin/media', { fileName: file.name, contentType: file.type, base64: dataUrl });
      if (target === 'featured') { setForm(current => ({ ...current, image: result.data.path })); setImagePreview(result.data.url); }
      else {
        const editor = bodyEditor.current;
        if (editor && !htmlMode) {
          editor.focus();
          const image = '<img src="' + result.data.url + '" data-storage-path="' + result.data.path + '" alt="' + file.name.replace(/[&<>\"]/g, '') + '" style="max-width:100%;height:auto" />';
          document.execCommand('insertHTML', false, image);
          setBodyText(editor.innerHTML);
        } else {
          const image = '<img src="' + result.data.url + '" data-storage-path="' + result.data.path + '" alt="' + file.name.replace(/[&<>\"]/g, '') + '" style="max-width:100%;height:auto" />';
          setBodyText(current => current + image);
        }
      }
      notice(target === 'featured' ? 'Featured image uploaded' : 'Image added to article body');
    } catch (error) { setErrorText(messageOf(error, 'Image upload failed.')); }
    finally { setUploading(false); if (featuredInput.current) featuredInput.current.value = ''; if (inlineInput.current) inlineInput.current.value = ''; }
  };

  const updateField = (key: keyof Article, value: string) => {
    setForm(current => ({
      ...current,
      [key]: value,
      ...(key === 'title' && !editing
        ? { slug: slugifyTitle(value) }
        : {})
    }));
  };

  const saveArticle = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setErrorText('');
    try {
      if (!form.title.trim() || !form.category.trim()) {
        throw new Error('Headline and category are required.');
      }
      if (form.status === 'scheduled' && (!form.publishAt || Date.parse(form.publishAt) <= Date.now())) {
        throw new Error('Choose a future publication date and time.');
      }
      const payload = {
        ...form,
        slug: slugifyTitle(form.slug || form.title),
        body: bodyText.trim()
      };
      if (editing) await api.put('/api/admin/articles/' + encodeURIComponent(form.id), payload);
      else await api.post('/api/admin/articles', payload);
      notice(editing ? 'Article updated' : 'Article saved');
      setShowEditor(false);
      await load(true);
    } catch (error) {
      setErrorText(messageOf(error, 'Unable to save article.'));
    } finally {
      setSaving(false);
    }
  };

  const deleteArticle = async (article: Article) => {
    if (!window.confirm('Delete “' + article.title + '”? This cannot be undone.')) return;
    try {
      await api.delete('/api/admin/articles/' + encodeURIComponent(article.id));
      notice('Article deleted');
      await load(true);
    } catch (error) {
      setErrorText(messageOf(error, 'Unable to delete article.'));
    }
  };

  const addCategory = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await api.post('/api/admin/categories', { name: newCategory.trim() });
      setNewCategory('');
      await load(true);
      notice('Category added');
    } catch (error) {
      setErrorText(messageOf(error, 'Unable to add category.'));
    }
  };

  const deleteCategory = async (name: string) => {
    if (!window.confirm('Delete category “' + name + '”?')) return;
    try {
      await api.delete('/api/admin/categories/' + encodeURIComponent(
        name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      ));
      await load(true);
      notice('Category deleted');
    } catch (error) {
      setErrorText(messageOf(error, 'Unable to delete category.'));
    }
  };

  const counts = useMemo(() => ({
    total: articles.length,
    published: articles.filter(article => article.status === 'published').length,
    drafts: articles.filter(article => article.status === 'draft').length,
    scheduled: articles.filter(article => article.status === 'scheduled').length
  }), [articles]);

  const visibleArticles = useMemo(() => articles.filter(article => {
    const matchesStatus = filter === 'All' || article.status === filter.toLowerCase();
    const needle = search.trim().toLowerCase();
    const matchesSearch = !needle || [article.title, article.excerpt, article.category, article.author, article.slug]
      .some(value => (value || '').toLowerCase().includes(needle));
    return matchesStatus && matchesSearch;
  }), [articles, filter, search]);

  if (loading) {
    return (
      <main className="wrap newsroom-shell">
        <div className="newsroom-loading"><span className="newsroom-mark"><Activity size={20} /></span>
          <p>Opening your editorial workspace…</p>
        </div>
      </main>
    );
  }

  if (!allowed) {
    return (
      <main className="wrap newsroom-shell newsroom-gate">
        <div className="gate-card">
          <div className="gate-brand"><span className="newsroom-mark"><BookOpen size={22} /></span>
            <span>UNITIMES <b>GHANA</b></span>
          </div>
          <span className="newsroom-kicker">PRIVATE EDITORIAL WORKSPACE</span>
          <h1>Your newsroom.<br /><em>Your next story.</em></h1>
          <p>Sign in with an approved editorial account to manage stories, publication schedules and newsroom categories.</p>
          {errorText && <div className="newsroom-alert" role="alert">{errorText}</div>}
          <button className="newsroom-primary gate-submit" onClick={signIn}>Continue with secure sign-in <ArrowUpRight size={17} /></button>
          <button className="newsroom-text-button" onClick={() => { window.location.hash = ''; }}>Return to UniTimes Ghana</button>
          <div className="gate-foot"><ShieldCheck size={15} /> Access is verified by the server on every editorial request.</div>
        </div>
      </main>
    );
  }

  return (
    <main className="newsroom-shell">
      <aside className="newsroom-rail">
        <a className="newsroom-brand" href="#"><span className="newsroom-mark"><BookOpen size={20} /></span>
          <span>UNITIMES<small>GHANA · NEWSROOM</small></span>
        </a>
        <div className="rail-label">WORKSPACE</div>
        <button className="rail-link active" onClick={() => { setTab('Articles'); setShowEditor(false); }}><LayoutDashboard size={17} /> Overview</button>
        <button className={'rail-link ' + (tab === 'Categories' ? 'active' : '')} onClick={() => { setTab('Categories'); setShowEditor(false); }}><Tags size={17} /> Categories</button>
        <div className="rail-label rail-label-spaced">PUBLISHING</div>
        <button className="rail-link" onClick={() => { setFilter('Scheduled'); setTab('Articles'); setShowEditor(false); }}><CalendarClock size={17} /> Schedule <span>{counts.scheduled}</span></button>
        <button className="rail-link" onClick={() => { setFilter('Draft'); setTab('Articles'); setShowEditor(false); }}><FilePenLine size={17} /> Drafts <span>{counts.drafts}</span></button>
        <div className="rail-bottom">
          <div className="rail-user"><span className="user-avatar">{(email[0] || 'U').toUpperCase()}</span><div><b>Editor account</b><small>{email}</small></div></div>
          <button className="rail-signout" onClick={signOut}><LogOut size={16} /> Sign out</button>
        </div>
      </aside>

      <section className="newsroom-main">
        <header className="newsroom-topbar">
          <div><span className="topbar-mobile-brand">UNITIMES GHANA</span><span className="breadcrumb">Editorial / <b>{tab === 'Articles' ? 'Stories' : 'Categories'}</b></span></div>
          <div className="topbar-actions">
            <span className="secure-indicator"><span /> Secure session</span>
            <button className="icon-button" aria-label="Refresh articles" onClick={() => void load()}><RefreshCw size={17} /></button>
            <a className="public-site-link" href="/" target="_blank" rel="noreferrer">View website <ArrowUpRight size={15} /></a>
          </div>
        </header>

        <div className="newsroom-content">
          <div className="newsroom-heading">
            <div>
              <span className="newsroom-kicker">THE EDITORIAL DESK</span>
              <h1>{showEditor ? (editing ? 'Edit story' : 'Create a story') : tab === 'Articles' ? 'Good work starts here.' : 'Your sections, organised.'}</h1>
              <p>{showEditor ? 'Shape the story, check its details, then choose when it goes live.' : tab === 'Articles' ? 'A clear view of everything moving through your newsroom.' : 'Keep the topics and desks your readers follow in order.'}</p>
            </div>
            {!showEditor && tab === 'Articles' && <button className="newsroom-primary" onClick={beginNew}><Plus size={17} /> New story</button>}
          </div>

          {errorText && <div className="newsroom-alert" role="alert">{errorText}</div>}

          {tab === 'Articles' && !showEditor && (
            <>
              <div className="newsroom-metrics">
                <div className="metric-card metric-featured"><div className="metric-top"><span>All stories</span><FolderOpen size={17} /></div><strong>{counts.total}</strong><small>Across your newsroom</small></div>
                <div className="metric-card"><div className="metric-top"><span>Published</span><CheckCircle2 size={17} /></div><strong>{counts.published}</strong><small>Visible to readers</small></div>
                <div className="metric-card"><div className="metric-top"><span>In draft</span><FilePenLine size={17} /></div><strong>{counts.drafts}</strong><small>Still being prepared</small></div>
                <div className="metric-card"><div className="metric-top"><span>Scheduled</span><Clock3 size={17} /></div><strong>{counts.scheduled}</strong><small>Waiting for release</small></div>
              </div>

              <section className="newsroom-panel">
                <div className="panel-heading">
                  <div><span className="newsroom-kicker">CONTENT LIBRARY</span><h2>Stories <span>{visibleArticles.length}</span></h2></div>
                  <div className="sync-note"><span className="sync-dot" /> {lastSynced ? 'Synced ' + lastSynced.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Live data'}</div>
                </div>
                <div className="library-controls">
                  <label className="story-search"><Search size={17} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search headlines, authors, sections…" /></label>
                  <label className="filter-select"><ArrowDownUp size={15} /><select aria-label="Filter stories by status" value={filter} onChange={event => setFilter(event.target.value)}>{['All', 'Published', 'Draft', 'Scheduled'].map(option => <option key={option}>{option}</option>)}</select><ChevronDown size={14} /></label>
                </div>
                <div className="story-table-head"><span>STORY</span><span>SECTION</span><span>STATUS</span><span>LAST UPDATED</span><span>ACTIONS</span></div>
                <div className="story-list">
                  {visibleArticles.length ? visibleArticles.map(article => (
                    <article className="story-entry" key={article.id}>
                      <div className="story-entry-main">
                        <div className="story-thumb">{article.image ? <img src={article.image} alt="" /> : <BookOpen size={19} />}</div>
                        <div className="story-title"><b>{article.title}</b><small>{article.author || 'UniTimes Editorial Desk'} · /{article.slug}</small></div>
                      </div>
                      <span className="story-category">{article.category}</span>
                      <span className={'story-status status-' + article.status}><i />{article.status}</span>
                      <span className="story-date">{dateLabel(article.updatedAt || article.createdAt || article.publishAt)}</span>
                      <div className="story-actions"><button aria-label={'Edit ' + article.title} onClick={() => editArticle(article)}><FilePenLine size={16} /></button><button aria-label={'Delete ' + article.title} onClick={() => void deleteArticle(article)}><Trash2 size={16} /></button></div>
                    </article>
                  )) : <div className="newsroom-empty"><Sparkles size={22} /><h3>No stories found</h3><p>Try another search or status filter, or start a new story.</p><button className="newsroom-primary" onClick={beginNew}><Plus size={16} /> Create a story</button></div>}
                </div>
                <div className="library-footer"><span>Showing {visibleArticles.length} of {articles.length} stories</span><span><ShieldCheck size={14} /> Changes are saved to the newsroom database</span></div>
              </section>
            </>
          )}

          {tab === 'Articles' && showEditor && (
            <form className="story-editor" onSubmit={saveArticle}>
              <div className="editor-toolbar"><button type="button" className="editor-back" onClick={() => setShowEditor(false)}><ArrowLeft size={16} /> Back to stories</button><span>{editing ? 'EDITING STORY' : 'NEW EDITORIAL'}</span></div>
              <div className="editor-grid">
                <div className="editor-primary">
                  <label className="editor-field"><span>Headline <b>*</b></span><input required maxLength={180} value={form.title} onChange={event => updateField('title', event.target.value)} placeholder="Write a clear, compelling headline" /></label>
                  <label className="editor-field"><span>URL slug <b>*</b></span><input required pattern="[a-zA-Z0-9-]+" value={form.slug} onChange={event => updateField('slug', event.target.value)} placeholder="story-url-slug" /></label>
                  <label className="editor-field"><span>Standfirst / excerpt</span><textarea rows={3} maxLength={500} value={form.excerpt} onChange={event => updateField('excerpt', event.target.value)} placeholder="A concise introduction for readers…" /></label>
                  <div className="editor-field article-body-field">
                    <div className="editor-body-heading"><span>Article body <b>*</b></span><div className="editor-view-switch"><button type="button" className={!htmlMode ? 'active' : ''} onClick={() => { if (htmlMode) { setHtmlMode(false); } }}> <Type size={14} /> Compose</button><button type="button" className={htmlMode ? 'active' : ''} onClick={() => { if (!htmlMode && bodyEditor.current) setBodyText(bodyEditor.current.innerHTML); setHtmlMode(true); }}><Code2 size={14} /> HTML</button><button type="button" onClick={() => { if (!htmlMode && bodyEditor.current) setBodyText(bodyEditor.current.innerHTML); setShowPreview(true); }}><Eye size={14} /> Preview</button></div></div>
                    <small>Paste HTML in either view. In Compose, HTML is inserted as formatted content; in HTML, you can edit the source directly. Escaped tag slashes from copied code are cleaned automatically.</small>
                    <div className="blogger-toolbar" role="toolbar" aria-label="Story formatting toolbar">
                      <div className="toolbar-group"><button type="button" title="Undo" onMouseDown={event => event.preventDefault()} onClick={() => runEditorCommand('undo')}><Undo2 size={16}/></button><button type="button" title="Redo" onMouseDown={event => event.preventDefault()} onClick={() => runEditorCommand('redo')}><Redo2 size={16}/></button></div><span className="toolbar-divider"/>
                      <select aria-label="Text style" defaultValue="p" disabled={htmlMode} onChange={event => { runEditorCommand('formatBlock', event.target.value); event.target.value = 'p'; }}><option value="p">Paragraph</option><option value="h1">Heading 1</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option><option value="h4">Heading 4</option><option value="blockquote">Quote</option><option value="pre">Preformatted</option></select>
                      <div className="toolbar-group"><button type="button" title="Bold" disabled={htmlMode} onMouseDown={event => event.preventDefault()} onClick={() => runEditorCommand('bold')}><Bold size={16}/></button><button type="button" title="Italic" disabled={htmlMode} onMouseDown={event => event.preventDefault()} onClick={() => runEditorCommand('italic')}><Italic size={16}/></button><button type="button" title="Underline" disabled={htmlMode} onMouseDown={event => event.preventDefault()} onClick={() => runEditorCommand('underline')}><Underline size={16}/></button><button type="button" title="Strikethrough" disabled={htmlMode} onMouseDown={event => event.preventDefault()} onClick={() => runEditorCommand('strikeThrough')}><Strikethrough size={16}/></button></div><span className="toolbar-divider"/>
                      <div className="toolbar-group"><button type="button" title="Text colour" disabled={htmlMode} onMouseDown={event => event.preventDefault()} onClick={() => runEditorCommand('foreColor', window.prompt('Enter a colour name or hex value', '#202124') || '#202124')}><Palette size={16}/></button><button type="button" title="Highlight" disabled={htmlMode} onMouseDown={event => event.preventDefault()} onClick={() => runEditorCommand('hiliteColor', '#fff2a8')}><span className="highlight-icon">A</span></button><button type="button" title="Remove formatting" disabled={htmlMode} onMouseDown={event => event.preventDefault()} onClick={() => runEditorCommand('removeFormat')}><Type size={16}/></button></div><span className="toolbar-divider"/>
                      <div className="toolbar-group"><button type="button" title="Insert link" disabled={htmlMode} onMouseDown={event => event.preventDefault()} onClick={() => { const url = window.prompt('Enter link URL (https://…)'); if (url && /^https?:\/\//i.test(url)) runEditorCommand('createLink', url); }}><Link2 size={16}/></button><button type="button" title="Unlink" disabled={htmlMode} onMouseDown={event => event.preventDefault()} onClick={() => runEditorCommand('unlink')}><X size={16}/></button><button type="button" title="Bulleted list" disabled={htmlMode} onMouseDown={event => event.preventDefault()} onClick={() => runEditorCommand('insertUnorderedList')}><List size={16}/></button><button type="button" title="Numbered list" disabled={htmlMode} onMouseDown={event => event.preventDefault()} onClick={() => runEditorCommand('insertOrderedList')}><ListOrdered size={16}/></button></div><span className="toolbar-divider"/>
                      <div className="toolbar-group"><button type="button" title="Align left" disabled={htmlMode} onMouseDown={event => event.preventDefault()} onClick={() => runEditorCommand('justifyLeft')}><AlignLeft size={16}/></button><button type="button" title="Centre" disabled={htmlMode} onMouseDown={event => event.preventDefault()} onClick={() => runEditorCommand('justifyCenter')}><AlignCenter size={16}/></button><button type="button" title="Align right" disabled={htmlMode} onMouseDown={event => event.preventDefault()} onClick={() => runEditorCommand('justifyRight')}><AlignRight size={16}/></button><button type="button" title="Justify" disabled={htmlMode} onMouseDown={event => event.preventDefault()} onClick={() => runEditorCommand('justifyFull')}><AlignJustify size={16}/></button></div><span className="toolbar-divider"/>
                      <div className="toolbar-group"><button type="button" title="Indent" disabled={htmlMode} onMouseDown={event => event.preventDefault()} onClick={() => runEditorCommand('indent')}><Indent size={16}/></button><button type="button" title="Outdent" disabled={htmlMode} onMouseDown={event => event.preventDefault()} onClick={() => runEditorCommand('outdent')}><Outdent size={16}/></button><button type="button" title="Horizontal rule" disabled={htmlMode} onMouseDown={event => event.preventDefault()} onClick={() => runEditorCommand('insertHorizontalRule')}><Minus size={16}/></button></div><span className="toolbar-divider"/>
                      <button type="button" className="toolbar-image-button" title="Insert image" disabled={uploading || htmlMode} onMouseDown={event => event.preventDefault()} onClick={() => inlineInput.current?.click()}><ImagePlus size={15}/> Image</button><input ref={inlineInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={event => void uploadImage(event.target.files?.[0], 'inline')}/>
                    </div>
                    {htmlMode ? <textarea ref={bodyTextarea} className="html-source-editor" rows={20} value={bodyText} onChange={event => setBodyText(event.target.value)} onPaste={handleHtmlPaste} spellCheck={false} aria-label="HTML source editor" placeholder="Write or paste HTML…"/> : <div ref={bodyEditor} className="rich-story-editor" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label="Visual story editor" data-placeholder="Start writing your story…" dangerouslySetInnerHTML={{__html:bodyText}} onInput={event => setBodyText(event.currentTarget.innerHTML)} onPaste={handleHtmlPaste}/>}
                    <small className="editor-format-hint">Visual formatting is stored as HTML. Switch to HTML to inspect or edit tags, then return to Compose to see the rendered result.</small>
                  </div>
                  <div className="editor-seo"><h3><Sparkles size={16} /> Search appearance</h3><label className="editor-field"><span>SEO title</span><input maxLength={180} value={form.seoTitle} onChange={event => updateField('seoTitle', event.target.value)} placeholder="Search-friendly headline" /></label><label className="editor-field"><span>Meta description</span><textarea rows={3} maxLength={320} value={form.metaDescription} onChange={event => updateField('metaDescription', event.target.value)} placeholder="Summarise this story for search results…" /></label><label className="editor-field"><span>Canonical URL</span><input type="url" value={form.canonicalUrl} onChange={event => updateField('canonicalUrl', event.target.value)} placeholder="Optional absolute URL" /></label></div>
                </div>
                <aside className="editor-sidebar">
                  <div className="editor-side-card"><h3>Publication</h3><label className="editor-field"><span>Story status</span><select value={form.status} onChange={event => updateField('status', event.target.value)}><option value="draft">Save as draft</option><option value="published">Publish now</option><option value="scheduled">Schedule for later</option></select></label>{form.status === 'scheduled' && <label className="editor-field"><span>Publish date & time (Ghana time) <b>*</b></span><input required type="datetime-local" value={form.publishAt ? form.publishAt.slice(0, 16) : ''} onChange={event => setForm(current => ({ ...current, publishAt: event.target.value ? new Date(event.target.value + ':00Z').toISOString() : null }))} /></label>}<label className="editor-field"><span>Section</span><select required value={form.category} onChange={event => updateField('category', event.target.value)}>{categories.map(category => <option key={category}>{category}</option>)}</select></label><label className="editor-field"><span>Byline</span><input value={form.author} onChange={event => updateField('author', event.target.value)} /></label></div>
                  <div className="editor-side-card"><h3>Featured image</h3><button type="button" className="newsroom-secondary" disabled={uploading} onClick={() => featuredInput.current?.click()}>{uploading ? 'Uploading…' : 'Upload from computer'}</button><input ref={featuredInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={event => void uploadImage(event.target.files?.[0], 'featured')} /><label className="editor-field"><span>Or use an image URL</span><input type="url" value={form.image.startsWith('storage://') ? '' : form.image} onChange={event => { updateField('image', event.target.value); setImagePreview(event.target.value); }} placeholder="https://…" /></label><label className="editor-field"><span>Image description</span><input value={form.imageAlt} onChange={event => updateField('imageAlt', event.target.value)} placeholder="Describe the image" /></label>{imagePreview && <img className="editor-image-preview" src={imagePreview} alt={form.imageAlt || 'Featured image preview'} />}</div>
                  <div className="editor-publish-note"><ShieldCheck size={17} /><p>Only approved administrators can save or publish. Scheduled stories stay private until their release time.</p></div>
                </aside>
              </div>
              <div className="editor-submit"><button type="button" className="newsroom-secondary" onClick={() => setShowPreview(true)}><Eye size={15}/> Preview story</button><button type="button" className="newsroom-secondary" onClick={() => setShowEditor(false)}>Discard</button><button className="newsroom-primary" disabled={saving}>{saving ? 'Saving story…' : editing ? 'Save changes' : form.status === 'published' ? 'Publish story' : 'Save story'} <ArrowUpRight size={16} /></button></div>
            </form>
          )}

          {showPreview && <div className="editor-preview-backdrop" role="dialog" aria-modal="true" aria-label="Story preview"><section className="editor-preview-panel"><header><div><span className="newsroom-kicker">READER PREVIEW</span><h2>{form.title || 'Untitled story'}</h2></div><button type="button" aria-label="Close preview" onClick={() => setShowPreview(false)}><X size={20}/></button></header><p className="preview-excerpt">{form.excerpt}</p>{imagePreview && <img className="preview-feature-image" src={imagePreview} alt={form.imageAlt || ''}/>}<article className="preview-rich-body" dangerouslySetInnerHTML={{__html:bodyText}}/><footer>Preview only · Changes remain in the editor until you save or publish.</footer></section></div>}

          {tab === 'Categories' && (
            <section className="newsroom-panel category-panel">
              <div className="panel-heading"><div><span className="newsroom-kicker">EDITORIAL STRUCTURE</span><h2>Manage sections</h2></div><span className="category-total">{categories.length} sections</span></div>
              <p className="category-intro">Organise stories into clear sections so readers can find the coverage that matters to them.</p>
              <form className="category-create" onSubmit={addCategory}><input required maxLength={80} value={newCategory} onChange={event => setNewCategory(event.target.value)} placeholder="Name a new section…" /><button className="newsroom-primary"><Plus size={16} /> Add section</button></form>
              <div className="category-list">{categories.map(category => <div className="category-item" key={category}><span className="category-icon"><Tags size={17} /></span><div><b>{category}</b><small>{articles.filter(article => article.category === category).length} stories</small></div>{builtIns.includes(category) ? <span className="protected-tag"><ShieldCheck size={13} /> Core section</span> : <button className="category-delete" onClick={() => void deleteCategory(category)}><Trash2 size={15} /> Remove</button>}</div>)}</div>
            </section>
          )}
          <footer className="newsroom-footer"><span>UNITIMES GHANA <b>·</b> EDITORIAL CMS</span><span><Settings2 size={14} /> Built for careful, independent campus journalism</span></footer>
        </div>
      </section>
    </main>
  );
}
