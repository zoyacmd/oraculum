import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useToast } from './ToastContext';

export type StudyTimerMode = 'pomodoro' | 'break' | 'stopwatch' | 'custom';

interface PersistedTimerState {
  mode: StudyTimerMode;
  customMin: number;
  running: boolean;
  targetEndMs: number | null;
  pausedRemainingSec: number;
  stopwatchStartMs: number | null;
  stopwatchAccumSec: number;
  selectedSubjectId: string;
  sessionTopics: string;
  manualMin: string;
}

const STORAGE_KEY = 'oraculum_study_timer_v1';

function defaultTimerState(): PersistedTimerState {
  return {
    mode: 'pomodoro',
    customMin: 30,
    running: false,
    targetEndMs: null,
    pausedRemainingSec: 25 * 60,
    stopwatchStartMs: null,
    stopwatchAccumSec: 0,
    selectedSubjectId: '',
    sessionTopics: '',
    manualMin: '25',
  };
}

function loadInitialTimerState(): PersistedTimerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultTimerState();
    const parsed = JSON.parse(raw) as Partial<PersistedTimerState>;
    return { ...defaultTimerState(), ...parsed };
  } catch {
    return defaultTimerState();
  }
}

function computeDisplaySeconds(state: PersistedTimerState, nowMs = Date.now()): number {
  if (state.mode === 'stopwatch') {
    if (state.running && state.stopwatchStartMs) {
      return state.stopwatchAccumSec + Math.max(0, Math.floor((nowMs - state.stopwatchStartMs) / 1000));
    }
    return state.stopwatchAccumSec;
  }
  if (state.running && state.targetEndMs) {
    return Math.max(0, Math.ceil((state.targetEndMs - nowMs) / 1000));
  }
  return Math.max(0, state.pausedRemainingSec);
}

interface StudyTimerContextValue {
  timerMode: StudyTimerMode;
  customMin: number;
  secondsVal: number;
  running: boolean;
  selectedSubjectId: string;
  sessionTopics: string;
  manualMin: string;
  switchTimerMode: (mode: StudyTimerMode) => void;
  updateCustomMinutes: (minutes: number) => void;
  toggleRunning: () => void;
  resetTimer: () => void;
  setSelectedSubjectId: (id: string) => void;
  setSessionTopics: (topic: string) => void;
  setManualMin: (min: string) => void;
  getElapsedMinutesForSave: () => number;
  formatClock: (sec?: number) => string;
}

const StudyTimerContext = createContext<StudyTimerContextValue | null>(null);

export function StudyTimerProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const [state, setState] = useState<PersistedTimerState>(loadInitialTimerState);
  const [secondsVal, setSecondsVal] = useState<number>(() => computeDisplaySeconds(loadInitialTimerState()));

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    setSecondsVal(computeDisplaySeconds(state));
    if (!state.running) return;

    const timer = window.setInterval(() => {
      const now = Date.now();
      const next = computeDisplaySeconds(state, now);
      setSecondsVal(next);

      if (state.mode !== 'stopwatch' && next <= 0) {
        setState((prev) => ({
          ...prev,
          running: false,
          targetEndMs: null,
          pausedRemainingSec: 0,
        }));
        showToast('Focus interval complete! Save your study session in The Academy or Athenaeum.', 'success');
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [state, showToast]);

  const switchTimerMode = useCallback((mode: StudyTimerMode) => {
    setState((prev) => {
      const targetSec =
        mode === 'pomodoro'
          ? 25 * 60
          : mode === 'break'
            ? 5 * 60
            : mode === 'custom'
              ? Math.max(1, prev.customMin) * 60
              : 0;
      return {
        ...prev,
        mode,
        running: false,
        targetEndMs: null,
        pausedRemainingSec: targetSec,
        stopwatchStartMs: null,
        stopwatchAccumSec: 0,
        manualMin:
          mode === 'stopwatch'
            ? prev.manualMin
            : String(mode === 'pomodoro' ? 25 : mode === 'break' ? 5 : Math.max(1, prev.customMin)),
      };
    });
  }, []);

  const updateCustomMinutes = useCallback((minutes: number) => {
    const safeMin = Math.max(1, Math.min(180, Math.round(minutes) || 30));
    setState((prev) => ({
      ...prev,
      customMin: safeMin,
      pausedRemainingSec: prev.mode === 'custom' && !prev.running ? safeMin * 60 : prev.pausedRemainingSec,
      manualMin: String(safeMin),
    }));
  }, []);

  const toggleRunning = useCallback(() => {
    const now = Date.now();
    setState((prev) => {
      if (prev.mode === 'stopwatch') {
        if (prev.running && prev.stopwatchStartMs) {
          const accum =
            prev.stopwatchAccumSec + Math.max(0, Math.floor((now - prev.stopwatchStartMs) / 1000));
          return {
            ...prev,
            running: false,
            stopwatchStartMs: null,
            stopwatchAccumSec: accum,
          };
        }
        return {
          ...prev,
          running: true,
          stopwatchStartMs: now,
        };
      }

      if (prev.running && prev.targetEndMs) {
        const rem = Math.max(0, Math.ceil((prev.targetEndMs - now) / 1000));
        return {
          ...prev,
          running: false,
          targetEndMs: null,
          pausedRemainingSec: rem,
        };
      }

      const fallbackSec =
        prev.mode === 'pomodoro' ? 25 * 60 : prev.mode === 'break' ? 5 * 60 : prev.customMin * 60;
      const startFrom = prev.pausedRemainingSec > 0 ? prev.pausedRemainingSec : fallbackSec;
      return {
        ...prev,
        running: true,
        targetEndMs: now + startFrom * 1000,
        pausedRemainingSec: startFrom,
      };
    });
  }, []);

  const resetTimer = useCallback(() => {
    switchTimerMode(state.mode);
  }, [state.mode, switchTimerMode]);

  const setSelectedSubjectId = useCallback((selectedSubjectId: string) => {
    setState((prev) => ({ ...prev, selectedSubjectId }));
  }, []);

  const setSessionTopics = useCallback((sessionTopics: string) => {
    setState((prev) => ({ ...prev, sessionTopics }));
  }, []);

  const setManualMin = useCallback((manualMin: string) => {
    setState((prev) => ({ ...prev, manualMin }));
  }, []);

  const getElapsedMinutesForSave = useCallback(() => {
    if (state.mode === 'stopwatch') {
      return Math.max(1, Math.round(secondsVal / 60) || Number(state.manualMin) || 15);
    }
    const targetSec =
      (state.mode === 'pomodoro' ? 25 : state.mode === 'break' ? 5 : Math.max(1, state.customMin)) *
      60;
    const elapsed = targetSec - secondsVal;
    return elapsed >= 60 ? Math.round(elapsed / 60) : Math.max(1, Number(state.manualMin) || 25);
  }, [secondsVal, state.customMin, state.manualMin, state.mode]);

  const formatClock = useCallback(
    (sec = secondsVal) => {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    },
    [secondsVal]
  );

  return (
    <StudyTimerContext.Provider
      value={{
        timerMode: state.mode,
        customMin: state.customMin,
        secondsVal,
        running: state.running,
        selectedSubjectId: state.selectedSubjectId,
        sessionTopics: state.sessionTopics,
        manualMin: state.manualMin,
        switchTimerMode,
        updateCustomMinutes,
        toggleRunning,
        resetTimer,
        setSelectedSubjectId,
        setSessionTopics,
        setManualMin,
        getElapsedMinutesForSave,
        formatClock,
      }}
    >
      {children}
    </StudyTimerContext.Provider>
  );
}

export function useStudyTimer(): StudyTimerContextValue {
  const ctx = useContext(StudyTimerContext);
  if (!ctx) throw new Error('useStudyTimer must be used within StudyTimerProvider');
  return ctx;
}
