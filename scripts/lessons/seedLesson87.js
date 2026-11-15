import { seedPastLesson } from "./seedPastLesson.js";

seedPastLesson(87).catch((error) => {
  console.error("Failed to seed lesson 87:", error);
  process.exitCode = 1;
});
