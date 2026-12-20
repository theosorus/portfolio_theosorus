// The international 10-20 EEG layout, seen from above as in EEG software and
// papers: the head (nose at the top, ears on the sides), its reference lines,
// and the 19 electrodes. Positions are on a unit circle (the head outline),
// x to the right, y towards the nose.

const ELECTRODES: Record<string, [number, number]> = {
  Fp1: [-0.25, 0.76],
  Fp2: [0.25, 0.76],
  F7: [-0.65, 0.47],
  F3: [-0.33, 0.42],
  Fz: [0, 0.4],
  F4: [0.33, 0.42],
  F8: [0.65, 0.47],
  T3: [-0.8, 0],
  C3: [-0.4, 0],
  Cz: [0, 0],
  C4: [0.4, 0],
  T4: [0.8, 0],
  T5: [-0.65, -0.47],
  P3: [-0.33, -0.42],
  Pz: [0, -0.4],
  P4: [0.33, -0.42],
  T6: [0.65, -0.47],
  O1: [-0.25, -0.76],
  O2: [0.25, -0.76],
};

const CX = 50;
const CY = 53;
const R = 38;
const at = ([x, y]: [number, number]) => [CX + x * R, CY - y * R] as const;

interface EegMapProps {
  /** Electrodes that have a trace, in trace order. */
  channels: readonly string[];
  /** Name of the highlighted electrode. */
  active: string | null;
  /** Pointing at a recorded electrode highlights its trace. */
  onPoint: (name: string | null) => void;
}

const EegMap = ({ channels, active, onPoint }: EegMapProps) => (
  <svg className="eeg-map" viewBox="0 0 100 100" aria-hidden onPointerLeave={() => onPoint(null)}>
    {/* Reference lines: the ring through Fp, T and O, and the two midlines. */}
    <circle className="eeg-map__guide" cx={CX} cy={CY} r={R * 0.8} />
    <line className="eeg-map__guide" x1={CX} y1={CY - R} x2={CX} y2={CY + R} />
    <line className="eeg-map__guide" x1={CX - R} y1={CY} x2={CX + R} y2={CY} />

    {/* Head, nose and ears. */}
    <circle className="eeg-map__head" cx={CX} cy={CY} r={R} />
    <path className="eeg-map__head" d={`M${CX - 6} ${CY - R + 0.5} L${CX} ${CY - R - 7} L${CX + 6} ${CY - R + 0.5}`} />
    <path className="eeg-map__head" d={`M${CX - R + 0.3} ${CY - 7} C${CX - R - 5} ${CY - 5.5} ${CX - R - 5} ${CY + 5.5} ${CX - R + 0.3} ${CY + 7}`} />
    <path className="eeg-map__head" d={`M${CX + R - 0.3} ${CY - 7} C${CX + R + 5} ${CY - 5.5} ${CX + R + 5} ${CY + 5.5} ${CX + R - 0.3} ${CY + 7}`} />

    {Object.entries(ELECTRODES).map(([name, pos]) => {
      const [x, y] = at(pos);
      const recorded = channels.includes(name);
      const on = name === active;
      return (
        <g
          key={name}
          className={`eeg-map__electrode${recorded ? ' is-recorded' : ''}${on ? ' is-active' : ''}`}
          onPointerEnter={recorded ? () => onPoint(name) : undefined}
        >
          {on && <circle className="eeg-map__pulse" cx={x} cy={y} r={4} />}
          <circle cx={x} cy={y} r={recorded ? 3.4 : 2.6} />
        </g>
      );
    })}
  </svg>
);

export default EegMap;
