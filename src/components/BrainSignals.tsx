import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Waves from './art/Waves';
import EegMap from './art/EegMap';
import HeadCanvas, { type HeadVariant } from './art/head3d/HeadCanvas';
import CapHead, { type CapVariant } from './art/head3d/CapHead';
import EegHead from './art/head3d/EegHead';
import { Fig, Label } from './ui/Design';
import { SlidersIcon } from './ui/Icons';
import { newSeed } from '../lib/random';

/** Traces shown, in a usual EEG display order: left chain, right chain, midline. */
const CHANNELS = ['Fp1', 'F3', 'C3', 'P3', 'O1', 'Fp2', 'F4', 'C4', 'P4', 'O2', 'Fz', 'Cz'] as const;
const CAP_VARIANTS: CapVariant[] = ['net', 'cables', 'shell', 'engraved', 'mesh'];
/** Time each channel stays highlighted when nobody points at the map, in ms. */
const CYCLE = 1400;

/**
 * Brain-signal traces (FIG. 2 of portfolio_v2) laid out like an EEG viewer,
 * next to the CNES entry they illustrate. In the corner, the 10-20 electrode
 * map: one electrode lights up at a time with its trace, and pointing at an
 * electrode shows its own. The sliders button draws a new set of traces.
 */
interface BrainSignalsProps {
  className?: string;
  /** What the corner shows: the 10-20 map, or a turning 3D head drawn one of several ways. */
  inset?: 'map' | HeadVariant | CapVariant;
}

const BrainSignals = ({ className = '', inset = 'mesh' }: BrainSignalsProps) => {
  const [t] = useTranslation('global');
  const [seed, setSeed] = useState(7);
  const [turn, setTurn] = useState(0);
  const [pointed, setPointed] = useState<string | null>(null);
  const redraw = t('career.signals.redraw');

  useEffect(() => {
    if (pointed || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setTurn((i) => (i + 1) % CHANNELS.length), CYCLE);
    return () => window.clearInterval(id);
  }, [pointed]);

  const active = pointed ?? CHANNELS[turn];
  const point = (name: string | null) => {
    // Carry on from the electrode that was pointed at.
    if (!name && pointed) setTurn(CHANNELS.indexOf(pointed as (typeof CHANNELS)[number]));
    setPointed(name);
  };

  return (
    <div className={className}>
      <Label>{t('aboutme.working_on_title')}</Label>
      <Fig
        caption={`FIG. 5 · ${t('career.signals.caption')}`}
        ratio="16 / 9"
        className="mt-4"
        barEnd={
          <button type="button" className="fig__icon" onClick={() => setSeed(newSeed())} aria-label={redraw} title={redraw}>
            <SlidersIcon />
          </button>
        }
      >
        <Waves seed={seed} labels={CHANNELS} active={CHANNELS.indexOf(active as (typeof CHANNELS)[number])} />
        {/* Where the traces come from: the electrodes on the head. */}
        <div className={`eeg-inset${inset === 'map' ? '' : ' eeg-inset--head'}`}>
          <span className="eeg-inset__bar">
            <span>EEG · 10-20</span>
            <span className="eeg-inset__channel">{active}</span>
          </span>
          {inset === 'mesh' ? (
            <EegHead active={active} />
          ) : inset === 'map' ? (
            <EegMap channels={CHANNELS} active={active} onPoint={point} />
          ) : CAP_VARIANTS.includes(inset as CapVariant) ? (
            <CapHead variant={inset as CapVariant} active={active} />
          ) : (
            <HeadCanvas variant={inset as HeadVariant} active={active} />
          )}
        </div>
      </Fig>
      <p className="typeline mt-4 text-fg-muted">
        <span className="square" aria-hidden />
        <span>{t('career.signals.note')}</span>
      </p>
    </div>
  );
};

export default BrainSignals;
