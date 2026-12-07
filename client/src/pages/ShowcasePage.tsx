import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { api, ApiError } from '../api/client';
import type { MenuItem, VideoKey } from '../types';
import { Icon } from '../components/Icon';
import { getDishImageUrl } from '../utils/dishMedia';
import './ShowcasePage.css';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface ChapterDef {
  key: VideoKey;
  number: string;
  label: string;
  title: string;
  description: string;
  startFrame: number;
  endFrame: number;
  accent: string;
  mirrored: boolean;
}

const CHAPTERS: ChapterDef[] = [
  {
    key: 'entrada',
    number: '01',
    label: 'Entrada',
    title: 'Burrata tibia y oliva en brasas.',
    description:
      'Burrata artesanal cremosa sobre aceite verde de albahaca, tomates cherry asados al fuego y pan de masa madre.',
    startFrame: 12,
    endFrame: 94,
    accent: '#A7C77E',
    mirrored: false,
  },
  {
    key: 'pizza',
    number: '02',
    label: 'Pizza',
    title: 'Masa madre y fuego de piedra.',
    description:
      'Fermentación lenta de 48 horas, pomodoro San Marzano, mozzarella fresca y albahaca viva horneadas al instante.',
    startFrame: 52,
    endFrame: 185,
    accent: '#E2B574',
    mirrored: true,
  },
  {
    key: 'pasta',
    number: '03',
    label: 'Pasta',
    title: 'Cintas frescas al punto exacto.',
    description:
      'Tagliatelle artesanal con crema avellanada, lascas de parmesano reggiano y aromas frescos de cocina abierta.',
    startFrame: 20,
    endFrame: 185,
    accent: '#E2B574',
    mirrored: false,
  },
  {
    key: 'burger',
    number: '04',
    label: 'Burger',
    title: 'Brioche dorado y doble sellado.',
    description:
      'Carne wagyu a la plancha, cheddar madurado, vegetales crujientes y pan brioche tibio cubierto de ajonjolí.',
    startFrame: 18,
    endFrame: 138,
    accent: '#A7C77E',
    mirrored: true,
  },
  {
    key: 'dessert',
    number: '05',
    label: 'Volcán',
    title: 'Cacao 70% fundido al momento.',
    description:
      'Bizcocho tibio de chocolate oscuro bañado en ganache fluido con fresas frescas y virutas de cacao.',
    startFrame: 22,
    endFrame: 185,
    accent: '#F08C75',
    mirrored: false,
  },
  {
    key: 'bebida',
    number: '06',
    label: 'Bebida',
    title: 'Coctelería e infusiones botánicas.',
    description:
      'Espresso tonic cítrico, limonada de albahaca fresca y reducciones artesanales servidas al punto de frío.',
    startFrame: 10,
    endFrame: 94,
    accent: '#E2B574',
    mirrored: true,
  },
];

function chapterLen(ch: ChapterDef): number {
  return ch.endFrame - ch.startFrame + 1;
}

const TOTAL_FRAMES = CHAPTERS.reduce((acc, c) => acc + chapterLen(c), 0);

function frameUrl(key: VideoKey, index1Based: number): string {
  const padded = String(index1Based).padStart(4, '0');
  return `/frames/${key}/frame_${padded}.webp`;
}

const CHAPTER_RANGES = CHAPTERS.reduce<Array<{ startGlobal: number; endGlobal: number; len: number }>>(
  (acc, ch) => {
    const startGlobal = acc.length ? acc[acc.length - 1].endGlobal + 1 : 0;
    const len = chapterLen(ch);
    acc.push({ startGlobal, endGlobal: startGlobal + len - 1, len });
    return acc;
  },
  []
);

function resolveGlobalFrame(globalIdx: number): { chapterIndex: number; localFrame: number } {
  const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, globalIdx));
  for (let i = 0; i < CHAPTERS.length; i++) {
    const r = CHAPTER_RANGES[i];
    if (clamped <= r.endGlobal) {
      return { chapterIndex: i, localFrame: CHAPTERS[i].startFrame + (clamped - r.startGlobal) };
    }
  }
  const last = CHAPTERS.length - 1;
  return { chapterIndex: last, localFrame: CHAPTERS[last].endFrame };
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvas: HTMLCanvasElement,
  mirrored: boolean
) {
  const cw = canvas.width;
  const ch = canvas.height;
  const iw = img.naturalWidth || 1280;
  const ih = img.naturalHeight || 720;
  const scale = Math.max(cw / iw, ch / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  const dx = (cw - dw) / 2;
  const dy = (ch - dh) / 2;
  ctx.clearRect(0, 0, cw, ch);
  if (mirrored) {
    ctx.save();
    ctx.translate(cw, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
  } else {
    ctx.drawImage(img, dx, dy, dw, dh);
  }
}

function getFeaturedSpanClass(idx: number, total: number): string {
  const classes: string[] = [];
  // Desktop 6-track symmetry (normal card = span 2 -> 3 cards per row)
  if (total === 1) {
    classes.push('span-6');
  } else if (total === 2 || total === 4) {
    classes.push('span-3');
  } else if (total % 3 === 1 && idx === total - 1) {
    classes.push('span-6');
  } else if (total % 3 === 2 && idx >= total - 2) {
    classes.push('span-3');
  }
  // Tablet 2-col symmetry when odd total
  if (total % 2 === 1 && idx === total - 1) {
    classes.push('span-md-2');
  }
  return classes.join(' ');
}

export function ShowcasePage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const finaleRef = useRef<HTMLElement>(null);
  const chapterFillRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const tabButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const imagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const currentFrameRef = useRef(0);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);

  const [activeChapter, setActiveChapter] = useState(0);
  const [featured, setFeatured] = useState<MenuItem[]>([]);
  const [menuCount, setMenuCount] = useState<number>(0);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [featuredError, setFeaturedError] = useState<string | null>(null);

  const loadFeatured = useCallback(() => {
    setFeaturedLoading(true);
    setFeaturedError(null);
    api
      .getMenu({ availableOnly: true })
      .then((res) => {
        setMenuCount(res.items.length);
        setFeatured(res.items.filter((i) => i.is_featured).slice(0, 6));
      })
      .catch((err) => {
        setFeatured([]);
        setFeaturedError(err instanceof ApiError ? err.message : 'No se pudieron cargar las especialidades.');
      })
      .finally(() => setFeaturedLoading(false));
  }, []);

  useEffect(() => {
    loadFeatured();
  }, [loadFeatured]);

  // Helper to paint a frame and update chapter progress without re-rendering React on every frame
  const paintFrame = (globalIdx: number) => {
    const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, globalIdx));
    const { chapterIndex, localFrame } = resolveGlobalFrame(clamped);
    const chObj = CHAPTERS[chapterIndex];
    const chKey = chObj.key;

    CHAPTER_RANGES.forEach((range, idx) => {
      const fillEl = chapterFillRefs.current[idx];
      if (!fillEl) return;
      let fill = 0;
      if (clamped >= range.endGlobal) {
        fill = 1;
      } else if (clamped >= range.startGlobal) {
        fill = (clamped - range.startGlobal + 1) / range.len;
      }
      fillEl.style.transform = `scaleX(${fill.toFixed(4)})`;
    });

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      canvas.dataset.frame = String(clamped + 1);
      let img = imagesRef.current.get(`${chKey}:${localFrame}`);
      if (!img || !img.complete || img.naturalWidth === 0) {
        const len = chapterLen(chObj);
        for (let delta = 1; delta < len; delta++) {
          const back = imagesRef.current.get(`${chKey}:${Math.max(chObj.startFrame, localFrame - delta)}`);
          if (back?.complete && back.naturalWidth > 0) {
            img = back;
            break;
          }
          const fwd = imagesRef.current.get(
            `${chKey}:${Math.min(chObj.endFrame, localFrame + delta)}`
          );
          if (fwd?.complete && fwd.naturalWidth > 0) {
            img = fwd;
            break;
          }
        }
      }

      if (img?.complete && img.naturalWidth > 0) {
        drawImageCover(ctx, img, canvas, chObj.mirrored);
      }
    }

    setActiveChapter((prev) => (prev !== chapterIndex ? chapterIndex : prev));
  };

  // Preload anchor frames immediately, then stream remaining frames rapidly
  useEffect(() => {
    let cancelled = false;
    const loadOne = (key: VideoKey, frame: number) => {
      const cacheKey = `${key}:${frame}`;
      const maybeRepaint = () => {
        if (cancelled) return;
        const cur = resolveGlobalFrame(currentFrameRef.current);
        if (CHAPTERS[cur.chapterIndex].key === key) {
          paintFrame(currentFrameRef.current);
        }
      };

      const existing = imagesRef.current.get(cacheKey);
      if (existing) {
        if (existing.complete && existing.naturalWidth > 0) {
          maybeRepaint();
        } else {
          existing.addEventListener('load', maybeRepaint, { once: true });
        }
        return;
      }
      const img = new Image();
      img.decoding = 'async';
      img.addEventListener('load', maybeRepaint, { once: true });
      img.src = frameUrl(key, frame);
      imagesRef.current.set(cacheKey, img);
    };

    // 1. Keyframes across all 6 chapters for instant scroll scrubbing
    CHAPTERS.forEach((ch) => {
      const len = chapterLen(ch);
      for (let step = 0; step <= 6; step++) {
        const f = Math.round(ch.startFrame + ((len - 1) * step) / 6);
        loadOne(ch.key, f);
      }
    });

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const saveData = Boolean(
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    );
    if (reducedMotion || saveData) {
      return () => {
        cancelled = true;
      };
    }

    // 2. High-throughput progressive preload of full sequences (~400ms total on localhost)
    let chCursor = 0;
    let fCursor = CHAPTERS[0].startFrame;
    const pump = () => {
      if (cancelled) return;
      let batch = 0;
      while (batch < 24 && chCursor < CHAPTERS.length) {
        const ch = CHAPTERS[chCursor];
        loadOne(ch.key, fCursor);
        fCursor++;
        if (fCursor > ch.endFrame) {
          chCursor++;
          if (chCursor < CHAPTERS.length) {
            fCursor = CHAPTERS[chCursor].startFrame;
          }
        }
        batch++;
      }
      if (chCursor < CHAPTERS.length) {
        setTimeout(pump, 16);
      }
    };
    const timer = setTimeout(pump, 30);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Size canvas cleanly to viewport DPR
  useEffect(() => {
    const syncSize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      paintFrame(currentFrameRef.current);
    };
    syncSize();
    window.addEventListener('resize', syncSize);
    return () => window.removeEventListener('resize', syncSize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // GSAP ScrollTrigger scrub across curated commercial frames (works with reduced motion via 1:1 scrub: true)
  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const stage = stageRef.current;
      if (!stage) return;

      const state = { frame: 0 };
      const tween = gsap.to(state, {
        frame: TOTAL_FRAMES - 1,
        ease: 'none',
        onUpdate: () => {
          const idx = Math.round(state.frame);
          if (idx !== currentFrameRef.current) {
            currentFrameRef.current = idx;
            paintFrame(idx);
          }
        },
        scrollTrigger: {
          trigger: stage,
          start: 'top top',
          end: '+=3000',
          pin: true,
          scrub: reduced ? true : 0.14,
          invalidateOnRefresh: true,
        },
      });

      if (!reduced && canvasRef.current) {
        gsap.fromTo(
          canvasRef.current,
          { scale: 1.035 },
          {
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: stage,
              start: 'top top',
              end: '+=3000',
              scrub: true,
            },
          }
        );
      }

      scrollTriggerRef.current = tween.scrollTrigger ?? null;
    },
    { scope: containerRef }
  );

  // Animate hero copy alternating cleanly left ↔ right on chapter transitions
  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced || !copyRef.current) return;
      const fromRight = CHAPTERS[activeChapter]?.mirrored;
      const items = copyRef.current.children;
      gsap.fromTo(
        items,
        { opacity: 0, x: fromRight ? 44 : -44, y: 8 },
        {
          opacity: 1,
          x: 0,
          y: 0,
          duration: 0.44,
          stagger: 0.045,
          ease: 'power3.out',
          overwrite: true,
        }
      );
    },
    { scope: containerRef, dependencies: [activeChapter] }
  );

  // Batch reveal below-the-fold cards as user scrolls down past the commercial hero
  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;
      const cards = containerRef.current?.querySelectorAll('.reveal-card');
      if (!cards?.length) return;
      gsap.set(cards, { opacity: 0, y: 20, scale: 0.97 });
      ScrollTrigger.batch(cards, {
        start: 'top 92%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 0.36,
            stagger: 0.06,
            ease: 'power3.out',
            overwrite: true,
          }),
      });
      ScrollTrigger.refresh();
    },
    { scope: containerRef, dependencies: [featured.length] }
  );

  // Monumental finale BRAVA & BRASA staggered scroll animation
  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const finaleEl = finaleRef.current;
      if (!finaleEl) return;

      const chars = finaleEl.querySelectorAll('.finale-char');
      const wordmark = finaleEl.querySelector('.finale-wordmark');
      const subItems = finaleEl.querySelectorAll('.finale-eyebrow, .finale-tagline, .finale-cta');

      if (reduced) {
        gsap.set([...chars, ...subItems], { clearProps: 'all', opacity: 1 });
        return;
      }

      gsap.fromTo(
        chars,
        { yPercent: 115, opacity: 0, rotateX: 22 },
        {
          yPercent: 0,
          opacity: 1,
          rotateX: 0,
          duration: 0.72,
          stagger: 0.035,
          ease: 'power4.out',
          scrollTrigger: {
            trigger: finaleEl,
            start: 'top 82%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        subItems,
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.55,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: finaleEl,
            start: 'top 78%',
            once: true,
          },
        }
      );

      if (wordmark) {
        gsap.fromTo(
          wordmark,
          { scale: 0.96, letterSpacing: '-0.055em' },
          {
            scale: 1.02,
            letterSpacing: '-0.015em',
            ease: 'none',
            scrollTrigger: {
              trigger: finaleEl,
              start: 'top bottom',
              end: 'bottom bottom',
              scrub: 0.35,
            },
          }
        );
      }
    },
    { scope: containerRef }
  );

  const jumpToChapter = (chapterIndex: number) => {
    let offsetFrames = 0;
    for (let i = 0; i < chapterIndex; i++) {
      offsetFrames += chapterLen(CHAPTERS[i]);
    }
    const targetFrame = offsetFrames + Math.floor(chapterLen(CHAPTERS[chapterIndex]) * 0.65);

    const st = scrollTriggerRef.current;
    if (st) {
      const progress = targetFrame / (TOTAL_FRAMES - 1);
      const scrollTarget = Math.round(st.start + (st.end - st.start) * progress);
      st.scroll(scrollTarget);
      st.update();
      st.getTween()?.progress(1);
      currentFrameRef.current = targetFrame;
      paintFrame(targetFrame);
    } else {
      currentFrameRef.current = targetFrame;
      paintFrame(targetFrame);
    }
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = (idx + 1) % CHAPTERS.length;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = (idx - 1 + CHAPTERS.length) % CHAPTERS.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = CHAPTERS.length - 1;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      jumpToChapter(nextIdx);
      tabButtonRefs.current[nextIdx]?.focus();
    }
  };

  const chapter = CHAPTERS[activeChapter];

  return (
    <div ref={containerRef} className="showcase-page" data-theme="dark">
      <section
        id="showcase-stage"
        ref={stageRef}
        className={`showcase-stage ${chapter.mirrored ? 'is-right' : ''}`}
        aria-label="Presentación audiovisual del menú"
      >
        <canvas ref={canvasRef} className="showcase-canvas" />
        <div className="showcase-vignette showcase-vignette--left" />
        <div className="showcase-vignette showcase-vignette--right" />

        <div className="showcase-overlay">
          <div style={{ height: 12 }} />

          <div ref={copyRef} className="showcase-copy">
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 14px',
                borderRadius: 'var(--md-sys-shape-full)',
                backgroundColor: 'rgba(23, 21, 18, 0.78)',
                border: '1px solid rgba(226, 181, 116, 0.32)',
                fontSize: '0.8rem',
                fontWeight: 700,
                color: chapter.accent,
                marginBottom: 16,
              }}
            >
              <span className="font-mono">{chapter.number} / 06</span>
              <span>· {chapter.label}</span>
            </div>

            <h1 className="showcase-title">{chapter.title}</h1>
            <p className="showcase-subtitle">{chapter.description}</p>

            <div className="showcase-actions">
              <Link to="/menu" className="m3-btn m3-btn-primary">
                <Icon name="restaurant_menu" size={18} />
                <span>Explorar Carta</span>
              </Link>
              <Link to="/orders" className="m3-btn m3-btn-outlined" style={{ color: '#f5efe6', borderColor: 'rgba(245, 239, 230, 0.28)' }}>
                <Icon name="table_restaurant" size={18} />
                <span>Ir a Pedidos</span>
              </Link>
              <Link to="/kitchen" className="m3-btn m3-btn-outlined" style={{ color: '#f5efe6', borderColor: 'rgba(245, 239, 230, 0.28)' }}>
                <Icon name="skillet" size={18} />
                <span>Ver Cocina</span>
              </Link>
            </div>
          </div>

          <div className="showcase-bottom-bar">
            <div className="chapter-pills" role="tablist" aria-label="Escenas del comercial">
              {CHAPTERS.map((ch, idx) => (
                <button
                  key={ch.key}
                  ref={(el) => {
                    tabButtonRefs.current[idx] = el;
                  }}
                  id={`chapter-tab-${ch.key}`}
                  type="button"
                  role="tab"
                  aria-selected={activeChapter === idx}
                  aria-controls="showcase-stage"
                  tabIndex={activeChapter === idx ? 0 : -1}
                  className={`chapter-pill ${activeChapter === idx ? 'active' : ''}`}
                  onClick={() => jumpToChapter(idx)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                >
                  <span className="font-mono">{ch.number}</span>
                  <span>{ch.label}</span>
                  <span
                    ref={(el) => {
                      chapterFillRefs.current[idx] = el;
                    }}
                    className="chapter-pill-fill"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="showcase-sections">
        <div>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
            <div>
              <h2 className="font-display" style={{ fontSize: 'clamp(1.7rem, 3vw, 2.4rem)', margin: '0 0 6px', fontWeight: 500 }}>
                Especialidades de la Casa
              </h2>
              <p style={{ margin: 0, color: '#cfc3b2' }}>
                Directo desde nuestra cocina y actualizados en tiempo real.
              </p>
            </div>
            <Link to="/menu" className="m3-btn m3-btn-tonal">
              <span>Ver menú completo</span>
              <Icon name="arrow_forward" size={18} />
            </Link>
          </div>

          {featuredError ? (
            <div className="error-retry-panel" role="alert">
              <span>{featuredError}</span>
              <button type="button" className="m3-btn m3-btn-outlined m3-btn-sm" onClick={loadFeatured}>
                <Icon name="refresh" size={16} />
                <span>Reintentar</span>
              </button>
            </div>
          ) : !featuredLoading && featured.length === 0 ? (
            <div
              className="m3-card"
              style={{
                padding: 28,
                textAlign: 'center',
                backgroundColor: '#171512',
                borderColor: '#4a4237',
                color: '#cfc3b2',
              }}
            >
              No hay especialidades destacadas disponibles en este momento. Explora la carta completa.
            </div>
          ) : (
            <div className="featured-grid">
            {featured.map((dish, idx) => (
              <article
                key={dish.id}
                className={`m3-card-elevated m3-interactive-card reveal-card featured-dish-card ${getFeaturedSpanClass(idx, featured.length)}`}
                style={{
                  padding: 20,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 14,
                  backgroundColor: '#171512',
                  borderColor: '#4a4237',
                }}
              >
                <div>
                  {(() => {
                    const coverUrl = getDishImageUrl(dish);
                    return coverUrl ? (
                      <div className="featured-dish-media">
                        <img src={coverUrl} alt={dish.name} loading="lazy" />
                      </div>
                    ) : null;
                  })()}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
                    <h3 style={{ margin: '0 0 6px', fontSize: '1.08rem', color: '#f5efe6' }}>{dish.name}</h3>
                    <span className="font-mono" style={{ color: '#e2b574', fontWeight: 700 }}>
                      ${dish.price.toFixed(2)}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.5, color: '#cfc3b2' }}>
                    {dish.description}
                  </p>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: '#cfc3b2', gap: 8 }}>
                  <span>{dish.category_name} · {dish.prep_time_minutes} min</span>
                  <Link
                    to={`/orders?add=${dish.id}`}
                    className="m3-btn m3-btn-tonal m3-btn-sm"
                    style={{ minHeight: 32, padding: '0 12px', fontSize: '0.78rem' }}
                  >
                    <span>Pedir</span>
                    <Icon name="arrow_forward" size={14} />
                  </Link>
                </div>
              </article>
            ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="font-display" style={{ fontSize: 'clamp(1.7rem, 3vw, 2.3rem)', margin: '0 0 18px', fontWeight: 500 }}>
            Ecosistema Operativo del Restaurante
          </h2>
          <div className="modules-grid">
            {[
              {
                to: '/menu',
                icon: 'restaurant_menu',
                title: 'Menú Interactivo',
                desc: 'Carta por categorías, búsqueda instantánea, tiempos estimados y control rápido de existencias.',
              },
              {
                to: '/orders',
                icon: 'table_restaurant',
                title: 'Pedidos y Mesas',
                desc: 'Mapa de zonas, estados de mesa y armado de comandas con cálculo y validación en servidor.',
              },
              {
                to: '/kitchen',
                icon: 'skillet',
                title: 'Cocina en Vivo (KDS)',
                desc: 'Tablero Kanban sincronizado por SSE con cronómetros y avance por platillo o comanda.',
              },
              {
                to: '/admin',
                icon: 'monitoring',
                title: 'Administración',
                desc: 'Indicadores del día, platillos más pedidos, auditoría de estados y CRUD completo.',
              },
            ].map((mod) => (
              <Link
                key={mod.to}
                to={mod.to}
                className="m3-card m3-interactive-card reveal-card module-card"
                style={{
                  padding: 22,
                  textDecoration: 'none',
                  color: '#f5efe6',
                  backgroundColor: '#171512',
                  borderColor: '#4a4237',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 'var(--md-sys-shape-md)',
                      backgroundColor: '#563b16',
                      color: '#ffe0b5',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <Icon name={mod.icon} filled size={22} />
                  </span>
                  <span className="module-card-arrow" style={{ color: '#e2b574', display: 'inline-flex' }}>
                    <Icon name="arrow_forward" size={18} />
                  </span>
                </div>
                <strong style={{ fontSize: '1.05rem' }}>{mod.title}</strong>
                <span style={{ fontSize: '0.88rem', lineHeight: 1.5, color: '#cfc3b2' }}>{mod.desc}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section ref={finaleRef} className="showcase-finale" aria-label="Cierre de marca Brava y Brasa">
        <div className="finale-inner">
          <div className="finale-eyebrow">
            <Icon name="local_fire_department" size={15} />
            <span>Cocina de Autor · Fuego y Brasa</span>
          </div>

          <h2 className="finale-wordmark" aria-label="Brava y Brasa">
            <span className="finale-word" aria-hidden="true">
              {'BRAVA'.split('').map((ch, i) => (
                <span key={`b1-${i}`} className="finale-char">{ch}</span>
              ))}
            </span>
            <span className="finale-word" aria-hidden="true">
              <span className="finale-char finale-amp">&amp;</span>
            </span>
            <span className="finale-word" aria-hidden="true">
              {'BRASA'.split('').map((ch, i) => (
                <span key={`b2-${i}`} className="finale-char">{ch}</span>
              ))}
            </span>
          </h2>

          <p className="finale-tagline">
            Cada plato nace en horno de piedra, brasero abierto y pasta fresca hecha cada mañana, conectado directo de tu mesa al tablero de cocina.
          </p>

          <div className="finale-cta" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 6 }}>
            <Link to="/menu" className="m3-btn m3-btn-primary">
              <Icon name="restaurant_menu" size={18} />
              <span>Descubrir el Menú</span>
            </Link>
            <Link to="/orders" className="m3-btn m3-btn-outlined" style={{ color: '#f5efe6', borderColor: 'rgba(226, 181, 116, 0.35)' }}>
              <Icon name="table_restaurant" size={18} />
              <span>Abrir Toma de Pedidos</span>
            </Link>
          </div>
        </div>
      </section>

      <footer className="showcase-footer">
        <div className="showcase-footer-inner">
          <div className="showcase-footer-grid">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <span className="m3-brand-badge" style={{ width: 40, height: 40, borderRadius: 12, fontSize: '0.98rem' }}>
                  BB
                </span>
                <span className="font-display" style={{ fontSize: '1.25rem', fontWeight: 600, color: '#f5efe6' }}>
                  Brava &amp; Brasa
                </span>
              </div>
              <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.55, maxWidth: '34ch', color: '#b8ad9f' }}>
                Plataforma integral de carta digital, comandas en salón, cocina KDS en tiempo real y administración operativa.
              </p>
            </div>

            <div>
              <h3 className="showcase-footer-heading">Módulos</h3>
              <ul className="showcase-footer-links">
                <li><Link to="/">Presentación</Link></li>
                <li>
                  <Link to="/menu">
                    {menuCount > 0 ? `Menú Digital (${menuCount} platillos)` : 'Menú Digital'}
                  </Link>
                </li>
                <li><Link to="/orders">Pedidos y Mesas</Link></li>
                <li><Link to="/kitchen">Cocina en Vivo (KDS)</Link></li>
                <li><Link to="/admin">Administración</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="showcase-footer-heading">Servicio y Zonas</h3>
              <ul className="showcase-footer-links">
                <li>Salón Principal · Terraza · Barra</li>
                <li>Martes a Domingo · 12:00 – 23:00</li>
                <li>Horno de piedra &amp; coctelería botánica</li>
                <li><Link to="/login">Portal de Personal</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="showcase-footer-heading">Tecnología</h3>
              <ul className="showcase-footer-links">
                <li>React 19 + TypeScript + GSAP</li>
                <li>Node.js + Express + Zod + JWT</li>
                <li>Base de Datos Transaccional (ACID)</li>
                <li>Server-Sent Events en Tiempo Real</li>
              </ul>
            </div>
          </div>

          <div className="showcase-footer-bottom">
            <span>© 2026 Brava &amp; Brasa · Sistema de Gestión de Pedidos para Restaurantes</span>
            <span>Proyecto Formativo ADSO #5 · Material Design 3 Expressive</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
