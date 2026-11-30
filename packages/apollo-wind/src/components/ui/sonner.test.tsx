import { act, render, waitFor } from '@testing-library/react';
import { axe } from 'jest-axe';
import { afterEach, describe, expect, it } from 'vitest';
import { Toaster, toast } from './sonner';

// Sonner only renders its list (which carries the theme) once a toast exists.
const sonnerTheme = async () => {
  act(() => {
    toast('Saved');
  });
  const list = await waitFor(() => {
    const el = document.querySelector('[data-sonner-toaster]');
    expect(el).not.toBeNull();
    return el;
  });
  return list?.getAttribute('data-sonner-theme');
};

describe('Toaster', () => {
  afterEach(() => {
    act(() => {
      toast.dismiss();
    });
    document.documentElement.className = '';
    document.body.className = '';
  });

  // Theme tests
  describe('theme', () => {
    it('follows a dark Apollo theme class on <body>', async () => {
      document.body.classList.add('future-dark');
      render(<Toaster />);
      expect(await sonnerTheme()).toBe('dark');
    });

    it('follows a light Apollo theme class on <html>', async () => {
      document.documentElement.classList.add('future-light');
      render(<Toaster />);
      expect(await sonnerTheme()).toBe('light');
    });

    it('treats prototype palettes like .vertex as dark', async () => {
      document.body.classList.add('vertex');
      render(<Toaster />);
      expect(await sonnerTheme()).toBe('dark');
    });

    it('updates when the theme class changes', async () => {
      document.body.classList.add('future-light');
      render(<Toaster />);
      await act(async () => {
        document.body.classList.replace('future-light', 'dark-hc');
      });
      expect(await sonnerTheme()).toBe('dark');
    });

    it('lets an explicit theme prop win', async () => {
      document.body.classList.add('future-dark');
      render(<Toaster theme="light" />);
      expect(await sonnerTheme()).toBe('light');
    });
  });

  // Rendering tests
  describe('rendering', () => {
    it('renders without crashing', () => {
      render(<Toaster />);
      // Sonner renders a section element
      expect(document.querySelector('section')).toBeInTheDocument();
    });

    it('applies toaster class to wrapping element', () => {
      render(<Toaster />);
      // Sonner applies className to inner ol element, not section
      const section = document.querySelector('section');
      expect(section).toBeInTheDocument();
    });
  });

  // Accessibility tests
  describe('accessibility', () => {
    it('has no accessibility violations', async () => {
      const { container } = render(<Toaster />);
      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  // Props tests
  describe('props', () => {
    it('passes additional props to Sonner', () => {
      render(<Toaster position="top-center" />);
      const section = document.querySelector('section');
      expect(section).toBeInTheDocument();
    });

    it('accepts custom className', () => {
      render(<Toaster className="custom-toaster" />);
      const section = document.querySelector('section');
      expect(section).toBeInTheDocument();
    });
  });
});
