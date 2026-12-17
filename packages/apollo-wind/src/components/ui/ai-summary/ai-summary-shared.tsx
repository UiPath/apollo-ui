import { cn } from '@/lib/index';

// The agent gradient tokens are pale tints meant for backgrounds, so white text on them is unreadable.
// Only the white-text badge and the text color use a custom value; the card border and tint use the
// agent gradient tokens so they follow every theme.
export function SparkleIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="currentColor" className={cn('shrink-0', className)}>
      <path d="M12.983 21.186a1 1 0 0 1-1.966 0 10 10 0 0 0-8.203-8.203 1 1 0 0 1 0-1.966 10 10 0 0 0 8.203-8.203 1 1 0 0 1 1.966 0 10 10 0 0 0 8.203 8.203 1 1 0 0 1 0 1.966 10 10 0 0 0-8.203 8.203" />
    </svg>
  );
}

// The card is tinted, so the ghost hover (bg-accent) barely shows on it. A card-colored square reads.
export const ICON_BUTTON_CLASS = 'hover:bg-card hover:text-foreground hover:shadow-xs';

export const AI_PALETTE = [
  '[--ai-start:#6c5aef] [--ai-end:#0a7f91] [--ai-text:#5846d6]',
  'dark:[--ai-text:#b9afff]',
].join(' ');
