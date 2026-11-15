import { seedPastLesson } from "./seedPastLesson.js";

seedPastLesson(92).catch((error) => {
  console.error("Failed to seed lesson 92:", error);
  process.exitCode = 1;
});
