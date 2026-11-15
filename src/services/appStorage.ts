import { readRemoteAppState, writeRemoteAppState } from "./firebase";
import type { AppState, QuizTopicResult } from "../types/app";

type PersistedUserState = {
  activities?: AppState["activities"];
  activityDates?: string[];
  weeklyActivity?: number[];
  quiz?: AppState["quiz"];
  quizResults?: Record<string, QuizTopicResult>;
  completedLessonIds?: string[];
};

// Keep writes for each account in order. Firestore requests can otherwise
// finish out of order and let an older snapshot replace newer progress.
const syncQueues = new Map<string, Promise<void>>();

// Cache keys for localStorage
const CACHE_KEYS = {
  LEARNING_CONTENT_TIMESTAMP: "app_learning_content_timestamp",
  LEARNING_CONTENT_HASH: "app_learning_content_hash",
  USER_STATE_PREFIX: "app_user_state_",
  USER_STATE_TIMESTAMP_PREFIX: "app_user_state_timestamp_",
};

// Cache TTL: 24 hours
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export async function hydrateAppState(
  userId?: string
): Promise<PersistedUserState | null> {
  if (!userId) {
    return null;
  }

  // Try to get from cache first
  const cachedState = getCachedUserState(userId);
  if (cachedState) {
    return cachedState;
  }

  // If not cached, fetch from Firestore
  const remoteState = await readRemoteAppState(userId);
  
  // Cache the result
  if (remoteState) {
    setCachedUserState(userId, remoteState);
  }
  
  return remoteState;
}

export async function syncAppState(
  state: AppState,
  userId?: string
): Promise<void> {
  if (!userId) {
    return;
  }

  const previousWrite = syncQueues.get(userId) ?? Promise.resolve();
  const nextWrite = previousWrite
    .catch(() => undefined)
    .then(() => writeRemoteAppState(userId, state));

  syncQueues.set(userId, nextWrite);

  try {
    await nextWrite;
    // Update cache after successful write
    const userState: PersistedUserState = {
      activities: state.activities,
      activityDates: state.activityDates,
      weeklyActivity: state.weeklyActivity,
      quiz: state.quiz,
      quizResults: state.quizResults,
      completedLessonIds: state.lessons
        .filter((lesson) => lesson.status === "completed")
        .map((lesson) => lesson.id),
    };
    setCachedUserState(userId, userState);
  } finally {
    if (syncQueues.get(userId) === nextWrite) {
      syncQueues.delete(userId);
    }
  }
}

export function buildBaseState(): AppState {
  return {
    auth: {
      isLoggedIn: false,
      name: "",
      email: "",
      role: "user",
    },
    lessons: [],
    lessonDetails: [],
    vocabulary: [],
    quizQuestions: [],
    quizResults: {},
    tips: [],
    resources: [],
    activities: [],
    activityDates: [],
    weeklyActivity: [0, 0, 0, 0, 0, 0, 0],
    quiz: {
      currentQuestionIndex: 0,
      answeredQuestionIds: [],
      correctAnswers: 0,
      attempts: 0,
    },
  };
}

// Helper functions for localStorage caching

function getCachedUserState(userId: string): PersistedUserState | null {
  try {
    const timestamp = localStorage.getItem(
      `${CACHE_KEYS.USER_STATE_TIMESTAMP_PREFIX}${userId}`
    );
    
    if (!timestamp) return null;
    
    const cacheTime = parseInt(timestamp, 10);
    const now = Date.now();
    
    // Check if cache has expired
    if (now - cacheTime > CACHE_TTL_MS) {
      // Clear expired cache
      localStorage.removeItem(`${CACHE_KEYS.USER_STATE_PREFIX}${userId}`);
      localStorage.removeItem(`${CACHE_KEYS.USER_STATE_TIMESTAMP_PREFIX}${userId}`);
      return null;
    }
    
    const cached = localStorage.getItem(`${CACHE_KEYS.USER_STATE_PREFIX}${userId}`);
    if (!cached) return null;
    
    return JSON.parse(cached) as PersistedUserState;
  } catch (error) {
    console.warn("Failed to retrieve cached user state:", error);
    return null;
  }
}

function setCachedUserState(userId: string, state: PersistedUserState): void {
  try {
    localStorage.setItem(
      `${CACHE_KEYS.USER_STATE_PREFIX}${userId}`,
      JSON.stringify(state)
    );
    localStorage.setItem(
      `${CACHE_KEYS.USER_STATE_TIMESTAMP_PREFIX}${userId}`,
      Date.now().toString()
    );
  } catch (error) {
    console.warn("Failed to cache user state:", error);
  }
}

export function clearUserCache(userId: string): void {
  try {
    localStorage.removeItem(`${CACHE_KEYS.USER_STATE_PREFIX}${userId}`);
    localStorage.removeItem(`${CACHE_KEYS.USER_STATE_TIMESTAMP_PREFIX}${userId}`);
  } catch (error) {
    console.warn("Failed to clear user cache:", error);
  }
}
