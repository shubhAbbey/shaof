'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { CmsHeroSection } from '@ecom/types';
import { Container } from '../ui/container';
import { Heading } from '../ui/typography';
import { getStrapiMediaUrl } from '../../lib/strapi-client';
import {
  adaptHeroSection,
  BRAND_EDITORIAL_COLOR,
  type ValidatedHeroSlide,
  type ValidatedHeroCard,
  type AdaptedHeroSection,
} from '../../lib/hero-adapter';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface HeroSectionProps {
  section: CmsHeroSection;
  allowedExternalHosts?: string[];
}

// ============================================================================
// 1. Hero Card Component (Flanking Left/Right Stacks)
// ============================================================================

export interface HeroCardProps {
  card: ValidatedHeroCard;
  className?: string;
  position: 'left' | 'right';
  index: number;
}

export const HeroCard: React.FC<HeroCardProps> = ({
  card,
  className,
  position,
  index,
}) => {
  const imageUrl = getStrapiMediaUrl(card.media?.url);
  const { validatedCta } = card;

  const isClickable = Boolean(validatedCta?.isValid && validatedCta?.href);

  return (
    <article
      data-testid={`hero-card-${position}-${index}`}
      data-position={position}
      className={cn(
        'group relative flex flex-col justify-end overflow-hidden rounded-lg border border-gray-200/90 bg-gray-950 shadow-xs transition-all duration-300 hover:shadow-md hover:border-gray-400 min-h-0 flex-1 h-full',
        className
      )}
    >
      {/* CMS Media or Editorial Surface */}
      {imageUrl ? (
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
          <Image
            src={imageUrl}
            alt={card.media?.alternativeText || card.title}
            fill
            sizes="(min-width: 1024px) 25vw, 100vw"
            loading="lazy"
            priority={false}
            className="object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-105"
          />
          {/* Subtle bottom gradient scrim so title text remains legible over any photo */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent pointer-events-none" />
        </div>
      ) : (
        <div
          className="absolute inset-0 z-0 bg-gradient-to-br from-[#881337] via-brand-900 to-gray-950 pointer-events-none"
          style={{ backgroundColor: BRAND_EDITORIAL_COLOR }}
        />
      )}

      {/* Content: Only Title and Image */}
      <div className="relative z-10 w-full p-2.5 sm:p-3 pointer-events-none">
        <Heading
          level={3}
          size="sm"
          className="text-xs sm:text-sm font-bold text-white tracking-tight leading-snug line-clamp-2 drop-shadow-md group-hover:text-rose-200 transition-colors"
        >
          {card.title}
        </Heading>
      </div>

      {/* Accessible Interactive Card Link covering the entire brick */}
      {isClickable && (
        validatedCta.isExternal ? (
          <a
            href={validatedCta.href!}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute inset-0 z-20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-lg"
            aria-label={card.title}
          />
        ) : (
          <Link
            href={validatedCta.href!}
            className="absolute inset-0 z-20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-lg"
            aria-label={card.title}
          />
        )
      )}
    </article>
  );
};

// ============================================================================
// 2. Central Carousel & Slide View
// ============================================================================

export interface HeroCarouselProps {
  slides: ValidatedHeroSlide[];
  mode: AdaptedHeroSection['mode'];
  showTitle?: boolean;
  showSubtitle?: boolean;
}

export const HeroCarousel: React.FC<HeroCarouselProps> = ({
  slides,
  mode,
  showTitle = true,
  showSubtitle = true,
}) => {
  const totalSlides = slides.length;
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(totalSlides > 1);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isReducedMotion, setIsReducedMotion] = useState<boolean>(false);
  const [announcement, setAnnouncement] = useState<string>('');

  const containerRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Reduced motion detection
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setIsReducedMotion(mediaQuery.matches);

    const handleChange = (e: MediaQueryListEvent) => {
      setIsReducedMotion(e.matches);
      if (e.matches) {
        setIsPlaying(false);
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  // 2. Manual navigation transition
  const handleManualNavigation = useCallback(
    (targetIndex: number) => {
      if (targetIndex < 0 || targetIndex >= totalSlides) return;
      setCurrentIndex(targetIndex);
      setAnnouncement(
        `Slide ${targetIndex + 1} of ${totalSlides}: ${slides[targetIndex]?.title || 'Campaign Slide'}`
      );
    },
    [totalSlides, slides]
  );

  const handleNext = useCallback(() => {
    handleManualNavigation((currentIndex + 1) % totalSlides);
  }, [currentIndex, totalSlides, handleManualNavigation]);

  const handlePrev = useCallback(() => {
    handleManualNavigation((currentIndex - 1 + totalSlides) % totalSlides);
  }, [currentIndex, totalSlides, handleManualNavigation]);

  // 4. Timer state machine: automatic smooth slider rotating every 3.5s with SC-20 hover pause
  useEffect(() => {
    if (totalSlides <= 1 || isReducedMotion) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    // Absolute Hover Precedence: hover always pauses rotation
    if (isHovered) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    // Active auto-rotation interval (3500ms)
    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % totalSlides);
    }, 3500);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [totalSlides, isReducedMotion, isHovered]);

  // 5. Background Tab Suspension
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Suspend timer while backgrounded
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
      } else {
        // On foreground return, resume fresh auto-slider
        if (!isHovered && totalSlides > 1 && !isReducedMotion) {
          timerRef.current = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % totalSlides);
          }, 3500);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [totalSlides, isReducedMotion, isHovered]);

  // 6. Keyboard navigation (ArrowLeft, ArrowRight, Home, End)
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (totalSlides <= 1) return;

    switch (e.key) {
      case 'ArrowLeft':
        e.preventDefault();
        handlePrev();
        break;
      case 'ArrowRight':
        e.preventDefault();
        handleNext();
        break;
      case 'Home':
        e.preventDefault();
        handleManualNavigation(0);
        break;
      case 'End':
        e.preventDefault();
        handleManualNavigation(totalSlides - 1);
        break;
      default:
        break;
    }
  };

  // 7. Focus detection: slide content vs control toolbar
  const handleFocusIn = (e: React.FocusEvent) => {
    // If focus is inside the floating toolbar controls, it does NOT pause reading context
    if (toolbarRef.current && toolbarRef.current.contains(e.target as Node)) {
      return;
    }
    setIsHovered(true);
  };

  const handleFocusOut = (e: React.FocusEvent) => {
    if (
      containerRef.current &&
      !containerRef.current.contains(e.relatedTarget as Node)
    ) {
      setIsHovered(false);
    }
  };

  return (
    <div
      ref={containerRef}
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured Campaigns"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={handleFocusIn}
      onBlur={handleFocusOut}
      data-testid="hero-carousel"
      data-active-index={currentIndex}
      data-is-playing={!isHovered && !isReducedMotion ? 'true' : 'false'}
      data-is-hovered={isHovered ? 'true' : 'false'}
      data-is-manual-stopped="false"
      data-mode={mode}
      className="group relative flex flex-col justify-between w-full h-full min-h-[380px] sm:min-h-[420px] lg:min-h-[260px] overflow-hidden rounded-none lg:rounded-lg border-x-0 border-t-0 lg:border border-gray-200/80 bg-gray-950 text-white shadow-none lg:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
    >
      {/* Polite Screen Reader Announcement Area */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        data-testid="carousel-announcement"
      >
        {announcement}
      </div>

      {/* Visual Slide Background: Stacked slides with smooth cross-fade animation */}
      <div className="absolute inset-0 z-0 overflow-hidden" data-testid="slide-media-surface">
        {slides.map((slide, idx) => {
          const isCurrent = idx === currentIndex;
          const slideDesktopUrl = getStrapiMediaUrl(slide?.media?.url);
          const slideMobileUrl =
            getStrapiMediaUrl(slide?.mobileMedia?.url) || slideDesktopUrl;
          const slideHref =
            (slide?.validatedCta?.isValid && slide?.validatedCta?.href) ||
            slide?.ctaLink ||
            '';
          const slideExternal = Boolean(slide?.validatedCta?.isExternal);
          const slideAlt =
            slide?.media?.alternativeText || slide?.title || 'Featured Campaign';

          return (
            <div
              key={slide.id || idx}
              role="group"
              aria-roledescription="slide"
              aria-label={`Slide ${idx + 1} of ${totalSlides}: ${slideAlt}`}
              aria-hidden={!isCurrent}
              className={cn(
                'absolute inset-0',
                isReducedMotion ? 'transition-none' : 'transition-opacity duration-1000 ease-in-out',
                isCurrent
                  ? 'opacity-100 z-10 pointer-events-auto'
                  : 'opacity-0 z-0 pointer-events-none'
              )}
            >
              {slideDesktopUrl ? (
                <picture>
                  {slideMobileUrl && (
                    <source
                      media="(max-width: 640px)"
                      srcSet={slideMobileUrl}
                    />
                  )}
                  <Image
                    src={slideDesktopUrl}
                    alt={slideAlt}
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    priority={idx === 0}
                    className="object-cover object-[50%_20%] opacity-100"
                  />
                </picture>
              ) : (
                <div
                  className="absolute inset-0 bg-[#881337] bg-gradient-to-br from-[#881337] via-brand-900 to-gray-950 flex items-center"
                  style={{ backgroundColor: BRAND_EDITORIAL_COLOR }}
                  data-testid="editorial-fallback-surface"
                >
                  <div
                    className={cn(
                      'w-full px-6 sm:px-10 lg:px-14 pt-20 pb-8 lg:py-8 flex flex-col gap-3',
                      slide?.textAlignment === 'center'
                        ? 'items-center text-center'
                        : slide?.textAlignment === 'right'
                        ? 'items-end text-right'
                        : 'items-start text-left'
                    )}
                  >
                    {slide?.badgeText && (
                      <span className="inline-flex items-center rounded-full border border-white/25 bg-white/15 px-3 py-1 text-[10px] sm:text-xs font-bold uppercase tracking-widest text-white backdrop-blur-xs">
                        {slide.badgeText}
                      </span>
                    )}
                    {showTitle && slide?.title && (
                      <Heading
                        level={2}
                        size="xl"
                        className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight max-w-2xl drop-shadow-sm"
                      >
                        {slide.title}
                      </Heading>
                    )}
                    {showSubtitle && slide?.subtitle && (
                      <p className="text-xs sm:text-sm lg:text-base text-white/90 max-w-xl leading-relaxed">
                        {slide.subtitle}
                      </p>
                    )}
                    {slide?.ctaText && slideHref && (
                      <span className="mt-1 inline-flex items-center rounded-full bg-white px-5 py-2.5 text-xs sm:text-sm font-bold text-brand-950 shadow-md">
                        {slide.ctaText}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Accessible full-surface interactive link for this specific slide */}
              {slideHref && (
                slideExternal ? (
                  <a
                    href={slideHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute inset-0 z-20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-none lg:rounded-lg cursor-pointer"
                    aria-label={slideAlt}
                  />
                ) : (
                  <Link
                    href={slideHref}
                    className="absolute inset-0 z-20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded-none lg:rounded-lg cursor-pointer"
                    aria-label={slideAlt}
                  />
                )
              )}
            </div>
          );
        })}
      </div>

      {/* Floating Edge Chevrons & Bottom Dots Toolbar */}
      {totalSlides > 1 && (
        <>
          {/* Floating Left Chevron */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
            aria-label="Previous slide"
            className="absolute left-2.5 sm:left-3.5 top-1/2 -translate-y-1/2 z-30 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white/90 hover:bg-white text-gray-900 shadow-md backdrop-blur-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900 opacity-90 hover:opacity-100 hover:scale-105 cursor-pointer pointer-events-auto"
          >
            <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>

          {/* Floating Right Chevron */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
            aria-label="Next slide"
            className="absolute right-2.5 sm:right-3.5 top-1/2 -translate-y-1/2 z-30 flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white/90 hover:bg-white text-gray-900 shadow-md backdrop-blur-xs transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900 opacity-90 hover:opacity-100 hover:scale-105 cursor-pointer pointer-events-auto"
          >
            <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>

          {/* Floating Bottom Center Dots Toolbar */}
          <div
            ref={toolbarRef}
            role="toolbar"
            aria-label="Carousel pagination"
            className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 rounded-full bg-black/40 px-3 py-1.5 backdrop-blur-md border border-white/20 shadow-md pointer-events-auto"
          >
            {slides.map((slide, idx) => (
              <button
                key={slide.id || idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleManualNavigation(idx);
                }}
                aria-label={`Go to slide ${idx + 1} of ${totalSlides}`}
                aria-current={idx === currentIndex ? 'true' : 'false'}
                className={cn(
                  'h-1.5 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer',
                  idx === currentIndex
                    ? 'w-5 bg-white shadow-xs'
                    : 'w-1.5 bg-white/50 hover:bg-white/80'
                )}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

// ============================================================================
// 3. Main Central Hero Section Component
// ============================================================================

export const HeroSection: React.FC<HeroSectionProps> = ({
  section,
  allowedExternalHosts = [],
}) => {
  // Defensively adapt CMS section payload
  const adapted = adaptHeroSection(section, allowedExternalHosts);
  const { layoutVariant, slides, leftCards, rightCards, mode } = adapted;
  const canShowTitle = section.showTitle !== false && !section.hideTitle;
  const canShowSubtitle = section.showSubtitle !== false && !section.hideSubtitle;

  if (layoutVariant === 'three_column') {
    return (
      <section
        data-testid="hero-three-column-section"
        data-layout-variant="three_column"
        className="w-full bg-white pt-0 pb-2 sm:pb-3 lg:py-4"
      >
        <Container size="xl" className="w-full px-0 lg:px-8">
          {/* 12-Column Responsive Desktop Grid (3/6/3 spatial allocation) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 lg:gap-3 items-stretch">
            {/* Left Column Stack (3 Columns on Desktop, Hidden on Tablet & Mobile) */}
            <aside
              data-testid="hero-left-stack"
              className="hidden lg:flex lg:col-span-3 flex-col gap-2 sm:gap-2.5 justify-between min-w-0 h-full"
              aria-label="Left campaign highlights"
            >
              {leftCards.length > 0 ? (
                leftCards.map((card, idx) => (
                  <HeroCard
                    key={card.id || `left-${idx}`}
                    card={card}
                    position="left"
                    index={idx}
                    className="flex-1 min-h-0 h-full"
                  />
                ))
              ) : (
                // Retains allocated 3-column structural space; center hero does not expand
                <div
                  className="flex-1 min-h-[90px] h-full invisible"
                  aria-hidden="true"
                  data-testid="hero-left-empty-spacer"
                />
              )}
            </aside>

            {/* Central Hero Slider (6 Columns on Desktop, Full Width on Tablet/Mobile) */}
            <div
              data-testid="hero-center-column"
              className="col-span-1 lg:col-span-6 flex flex-col justify-center min-w-0 h-full w-full"
            >
              <HeroCarousel
                slides={slides}
                mode={mode}
                showTitle={canShowTitle}
                showSubtitle={canShowSubtitle}
              />
            </div>

            {/* Right Column Stack (3 Columns on Desktop, Hidden on Tablet & Mobile) */}
            <aside
              data-testid="hero-right-stack"
              className="hidden lg:flex lg:col-span-3 flex-col gap-2 sm:gap-2.5 justify-between min-w-0 h-full"
              aria-label="Right campaign highlights"
            >
              {rightCards.length > 0 ? (
                rightCards.map((card, idx) => (
                  <HeroCard
                    key={card.id || `right-${idx}`}
                    card={card}
                    position="right"
                    index={idx}
                    className="flex-1 min-h-0 h-full"
                  />
                ))
              ) : (
                // Retains allocated 3-column structural space; center hero does not expand
                <div
                  className="flex-1 min-h-[90px] h-full invisible"
                  aria-hidden="true"
                  data-testid="hero-right-empty-spacer"
                />
              )}
            </aside>
          </div>
        </Container>
      </section>
    );
  }

  // Single Banner Variant (Modern slide precedence, legacy root fallback, or brand editorial fallback)
  return (
    <section
      data-testid="hero-single-banner-section"
      data-layout-variant="single_banner"
      className="w-full bg-white pt-0 pb-2 sm:pb-3 lg:py-4"
    >
      <Container size="xl" className="w-full px-0 lg:px-8">
        <HeroCarousel
          slides={slides}
          mode={mode}
          showTitle={canShowTitle}
          showSubtitle={canShowSubtitle}
        />
      </Container>
    </section>
  );
};

HeroSection.displayName = 'HeroSection';
