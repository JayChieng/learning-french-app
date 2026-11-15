import { seedPastLesson } from "./seedPastLesson.js";

seedPastLesson(93).catch((error) => {
  console.error("Failed to seed lesson 93:", error);
  process.exitCode = 1;
});
