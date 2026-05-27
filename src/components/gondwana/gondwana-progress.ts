import { flattenedLessons as defaultFlattenedLessons } from "./gondwana-data";
import type { FlattenedLesson } from "./gondwana-data";

export const getCompletedTrailCount = (
  completedLessonIds: string[],
  lessons: FlattenedLesson[] = defaultFlattenedLessons,
) => {
  const completedLessonSet = new Set(completedLessonIds);
  let completedTrailCount = 0;

  for (const lesson of lessons) {
    if (!completedLessonSet.has(lesson.id)) break;
    completedTrailCount += 1;
  }

  return completedTrailCount;
};

export const isLessonUnlocked = (lessonIndex: number, completedTrailCount: number) =>
  lessonIndex <= completedTrailCount;
