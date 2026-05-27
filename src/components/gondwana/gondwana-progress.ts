import type { FlattenedLesson } from "./gondwana-data";

export const getCompletedTrailCount = (
  completedLessonIds: string[],
  flattenedLessons: FlattenedLesson[],
) => {
  const completedLessonSet = new Set(completedLessonIds);
  let completedTrailCount = 0;

  for (const lesson of flattenedLessons) {
    if (!completedLessonSet.has(lesson.id)) break;
    completedTrailCount += 1;
  }

  return completedTrailCount;
};

export const isLessonUnlocked = (lessonIndex: number, completedTrailCount: number) =>
  lessonIndex <= completedTrailCount;
