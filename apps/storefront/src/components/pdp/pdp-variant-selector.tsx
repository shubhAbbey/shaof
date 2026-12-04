'use client';

import React from 'react';
import type { ProductOption } from '../../lib/commerce';
import { cn } from '../../lib/utils';
import { Check } from 'lucide-react';

export interface PdpVariantSelectorProps {
  options: ProductOption[];
  selectedOptions: Record<string, string>;
  onSelectOption: (optionTitle: string, value: string) => void;
  isOptionValueAvailable: (optionTitle: string, value: string) => boolean;
  doesOptionValueExist: (optionTitle: string, value: string) => boolean;
  isCompact?: boolean;
}

const EXACT_COLOR_MAP: Record<string, { background: string; isLight?: boolean }> = {
  'amber glass': { background: '#d97706' },
  'matte ivory': { background: '#f5f0e6', isLight: true },
  'ivory gold': { background: '#f3e5ab', isLight: true },
  'natural ivory': { background: '#f5f2eb', isLight: true },
  'ivory beige': { background: '#ede4d3', isLight: true },
  'sunlit ivory': { background: '#faf3dd', isLight: true },
  'mint ivory': { background: '#e8f5e9', isLight: true },
  ivory: { background: '#fffff0', isLight: true },
  'pure white': { background: '#ffffff', isLight: true },
  'pearl white': { background: '#f8fafc', isLight: true },
  'classic white': { background: '#ffffff', isLight: true },
  'off white': { background: '#faf9f6', isLight: true },
  'ecru cream': { background: '#f3ead8', isLight: true },
  buttercream: { background: '#fef3c7', isLight: true },
  'warm beige': { background: '#d6c3a5', isLight: true },
  sandstone: { background: '#c8b294', isLight: true },
  'royal magenta': { background: '#9d174d' },
  'crimson red': { background: '#b91c1c' },
  'crimson rose': { background: '#be123c' },
  'wine burgundy': { background: '#881337' },
  'burgundy wine': { background: '#881337' },
  'burgundy berry': { background: '#7f1d3a' },
  burgundy: { background: '#881337' },
  'rani maroon': { background: '#831843' },
  'royal maroon': { background: '#7f1d1d' },
  'maroon velvet': { background: '#6b1428' },
  'maroon red': { background: '#881337' },
  'berry wine': { background: '#9f1239' },
  'blush pink': { background: '#f9a8d4', isLight: true },
  'pastel pink': { background: '#fbcfe8', isLight: true },
  'rani pink': { background: '#db2777' },
  'rose meadow': { background: '#e11d48' },
  'ruby rose': { background: '#be123c' },
  'nude rose': { background: '#d49a89', isLight: true },
  'peach blossom': { background: '#fdba74', isLight: true },
  'rust terracotta': { background: '#c2410c' },
  'terracotta sun': { background: '#b45309' },
  'festive saffron': { background: '#f59e0b', isLight: true },
  'saffron glow': { background: '#f59e0b', isLight: true },
  'mustard yellow': { background: '#ca8a04' },
  'champagne gold': { background: '#d4af37', isLight: true },
  'antique gold': { background: '#b8860b' },
  'midnight gold': { background: 'linear-gradient(135deg, #1e293b 50%, #d4af37 50%)' },
  'emerald green': { background: '#047857' },
  emerald: { background: '#059669' },
  'sage green': { background: '#84a98c' },
  'sage olive': { background: '#6b7f5e' },
  'sage jute': { background: '#a3b18a', isLight: true },
  'army olive': { background: '#4d5d38' },
  'khaki olive': { background: '#8a8255' },
  'mint green': { background: '#6ee7b7', isLight: true },
  'mint cloud': { background: '#a7f3d0', isLight: true },
  teal: { background: '#0f766e' },
  'peacock blue': { background: '#0369a1' },
  'royal blue': { background: '#1d4ed8' },
  'navy blue': { background: '#1e3a8a' },
  'indigo blue': { background: '#312e81' },
  'classic indigo': { background: '#3730a3' },
  'dark indigo': { background: '#1e1b4b' },
  'raw indigo': { background: '#1e293b' },
  'indigo lotus': { background: '#312e81' },
  'powder blue': { background: '#bfdbfe', isLight: true },
  'sky blue': { background: '#7dd3fc', isLight: true },
  'sky stripes': { background: 'repeating-linear-gradient(45deg, #7dd3fc, #7dd3fc 4px, #ffffff 4px, #ffffff 8px)', isLight: true },
  lavender: { background: '#c4b5fd', isLight: true },
  'pure rosewater': { background: '#fce7f3', isLight: true },
  'tan cognac': { background: '#9a5b25' },
  'espresso tan': { background: '#78350f' },
  'espresso brown': { background: '#451a03' },
  'jet black': { background: '#111827' },
  'midnight black': { background: '#09090b' },
  'slate black': { background: '#1f2937' },
  'charcoal grey': { background: '#4b5563' },
};

const KEYWORD_COLOR_MAP: [string, string, boolean?][] = [
  ['burgundy', '#881337'],
  ['maroon', '#7f1d1d'],
  ['crimson', '#b91c1c'],
  ['wine', '#881337'],
  ['magenta', '#9d174d'],
  ['ruby', '#be123c'],
  ['red', '#dc2626'],
  ['pink', '#ec4899'],
  ['rose', '#e11d48'],
  ['peach', '#fdba74', true],
  ['coral', '#fb7185'],
  ['amber', '#d97706'],
  ['terracotta', '#c2410c'],
  ['rust', '#b45309'],
  ['orange', '#ea580c'],
  ['saffron', '#f59e0b', true],
  ['mustard', '#ca8a04'],
  ['yellow', '#eab308', true],
  ['gold', '#d4af37', true],
  ['emerald', '#047857'],
  ['teal', '#0f766e'],
  ['olive', '#556b2f'],
  ['sage', '#84a98c'],
  ['mint', '#6ee7b7', true],
  ['green', '#15803d'],
  ['navy', '#1e3a8a'],
  ['indigo', '#312e81'],
  ['sky', '#7dd3fc', true],
  ['blue', '#2563eb'],
  ['lavender', '#c4b5fd', true],
  ['purple', '#7e22ce'],
  ['ivory', '#f5f0e6', true],
  ['cream', '#f3ead8', true],
  ['beige', '#d6c3a5', true],
  ['sand', '#c8b294', true],
  ['white', '#ffffff', true],
  ['tan', '#9a5b25'],
  ['brown', '#5c3a21'],
  ['grey', '#6b7280'],
  ['gray', '#6b7280'],
  ['charcoal', '#374151'],
  ['black', '#111827'],
];

function resolveColorSwatch(colorName: string): { background: string; isLight: boolean } {
  const normalized = colorName.trim().toLowerCase();
  if (EXACT_COLOR_MAP[normalized]) {
    const entry = EXACT_COLOR_MAP[normalized];
    return { background: entry.background, isLight: Boolean(entry.isLight) };
  }
  for (const [kw, hex, isLight] of KEYWORD_COLOR_MAP) {
    if (normalized.includes(kw)) {
      return { background: hex, isLight: Boolean(isLight) };
    }
  }
  return { background: '#9ca3af', isLight: false };
}

export const PdpVariantSelector: React.FC<PdpVariantSelectorProps> = ({
  options,
  selectedOptions,
  onSelectOption,
  isOptionValueAvailable,
  doesOptionValueExist,
  isCompact = false,
}) => {
  if (!options || options.length === 0) {
    return null;
  }

  return (
    <div className={cn('flex flex-col gap-4', isCompact && 'gap-3')}>
      {options.map((option) => {
        const isColor =
          option.title.toLowerCase().includes('color') ||
          option.title.toLowerCase().includes('colour') ||
          option.title.toLowerCase().includes('shade');
        const selectedValue = selectedOptions[option.title] || '';

        return (
          <div key={option.id} className="flex flex-col gap-2">
            {/* Option Header */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-700">
                {option.title}:{' '}
                <span className="font-semibold normal-case text-gray-900 ml-1">
                  {selectedValue || 'Select ' + option.title}
                </span>
              </span>
              {option.title.toLowerCase().includes('size') && !isCompact && (
                <button
                  type="button"
                  className="text-xs font-semibold text-brand-900 hover:text-brand-800 underline focus-visible:outline-none"
                >
                  Size Guide
                </button>
              )}
            </div>

            {/* Option Values List */}
            <div className={cn('flex flex-wrap items-center', isColor ? 'gap-2.5' : 'gap-2')}>
              {option.values.map((val) => {
                const isSelected = selectedValue === val.value;
                const isAvailable = isOptionValueAvailable(option.title, val.value);
                const exists = doesOptionValueExist(option.title, val.value);

                if (isColor) {
                  const swatch = resolveColorSwatch(val.value);
                  return (
                    <button
                      key={val.id}
                      type="button"
                      onClick={() => onSelectOption(option.title, val.value)}
                      disabled={!exists}
                      title={val.value}
                      aria-label={`Select color ${val.value}`}
                      aria-pressed={isSelected}
                      className={cn(
                        'group relative flex h-8 w-8 items-center justify-center rounded-full border p-0.5 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-900 focus-visible:ring-offset-2',
                        isSelected
                          ? 'border-brand-900 ring-2 ring-brand-900 ring-offset-2 scale-105'
                          : 'border-gray-300 hover:border-gray-500 hover:scale-105',
                        !isAvailable && 'opacity-50',
                        !exists && 'opacity-30 cursor-not-allowed'
                      )}
                    >
                      <span
                        className="relative flex h-full w-full items-center justify-center rounded-full border border-black/10 overflow-hidden"
                        style={{ background: swatch.background }}
                      >
                        {isSelected && (
                          <Check
                            className={cn(
                              'h-3.5 w-3.5 stroke-[3]',
                              swatch.isLight ? 'text-gray-900' : 'text-white'
                            )}
                          />
                        )}
                        {!isAvailable && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-0 flex items-center justify-center"
                          >
                            <span className="h-[1.5px] w-full rotate-45 bg-gray-600/80" />
                          </span>
                        )}
                      </span>
                    </button>
                  );
                }

                // Standard / Size Button Style
                return (
                  <button
                    key={val.id}
                    type="button"
                    onClick={() => onSelectOption(option.title, val.value)}
                    disabled={!exists}
                    aria-label={`Select size ${val.value}`}
                    aria-pressed={isSelected}
                    className={cn(
                      'min-w-[44px] h-9 px-3 flex items-center justify-center rounded-lg border text-xs font-bold transition-all',
                      isSelected
                        ? 'border-brand-900 bg-brand-900 text-white shadow-xs'
                        : 'border-gray-200 bg-white text-gray-800 hover:border-gray-400 hover:bg-gray-50',
                      !isAvailable && isSelected && 'border-gray-400 bg-gray-500 text-white',
                      !isAvailable && !isSelected && 'border-dashed border-gray-300 text-gray-400 line-through bg-gray-50/50',
                      !exists && 'opacity-30 cursor-not-allowed'
                    )}
                  >
                    {val.value}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};
PdpVariantSelector.displayName = 'PdpVariantSelector';
