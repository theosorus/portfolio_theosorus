// Local comparison page for the FIG. 5 head (eeg-lab.html, dev server only).
/* eslint-disable react-refresh/only-export-components -- a page entry, not a module to hot-reload */
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import i18next from 'i18next';
import { I18nextProvider } from 'react-i18next';
import './index.css';
import global_fr from './translations/fr/global.json';
import Backdrop from './components/Backdrop';
import BrainSignals from './components/BrainSignals';
import EegMap from './components/art/EegMap';
import HeadCanvas, { type HeadVariant } from './components/art/head3d/HeadCanvas';
import CapHead, { type CapVariant } from './components/art/head3d/CapHead';
import EegHead from './components/art/head3d/EegHead';
import { Fig, Label } from './components/ui/Design';

i18next.init({ interpolation: { escapeValue: false }, lng: 'fr', resources: { fr: { global: global_fr } } });

type Option = HeadVariant | CapVariant | 'map';

const NEW_OPTIONS: { id: CapVariant; letter: string; name: string; note: string }[] = [
  { id: 'mesh', letter: 'K', name: 'Maillage + filet + câbles (choisie)', note: 'Tête en maillage à facettes moins dense, casque en filet, électrodes en cylindres et câbles jusqu’à la nuque.' },
  { id: 'net', letter: 'G', name: 'Traits + filet', note: 'Traits verticaux sans transparence ; casque en sangles posées sur la tête, électrodes en petits cylindres.' },
  { id: 'cables', letter: 'H', name: 'Traits + filet + câbles', note: 'Comme G, avec un câble de chaque électrode enregistrée jusqu’au connecteur de la nuque.' },
  { id: 'shell', letter: 'I', name: 'Traits + bonnet', note: 'Bonnet en tissu modélisé au-dessus du crâne, côtelé, électrodes qui le traversent.' },
  { id: 'engraved', letter: 'J', name: 'Gravure', note: 'Traits plus épais là où tombe la lumière, filet fin et électrodes plates.' },
];

const OPTIONS: { id: Option; letter: string; name: string; note: string }[] = [
  ...NEW_OPTIONS,
  { id: 'points', letter: 'A', name: 'Scan 3D', note: 'Nuage de points éclairé, comme un scan 3D ; casque en points violets.' },
  { id: 'contours', letter: 'B', name: 'Courbes de niveau', note: 'Tranches horizontales, façon carte topographique ; casque en violet.' },
  { id: 'profiles', letter: 'C', name: 'Profils', note: "Tranches verticales d'une oreille à l'autre : chacune dessine le profil du visage." },
  { id: 'wire', letter: 'D', name: 'Maillage', note: 'Maillage à facettes, arêtes cachées retirées ; casque en arêtes violettes.' },
  { id: 'sculpt', letter: 'E', name: 'Sculpture', note: 'Facettes pleines éclairées, liseré violet ; casque teinté et ses sangles.' },
  { id: 'map', letter: 'F', name: 'Schéma 10-20 (actuel)', note: 'La version en ligne aujourd’hui : la tête vue de dessus.' },
];

const CHANNELS = ['Fp1', 'F3', 'C3', 'P3', 'O1', 'Fp2', 'F4', 'C4', 'P4', 'O2', 'Fz', 'Cz'];

/** The current 10-20 map, cycling on its own. */
const Map = () => {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setI((v) => (v + 1) % CHANNELS.length), 1400);
    return () => window.clearInterval(id);
  }, []);
  return <EegMap channels={CHANNELS} active={CHANNELS[i]} onPoint={() => {}} />;
};

const Lab = () => {
  const [inContext, setInContext] = useState<Option>('mesh');
  return (
    <main className="mx-auto max-w-7xl px-6 py-12">
      <Backdrop />
      <h1 className="section-title mb-3">Tête EEG · options</h1>
      <p className="mono mb-10 text-xs uppercase text-fg-muted">Page de comparaison locale, non publiée</p>

      <h2 className="mono mb-4 text-xs uppercase text-fg-muted">
        <span className="text-accent">/</span> Nouvelles : traits verticaux sans transparence, casque modélisé
      </h2>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {NEW_OPTIONS.map((o) => (
          <section key={o.id} className="panel p-5">
            <Label action={o.letter}>{o.name}</Label>
            <Fig caption={`OPTION ${o.letter}`} ratio="1 / 1" className="mt-4">
              <div className="absolute inset-0">{o.id === 'mesh' ? <EegHead /> : <CapHead variant={o.id} />}</div>
            </Fig>
            <p className="mt-3 text-sm text-fg-muted">{o.note}</p>
          </section>
        ))}
      </div>

      <h2 className="section-title mt-16 mb-6 text-[44px]">En situation</h2>
      <div className="mb-6 flex flex-wrap gap-1.5">
        {OPTIONS.map((o) => (
          <button key={o.id} type="button" className="chip" aria-pressed={inContext === o.id} onClick={() => setInContext(o.id)}>
            {o.letter} · {o.name}
          </button>
        ))}
      </div>
      <div className="w-[520px] max-w-full">
        <BrainSignals key={inContext} inset={inContext} />
      </div>
      <h2 className="mono mt-16 mb-4 text-xs uppercase text-fg-muted">
        <span className="text-accent">/</span> Précédentes
      </h2>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
        {OPTIONS.filter((o) => !NEW_OPTIONS.some((n) => n.id === o.id)).map((o) => (
          <section key={o.id} className="panel p-5">
            <Label action={o.letter}>{o.name}</Label>
            <Fig caption={`OPTION ${o.letter}`} ratio="1 / 1" className="mt-4">
              <div className="absolute inset-0">{o.id === 'map' ? <Map /> : <HeadCanvas variant={o.id as HeadVariant} />}</div>
            </Fig>
            <p className="mt-3 text-sm text-fg-muted">{o.note}</p>
          </section>
        ))}
      </div>

    </main>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nextProvider i18n={i18next}>
      <Lab />
    </I18nextProvider>
  </StrictMode>,
);
