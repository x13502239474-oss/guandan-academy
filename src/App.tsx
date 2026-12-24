import React, { useCallback, useState } from 'react';
import { GameMode, GameState, RuleConfig } from './engine';
import { generateMatchReview } from './ai';
import {
  DrillCategory,
  LearningProfile,
  SavedMatchRecord,
  createDefaultProfile,
  loadProfile,
  loadRuleConfig,
  loadSavedMatches,
  markLessonCompleted,
  markStrategyCompleted,
  recordDrillAttempt,
  saveCompletedMatch,
  saveProfile,
  saveRuleConfig,
} from './store/progressStore';
import { BottomNav, MainTab } from './components/BottomNav';
import { HomePage } from './pages/HomePage';
import { LessonsPage } from './pages/LessonsPage';
import { TrainerPage } from './pages/TrainerPage';
import { PlayPage } from './pages/PlayPage';
import { StrategyPage } from './pages/StrategyPage';
import { ReplayPage } from './pages/ReplayPage';
import { ProfilePage } from './pages/ProfilePage';

type OverlayView =
  | { kind: 'none' }
  | { kind: 'strategy'; chapterId?: number }
  | { kind: 'replay'; match: SavedMatchRecord };

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [overlay, setOverlay] = useState<OverlayView>({ kind: 'none' });
  const [tabParam, setTabParam] = useState<string | undefined>(undefined);

  const [profile, setProfile] = useState<LearningProfile>(() => loadProfile());
  const [matches, setMatches] = useState<SavedMatchRecord[]>(() => loadSavedMatches());
  const [ruleConfig, setRuleConfig] = useState<RuleConfig>(() => loadRuleConfig());

  const handleNavigate = useCallback((tab: MainTab, param?: string) => {
    setOverlay({ kind: 'none' });
    setTabParam(param);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleCompleteLesson = useCallback((lessonId: number) => {
    setProfile(markLessonCompleted(lessonId));
  }, []);

  const handleCompleteStrategy = useCallback((chapterId: number) => {
    setProfile(markStrategyCompleted(chapterId));
  }, []);

  const handleRecordDrill = useCallback(
    (category: DrillCategory, isCorrect: boolean, mistakeTag?: string) => {
      setProfile(recordDrillAttempt(category, isCorrect, mistakeTag));
    },
    []
  );

  const handleUpdateRuleConfig = useCallback((cfg: RuleConfig) => {
    saveRuleConfig(cfg);
    setRuleConfig(cfg);
  }, []);

  const handleMatchFinished = useCallback((finalState: GameState): SavedMatchRecord => {
    const review = generateMatchReview(finalState);
    const { profile: updatedProfile, match } = saveCompletedMatch(finalState, review);
    setProfile(updatedProfile);
    setMatches(loadSavedMatches());
    return match;
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh = createDefaultProfile();
    saveProfile(fresh);
    try {
      localStorage.removeItem('guandan_academy_matches_v1');
    } catch {
      // ignore
    }
    setProfile(fresh);
    setMatches([]);
  }, []);

  const renderContent = () => {
    if (overlay.kind === 'strategy') {
      return (
        <StrategyPage
          profile={profile}
          initialChapterId={overlay.chapterId}
          onCompleteStrategy={handleCompleteStrategy}
          onBack={() => setOverlay({ kind: 'none' })}
        />
      );
    }

    if (overlay.kind === 'replay') {
      return (
        <ReplayPage
          match={overlay.match}
          onBack={() => setOverlay({ kind: 'none' })}
          onJumpToLesson={(lessonId) => handleNavigate('lessons', String(lessonId))}
        />
      );
    }

    switch (activeTab) {
      case 'home':
        return (
          <HomePage
            profile={profile}
            recentMatches={matches}
            onNavigate={handleNavigate}
            onOpenStrategy={(chapterId) => setOverlay({ kind: 'strategy', chapterId })}
            onOpenReplay={(match) => setOverlay({ kind: 'replay', match })}
          />
        );
      case 'lessons':
        return (
          <LessonsPage
            key={`lessons-${tabParam ?? 'list'}`}
            profile={profile}
            initialLessonId={tabParam ? Number(tabParam) : undefined}
            onCompleteLesson={handleCompleteLesson}
            onGoToTrainer={(mode) => handleNavigate('trainer', mode)}
            onGoToPlay={(mode) => handleNavigate('play', mode)}
          />
        );
      case 'trainer':
        return (
          <TrainerPage
            key={`trainer-${tabParam ?? 'recognize'}`}
            profile={profile}
            initialCategory={(tabParam as DrillCategory) || 'recognize'}
            onRecordAttempt={handleRecordDrill}
            onJumpToLesson={(id) => handleNavigate('lessons', String(id))}
          />
        );
      case 'play':
        return (
          <PlayPage
            key={`play-${tabParam ?? 'default'}`}
            initialMode={(tabParam as GameMode) || undefined}
            ruleConfig={ruleConfig}
            onUpdateRuleConfig={handleUpdateRuleConfig}
            onMatchFinished={handleMatchFinished}
            onOpenReplay={(match) => setOverlay({ kind: 'replay', match })}
          />
        );
      case 'profile':
        return (
          <ProfilePage
            profile={profile}
            matches={matches}
            onNavigate={handleNavigate}
            onOpenStrategy={(id) => setOverlay({ kind: 'strategy', chapterId: id })}
            onOpenReplay={(match) => setOverlay({ kind: 'replay', match })}
            onResetProgress={handleResetProgress}
          />
        );
    }
  };

  return (
    <div className="min-h-dvh bg-[#f4f5f3] text-slate-900">
      <main>{renderContent()}</main>
      <BottomNav
        activeTab={activeTab}
        onSelect={(tab) => handleNavigate(tab)}
      />
    </div>
  );
};

export default App;
