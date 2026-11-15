import { seedPastLesson } from "./seedPastLesson.js";

seedPastLesson(91).catch((error) => {
  console.error("Failed to seed lesson 91:", error);
  process.exitCode = 1;
});
