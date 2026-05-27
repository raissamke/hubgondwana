import { useAuth } from "@/contexts/AuthContext";
import { HubNavbar } from "@/components/hub/HubNavbar";
import { HeroSection } from "@/components/hub/HeroSection";
import { DepartureBoard } from "@/components/hub/DepartureBoard";
import { NewsRadar } from "@/components/hub/NewsRadar";
import { BirthdayBar } from "@/components/hub/BirthdayBar";
import { CommunityFeed } from "@/components/hub/CommunityFeed";
import { CalendarSection } from "@/components/hub/CalendarSection";
import { CrewRanking } from "@/components/hub/CrewRanking";
import { HubTutorialDialog } from "@/components/hub/HubTutorialDialog";

export default function Hub() {
  const { profile } = useAuth();
  const userName = profile?.name ?? profile?.email ?? "Explorador";

  return (
    <div className="min-h-screen bg-background">
      <HubTutorialDialog />
      <HubNavbar />
      <main className="container max-w-5xl space-y-10 py-8 pb-20">
        <HeroSection userName={userName} />
        <DepartureBoard />
        <NewsRadar />
        <BirthdayBar />
        <CrewRanking />
        <CommunityFeed />
        <CalendarSection />
      </main>
      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        Conectando pessoas, culturas e destinos · Gondwana Brasil
      </footer>
    </div>
  );
}
