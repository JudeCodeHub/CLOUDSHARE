import { useEffect } from "react";
import Faq from "../components/landing/Faq";
import Features from "../components/landing/Features";
import Hero from "../components/landing/Hero";
import HowItWorks from "../components/landing/HowItWorks";
import LandingFooter from "../components/landing/LandingFooter";
import LandingNav from "../components/landing/LandingNav";
import LastCall from "../components/landing/LastCall";
import Pricing from "../components/landing/Pricing";
import "../components/landing/landing.css";

const Landing = () => {
  useEffect(() => {
    document.title = "CloudShare - Store, share and collect files";
  }, []);

  return (
    <div className="landing min-h-screen bg-slate-50 text-slate-900">
      <LandingNav />
      <main>
        <Hero />
        <Features />
        <HowItWorks />
        <Pricing />
        <Faq />
        <LastCall />
      </main>
      <LandingFooter />
    </div>
  );
};

export default Landing;
