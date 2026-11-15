import { seedVocabularyQuiz } from "./seedVocabularyQuiz.js";

seedVocabularyQuiz(92).catch((error) => {
  console.error("Failed to seed Quiz 92:", error);
  process.exitCode = 1;
});
