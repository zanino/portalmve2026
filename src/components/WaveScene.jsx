"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const vert = /* glsl */ `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uAmp;
  attribute float aSeed;
  varying float vH;
  varying float vSeed;
  varying float vFade;
  void main() {
    vec3 p = position;
    float t = uTime * 0.35;
    float h = sin(p.x * 0.32 + t * 1.6) * 0.55
            + cos(p.z * 0.45 + t * 1.1) * 0.45
            + sin((p.x + p.z) * 0.18 + t) * 0.6;
    float d = distance(p.xz, uMouse * vec2(14.0, 6.0));
    h += exp(-d * d * 0.03) * 0.9;
    p.y += h * uAmp;
    vH = h;
    vSeed = aSeed;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = (2.2 + aSeed * 1.6) * (26.0 / -mv.z);
    vFade = smoothstep(42.0, 8.0, -mv.z);
  }
`;

const frag = /* glsl */ `
  uniform vec3 uBlue;
  uniform vec3 uWhite;
  uniform vec3 uOrange;
  uniform vec3 uOrange2;
  varying float vH;
  varying float vSeed;
  varying float vFade;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    float a = smoothstep(0.5, 0.1, r);
    vec3 col = mix(uBlue, uWhite, smoothstep(-0.6, 1.4, vH));
    float hot = step(0.965, vSeed) * smoothstep(0.2, 1.2, vH);
    col = mix(col, mix(uOrange, uOrange2, vSeed), hot);
    gl_FragColor = vec4(col, a * vFade * (0.55 + hot * 0.45));
  }
`;

function Field({ tone }) {
  const mat = useRef();
  const pts = useRef();
  const pointer = useRef(new THREE.Vector2()).current;
  const mouse = useRef(new THREE.Vector2());
  useEffect(() => {
    const on = (e) => pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    window.addEventListener("pointermove", on);
    return () => window.removeEventListener("pointermove", on);
  }, [pointer]);

  const geo = useMemo(() => {
    const W = 110, D = 52, sx = 0.57, sz = 0.57;
    const pos = new Float32Array(W * D * 3);
    const seed = new Float32Array(W * D);
    let i = 0;
    for (let x = 0; x < W; x++) {
      for (let z = 0; z < D; z++) {
        pos[i * 3] = (x - W / 2) * sx;
        pos[i * 3 + 1] = 0;
        pos[i * 3 + 2] = (z - D / 2) * sz;
        seed[i] = Math.random();
        i++;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    return g;
  }, []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2() },
      uAmp: { value: tone === "calm" ? 0.7 : 1 },
      uBlue: { value: new THREE.Color(tone === "calm" ? "#1d4fd6" : "#2a62ee") },
      uWhite: { value: new THREE.Color("#dfe9ff") },
      uOrange: { value: new THREE.Color("#ff5a1f") },
      uOrange2: { value: new THREE.Color("#ffbf6e") },
    }),
    [tone]
  );

  useFrame((state, dt) => {
    if (!mat.current) return;
    mat.current.uniforms.uTime.value += Math.min(dt, 0.05);
    mouse.current.lerp(pointer, 0.04);
    mat.current.uniforms.uMouse.value.copy(mouse.current);
    if (pts.current) pts.current.rotation.y = mouse.current.x * 0.06;
  });

  return (
    <points ref={pts} geometry={geo} position={[0, -2.2, 0]}>
      <shaderMaterial
        ref={mat}
        vertexShader={vert}
        fragmentShader={frag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export default function WaveScene({ tone = "bright", live = true }) {
  return (
    <Canvas
      dpr={[1, 1.25]}
      frameloop={live ? "always" : "never"}
      camera={{ position: [0, 3.2, 15], fov: 48 }}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0 }}
      onCreated={({ camera }) => camera.lookAt(0, -1, 0)}
    >
      <Field tone={tone} />
    </Canvas>
  );
}
