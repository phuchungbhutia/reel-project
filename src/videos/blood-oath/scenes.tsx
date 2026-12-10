import React from "react";
import type { BloodOathShot } from "./timing.generated";
import { Palace, Person, Pine, R, SentryBox, TripleGate, Truck } from "./sprites";
import { shotProgress } from "./reelkit";

const Stars: React.FC = () => (
  <g>
    {[
      [18, 22], [52, 14], [96, 30], [140, 12], [188, 26], [70, 44], [170, 48], [30, 60], [120, 52], [200, 70],
    ].map(([x, y], i) => (
      <R key={i} x={x} y={y} w={2} h={2} fill="#fff1c9" opacity={0.55 + (i % 3) * 0.15} />
    ))}
  </g>
);

const Mist: React.FC<{ frame: number; bands: number[] }> = ({ frame, bands }) => (
  <g>
    {bands.map((y, i) => (
      <R
        key={i}
        x={-10 + Math.sin(frame / 16 + i * 1.7) * 18}
        y={y}
        w={236}
        h={5}
        fill="#dfe8f5"
        opacity={0.14 + i * 0.03}
      />
    ))}
  </g>
);

const KING = { skin: "#d2924f", hair: "#9a958c", uniform: "#a08b57", pants: "#7d6b48", greyHair: true };
const SIENNA = { skin: "#b97a43", hair: "#15101f", uniform: "#4c4a3f", pants: "#2c2140" };
const SENTRY = { skin: "#c98a52", hair: "#15101f", uniform: "#8a7a52", pants: "#6e5f40" };
const TROOP = { skin: "#8a5f36", hair: "#15101f", uniform: "#4c5a3a", pants: "#3c4a2e" };
const SILHOUETTE = { skin: "#241d33", hair: "#14101f", uniform: "#1d1830", pants: "#161226" };

const SceneShell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg
    width={216}
    height={384}
    viewBox="0 0 216 384"
    shapeRendering="crispEdges"
    style={{ width: "100%", height: "100%", display: "block" }}
  >
    {children}
  </svg>
);

const DuskSky: React.FC = () => (
  <g>
    <R x={0} y={0} w={216} h={384} fill="#141a33" />
    <R x={0} y={70} w={216} h={60} fill="#232c52" />
    <R x={0} y={128} w={216} h={34} fill="#4b4a6e" />
    <R x={0} y={158} w={216} h={22} fill="#8a5a68" />
    <R x={0} y={178} w={216} h={14} fill="#d98a4b" opacity={0.85} />
    <Stars />
  </g>
);

const Scene1: React.FC<{ frame: number; duration: number }> = ({ frame, duration }) => {
  const p = shotProgress(frame, duration);
  const walkX = 92 + 18 * p;
  const walkY = 322 - 58 * p;
  const walkH = 76 - 24 * p;
  return (
    <SceneShell>
      <DuskSky />
      <R x={0} y={180} w={216} h={30} fill="#1a2138" />
      <R x={10} y={168} w={60} h={14} fill="#232c52" />
      <R x={150} y={162} w={70} h={20} fill="#232c52" />
      <R x={0} y={205} w={216} h={179} fill="#28304a" />
      <R x={70} y={192} w={76} h={140} fill="#5d5a66" />
      <R x={78} y={192} w={60} h={140} fill="#6e6a72" />
      <R x={86} y={210} w={4} h={110} fill="#8f96a3" opacity={0.7} />
      <R x={104} y={230} w={10} h={3} fill="#aab4c4" opacity={0.8} />
      <R x={94} y={260} w={14} h={3} fill="#aab4c4" opacity={0.8} />
      <R x={84} y={292} w={18} h={3} fill="#aab4c4" opacity={0.7} />
      <TripleGate x={82} y={206} w={52} />
      <Pine x={26} y={252} h={86} />
      <Pine x={44} y={236} h={62} />
      <Pine x={190} y={258} h={92} />
      <Pine x={172} y={238} h={64} />
      <Person x={186} y={218} h={17} frame={frame} pose="stand" {...TROOP} cap />
      <Person x={199} y={220} h={16} frame={frame} pose="stand" {...TROOP} cap />
      <Person x={walkX} y={walkY} h={walkH} frame={frame} pose="walk" {...KING} cap />
      <Mist frame={frame} bands={[196, 240]} />
    </SceneShell>
  );
};

const roadCenter = (y: number) => 108 + Math.sin((y - 90) / 55) * 30;

const Scene2: React.FC<{ frame: number; duration: number }> = ({ frame, duration }) => {
  const p = shotProgress(frame, duration);
  return (
    <SceneShell>
      <R x={0} y={0} w={216} h={384} fill="#75849a" />
      <R x={0} y={90} w={216} h={70} fill="#8b9bb2" />
      <R x={0} y={150} w={216} h={234} fill="#5c6e52" />
      <R x={30} y={118} w={70} h={18} fill="#6b7f96" />
      <R x={140} y={104} w={80} h={24} fill="#6b7f96" />
      {Array.from({ length: 24 }, (_, i) => {
        const y = 158 + i * 10;
        return <R key={i} x={roadCenter(y) - 22} y={y} w={44} h={10} fill="#7a756a" />;
      })}
      <Pine x={140} y={150} h={52} fill="#33463c" />
      <Pine x={66} y={168} h={44} fill="#33463c" />
      <Pine x={164} y={196} h={62} fill="#2c3e34" />
      <Pine x={48} y={204} h={54} fill="#2c3e34" />
      {[0.55, 0.3, 0.05].map((off, i) => {
        const ty = 300 - (p * 150 + off * 120);
        const tx = roadCenter(ty);
        return <Truck key={i} x={tx - 26} y={ty} w={64 - i * 7} />;
      })}
      <Mist frame={frame} bands={[120, 170, 230]} />
    </SceneShell>
  );
};

const Scene3: React.FC<{ frame: number; duration: number }> = ({ frame, duration }) => {
  const p = shotProgress(frame, duration);
  const shot = frame >= 213;
  return (
    <SceneShell>
      <R x={0} y={0} w={216} h={384} fill="#6b7686" />
      <R x={0} y={110} w={216} h={274} fill="#4a4f5e" />
      <R x={0} y={150} w={216} h={40} fill="#7d8aa0" />
      <TripleGate x={34} y={216} w={148} />
      <SentryBox x={22} y={304} w={48} open={0} />
      <R x={0} y={296} w={216} h={88} fill="#2e3342" />
      <R x={60} y={300} w={90} h={4} fill="#565e74" />
      {[
        { x: 196, y: 252, h: 48 },
        { x: 188, y: 262, h: 44 },
        { x: 180, y: 272, h: 40 },
      ].map((t, i) => (
        <Person key={i} x={t.x - p * 14} y={t.y} h={t.h} frame={frame} pose="walk" {...TROOP} cap />
      ))}
      <Person
        x={112}
        y={306}
        h={104}
        frame={frame}
        pose={shot ? "slump" : "aim"}
        facing={1}
        {...SENTRY}
        cap
      />
      {shot ? <R x={86} y={300} w={30} h={3} fill="#241a12" /> : null}
      <Mist frame={frame} bands={[205, 255]} />
    </SceneShell>
  );
};

const Scene4: React.FC<{ frame: number; duration: number }> = ({ frame }) => (
  <SceneShell>
    <R x={0} y={0} w={216} h={384} fill="#7d8aa0" />
    <R x={0} y={120} w={216} h={264} fill="#54684c" />
    <R x={0} y={120} w={216} h={26} fill="#8b9bb2" />
    <Palace x={42} y={212} w={132} kingInWindow />
    <R x={0} y={226} w={216} h={10} fill="#677f5c" />
    <R x={0} y={252} w={216} h={10} fill="#5c7354" />
    <R x={0} y={280} w={216} h={12} fill="#4c6246" />
    <Pine x={18} y={250} h={66} fill="#2c3e34" />
    <Pine x={200} y={246} h={60} fill="#2c3e34" />
    {[28, 72, 116, 160, 186].map((x, i) => {
      const y = 258 + (i % 2) * 26;
      return <Person key={i} x={x} y={y} h={44} frame={0} pose="stand" {...TROOP} cap />;
    })}
    <Mist frame={frame} bands={[180]} />
  </SceneShell>
);

const Scene5: React.FC<{ frame: number; duration: number }> = ({ frame, duration }) => {
  const p = shotProgress(frame, duration);
  const leave = Math.max(0, (p - 0.55) / 0.45);
  const kingX = 84 + leave * 58;
  return (
    <SceneShell>
      <R x={0} y={0} w={216} h={384} fill="#2c2140" />
      <R x={0} y={236} w={216} h={148} fill="#3a2a3a" />
      <R x={140} y={96} w={62} h={190} fill="#141a33" />
      <R x={140} y={96} w={62} h={190} fill="#39466e" opacity={0.65} />
      <R x={170} y={130} w={32} h={60} fill="#d98a4b" opacity={0.45} />
      <R x={136} y={88} w={70} h={8} fill="#5a2d10" />
      <R x={24} y={130} w={34} h={46} fill="#15101f" />
      <R x={24} y={130} w={34} h={46} fill="#f5c96a" opacity={0.28} />
      <R x={169} y={0} w={3} h={52} fill="#15101f" />
      <R x={154} y={52} w={34} h={6} fill="#5a2d10" />
      <R x={160} y={58} w={22} h={14} fill="#f5c96a" opacity={0.85} />
      <R x={0} y={286} w={216} h={98} fill="#241a2c" />
      <Person x={128} y={296} h={92} frame={frame} pose="stand" facing={-1} {...SIENNA} cap={false} />
      <Person x={kingX} y={302} h={104} frame={frame} pose={leave > 0.05 ? "walk" : "reach"} facing={1} {...KING} cap greyHair />
      <R x={0} y={0} w={216} h={384} fill="#1c1020" opacity={0.12} />
    </SceneShell>
  );
};

const Scene6: React.FC<{ frame: number; duration: number }> = ({ frame, duration }) => {
  const p = shotProgress(frame, duration);
  const open = Math.min(1, Math.max(0, (p - 0.1) / 0.2));
  const doorOpen = Math.min(1, Math.max(0, open + (open >= 1 ? Math.sin(frame / 5) * 0.05 : 0)));
  const raw = duration > 0 ? frame / duration : 0;
  return (
    <SceneShell>
      <DuskSky />
      <R x={0} y={206} w={216} h={178} fill="#232a44" />
      <SentryBox x={84} y={306} w={94} open={doorOpen} flag />
      <R x={0} y={300} w={216} h={84} fill="#171f36" />
      <Person x={48 + raw * 18} y={306} h={108} frame={frame} pose="reach" facing={1} {...KING} cap greyHair />
      <Mist frame={frame} bands={[250]} />
    </SceneShell>
  );
};

const Scene7: React.FC<{ frame: number }> = ({ frame }) => {
  const kneel = frame >= 85;
  const smeared = frame >= 188;
  return (
    <SceneShell>
      <R x={0} y={0} w={216} h={384} fill="#141a33" />
      <R x={0} y={150} w={216} h={234} fill="#1d2440" />
      <TripleGate x={18} y={232} w={180} />
      <R x={96} y={242} w={24} h={70} fill="#0e1428" />
      <R x={0} y={296} w={216} h={88} fill="#121830" />
      <R x={0} y={296} w={216} h={88} fill="#121830" />
      <Person x={44} y={296} h={66} frame={0} pose="stand" {...SILHOUETTE} cap />
      <Person x={68} y={292} h={54} frame={0} pose="stand" {...SILHOUETTE} cap={false} />
      <Person x={172} y={296} h={70} frame={0} pose="stand" {...SILHOUETTE} cap />
      <Person
        x={108}
        y={298}
        h={116}
        frame={frame}
        pose={smeared ? "oath" : kneel ? "kneel" : "stand"}
        facing={1}
        {...KING}
        cap
        greyHair
        showMark={smeared}
      />
      <Mist frame={frame} bands={[268]} />
    </SceneShell>
  );
};

const Scene8: React.FC<{ frame: number; duration: number }> = ({ frame, duration }) => {
  const p = shotProgress(frame, duration);
  const glow = 0.55 + 0.45 * Math.sin(frame / 6);
  return (
    <SceneShell>
      <R x={0} y={0} w={216} h={384} fill="#0e0a1e" />
      <R x={150} y={36} w={44} h={56} fill="#101b45" />
      <R x={150} y={36} w={44} h={56} fill="#8fd6df" opacity={0.16} />
      <R x={170} y={52} w={6} h={6} fill="#eafcff" />
      <R x={0} y={248} w={216} h={136} fill="#1c1428" />
      <R x={58} y={232} w={100} h={52} fill="#3a2a18" />
      <R x={58} y={226} w={100} h={8} fill="#5a2d10" />
      <R x={74} y={192} w={68} h={36} fill="#241d33" />
      <R x={80} y={198} w={56} h={11} fill="#f5c96a" opacity={0.35 + glow * 0.4} />
      {[88, 104, 120].map((x, i) => (
        <R key={i} x={x} y={214} w={8} h={8} fill={i === 1 ? "#df8545" : "#6e5a8a"} />
      ))}
      <R x={124} y={192} w={3} h={14} fill="#15101f" />
      <R x={98} y={184} w={5} h={9} fill="#15101f" />
      <Person x={54} y={292} h={88} frame={0} pose="sit" facing={1} {...KING} cap={false} greyHair />
      <Person x={162} y={296} h={82} frame={0} pose="sit" facing={-1} {...SIENNA} cap={false} />
      <R x={0} y={0} w={216} h={384} fill="#0a0618" opacity={0.25 - p * 0.08} />
    </SceneShell>
  );
};

export const ShotScene: React.FC<{ shot: BloodOathShot; frame: number }> = ({ shot, frame }) => {
  const duration = shot.endFrame - shot.startFrame;
  switch (shot.id) {
    case 1: return <Scene1 frame={frame} duration={duration} />;
    case 2: return <Scene2 frame={frame} duration={duration} />;
    case 3: return <Scene3 frame={frame} duration={duration} />;
    case 4: return <Scene4 frame={frame} duration={duration} />;
    case 5: return <Scene5 frame={frame} duration={duration} />;
    case 6: return <Scene6 frame={frame} duration={duration} />;
    case 7: return <Scene7 frame={frame} />;
    default: return <Scene8 frame={frame} duration={duration} />;
  }
};
