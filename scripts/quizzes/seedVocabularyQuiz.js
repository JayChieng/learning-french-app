import { pastLessons } from "../lessons/pastLessonData.js";
import { seedCustomQuiz } from "./seedQuizHelper.js";

export async function seedVocabularyQuiz(lessonNumber) {
  const lesson = pastLessons[lessonNumber];
  if (!lesson) {
    throw new Error(`No lesson data found for quiz ${lessonNumber}.`);
  }

  const questions = lesson.words.map((word, index) => {
    const frenchToEnglish = index % 2 === 0;
    const answerField = frenchToEnglish ? "english" : "french";
    const correctAnswer = word[answerField];
    const distractors = [1, 2, 3].map(
      (offset) => lesson.words[(index + offset) % lesson.words.length][answerField]
    );

    return {
      vocabularyId: word.id,
      prompt: frenchToEnglish
        ? `What does "${word.french}" mean?`
        : `How do you say "${word.english}" in French?`,
      speechSegments: [{ text: word.pronunciationText ?? word.french, lang: "fr-FR" }],
      options: [
        { label: correctAnswer, isCorrect: true },
        ...distractors.map((label) => ({ label, isCorrect: false })),
      ],
    };
  });

  await seedCustomQuiz({
    lessonId: `lesson-${lessonNumber}`,
    quizId: `quiz-${lessonNumber}`,
    title: `Quiz ${lessonNumber}: ${lesson.title.replace(/^Lesson \d+: /, "")}`,
    description: `Practise French vocabulary and expressions from Lesson ${lessonNumber}.`,
    category: lesson.category,
    questions,
  });
}
