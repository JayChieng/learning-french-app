#!/usr/bin/env node

/**
 * Batch seed all quizzes with automatic retry and exponential backoff.
 * Useful when Firebase quota limits are hit.
 * 
 * Usage: node scripts/quizzes/seedAllQuizzesWithRetry.js [startQuiz] [endQuiz]
 * Examples:
 *   node scripts/quizzes/seedAllQuizzesWithRetry.js         # Seed quizzes 1-93
 *   node scripts/quizzes/seedAllQuizzesWithRetry.js 88 93   # Seed quizzes 88-93
 */

import { exec } from "node:child_process";
import { promisify } from "node:util";

const execAsync = promisify(exec);

const startQuiz = parseInt(process.argv[2] || "1", 10);
const endQuiz = parseInt(process.argv[3] || "93", 10);

const INITIAL_DELAY = 5000; // 5 seconds
const MAX_DELAY = 300000; // 5 minutes
const MAX_RETRIES = 10;

async function seedQuizWithRetry(quizNumber, attempt = 0) {
  const scriptName = `seedQuiz${quizNumber}.js`;
  const npmScript = `seed:quiz${quizNumber}`;
  
  try {
    console.log(`[${new Date().toISOString()}] Seeding Quiz ${quizNumber}...`);
    await execAsync(`npm run ${npmScript}`, {
      cwd: ".",
      maxBuffer: 10 * 1024 * 1024,
    });
    console.log(`✓ Quiz ${quizNumber} seeded successfully`);
    return true;
  } catch (error) {
    if (error.message.includes("Quota exceeded") || error.message.includes("RESOURCE_EXHAUSTED")) {
      if (attempt < MAX_RETRIES) {
        const delay = Math.min(INITIAL_DELAY * Math.pow(2, attempt), MAX_DELAY);
        const delaySeconds = Math.ceil(delay / 1000);
        console.log(
          `⏳ Quiz ${quizNumber} quota exceeded. Retrying in ${delaySeconds}s (attempt ${attempt + 1}/${MAX_RETRIES})...`
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
        return seedQuizWithRetry(quizNumber, attempt + 1);
      } else {
        console.error(`✗ Quiz ${quizNumber} failed after ${MAX_RETRIES} retries: Quota exceeded`);
        return false;
      }
    } else {
      console.error(`✗ Quiz ${quizNumber} failed: ${error.message}`);
      return false;
    }
  }
}

async function main() {
  console.log(`Starting batch seed for quizzes ${startQuiz}-${endQuiz}...`);
  console.log(`Initial retry delay: ${INITIAL_DELAY}ms, Max delay: ${MAX_DELAY}ms, Max retries: ${MAX_RETRIES}\n`);

  const results = [];
  for (let i = startQuiz; i <= endQuiz; i++) {
    const success = await seedQuizWithRetry(i);
    results.push({ quizNumber: i, success });
    
    if (success) {
      await new Promise((resolve) => setTimeout(resolve, 1000)); // Brief pause between successful seeds
    }
  }

  console.log("\n=== Summary ===");
  const successful = results.filter((r) => r.success).length;
  const failed = results.filter((r) => !r.success).length;
  console.log(`Successful: ${successful}/${results.length}`);
  console.log(`Failed: ${failed}/${results.length}`);
  
  if (failed > 0) {
    console.log("\nFailed quizzes:");
    results.filter((r) => !r.success).forEach((r) => {
      console.log(`  - Quiz ${r.quizNumber}`);
    });
  }

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
