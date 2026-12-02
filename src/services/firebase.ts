import { initializeApp, type FirebaseOptions } from "firebase/app";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import {
  createUserWithEmailAndPassword,
  deleteUser,
  sendEmailVerification,
  getAuth,
  getIdTokenResult,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  collection,
  doc,
  addDoc,
  arrayUnion,
  deleteDoc,
  deleteField,
  getDoc,
  getDocs,
  getCountFromServer,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import lessonIcon from "../assets/icons/icons8-lesson-64.png";
import breadIcon from "../assets/icons/icons8-bread-100.png";
import milkIcon from "../assets/icons/icons8-milk-100.png";
import noteIcon from "../assets/icons/icons8-note-48.png";
import progressIcon from "../assets/icons/icons8-progress-100.png";
import volumeIcon from "../assets/icons/icons8-volume-48.png";
import wordReferenceIcon from "../assets/icons/icons8-wordreference-100.png";
import type {
  ActivityEntry,
  AdminContentCollection,
  AdminContentDocument,
  AdminUserProfile,
  AppState,
  Lesson,
  LessonDetail,
  QuizTopicResult,
  UserRole,
  UserMessage,
  VocabularyWord,
} from "../types/app";
import type { QuizTopic } from "../types/app";
import { createContentCache } from "./contentCache";

const firebaseConfig: FirebaseOptions = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? "AIzaSyCCDK7Zog2HDrKvyKaZN_iddEV_H6IYzP4",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? "french-learning-web-app.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? "french-learning-web-app",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? "french-learning-web-app.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "873283468152",
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? "1:873283468152:web:8c5593998ef3c8b954e68d",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const firestore = getFirestore(app);

if (typeof window !== "undefined" && import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY) {
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY),
    isTokenAutoRefreshEnabled: true,
  });
}

type PersistedUserState = {
  activities?: ActivityEntry[];
  activityDates?: string[];
  weeklyActivity?: number[];
  quiz?: AppState["quiz"];
  quizResults?: Record<string, QuizTopicResult>;
  completedLessonIds?: string[];
};

export async function getUserRole(user?: User | null): Promise<UserRole> {
  if (!user) {
    return "user";
  }

  try {
    const tokenResult = await getIdTokenResult(user);
    const role = tokenResult.claims.role;

    if (role === "super_admin") {
      return "super_admin";
    }

    if (role === "admin" || tokenResult.claims.admin === true) {
      return "admin";
    }

    return "user";
  } catch {
    return "user";
  }
}

export async function firebaseRegister(
  name: string,
  email: string,
  password: string
) {
  const result = await createUserWithEmailAndPassword(auth, email, password);

  // Firebase rejects the send if the address is invalid/unreachable; roll back the account then.
  try {
    await updateProfile(result.user, { displayName: name });
    await sendEmailVerification(result.user);
  } catch (error) {
    await deleteUser(result.user).catch(() => undefined);
    throw error;
  }

  // The Firestore profile is created on first verified sign-in.
  await signOut(auth);
  return result.user;
}

export async function requiresEmailVerification(user: User) {
  const isUnverifiedPasswordUser =
    !user.emailVerified &&
    user.providerData.length > 0 &&
    user.providerData.every((provider) => provider.providerId === "password");

  if (!isUnverifiedPasswordUser) {
    return false;
  }

  // Accounts that already have a profile predate verification and are grandfathered in.
  const profile = await getDoc(doc(firestore, "users", user.uid));
  return !profile.exists();
}

export async function firebaseSignIn(email: string, password: string) {
  const result = await signInWithEmailAndPassword(auth, email, password);

  if (await requiresEmailVerification(result.user)) {
    try {
      await sendEmailVerification(result.user);
    } catch {
      // Rate-limited resend is non-fatal.
    }
    await signOut(auth);
    throw new Error("Email not verified. We sent a verification link to your inbox; please verify, then log in.");
  }

  await ensureUserProfile({
    uid: result.user.uid,
    displayName: result.user.displayName,
    email: result.user.email,
  });

  if (await isAccountAccessBlocked(result.user.uid)) {
    await firebaseSignOut();
    throw new Error("This account is blocked from using the app. Contact an administrator.");
  }

  return result.user;
}

export async function firebaseGoogleSignIn() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });

  const result = await signInWithPopup(auth, provider);

  await ensureUserProfile({
    uid: result.user.uid,
    displayName: result.user.displayName,
    email: result.user.email,
  });

  if (await isAccountAccessBlocked(result.user.uid)) {
    await firebaseSignOut();
    throw new Error("This account is blocked from using the app. Contact an administrator.");
  }

  return result.user;
}

export async function firebaseSignOut() {
  await signOut(auth);
}

export function subscribeToAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function isAccountAccessBlocked(uid: string) {
  const snapshot = await getDoc(doc(firestore, "users", uid));
  return snapshot.exists() && snapshot.data().disabled === true;
}

export function subscribeToAccountAccess(
  uid: string,
  onBlocked: (blocked: boolean) => void,
  onError: (error: Error) => void
) {
  return onSnapshot(
    doc(firestore, "users", uid),
    (snapshot) => onBlocked(snapshot.exists() && snapshot.data().disabled === true),
    onError
  );
}

export async function readRemoteAppState(
  userId: string
): Promise<PersistedUserState | null> {
  const snapshot = await getDoc(doc(firestore, "users", userId));
  return snapshot.exists() ? (snapshot.data() as PersistedUserState) : null;
}

export async function writeRemoteAppState(
  userId: string,
  progress: AppState
): Promise<void> {
  const userRef = doc(firestore, "users", userId);
  const completedLessonIds = progress.lessons
    .filter((lesson) => lesson.status === "completed")
    .map((lesson) => lesson.id);
  const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
    const count = progress.weeklyActivity[index];
    return Number.isInteger(count) ? Math.max(0, Math.min(100, count)) : 0;
  });
  const quiz = {
    currentQuestionIndex: Math.max(
      0,
      Math.floor(progress.quiz.currentQuestionIndex) || 0
    ),
    answeredQuestionIds: progress.quiz.answeredQuestionIds
      .filter((questionId) => typeof questionId === "string")
      .slice(0, 200),
    correctAnswers: Math.max(0, Math.floor(progress.quiz.correctAnswers) || 0),
    attempts: Math.max(0, Math.floor(progress.quiz.attempts) || 0),
  };
  const quizResultUpdates = Object.fromEntries(
    Object.entries(progress.quizResults)
      .filter(([quizId]) => /^[A-Za-z0-9_-]+$/.test(quizId))
      .map(([quizId, result]) => [`quizResults.${quizId}`, result])
  );
  await updateDoc(userRef, {
    activities: progress.activities
      .filter(
        (activity) =>
          typeof activity.id === "string" &&
          typeof activity.date === "string" &&
          typeof activity.message === "string"
      )
      .slice(0, 10),
    activityDates: progress.activityDates
      .filter(
        (date) => typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
      )
      .slice(0, 366),
    weeklyActivity,
    quiz,
    completedLessonIds: arrayUnion(
      ...completedLessonIds.filter((id) => typeof id === "string")
    ),
    ...quizResultUpdates,
  });
}

// Seed helper removed for production usage. Use Firestore console or admin scripts to populate initial data.

export async function ensureUserProfile(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
}) {
  const userRef = doc(firestore, "users", user.uid);
  const snapshot = await getDoc(userRef);

  if (snapshot.exists()) {
    return;
  }

  await setDoc(
    userRef,
    {
      name: user.displayName ?? "User",
      email: user.email ?? "",
      createdAt: serverTimestamp(),
      role: "user",
      activities: [],
      activityDates: [],
      weeklyActivity: [0, 0, 0, 0, 0, 0, 0],
      quiz: {
        currentQuestionIndex: 0,
        answeredQuestionIds: [],
        correctAnswers: 0,
        attempts: 0,
      },
      quizResults: {},
      completedLessonIds: [],
    },
    { merge: true }
  );
}

export async function getAdminDashboardStats() {
  const [lessonsSnapshot, lessonDetailsSnapshot, vocabularySnapshot, quizzesSnapshot, usersSnapshot] = await Promise.all([
    getCountFromServer(collection(firestore, "lessons")),
    getCountFromServer(collection(firestore, "lessonDetails")),
    getCountFromServer(collection(firestore, "vocabulary")),
    getCountFromServer(collection(firestore, "quizzes")),
    getCountFromServer(collection(firestore, "users")),
  ]);

  return {
    lessons: lessonsSnapshot.data().count,
    lessonDetails: lessonDetailsSnapshot.data().count,
    vocabulary: vocabularySnapshot.data().count,
    quizzes: quizzesSnapshot.data().count,
    users: usersSnapshot.data().count,
  };
}

export async function getAdminUsers(): Promise<AdminUserProfile[]> {
  const snapshot = await getDocs(collection(firestore, "users"));
  return snapshot.docs
    .map((userSnapshot) => {
      const data = userSnapshot.data();
      return {
        id: userSnapshot.id,
        name: typeof data.name === "string" ? data.name : "User",
        email: typeof data.email === "string" ? data.email : "",
        role: data.role === "admin" || data.role === "super_admin" ? data.role : "user",
        disabled: data.disabled === true,
        createdAt: data.createdAt,
        activities: Array.isArray(data.activities) ? data.activities : [],
        weeklyActivity: Array.isArray(data.weeklyActivity) ? data.weeklyActivity : [],
        quizResults:
          data.quizResults && typeof data.quizResults === "object" ? data.quizResults : {},
        completedLessonIds: Array.isArray(data.completedLessonIds) ? data.completedLessonIds : [],
      };
    })
    .sort((first, second) => first.name.localeCompare(second.name));
}

export async function getAdminContentDocuments(
  collectionName: AdminContentCollection
): Promise<AdminContentDocument[]> {
  const snapshot = await getDocs(collection(firestore, collectionName));
  return snapshot.docs.map((documentSnapshot) => ({
    id: documentSnapshot.id,
    data: documentSnapshot.data(),
  }));
}

export async function saveAdminContentDocument(
  collectionName: AdminContentCollection,
  id: string,
  data: Record<string, unknown>,
  isNew: boolean
) {
  if (!id.trim()) {
    throw new Error("A document ID is required.");
  }

  const documentRef = doc(firestore, collectionName, id.trim());
  if (isNew && (await getDoc(documentRef)).exists()) {
    throw new Error(`A ${collectionName} document with ID "${id}" already exists.`);
  }

  await setDoc(documentRef, data);
  clearContentCacheForCollection(collectionName);
}

export async function deleteAdminContentDocument(
  collectionName: AdminContentCollection,
  id: string
) {
  await deleteDoc(doc(firestore, collectionName, id));
  clearContentCacheForCollection(collectionName);
}

export async function setAdminAccountAppAccess(uid: string, blocked: boolean) {
  await updateDoc(doc(firestore, "users", uid), {
    disabled: blocked,
    disabledAt: blocked ? serverTimestamp() : deleteField(),
  });
}

export async function sendAdminMessage(uid: string, body: string) {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error("You must be signed in to send a message.");
  }

  await addDoc(collection(firestore, "users", uid, "messages"), {
    body: body.trim(),
    senderId: currentUser.uid,
    senderName: (currentUser.displayName ?? currentUser.email ?? "Admin").slice(0, 120),
    createdAt: serverTimestamp(),
    isRead: false,
  });
}

export async function getCurrentUserId() {
  return auth.currentUser?.uid ?? null;
}

export async function getUserMessages(uid: string): Promise<UserMessage[]> {
  const snapshot = await getDocs(collection(firestore, "users", uid, "messages"));
  return snapshot.docs
    .map((messageSnapshot) => {
      const data = messageSnapshot.data();
      return {
        id: messageSnapshot.id,
        body: typeof data.body === "string" ? data.body : "",
        senderName: typeof data.senderName === "string" ? data.senderName : "Admin",
        createdAt: data.createdAt,
        isRead: data.isRead === true,
      };
    })
    .sort((first, second) => getMessageTime(second.createdAt) - getMessageTime(first.createdAt));
}

export async function markUserMessageRead(uid: string, messageId: string) {
  await updateDoc(doc(firestore, "users", uid, "messages", messageId), { isRead: true });
}

function getMessageTime(value: unknown) {
  if (value && typeof value === "object" && "toMillis" in value) {
    const toMillis = value.toMillis;
    if (typeof toMillis === "function") return toMillis.call(value) as number;
  }
  return 0;
}

type LessonDocument = {
  id: string;
  title: string;
  category: string;
  level: string;
  content: string;
  order?: number;
};

const CONTENT_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const lessonsCache = createContentCache<LessonDocument[]>(
  "app_lessons_cache",
  "app_lessons_cache_timestamp",
  CONTENT_CACHE_TTL_MS,
  (value): value is LessonDocument[] => Array.isArray(value)
);

export async function getLessonsFromFirestore(
  completedLessonIds: string[] = [],
  userRole: UserRole = "user"
): Promise<Lesson[]> {
  const lessonDocuments = await lessonsCache.get(async () => {
    const snapshot = await getDocs(collection(firestore, "lessons"));
    return snapshot.docs.map((docSnapshot, index) => {
      const data = docSnapshot.data() as {
        title: string;
        category: string;
        level: string;
        content: string;
        order?: number;
      };

      return {
        id: docSnapshot.id,
        title: data.title,
        category: data.category,
        level: data.level,
        content: data.content,
        order: data.order ?? index + 1,
      };
    });
  });

  return buildLessons(lessonDocuments, completedLessonIds, userRole);
}

type LearningContent = {
  lessonDetails: LessonDetail[];
  vocabulary: VocabularyWord[];
};

const learningContentCache = createContentCache<LearningContent>(
  "app_learning_content",
  "app_learning_content_timestamp",
  CONTENT_CACHE_TTL_MS,
  (value): value is LearningContent =>
    typeof value === "object" && value !== null &&
    "lessonDetails" in value && Array.isArray(value.lessonDetails) &&
    "vocabulary" in value && Array.isArray(value.vocabulary)
);

const quizzesCache = createContentCache<QuizTopic[]>(
  "app_quizzes_cache",
  "app_quizzes_cache_timestamp",
  CONTENT_CACHE_TTL_MS,
  (value): value is QuizTopic[] => Array.isArray(value)
);

function clearContentCacheForCollection(collectionName: AdminContentCollection) {
  if (collectionName === "lessons") lessonsCache.clear();
  if (collectionName === "lessonDetails" || collectionName === "vocabulary") {
    learningContentCache.clear();
  }
  if (collectionName === "quizzes" || collectionName === "vocabulary") {
    quizzesCache.clear();
  }
}

export async function getLearningContentFromFirestore(): Promise<LearningContent> {
  return learningContentCache.get(fetchLearningContentFromFirestore);
}

export async function getLessonDetailsFromFirestore(): Promise<LessonDetail[]> {
  return (await getLearningContentFromFirestore()).lessonDetails;
}

export async function getVocabularyFromFirestore(): Promise<VocabularyWord[]> {
  return (await getLearningContentFromFirestore()).vocabulary;
}

async function fetchLearningContentFromFirestore(): Promise<LearningContent> {
  const [detailSnapshot, vocabularySnapshot] = await Promise.all([
    getDocs(collection(firestore, "lessonDetails")),
    getDocs(collection(firestore, "vocabulary")),
  ]);

  const vocabulary = buildVocabularyWords(
    vocabularySnapshot.docs.map((docSnapshot) => {
      const data = docSnapshot.data() as {
        french: string;
        pronunciationText?: string;
        english: string;
        ipa?: string;
        category?: string;
        lessonId: string;
        example?: string;
        icon?: string;
        order?: number;
        imageUrl?: string;
        imageColor?: string;
        imageAttribution?: string;
        imageSourceUrl?: string;
      };

      return {
        id: docSnapshot.id,
        lessonId: data.lessonId,
        french: data.french,
        pronunciationText: data.pronunciationText,
        english: data.english,
        category: data.category ?? "general",
        example: data.example,
        icon: data.icon,
        order: data.order,
        ipa: data.ipa,
        imageUrl: data.imageUrl,
        imageColor: data.imageColor,
        imageAttribution: data.imageAttribution,
        imageSourceUrl: data.imageSourceUrl,
      };
    })
  );

  const lessonDetails = buildLessonDetails(
    detailSnapshot.docs.map((docSnapshot) => {
      const data = docSnapshot.data() as Omit<LessonDetail, "vocabulary">;

      return {
        lessonId: data.lessonId,
        summary: data.summary,
        dialogues: data.dialogues ?? [],
        explanations: data.explanations ?? [],
      };
    }),
    vocabulary
  );

  return { lessonDetails, vocabulary };
}

export async function getQuizzesFromFirestore(): Promise<QuizTopic[]> {
  return quizzesCache.get(fetchQuizzesFromFirestore);
}

async function fetchQuizzesFromFirestore(): Promise<QuizTopic[]> {
  const [snapshot, vocabulary] = await Promise.all([
    getDocs(collection(firestore, "quizzes")),
    getVocabularyFromFirestore(),
  ]);
  const normalizeTerm = (value: string) =>
    value
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLocaleLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();

  const quizzes = snapshot.docs.map((docSnapshot) => {
    const data = docSnapshot.data() as {
      title: string;
      description: string;
      questions: QuizTopic["questions"];
      conversation?: QuizTopic["conversation"];
    };
    const questions = (data.questions ?? []).map((question) => {
      if (question.answerSpeechSegments?.length) return question;

      const correctOption = question.options.find((option) => option.isCorrect);
      const correctAnswer = correctOption?.label;
      const normalizedCorrectAnswer = correctAnswer ? normalizeTerm(correctAnswer) : "";
      const completedFrenchDialogue = correctAnswer
        ? question.dialogue
            ?.filter((line) => line.blank)
            .map((line) => `${line.text}${correctAnswer}${line.suffix ?? ""}`.trim())
            .find(Boolean)
        : undefined;
      const matchingFrenchAnswer = vocabulary.find(
        (word) => normalizeTerm(word.french) === normalizedCorrectAnswer
      )?.french ?? (correctOption?.translation ? correctAnswer : undefined);
      const frenchPromptSegment = question.speechSegments?.find(
        (segment) => segment.lang === "fr-FR"
      )?.text;
      const promptFrenchTerm = question.promptFrenchTerm;
      const quotedTerm = question.prompt.match(/^What does\s+["'](.+?)["']\s+mean\?$/i)?.[1];
      const frenchPromptTerm = [promptFrenchTerm, quotedTerm, frenchPromptSegment].find(
        (term) =>
          term &&
          vocabulary.some((word) => normalizeTerm(word.french) === normalizeTerm(term))
      );
      const frenchTerm =
        completedFrenchDialogue ??
        matchingFrenchAnswer ??
        (frenchPromptTerm
          ? vocabulary.find(
              (word) => normalizeTerm(word.french) === normalizeTerm(frenchPromptTerm)
            )?.french ?? frenchPromptTerm
          : undefined);

      return frenchTerm
        ? {
            ...question,
            answerSpeechSegments: [{ text: frenchTerm, lang: "fr-FR" as const }],
          }
        : question;
    });

    return {
      id: docSnapshot.id,
      title: data.title,
      description: data.description,
      questions,
      ...(data.conversation ? { conversation: data.conversation } : {}),
    } satisfies QuizTopic;
  });

  return quizzes.sort((first, second) => {
    const firstNumber = Number(
      first.id.match(/^quiz-(\d+(?:\.\d+)?)$/i)?.[1] ?? Number.MAX_SAFE_INTEGER
    );
    const secondNumber = Number(
      second.id.match(/^quiz-(\d+(?:\.\d+)?)$/i)?.[1] ?? Number.MAX_SAFE_INTEGER
    );

    return firstNumber - secondNumber || first.title.localeCompare(second.title);
  });
}

function getVocabularyIcon(category: string) {
  const normalized = category.toLowerCase();

  if (normalized.includes("food")) {
    return breadIcon;
  }

  if (normalized.includes("drink")) {
    return milkIcon;
  }

  if (normalized.includes("classroom")) {
    return noteIcon;
  }

  if (normalized.includes("color")) {
    return progressIcon;
  }

  if (normalized.includes("greeting") || normalized.includes("conversation")) {
    return volumeIcon;
  }

  if (normalized.includes("time")) {
    return lessonIcon;
  }

  return wordReferenceIcon;
}

function buildVocabularyExample(french: string, english: string) {
  return `${french} means ${english}.`;
}

function buildLessons(
  sourceLessons: Array<{
    id: string;
    title: string;
    category: string;
    content: string;
    order?: number;
  }>,
  completedLessonIds: string[] = [],
  userRole: UserRole = "user"
): Lesson[] {
  const completedSet = new Set(completedLessonIds);
  const isAdmin = userRole === "admin" || userRole === "super_admin";

  const rawLessons = sourceLessons
    .map((lesson) => {
      const isCompleted = completedSet.has(lesson.id);

      const order = lesson.order ?? 1;

      return {
        id: lesson.id,
        unit: order,
        title: lesson.title,
        topic: lesson.category,
        description: lesson.content,
        totalSteps: 10,
        completedSteps: isCompleted ? 10 : 0,
        estimatedMinutes: 12 + order,
        status: isCompleted ? "completed" : "locked",
      };
    })
    .sort((a, b) => a.unit - b.unit);

  return rawLessons.map((lesson, index, array) => {
    const previousLesson = array[index - 1];
    const isUnlocked =
      isAdmin ||
      index === 0 ||
      Boolean(previousLesson && (previousLesson.status === "completed" || completedSet.has(previousLesson.id)));

    return {
      ...lesson,
      unit: lesson.unit ?? index + 1,
      status: lesson.status === "completed" ? "completed" : isUnlocked ? "in-progress" : "locked",
    };
  });
}

function buildVocabularyWords(
  sourceWords: Array<{
    id: string;
    lessonId: string;
    french: string;
    pronunciationText?: string;
    english: string;
    ipa?: string;
    category?: string;
    example?: string;
    icon?: string;
    order?: number;
    imageUrl?: string;
    imageColor?: string;
    imageAttribution?: string;
    imageSourceUrl?: string;
  }>
): VocabularyWord[] {
  return sourceWords
    .map((word, index) => ({
      id: word.id,
      lessonId: word.lessonId,
      french: word.french,
      pronunciationText: word.pronunciationText?.trim() || undefined,
      ipa: word.ipa?.trim() || undefined,
      english: word.english,
      category: word.category ?? "general",
      example: word.example?.trim() || buildVocabularyExample(word.french, word.english),
      icon: word.icon?.trim() || getVocabularyIcon(word.category ?? "general"),
      order: typeof word.order === "number" ? word.order : index + 1,
      imageUrl: word.imageUrl?.trim() || undefined,
      imageColor: word.imageColor?.trim() || undefined,
      imageAttribution: word.imageAttribution?.trim() || undefined,
      imageSourceUrl: word.imageSourceUrl?.trim() || undefined,
    }))
    .sort((a, b) => a.order - b.order);
}

function buildLessonDetails(
  sourceDetails: Array<Omit<LessonDetail, "vocabulary">>,
  vocabulary: VocabularyWord[]
): LessonDetail[] {
  const vocabularyByLessonId = vocabulary.reduce<Record<string, VocabularyWord[]>>(
    (accumulator, word) => {
      if (!accumulator[word.lessonId]) {
        accumulator[word.lessonId] = [];
      }

      accumulator[word.lessonId].push(word);
      return accumulator;
    },
    {}
  );

  return sourceDetails.map((detail) => ({
    lessonId: detail.lessonId,
    summary: detail.summary,
    dialogues: detail.dialogues ?? [],
    explanations: detail.explanations ?? [],
    vocabulary: vocabularyByLessonId[detail.lessonId] ?? [],
  }));
}
