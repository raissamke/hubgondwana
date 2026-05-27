import { useEffect, useMemo, useState } from "react";

import {
  defaultModulesAsStored,
  subscribeContentModules,
  type StoredModule,
} from "@/lib/content-store";
import type { FlattenedLesson } from "@/components/gondwana/gondwana-data";

type Result = {
  modules: StoredModule[];
  flattenedLessons: FlattenedLesson[];
  totalLessons: number;
  isLoading: boolean;
  hasFirestoreData: boolean;
};

export function useContentModules(): Result {
  const [modules, setModules] = useState<StoredModule[]>([]);
  const [hasFirestoreData, setHasFirestoreData] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsub = subscribeContentModules((list) => {
      if (list.length > 0) {
        setModules(list);
        setHasFirestoreData(true);
      } else {
        setModules(defaultModulesAsStored());
        setHasFirestoreData(false);
      }
      setIsLoading(false);
    });
    return unsub;
  }, []);

  const flattenedLessons = useMemo<FlattenedLesson[]>(() => {
    let globalIndex = 0;
    const out: FlattenedLesson[] = [];
    for (const module of modules) {
      for (const lesson of module.lessons) {
        out.push({
          ...lesson,
          moduleId: module.id,
          moduleTitle: module.title,
          moduleSummary: module.summary,
          globalIndex,
        });
        globalIndex += 1;
      }
    }
    return out;
  }, [modules]);

  return {
    modules,
    flattenedLessons,
    totalLessons: flattenedLessons.length,
    isLoading,
    hasFirestoreData,
  };
}
