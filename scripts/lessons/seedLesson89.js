import { seedPastLesson } from "./seedPastLesson.js";

seedPastLesson(89).catch((error) => {
  console.error("Failed to seed lesson 89:", error);
  process.exitCode = 1;
});
