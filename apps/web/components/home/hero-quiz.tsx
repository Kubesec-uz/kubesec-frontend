"use client";

import { QuizOption, QuizOptions, StepProgress, type StepState } from "@kubesec/ui";
import { useState } from "react";
import { heroQuiz } from "@/lib/content/home";

const STEPS: StepState[] = ["done", "done", "current", "todo", "todo", "todo", "todo", "todo"];

/** The hero's sample question: choosing an answer marks it right (green) or wrong (red). */
export function HeroQuiz({ counter, question }: { counter: string; question: string }) {
  const [answer, setAnswer] = useState<string>();
  return (
    <div className="flex flex-col gap-3.5 px-[18px] py-5">
      <StepProgress steps={STEPS} doneColor="accent" label={counter} />
      <span className="text-13 text-accent text-center">{counter}</span>
      <p id="hero-question" className="text-16 text-fg m-0 leading-[1.5] font-medium">
        {question}
      </p>
      <QuizOptions value={answer} onValueChange={setAnswer} aria-labelledby="hero-question">
        {heroQuiz.options.map((option) => (
          <QuizOption
            key={option}
            value={option}
            size="sm"
            result={option === heroQuiz.correct ? "correct" : "wrong"}
          >
            {option}
          </QuizOption>
        ))}
      </QuizOptions>
    </div>
  );
}
