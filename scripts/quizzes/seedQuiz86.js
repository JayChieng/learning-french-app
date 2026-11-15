import { seedVocabularyQuiz } from "./seedVocabularyQuiz.js";

seedVocabularyQuiz(86).catch((error) => {
  console.error("Failed to seed Quiz 86:", error);
  process.exitCode = 1;
});
