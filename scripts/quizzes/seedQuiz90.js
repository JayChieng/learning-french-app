import { seedVocabularyQuiz } from "./seedVocabularyQuiz.js";

seedVocabularyQuiz(90).catch((error) => {
  console.error("Failed to seed Quiz 90:", error);
  process.exitCode = 1;
});
