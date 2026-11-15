import { seedVocabularyQuiz } from "./seedVocabularyQuiz.js";

seedVocabularyQuiz(81).catch((error) => {
  console.error("Failed to seed Quiz 81:", error);
  process.exitCode = 1;
});
