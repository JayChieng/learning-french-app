import { seedPastLesson } from "./seedPastLesson.js";

seedPastLesson(79).catch((error) => {
  console.error("Failed to seed lesson 79:", error);
  process.exitCode = 1;
});
