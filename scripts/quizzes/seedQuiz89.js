import { seedVocabularyQuiz } from "./seedVocabularyQuiz.js";

seedVocabularyQuiz(89).catch((error) => {
  console.error("Failed to seed Quiz 89:", error);
  process.exitCode = 1;
});
