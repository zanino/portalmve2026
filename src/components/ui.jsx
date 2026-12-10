"use client";
import { animate, motion, useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";

export const fmt = (n, d = 0) =>
  Number(n).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });

export const ease = [0.22, 1, 0.36, 1];

export function Counter({ to, decimals = 0, prefix = "", suffix = "", duration = 1.6, delay = 0 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { amount: 0.6 });
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, to, { duration, delay, ease, onUpdate: (v) => setVal(v) });
    return () => c.stop();
  }, [inView, to, duration, delay]);
  return (
    <span ref={ref} className="num">
      {prefix}
      {fmt(val, decimals)}
      {suffix}
    </span>
  );
}

const container = { hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } } };
const item = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.8, ease } },
};

export function Stagger({ children, className, style, amount = 0.25 }) {
  return (
    <motion.div
      className={className}
      style={style}
      variants={container}
      initial="hidden"
      whileInView="show"
      viewport={{ amount }}
    >
      {children}
    </motion.div>
  );
}

export function Item({ children, className, style }) {
  return (
    <motion.div className={className} style={style} variants={item}>
      {children}
    </motion.div>
  );
}

export function SectionHead({ idx, label, title, lede, children }) {
  return (
    <Stagger style={{ marginBottom: 26 }}>
      <Item className="eyebrow">
        <span className="idx">{idx}</span>
        <span className="rule" />
        <span>{label}</span>
      </Item>
      <Item>
        <h2 className="h2">{title}</h2>
      </Item>
      {lede && (
        <Item>
          <p className="lede">{lede}</p>
        </Item>
      )}
      {children && <Item style={{ marginTop: 16 }}>{children}</Item>}
    </Stagger>
  );
}

export function Pill({ kind = "up", children }) {
  return (
    <motion.span
      className={`pill ${kind}`}
      initial={{ opacity: 0, x: -10 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ amount: 0.8 }}
      transition={{ duration: 0.6, ease, delay: 0.5 }}
    >
      <span className="dot" />
      {children}
    </motion.span>
  );
}

export function CardBar({ delay = 0.3 }) {
  return (
    <motion.span
      className="card-bar"
      initial={{ width: 0 }}
      whileInView={{ width: "38%" }}
      viewport={{ amount: 0.6 }}
      transition={{ duration: 1.1, ease, delay }}
    />
  );
}
