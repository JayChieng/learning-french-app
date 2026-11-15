import { pastLessons } from "../lessons/pastLessonData.js";
import { seedConversationQuiz } from "./seedQuizHelper.js";

const lesson = pastLessons[89];
const wordsById = new Map(lesson.words.map((word) => [word.id, word]));
const questionBlanks = [
  "je voudrais une réservation",
  "Au nom de Martin",
  "Pour",
  "Demain",
  "Merci",
  "je voudrais réserver une table",
  "Au nom de Martin",
  "Demain",
  "Merci",
  "Bonsoir",
];
const answerBlanks = [
  "À quel nom",
  "Pour combien",
  "Et quel jour",
  "C'est confirmé",
  "Au revoir",
  "Bien sûr",
  "Et quel jour",
  "Pour combien",
  "C'est confirmé",
  "Au revoir",
];

const pairs = lesson.conversationPairs.map((pair, index) => {
  const questionWord = wordsById.get(pair.questionVocabularyId);
  const answerWord = wordsById.get(pair.answerVocabularyId);
  if (!questionWord || !answerWord) {
    throw new Error(`Quiz 89 is missing vocabulary for conversation ${index + 1}.`);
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
  quizId: "quiz-89",
  title: "Quiz 89: Restaurant Reservation",
  description: "Complete a French conversation at a restaurant.",
  expectedPairCount: 10,
  conversation: { pairs },
}).catch((error) => {
  console.error("Failed to seed Quiz 89:", error);
  process.exitCode = 1;
});
