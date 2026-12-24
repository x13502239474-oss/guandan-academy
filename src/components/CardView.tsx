import React from 'react';
import { Card, DEFAULT_RULE_CONFIG, LevelRank, RuleConfig } from '../engine/types';
import { formatRank, formatSuit, isLevelCard, isWildcard } from '../engine/deck';

interface CardViewProps {
  card: Card;
  levelRank?: LevelRank;
  config?: RuleConfig;
  selected?: boolean;
  highlighted?: boolean;
  disabled?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  stacked?: boolean;
  onClick?: () => void;
}

export const CardView: React.FC<CardViewProps> = ({
  card,
  levelRank = 2,
  config = DEFAULT_RULE_CONFIG,
  selected = false,
  highlighted = false,
  disabled = false,
  size = 'md',
  stacked = false,
  onClick,
}) => {
  const wild = isWildcard(card, levelRank, config);
  const level = isLevelCard(card, levelRank);
  const isRed = card.suit === 'H' || card.suit === 'D' || card.rank === 16;
  const isSmallJoker = card.rank === 15;
  const isBigJoker = card.rank === 16;

  const sizeClasses: Record<string, string> = {
    xs: 'w-9 h-12 rounded-md text-[11px]',
    sm: 'w-11 h-16 rounded-lg text-xs',
    md: 'w-14 h-20 rounded-xl text-sm',
    lg: 'w-16 h-24 rounded-xl text-base',
  };

  const rankText =
    isBigJoker ? '大' : isSmallJoker ? '小' : formatRank(card.rank);
  const suitText = isBigJoker || isSmallJoker ? '王' : formatSuit(card.suit);

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={`${formatSuit(card.suit)}${formatRank(card.rank)}${wild ? ' 逢人配' : level ? ' 级牌' : ''}`}
      className={[
        'relative select-none flex flex-col justify-between bg-white border transition-all duration-150 text-left shrink-0',
        sizeClasses[size],
        wild
          ? 'border-amber-400 ring-2 ring-amber-400/70 bg-gradient-to-b from-amber-50/90 via-white to-rose-50/70'
          : level
            ? 'border-amber-300 bg-gradient-to-b from-amber-50/40 to-white'
            : 'border-slate-300',
        selected
          ? '-translate-y-3 shadow-lg ring-2 ring-emerald-400 border-emerald-500 z-20'
          : 'shadow-sm hover:shadow-md',
        highlighted && !selected ? 'ring-2 ring-sky-400 border-sky-400' : '',
        disabled ? 'opacity-50 cursor-not-allowed' : onClick ? 'cursor-pointer active:scale-95' : 'cursor-default',
        stacked ? 'shadow-[0_-1px_3px_rgba(0,0,0,0.18)]' : '',
      ].join(' ')}
    >
      {/* Top-left index (always visible even in stacked vertical column!) */}
      <div
        className={[
          'flex items-center justify-between px-1 pt-0.5 leading-none font-extrabold tracking-tight',
          isRed ? 'text-red-600' : 'text-slate-900',
        ].join(' ')}
      >
        <div className="flex items-center gap-0.5">
          <span>{rankText}</span>
          <span className={size === 'xs' ? 'text-[10px]' : 'text-[11px]'}>{suitText}</span>
        </div>
        {wild && (
          <span className="rounded bg-amber-500 text-white text-[9px] px-1 py-0.2 font-bold leading-tight">
            配
          </span>
        )}
        {!wild && level && (
          <span className="rounded bg-amber-100 text-amber-800 border border-amber-300 text-[9px] px-0.5 font-bold leading-tight">
            级
          </span>
        )}
      </div>

      {/* Center pip */}
      <div
        className={[
          'flex items-center justify-center flex-1 pointer-events-none',
          isRed ? 'text-red-600' : 'text-slate-900',
        ].join(' ')}
      >
        {isBigJoker || isSmallJoker ? (
          <div className="flex flex-col items-center leading-none">
            <span className={size === 'xs' ? 'text-xs font-black' : 'text-base font-black'}>
              {isBigJoker ? '★' : '☆'}
            </span>
            <span className="text-[9px] font-bold mt-0.5">{isBigJoker ? '大王' : '小王'}</span>
          </div>
        ) : (
          <span
            className={
              size === 'xs'
                ? 'text-base leading-none'
                : size === 'sm'
                  ? 'text-xl leading-none'
                  : 'text-2xl leading-none'
            }
          >
            {suitText}
          </span>
        )}
      </div>

      {/* Bottom tag for wildcards on larger cards */}
      {size !== 'xs' && wild && (
        <div className="text-center pb-0.5">
          <span className="inline-block text-[9px] font-bold text-amber-900 bg-amber-200/80 px-1 rounded">
            逢人配
          </span>
        </div>
      )}
    </button>
  );
};
