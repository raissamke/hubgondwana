import { Suspense, lazy } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/components/theme-provider";
import { BrowserRouter, Route, Routes } from "react-router-dom";

import { ProtectedRoute } from "./components/auth/ProtectedRoute";

// Cada página vira seu próprio pedaço (chunk) do site, carregado só quando a
// pessoa navega até ela, em vez de tudo (Admin, Biblioteca de PDFs, PDIs...)
// ir junto no carregamento inicial mesmo que a pessoa só vá abrir o Login.
const Admin = lazy(() => import("./pages/Admin"));
const Documents = lazy(() => import("./pages/Documents"));
const DocumentReport = lazy(() => import("./pages/DocumentReport"));
const Hub = lazy(() => import("./pages/Hub"));
const Index = lazy(() => import("./pages/Index"));
const Login = lazy(() => import("./pages/Login"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Onboarding = lazy(() => import("./pages/Onboarding"));
const Platform = lazy(() => import("./pages/Platform"));
const PdfLibrary = lazy(() => import("./pages/PdfLibrary"));
const PdiDetail = lazy(() => import("./pages/PdiDetail"));
const Pdis = lazy(() => import("./pages/Pdis"));
const MyPdi = lazy(() => import("./pages/MyPdi"));
const Profile = lazy(() => import("./pages/Profile"));
const RoomReservations = lazy(() => import("./pages/RoomReservations"));
const Team = lazy(() => import("./pages/Team"));

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </div>
  );
}

const App = () => (
  <TooltipProvider>
    <AuthProvider>
      <ThemeProvider>
        <Toaster />
        <Sonner />
        <Suspense fallback={<RouteFallback />}>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/login" element={<Login />} />
              <Route element={<ProtectedRoute />}>
                <Route path="/hub" element={<Hub />} />
                <Route path="/onboarding" element={<Onboarding />} />
                <Route path="/platform" element={<Platform />} />
                <Route path="/documentos" element={<Documents />} />
                <Route path="/relatorio-leituras" element={<DocumentReport />} />

                <Route path="/tripulacao" element={<Team />} />
                <Route path="/perfil" element={<Profile />} />
                <Route path="/perfil/:userId" element={<Profile />} />
                <Route path="/reservas" element={<RoomReservations />} />
                <Route path="/biblioteca-pdfs" element={<PdfLibrary />} />
                <Route path="/pdis" element={<Pdis />} />
                <Route path="/pdis/:userId" element={<PdiDetail />} />
                <Route path="/meu-pdi" element={<MyPdi />} />
                <Route path="/admin" element={<Admin />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </Suspense>
      </ThemeProvider>
    </AuthProvider>
  </TooltipProvider>
);

export default App;
