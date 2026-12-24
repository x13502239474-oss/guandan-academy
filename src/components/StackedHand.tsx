import React, { useMemo } from 'react';
import { Card, DEFAULT_RULE_CONFIG, LevelRank, RuleConfig } from '../engine/types';
import { formatRank, groupHandIntoColumns } from '../engine/deck';
import { findBombsAndStraightFlushes } from '../engine/handEvaluator';
import { CardView } from './CardView';

interface StackedHandProps {
  hand: Card[];
  selectedIds: Set<string>;
  levelRank: LevelRank;
  config?: RuleConfig;
  highlightCardIds?: Set<string>;
  sortMode?: 'rank' | 'bombs_first';
  disabled?: boolean;
  onToggleCard: (card: Card) => void;
  onSelectMany: (cards: Card[]) => void;
}

/**
 * Mobile-first vertical stacked-column 27-card Guandan hand:
 * - Same-rank cards stack vertically with exposed top corner (rank + suit + 逢人配/级 badge)
 * - Tap any card to toggle; tap column header badge to select the whole rank group
 * - Optional quick-select chips for detected Bombs & Straight Flushes
 * - Adapts cleanly from iPhone portrait (375px) to desktop widescreen
 */
export const StackedHand: React.FC<StackedHandProps> = ({
  hand,
  selectedIds,
  levelRank,
  config = DEFAULT_RULE_CONFIG,
  highlightCardIds,
  sortMode = 'rank',
  disabled = false,
  onToggleCard,
  onSelectMany,
}) => {
  const columns = useMemo(
    () => groupHandIntoColumns(hand, levelRank, config),
    [hand, levelRank, config]
  );

  const strongCombos = useMemo(
    () => findBombsAndStraightFlushes(hand, levelRank, config).slice(0, 5),
    [hand, levelRank, config]
  );

  const bombCardSet = useMemo(() => {
    const set = new Set<string>();
    for (const c of strongCombos) {
      if (c.wildcardsUsed === 0 || c.type === 'STRAIGHT_FLUSH') {
        c.cards.forEach((card) => set.add(card.id));
      }
    }
    return set;
  }, [strongCombos]);

  const orderedColumns = useMemo(() => {
    if (sortMode !== 'bombs_first') return columns;
    return [...columns].sort((a, b) => {
      const aBomb = a.cards.length >= 4 || a.isWildColumn ? 1 : 0;
      const bBomb = b.cards.length >= 4 || b.isWildColumn ? 1 : 0;
      if (bBomb !== aBomb) return bBomb - aBomb;
      return b.power - a.power;
    });
  }, [columns, sortMode]);

  return (
    <div className="w-full select-none">
      {/* Quick-pick bombs / straight flushes bar */}
      {strongCombos.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2 px-1">
          <span className="text-[11px] font-semibold text-amber-200/90 shrink-0">强牌快选：</span>
          {strongCombos.map((combo, idx) => (
            <button
              key={`${combo.label}-${idx}`}
              type="button"
              disabled={disabled}
              onClick={() => onSelectMany(combo.cards)}
              className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-400/20 border border-amber-300/60 text-amber-100 hover:bg-amber-400/35 active:scale-95 transition"
            >
              {combo.type === 'STRAIGHT_FLUSH' ? '★ ' : '💥 '}
              {combo.label}
            </button>
          ))}
        </div>
      )}

      {/* Horizontal scrollable (on very small widths) or centered columns */}
      <div className="w-full overflow-x-auto no-scrollbar pt-3 pb-1 px-1">
        <div className="flex items-end justify-start sm:justify-center gap-1 sm:gap-1.5 min-w-max mx-auto">
          {orderedColumns.map((col) => {
            const allSelected = col.cards.every((c) => selectedIds.has(c.id));
            const isNaturalBombCol = col.cards.length >= 4 && !col.isWildColumn && col.rank < 15;
            return (
              <div key={col.key} className="flex flex-col items-center">
                {/* Column quick-select header (tap to pick all cards of this rank) */}
                {col.cards.length >= 2 && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onSelectMany(col.cards)}
                    title={`一键全选 ${formatRank(col.rank)} (${col.cards.length}张)`}
                    className={[
                      'mb-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none transition active:scale-95',
                      allSelected
                        ? 'bg-emerald-400 text-emerald-950'
                        : col.isWildColumn
                          ? 'bg-amber-400 text-amber-950'
                          : isNaturalBombCol
                            ? 'bg-rose-500 text-white'
                            : 'bg-black/35 text-emerald-100 hover:bg-black/55',
                    ].join(' ')}
                  >
                    {col.isWildColumn ? '配' : isNaturalBombCol ? `${col.cards.length}炸` : `×${col.cards.length}`}
                  </button>
                )}

                {/* Vertical stacked cards */}
                <div className="flex flex-col items-center">
                  {col.cards.map((card, idx) => {
                    const isSelected = selectedIds.has(card.id);
                    const isHighlighted =
                      (highlightCardIds?.has(card.id) ?? false) ||
                      (sortMode === 'bombs_first' && bombCardSet.has(card.id));

                    return (
                      <div
                        key={card.id}
                        style={{
                          marginTop: idx === 0 ? 0 : -44,
                          zIndex: isSelected ? 30 + idx : idx + 1,
                        }}
                        className="relative transition-transform duration-150"
                      >
                        <CardView
                          card={card}
                          levelRank={levelRank}
                          config={config}
                          size="sm"
                          stacked={idx > 0}
                          selected={isSelected}
                          highlighted={isHighlighted}
                          disabled={disabled}
                          onClick={() => onToggleCard(card)}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
