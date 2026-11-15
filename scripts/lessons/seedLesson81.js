import { seedPastLesson } from "./seedPastLesson.js";

seedPastLesson(81).catch((error) => {
  console.error("Failed to seed lesson 81:", error);
  process.exitCode = 1;
});
