'use client';

import { CircleCheck, Info, LoaderCircle, OctagonX, TriangleAlert } from 'lucide-react';
import { Toaster as Sonner, toast } from 'sonner';
import { THEMES, themeRoots, useThemeClass } from '@/lib/theme';

type ToasterProps = React.ComponentProps<typeof Sonner>;
type ToasterTheme = NonNullable<ToasterProps['theme']>;

function readTheme(): ToasterTheme {
  const matches = (selector: string) => themeRoots().some((el) => el.matches(selector));
  if (matches(THEMES.dark)) return 'dark';
  if (matches(THEMES.light)) return 'light';
  return 'system';
}

const Toaster = ({ ...props }: ToasterProps) => {
  const theme = useThemeClass(readTheme, 'system');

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
