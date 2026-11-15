import { pastLessons } from "../lessons/pastLessonData.js";
import { seedConversationQuiz } from "./seedQuizHelper.js";

const lesson = pastLessons[88];
const wordsById = new Map(lesson.words.map((word) => [word.id, word]));
const questionBlanks = [
  null,
  "Qu'est-ce qui ne va pas",
  "Depuis combien de temps",
  "vous avez de la fièvre",
  "le nez qui coule",
  "un médicament pour la gorge",
  "suivez les instructions",
  "demandez conseil",
  "boire beaucoup d'eau et vous reposer",
  "Bon rétablissement",
];
const answerBlanks = [
  "Je ne me sens pas très bien",
  "J'ai mal à la gorge et j'ai de la toux",
  "Depuis deux jours",
  "je n'ai pas de fièvre",
  "je suis très fatigué",
  "le prendre après les repas",
  "prendre quelque chose pour la toux",
  "merci pour votre conseil",
  "rester à la maison aujourd'hui",
  "Bonne journée",
];

const pairs = lesson.conversationPairs.map((pair, index) => {
  const questionWord = wordsById.get(pair.questionVocabularyId);
  const answerWord = wordsById.get(pair.answerVocabularyId);
  if (!questionWord || !answerWord) {
    throw new Error(`Quiz 88 is missing vocabulary for conversation ${index + 1}.`);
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
  quizId: "quiz-88",
  title: "Quiz 88: At the Pharmacy",
  description: "Complete a French conversation at the pharmacy.",
  expectedPairCount: 10,
  conversation: { pairs },
}).catch((error) => {
  console.error("Failed to seed Quiz 88:", error);
  process.exitCode = 1;
});
