import { pastLessons } from "../lessons/pastLessonData.js";
import { seedConversationQuiz } from "./seedQuizHelper.js";

const lesson = pastLessons[93];
const wordsById = new Map(lesson.words.map((word) => [word.id, word]));
const questionBlanks = [
  null,
  "Un aller-retour",
  "partir samedi matin",
  "Combien de temps dure le voyage",
  "le train de neuf heures",
];
const answerBlanks = [
  "un aller simple ou un aller-retour",
  "quelle date souhaitez-vous voyager",
  "un train à neuf heures",
  "quatre heures",
  "une place près de la fenêtre",
];

const pairs = lesson.conversationPairs.slice(0, 5).map((pair, index) => {
  const questionWord = wordsById.get(pair.questionVocabularyId);
  const answerWord = wordsById.get(pair.answerVocabularyId);
  if (!questionWord || !answerWord) {
    throw new Error(`Quiz 93 is missing vocabulary for conversation ${index + 1}.`);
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
  quizId: "quiz-93",
  title: "Quiz 93: Buying a Train Ticket",
  description: "Complete a French conversation at the train station.",
  expectedPairCount: 5,
  conversation: { pairs },
}).catch((error) => {
  console.error("Failed to seed Quiz 93:", error);
  process.exitCode = 1;
});
