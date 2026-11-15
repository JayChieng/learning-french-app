import { seedVocabularyQuiz } from "./seedVocabularyQuiz.js";

seedVocabularyQuiz(82).catch((error) => {
  console.error("Failed to seed Quiz 82:", error);
  process.exitCode = 1;
});
