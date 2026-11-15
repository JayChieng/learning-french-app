import { seedVocabularyQuiz } from "./seedVocabularyQuiz.js";

seedVocabularyQuiz(80).catch((error) => {
  console.error("Failed to seed Quiz 80:", error);
  process.exitCode = 1;
});
