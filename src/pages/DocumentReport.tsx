import { useEffect, useMemo, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { ArrowLeft, Download, FileSpreadsheet } from "lucide-react";
import { Link, Navigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { HubNavbar } from "@/components/hub/HubNavbar";
import { useAuth } from "@/contexts/AuthContext";
import { firebaseDb } from "@/lib/firebase";
import {
  getAllAcceptances,
  subscribeToDocuments,
  type DocumentAcceptance,
  type InternalDocument,
} from "@/lib/documents";
import { toast } from "sonner";

type Member = {
  id: string;
  name: string;
  email: string;
  team: string;
};

type Row = {
  documentId: string;
  documentTitle: string;
  version: number;
  userId: string;
  userName: string;
  userEmail: string;
  team: string;
  read: boolean;
  acceptedAt: Date | null;
};

const ALL = "__all__";

const formatDate = (date: Date | null) =>
  date ? date.toLocaleString("pt-BR") : "—";

export default function DocumentReport() {
  const { user, isAdmin, isGestor, subordinateIds, isLoading } = useAuth();
  const [documents, setDocuments] = useState<InternalDocument[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [acceptances, setAcceptances] = useState<DocumentAcceptance[]>([]);
  const [fetching, setFetching] = useState(true);

  const [docFilter, setDocFilter] = useState(ALL);
  const [teamFilter, setTeamFilter] = useState(ALL);
  const [statusFilter, setStatusFilter] = useState(ALL);

  useEffect(() => subscribeToDocuments((docs) => setDocuments(docs)), []);

  useEffect(() => {
    if (!user || !isGestor) return;
    const load = async () => {
      setFetching(true);
      try {
        const [usersSnap, allAcceptances] = await Promise.all([
          getDocs(collection(firebaseDb, "users")),
          getAllAcceptances(),
        ]);

        const list: Member[] = usersSnap.docs.map((d) => {
          const data = d.data() as {
            name?: string;
            email?: string;
            profile?: { department?: string };
          };
          return {
            id: d.id,
            name: data.name ?? data.email ?? "Colaborador",
            email: data.email ?? "",
            team: data.profile?.department || "Sem equipe",
          };
        });

        setMembers(
          isAdmin
            ? list
            : list.filter((m) => m.id === user.uid || subordinateIds.includes(m.id)),
        );
        setAcceptances(allAcceptances);
      } catch (err) {
        console.error("[relatorio-leituras]", err);
        toast.error("Erro ao carregar o relatório de leitura.");
      } finally {
        setFetching(false);
      }
    };
    void load();
  }, [user, isAdmin, isGestor, subordinateIds]);

  const teams = useMemo(
    () => Array.from(new Set(members.map((m) => m.team))).sort(),
    [members],
  );

  const rows = useMemo<Row[]>(() => {
    const map = new Map<string, DocumentAcceptance>();
    acceptances.forEach((a) => map.set(`${a.userId}|${a.documentId}|${a.version}`, a));

    const result: Row[] = [];
    documents.forEach((doc) => {
      members.forEach((m) => {
        const acceptance = map.get(`${m.id}|${doc.id}|${doc.version}`);
        result.push({
          documentId: doc.id,
          documentTitle: doc.title,
          version: doc.version,
          userId: m.id,
          userName: m.name,
          userEmail: m.email,
          team: m.team,
          read: !!acceptance,
          acceptedAt: acceptance?.acceptedAt ?? null,
        });
      });
    });
    return result;
  }, [documents, members, acceptances]);

  const filteredRows = useMemo(
    () =>
      rows.filter((r) => {
        if (docFilter !== ALL && r.documentId !== docFilter) return false;
        if (teamFilter !== ALL && r.team !== teamFilter) return false;
        if (statusFilter === "lido" && !r.read) return false;
        if (statusFilter === "pendente" && r.read) return false;
        return true;
      }),
    [rows, docFilter, teamFilter, statusFilter],
  );

  const readCount = filteredRows.filter((r) => r.read).length;

  const exportCsv = () => {
    const header = [
      "Documento",
      "Versao",
      "Colaborador",
      "E-mail",
      "Equipe",
      "Status",
      "Data do ciente",
    ];
    const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const lines = [
      header.join(";"),
      ...filteredRows.map((r) =>
        [
          escape(r.documentTitle),
          `v${r.version}`,
          escape(r.userName),
          escape(r.userEmail),
          escape(r.team),
          r.read ? "Lido" : "Pendente",
          escape(formatDate(r.acceptedAt)),
        ].join(";"),
      ),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `relatorio-leitura-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Carregando…</p>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (!isGestor) return <Navigate to="/hub" replace />;

  return (
    <div className="min-h-screen bg-background">
      <HubNavbar />
      <main className="container max-w-6xl space-y-6 py-8">
        <div className="flex flex-wrap items-center gap-4">
          <Button asChild size="sm" variant="outline">
            <Link to="/hub">
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Link>
          </Button>
          <div>
            <h1 className="font-display text-3xl text-foreground">Relatório de Leitura</h1>
            <p className="text-sm text-muted-foreground">
              Documento x colaborador, com status e data da confirmação de ciência.
            </p>
          </div>
          <div className="ml-auto">
            <Button size="sm" onClick={exportCsv} disabled={filteredRows.length === 0}>
              <Download className="h-4 w-4" />
              Exportar CSV
            </Button>
          </div>
        </div>

        <div className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-3">
          <div>
            <Label className="boarding-label">Documento</Label>
            <Select value={docFilter} onValueChange={setDocFilter}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Todos os documentos</SelectItem>
                {documents.map((d) => (
                  <SelectItem key={d.id} value={d.id}>{d.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="boarding-label">Equipe</Label>
            <Select value={teamFilter} onValueChange={setTeamFilter}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Todas as equipes</SelectItem>
                {teams.map((t) => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="boarding-label">Status</Label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Todos</SelectItem>
                <SelectItem value="lido">Lido</SelectItem>
                <SelectItem value="pendente">Pendente</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          {filteredRows.length} registro(s) · {readCount} lido(s) ·{" "}
          {filteredRows.length - readCount} pendente(s)
        </p>

        {fetching ? (
          <p className="text-muted-foreground">Carregando dados…</p>
        ) : filteredRows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
            <FileSpreadsheet className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 font-display text-lg text-foreground">Nenhum registro</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Ajuste os filtros para visualizar os dados.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3">Documento</th>
                  <th className="px-4 py-3">Versão</th>
                  <th className="px-4 py-3">Colaborador</th>
                  <th className="px-4 py-3">Equipe</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Data do ciente</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((r) => (
                  <tr key={`${r.documentId}-${r.userId}`} className="border-b border-border/60">
                    <td className="px-4 py-3 text-foreground">{r.documentTitle}</td>
                    <td className="px-4 py-3 text-muted-foreground">v{r.version}</td>
                    <td className="px-4 py-3">
                      <span className="block text-foreground">{r.userName}</span>
                      <span className="block text-xs text-muted-foreground">{r.userEmail}</span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{r.team}</td>
                    <td className="px-4 py-3">
                      <Badge variant={r.read ? "default" : "secondary"}>
                        {r.read ? "Lido" : "Pendente"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(r.acceptedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
