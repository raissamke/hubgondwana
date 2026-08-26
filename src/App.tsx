import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { BrowserRouter, Route, Routes } from "react-router-dom";

import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import Admin from "./pages/Admin";
import Documents from "./pages/Documents";
import DocumentReport from "./pages/DocumentReport";

import Hub from "./pages/Hub";
import Index from "./pages/Index";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import Onboarding from "./pages/Onboarding";
import Platform from "./pages/Platform";
import PdfLibrary from "./pages/PdfLibrary";
import PdiDetail from "./pages/PdiDetail";
import Pdis from "./pages/Pdis";
import MyPdi from "./pages/MyPdi";
import Profile from "./pages/Profile";
import RoomReservations from "./pages/RoomReservations";
import Team from "./pages/Team";

const App = () => (
  <TooltipProvider>
    <AuthProvider>
      <Toaster />
      <Sonner />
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
    </AuthProvider>
  </TooltipProvider>
);

export default App;
