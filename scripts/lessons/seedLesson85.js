import { seedPastLesson } from "./seedPastLesson.js";

seedPastLesson(85).catch((error) => {
  console.error("Failed to seed lesson 85:", error);
  process.exitCode = 1;
});
