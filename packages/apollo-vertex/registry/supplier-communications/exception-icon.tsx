import { cn } from "@/lib/utils";
import {
  EXCEPTION_TONE_COLOR,
  EXCEPTION_TONE_ICON,
  type ExceptionTone,
} from "./status-tone";

interface ExceptionIconProps {
  tone: ExceptionTone;
  /** Without a label, the icon is decorative. */
  label?: string;
}

export function ExceptionIcon({ tone, label }: ExceptionIconProps) {
  const Icon = EXCEPTION_TONE_ICON[tone];
  const className = cn("size-3.5 shrink-0", EXCEPTION_TONE_COLOR[tone]);
  if (label == null) return <Icon aria-hidden className={className} />;

  return (
    <Icon role="img" aria-label={label} className={className}>
      <title>{label}</title>
    </Icon>
  );
}
