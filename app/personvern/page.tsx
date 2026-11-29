import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Personvern | DiscDrop",
  description:
    "Personvernerklæring for DiscDrop — hvordan vi håndterer dine personopplysninger.",
};

export default function PersonvernPage() {
  return (
    <div className="min-h-screen bg-dd-sand font-body text-dd-ink">
      <SiteHeader />

      <main className="mx-auto max-w-2xl px-4 pb-14 pt-6 md:px-8 md:pt-10">
        <h1 className="mb-2 font-display text-[40px] font-bold leading-none tracking-[-0.045em] md:text-6xl">
          Personvern&shy;erklæring
        </h1>
        <p className="mb-6 text-sm text-dd-muted">Sist oppdatert: Mars 2026</p>

        <div className="space-y-8 rounded-3xl bg-dd-paper p-5 md:p-8">
          <Section heading="Hvem vi er">
            <p>
              DiscDrop er en prissammenligningstjeneste for diskgolf drevet av{" "}
              <strong>Kviist Studio</strong>. Vi hjelper deg med å finne beste pris på
              disker fra norske butikker, inkludert frakt.
            </p>
            <p className="mt-3">
              Kontakt:{" "}
              <a
                href="mailto:kontakt@discdrop.net"
                className="text-dd-ink underline underline-offset-2 hover:opacity-80"
              >
                kontakt@discdrop.net
              </a>
            </p>
          </Section>

          <Section heading="Hvilke data vi samler inn">
            <p>
              Vi samler kun inn <strong>e-postadresser</strong> når du frivillig
              registrerer deg for prisvarslinger. Vi samler ikke inn personlig
              informasjon uten ditt samtykke, og vi samler ikke inn
              opplysninger om deg bare ved at du besøker nettsiden.
            </p>
          </Section>

          <Section heading="Hvordan vi bruker data">
            <p>
              E-postadresser brukes utelukkende til å sende de prisvarslene og
              nyhetsbrevene du selv har bedt om. Vi selger aldri data til
              tredjepart, og vi deler ikke opplysningene dine med andre aktører.
            </p>
          </Section>

          <Section heading="Informasjonskapsler (cookies)">
            <p>
              DiscDrop bruker <strong>Cloudflare Web Analytics</strong> for å
              se anonyme besøkstall og sidevisninger. Dette verktøyet bruker{" "}
              <strong>ingen informasjonskapsler</strong>, samler ikke inn
              personlig identifiserbar informasjon, og krever ikke samtykke.
              Dataene behandles anonymt og deles ikke videre.
            </p>
            <p className="mt-3">
              Vi bruker ingen sporings- eller reklamecookies, og vi setter ikke
              opp tredjeparts analyseverktøy som samler inn data om deg.
            </p>
          </Section>

          <Section heading="Affiliate-lenker">
            <p>
              DiscDrop bruker <strong>affiliate-lenker</strong> til norske
              butikker. Det betyr at vi kan tjene en liten provisjon når du
              kjøper via lenker på siden. Dette koster deg ingenting ekstra og
              påvirker ikke prisene du ser — prisene hentes direkte fra
              butikkene.
            </p>
          </Section>

          <Section heading="Dine rettigheter">
            <p>
              I henhold til personopplysningsloven og GDPR har du rett til:
            </p>
            <ul className="mt-3 space-y-1.5 pl-5 list-disc text-dd-ink-2">
              <li>Innsyn i hvilke opplysninger vi har om deg</li>
              <li>Retting av uriktige opplysninger</li>
              <li>Sletting av opplysningene dine</li>
              <li>Tilbaketrekking av samtykke når som helst</li>
            </ul>
            <p className="mt-4">
              Ta kontakt på{" "}
              <a
                href="mailto:kontakt@discdrop.net"
                className="text-dd-ink underline underline-offset-2 hover:opacity-80"
              >
                kontakt@discdrop.net
              </a>{" "}
              for å utøve dine rettigheter.
            </p>
          </Section>
        </div>
      </main>

      <SiteFooter className="mt-16" hideLink="personvern" />
    </div>
  );
}

function Section({
  heading,
  children,
}: {
  heading: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-2.5 font-display text-2xl font-bold tracking-[-0.035em] text-dd-ink">
        {heading}
      </h2>
      <div className="text-[15px] leading-relaxed text-dd-ink-2">{children}</div>
    </section>
  );
}
