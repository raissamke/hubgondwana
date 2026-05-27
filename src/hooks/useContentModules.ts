import { useEffect, useMemo, useState } from "react";

import {
  modules as defaultModules,
  type LessonContentType,
  type LibraryDocument,
  type Lesson,
  type Module,
  type FlattenedLesson,
} from "@/components/gondwana/gondwana-data";
import { COLLECTIONS, subscribeOrdered } from "@/lib/content-store";

export type ModuleDoc = {
  id: string;
  order: number;
  title: string;
  summary: string;
};

export type LessonDoc = {
  id: string;
  order: number;
  moduleId: string;
  title: string;
  description: string;
  material: string;
  duration: string;
  contentType?: LessonContentType;
  videoId?: string;
  embedUrl?: string;
  totalPages?: number;
  libraryDocuments?: LibraryDocument[];
};

export type ContentModulesState = {
  modules: Module[];
  flattenedLessons: FlattenedLesson[];
  totalLessons: number;
  isLoading: boolean;
};

export function useContentModules(): ContentModulesState {
  const [modulesData, setModulesData] = useState<ModuleDoc[] | null>(null);
  const [lessonsData, setLessonsData] = useState<LessonDoc[] | null>(null);

  useEffect(() => {
    const u1 = subscribeOrdered<ModuleDoc>(COLLECTIONS.modules, setModulesData);
    const u2 = subscribeOrdered<LessonDoc>(COLLECTIONS.lessons, setLessonsData);
    return () => {
      u1();
      u2();
    };
  }, []);

  return useMemo<ContentModulesState>(() => {
    const isLoading = modulesData === null || lessonsData === null;

    let modules: Module[];
    if (!modulesData || modulesData.length === 0) {
      modules = defaultModules;
    } else {
      modules = modulesData.map((m) => ({
        id: m.id,
        title: m.title,
        summary: m.summary,
        lessons: (lessonsData ?? [])
          .filter((l) => l.moduleId === m.id)
          .map<Lesson>((l) => ({
            id: l.id,
            title: l.title,
            description: l.description,
            material: l.material,
            duration: l.duration,
            contentType: l.contentType,
            embedUrl: l.embedUrl,
            totalPages: l.totalPages,
            libraryDocuments: l.libraryDocuments,
          })),
      }));
    }

    const flattenedLessons: FlattenedLesson[] = modules
      .flatMap((module) =>
        module.lessons.map((lesson) => ({
          ...lesson,
          moduleId: module.id,
          moduleTitle: module.title,
          moduleSummary: module.summary,
        })),
      )
      .map((lesson, globalIndex) => ({ ...lesson, globalIndex }));

    return {
      modules,
      flattenedLessons,
      totalLessons: flattenedLessons.length,
      isLoading,
    };
  }, [modulesData, lessonsData]);
}
