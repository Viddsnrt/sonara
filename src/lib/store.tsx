import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import type { AppState, Assessment, BreathLog, CheckIn, Lifeline, Plan, Profile, Task } from './types';
import { emptyState, loadState, saveBackup, saveState, takeBackup } from './storage';
import { buildDemoState } from './demo';
import { hasAnyData } from './scoring';
import { todayKey } from './date';

type Action =
  | { type: 'profile'; patch: Partial<Profile> }
  | { type: 'assessment/add'; assessment: Assessment }
  | { type: 'checkin/save'; checkin: CheckIn }
  | { type: 'task/add'; task: Task }
  | { type: 'task/toggle'; id: string }
  | { type: 'task/remove'; id: string }
  | { type: 'plan/set'; plan: Plan }
  | { type: 'plan/toggle'; id: string }
  | { type: 'breath/log'; log: BreathLog }
  | { type: 'lifeline/save'; lifeline: Lifeline | null }
  | { type: 'replace'; state: AppState }
  | { type: 'reset' };

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'profile':
      return { ...state, profile: { ...state.profile, ...action.patch } };
    case 'assessment/add':
      return { ...state, assessments: [...state.assessments, action.assessment] };
    case 'checkin/save': {
      const rest = state.checkins.filter((c) => c.date !== action.checkin.date);
      const checkins = [...rest, action.checkin].sort((a, b) => (a.date < b.date ? -1 : 1));
      return { ...state, checkins };
    }
    case 'task/add':
      return { ...state, tasks: [...state.tasks, action.task] };
    case 'task/toggle':
      return { ...state, tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t)) };
    case 'task/remove':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) };
    case 'plan/set':
      return { ...state, plan: action.plan };
    case 'plan/toggle':
      if (!state.plan) return state;
      return {
        ...state,
        plan: { ...state.plan, actions: state.plan.actions.map((a) => (a.id === action.id ? { ...a, done: !a.done } : a)) },
      };
    case 'breath/log':
      return { ...state, breaths: [...state.breaths, action.log].slice(-1000) };
    case 'lifeline/save':
      return { ...state, lifeline: action.lifeline };
    case 'replace':
      return action.state;
    case 'reset':
      return emptyState();
    default:
      return state;
  }
}

interface Toast {
  id: number;
  text: string;
}

interface StoreValue {
  state: AppState;
  dispatch: (a: Action) => void;
  today: string;
  toasts: Toast[];
  toast: (text: string) => void;
  storageOk: boolean;
  loadDemo: () => void;
  exitDemo: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [storageOk, setStorageOk] = useState(true);
  const [today, setToday] = useState(todayKey);
  const toastId = useRef(0);

  useEffect(() => {
    setStorageOk(saveState(state));
  }, [state]);

  // Tanggal ikut berganti bila aplikasi dibiarkan terbuka melewati tengah malam.
  useEffect(() => {
    const id = window.setInterval(() => setToday(todayKey()), 60_000);
    const onFocus = () => setToday(todayKey());
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const toast = useCallback((text: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, text }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const loadDemo = useCallback(() => {
    // Pelampung pribadi ikut dicek: pengguna bisa saja mengisinya sebelum pernah pindai atau check-in.
    if (!state.demo && (hasAnyData(state) || state.lifeline)) saveBackup(state);
    dispatch({ type: 'replace', state: buildDemoState(todayKey()) });
  }, [state]);

  const exitDemo = useCallback(() => {
    const backup = takeBackup();
    dispatch({ type: 'replace', state: backup ?? emptyState() });
  }, []);

  const value = useMemo(
    () => ({ state, dispatch, today, toasts, toast, storageOk, loadDemo, exitDemo }),
    [state, today, toasts, toast, storageOk, loadDemo, exitDemo],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore harus dipakai di dalam StoreProvider');
  return ctx;
}
