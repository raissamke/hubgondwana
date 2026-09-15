import {

  collection,

  doc,

  addDoc,

  updateDoc,

  deleteDoc,

  onSnapshot,

  orderBy,

  query,

  setDoc,

  Timestamp,

} from "firebase/firestore";

import { firebaseDb } from "./firebase";

export type QuickAccessCategory = "produtos" | "vendas" | "todos";

export type QuickAccessCard = {

  id: string;

  label: string;

  description: string;

  icon: string;

  href: string;

  external: boolean;

  category: QuickAccessCategory;

  order: number;

};

export type PersonalQuickAccessCard = QuickAccessCard;

export type QuickAccessPrefs = {

  order: string[];

  hidden: string[];

  personalCards: PersonalQuickAccessCard[];

};

const CARDS_COLLECTION = "quick_access_cards";

const EMPTY_PREFS: QuickAccessPrefs = { order: [], hidden: [], personalCards: [] };

/**

 * Os 12 links que hoje estão fixos no código do DepartureBoard — usados só

 * para popular a coleção global do Firestore na primeira vez que um admin

 * abrir a área de configurar (se ela ainda estiver vazia).

 *

 * Atenção: a categoria de cada um é um chute inicial (a maioria virou

 * "produtos" por serem links operacionais gerais). Sistema Toogo,

 * Indicadores (Operações FIT) e Reconfirmações (Dashboard) foram marcados

 * como "vendas" por serem mais usados no comercial — revise pelo botão de

 * editar (admin) de cada card depois de importar, caso algum esteja errado.

 */

export const LEGACY_QUICK_ACCESS_CARDS: Omit<QuickAccessCard, "id">[] = [

  { label: "Bater Ponto", description: "Registrar jornada", icon: "clock", href: "https://app.genyo.com.br/?aba=abaColaborador", external: true, category: "produtos", order: 0 },

  { label: "Site Gondwana", description: "Portal institucional", icon: "globe", href: "https://gondwanabrasil.com.br", external: true, category: "produtos", order: 1 },

  { label: "Sistema Toogo", description: "Gestão operacional", icon: "briefcase", href: "https://gondwana.toogo.in/", external: true, category: "vendas", order: 2 },

  { label: "Documentos", description: "Políticas e termos", icon: "file-text", href: "/documentos", external: false, category: "produtos", order: 3 },

  { label: "Trilha", description: "Formação interna", icon: "graduation-cap", href: "/platform", external: false, category: "produtos", order: 4 },

  { label: "Compras", description: "Suprimentos", icon: "shopping-cart", href: "https://docs.google.com/spreadsheets/d/1IvrlrH2IWXbpeugEkkjXJnYQAGwBejqfFzrMBLPEfEY/edit?gid=1471754970#gid=1471754970", external: true, category: "produtos", order: 5 },

  { label: "Revezamento", description: "Escala da equipe", icon: "refresh-cw", href: "https://docs.google.com/spreadsheets/d/1xQPOF_e06tDt8IUzEy5qPupcGX8xUapr0gTbm2PyLpo/edit?gid=0#gid=0", external: true, category: "produtos", order: 6 },

  { label: "Reserva | Salas", description: "Salas de reunião", icon: "door-open", href: "/reservas", external: false, category: "produtos", order: 7 },

  { label: "Plantão (Playbook)", description: "Procedimentos operacionais", icon: "book-open", href: "https://script.google.com/a/macros/gondwanabrasil.com.br/s/AKfycbwqmv1s2RAfWPWi81bNKoJ6BDWkSzOBl7pme3Uov7Ib5MxzLpH5nMrEPOAtDbad-bph/exec", external: true, category: "produtos", order: 8 },

  { label: "Indicadores (Operações FIT)", description: "Métricas da operação", icon: "bar-chart-3", href: "https://script.google.com/a/macros/gondwanabrasil.com.br/s/AKfycbzAmW8xWBzEs6TPYC8GMHzVFUjFYSV_O-BYbXxkWcaG_B1gcbmYfXGT-yz6dTkuoEB8/exec", external: true, category: "vendas", order: 9 },

  { label: "Reconfirmações (Dashboard)", description: "Acompanhamento de reservas", icon: "clipboard-check", href: "https://script.google.com/a/macros/gondwanabrasil.com.br/s/AKfycbzoU7nC1zMdHDRNNHfceDoQgwO-iKh1JC3spSRWRJUfDN4nI99WWBlPg5TInpJELMj4Hw/exec", external: true, category: "vendas", order: 10 },

  { label: "Feriados (Calendário)", description: "Calendário de feriados", icon: "calendar-days", href: "https://sites.google.com/gondwanabrasil.com.br/feriados/in%C3%ADcio", external: true, category: "produtos", order: 11 },

];

/** Gera um id simples e único o bastante para cards pessoais (sem depender de nenhuma lib nova). */

export function generateQuickAccessId(prefix: string) {

  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

}

/** Assinatura em tempo real da coleção global de cards (visível para todos). */

export function subscribeToQuickAccessCards(

  callback: (cards: QuickAccessCard[]) => void,

  onError?: (error: unknown) => void,

) {

  return onSnapshot(

    query(collection(firebaseDb, CARDS_COLLECTION), orderBy("order", "asc")),

    (snapshot) => {

      const cards = snapshot.docs.map((d) => {

        const data = d.data() as Partial<QuickAccessCard>;

        return {

          id: d.id,

          label: data.label ?? "Acesso",

          description: data.description ?? "",

          icon: data.icon ?? "link-2",

          href: data.href ?? "#",

          external: !!data.external,

          category:
            data.category === "vendas" ? "vendas" : data.category === "todos" ? "todos" : "produtos",

          order: typeof data.order === "number" ? data.order : 0,

        } satisfies QuickAccessCard;

      });

      callback(cards);

    },

    (error) => {

      console.error("[quickAccess] cards snapshot error", error);

      onError?.(error);

      callback([]);

    },

  );

}

/** Assinatura em tempo real das preferências pessoais (ordem, ocultos e cards próprios) do usuário. */

export function subscribeToQuickAccessPrefs(

  userId: string,

  callback: (prefs: QuickAccessPrefs) => void,

) {

  return onSnapshot(

    doc(firebaseDb, "users", userId),

    (snapshot) => {

      const data = snapshot.data() as { quickAccessPrefs?: Partial<QuickAccessPrefs> } | undefined;

      const prefs = data?.quickAccessPrefs;

      callback({

        order: Array.isArray(prefs?.order)

          ? prefs!.order.filter((v): v is string => typeof v === "string")

          : [],

        hidden: Array.isArray(prefs?.hidden)

          ? prefs!.hidden.filter((v): v is string => typeof v === "string")

          : [],

        personalCards: Array.isArray(prefs?.personalCards)

          ? (prefs!.personalCards as PersonalQuickAccessCard[])

          : [],

      });

    },

    (error) => {

      console.error("[quickAccess] prefs snapshot error", error);

      callback(EMPTY_PREFS);

    },

  );

}

/** Popula a coleção global com os 12 acessos legados (uso único, feito pelo admin). */

export async function seedLegacyQuickAccessCards() {

  await Promise.all(

    LEGACY_QUICK_ACCESS_CARDS.map((card) =>

      addDoc(collection(firebaseDb, CARDS_COLLECTION), {

        ...card,

        createdAt: Timestamp.now(),

        updatedAt: Timestamp.now(),

      }),

    ),

  );

}

/** Cria um card global (visível para todos) — usado quando quem cria é admin. */

export async function createQuickAccessCard(input: Omit<QuickAccessCard, "id">) {

  await addDoc(collection(firebaseDb, CARDS_COLLECTION), {

    ...input,

    createdAt: Timestamp.now(),

    updatedAt: Timestamp.now(),

  });

}

/** Atualiza um card global — admin apenas (a UI já restringe quem vê o botão de editar). */

export async function updateQuickAccessCard(

  id: string,

  input: Partial<Omit<QuickAccessCard, "id">>,

) {

  await updateDoc(doc(firebaseDb, CARDS_COLLECTION, id), {

    ...input,

    updatedAt: Timestamp.now(),

  });

}

/** Remove um card global — admin apenas. */

export async function deleteQuickAccessCard(id: string) {

  await deleteDoc(doc(firebaseDb, CARDS_COLLECTION, id));

}

/** Salva a ordem pessoal (lista de ids, na ordem preferida do usuário). */

export async function saveQuickAccessOrder(userId: string, order: string[]) {

  await setDoc(doc(firebaseDb, "users", userId), { quickAccessPrefs: { order } }, { merge: true });

}

/** Salva a lista de cards globais ocultados pelo usuário (só na própria visão dele). */

export async function saveQuickAccessHidden(userId: string, hidden: string[]) {

  await setDoc(doc(firebaseDb, "users", userId), { quickAccessPrefs: { hidden } }, { merge: true });

}

/** Salva a lista de cards pessoais do usuário (criados só por ele, visíveis só pra ele). */

export async function saveQuickAccessPersonalCards(

  userId: string,

  personalCards: PersonalQuickAccessCard[],

) {

  await setDoc(

    doc(firebaseDb, "users", userId),

    { quickAccessPrefs: { personalCards } },

    { merge: true },

  );

}
