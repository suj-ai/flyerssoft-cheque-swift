import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * tailwind-merge must know the design system's custom type scale (globals.css › --text-*).
 * Without this it treats `text-body` like a colour and drops `text-on-action` from the same
 * element, leaving dark labels on violet buttons.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        {
          text: [
            'display',
            'h1',
            'h2',
            'h3',
            'body-lg',
            'body',
            'small',
            'label',
            'metric',
            'code',
          ],
        },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
