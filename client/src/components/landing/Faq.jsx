import { useId, useState } from "react";
import { PlusIcon } from "lucide-react";
import SectionHeading from "./SectionHeading";
import { useReveal } from "./useReveal";

const QUESTIONS = [
  {
    question: "Do people need an account to send me files?",
    answer:
      "No. You create a file request and send them the link. They open it, pick their files and upload. Everything lands in the folder you chose.",
  },
  {
    question: "How much can I store for free?",
    answer: "1 GB in total, and each file can be up to 100 MB.",
  },
  {
    question: "Can I control who opens a shared link?",
    answer:
      "Yes. You can set a password, an end date and a download limit. You can also turn a link off at any time.",
  },
  {
    question: "What happens when I delete something?",
    answer:
      "It moves to the trash and stays there until you restore it or delete it for good.",
  },
  {
    question: "Does the AI read my files?",
    answer:
      "No. It only works with the names and details of your files and folders, never with what is inside them. It also can't delete anything.",
  },
  {
    question: "Does it work on my phone?",
    answer:
      "Yes, in the browser. There is nothing to install, and there is a dark mode too.",
  },
];

const Question = ({ question, answer, isOpen, onToggle }) => {
  const answerId = useId();
  return (
    <li data-reveal className="border-b border-slate-200">
      <h3>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={answerId}
          onClick={onToggle}
          className="w-full flex items-center justify-between gap-6 py-6 text-left text-lg font-semibold text-slate-900 hover:text-green-600 cursor-pointer transition-colors"
        >
          {question}
          <PlusIcon
            className={`size-5 shrink-0 text-green-600 transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`}
          />
        </button>
      </h3>
      <div
        id={answerId}
        inert={!isOpen}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
      >
        <p className="overflow-hidden max-w-xl text-base leading-relaxed text-slate-500">
          {answer}
          <span className="block h-6" />
        </p>
      </div>
    </li>
  );
};

const Faq = () => {
  const revealRef = useReveal();
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="faq" ref={revealRef} className="scroll-mt-18 py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-8 grid lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-10 lg:gap-20 items-start">
        <SectionHeading
          label="FAQ"
          title="Good questions, short answers."
          className="lg:sticky lg:top-32"
        />
        <ul className="border-t border-slate-200">
          {QUESTIONS.map((item, i) => (
            <Question
              key={item.question}
              {...item}
              isOpen={i === openIndex}
              onToggle={() => setOpenIndex(i === openIndex ? null : i)}
            />
          ))}
        </ul>
      </div>
    </section>
  );
};

export default Faq;
