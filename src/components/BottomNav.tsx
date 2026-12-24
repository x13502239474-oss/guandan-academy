import React from 'react';
import { BookOpen, Dumbbell, GraduationCap, Home, Swords } from 'lucide-react';

export type MainTab = 'home' | 'lessons' | 'trainer' | 'play' | 'profile';

interface BottomNavProps {
  activeTab: MainTab;
  onSelect: (tab: MainTab) => void;
}

const NAV_ITEMS: { id: MainTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'home', label: '首页', icon: Home },
  { id: 'lessons', label: '入门教学', icon: BookOpen },
  { id: 'trainer', label: '牌型训练', icon: Dumbbell },
  { id: 'play', label: 'AI实战', icon: Swords },
  { id: 'profile', label: '我的学习', icon: GraduationCap },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelect }) => {
  return (
    <nav
      aria-label="主导航"
      className="fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 safe-pb shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
    >
      <div className="max-w-3xl mx-auto grid grid-cols-5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={[
                'flex flex-col items-center justify-center py-2 gap-0.5 transition-colors relative',
                active ? 'text-emerald-800 font-bold' : 'text-slate-500 hover:text-slate-800',
              ].join(' ')}
            >
              {active && (
                <span className="absolute top-0 inset-x-4 h-0.5 rounded-full bg-emerald-700" />
              )}
              <Icon className={active ? 'w-5 h-5 stroke-[2.4]' : 'w-5 h-5 stroke-[1.8]'} />
              <span className="text-[11px] leading-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
