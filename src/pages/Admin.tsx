import { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot, type QueryDocumentSnapshot, type DocumentData } from "firebase/firestore";
import { ArrowLeft, ShieldCheck, Users } from "lucide-react";
import { Link } from "react-router-dom";

import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { firebaseDb } from "@/lib/firebase";
import { totalLessons } from "@/components/gondwana/gondwana-data";

const USERS_COLLECTION = "users";

type AdminUserRecord = {
  id: string;
  email: string | null;
  displayName: string | null;
  completedLessons: string[];
};

const normalizeCompletedLessons = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((lessonId): lessonId is string => typeof lessonId === "string")
    : [];

const mapUserDocument = (document: QueryDocumentSnapshot<DocumentData>): AdminUserRecord => {
  const data = document.data();

  return {
    id: document.id,
    email: typeof data.email === "string" ? data.email : null,
    displayName: typeof data.displayName === "string" ? data.displayName : null,
    completedLessons: normalizeCompletedLessons(data.completedLessons),
  };
};

const getInitials = (name: string | null, email: string | null) => {
  const source = name ?? email ?? "User";
  const parts = source.split(/[\s@._-]+/).filter(Boolean);

  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "U";
};

const Admin = () => {
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(firebaseDb, USERS_COLLECTION),
      (snapshot) => {
        setUsers(snapshot.docs.map(mapUserDocument));
        setIsLoading(false);
      },
      () => {
        setUsers([]);
        setIsLoading(false);
      },
    );

    return unsubscribe;
  }, []);

  const summary = useMemo(() => {
    const totalCompletedLessons = users.reduce(
      (sum, user) => sum + Math.min(user.completedLessons.length, totalLessons),
      0,
    );
    const averageProgress = users.length
      ? Math.round((totalCompletedLessons / (users.length * totalLessons)) * 100)
      : 0;

    return {
      totalUsers: users.length,
      totalCompletedLessons,
      averageProgress,
    };
  }, [users]);

  return (
    <div className="gondwana-app min-h-screen py-6 sm:py-8">
      <main className="container space-y-6">
        <section className="gondwana-shell p-5 sm:p-6">
          <div className="flex flex-col gap-5 border-b border-border/60 pb-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="module-chip">Painel Admin</p>
              <h1 className="mt-4 font-display text-4xl text-foreground sm:text-5xl">Team progress dashboard</h1>
              <p className="mt-4 max-w-3xl text-base leading-7 text-muted-foreground sm:text-lg">
                Track completion across the Gondwana learning trail in real time.
              </p>
            </div>
            <Button asChild size="lg" variant="outline">
              <Link to="/platform">
                <ArrowLeft className="h-4 w-4" />
                Voltar para a trilha
              </Link>
            </Button>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <article className="gondwana-card p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border/70 bg-accent/60 text-foreground">
                  <Users className="h-6 w-6" />
                </span>
                <div>
                  <p className="text-sm uppercase tracking-[0.24em] text-muted-foreground">Users</p>
                  <p className="font-display text-3xl">{summary.totalUsers}</p>
                </div>
              </div>
            </article>

            <article className="gondwana-card p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border/70 bg-accent/60 text-foreground">
                  <ShieldCheck className="h-6 w-6" />
                </span>
                <div>
                  <p className="text-sm uppercase tracking-[0.24em] text-muted-foreground">Lessons completed</p>
                  <p className="font-display text-3xl">{summary.totalCompletedLessons}</p>
                </div>
              </div>
            </article>

            <article className="gondwana-card p-5">
              <p className="text-sm uppercase tracking-[0.24em] text-muted-foreground">Average progress</p>
              <p className="mt-3 font-display text-3xl">{summary.averageProgress}%</p>
              <Progress className="mt-4 h-3 bg-secondary/70" value={summary.averageProgress} />
            </article>
          </div>
        </section>

        <section className="gondwana-shell p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl text-foreground">Learner progress</h2>
              <p className="mt-2 text-muted-foreground">Each row reflects the live Firestore state for your team.</p>
            </div>
          </div>

          <div className="mt-6 overflow-hidden rounded-[1.75rem] border border-border/70 bg-surface/70">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Completed lessons</TableHead>
                  <TableHead>Progress</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell className="py-10 text-muted-foreground" colSpan={3}>
                      Loading team progress...
                    </TableCell>
                  </TableRow>
                ) : users.length === 0 ? (
                  <TableRow>
                    <TableCell className="py-10 text-muted-foreground" colSpan={3}>
                      No learners found yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  users.map((user) => {
                    const completedLessonsCount = Math.min(user.completedLessons.length, totalLessons);
                    const progressPercentage = Math.round((completedLessonsCount / totalLessons) * 100);
                    const name = user.displayName ?? "Unnamed user";
                    const email = user.email ?? "No email available";

                    return (
                      <TableRow key={user.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-12 w-12 border border-border/70 bg-accent/50">
                              <AvatarFallback className="bg-accent/60 font-semibold text-foreground">
                                {getInitials(user.displayName, user.email)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-semibold text-foreground">{name}</p>
                              <p className="text-sm text-muted-foreground">{email}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-1">
                            <p className="font-semibold text-foreground">{completedLessonsCount} / {totalLessons}</p>
                            <p className="text-sm text-muted-foreground">Total lessons completed</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="min-w-52 space-y-3">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">Completion</span>
                              <span className="font-semibold text-foreground">{progressPercentage}%</span>
                            </div>
                            <Progress className="h-3 bg-secondary/70" value={progressPercentage} />
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Admin;
