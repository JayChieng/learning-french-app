import { pastLessons } from "../lessons/pastLessonData.js";
import { seedConversationQuiz } from "./seedQuizHelper.js";

const lesson = pastLessons[91];
const wordsById = new Map(lesson.words.map((word) => [word.id, word]));
const questionBlanks = [
  "Je cherche",
  "Taille",
  "En",
  "Magnifique",
  "Quel est",
  "ce pantalon",
  "Taille",
  "En",
  "Quel est",
  "pantalon",
];
const answerBlanks = [
  "Quelle taille",
  "Quelle couleur",
  "Vous voulez",
  "plaît beaucoup",
  "euros",
  "Quelle taille",
  "Quelle couleur",
  "réduction",
  "euros",
  "euros",
];

const pairs = lesson.conversationPairs.map((pair, index) => {
  const questionWord = wordsById.get(pair.questionVocabularyId);
  const answerWord = wordsById.get(pair.answerVocabularyId);
  if (!questionWord || !answerWord) {
    throw new Error(`Quiz 91 is missing vocabulary for conversation ${index + 1}.`);
  }

  return {
    fixedSpeakers: true,
    question: {
      speaker: "A",
      text: questionWord.french,
      translation: questionWord.english,
      sourceVocabularyIds: [questionWord.id],
      ...(questionBlanks[index]
        ? {
            blankCandidates: [questionBlanks[index]],
            answerMode: "choice",
          }
        : {}),
    },
    answer: {
      speaker: "B",
      text: answerWord.french,
      translation: answerWord.english,
      sourceVocabularyIds: [answerWord.id],
      blankCandidates: [answerBlanks[index]],
      answerMode: "choice",
    },
  };
});

seedConversationQuiz({
  quizId: "quiz-91",
  title: "Quiz 91: Shopping in a Boutique",
  description: "Complete a French conversation at a boutique.",
  expectedPairCount: 10,
  conversation: { pairs },
}).catch((error) => {
  console.error("Failed to seed Quiz 91:", error);
  process.exitCode = 1;
});
