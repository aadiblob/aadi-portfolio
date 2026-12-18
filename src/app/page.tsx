import { AircraftCFDSection } from "@/components/AircraftCFDSection";
import { BedFrameSection } from "@/components/BedFrameSection";
import { CoffeeMakerSection } from "@/components/CoffeeMakerSection";
import { ContactFooter } from "@/components/ContactFooter";
import { DesignPractice } from "@/components/DesignPractice";
import { HeroProfile } from "@/components/HeroProfile";
import { Navigation } from "@/components/Navigation";
import { ScrollProgress } from "@/components/ScrollProgress";
import { SuperchargerSpotlight } from "@/components/SuperchargerSpotlight";
import { SelectedWork } from "@/components/SelectedWork";
import { WheelSpotlight } from "@/components/WheelSpotlight";
import { WheelUnifiedViewer } from "@/components/WheelUnifiedViewer";

export default function Home() {
  return (
    <main id="top">
      <ScrollProgress />
      <Navigation />
      <HeroProfile />
      <DesignPractice />
      <SelectedWork />
      <WheelSpotlight />
      <WheelUnifiedViewer />
      <SuperchargerSpotlight />
      <CoffeeMakerSection />
      <AircraftCFDSection />
      <BedFrameSection />
      <ContactFooter />
    </main>
  );
}
