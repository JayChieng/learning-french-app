import { seedPastLesson } from "./seedPastLesson.js";

seedPastLesson(86).catch((error) => {
  console.error("Failed to seed lesson 86:", error);
  process.exitCode = 1;
});
