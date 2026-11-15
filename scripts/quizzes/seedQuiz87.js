import { seedVocabularyQuiz } from "./seedVocabularyQuiz.js";

seedVocabularyQuiz(87).catch((error) => {
  console.error("Failed to seed Quiz 87:", error);
  process.exitCode = 1;
});
