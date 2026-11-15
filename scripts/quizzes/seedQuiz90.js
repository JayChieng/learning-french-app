import { pastLessons } from "../lessons/pastLessonData.js";
import { seedConversationQuiz } from "./seedQuizHelper.js";

const lesson = pastLessons[90];
const wordsById = new Map(lesson.words.map((word) => [word.id, word]));
const questionBlanks = [
  "j'ai une",
  "Au nom",
  "c'est",
  "du wifi",
  "petit-déjeuner",
  "j'ai une",
  "Au nom",
  "du wifi",
  "restaurant",
  "Chambre",
];
const answerBlanks = [
  "Bienvenue",
  "Chambre 305",
  "Voici votre",
  "Oui, c'est correct",
  "De 7h à 10h",
  "À quel nom",
  "L'ascenseur",
  "le petit-déjeuner",
  "Bon séjour",
  "Bon séjour",
];

const pairs = lesson.conversationPairs.map((pair, index) => {
  const questionWord = wordsById.get(pair.questionVocabularyId);
  const answerWord = wordsById.get(pair.answerVocabularyId);
  if (!questionWord || !answerWord) {
    throw new Error(`Quiz 90 is missing vocabulary for conversation ${index + 1}.`);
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
  quizId: "quiz-90",
  title: "Quiz 90: Hotel Check-in",
  description: "Complete a French conversation at a hotel.",
  expectedPairCount: 10,
  conversation: { pairs },
}).catch((error) => {
  console.error("Failed to seed Quiz 90:", error);
  process.exitCode = 1;
});
