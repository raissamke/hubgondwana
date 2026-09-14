import { useAuth } from "@/contexts/AuthContext";
import { HubNavbar } from "@/components/hub/HubNavbar";
import { HeroSection } from "@/components/hub/HeroSection";
import { DepartureBoard } from "@/components/hub/DepartureBoard";
import { NewsRadar } from "@/components/hub/NewsRadar";
import { BirthdayBlock } from "@/components/hub/BirthdayBlock";
import { CommunityFeed } from "@/components/hub/CommunityFeed";
import { CalendarSection } from "@/components/hub/CalendarSection";
import { HubTutorialDialog } from "@/components/hub/HubTutorialDialog";

export default function Hub() {
  const { profile } = useAuth();
  const userName = profile?.name ?? profile?.email ?? "Explorador";

  return (
    <div className="min-h-screen bg-background">
      <HubTutorialDialog />
      <HubNavbar />
      <main className="container max-w-6xl py-8 pb-20">
        <div className="space-y-10">
          <HeroSection userName={userName} />

          {/* No celular, o card fica no fluxo normal, logo abaixo da foto.
              A partir de md, ele vira fixo de verdade (position: fixed): não
              é um "sticky" que acompanha o scroll e some lá embaixo, é uma
              posição travada no canto da tela, sempre visível, do início ao
              fim da página, do lado de onde a foto de boas-vindas aparece. */}
          <div className="static md:fixed md:top-24 md:right-6 md:z-40 md:w-80">
            <BirthdayBlock />
          </div>

          <DepartureBoard />
          <CommunityFeed />
          <NewsRadar />
          <CalendarSection />
        </div>
      </main>
      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        Conectando pessoas, culturas e destinos · Gondwana Brasil
      </footer>
    </div>
  );
}
