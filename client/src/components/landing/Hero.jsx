import {
  ArrowRightIcon,
  FileUpIcon,
  HardDriveIcon,
  UserRoundCheckIcon,
} from "lucide-react";
import HeroFloor from "./HeroFloor";
import HeroVisual from "./HeroVisual";
import LandingButton from "./LandingButton";

const FACTS = [
  { value: "1 GB", label: "free storage", icon: HardDriveIcon },
  { value: "500 MB", label: "for each file", icon: FileUpIcon },
  { value: "No account", label: "to send you files", icon: UserRoundCheckIcon },
];

const Hero = () => (
  <section
    id="top"
    className="relative isolate -mt-18 pt-18 overflow-x-clip lg:min-h-dvh grid items-center"
  >
    <HeroFloor />
    <div className="mx-auto w-full max-w-7xl px-5 md:px-8 pt-10 pb-16 lg:py-8 grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] items-center gap-12 lg:gap-10">
      <div>
        <p
          style={{ "--delay": "0.05s" }}
          className="landing-rise mb-6 flex items-center gap-2.5 text-sm font-semibold text-green-600"
        >
          <span
            aria-hidden="true"
            className="size-2 rounded-full bg-green-500"
          />
          Cloud storage and file sharing
        </p>
        <h1
          style={{ "--delay": "0.12s" }}
          className="landing-rise landing-title font-semibold text-slate-900"
        >
          Send files.
          <br />
          Collect files.
          <br />
          <span className="text-green-600">Keep them all in one place.</span>
        </h1>
        <p
          style={{ "--delay": "0.22s" }}
          className="landing-rise mt-7 max-w-lg text-lg lg:text-xl leading-relaxed text-slate-500 text-pretty"
        >
          Share a folder with a link, or ask others to upload straight into your
          drive.
        </p>
        <div
          style={{ "--delay": "0.32s" }}
          className="landing-rise mt-9 flex flex-wrap gap-3"
        >
          <LandingButton to="/register">
            Get started
            <ArrowRightIcon className="size-4" />
          </LandingButton>
          <LandingButton href="#features" variant="secondary">
            See features
          </LandingButton>
        </div>
        <dl
          style={{ "--delay": "0.44s" }}
          className="landing-rise mt-12 lg:mt-14 flex flex-wrap gap-x-8 gap-y-5"
        >
          {FACTS.map(({ value, label, icon: Icon }) => (
            <div key={label} className="flex items-center gap-3">
              <Icon className="size-6 text-slate-400" strokeWidth={1.5} />
              <div className="flex flex-col-reverse">
                <dt className="text-sm leading-5 text-slate-500">{label}</dt>
                <dd className="text-[15px] leading-5 font-semibold text-slate-900">
                  {value}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
      <HeroVisual />
    </div>
  </section>
);

export default Hero;
