import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Database,
  Layers,
  Package,
  Search,
  Shield,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { CharacterCard } from '../components/CharacterCard';
import { DataUnavailable } from '../components/DataUnavailable';
import { ElementBadge } from '../components/ElementBadge';
import { ErrorState } from '../components/ErrorState';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { LoadingSkeleton } from '../components/LoadingSkeleton';
import { RarityIndicator } from '../components/RarityIndicator';
import { api } from '../services/api';
import type {
  ArtifactSummary,
  CharacterDetail,
  CharacterSummary,
  StatsOverview,
  TierListRecord,
  WeaponSummary,
} from '../types/game';
import { ELEMENT_STYLES, ELEMENTS } from '../utils/elements';

const HERO_PRIORITY_SLUGS = [
  'raiden-shogun',
  'furina',
  'nahida',
  'venti',
  'zhongli',
  'mavuika',
];

const ELEMENT_GLOW_COLORS: Record<string, string> = {
  Pyro: 'rgba(242, 108, 79, 0.36)',
  Hydro: 'rgba(56, 162, 255, 0.36)',
  Anemo: 'rgba(79, 209, 165, 0.34)',
  Electro: 'rgba(179, 127, 235, 0.38)',
  Dendro: 'rgba(126, 200, 80, 0.34)',
  Cryo: 'rgba(124, 212, 248, 0.34)',
  Geo: 'rgba(234, 182, 77, 0.36)',
};

export function HomePage() {
  const navigate = useNavigate();

  const [stats, setStats] = useState<StatsOverview | null>(null);
  const [heroSlides, setHeroSlides] = useState<CharacterDetail[]>([]);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [heroSearch, setHeroSearch] = useState('');

  const [featured, setFeatured] = useState<CharacterSummary[]>([]);
  const [topWeapons, setTopWeapons] = useState<WeaponSummary[]>([]);
  const [topArtifacts, setTopArtifacts] = useState<ArtifactSummary[]>([]);
  const [tierListPreview, setTierListPreview] = useState<TierListRecord | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, charsRes, weaponsRes, artifactsRes, tierRes] = await Promise.all([
        api.getStats(),
        api.getCharacters({ page: 1, limit: 12, sort: 'rarity-desc' }),
        api.getWeapons({ page: 1, limit: 3, rarity: 5, sort: 'name-asc' }),
        api.getArtifacts({ page: 1, limit: 3, maxRarity: 5, sort: 'name-asc' }),
        api.getTierLists('general'),
      ]);

      setStats(statsRes.data);
      setFeatured(charsRes.data.slice(0, 4));
      setTopWeapons(weaponsRes.data.slice(0, 3));
      setTopArtifacts(artifactsRes.data.slice(0, 3));
      setTierListPreview(tierRes.data[0] ?? null);

      // Load rich details for Hero Spotlight slides (Archons first, fallback to 5-star list)
      const detailResults = await Promise.allSettled(
        HERO_PRIORITY_SLUGS.map((slug) => api.getCharacterDetail(slug)),
      );
      let slides = detailResults
        .filter((r): r is PromiseFulfilledResult<{ ok: boolean; data: CharacterDetail }> => r.status === 'fulfilled')
        .map((r) => r.value.data);

      if (slides.length === 0 && charsRes.data.length > 0) {
        const fallbackResults = await Promise.allSettled(
          charsRes.data.slice(0, 5).map((c) => api.getCharacterDetail(c.slug)),
        );
        slides = fallbackResults
          .filter((r): r is PromiseFulfilledResult<{ ok: boolean; data: CharacterDetail }> => r.status === 'fulfilled')
          .map((r) => r.value.data);
      }

      setHeroSlides(slides);
      setActiveSlideIdx(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data Home.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Auto-advance Hero Carousel every 5 seconds
  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % heroSlides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  const activeHero = heroSlides[activeSlideIdx] ?? null;
  const activeGlow = activeHero
    ? ELEMENT_GLOW_COLORS[activeHero.element] ?? 'rgba(212, 175, 90, 0.24)'
    : 'rgba(212, 175, 90, 0.24)';

  const goPrevSlide = () => {
    if (heroSlides.length === 0) return;
    setActiveSlideIdx((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);
  };

  const goNextSlide = () => {
    if (heroSlides.length === 0) return;
    setActiveSlideIdx((prev) => (prev + 1) % heroSlides.length);
  };

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = heroSearch.trim();
    if (!q) {
      navigate('/characters');
      return;
    }
    navigate(`/characters?q=${encodeURIComponent(q)}`);
  };

  return (
    <div className="w-full">
      {/* Full-Screen Edge-to-Edge Animated Hero Showcase */}
      <section
        aria-label="Character Spotlight Carousel"
        className="relative min-h-[calc(100vh-4rem)] w-full overflow-hidden bg-[#070b15]"
      >
        {/* Dynamic Elemental Ambient Glow */}
        <div
          aria-hidden="true"
          style={{
            background: `radial-gradient(circle at 72% 46%, ${activeGlow}, transparent 58%)`,
          }}
          className="pointer-events-none absolute inset-0 transition-all duration-700"
        />

        {/* Subtle Rotating Celestial Astrolabe SVG */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 400"
          className="animate-astrolabe pointer-events-none absolute -right-20 -top-20 h-[560px] w-[560px] text-[var(--accent-gold)] opacity-[0.06]"
        >
          <circle cx="200" cy="200" r="180" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="6 6" />
          <circle cx="200" cy="200" r="135" fill="none" stroke="currentColor" strokeWidth="1" />
          <polygon points="200,25 350,285 50,285" fill="none" stroke="currentColor" strokeWidth="0.9" />
          <polygon points="200,375 350,115 50,115" fill="none" stroke="currentColor" strokeWidth="0.9" />
        </svg>

        {/* Full-Bleed Character Splash Art (Positioned cleanly on the right) */}
        {activeHero && (
          <div
            key={`splash-${activeHero.slug}`}
            className="animate-hero-splash pointer-events-none absolute inset-x-0 top-0 h-96 lg:inset-0 lg:h-auto lg:left-[36%] lg:right-[-8%]"
          >
            <img
              src={activeHero.portraitUrl ?? activeHero.iconUrl ?? ''}
              alt=""
              className="h-full w-full object-cover object-center [mask-image:linear-gradient(to_bottom,black_70%,transparent)] lg:[mask-image:none] opacity-90 brightness-110 contrast-105 saturate-110 drop-shadow-[0_12px_36px_rgba(0,0,0,0.65)] lg:scale-110 lg:object-contain lg:object-center lg:opacity-100"
            />
          </div>
        )}

        {/* Readability Scrim (Focused Left & Thin Bottom Edge so Splash Art stays bright & crisp) */}
        <div
          aria-hidden="true"
          style={{
            background:
              'linear-gradient(90deg, #090e1a 0%, rgba(9, 14, 26, 0.85) 26%, rgba(9, 14, 26, 0.35) 45%, rgba(9, 14, 26, 0) 62%)',
          }}
          className="pointer-events-none absolute inset-0 hidden lg:block"
        />
        <div
          aria-hidden="true"
          style={{
            background:
              'linear-gradient(to top, #090e1a 0%, rgba(9, 14, 26, 0.45) 45%, rgba(9, 14, 26, 0) 100%)',
          }}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
        />

        {/* Main Hero Content aligned to container */}
        <div className="relative z-10 mx-auto flex min-h-[calc(100vh-4rem)] max-w-7xl flex-col justify-between gap-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
          {/* Top / Left Text Column */}
          <div className="my-auto max-w-lg space-y-5 pt-72 lg:pt-0">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[var(--border-gold)] bg-[var(--bg-glass)] px-3.5 py-1 text-xs font-medium text-[var(--accent-gold-bright)] backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {stats
                  ? `${stats.counts.characters} Karakter · ${stats.counts.weapons} Senjata · ${stats.counts.artifacts} Artifact Sets`
                  : 'Teyvat Community Database'}
              </span>
            </div>

            {activeHero ? (
              <div key={`info-${activeHero.slug}`} className="space-y-4">
                <div className="animate-hero-text-1 flex flex-wrap items-center gap-2.5">
                  <ElementBadge element={activeHero.element} size="md" />
                  <RarityIndicator rarity={activeHero.rarity} />
                  {activeHero.title && (
                    <span className="text-xs font-semibold uppercase tracking-widest text-[var(--accent-gold-bright)] sm:text-sm">
                      {activeHero.title}
                    </span>
                  )}
                </div>

                <h1 className="animate-hero-text-2 font-display text-4xl font-bold tracking-wide text-white drop-shadow-md sm:text-5xl lg:text-6xl">
                  {activeHero.name}
                </h1>

                <p className="animate-hero-text-3 line-clamp-3 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                  {activeHero.description ??
                    'Jelajahi informasi karakter, senjata, artifact, material, dan evaluasi tier list komunitas Teyvat Database.'}
                </p>

                <div className="animate-hero-text-4 flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    to={`/characters/${activeHero.slug}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-gold)] px-5 py-2.5 text-sm font-semibold text-[#090e1a] shadow-lg hover:bg-[var(--accent-gold-bright)] transition-colors"
                  >
                    <span>Detail {activeHero.name}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/characters"
                    className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-gold)] bg-[var(--bg-glass)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] backdrop-blur-sm hover:border-[var(--accent-gold)]"
                  >
                    <span>Semua Karakter</span>
                  </Link>
                  <Link
                    to="/tier-list"
                    className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-[var(--bg-glass)] px-5 py-2.5 text-sm font-medium text-[var(--text-secondary)] backdrop-blur-sm hover:border-[var(--accent-gold)] hover:text-[var(--accent-gold-bright)]"
                  >
                    <Trophy className="h-4 w-4" aria-hidden="true" />
                    <span>Tier List</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <h1 className="font-display text-4xl font-bold text-white sm:text-6xl">
                  Explore Teyvat
                </h1>
                <p className="max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                  Pusat informasi komunitas Genshin Impact untuk karakter, senjata, artifact,
                  material, build, dan tier list.
                </p>
              </div>
            )}

            {/* Quick Search inside Hero */}
            <form onSubmit={handleHeroSearch} className="flex max-w-md items-center gap-2 pt-2">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  placeholder="Cari karakter di database..."
                  aria-label="Cari karakter di hero"
                  className="w-full rounded-lg border border-white/15 bg-[var(--bg-glass)] py-2.5 pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] backdrop-blur-sm focus:border-[var(--accent-gold)] focus:outline-none sm:text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg border border-[var(--border-gold)] bg-[var(--accent-gold-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-gold-bright)] backdrop-blur-sm hover:bg-[var(--accent-gold)] hover:text-[#090e1a] transition-colors sm:text-sm"
              >
                Cari
              </button>
            </form>
          </div>

          {/* Bottom Controls + Thumbnail Carousel Strip */}
          {heroSlides.length > 0 && (
            <div className="flex flex-col gap-4 pt-2 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrevSlide}
                  aria-label="Karakter sebelumnya"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[var(--bg-glass)] text-[var(--text-primary)] backdrop-blur-sm hover:border-[var(--accent-gold)]"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={goNextSlide}
                  aria-label="Karakter berikutnya"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[var(--bg-glass)] text-[var(--text-primary)] backdrop-blur-sm hover:border-[var(--accent-gold)]"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="no-scrollbar flex gap-2.5 overflow-x-auto py-1">
                {heroSlides.map((slide, idx) => {
                  const isActive = idx === activeSlideIdx;
                  return (
                    <button
                      key={slide.slug}
                      type="button"
                      onClick={() => setActiveSlideIdx(idx)}
                      aria-label={`Tampilkan ${slide.name}`}
                      className={`group relative h-24 w-18 shrink-0 overflow-hidden rounded-xl border transition-all duration-300 sm:h-28 sm:w-22 ${
                        isActive
                          ? '-translate-y-1 border-[var(--accent-gold-bright)] shadow-xl ring-1 ring-[var(--accent-gold)]'
                          : 'border-white/15 opacity-70 hover:opacity-100 hover:border-white/40'
                      }`}
                    >
                      <ImageWithFallback
                        src={slide.iconUrl ?? slide.portraitUrl}
                        alt={slide.name}
                        fallbackLabel={slide.name.slice(0, 3)}
                        className="h-full w-full bg-[#131b30] object-cover transition-transform duration-300 group-hover:scale-110"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-1 py-1.5 text-center">
                        <p className="truncate text-[10px] font-semibold text-white">
                          {slide.name}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Content Sections Below Hero */}
      <div className="mx-auto w-full max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">

      {/* Element Quick-Filter Strip */}
      <section aria-label="Jelajah cepat berdasarkan elemen" className="flex flex-wrap items-center justify-center gap-2">
        {ELEMENTS.map((el) => {
          const style = ELEMENT_STYLES[el];
          const Icon = style.icon;
          return (
            <Link
              key={el}
              to={`/characters?element=${encodeURIComponent(el)}`}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all hover:-translate-y-0.5 ${style.badgeClass}`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{el}</span>
            </Link>
          );
        })}
      </section>

      {error && <ErrorState message={error} onRetry={loadData} />}

      {/* 4 Interactive Hub Cards */}
      <section aria-label="Ringkasan database" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          to="/characters"
          className="group surface-card flex items-center justify-between gap-3 p-4 transition-all hover:-translate-y-0.5 hover:border-[var(--accent-gold)]"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold)]">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xl font-bold text-[var(--text-primary)]">
                {stats ? stats.counts.characters : '—'}
              </p>
              <p className="text-xs text-[var(--text-muted)]">Karakter</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[var(--text-muted)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--accent-gold)]" aria-hidden="true" />
        </Link>

        <Link
          to="/weapons"
          className="group surface-card flex items-center justify-between gap-3 p-4 transition-all hover:-translate-y-0.5 hover:border-[var(--accent-gold)]"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold)]">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xl font-bold text-[var(--text-primary)]">
                {stats ? stats.counts.weapons : '—'}
              </p>
              <p className="text-xs text-[var(--text-muted)]">Senjata</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[var(--text-muted)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--accent-gold)]" aria-hidden="true" />
        </Link>

        <Link
          to="/artifacts"
          className="group surface-card flex items-center justify-between gap-3 p-4 transition-all hover:-translate-y-0.5 hover:border-[var(--accent-gold)]"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold)]">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xl font-bold text-[var(--text-primary)]">
                {stats ? stats.counts.artifacts : '—'}
              </p>
              <p className="text-xs text-[var(--text-muted)]">Artifact Sets</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[var(--text-muted)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--accent-gold)]" aria-hidden="true" />
        </Link>

        <Link
          to="/materials"
          className="group surface-card flex items-center justify-between gap-3 p-4 transition-all hover:-translate-y-0.5 hover:border-[var(--accent-gold)]"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-[var(--border-gold)] bg-[var(--accent-gold-bg)] text-[var(--accent-gold)]">
              <Package className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xl font-bold text-[var(--text-primary)]">
                {stats ? stats.counts.materials : '—'}
              </p>
              <p className="text-xs text-[var(--text-muted)]">Materials</p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-[var(--text-muted)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--accent-gold)]" aria-hidden="true" />
        </Link>
      </section>

      {/* Featured Characters */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Karakter Pilihan
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Data karakter 5★ terbaru dari database lokal.
            </p>
          </div>
          <Link
            to="/characters"
            className="inline-flex items-center gap-1 text-sm font-medium text-[var(--accent-gold-bright)] hover:underline"
          >
            <span>Lihat Semua</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <LoadingSkeleton variant="card" count={4} />
        ) : featured.length === 0 ? (
          <div className="surface-card p-6">
            <DataUnavailable label="Belum ada karakter tersinkronisasi di database." />
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((char) => (
              <CharacterCard key={char.id} character={char} />
            ))}
          </div>
        )}
      </section>

      {/* Bottom Bento Grid: Weapons & Artifacts + Tier List & Sync Status */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Weapons & Artifacts Highlights */}
        <div className="surface-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <h2 className="font-display text-lg font-bold text-[var(--accent-gold-bright)]">
              Senjata &amp; Artifact Pilihan
            </h2>
            <div className="flex gap-3 text-xs">
              <Link to="/weapons" className="text-[var(--text-secondary)] hover:text-[var(--accent-gold-bright)]">
                Weapons →
              </Link>
              <Link to="/artifacts" className="text-[var(--text-secondary)] hover:text-[var(--accent-gold-bright)]">
                Artifacts →
              </Link>
            </div>
          </div>

          <div className="space-y-2.5">
            {topWeapons.map((w) => (
              <Link
                key={w.id}
                to={`/weapons/${w.slug}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/60 p-2.5 hover:border-[var(--accent-gold)]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded border border-[var(--border-subtle)] bg-[#0b1020]">
                    <ImageWithFallback src={w.iconUrl} alt={w.name} fallbackLabel="Wpn" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--text-primary)]">{w.name}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {w.weaponType} {w.secondaryStat ? `· ${w.secondaryStat}` : ''}
                    </p>
                  </div>
                </div>
                <RarityIndicator rarity={w.rarity} compact />
              </Link>
            ))}

            {topArtifacts.map((a) => (
              <Link
                key={a.id}
                to="/artifacts"
                className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/40 p-2.5 hover:border-[var(--accent-gold)]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded border border-[var(--border-subtle)] bg-[#0b1020]">
                    <ImageWithFallback src={a.iconUrl} alt={a.name} fallbackLabel="Art" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--text-primary)]">{a.name}</p>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">
                      {a.twoPieceBonus ?? 'Artifact Set'}
                    </p>
                  </div>
                </div>
                <RarityIndicator rarity={a.maxRarity} compact />
              </Link>
            ))}
          </div>
        </div>

        {/* Community Tier List & Sync Status */}
        <div className="surface-card flex flex-col justify-between p-5 space-y-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h2 className="font-display text-lg font-bold text-[var(--accent-gold-bright)]">
                Community Tier List
              </h2>
              <Link
                to="/tier-list"
                className="text-xs font-medium text-[var(--accent-gold-bright)] hover:underline"
              >
                Buka Tier Maker →
              </Link>
            </div>

            {tierListPreview && tierListPreview.items.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {tierListPreview.items.slice(0, 6).map((item) => (
                  <Link
                    key={item.id}
                    to={`/characters/${item.slug}`}
                    className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/70 p-2 hover:border-[var(--accent-gold)]"
                  >
                    <span className="rounded bg-[var(--accent-gold-bg)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent-gold-bright)]">
                      {item.tierRank}
                    </span>
                    <span className="text-xs font-medium text-[var(--text-primary)]">{item.name}</span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/40 p-4 text-xs text-[var(--text-secondary)]">
                Belum ada peringkat tersimpan di server. Susun atau uji peringkat karakter Anda
                secara interaktif di papan{' '}
                <Link to="/tier-list" className="font-semibold text-[var(--accent-gold-bright)] hover:underline">
                  Tier List Maker
                </Link>
                .
              </div>
            )}
          </div>

          <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <Database className="h-3.5 w-3.5 text-[var(--accent-gold)]" aria-hidden="true" />
                <span>Pembaruan Sistem Terbaru</span>
              </span>
              {stats?.sync?.lastSyncedAt && (
                <span className="text-[11px] text-emerald-300">
                  ● Sync {stats.sync.lastStatus ?? 'ok'} ({stats.sync.lastSyncedAt})
                </span>
              )}
            </div>

            {!stats || stats.recentUpdates.length === 0 ? (
              <DataUnavailable label="Belum ada catatan pembaruan sistem." compact />
            ) : (
              <div className="flex flex-wrap gap-2">
                {stats.recentUpdates.slice(0, 4).map((item, idx) => (
                  <span
                    key={`${item.entityType}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]"
                  >
                    <span className="font-semibold capitalize text-[var(--accent-gold-bright)]">
                      {item.entityType}
                    </span>
                    <span>{item.itemsUpserted} data</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
      </div>
    </div>
  );
}
