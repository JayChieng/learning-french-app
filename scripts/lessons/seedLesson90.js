import { seedPastLesson } from "./seedPastLesson.js";

seedPastLesson(90).catch((error) => {
  console.error("Failed to seed lesson 90:", error);
  process.exitCode = 1;
});
