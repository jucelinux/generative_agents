import type { ReplayTick } from "../game/ReplayScene.ts";

interface Props {
  simCode: string;
  tick: ReplayTick | null;
}

/**
 * Observability panel — the first slice of the "evolved platform" UI from the
 * plan. For now it surfaces each agent's current action, target address and
 * live conversation as the replay plays. It grows into memory-stream / plan
 * timelines once the cognitive loop is ported (M2–M5).
 */
export function SidePanel({ simCode, tick }: Props) {
  return (
    <aside style={panel}>
      <header style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 12, color: "#8b90a0" }}>Simulation</div>
        <div style={{ fontWeight: 600, wordBreak: "break-word" }}>{simCode}</div>
        {tick && (
          <div style={{ fontSize: 12, color: "#8b90a0", marginTop: 4 }}>
            {tick.currTime} · step {tick.step}
          </div>
        )}
      </header>

      {!tick && <div style={{ color: "#8b90a0" }}>Waiting for first step…</div>}

      {tick?.personas.map((p) => (
        <section key={p.name} style={card}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 20 }}>{p.pronunciatio}</span>
            <strong>{p.name}</strong>
          </div>
          <div style={{ fontSize: 13, marginTop: 6 }}>{p.action || "—"}</div>
          {p.address && (
            <div style={{ fontSize: 12, color: "#8b90a0", marginTop: 2 }}>
              @ {p.address}
            </div>
          )}
          {p.chat && (
            <div style={chatBox}>
              {p.chat.map((line, i) => (
                <div key={i} style={{ marginBottom: 2 }}>
                  <span style={{ color: "#9fb4ff" }}>{line[0]}:</span> {line[1]}
                </div>
              ))}
            </div>
          )}
        </section>
      ))}
    </aside>
  );
}

const panel: React.CSSProperties = {
  width: 340,
  flexShrink: 0,
  height: "100%",
  overflowY: "auto",
  padding: 16,
  background: "#1a1d26",
  borderLeft: "1px solid #262a36",
};

const card: React.CSSProperties = {
  background: "#20242f",
  border: "1px solid #2b3040",
  borderRadius: 10,
  padding: 12,
  marginBottom: 10,
};

const chatBox: React.CSSProperties = {
  marginTop: 8,
  padding: 8,
  background: "#171a22",
  borderRadius: 8,
  fontSize: 12,
  lineHeight: 1.5,
};
