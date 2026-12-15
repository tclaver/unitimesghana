import { useEffect, useMemo, useState } from 'react';
import AdminDashboard from './AdminDashboard';
import { api } from '@appdeploy/client';
import {
  Search,
  Menu,
  X,
  ArrowUpRight,
  ChevronRight,
  Clock3,
  CalendarDays,
  Share2,
  Copy,
  Facebook,
  Instagram,
  Youtube,
  Send,
  MessageCircle,
  TrendingUp,
  GraduationCap,
  BookOpen,
  Globe2,
  Sparkles,
  ArrowUp,
  Mail,
  ChevronDown,
} from 'lucide-react';

type Category = 'General' | 'KNUST' | 'Other Campus' | 'Scholarship' | 'Trends';
type Story = {
  id: number;
  slug: string;
  category: Category;
  title: string;
  excerpt: string;
  author: string;
  date: string;
  time: string;
  image: string;
  body: string[] | string;
  featured?: boolean;
};
const categories: Category[] = [
  'General',
  'KNUST',
  'Other Campus',
  'Scholarship',
  'Trends',
];
const sampleStories: Story[] = [
  {
    id: 1,
    slug: 'campus-reporting-guide',
    category: 'KNUST',
    title:
      'Inside campus life: the stories shaping the next generation of Ghanaian leaders',
    excerpt:
      'A sample editorial feature showing how UniTimes brings student voices, campus developments and ideas into focus.',
    author: 'UniTimes Editorial Desk',
    date: 'Oct 15, 2026',
    time: '8 min read',
    image:
      'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1400&q=85',
    featured: true,
    body: [
      'This illustrative sample article demonstrates the reading experience planned for UniTimes Ghana. It is not a report of a verified event. Replace this copy with an editor-approved story before publication.',
      'University communities are full of ideas, questions and experiences worth documenting. A strong campus newsroom listens carefully, checks details and gives readers enough context to understand why a story matters.',
      'UniTimes Ghana aims to make campus updates, educational information and public-interest reporting accessible to students and readers across the country. This sample layout supports clear headlines, useful context and links to related coverage.',
    ],
  },
  {
    id: 2,
    slug: 'student-innovation',
    category: 'Other Campus',
    title:
      'Student innovation and the ideas turning university projects into practical solutions',
    excerpt:
      'A sample campus story template focused on research, student enterprise and community impact.',
    author: 'Campus Desk',
    date: 'Oct 14, 2026',
    time: '5 min read',
    image:
      'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=80',
    body: [
      'This is demonstration copy, not a verified news report. Editors can replace it with sourced reporting and interviews.',
      'Student-led projects can connect classroom learning with real needs in communities. The most useful coverage explains the challenge, the people involved and what happens next.',
    ],
  },
  {
    id: 3,
    slug: 'scholarship-checklist',
    category: 'Scholarship',
    title:
      'Scholarship search checklist: documents to prepare before you apply',
    excerpt:
      'A practical evergreen guide to organising applications without missing important details.',
    author: 'Education Desk',
    date: 'Oct 13, 2026',
    time: '4 min read',
    image:
      'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=900&q=80',
    body: [
      'This guide is general educational information, not a specific scholarship announcement. Always confirm eligibility and deadlines with the official provider.',
      'Prepare academic records, identification, a current CV and references where required. Requirements vary, so use the provider’s official application checklist as the final authority.',
      'Before submitting, review every field, confirm the deadline in the provider’s time zone and save a copy of your application.',
    ],
  },
  {
    id: 4,
    slug: 'ghana-digital-opportunities',
    category: 'General',
    title:
      'Digital skills and the changing opportunities for young people in Ghana',
    excerpt:
      'A sample explainer on skills, access and the evolving world of work.',
    author: 'General News Desk',
    date: 'Oct 12, 2026',
    time: '6 min read',
    image:
      'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80',
    body: [
      'This illustrative explainer is sample content for the website demonstration. It does not claim a new policy or announcement.',
      'Digital skills can complement training across many fields. Readers should look for credible training providers, transparent costs and clear information about outcomes.',
    ],
  },
  {
    id: 5,
    slug: 'student-wellbeing',
    category: 'KNUST',
    title: 'Building a balanced student routine: study, community and rest',
    excerpt:
      'An evergreen student-life feature about routines that make demanding semesters easier to navigate.',
    author: 'Campus Desk',
    date: 'Oct 11, 2026',
    time: '3 min read',
    image:
      'https://images.unsplash.com/photo-1529390079861-591de354faf5?auto=format&fit=crop&w=900&q=80',
    body: [
      'This sample feature is intended to demonstrate editorial presentation. Replace it with reviewed material before publishing.',
      'Planning study blocks, keeping track of important dates and making time for rest can help students approach busy periods with more structure.',
    ],
  },
  {
    id: 6,
    slug: 'youth-culture-online',
    category: 'Trends',
    title:
      'How online communities influence the conversations young Ghanaians are having',
    excerpt:
      'A sample trends feature exploring digital culture and the speed of online conversations.',
    author: 'Trends Desk',
    date: 'Oct 10, 2026',
    time: '4 min read',
    image:
      'https://images.unsplash.com/photo-1516321497487-e288fb19713f?auto=format&fit=crop&w=900&q=80',
    body: [
      'This is illustrative sample content and should not be mistaken for a verified trend report.',
      'Online conversations move quickly. Responsible coverage distinguishes confirmed information from speculation and gives context rather than amplifying unverified claims.',
    ],
  },
  {
    id: 7,
    slug: 'application-planning',
    category: 'Scholarship',
    title:
      'How to build a simple application calendar for grants and fellowships',
    excerpt:
      'A straightforward way to track requirements, references and confirmed deadlines.',
    author: 'Education Desk',
    date: 'Oct 09, 2026',
    time: '4 min read',
    image:
      'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=900&q=80',
    body: [
      'This is a general planning guide, not a live opportunity listing. Confirm each deadline with the official provider.',
      'Create a separate entry for each opportunity with eligibility, required documents, contact details and the official application link. Set reminders several days before each confirmed deadline.',
    ],
  },
  {
    id: 8,
    slug: 'public-interest-explainer',
    category: 'General',
    title: 'A reader’s guide to checking public-interest information online',
    excerpt:
      'Simple habits for checking sources, dates, claims and context before sharing a story.',
    author: 'News Desk',
    date: 'Oct 08, 2026',
    time: '5 min read',
    image:
      'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=900&q=80',
    body: [
      'This sample explainer demonstrates the site’s article structure.',
      'Check who published a claim, when it was published and whether other reliable sources corroborate it. Original documents and direct statements can help readers assess context.',
    ],
  },
  {
    id: 9,
    slug: 'campus-community',
    category: 'Other Campus',
    title:
      'Campus communities create space for service, creativity and collaboration',
    excerpt:
      'A sample feature format for reporting on student associations and community initiatives.',
    author: 'Campus Desk',
    date: 'Oct 07, 2026',
    time: '4 min read',
    image:
      'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=900&q=80',
    body: [
      'Sample demonstration copy. Confirm names, dates and quotes before publication.',
      'Campus groups can bring people together around shared interests and local needs. Good reporting includes participants’ perspectives and practical information for readers.',
    ],
  },
  {
    id: 10,
    slug: 'culture-watch',
    category: 'Trends',
    title:
      'Culture watch: the conversations, creativity and ideas worth exploring',
    excerpt:
      'A flexible editorial slot for verified entertainment and lifestyle coverage.',
    author: 'Trends Desk',
    date: 'Oct 06, 2026',
    time: '3 min read',
    image:
      'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80',
    body: [
      'This sample story is a placeholder for editor-verified culture coverage.',
      'The Trends desk will prioritise context, clear attribution and links to primary sources when discussing fast-moving online stories.',
    ],
  },
];
const socials = [
  {
    name: 'WhatsApp Channel',
    url: 'https://whatsapp.com/',
    icon: MessageCircle,
  },
  { name: 'TikTok', url: 'https://www.tiktok.com/', icon: Sparkles },
  { name: 'Telegram', url: 'https://telegram.org/', icon: Send },
  { name: 'Facebook', url: 'https://www.facebook.com/', icon: Facebook },
  { name: 'Instagram', url: 'https://www.instagram.com/', icon: Instagram },
  { name: 'YouTube', url: 'https://www.youtube.com/', icon: Youtube },
];
function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
function routeFromLocation() {
  const parts = window.location.pathname.split('/').filter(Boolean).map(part => decodeURIComponent(part));
  if (window.location.hash.toLowerCase() === '#admin' || parts[0] === 'admin') return { page: 'Admin', slug: '', categorySlug: '' };
  if (parts[0] === 'story' && parts[1]) return { page: 'Article', slug: parts[1], categorySlug: '' };
  if (parts[0] === 'category' && parts[1]) {
    const category = categories.find(item => slugify(item) === parts[1]);
    return { page: category || parts[1].split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '), slug: '', categorySlug: parts[1] };
  }
  if (parts[0] === 'page' && parts[1]) {
    const pages: Record<string, string> = { 'about-us': 'About Us', 'contact-us': 'Contact Us', 'advertise-with-us': 'Advertise With Us', 'follow-us': 'Follow Us', 'privacy-policy': 'Privacy Policy', 'terms-of-use': 'Terms of Use', disclaimer: 'Disclaimer' };
    if (pages[parts[1]]) return { page: pages[parts[1]], slug: '', categorySlug: '' };
  }
  if (parts[0] === 'search') return { page: 'Search', slug: '', categorySlug: '' };
  if (parts[0] === 'latest') return { page: 'Latest News', slug: '', categorySlug: '' };
  if (parts.length >= 2) return { page: 'Article', slug: parts[1], categorySlug: parts[0] };
  if (parts.length === 1) {
    const category = categories.find(item => slugify(item) === parts[0]);
    return { page: category || parts[0].split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '), slug: '', categorySlug: parts[0] };
  }
  return { page: 'Home', slug: '', categorySlug: '' };
}
const routePath = (path: string) => {
  const target = new URL(path || './', window.location.origin + '/').pathname.split('/').filter(Boolean);
  const currentDirectory = window.location.pathname.split('/').filter(Boolean);
  currentDirectory.pop();
  let common = 0;
  while (common < currentDirectory.length && common < target.length && currentDirectory[common] === target[common]) common += 1;
  const relative = [...Array(currentDirectory.length - common).fill('..'), ...target.slice(common)].join('/');
  return relative || './';
};
const shareUrlFor = (slug: string) => 'https://api-v2.appdeploy.ai/app/unitimes-ghana-acmmv4/api/share/' + encodeURIComponent(slug);
function App() {
  const [stories, setStories] = useState<Story[]>([]);
  const [storiesLoadError, setStoriesLoadError] = useState(false);
  const [menuCategories, setMenuCategories] = useState<string[]>(categories);
  void sampleStories;
  const initialRoute = routeFromLocation();
  const [page, setPage] = useState(initialRoute.page),
    [article, setArticle] = useState<Story | null>(null),
    [searchOpen, setSearchOpen] = useState(false),
    [query, setQuery] = useState(''),
    [mobileOpen, setMobileOpen] = useState(false),
    [sort, setSort] = useState('Latest'),
    [limit, setLimit] = useState(6),
    [toast, setToast] = useState(''),
    [contactSent, setContactSent] = useState(false),
    [articleLoading, setArticleLoading] = useState(initialRoute.page === 'Article'),
    [articleNotFound, setArticleNotFound] = useState(false);
  const [currentSlug, setCurrentSlug] = useState(initialRoute.slug);
  const go = (next: string) => {
    const isCategory = menuCategories.includes(next);
    const infoSlug = slugify(next);
    const path = next === 'Home' ? './' : next === 'Admin' ? 'admin' : isCategory ? infoSlug : next === 'Search' ? 'search' : next === 'Latest News' ? 'latest' : 'page/' + infoSlug;
    window.history.pushState({}, '', routePath(path));
    setPage(next);
    setCurrentSlug('');
    setArticle(null);
    setArticleLoading(false);
    setArticleNotFound(false);
    setMobileOpen(false);
    setSearchOpen(false);
    setLimit(6);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const openStory = (s: Story) => {
    window.history.pushState({}, '', routePath(slugify(s.category) + '/' + encodeURIComponent(s.slug)));
    setCurrentSlug(s.slug);
    setArticle(s);
    setArticleLoading(false);
    setArticleNotFound(false);
    setPage('Article');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  useEffect(() => {
    let active = true;
    api.get('/api/categories').then(({ data }) => {
      if (!active || !Array.isArray(data.categories)) return;
      const names = [...new Set([...categories, ...data.categories.filter((name: unknown): name is string => typeof name === 'string' && !!name.trim())])];
      setMenuCategories(names);
      if (initialRoute.categorySlug && !initialRoute.slug) {
        const match = names.find(name => slugify(name) === initialRoute.categorySlug);
        if (match) setPage(match);
      }
    }).catch(() => { if (active) setMenuCategories(categories); });
    api.get('/api/articles').then(({ data }) => {
      if (!active) return;
      if (!Array.isArray(data.articles)) {
        setStories([]);
        setStoriesLoadError(true);
        return;
      }
      const live: Story[] = data.articles.map((a: {id:string;slug:string;category:string;title:string;excerpt:string;author:string;publishedAt?:string;image:string;body:string | string[]}) => ({
        id: a.id as unknown as number,
        slug: a.slug,
        category: a.category as Category,
        title: a.title,
        excerpt: a.excerpt,
        author: a.author,
        date: a.publishedAt ? new Date(a.publishedAt).toLocaleDateString() : '',
        time: '',
        image: a.image || '',
        body: Array.isArray(a.body) ? a.body : (a.body ? a.body.split(/\r?\n\r?\n/) : [a.excerpt])
      }));
      setStories(live);
      setStoriesLoadError(false);
    }).catch(() => {
      if (!active) return;
      setStories([]);
      setStoriesLoadError(true);
    });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    const onPopState = () => {
      const route = routeFromLocation();
      setPage(route.page);
      setCurrentSlug(route.slug);
      setArticle(null);
      setArticleLoading(route.page === 'Article');
      setArticleNotFound(false);
      setMobileOpen(false);
      setSearchOpen(false);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);
  useEffect(() => {
    if (page !== 'Article' || !currentSlug) return;
    const existing = stories.find(item => item.slug === currentSlug);
    if (existing) {
      setArticle(existing);
      setArticleLoading(false);
      setArticleNotFound(false);
      return;
    }
    let active = true;
    setArticle(null);
    setArticleLoading(true);
    setArticleNotFound(false);
    api.get('/api/articles/' + encodeURIComponent(currentSlug)).then(({ data }) => {
      if (!active) return;
      if (!data.article) {
        setArticle(null);
        setArticleNotFound(true);
        setArticleLoading(false);
        return;
      }
      const a = data.article;
      setArticle({ id: a.id as unknown as number, slug: a.slug, category: a.category as Category, title: a.title, excerpt: a.excerpt, author: a.author, date: a.publishedAt ? new Date(a.publishedAt).toLocaleDateString() : '', time: '', image: a.image || '', body: a.body || '' });
      setArticleLoading(false);
      setArticleNotFound(false);
    }).catch(() => {
      if (!active) return;
      setArticle(null);
      setArticleNotFound(true);
      setArticleLoading(false);
    });
    return () => { active = false; };
  }, [page, currentSlug, stories]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    const title = article ? article.title + ' | UniTimes Ghana' : page === 'Home' ? 'UniTimes Ghana — News, Campus, Scholarships & Trends' : page + ' | UniTimes Ghana';
    const description = article ? (article.excerpt || article.title).slice(0, 300) : 'News, campus updates, scholarship guidance and stories that matter from across Ghana.';
    const canonicalPath = article ? slugify(article.category) + '/' + encodeURIComponent(article.slug) : '';
    const canonical = article ? new URL(canonicalPath, window.location.origin + '/').href : window.location.href.split('#')[0];
    if (article && window.location.pathname !== new URL(canonicalPath, window.location.origin + '/').pathname) {
      window.history.replaceState({}, '', routePath(canonicalPath));
    }
    const image = article?.image ? new URL(article.image, document.baseURI).href : '';
    document.title = title;
    const setMeta = (key: string, value: string, property = false) => {
      const selector = property ? 'property' : 'name';
      let element = document.head.querySelector<HTMLMetaElement>('meta[' + selector + '=\"' + key + '\"]');
      if (!element) { element = document.createElement('meta'); element.setAttribute(selector, key); document.head.appendChild(element); }
      element.content = value;
    };
    setMeta('description', description);
    setMeta('og:title', title, true); setMeta('og:description', description, true); setMeta('og:type', article ? 'article' : 'website', true); setMeta('og:url', canonical, true); setMeta('og:site_name', 'UniTimes Ghana', true);
    setMeta('twitter:card', article?.image ? 'summary_large_image' : 'summary'); setMeta('twitter:title', title); setMeta('twitter:description', description);
    if (image) { setMeta('og:image', image, true); setMeta('twitter:image', image); }
    let link = document.head.querySelector<HTMLLinkElement>('link[rel=\"canonical\"]');
    if (!link) { link = document.createElement('link'); link.rel = 'canonical'; document.head.appendChild(link); }
    link.href = canonical;
  }, [article, page]);
  const found = useMemo(() => {
    let list = stories.filter(
      s =>
        s.title.toLowerCase().includes(query.toLowerCase()) ||
        s.excerpt.toLowerCase().includes(query.toLowerCase()) ||
        s.category.toLowerCase().includes(query.toLowerCase()) ||
        s.author.toLowerCase().includes(query.toLowerCase())
    );
    if (sort === 'Oldest') list = [...list].reverse();
    return list;
  }, [query, sort]);
  const categoryStories = (c: string) => {
    let list = stories.filter(s => s.category === c);
    return sort === 'Oldest' ? [...list].reverse() : list;
  };
  const notice = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2600);
  };
  const copyLink = async () => {
    try {
      const url = article ? shareUrlFor(article.slug) : window.location.href;
      await navigator.clipboard.writeText(url);
      notice('Link copied to clipboard');
    } catch {
      notice('Copy is unavailable in this browser');
    }
  };
  const share = (network: string) => {
    const url = encodeURIComponent(article ? shareUrlFor(article.slug) : window.location.href);
    const text = encodeURIComponent(article?.title || 'UniTimes Ghana');
    const urls: Record<string, string> = {
      WhatsApp: 'https://wa.me/?text=' + text + '%20' + url,
      Facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + url,
      X: 'https://twitter.com/intent/tweet?text=' + text + '&url=' + url,
      Telegram: 'https://t.me/share/url?url=' + url + '&text=' + text,
    };
    window.open(urls[network], '_blank', 'noopener,noreferrer');
  };
  const storyCard = (s: Story, large = false) => (
    <button
      className={'story-card ' + (large ? 'story-card-large' : '')}
      key={s.id}
      onClick={() => openStory(s)}
    >
      <div className="thumb">
        <img src={s.image} alt={s.title} loading="lazy" />
        <span className="category-tag">{s.category}</span>
      </div>
      <div className="story-copy">
        <h3>{s.title}</h3>
        <p>{s.excerpt}</p>
        <div className="meta">
          <span>{s.author}</span>
          <span>
            <CalendarDays size={13} />
            {s.date}
          </span>
        </div>
      </div>
    </button>
  );
  const section = (title: string, cat: string) => (
    <section className="section wrap" key={cat}>
      <div className="section-heading">
        <div>
          <span className="eyebrow">THE LATEST</span>
          <h2>{title}</h2>
        </div>
        <button className="text-link" onClick={() => go(cat)}>
          View all <ArrowUpRight size={16} />
        </button>
      </div>
      <div className="card-grid">
        {categoryStories(cat)
          .slice(0, 3)
          .map(s => storyCard(s))}
      </div>
    </section>
  );
  const header = (
    <>
      <div className="topline">
        <div className="wrap topline-inner">
          <span>GHANA'S CAMPUS & PUBLIC INTEREST NEWSROOM</span>
          <span className="top-date">Thursday, 15 October 2026</span>
          <div className="top-social">
            {socials.slice(3, 6).map(s => (
              <a
                key={s.name}
                href={s.url}
                target="_blank"
                rel="noreferrer"
                aria-label={s.name}
              >
                <s.icon size={14} />
              </a>
            ))}
          </div>
        </div>
      </div>
      <header className="site-header">
        <div className="wrap header-main">
          <button
            className="brand"
            onClick={() => go('Home')}
            aria-label="UniTimes Ghana home"
          >
            <span className="brand-mark">
              U<span>.</span>
            </span>
            <span className="brand-words">
              <strong>
                UniTimes <b>Ghana</b>
              </strong>
              <small>NEWS • CAMPUS • OPPORTUNITY</small>
            </span>
          </button>
          <div className="header-actions">
            <button
              className="icon-btn search-toggle"
              onClick={() => setSearchOpen(!searchOpen)}
              aria-label="Search"
            >
              <Search />
            </button>
            <button className="follow-btn" onClick={() => go('Follow Us')}>
              Follow us <ArrowUpRight size={15} />
            </button>
            <button
              className="icon-btn mobile-toggle"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        <nav className={'nav-bar ' + (mobileOpen ? 'nav-open' : '')}>
          <div className="wrap nav-inner">
            {['Home', ...menuCategories].map(n => (
              <button
                key={n}
                className={
                  'nav-item ' +
                  (page === n || (page === 'Article' && article?.category === n)
                    ? 'active'
                    : '')
                }
                onClick={() => go(n)}
              >
                {n}
              </button>
            ))}
            <button
              className="nav-search"
              onClick={() => setSearchOpen(!searchOpen)}
            >
              <Search size={15} /> Search
            </button>
          </div>
        </nav>
        {searchOpen && (
          <div className="search-panel">
            <div className="wrap search-box">
              <Search size={20} />
              <input
                autoFocus
                placeholder="Search headlines, topics, categories..."
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && go('Search')}
              />
              <button className="orange-btn" onClick={() => go('Search')}>
                Search stories
              </button>
              <button
                className="icon-btn"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
              >
                <X />
              </button>
            </div>
          </div>
        )}
      </header>
    </>
  );
  const footer = (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div className="footer-brand">
          <button className="brand brand-footer" onClick={() => go('Home')}>
            <span className="brand-mark">
              U<span>.</span>
            </span>
            <span className="brand-words">
              <strong>
                UniTimes <b>Ghana</b>
              </strong>
              <small>NEWS • CAMPUS • OPPORTUNITY</small>
            </span>
          </button>
          <p>
            News, campus updates, scholarships and stories that matter to
            students and the wider Ghanaian public.
          </p>
          <div className="footer-social">
            {socials.map(s => (
              <a
                key={s.name}
                href={s.url}
                target="_blank"
                rel="noreferrer"
                aria-label={s.name}
              >
                <s.icon size={17} />
              </a>
            ))}
          </div>
        </div>
        <div>
          <h4>Explore</h4>
          {[
            'Home',
            'General',
            'KNUST',
            'Other Campus',
            'Scholarship',
            'Trends',
          ].map(n => (
            <button className="footer-link" key={n} onClick={() => go(n)}>
              {n}
            </button>
          ))}
        </div>
        <div>
          <h4>UniTimes</h4>
          {['About Us', 'Contact Us', 'Advertise With Us', 'Follow Us', 'Admin'].map(
            n => (
              <button className="footer-link" key={n} onClick={() => go(n)}>
                {n}
              </button>
            )
          )}
        </div>
        <div className="footer-note">
          <h4>Stay informed</h4>
          <p>
            Follow the channels you use for campus updates, education news and
            more.
          </p>
          <button className="outline-light" onClick={() => go('Follow Us')}>
            Find our channels <ChevronRight size={16} />
          </button>
        </div>
      </div>
      <div className="wrap footer-bottom">
        <span>
          © {new Date().getFullYear()} UniTimes Ghana. All rights reserved.
        </span>
        <div>
          {['Privacy Policy', 'Terms of Use', 'Disclaimer'].map(n => (
            <button key={n} onClick={() => go(n)}>
              {n}
            </button>
          ))}
        </div>
      </div>
    </footer>
  );
  const homepage = () => {
    const lead = stories[0];
    if (!lead) {
      return (
        <main className="wrap inner-page">
          <div className="empty-state">
            <BookOpen size={34} />
            <h3>{storiesLoadError ? 'Stories are temporarily unavailable' : 'No published stories yet'}</h3>
            <p>{storiesLoadError ? 'The newsroom could not load the live article feed. Please refresh shortly.' : 'Published stories from the UniTimes newsroom will appear here.'}</p>
            <button className="outline-btn" onClick={() => window.location.reload()}>Refresh stories</button>
          </div>
        </main>
      );
    }
    return (
      <>
        <div className="breaking">
          <div className="wrap breaking-inner">
            <span className="breaking-label">
              <span className="pulse-dot" /> EDITOR'S NOTE
            </span>
            <div className="ticker-clip">
              <div className="ticker-track">
                <span>
                  News, campus updates and opportunities from across Ghana.
                </span>
                <span aria-hidden="true">
                  News, campus updates and opportunities from across Ghana.
                </span>
              </div>
            </div>
          </div>
        </div>
        <main>
          <section className="wrap hero-section">
            <div className="hero-topline">
              <span className="eyebrow">THE FRONT PAGE</span>
            </div>
            <div className="hero-grid">
              <button className="lead-story" onClick={() => openStory(lead)}>
                <img src={lead.image} alt={lead.title} />
                <span className="lead-shade" />
                <span className="lead-content">
                  <span className="category-tag">{lead.category}</span>
                  <span className="lead-kicker">THE CAMPUS EDITION</span>
                  <strong>{lead.title}</strong>
                  <span className="lead-excerpt">{lead.excerpt}</span>
                  <span className="lead-byline">
                    {lead.author} <span>·</span> {lead.date}{' '}
                    <ArrowUpRight size={17} />
                  </span>
                </span>
              </button>
              <div className="hero-side">
                <div className="side-heading">
                  <span>EDITOR'S PICKS</span>
                  <span className="side-line" />
                </div>
                {stories.slice(1, 4).map((s, i) => (
                  <button
                    className="side-story"
                    key={s.id}
                    onClick={() => openStory(s)}
                  >
                    <span className="side-number">0{i + 1}</span>
                    <img src={s.image} alt="" loading="lazy" />
                    <span className="side-copy">
                      <span className="mini-category">{s.category}</span>
                      <strong>{s.title}</strong>
                      <small>{s.date}</small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                ))}
                <div className="editor-note">
                  <Sparkles size={18} />
                  <p>
                    <strong>Our editorial promise</strong>
                    <br />
                    Useful information, clear sourcing and stories that put
                    readers first.
                  </p>
                </div>
              </div>
            </div>
          </section>
          <section className="wrap latest-section">
            <div className="section-heading">
              <div>
                <span className="eyebrow">WHAT'S HAPPENING</span>
                <h2>
                  Latest stories<span className="orange-period">.</span>
                </h2>
              </div>
              <button className="text-link" onClick={() => go('Latest News')}>
                All latest news <ArrowUpRight size={16} />
              </button>
            </div>
            <div className="latest-grid">
              {stories.slice(1, 5).map((s, i) => (
                <div className={i === 0 ? 'latest-feature' : ''} key={s.id}>
                  {storyCard(s, i === 0)}
                </div>
              ))}
            </div>
          </section>
          {section('KNUST & campus life', 'KNUST')}
          {section('General news', 'General')}
          {section('Across other campuses', 'Other Campus')}
          <section className="scholarship-band">
            <div className="wrap scholarship-inner">
              <div className="scholarship-intro">
                <span className="eyebrow">EDUCATION DESK</span>
                <h2>
                  Opportunity starts
                  <br />
                  with the right information.
                </h2>
                <p>
                  Guides and scholarship information designed to help you plan
                  your next step.
                </p>
                <button
                  className="orange-btn"
                  onClick={() => go('Scholarship')}
                >
                  Explore scholarships <ArrowUpRight size={16} />
                </button>
              </div>
              <div className="opportunity-list">
                {stories
                  .filter(s => s.category === 'Scholarship')
                  .map((s, i) => (
                    <button
                      className="opportunity-row"
                      key={s.id}
                      onClick={() => openStory(s)}
                    >
                      <span className="opportunity-icon">
                        <GraduationCap size={22} />
                      </span>
                      <span>
                        <small>GUIDE · {s.date}</small>
                        <strong>{s.title}</strong>
                        <em>
                          General guidance · verify details with official
                          providers
                        </em>
                      </span>
                      <ArrowUpRight size={18} />
                    </button>
                  ))}
              </div>
            </div>
          </section>
          {section('Trending conversations', 'Trends')}
          <section className="wrap follow-strip">
            <div className="follow-icon">
              <Send size={24} />
            </div>
            <div>
              <span className="eyebrow">JOIN THE COMMUNITY</span>
              <h2>Stay close to the stories that matter.</h2>
              <p>
                Follow UniTimes Ghana for campus updates, education news and new
                opportunities.
              </p>
            </div>
            <button className="orange-btn" onClick={() => go('Follow Us')}>
              Follow UniTimes <ArrowUpRight size={16} />
            </button>
          </section>
        </main>
      </>
    );
  };
  const categoryPage = (cat: string) => {
    const list = categoryStories(cat);
    return (
      <main className="wrap inner-page">
        <div className="page-heading">
          <span className="eyebrow">UNItIMES GHANA / CATEGORY</span>
          <h1>
            {cat}
            <span className="orange-period">.</span>
          </h1>
          <p>
            {(
              {
                General:
                  'Important developments, explainers and public-interest stories from Ghana and beyond.',
                KNUST:
                  'Campus announcements, student life, university updates and stories from KNUST.',
                'Other Campus':
                  'News, student life and developments from tertiary institutions across Ghana.',
                Scholarship:
                  'Scholarship guidance, grants, bursaries and educational opportunities. Always confirm details with official providers.',
                Trends:
                  'Culture, entertainment, online conversations and stories people are talking about.',
              } as Record<string, string>
            )[cat] || 'The latest stories from UniTimes Ghana.'}
          </p>
        </div>
        <div className="list-controls">
          <span>{list.length} stories</span>
          <label>
            Sort by{' '}
            <select value={sort} onChange={e => setSort(e.target.value)}>
              <option>Latest</option>
              <option>Oldest</option>
            </select>
          </label>
        </div>
        {list.length ? (
          <>
            <div className="category-feature">
              {storyCard(list[0], true)}
              <div className="category-feature-note">
                <span className="eyebrow">EDITORIAL NOTE</span>
                <h3>Stories with context. Information with purpose.</h3>
                <p>Reporting from the UniTimes Ghana newsroom, with context and information for readers.</p>
              </div>
            </div>
            <div className="card-grid">
              {list.slice(1, limit).map(s => storyCard(s))}
            </div>
            {list.length > limit && (
              <div className="load-wrap">
                <button
                  className="outline-btn"
                  onClick={() => setLimit(limit + 6)}
                >
                  Load more stories <ChevronDown size={16} />
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="empty-state">
            <BookOpen size={34} />
            <h3>No stories in this category yet</h3>
            <p>Check back soon or explore another section.</p>
            <button className="orange-btn" onClick={() => go('Home')}>
              Back to homepage
            </button>
          </div>
        )}
      </main>
    );
  };
  const searchPage = () => (
    <main className="wrap inner-page">
      <div className="page-heading">
        <span className="eyebrow">DISCOVER</span>
        <h1>
          Search stories<span className="orange-period">.</span>
        </h1>
        <p>Find stories by headline, keyword, author or category.</p>
      </div>
      <div className="search-large">
        <Search />
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Try campus, scholarship, digital skills..."
        />
      </div>
      <div className="list-controls">
        <span>
          {found.length} result{found.length === 1 ? '' : 's'}
          {query ? ' for “' + query + '”' : ''}
        </span>
        <label>
          Sort by{' '}
          <select value={sort} onChange={e => setSort(e.target.value)}>
            <option>Latest</option>
            <option>Oldest</option>
          </select>
        </label>
      </div>
      {found.length ? (
        <div className="card-grid">
          {found.slice(0, limit).map(s => storyCard(s))}
        </div>
      ) : (
        <div className="empty-state">
          <Search size={34} />
          <h3>No matching stories</h3>
          <p>Try a broader keyword or choose a category.</p>
          <button
            className="outline-btn"
            onClick={() => {
              setQuery('');
              go('Home');
            }}
          >
            Clear search
          </button>
        </div>
      )}
    </main>
  );
  const articlePage = () => {
    if (!article) {
      return (
        <main className="wrap inner-page info-page">
          <span className="eyebrow">STORY UNAVAILABLE</span>
          <h1>{articleLoading ? 'Loading article…' : articleNotFound ? 'Article Not Found' : 'Article unavailable'}</h1>
          <p className="info-intro">
            {articleNotFound
              ? 'The article may have been moved, its link may be incomplete, or it may no longer be available.'
              : 'Please wait while we retrieve this story.'}
          </p>
          {!articleLoading && articleNotFound && (
            <button className="orange-btn" type="button" onClick={() => go('Home')}>
              Back to homepage <ArrowUpRight size={16} />
            </button>
          )}
        </main>
      );
    }
    return (
      <main className="wrap article-layout">
        <article className="article-main">
          <nav className="article-breadcrumbs" aria-label="Breadcrumb">
            <button type="button" onClick={() => go('Home')}>Home</button>
            <ChevronRight size={14} aria-hidden="true" />
            <button type="button" onClick={() => go(article.category)}>{article.category}</button>
            <ChevronRight size={14} aria-hidden="true" />
            <a href={routePath(slugify(article.category) + '/' + encodeURIComponent(article.slug))} aria-current="page">{article.title}</a>
          </nav>
          <span className="category-tag article-tag">{article.category}</span>
          <h1>{article.title}</h1>
          <p className="standfirst">{article.excerpt}</p>
          <div className="article-byline">
            <span className="avatar">{article.author.slice(0, 1)}</span>
            <span>
              <strong>{article.author}</strong>
              <small>
                <CalendarDays size={13} /> {article.date} <span>·</span>{' '}
                <Clock3 size={13} /> {article.time}
              </small>
            </span>
          </div>
          {article.image && <figure className="article-figure"><img src={article.image} alt={article.title} /></figure>}
          <div className="share-row">
            <span>SHARE THIS STORY</span>
            {['WhatsApp', 'Facebook', 'X', 'Telegram'].map(n => (
              <button key={n} onClick={() => share(n)}>
                {n}
              </button>
            ))}
            <button className="copy-share" onClick={copyLink}>
              <Copy size={14} /> Copy link
            </button>
          </div>
          <div className="article-body">
            {(Array.isArray(article.body) ? article.body : [article.body || '']).map((p, i) => {
              if (p.trim().startsWith('<')) return <div key={i} dangerouslySetInnerHTML={{ __html: p }} />;
              const imageMatch = p.match(/^!\[([^\]]*)\]\((https?:\/\/[^)]+)\)$/);
              if (imageMatch) return <figure className="article-inline-image" key={i}><img src={imageMatch[2]} alt={imageMatch[1]} loading="lazy" /></figure>;
              const aligned = p.match(/^\[align:(left|center|right)\]([\s\S]*?)\[\/align\]$/);
              const content = aligned ? aligned[2] : p;
              const inline = (value: string) => value.split(/(\*\*.*?\*\*|~~.*?~~|\*[^*]+\*|<u>.*?<\/u>|\[[^\]]+\]\(https?:\/\/[^)]+\))/g).filter(Boolean).map((part, index) => {
                if (part.startsWith('**') && part.endsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
                if (part.startsWith('~~') && part.endsWith('~~')) return <del key={index}>{part.slice(2, -2)}</del>;
                if (part.startsWith('<u>') && part.endsWith('</u>')) return <u key={index}>{part.slice(3, -4)}</u>;
                if (part.startsWith('*') && part.endsWith('*')) return <em key={index}>{part.slice(1, -1)}</em>;
                const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
                if (link) return <a key={index} href={link[2]} target="_blank" rel="noopener noreferrer">{link[1]}</a>;
                return part;
              });
              const lines = content.split('\n');
              const listItems = lines.filter(line => /^\s*(?:- |\d+\. )/.test(line));
              const rendered = listItems.length === lines.length && lines.length > 0
                ? (lines[0].trim().startsWith('-') ? <ul>{lines.map((line, index) => <li key={index}>{inline(line.replace(/^\s*- /, ''))}</li>)}</ul> : <ol>{lines.map((line, index) => <li key={index}>{inline(line.replace(/^\s*\d+\. /, ''))}</li>)}</ol>)
                : content.startsWith('## ') ? <h2>{inline(content.slice(3))}</h2>
                : content.startsWith('### ') ? <h3>{inline(content.slice(4))}</h3>
                : content.startsWith('> ') ? <blockquote>{inline(content.slice(2))}</blockquote>
                : <p>{lines.map((line, index) => <span key={index}>{index > 0 && <br />}{inline(line)}</span>)}</p>;
              return aligned ? <div key={i} style={{ textAlign: aligned[1] as 'left' | 'center' | 'right' }}>{rendered}</div> : <div key={i}>{rendered}</div>;
            })}

          </div>
          <div className="related-heading">
            <h2>Related stories</h2>
            <button className="text-link" onClick={() => go(article.category)}>
              View category <ArrowUpRight size={15} />
            </button>
          </div>
          <div className="related-grid">
            {stories
              .filter(
                s => s.category === article.category && s.id !== article.id
              )
              .slice(0, 2)
              .map(s => storyCard(s))}
          </div>
        </article>
        <aside className="article-sidebar">
          <div className="sidebar-box">
            <span className="eyebrow">LATEST STORIES</span>
            {stories
              .filter(s => s.id !== article.id)
              .slice(0, 5)
              .map(s => (
                <button
                  className="sidebar-story"
                  key={s.id}
                  onClick={() => openStory(s)}
                >
                  <img src={s.image} alt="" loading="lazy" />
                  <span>
                    <small>{s.category}</small>
                    <strong>{s.title}</strong>
                    <em>{s.date}</em>
                  </span>
                </button>
              ))}
          </div>
          <div className="sidebar-promo">
            <TrendingUp size={22} />
            <h3>
              More stories.
              <br />
              More perspective.
            </h3>
            <p>Explore campus news, education and trends from across Ghana.</p>
            <button className="orange-btn" onClick={() => go('Home')}>
              Explore UniTimes <ArrowUpRight size={15} />
            </button>
          </div>
        </aside>
      </main>
    );
  };
  const infoPage = () => {
    const info: Record<
      string,
      { kicker: string; title: string; body: string; points: string[] }
    > = {
      'About Us': {
        kicker: 'OUR MISSION',
        title: 'Stories that matter. Information you can use.',
        body: 'UniTimes Ghana is a digital media platform focused on news, campus updates, scholarships, educational information and trending stories from KNUST, other tertiary institutions across Ghana and the wider public.',
        points: [
          'Make useful news and education information accessible.',
          'Bring student voices and campus communities into the conversation.',
          'Prioritise accuracy, context, attribution and responsible reporting.',
        ],
      },
      'Contact Us': {
        kicker: 'GET IN TOUCH',
        title: 'We would like to hear from you.',
        body: 'Send an editorial tip, correction, partnership enquiry or general message. Official contact details can be added here once verified.',
        points: [
          'Editorial tips and corrections',
          'Campus news and event submissions',
          'General enquiries and feedback',
        ],
      },
      'Advertise With Us': {
        kicker: 'PARTNER WITH US',
        title: 'Reach a curious, campus-connected audience.',
        body: 'UniTimes Ghana welcomes enquiries from organisations, businesses, event organisers and institutions interested in promoting relevant products, services, events or opportunities.',
        points: [
          'Sponsored stories and display campaigns',
          'Campus events and educational opportunities',
          'Partnerships tailored to your campaign goals',
        ],
      },
      'Privacy Policy': {
        kicker: 'SITE INFORMATION',
        title: 'Privacy policy',
        body: 'This prototype does not currently operate a production account system or newsletter database. Publish a reviewed privacy policy before collecting visitor data.',
        points: [
          'Explain what data is collected and why.',
          'Describe retention, access and contact procedures.',
          'Update this page before production launch.',
        ],
      },
      'Terms of Use': {
        kicker: 'SITE INFORMATION',
        title: 'Terms of use',
        body: 'This demo terms page is a placeholder and should be replaced with reviewed terms before launch.',
        points: [
          'Use content responsibly and respect copyright.',
          'Correct errors promptly and transparently.',
          'Provide clear attribution for third-party material.',
        ],
      },
      Disclaimer: {
        kicker: 'SITE INFORMATION',
        title: 'Editorial disclaimer',
        body: 'Sample stories on this prototype are illustrative and are not verified news. Scholarship and opportunity details must be checked against official provider sources.',
        points: [
          'Do not rely on demo copy as current news.',
          'Verify deadlines and eligibility with the official provider.',
          'Clearly distinguish sponsored content from editorial coverage.',
        ],
      },
    };
    const d = info[page] || info['About Us'];
    return (
      <main className="wrap inner-page info-page">
        <span className="eyebrow">{d.kicker}</span>
        <h1>{d.title}</h1>
        <p className="info-intro">{d.body}</p>
        <div className="info-content">
          <div className="info-visual">
            <span className="brand-mark">
              U<span>.</span>
            </span>
            <p>News. Campus. Opportunity.</p>
          </div>
          <div>
            <h2>
              {page === 'Contact Us'
                ? 'How can we help?'
                : page === 'Advertise With Us'
                  ? 'Ways to work together'
                  : 'What we stand for'}
            </h2>
            <ul>
              {d.points.map(p => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            {page === 'Contact Us' ? (
              <form
                className="contact-form"
                onSubmit={e => {
                  e.preventDefault();
                  setContactSent(true);
                }}
              >
                <label>
                  Your name
                  <input required placeholder="Full name" />
                </label>
                <label>
                  Email address
                  <input required type="email" placeholder="you@example.com" />
                </label>
                <label>
                  Subject
                  <select>
                    <option>General enquiry</option>
                    <option>Editorial tip or correction</option>
                    <option>Partnership</option>
                    <option>Advertising</option>
                  </select>
                </label>
                <label>
                  Message
                  <textarea required rows={4} placeholder="How can we help?" />
                </label>
                <button className="orange-btn" type="submit">
                  Send message <Send size={15} />
                </button>
                {contactSent && (
                  <p className="form-feedback">
                    Thanks. This prototype form is validated locally but is not
                    connected to an inbox yet.
                  </p>
                )}
              </form>
            ) : page === 'Advertise With Us' ? (
              <button className="orange-btn" onClick={() => go('Contact Us')}>
                Make an enquiry <ArrowUpRight size={16} />
              </button>
            ) : null}
          </div>
        </div>
      </main>
    );
  };
  const followPage = () => (
    <main className="wrap inner-page">
      <div className="page-heading">
        <span className="eyebrow">STAY CONNECTED</span>
        <h1>
          Follow UniTimes Ghana<span className="orange-period">.</span>
        </h1>
        <p>
          Choose your preferred channel for campus updates, education
          information and stories that matter.
        </p>
      </div>
      <div className="social-grid">
        {socials.map(s => (
          <a
            key={s.name}
            href={s.url}
            target="_blank"
            rel="noreferrer"
            className="social-card"
          >
            <span>
              <s.icon size={23} />
            </span>
            <strong>{s.name}</strong>
            <small>
              Open platform <ArrowUpRight size={13} />
            </small>
          </a>
        ))}
      </div>
      <p className="config-note">
        Social links currently point to platform homepages as placeholders.
        Replace them with UniTimes Ghana’s verified official profile URLs before
        launch.
      </p>
    </main>
  );
  return (
    <>
      {header}
      {page === 'Admin'
        ? <AdminDashboard notice={notice} />
        : page === 'Home'
        ? homepage()
        : page === 'Article'
          ? articlePage()
          : page === 'Search' || page === 'Latest News'
            ? searchPage()
            : menuCategories.includes(page)
              ? categoryPage(page)
              : page === 'Follow Us'
                ? followPage()
                : infoPage()}
      {footer}
      <button
        className="scroll-top"
        aria-label="Scroll to top"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      >
        <ArrowUp size={19} />
      </button>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
export default App;
