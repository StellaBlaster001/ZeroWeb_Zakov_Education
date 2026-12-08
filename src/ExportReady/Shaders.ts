// ZERO WEB : ZAKOV - ExportReady GLSL shaders (post-process, anomalies, radiation fog)
// Pure GLSL ES 3.0-compatible strings consumed by THREE.ShaderMaterial (WebGL 2.0).
import * as THREE from 'three';

export const POST_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

/** Final composite: night grading, NVG green filter, radiation haze, damage vignette, film grain. */
export const POST_FRAG = /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uTime;
uniform float uNvg;
uniform float uNight;
uniform float uDamage;
uniform float uRad;
uniform float uBleed;
uniform vec2 uResolution;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec4 col = texture2D(tDiffuse, vUv);
  vec3 c = col.rgb;
  vec2 d = vUv - 0.5;
  d.x *= uResolution.x / max(uResolution.y, 1.0);
  float r = length(d);

  // dusk / night colour grading (cool & dark)
  vec3 nightCol = c * vec3(0.55, 0.62, 0.9);
  c = mix(c, nightCol, uNight * 0.6);

  // night-vision goggles
  if (uNvg > 0.5) {
    float lum = dot(c, vec3(0.299, 0.587, 0.114));
    lum = pow(clamp(lum * 4.2, 0.0, 1.0), 0.8);
    float n = hash(vUv * uResolution + uTime * 60.0) * 0.18;
    float scan = 0.92 + 0.08 * sin(vUv.y * uResolution.y * 1.4 + uTime * 8.0);
    c = vec3(0.12, 1.0, 0.28) * (lum + n) * scan;
    c *= smoothstep(0.78, 0.35, r);
  }

  // radiation haze: green edge tint + crawling grain
  if (uRad > 0.0) {
    float g = hash(vUv * 300.0 + floor(uTime * 24.0));
    c = mix(c, c * vec3(0.7, 1.15, 0.6) + vec3(0.0, 0.05, 0.0), uRad * smoothstep(0.2, 0.75, r));
    c += (g - 0.5) * 0.12 * uRad;
  }

  // damage / bleeding red vignette
  float vig = smoothstep(0.35, 0.85, r);
  float pulse = 0.5 + 0.5 * sin(uTime * 6.0);
  c = mix(c, vec3(0.55, 0.0, 0.0), vig * clamp(uDamage + uBleed * 0.35 * pulse, 0.0, 0.85));

  // base cinematic vignette + grain
  c *= 1.0 - 0.35 * smoothstep(0.45, 1.05, r);
  c += (hash(vUv * uResolution + uTime) - 0.5) * 0.025;
  gl_FragColor = vec4(c, 1.0);
}`;

export function createPostMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: POST_VERT,
    fragmentShader: POST_FRAG,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tDiffuse: { value: null },
      uTime: { value: 0 },
      uNvg: { value: 0 },
      uNight: { value: 0 },
      uDamage: { value: 0 },
      uRad: { value: 0 },
      uBleed: { value: 0 },
      uResolution: { value: new THREE.Vector2(1, 1) },
    },
  });
}

/** Electric anomaly: crackling plasma sphere (additive). */
export function createAnomalyMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color('#6ad0ff') } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vP;
      uniform float uTime;
      void main() {
        vN = normalize(normalMatrix * normal);
        vP = position;
        vec3 p = position * (1.0 + 0.06 * sin(uTime * 9.0 + position.y * 7.0));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vN; varying vec3 vP;
      uniform float uTime; uniform vec3 uColor;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      void main() {
        float rim = pow(1.0 - abs(vN.z), 2.2);
        float arcs = step(0.93, fract(sin(dot(floor(vP * 6.0 + uTime * 3.0), vec3(1.7, 9.2, 3.1))) * 43.7));
        float flick = 0.7 + 0.3 * hash(vec3(floor(uTime * 20.0)));
        vec3 c = uColor * (rim * 1.6 + arcs * 1.4) * flick;
        gl_FragColor = vec4(c, clamp(rim + arcs, 0.0, 1.0) * 0.9);
      }`,
  });
}

/** Radiation contamination fog patch: animated green radial cloud on the ground. */
export function createRadFogMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform float uTime;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        vec2 d = vUv - 0.5;
        float r = length(d) * 2.0;
        float n = noise(vUv * 6.0 + uTime * 0.25) * 0.6 + noise(vUv * 13.0 - uTime * 0.4) * 0.4;
        float a = smoothstep(1.0, 0.2, r) * (0.25 + 0.35 * n);
        gl_FragColor = vec4(vec3(0.45, 0.85, 0.2) * (0.6 + n * 0.6), a * 0.55);
      }`,
  });
}

/** Extraction beacon: vertical soft beam. */
export function createBeamMaterial(color = '#ffd34a'): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform float uTime; uniform vec3 uColor;
      void main() {
        float a = (1.0 - vUv.y) * (0.35 + 0.15 * sin(uTime * 3.0 + vUv.y * 10.0));
        gl_FragColor = vec4(uColor, a);
      }`,
  });
}
