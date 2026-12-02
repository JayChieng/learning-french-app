import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import vm from "node:vm";
import ts from "typescript";

test("reloading learning content and quizzes reuses cached Firestore results", async () => {
  const documents = {
    lessons: [{ id: "lesson-1", title: "Lesson", category: "general", level: "A1", content: "Content", order: 1 }],
    lessonDetails: [{ id: "detail-1", lessonId: "lesson-1", summary: "Summary" }],
    vocabulary: [{ id: "word-1", lessonId: "lesson-1", french: "bonjour", english: "hello" }],
    quizzes: [{
      id: "quiz-1", title: "Quiz", description: "Description",
      questions: [{ prompt: 'What does "bonjour" mean?', options: [{ label: "hello", isCorrect: true }] }],
    }],
  };
  const reads = { lessons: 0, lessonDetails: 0, vocabulary: 0, quizzes: 0 };
  const storage = new Map();
  const context = vm.createContext({
    console,
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
  });
  const firestore = {
    getFirestore: () => ({}),
    collection: (_db, name) => ({ name }),
    doc: (_db, name, id) => ({ name, id }),
    getDocs: async ({ name }) => {
      reads[name] += documents[name].length;
      return {
        docs: documents[name].map(({ id, ...data }) => ({ id, data: () => data })),
      };
    },
    setDoc: async ({ name, id }, data) => {
      documents[name] = documents[name].filter((item) => item.id !== id);
      documents[name].push({ id, ...data });
    },
  };

  async function loadService() {
    const modules = new Map();
    const sourceModule = async (path) => {
      const source = await readFile(new URL(path, import.meta.url), "utf8");
      const code = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
      }).outputText;
      return new vm.SourceTextModule(code, {
        context,
        initializeImportMeta: (meta) => { meta.env = {}; },
      });
    };
    const service = await sourceModule("../../src/services/firebase.ts");
    const contentCache = await sourceModule("../../src/services/contentCache.ts");
    await service.link((specifier) => {
      if (specifier === "./contentCache") return contentCache;
      if (modules.has(specifier)) return modules.get(specifier);
      let exports;
      if (specifier === "firebase/app") exports = { initializeApp: () => ({}) };
      else if (specifier === "firebase/app-check") exports = { initializeAppCheck() {}, ReCaptchaV3Provider: class {} };
      else if (specifier === "firebase/auth") {
        const names = [
          "createUserWithEmailAndPassword", "deleteUser", "sendEmailVerification", "getAuth",
          "getIdTokenResult", "GoogleAuthProvider", "signInWithPopup", "onAuthStateChanged",
          "signInWithEmailAndPassword", "signOut", "updateProfile",
        ];
        exports = Object.fromEntries(names.map((name) => [name, () => ({})]));
      } else if (specifier === "firebase/firestore") {
        const names = [
          "collection", "doc", "addDoc", "arrayUnion", "deleteDoc", "deleteField",
          "getDoc", "getDocs", "getCountFromServer", "getFirestore", "onSnapshot",
          "serverTimestamp", "setDoc", "updateDoc",
        ];
        exports = Object.fromEntries(names.map((name) => [name, firestore[name] ?? (() => {})]));
      } else {
        exports = { default: "icon" };
      }
      const module = new vm.SyntheticModule(Object.keys(exports), function () {
        for (const [name, value] of Object.entries(exports)) this.setExport(name, value);
      }, { context });
      modules.set(specifier, module);
      return module;
    });
    await service.evaluate();
    return service.namespace;
  }

  const loadPage = async (service) => {
    const [lessons, details, words, quizzes] = await Promise.all([
      service.getLessonsFromFirestore(),
      service.getLessonDetailsFromFirestore(),
      service.getVocabularyFromFirestore(),
      service.getQuizzesFromFirestore(),
    ]);
    assert.equal(lessons.length, 1);
    assert.equal(details[0].vocabulary[0].french, "bonjour");
    assert.equal(words[0].french, "bonjour");
    assert.equal(quizzes[0].title, "Quiz");
    assert.equal(quizzes[0].questions[0].answerSpeechSegments[0].text, "bonjour");
  };

  const first = await loadService();
  await loadPage(first);
  assert.deepEqual(reads, { lessons: 1, lessonDetails: 1, vocabulary: 1, quizzes: 1 });
  for (let reload = 0; reload < 3; reload += 1) {
    await loadPage(await loadService());
  }
  assert.deepEqual(reads, { lessons: 1, lessonDetails: 1, vocabulary: 1, quizzes: 1 });

  await first.saveAdminContentDocument("vocabulary", "word-1", {
    lessonId: "lesson-1", french: "salut", english: "hi",
  }, false);
  assert.equal((await first.getVocabularyFromFirestore())[0].french, "salut");
  await first.getQuizzesFromFirestore();
  assert.deepEqual(reads, { lessons: 1, lessonDetails: 2, vocabulary: 2, quizzes: 2 });
});
