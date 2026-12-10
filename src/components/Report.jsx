"use client";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import D from "@/data/mve.json";
import { CardBar, Counter, Item, Pill, SectionHead, Stagger, ease, fmt } from "./ui";
import { AgingBar, AssocRanking, Funnel, MixBars, MonthlyChart, StageRisk, acName } from "./charts";

const WaveScene = dynamic(() => import("./WaveScene"), { ssr: false });

const SECTIONS = [
  { id: "inicio", label: "Início" },
  { id: "macro", label: "Visão macro" },
  { id: "conversao", label: "Conversão" },
  { id: "onboarding", label: "Onboarding" },
  { id: "associacoes", label: "Associações" },
  { id: "sintese", label: "Síntese" },
];

/* derived numbers */
const T = D.total, A = D.y2026, P = D.y2025;
const media25 = P.enviadas / D.meses.y2025;
const media26 = A.enviadas / D.meses.y2026;
const crescMedia = (media26 / media25 - 1) * 100;
const share26 = (A.enviadas / T.enviadas) * 100;
const onbTotal = D.aging.reduce((a, b) => a + b.n, 0);
const onb60 = D.aging[3].n;
const semAc = D.assocResumo.semAssoc;
const convAc = ((T.operantes - semAc.operantes) / (T.enviadas - semAc.enviadas)) * 100;
const f = D.funil2026;
const stepPct = (i) => (f[i].alcancou / f[i - 1].alcancou) * 100;
const cancelPct = (T.canceladas / T.enviadas) * 100;
const prodTotal = D.produtos.reduce((a, b) => a + b.n, 0);

const DARK = [0, 3, 5];
const DUR = 1.15;
const EASE_PAGE = [0.76, 0, 0.24, 1];

export default function Report() {
  const ref = useRef(null);
  const [active, setActive] = useState(0);
  const [full, setFull] = useState(false);
  const activeRef = useRef(0);
  const lock = useRef(false);
  const lastWheel = useRef(0);
  const gestureUsed = useRef(false);
  const touchY = useRef(null);

  // full-page mode on desktop-sized screens; native scroll elsewhere
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1081px) and (min-height: 760px)");
    const on = () => setFull(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const go = (i) => {
    const n = Math.max(0, Math.min(SECTIONS.length - 1, i));
    if (!full) {
      document.getElementById(SECTIONS[n].id)?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (n === activeRef.current || lock.current) return;
    lock.current = true;
    activeRef.current = n;
    setActive(n);
    setTimeout(() => (lock.current = false), DUR * 1000 + 150);
  };

  useEffect(() => {
    if (!full) return;
    const onWheel = (e) => {
      e.preventDefault();
      const now = performance.now();
      if (now - lastWheel.current > 240) gestureUsed.current = false;
      lastWheel.current = now;
      if (lock.current || gestureUsed.current || Math.abs(e.deltaY) < 6) return;
      gestureUsed.current = true;
      go(activeRef.current + (e.deltaY > 0 ? 1 : -1));
    };
    const onKey = (e) => {
      const k = e.key;
      if (["ArrowDown", "PageDown", " "].includes(k)) { e.preventDefault(); go(activeRef.current + 1); }
      if (["ArrowUp", "PageUp"].includes(k)) { e.preventDefault(); go(activeRef.current - 1); }
      if (k === "Home") go(0);
      if (k === "End") go(SECTIONS.length - 1);
    };
    const onTs = (e) => (touchY.current = e.touches[0].clientY);
    const onTe = (e) => {
      if (touchY.current == null) return;
      const d = touchY.current - e.changedTouches[0].clientY;
      if (Math.abs(d) > 50) go(activeRef.current + (d > 0 ? 1 : -1));
      touchY.current = null;
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTs, { passive: true });
    window.addEventListener("touchend", onTe);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTs);
      window.removeEventListener("touchend", onTe);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full]);

  // native-scroll mode: track the visible section
  useEffect(() => {
    if (full) return;
    const root = ref.current;
    const els = SECTIONS.map((s) => document.getElementById(s.id));
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { const i = els.indexOf(e.target); activeRef.current = i; setActive(i); }
      }),
      { root, threshold: 0.5 }
    );
    els.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [full]);

  // fit each slide's content to the viewport height in full-page mode
  useEffect(() => {
    const fitAll = () => {
      document.querySelectorAll(".section > .wrap").forEach((w) => {
        w.style.zoom = "";
        if (!full) return;
        const sec = w.parentElement;
        const cs = getComputedStyle(sec);
        const avail = sec.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        const need = w.scrollHeight;
        if (need > avail) w.style.zoom = String(Math.max(0.72, avail / need));
      });
    };
    fitAll();
    const t = setTimeout(fitAll, 400);
    window.addEventListener("resize", fitAll);
    return () => { clearTimeout(t); window.removeEventListener("resize", fitAll); };
  }, [full]);

  const dark = DARK.includes(active);
  const slides = [<Hero key="h" onNext={() => go(1)} live={active === 0} />, <Macro key="m" />, <Conversao key="c" />, <Onboarding key="o" />, <Associacoes key="a" />, <Sintese key="s" live={active === SECTIONS.length - 1} />];

  return (
    <>
      <Header active={active} dark={dark} go={go} />
      {full ? (
        <main className="fp" ref={ref}>
          <motion.div className="fp-track" animate={{ y: `${-active * 100}vh` }} transition={{ duration: DUR, ease: EASE_PAGE }}>
            {slides.map((s, i) => (
              <motion.div
                key={i}
                className="fp-slide"
                animate={{ scale: i === active ? 1 : 0.9, opacity: i === active ? 1 : 0.35, borderRadius: i === active ? 0 : 18 }}
                transition={{ duration: DUR, ease: EASE_PAGE }}
              >
                {s}
              </motion.div>
            ))}
          </motion.div>
        </main>
      ) : (
        <main className="snap" ref={ref}>{slides}</main>
      )}
    </>
  );
}

/* ============ HEADER ============ */
function Header({ active, dark, go }) {
  const n = SECTIONS.length;
  return (
    <header className={`hdr ${dark ? "on-dark" : "on-light"}`}>
      <div className="hdr-left">
        <button className="hdr-logo" onClick={() => go(0)} aria-label="eba! — voltar ao início">
          <span className="logo-mask" />
        </button>
        <span className="hdr-div" />
        <div className="hdr-title">
          <b>Portal MVE</b>
          <span>Relatório anual · 2026</span>
        </div>
      </div>
      <nav className="hdr-nav">
        {SECTIONS.slice(1).map((s, k) => {
          const i = k + 1;
          return (
            <button key={s.id} onClick={() => go(i)} className={i === active ? "on" : ""}>
              <span className="mono">{String(i).padStart(2, "0")}</span>
              {s.label}
              {i === active && <motion.span layoutId="hdr-ind" className="hdr-ind" transition={{ duration: 0.6, ease }} />}
            </button>
          );
        })}
      </nav>
      <div className="hdr-right">
        <div className="hdr-count mono">
          <motion.span key={active} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, ease }}>
            {String(active + 1).padStart(2, "0")}
          </motion.span>
          <span style={{ opacity: 0.45 }}> / {String(n).padStart(2, "0")}</span>
        </div>
        <div className="hdr-track"><motion.span animate={{ scaleX: (active + 1) / n }} transition={{ duration: 0.9, ease }} /></div>
        <div className="hdr-arrows">
          <button onClick={() => go(active - 1)} disabled={active === 0} aria-label="Seção anterior">↑</button>
          <button onClick={() => go(active + 1)} disabled={active === n - 1} aria-label="Próxima seção">↓</button>
        </div>
      </div>
    </header>
  );
}

/* ============ 00 HERO ============ */
function Hero({ onNext, live }) {
  return (
    <section id="inicio" className="section deep" style={{ justifyContent: "flex-end", paddingBottom: "12vh" }}>
      <div style={{ position: "absolute", inset: 0, zIndex: 0 }}>
        <WaveScene live={live} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(4,15,38,.75) 0%, rgba(4,15,38,0) 40%, rgba(4,15,38,.15) 70%, rgba(4,15,38,.6) 100%)" }} />
      </div>
      <div className="wrap">
        <Stagger amount={0.3}>
          <Item className="eyebrow"><span className="idx">set/2025 — dez/2026</span><span className="rule" /><span>Relatório anual de vendas</span></Item>
          <Item>
            <h1 style={{ fontSize: "clamp(44px, 7.4vw, 112px)", fontWeight: 800, letterSpacing: "-0.045em", lineHeight: 0.95, margin: "22px 0 26px", maxWidth: 1000 }}>
              Análise do Portal MVE <span className="grad-text">em 2026</span>
            </h1>
          </Item>
          <Item>
            <p className="lede" style={{ fontSize: 17 }}>
              O primeiro ano completo do portal: volume de propostas, conversão até o cliente operante, onde o onboarding trava e quem puxou as vendas nas associações.
            </p>
          </Item>
          <Item style={{ display: "flex", gap: "clamp(24px, 5vw, 72px)", marginTop: 44, flexWrap: "wrap" }}>
            {[
              { v: T.enviadas, l: "propostas desde a fundação" },
              { v: A.enviadas, l: "criadas em 2026", hot: true },
              { v: T.operantes, l: "clientes operantes" },
              { v: D.assocResumo.total, l: `associações em ${D.assocResumo.cidades} cidades` },
            ].map((k) => (
              <div key={k.l} style={{ borderLeft: "1px solid rgba(255,255,255,.18)", paddingLeft: 16 }}>
                <div style={{ fontSize: "clamp(30px, 3.4vw, 46px)", fontWeight: 700 }} className={k.hot ? "grad-text" : ""}>
                  <Counter to={k.v} />
                </div>
                <div style={{ fontSize: 12.5, color: "rgba(255,255,255,.6)", marginTop: 2 }}>{k.l}</div>
              </div>
            ))}
          </Item>
        </Stagger>
      </div>
      <motion.button
        onClick={onNext}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6 }}
        style={{ all: "unset", cursor: "pointer", position: "absolute", bottom: 28, left: "50%", transform: "translateX(-50%)", zIndex: 3, color: "rgba(255,255,255,.6)", textAlign: "center" }}
        className="mono"
      >
        <div style={{ fontSize: 10.5, letterSpacing: ".18em" }}>ROLE</div>
        <motion.div animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 1.8 }} style={{ width: 1, height: 26, background: "#ff7a1a", margin: "8px auto 0" }} />
      </motion.button>
    </section>
  );
}

/* ============ 01 MACRO ============ */
function KpiCard({ label, total, y26, note, delay, sub = "desde a fundação" }) {
  return (
    <Item className="card">
      <CardBar delay={delay} />
      <div className="card-label">{label}</div>
      <div style={{ fontSize: "clamp(32px, 3vw, 44px)", fontWeight: 800, marginTop: 10, lineHeight: 1 }}>
        <Counter to={total} />
      </div>
      <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>{sub}</div>
      <div style={{ height: 1, background: "var(--line)", margin: "14px 0 12px" }} />
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
        <span className="mono" style={{ fontSize: 11, color: "var(--blue-700)", letterSpacing: ".1em" }}>2026</span>
        <span style={{ fontSize: 22, fontWeight: 700 }}><Counter to={y26} delay={0.3} /></span>
      </div>
      <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 4, textAlign: "right" }}>{note}</div>
    </Item>
  );
}

function Macro() {
  return (
    <section id="macro" className="section light">
      <div className="wrap">
        <SectionHead
          idx="01"
          label="Visão macro"
          title={<>De {fmt(media25, 0)} para {fmt(media26, 0)} propostas por mês: <span className="grad-text">+{fmt(crescMedia, 0)}%</span> sobre 2025</>}
        >
          <div className="row">
            <Pill kind="up">{fmt(A.enviadas)} propostas criadas em 2026</Pill>
            <Pill kind="up">{fmt(share26, 1)}% do volume total em 2026</Pill>
          </div>
        </SectionHead>

        <Stagger className="grid-4" style={{ marginBottom: 14 }}>
          <KpiCard label="Propostas enviadas" total={T.enviadas} y26={A.enviadas} note={`${fmt(share26, 0)}% do total`} delay={0.2} />
          <KpiCard label="Propostas aceitas" total={T.aceitas} y26={A.aceitas} note={`${fmt(A.convAceite, 1)}% de aceite · até operante`} delay={0.3} />
          <KpiCard label="Ainda em onboarding" total={T.onboarding} y26={A.onboarding} note="propostas criadas em 2026" sub="hoje, entre aceite e cartão entregue" delay={0.4} />
          <KpiCard label="Clientes operantes" total={T.operantes} y26={A.operantes} note={`${fmt(A.convOperante, 1)}% das enviadas`} delay={0.5} />
        </Stagger>

        <Stagger className="grid-2" style={{ gridTemplateColumns: "1.9fr 1fr" }}>
          <Item className="card">
            <div className="card-label" style={{ marginBottom: 14 }}>Propostas por mês de criação</div>
            <MonthlyChart data={D.mensal} />
          </Item>
          <Item className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 16 }}>
            <div>
              <div className="card-label">Ritmo mensal de propostas</div>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 16, marginTop: 14 }}>
                <div>
                  <div className="mono" style={{ fontSize: 11, color: "var(--muted)" }}>2025</div>
                  <div style={{ fontSize: 30, fontWeight: 700, color: "#9db0cf" }}><Counter to={media25} decimals={0} /></div>
                </div>
                <div style={{ flex: 1, height: 1, background: "var(--line)", marginBottom: 14 }} />
                <div style={{ textAlign: "right" }}>
                  <div className="mono" style={{ fontSize: 11, color: "var(--blue-700)" }}>2026</div>
                  <div style={{ fontSize: 44, fontWeight: 800, lineHeight: 1 }} className="grad-text"><Counter to={media26} decimals={0} /></div>
                </div>
              </div>
              <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 6 }}>propostas/mês · 2025 conta só set–dez</div>
            </div>
            <div style={{ borderTop: "1px solid var(--line)", paddingTop: 14 }}>
              <div className="card-label">Conversão em operante</div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, fontSize: 14 }}>
                <span>Safra 2025</span><b className="num">{fmt(P.convOperante, 1)}%</b>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, fontSize: 14 }}>
                <span>Safra 2026</span><b className="num" style={{ color: "var(--blue-700)" }}>{fmt(A.convOperante, 1)}%</b>
              </div>
              <p className="footnote" style={{ marginTop: 10 }}>A safra 2026 ainda está amadurecendo: propostas de out–dez não tiveram tempo de cumprir o ciclo médio de {fmt(D.tempos[4].dias, 0)} dias.</p>
            </div>
          </Item>
        </Stagger>
      </div>
    </section>
  );
}

/* ============ 02 CONVERSÃO ============ */
function Conversao() {
  const tmax = Math.max(...D.tempos.slice(0, 4).map((t) => t.dias));
  return (
    <section id="conversao" className="section ice">
      <div className="wrap">
        <SectionHead
          idx="02"
          label="Funil de conversão · safra 2026"
          title={<>{fmt(A.convAceite, 0)}% aceitam a proposta. Dessas, <span className="grad-text">{fmt(A.aceiteParaOperante, 0)}%</span> já operam.</>}
          lede="Enviadas → aceitas (onboarding: do aceite ao cartão entregue) → cliente operante. Cada etapa mostra quantas propostas de 2026 chegaram até ali e a conversão em relação à etapa anterior."
        />
        <Stagger className="grid-2" style={{ gridTemplateColumns: "1.6fr 1fr" }}>
          <Item className="card">
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
              <span className="card-label">Propostas que alcançaram a etapa</span>
              <span className="card-label">Conv. etapa</span>
            </div>
            <Funnel steps={f} />
          </Item>
          <div style={{ display: "grid", gap: 14 }}>
            <Item className="card">
              <CardBar />
              <div className="card-label">Maior perda do funil</div>
              <div style={{ fontSize: 34, fontWeight: 800, marginTop: 8 }} className="grad-text"><Counter to={100 - stepPct(1)} decimals={1} suffix="%" /></div>
              <div style={{ fontSize: 13.5, marginTop: 2 }}>das propostas de 2026 não chegaram ao aceite</div>
              <div className="row" style={{ marginTop: 12 }}>
                <Pill kind="warn">{fmt(f[0].parados)} ainda com status Proposta enviada</Pill>
                <Pill kind="up">{fmt(A.canceladas)} canceladas</Pill>
              </div>
            </Item>
            <Item className="card">
              <div className="card-label" style={{ marginBottom: 14 }}>Tempo mediano entre etapas</div>
              <div style={{ display: "grid", gap: 10 }}>
                {D.tempos.slice(0, 4).map((t, i) => (
                  <div key={t.etapa} style={{ display: "grid", gridTemplateColumns: "1fr 100px 58px", alignItems: "center", gap: 10, fontSize: 13 }}>
                    <span>{t.etapa}</span>
                    <div style={{ height: 5, background: "#eef3fb", borderRadius: 2, overflow: "hidden" }}>
                      <motion.div initial={{ width: 0 }} whileInView={{ width: `${Math.max(3, (t.dias / tmax) * 100)}%` }} viewport={{ amount: 0.5 }} transition={{ duration: 1, ease, delay: 0.3 + i * 0.1 }} style={{ height: "100%", background: t.dias === tmax ? "var(--grad-orange)" : "#1f5be0" }} />
                    </div>
                    <b className="num" style={{ textAlign: "right" }}>{t.dias < 1 ? "< 1 d" : `${fmt(t.dias, 0)} d`}</b>
                  </div>
                ))}
              </div>
              <div style={{ borderTop: "1px solid var(--line)", marginTop: 14, paddingTop: 12, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <span style={{ fontSize: 13 }}>Ciclo completo envio → operante</span>
                <b style={{ fontSize: 22 }}><Counter to={D.tempos[4].dias} suffix=" dias" /></b>
              </div>
            </Item>
          </div>
        </Stagger>
      </div>
    </section>
  );
}

/* ============ 03 ONBOARDING ============ */
function Onboarding() {
  const c = D.cancel;
  const pp = D.propostasParadas;
  return (
    <section id="onboarding" className="section dark">
      <div className="wrap">
        <SectionHead
          idx="03"
          label="Onboarding e desistências"
          title={<><Counter to={onb60} /> clientes aceitos e parados <span className="grad-text">há +60 dias</span></>}
        >
          <div className="row">
            <Pill kind="warn">{fmt((onb60 / onbTotal) * 100, 0)}% do onboarding sem avançar há +60 dias</Pill>
            <Pill kind="up">{T.onboarding} clientes em onboarding hoje</Pill>
          </div>
        </SectionHead>

        <Stagger className="grid-2" style={{ gridTemplateColumns: "1.45fr 1fr" }}>
          <Item className="card">
            <div className="card-label" style={{ marginBottom: 14 }}>Dias desde o último avanço · clientes em onboarding</div>
            <AgingBar data={D.aging} />
            <div style={{ height: 1, background: "var(--line-dark)", margin: "22px 0 18px" }} />
            <StageRisk data={D.agingPorEtapa} />
          </Item>
          <div style={{ display: "grid", gap: 14 }}>
            <Item className="card">
              <CardBar />
              <div className="card-label">Onde a desistência se concentra</div>
              <p style={{ fontSize: 14.5, lineHeight: 1.55, marginTop: 10, color: "rgba(255,255,255,.85)" }}>
                <b style={{ color: "#ffbf6e" }}>{D.agingPorEtapa[1].risco} empresas</b> pararam logo após o cadastro, sem subir colaboradores (mediana de {D.agingPorEtapa[1].mediana} dias). Outras <b style={{ color: "#ffbf6e" }}>{D.agingPorEtapa[4].risco}</b> receberam os cartões e não começaram a operar.
              </p>
            </Item>
            <Item className="card" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <div className="card-label">Canceladas</div>
                <div style={{ fontSize: 34, fontWeight: 800, marginTop: 6 }}><Counter to={c.total} /></div>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,.6)" }}>{fmt(cancelPct, 1)}% das propostas</div>
              </div>
              <div>
                <div className="card-label">Cancelam em</div>
                <div style={{ fontSize: 34, fontWeight: 800, marginTop: 6 }} className="grad-text"><Counter to={c.diasMedianos} suffix=" d" /></div>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,.6)" }}>mediana após criação</div>
              </div>
              <p className="footnote" style={{ gridColumn: "1 / -1", marginTop: 0 }}>
                {c.ate7} de {c.comData} cancelamentos com data aconteceram na primeira semana: a desistência formal ocorre antes do aceite.
              </p>
            </Item>
            <Item className="card">
              <div className="card-label">Propostas sem resposta</div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 6 }}>
                <span style={{ fontSize: 34, fontWeight: 800 }}><Counter to={pp.mais90} /></span>
                <span style={{ fontSize: 13, color: "rgba(255,255,255,.65)" }}>de {pp.total} enviadas estão abertas há +90 dias</span>
              </div>
              <div className="row" style={{ marginTop: 10 }}>
                <Pill kind="warn">Candidatas a reativação ou baixa</Pill>
              </div>
            </Item>
          </div>
        </Stagger>
      </div>
    </section>
  );
}

/* ============ 04 ASSOCIAÇÕES ============ */
function Associacoes() {
  const R = D.assocResumo;
  return (
    <section id="associacoes" className="section light">
      <div className="wrap">
        <SectionHead
          idx="04"
          label="Associações comerciais"
          title={<>{R.total} associações vendendo. <span className="grad-text">{R.novas2026} estrearam</span> em 2026.</>}
        >
          <div className="row">
            <Pill kind="up">Via associação: {fmt(convAc, 1)}% viram operantes</Pill>
            <Pill kind="warn">Sem associação: {fmt(semAc.conv, 0)}%</Pill>
          </div>
        </SectionHead>

        <Stagger className="grid-2" style={{ gridTemplateColumns: "1.5fr 1fr" }}>
          <Item className="card">
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14, gap: 12, flexWrap: "wrap" }}>
              <span className="card-label">Top 10 por clientes operantes</span>
              <span className="row" style={{ gap: 14, fontSize: 11.5, color: "var(--muted)" }}>
                <span className="row" style={{ gap: 5 }}><i style={{ width: 9, height: 9, background: "#e3ecfc" }} />enviadas</span>
                <span className="row" style={{ gap: 5 }}><i style={{ width: 9, height: 9, background: "#1f5be0" }} />operantes</span>
                <span>conv.</span>
              </span>
            </div>
            <AssocRanking data={D.assocTop} />
            <p className="footnote">As 10 primeiras concentram {fmt(R.top10share, 0)}% dos clientes operantes vindos de associações.</p>
          </Item>
          <div style={{ display: "grid", gap: 14 }}>
            <Item className="card" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <div>
                <div className="card-label">Ativas em 2026</div>
                <div style={{ fontSize: 32, fontWeight: 800, marginTop: 6 }}><Counter to={R.ativas2026} /></div>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>eram {R.ativas2025} em 2025</div>
              </div>
              <div>
                <div className="card-label">Com operante</div>
                <div style={{ fontSize: 32, fontWeight: 800, marginTop: 6 }} className="grad-text"><Counter to={R.comOperante} /></div>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{fmt((R.comOperante / R.total) * 100, 0)}% das associações</div>
              </div>
            </Item>
            <Item className="card">
              <CardBar />
              <div className="card-label" style={{ marginBottom: 10 }}>Melhor conversão · mín. 10 propostas</div>
              {D.assocConvTop.slice(0, 4).map((a) => (
                <div key={a.ac} style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, padding: "6px 0", borderBottom: "1px solid var(--line)" }}>
                  <span>{acName(a.ac)}</span>
                  <span className="num"><span style={{ color: "var(--muted)", marginRight: 10 }}>{a.operantes}/{a.enviadas}</span><b style={{ color: "var(--blue-700)" }}>{fmt(a.conv, 0)}%</b></span>
                </div>
              ))}
            </Item>
            <Item className="card">
              <div className="card-label" style={{ marginBottom: 10 }}>Pedem acompanhamento</div>
              {D.assocConvBottom.map((a) => (
                <div key={a.ac} style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, padding: "6px 0", borderBottom: "1px solid var(--line)" }}>
                  <span>{acName(a.ac)}</span>
                  <span className="num"><span style={{ color: "var(--muted)", marginRight: 10 }}>{a.operantes}/{a.enviadas}</span><b style={{ color: "#ea580c" }}>{fmt(a.conv, 0)}%</b></span>
                </div>
              ))}
            </Item>
          </div>
        </Stagger>
      </div>
    </section>
  );
}

/* ============ 05 SÍNTESE ============ */
function Sintese({ live }) {
  const takeaways = [
    { k: `+${fmt(crescMedia, 0)}%`, t: "Escala", d: `O ritmo saltou de ${fmt(media25, 0)} para ${fmt(media26, 0)} propostas/mês, puxado pela entrada de ${D.assocResumo.novas2026} novas associações.` },
    { k: `${onb60}`, t: "Gargalo", d: "Clientes aceitos e parados há +60 dias, sobretudo entre o cadastro da empresa e o de colaboradores. É a receita mais próxima de ser destravada." },
    { k: `${fmt(convAc / semAc.conv, 1)}×`, t: "Canal", d: "Propostas via associação convertem mais que o dobro das avulsas. Replicar o modelo das ACs de alta conversão nas que ainda não ativaram clientes." },
  ];
  return (
    <section id="sintese" className="section deep">
      <div style={{ position: "absolute", inset: 0, zIndex: 0, opacity: 0.55 }}>
        <WaveScene tone="calm" live={live} />
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(4,15,38,.95) 30%, rgba(4,15,38,.6) 100%)" }} />
      </div>
      <div className="wrap">
        <SectionHead idx="05" label="Síntese" title={<>O que 2026 deixa para <span className="grad-text">2027</span></>} />
        <Stagger className="grid-4" style={{ gridTemplateColumns: "repeat(3, 1fr)", marginBottom: 14 }}>
          {takeaways.map((x, i) => (
            <Item key={x.t} className="card">
              <CardBar delay={0.3 + i * 0.1} />
              <div className="mono" style={{ fontSize: 11, color: "#ff9a3c", letterSpacing: ".12em" }}>{String(i + 1).padStart(2, "0")} · {x.t.toUpperCase()}</div>
              <div style={{ fontSize: 44, fontWeight: 800, margin: "10px 0 8px", letterSpacing: "-0.04em" }}>{x.k}</div>
              <p style={{ fontSize: 14, lineHeight: 1.55, color: "rgba(255,255,255,.72)" }}>{x.d}</p>
            </Item>
          ))}
        </Stagger>
        <Stagger className="grid-2" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <Item className="card">
            <div className="card-label" style={{ marginBottom: 14 }}>Produtos de interesse nas propostas</div>
            <MixBars data={D.produtos.slice(0, 5)} dark />
          </Item>
          <Item className="card">
            <div className="card-label" style={{ marginBottom: 14 }}>Tipo de contrato</div>
            <MixBars data={D.contrato} total={D.contrato.reduce((a, b) => a + b.n, 0)} dark />
            <p className="footnote">Base: {fmt(T.enviadas)} propostas do Portal MVE (planilha POL), criadas entre set/2025 e {"10/12/2026"}. {fmt(prodTotal)} indicações de produto.</p>
          </Item>
        </Stagger>
      </div>
    </section>
  );
}
