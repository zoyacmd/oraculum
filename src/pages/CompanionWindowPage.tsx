import { useEffect } from 'react';
import { EnchantedCatCompanion } from '../components/companion/EnchantedCatCompanion';

/**
 * Dedicated transparent, frameless route loaded inside Electron's independent
 * always-on-top desktop companion window (`/companion`).
 */
export function CompanionWindowPage() {
  useEffect(() => {
    document.documentElement.classList.add('companion-transparent-window');
    return () => {
      document.documentElement.classList.remove('companion-transparent-window');
    };
  }, []);

  return (
    <EnchantedCatCompanion
      standaloneWindow
      onOpenNotifications={() => {
        if (window.oraculumDesktop) {
          window.oraculumDesktop.openMainWindow('/observatory');
        }
      }}
    />
  );
}
