"use client";
import { motion } from "framer-motion";
import { useState } from "react";
import { ease, fmt } from "./ui";

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const mLabel = (s) => {
  const [y, m] = s.split("-");
  return `${MESES[+m - 1]}/${y.slice(2)}`;
};
const vp = { amount: 0.4 };

/* ---------- Monthly volume ---------- */
export function MonthlyChart({ data }) {
  const [hover, setHover] = useState(null);
  const W = 1000, H = 300, padL = 34, padB = 34, padT = 18;
  const max = Math.ceil(Math.max(...data.map((d) => d.enviadas)) / 20) * 20;
  const bw = (W - padL) / data.length;
  const y = (v) => padT + (H - padB - padT) * (1 - v / max);
  const linePts = data.map((d, i) => [padL + bw * i + bw / 2, y(d.operantes)]);
  const path = linePts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const split = data.findIndex((d) => d.mes.startsWith("2026"));
  const ticks = [0, max / 2, max];

  return (
    <div style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block", overflow: "visible" }}>
        <defs>
          <linearGradient id="gBar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1f5be0" />
            <stop offset="1" stopColor="#1546c9" />
          </linearGradient>
          <linearGradient id="gLine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ffbf6e" />
            <stop offset=".5" stopColor="#ff8a2a" />
            <stop offset="1" stopColor="#ff5a1f" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={W} y1={y(t)} y2={y(t)} stroke="#dde5f2" strokeDasharray={t ? "2 4" : "0"} />
            <text x={0} y={y(t) + 4} fontSize="11" fill="#8a97ad" fontFamily="var(--font-mono)">{t}</text>
          </g>
        ))}
        {split > 0 && (
          <g>
            <rect x={padL} y={padT - 8} width={bw * split} height={H - padB - padT + 8} fill="#f3f6fc" />
            <text x={padL + 8} y={padT + 6} fontSize="10.5" fill="#5b6b86" fontFamily="var(--font-mono)" letterSpacing="1.2">FUNDAÇÃO · 2025</text>
            <text x={padL + bw * split + 8} y={padT + 6} fontSize="10.5" fill="#1546c9" fontFamily="var(--font-mono)" letterSpacing="1.2">2026</text>
          </g>
        )}
        {data.map((d, i) => {
          const x = padL + bw * i + bw * 0.2;
          const h = H - padB - y(d.enviadas);
          const old = i < split;
          return (
            <g key={d.mes} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} style={{ cursor: "default" }}>
              <rect x={padL + bw * i} y={padT} width={bw} height={H - padB - padT} fill="transparent" />
              <motion.rect
                x={x}
                y={y(d.enviadas)}
                width={bw * 0.6}
                height={h}
                rx="2"
                fill={old ? "#b9cdf5" : "url(#gBar)"}
                opacity={hover === null || hover === i ? 1 : 0.45}
                style={{ transformBox: "fill-box", transformOrigin: "bottom" }}
                initial={{ scaleY: 0 }}
                whileInView={{ scaleY: 1 }}
                viewport={vp}
                transition={{ duration: 0.9, ease, delay: 0.15 + i * 0.045 }}
              />
              <text x={padL + bw * i + bw / 2} y={H - 12} fontSize="10.5" textAnchor="middle" fill={hover === i ? "#0b1b36" : "#8a97ad"} fontFamily="var(--font-mono)">
                {mLabel(d.mes)}
              </text>
            </g>
          );
        })}
        <motion.path
          d={path}
          fill="none"
          stroke="url(#gLine)"
          strokeWidth="2.5"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={vp}
          transition={{ duration: 1.8, ease, delay: 0.8 }}
          style={{ pointerEvents: "none" }}
        />
        {linePts.map((p, i) => (
          <motion.circle
            key={i}
            cx={p[0]}
            cy={p[1]}
            r={hover === i ? 5 : 3}
            fill="#fff"
            stroke="#ff7a1a"
            strokeWidth="2"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={vp}
            transition={{ delay: 0.9 + i * 0.08 }}
            style={{ pointerEvents: "none" }}
          />
        ))}
      </svg>
      {hover !== null && (
        <div
          style={{
            position: "absolute",
            left: `${((padL + bw * hover + bw / 2) / W) * 100}%`,
            top: 0,
            transform: "translate(-50%, -100%)",
            background: "#071a3d",
            color: "#fff",
            padding: "8px 11px",
            borderRadius: 4,
            fontSize: 12,
            whiteSpace: "nowrap",
            pointerEvents: "none",
          }}
        >
          <div className="mono" style={{ opacity: 0.6, fontSize: 10.5, letterSpacing: ".1em" }}>{mLabel(data[hover].mes).toUpperCase()}</div>
          <div><b>{data[hover].enviadas}</b> enviadas · <b>{data[hover].aceitas}</b> aceitas · <b style={{ color: "#ffbf6e" }}>{data[hover].operantes}</b> operantes</div>
        </div>
      )}
      <div className="row" style={{ gap: 18, marginTop: 6, fontSize: 12, color: "#5b6b86" }}>
        <span className="row" style={{ gap: 6 }}><i style={{ width: 10, height: 10, background: "#1f5be0", borderRadius: 2 }} />Propostas enviadas (mês de criação)</span>
        <span className="row" style={{ gap: 6 }}><i style={{ width: 14, height: 3, background: "var(--grad-orange)", borderRadius: 2 }} />Viraram cliente operante</span>
      </div>
    </div>
  );
}

/* ---------- Funnel ---------- */
export function Funnel({ steps }) {
  const top = steps[0].alcancou;
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {steps.map((s, i) => {
        const pct = (s.alcancou / top) * 100;
        const step = i ? (s.alcancou / steps[i - 1].alcancou) * 100 : null;
        const last = i === steps.length - 1;
        const weak = step !== null && step < 80;
        return (
          <div key={s.etapa} style={{ display: "grid", gridTemplateColumns: "minmax(120px, 190px) 1fr 74px", alignItems: "center", gap: 14 }}>
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>
              {s.etapa}
              {i > 0 && i < 6 && <div className="mono" style={{ fontSize: 10, color: "#8a97ad", letterSpacing: ".08em", marginTop: 2 }}>ONBOARDING</div>}
            </div>
            <div style={{ position: "relative", height: 34, background: "#eef3fb", borderRadius: 3, overflow: "hidden" }}>
              <motion.div
                initial={{ width: 0 }}
                whileInView={{ width: `${pct}%` }}
                viewport={vp}
                transition={{ duration: 1.1, ease, delay: 0.15 + i * 0.1 }}
                style={{
                  height: "100%",
                  background: last ? "var(--grad-orange)" : i === 0 ? "#071a3d" : `rgba(31,91,224,${1 - i * 0.09})`,
                  borderRadius: 3,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  paddingRight: 10,
                }}
              >
                <span className="num" style={{ color: "#fff", fontWeight: 700, fontSize: 14 }}>{fmt(s.alcancou)}</span>
              </motion.div>
            </div>
            <div style={{ textAlign: "right" }}>
              {step !== null ? (
                <span className="num" style={{ fontSize: 13, fontWeight: 700, color: weak ? "#ea580c" : "#1546c9" }}>
                  {fmt(step, 1)}%
                </span>
              ) : (
                <span className="mono" style={{ fontSize: 10.5, color: "#8a97ad" }}>BASE</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Aging stacked bar ---------- */
export function AgingBar({ data }) {
  const total = data.reduce((a, b) => a + b.n, 0);
  const colors = ["#9dbcff", "#3b7bff", "#ff9a3c", "#ff5a1f"];
  let acc = 0;
  return (
    <div>
      <div style={{ display: "flex", height: 44, borderRadius: 3, overflow: "hidden", gap: 2 }}>
        {data.map((d, i) => {
          const w = (d.n / total) * 100;
          const delay = 0.2 + (acc / total) * 1.0;
          acc += d.n;
          return (
            <motion.div
              key={d.faixa}
              initial={{ width: 0 }}
              whileInView={{ width: `${w}%` }}
              viewport={vp}
              transition={{ duration: 0.9, ease, delay }}
              style={{ background: colors[i], display: "flex", alignItems: "center", paddingLeft: 10, color: i < 1 ? "#071a3d" : "#fff", fontWeight: 700, fontSize: 14 }}
              className="num"
            >
              {d.n}
            </motion.div>
          );
        })}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginTop: 12 }}>
        {data.map((d, i) => (
          <div key={d.faixa} style={{ fontSize: 12, color: "rgba(255,255,255,.62)" }}>
            <i style={{ display: "inline-block", width: 8, height: 8, background: colors[i], borderRadius: 1, marginRight: 6 }} />
            {d.faixa}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Stage risk list ---------- */
const STAGE_NAME = {
  "Proposta aceita": "Proposta aceita",
  "Cliente cadastrado": "Cliente cadastrado",
  "Colaborador Cadastrado": "Colaboradores cadastrados",
  Recebido: "Cartões recebidos",
  Entregue: "Cartões entregues",
};
export function StageRisk({ data }) {
  const max = Math.max(...data.map((d) => d.n));
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 64px 84px", fontSize: 10.5, letterSpacing: ".12em", color: "rgba(255,255,255,.45)" }} className="mono">
        <span>ETAPA ATUAL</span><span style={{ textAlign: "right" }}>CLIENTES</span><span style={{ textAlign: "right" }}>MEDIANA</span>
      </div>
      {data.map((d, i) => (
        <div key={d.etapa}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 64px 84px", alignItems: "baseline", marginBottom: 6 }}>
            <span style={{ fontSize: 14, fontWeight: 600 }}>{STAGE_NAME[d.etapa]}</span>
            <span className="num" style={{ textAlign: "right", fontWeight: 700, fontSize: 16 }}>{d.n}</span>
            <span className="num" style={{ textAlign: "right", fontSize: 13, color: d.mediana > 60 ? "#ffbf6e" : "rgba(255,255,255,.7)" }}>{d.mediana} dias</span>
          </div>
          <div style={{ height: 6, background: "rgba(255,255,255,.07)", borderRadius: 2, position: "relative", overflow: "hidden" }}>
            <motion.div
              initial={{ width: 0 }}
              whileInView={{ width: `${(d.n / max) * 100}%` }}
              viewport={vp}
              transition={{ duration: 1, ease, delay: 0.2 + i * 0.1 }}
              style={{ position: "absolute", inset: 0, right: "auto", background: "#3b7bff", borderRadius: 2 }}
            />
            <motion.div
              initial={{ width: 0 }}
              whileInView={{ width: `${(d.risco / max) * 100}%` }}
              viewport={vp}
              transition={{ duration: 1, ease, delay: 0.6 + i * 0.1 }}
              style={{ position: "absolute", inset: 0, right: "auto", background: "var(--grad-orange)", borderRadius: 2 }}
            />
          </div>
        </div>
      ))}
      <div className="row" style={{ gap: 16, fontSize: 11.5, color: "rgba(255,255,255,.55)" }}>
        <span className="row" style={{ gap: 6 }}><i style={{ width: 10, height: 4, background: "#3b7bff" }} />Parados na etapa</span>
        <span className="row" style={{ gap: 6 }}><i style={{ width: 10, height: 4, background: "var(--grad-orange)" }} />Sem avançar há +30 dias</span>
      </div>
    </div>
  );
}

/* ---------- Associations ranking ---------- */
const acName = (s) =>
  s.replace(/^AC\s+/i, "").toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/\b(Do|Da|De|Dos)\b/g, (w) => w.toLowerCase());

export function AssocRanking({ data }) {
  const max = Math.max(...data.map((d) => d.enviadas));
  return (
    <div style={{ display: "grid", gap: 9 }}>
      {data.map((d, i) => (
        <div key={d.ac} className="ac-row">
          <span className="mono" style={{ fontSize: 11, color: i < 3 ? "#ff7a1a" : "#8a97ad" }}>{String(i + 1).padStart(2, "0")}</span>
          <span style={{ fontSize: 13.5, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{acName(d.ac)}</span>
          <div style={{ position: "relative", height: 18 }}>
            <motion.div
              initial={{ width: 0 }}
              whileInView={{ width: `${(d.enviadas / max) * 100}%` }}
              viewport={vp}
              transition={{ duration: 1, ease, delay: 0.1 + i * 0.06 }}
              style={{ position: "absolute", left: 0, top: 0, bottom: 0, background: "#e3ecfc", borderRadius: 2 }}
            />
            <motion.div
              initial={{ width: 0 }}
              whileInView={{ width: `${(d.operantes / max) * 100}%` }}
              viewport={vp}
              transition={{ duration: 1, ease, delay: 0.4 + i * 0.06 }}
              style={{ position: "absolute", left: 0, top: 0, bottom: 0, background: i < 3 ? "var(--grad-orange)" : "#1f5be0", borderRadius: 2, display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 6 }}
            >
              <span className="num" style={{ fontSize: 11, color: "#fff", fontWeight: 700 }}>{d.operantes}</span>
            </motion.div>
            <motion.span
              className="num"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={vp}
              transition={{ delay: 1 + i * 0.06 }}
              style={{ position: "absolute", left: `calc(${(d.enviadas / max) * 100}% + 6px)`, top: 1, fontSize: 11, color: "#8a97ad" }}
            >
              {d.enviadas}
            </motion.span>
          </div>
          <span className="num" style={{ fontSize: 13, fontWeight: 700, textAlign: "right", color: d.conv >= 60 ? "#1546c9" : "#0b1b36" }}>{fmt(d.conv, 0)}%</span>
        </div>
      ))}
    </div>
  );
}
export { acName };

/* ---------- Simple horizontal bars (mix) ---------- */
export function MixBars({ data, total, dark }) {
  const max = Math.max(...data.map((d) => d.n));
  return (
    <div style={{ display: "grid", gap: 10 }}>
      {data.map((d, i) => (
        <div key={d.nome}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 5 }}>
            <span style={{ fontWeight: 600 }}>{d.nome}</span>
            <span className="num" style={{ opacity: 0.75 }}>
              {fmt(d.n)} {total ? <span style={{ opacity: 0.6 }}>· {fmt((d.n / total) * 100, 0)}%</span> : null}
            </span>
          </div>
          <div style={{ height: 5, background: dark ? "rgba(255,255,255,.08)" : "#eef3fb", borderRadius: 2, overflow: "hidden" }}>
            <motion.div
              initial={{ width: 0 }}
              whileInView={{ width: `${(d.n / max) * 100}%` }}
              viewport={vp}
              transition={{ duration: 1, ease, delay: 0.2 + i * 0.08 }}
              style={{ height: "100%", background: i === 0 ? "var(--grad-orange)" : dark ? "#3b7bff" : "#1f5be0", borderRadius: 2 }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
