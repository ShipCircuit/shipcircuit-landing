import { getTranslations } from "next-intl/server";
import { Footer, Header } from "@/components/chrome";
import { Alerts, Analytics, Tracking } from "@/components/scenes-core";
import { Hero, Intake, Statuses } from "@/components/scenes-intro";
import { Clients, Developers, Finale } from "@/components/scenes-outro";
import { Audience, Features, Manifesto, Roadmap } from "@/components/sections";
import { globeData } from "@/content/globe-data";
import { LandingRuntime } from "@/runtime/landing-runtime";

// Sections are synchronous components fed one translator: no async component sits directly inside an
// HTML element. Their order must match SCENES.
export default async function Page() {
  const t = await getTranslations();
  const data = globeData();
  const labels = data.places.map((place) => ({
    id: place.id,
    role: place.role,
    roleText: t(`places.roles.${place.role}`),
    text: t(`places.cities.${place.key}` as "places.cities.newark"),
  }));
  return (
    <>
      <Header t={t} />
      <LandingRuntime data={data} labels={labels} />
      <main id="main">
        <Hero t={t} />
        <Manifesto t={t} />
        <Statuses t={t} />
        <Intake t={t} />
        <Tracking t={t} />
        <Alerts t={t} />
        <Analytics t={t} />
        <Clients t={t} />
        <Features t={t} />
        <Audience t={t} />
        <Developers t={t} />
        <Roadmap t={t} />
        <Finale t={t} />
      </main>
      <Footer t={t} />
    </>
  );
}
