import { seedPastLesson } from "./seedPastLesson.js";

seedPastLesson(82).catch((error) => {
  console.error("Failed to seed lesson 82:", error);
  process.exitCode = 1;
});
