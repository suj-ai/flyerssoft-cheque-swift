import { CircleCheckIcon, InfoIcon, OctagonXIcon, TriangleAlertIcon } from 'lucide-react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { useThemeStore } from '@/lib/theme/theme-store';
import { OrbitLoader } from './orbit-loader';

/**
 * Toaster: overlay panel, elevation-2, stacked bottom-right, polite live region. Motion is Sonner's
 * own (400ms ease, swipe to dismiss): cohesive with the component, so it is not overridden.
 * Use for confirmations and transient errors. Errors the user must fix go inline (Alert / field).
 */
function Toaster(props: ToasterProps) {
  const theme = useThemeStore((state) => state.theme);

  return (
    <Sonner
      theme={theme}
      position="bottom-right"
      visibleToasts={4}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4 text-success" />,
        info: <InfoIcon className="size-4 text-info" />,
        warning: <TriangleAlertIcon className="size-4 text-warning" />,
        error: <OctagonXIcon className="size-4 text-danger" />,
        loading: <OrbitLoader size={16} tone="accent" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            'group toast font-sans! rounded-md! border-0! bg-surface-overlay! text-ink! shadow-elevation-2! gap-3!',
          title: 'text-body! font-medium!',
          description: 'text-small! text-ink-muted!',
          actionButton: 'bg-action! text-on-action! rounded-xs! font-medium!',
          cancelButton: 'bg-surface-sunken! text-ink! rounded-xs!',
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
