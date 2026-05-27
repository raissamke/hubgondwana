import { useEffect, useMemo, useState } from "react";

import { COLLECTIONS, subscribeOrdered } from "@/lib/content-store";
import type { InternalDocument } from "@/lib/documents";

export type InternalDocumentDoc = InternalDocument & {
  order: number;
  description?: string;
  totalPages?: number;
};

const DEFAULT_DOCS: InternalDocumentDoc[] = [
  {
    id: "doc-politica-privacidade",
    title: "Política de Privacidade",
    embedUrl:
      "https://drive.google.com/file/d/17_YVqALaS6VHO6Ep3LsnQgNdPSON2IpW/preview",
    version: 1,
    order: 0,
  },
  {
    id: "doc-codigo-conduta",
    title: "Código de Conduta",
    embedUrl:
      "https://drive.google.com/file/d/1uY3bfJBexuWyV5hDeDibkt13xaM_QjPC/preview",
    version: 1,
    order: 1,
  },
];

export function useInternalDocuments() {
  const [data, setData] = useState<InternalDocumentDoc[] | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeOrdered<InternalDocumentDoc>(
      COLLECTIONS.documents,
      setData,
    );
    return unsubscribe;
  }, []);

  return useMemo(() => {
    const isLoading = data === null;
    const documents: InternalDocumentDoc[] =
      !data || data.length === 0 ? DEFAULT_DOCS : data;
    return { documents, isLoading };
  }, [data]);
}

export { DEFAULT_DOCS };
