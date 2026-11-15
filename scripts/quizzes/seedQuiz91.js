import { seedVocabularyQuiz } from "./seedVocabularyQuiz.js";

seedVocabularyQuiz(91).catch((error) => {
  console.error("Failed to seed Quiz 91:", error);
  process.exitCode = 1;
});
