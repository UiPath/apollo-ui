import { getLucideIcon } from '../../../utils/lucide';
import { ServiceIconFallback } from './service-icon-fallback';

/**
 * Loaded on demand by `ServiceIcon`: it reaches every lucide icon by name, which is too large for
 * the chat's initial chunk, so the set lives in this module's chunk.
 */
export default function LucideIcon({ icon }: { icon: string }) {
  const Icon = getLucideIcon(icon);

  if (!Icon) {
    return <ServiceIconFallback icon={icon} />;
  }

  return <Icon aria-hidden="true" data-icon={icon} />;
}
