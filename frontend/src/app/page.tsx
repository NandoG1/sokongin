import { ClosingCta } from "@/components/landing/ClosingCta";
import { Faq } from "@/components/landing/Faq";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { Values } from "@/components/landing/Values";

export default function LandingPage() {
  return (
    <>
      <a href="#konten" className="skip-link">
        Lewati ke konten
      </a>
      <SiteHeader />
      <main id="konten">
        <Hero />
        <HowItWorks />
        <Values />
        <Faq />
        <ClosingCta />
      </main>
      <SiteFooter />
    </>
  );
}
