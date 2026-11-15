import { seedPastLesson } from "./seedPastLesson.js";

seedPastLesson(84).catch((error) => {
  console.error("Failed to seed lesson 84:", error);
  process.exitCode = 1;
});
