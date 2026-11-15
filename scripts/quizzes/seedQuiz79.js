import { seedVocabularyQuiz } from "./seedVocabularyQuiz.js";

seedVocabularyQuiz(79).catch((error) => {
  console.error("Failed to seed Quiz 79:", error);
  process.exitCode = 1;
});
