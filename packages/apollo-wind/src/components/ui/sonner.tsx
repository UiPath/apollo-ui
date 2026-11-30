'use client';

import { CircleCheck, Info, LoaderCircle, OctagonX, TriangleAlert } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { Toaster as Sonner, toast } from 'sonner';

type ToasterProps = React.ComponentProps<typeof Sonner>;
type ToasterTheme = NonNullable<ToasterProps['theme']>;

// Apollo themes are classes on <html>/<body>; the same set as the `dark` variant in tailwind.consumer.css.
const DARK_THEMES = ['dark', 'dark-hc', 'future-dark'];
const LIGHT_THEMES = ['light', 'light-hc', 'future-light'];

function readTheme(): ToasterTheme {
  const roots = [document.documentElement, document.body].filter(Boolean);
  const has = (themes: string[]) =>
    roots.some((el) => themes.some((t) => el.classList.contains(t)));
  if (has(DARK_THEMES)) return 'dark';
  if (has(LIGHT_THEMES)) return 'light';
  return 'system';
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  for (const el of [document.documentElement, document.body].filter(Boolean)) {
    observer.observe(el, { attributes: true, attributeFilter: ['class'] });
  }
  return () => observer.disconnect();
}

const useApolloTheme = () => useSyncExternalStore(subscribe, readTheme, () => 'system' as const);

const Toaster = ({ ...props }: ToasterProps) => {
  const theme = useApolloTheme();

  return (
    <Sonner
      data-slot="sonner"
      theme={theme}
      className="toaster group"
      icons={{
        success: <CircleCheck className="h-4 w-4" />,
        info: <Info className="h-4 w-4" />,
        warning: <TriangleAlert className="h-4 w-4" />,
        error: <OctagonX className="h-4 w-4" />,
        loading: <LoaderCircle className="h-4 w-4 animate-spin" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            'group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg',
          description: 'group-[.toast]:text-muted-foreground',
          actionButton: 'group-[.toast]:bg-primary group-[.toast]:text-primary-foreground',
          cancelButton: 'group-[.toast]:bg-muted group-[.toast]:text-muted-foreground',
        },
      }}
      {...props}
    />
  );
};

export { toast, Toaster };
