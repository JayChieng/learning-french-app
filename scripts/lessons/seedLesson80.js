import { seedPastLesson } from "./seedPastLesson.js";

seedPastLesson(80).catch((error) => {
  console.error("Failed to seed lesson 80:", error);
  process.exitCode = 1;
});
