import { pastLessons } from "../lessons/pastLessonData.js";
import { seedConversationQuiz } from "./seedQuizHelper.js";

const lesson = pastLessons[92];
const wordsById = new Map(lesson.words.map((word) => [word.id, word]));
const questionBlanks = [
  "un billet",
  "Aller",
  "le 15 juin",
  "Première ou",
  "À quelle",
  "Où est",
  "un billet",
  "Aller",
  "le 15 juin",
  "Où est",
];
const answerBlanks = [
  "Bien sûr",
  "Quelle date",
  "classe",
  "heure part",
  "quai 7",
  "gauche",
  "Quelle date",
  "classe",
  "quai 7",
  "Bien sûr",
];

const pairs = lesson.conversationPairs.map((pair, index) => {
  const questionWord = wordsById.get(pair.questionVocabularyId);
  const answerWord = wordsById.get(pair.answerVocabularyId);
  if (!questionWord || !answerWord) {
    throw new Error(`Quiz 92 is missing vocabulary for conversation ${index + 1}.`);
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
  quizId: "quiz-92",
  title: "Quiz 92: Train Station Information",
  description: "Complete a French conversation at a train station.",
  expectedPairCount: 10,
  conversation: { pairs },
}).catch((error) => {
  console.error("Failed to seed Quiz 92:", error);
  process.exitCode = 1;
});
