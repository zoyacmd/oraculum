import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ConstellationDivider,
  StarfieldBackdrop,
  TavernSignIllustration,
} from '../components/celestial/CelestialArt';
import { Button } from '../components/ui/Button';

export function OpeningScreen() {
  const { profile, updateProfile } = useApp();
  const navigate = useNavigate();
  const [entering, setEntering] = useState(false);

  const handleEnter = async (skipOnboarding = false) => {
    setEntering(true);
    try {
      await updateProfile({
        hasSeenOpening: true,
        ...(skipOnboarding ? { onboardingCompleted: true } : {}),
      });
      const destination =
        skipOnboarding || profile?.onboardingCompleted ? '/observatory' : '/onboarding';
      window.setTimeout(() => {
        navigate(destination, { replace: true });
      }, 240);
    } catch {
      setEntering(false);
    }
  };

  return (
    <div
      className={`stardust-overlay relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden px-5 py-12 transition-opacity duration-300 ${
        entering ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(ellipse 80% 60% at 22% 20%, rgba(155, 134, 207, 0.22), transparent 62%), radial-gradient(ellipse 70% 55% at 82% 28%, rgba(184, 212, 232, 0.16), transparent 60%), radial-gradient(ellipse 65% 50% at 50% 85%, rgba(216, 167, 184, 0.12), transparent 65%), radial-gradient(circle at 50% 25%, #172240 0%, #0E1326 68%, #090C18 100%)',
        color: '#E5E9F2',
      }}
    >
      <img
        src="/art/observatory-cat.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-20 mix-blend-screen"
      />
      <StarfieldBackdrop dense />

      <div className="relative z-10 mx-auto flex w-full max-w-xl flex-col items-center text-center">
        <TavernSignIllustration />

        <div className="mt-9 w-full max-w-md space-y-4">
          <ConstellationDivider />

          <p className="font-heading text-xl leading-relaxed sm:text-2xl" style={{ color: '#E8DFC9' }}>
            A quiet refuge beneath the midnight sky.
          </p>
          <p className="text-sm leading-relaxed sm:text-base" style={{ color: '#C8DDEB' }}>
            Step inside to tend your journals, studies, wellbeing, finances, and small daily quests
            at your own pace — without noise, pressure, or punishment.
          </p>
        </div>

        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
          <Button
            size="lg"
            variant="primary"
            onClick={() => handleEnter(false)}
            disabled={entering}
            icon={<Sparkles className="h-4 w-4" />}
            className="shadow-lg"
          >
            {profile?.onboardingCompleted ? 'Return to The Observatory' : 'Enter the Tavern'}
            <ArrowRight className="h-4 w-4" />
          </Button>

          {!profile?.onboardingCompleted && (
            <button
              type="button"
              onClick={() => handleEnter(true)}
              disabled={entering}
              className="cursor-pointer px-4 py-2 text-xs underline-offset-4 transition-colors hover:underline"
              style={{ color: '#C8DDEB' }}
            >
              Skip setup & go straight to Observatory
            </button>
          )}
        </div>

        <p className="mt-10 text-[11px] tracking-widest uppercase" style={{ color: '#93A4C3' }}>
          Private Local Storage · No Account Required
        </p>
      </div>
    </div>
  );
}
