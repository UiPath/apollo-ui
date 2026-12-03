"use client";

import {
  Stepper,
  StepperContent,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperSeparator,
  StepperTitle,
} from "@/components/ui/stepper";
import { useVertexTranslation } from "@/lib/vertex-translation";
import type { ApprovalStep } from "./supplier-conversations";

/** The current step, else the first pending one, else past the end. */
function activeStepOf(steps: readonly ApprovalStep[]): number {
  const current = steps.findIndex((step) => step.state === "current");
  if (current !== -1) return current;
  const pending = steps.findIndex((step) => step.state === "pending");
  return pending === -1 ? steps.length : pending;
}

interface ApprovalStepsProps {
  steps: readonly ApprovalStep[];
}

export function ApprovalSteps({ steps }: ApprovalStepsProps) {
  const { t } = useVertexTranslation();

  return (
    <Stepper orientation="vertical" activeStep={activeStepOf(steps)}>
      {steps.map((step, i) => {
        const last = i === steps.length - 1;

        return (
          <StepperItem
            key={step.title}
            step={i}
            completed={step.state === "done"}
            className="flex-row gap-3"
          >
            <div className="flex flex-col items-center" aria-hidden>
              <StepperIndicator className="size-6 text-xs" />
              {!last && <StepperSeparator className="ms-0 min-h-4" />}
            </div>
            <StepperContent className={last ? "pb-0" : "pb-4"}>
              <StepperTitle>
                {step.title}
                {step.state === "current" && (
                  <span className="sr-only">
                    {t("supplier_comms_current_step")}
                  </span>
                )}
              </StepperTitle>
              <StepperDescription className="text-sm">
                {step.sub}
              </StepperDescription>
            </StepperContent>
          </StepperItem>
        );
      })}
    </Stepper>
  );
}
