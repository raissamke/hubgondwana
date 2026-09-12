const HERO_IMAGE =
  "https://www.gondwanabrasil.com.br/wp-content/uploads/2026/03/140-Albori-Gondwana-Ekoa-Park-Dezembro-2025-2-scaled.jpg";

type HeroSectionProps = {
  userName: string;
};

export function HeroSection({ userName }: HeroSectionProps) {
  const firstName = userName.split(" ")[0] || "Explorador";

  return (
    <section className="hub-hero animate-fade-in">
      <img
        src={HERO_IMAGE}
        alt="Equipe Gondwana reunida no Ekoa Park"
        className="h-[340px] w-full object-cover sm:h-[420px] lg:h-[480px]"
        loading="eager"
      />
      <div className="absolute inset-0 z-10 flex flex-col justify-end p-6 sm:p-10 lg:p-14">
        <p className="boarding-label text-primary-foreground/70">
          Terminal Interno · Gondwana Brasil
        </p>
        <h1 className="mt-2 font-display text-4xl leading-tight text-primary-foreground sm:text-5xl lg:text-6xl">
          Boas-vindas, {firstName} ✈️
        </h1>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-primary-foreground/80 sm:text-lg">
          O Brasil que a gente chama de casa.
        </p>
      </div>
    </section>
  );
}
