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
        <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-10 md:order-1">
            <HeroSection userName={userName} />
            <DepartureBoard />
            <CommunityFeed />
            <NewsRadar />
            <CalendarSection />
          </div>

          <aside className="md:sticky md:top-24 md:order-2 md:self-start">
            <BirthdayBlock />
          </aside>
        </div>
      </main>
      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        Conectando pessoas, culturas e destinos · Gondwana Brasil
      </footer>
    </div>
  );
}
