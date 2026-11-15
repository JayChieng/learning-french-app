import { pastLessons } from "../lessons/pastLessonData.js";
import { seedConversationQuiz } from "./seedQuizHelper.js";

const lesson = pastLessons[84];
const wordsById = new Map(lesson.words.map((word) => [word.id, word]));
const questionBlanks = [
  null,
  "je préfère Paris",
  "plus grande en superficie",
  "les deux villes sont très chères",
  "plus pratique qu'à Toronto",
  "Ça dépend du métier",
];
const answerBlanks = [
  "Je préfère Toronto",
  "Est-ce que Paris est plus grande",
  "quelle ville est la plus chère",
  "les transports sont meilleurs à Paris",
  "quelle ville est la meilleure pour travailler",
  "Toronto offre plus d'opportunités",
];

const pairs = lesson.conversationPairs.map((pair, index) => {
  const questionWord = wordsById.get(pair.questionVocabularyId);
  const answerWord = wordsById.get(pair.answerVocabularyId);
  if (!questionWord || !answerWord) {
    throw new Error(`Quiz 84 is missing vocabulary for conversation ${index + 1}.`);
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
  quizId: "quiz-84",
  title: "Quiz 84: Comparing Cities and Lifestyle",
  description: "Complete a French conversation comparing Toronto and Paris.",
  expectedPairCount: 6,
  conversation: { pairs },
}).catch((error) => {
  console.error("Failed to seed Quiz 84:", error);
  process.exitCode = 1;
});
