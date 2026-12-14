import { useEffect, useMemo, useState } from 'react';
import { AnalyticsView } from './components/AnalyticsView';
import { DrillView } from './components/DrillView';
import { HomeDashboard } from './components/HomeDashboard';
import { Layout } from './components/Layout';
import { MockExamView } from './components/MockExamView';
import { SettingsView } from './components/SettingsView';
import { StudyGuideView } from './components/StudyGuideView';
import { WeaknessView } from './components/WeaknessView';
import { ALL_QUESTIONS, QUESTION_SETS } from './data/questions';
import { studyGuideData } from './data/studyGuide';
import type {
  AnswerRecord,
  AppView,
  MockExamResult,
  Question,
  StoredAppData,
  UserSettings,
} from './types/exam';
import { calculateDaysUntilExam, getWeakQuestions } from './utils/analytics';
import { createEmptyAppData, loadAppData, saveAppData } from './utils/storage';

/**
 * 乙4合格ナビ メインアプリケーションコンポーネント
 */
export function App() {
  const [appData, setAppData] = useState<StoredAppData>(() => loadAppData());
  const [currentView, setCurrentView] = useState<AppView>('home');

  // テーマ属性を <html> に反映し、全データを localStorage へ自動保存
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', appData.settings.theme);
    saveAppData(appData);
  }, [appData]);

  const daysUntilExam = useMemo(
    () => calculateDaysUntilExam(appData.settings.examDate),
    [appData.settings.examDate],
  );

  const weakCount = useMemo(
    () => getWeakQuestions(ALL_QUESTIONS, appData.answerRecords).length,
    [appData.answerRecords],
  );

  const handleUpdateSettings = (patch: Partial<UserSettings>) => {
    setAppData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleToggleTheme = () => {
    handleUpdateSettings({
      theme: appData.settings.theme === 'light' ? 'dark' : 'light',
    });
  };

  const handleToggleBookmark = (questionId: string) => {
    setAppData((prev) => {
      const exists = prev.bookmarks.includes(questionId);
      return {
        ...prev,
        bookmarks: exists
          ? prev.bookmarks.filter((id) => id !== questionId)
          : [...prev.bookmarks, questionId],
      };
    });
  };

  const handleRecordAnswer = (
    question: Question,
    selectedIndex: 0 | 1 | 2 | 3 | 4,
    mode: 'drill' | 'weakness',
  ) => {
    const newRecord: AnswerRecord = {
      id: `ans-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      questionId: question.id,
      setId: question.setId,
      subject: question.subject,
      subCategory: question.subCategory,
      selectedIndex,
      isCorrect: selectedIndex === question.correctIndex,
      mode,
      answeredAt: new Date().toISOString(),
    };

    setAppData((prev) => ({
      ...prev,
      answerRecords: [...prev.answerRecords, newRecord],
    }));
  };

  const handleCompleteMockExam = (result: MockExamResult, examQuestions: Question[]) => {
    const qMap = new Map(examQuestions.map((q) => [q.id, q]));
    const newRecords: AnswerRecord[] = [];

    for (const ans of result.answers) {
      if (ans.selectedIndex === null) continue;
      const q = qMap.get(ans.questionId);
      if (!q) continue;
      newRecords.push({
        id: `ans-mock-${result.id}-${q.id}`,
        questionId: q.id,
        setId: q.setId,
        subject: q.subject,
        subCategory: q.subCategory,
        selectedIndex: ans.selectedIndex,
        isCorrect: ans.isCorrect,
        mode: 'mock',
        answeredAt: result.takenAt,
      });
    }

    setAppData((prev) => ({
      ...prev,
      answerRecords: [...prev.answerRecords, ...newRecords],
      mockExamResults: [result, ...prev.mockExamResults],
    }));
  };

  const handleResetHistory = () => {
    setAppData((prev) => ({
      ...createEmptyAppData(),
      settings: prev.settings,
    }));
  };

  return (
    <Layout
      currentView={currentView}
      onNavigate={(view) => {
        setCurrentView(view);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      daysUntilExam={daysUntilExam}
      weakCount={weakCount}
      theme={appData.settings.theme}
      onToggleTheme={handleToggleTheme}
    >
      {currentView === 'home' && (
        <HomeDashboard
          questions={ALL_QUESTIONS}
          answerRecords={appData.answerRecords}
          mockExamResults={appData.mockExamResults}
          bookmarks={appData.bookmarks}
          settings={appData.settings}
          onNavigate={setCurrentView}
        />
      )}

      {currentView === 'drill' && (
        <DrillView
          questions={ALL_QUESTIONS}
          questionSets={QUESTION_SETS}
          answerRecords={appData.answerRecords}
          bookmarks={appData.bookmarks}
          soundEnabled={appData.settings.soundEnabled}
          onToggleSound={() =>
            handleUpdateSettings({ soundEnabled: !appData.settings.soundEnabled })
          }
          onToggleBookmark={handleToggleBookmark}
          onRecordAnswer={handleRecordAnswer}
        />
      )}

      {currentView === 'mock' && (
        <MockExamView
          questions={ALL_QUESTIONS}
          questionSets={QUESTION_SETS}
          bookmarks={appData.bookmarks}
          soundEnabled={appData.settings.soundEnabled}
          onToggleBookmark={handleToggleBookmark}
          onCompleteMockExam={handleCompleteMockExam}
        />
      )}

      {currentView === 'weakness' && (
        <WeaknessView
          questions={ALL_QUESTIONS}
          answerRecords={appData.answerRecords}
          bookmarks={appData.bookmarks}
          soundEnabled={appData.settings.soundEnabled}
          onToggleBookmark={handleToggleBookmark}
          onRecordAnswer={handleRecordAnswer}
        />
      )}

      {currentView === 'analytics' && (
        <AnalyticsView
          questions={ALL_QUESTIONS}
          questionSets={QUESTION_SETS}
          answerRecords={appData.answerRecords}
          mockExamResults={appData.mockExamResults}
        />
      )}

      {currentView === 'guide' && <StudyGuideView guide={studyGuideData} />}

      {currentView === 'settings' && (
        <SettingsView
          appData={appData}
          onUpdateSettings={handleUpdateSettings}
          onImportData={(imported) => setAppData(imported)}
          onResetHistory={handleResetHistory}
        />
      )}
    </Layout>
  );
}

export default App;
