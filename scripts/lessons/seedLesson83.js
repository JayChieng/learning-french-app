import { seedPastLesson } from "./seedPastLesson.js";

seedPastLesson(83).catch((error) => {
  console.error("Failed to seed lesson 83:", error);
  process.exitCode = 1;
});
