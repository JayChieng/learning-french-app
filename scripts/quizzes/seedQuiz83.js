import { seedVocabularyQuiz } from "./seedVocabularyQuiz.js";

seedVocabularyQuiz(83).catch((error) => {
  console.error("Failed to seed Quiz 83:", error);
  process.exitCode = 1;
});
