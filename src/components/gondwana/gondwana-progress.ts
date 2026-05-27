import { flattenedLessons as defaultFlattenedLessons } from "./gondwana-data";
import type { FlattenedLesson } from "./gondwana-data";

export const getCompletedTrailCount = (
  completedLessonIds: string[],
  lessons: FlattenedLesson[] = defaultFlattenedLessons,
) => {
  const completedLessonSet = new Set(completedLessonIds);
  let count = 0;
  for (const lesson of lessons) {
    if (completedLessonSet.has(lesson.id)) count += 1;
  }
  return count;
};

// Aulas não são mais sequenciais: qualquer aula pode ser acessada
// (desde que o onboarding esteja concluído, controlado em outra camada).
export const isLessonUnlocked = (_lessonIndex: number, _completedTrailCount: number) => true;
