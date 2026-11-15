import { pastLessons } from "../lessons/pastLessonData.js";
import { seedConversationQuiz } from "./seedQuizHelper.js";

const lesson = pastLessons[93];
const wordsById = new Map(lesson.words.map((word) => [word.id, word]));
const questionBlanks = [
  "Ça va",
  "Super",
  "C'est très occupé",
  "Oui, absolument",
  "Bonne idée",
  "Salut",
  "Super",
  "Oui, absolument",
  "C'est très occupé",
  "Bonne idée",
];
const answerBlanks = [
  "Ça va bien",
  "Toi aussi",
  "Je comprends",
  "On prend un café",
  "Demain à 15h",
  "Toi aussi",
  "Je comprends",
  "Demain à 15h",
  "On prend un café",
  "Ça va bien",
];

const pairs = lesson.conversationPairs.map((pair, index) => {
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
  title: "Quiz 93: Meeting a Friend",
  description: "Complete a French conversation with a friend.",
  expectedPairCount: 10,
  conversation: { pairs },
}).catch((error) => {
  console.error("Failed to seed Quiz 93:", error);
  process.exitCode = 1;
});
