import { ArrowRightIcon } from "lucide-react";
import LandingButton from "./LandingButton";
import { useReveal } from "./useReveal";
import { useScene } from "./useScene";

const LastCall = () => {
  const revealRef = useReveal();
  const { containerRef } = useScene(async () => {
    const { createLogoScene } = await import("./scenes/logoScene");
    return createLogoScene;
  });

  return (
    <section ref={revealRef} className="px-3 md:px-6 pb-6">
      <div className="mx-auto max-w-360 rounded-[2rem] bg-green-950 overflow-hidden grid lg:grid-cols-2 items-center">
        <div className="px-6 pt-14 md:px-14 lg:py-28">
          <h2
            data-reveal
            className="landing-heading font-semibold text-white text-balance"
          >
            Give your files a better home.
          </h2>
          <p
            data-reveal
            className="mt-5 max-w-md text-lg leading-relaxed text-white/70"
          >
            Create an account and share your first file today. The first 1 GB is
            free.
          </p>
          <div data-reveal className="mt-9">
            <LandingButton to="/register" variant="light">
              Get started
              <ArrowRightIcon className="size-4" />
            </LandingButton>
          </div>
        </div>
        <div
          ref={containerRef}
          aria-hidden="true"
          className="relative h-80 md:h-105 lg:h-full lg:min-h-130"
        />
      </div>
    </section>
  );
};

export default LastCall;
