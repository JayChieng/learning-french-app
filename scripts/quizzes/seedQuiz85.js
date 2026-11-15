import { seedVocabularyQuiz } from "./seedVocabularyQuiz.js";

seedVocabularyQuiz(85).catch((error) => {
  console.error("Failed to seed Quiz 85:", error);
  process.exitCode = 1;
});
