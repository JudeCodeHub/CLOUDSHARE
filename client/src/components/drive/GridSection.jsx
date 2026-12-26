import { SectionLabel } from "../ui/SectionLabel";

const GridSection = ({ title, children }) => (
  <section>
    <SectionLabel>{title}</SectionLabel>
    <div className="grid grid-cols-1 @md:grid-cols-2 @2xl:grid-cols-3 @4xl:grid-cols-4 gap-4">
      {children}
    </div>
  </section>
);

export default GridSection;
