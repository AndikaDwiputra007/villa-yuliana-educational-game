uniform float uTime;
uniform float uLit;
uniform float uSeed;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

void main() {
  vec2 p = vec2((vUv.x - 0.5) * 2.0, vUv.y);
  vec2 q = vec2(p.x * 2.0 + uSeed, p.y * 2.6 - uTime * 2.4);
  float n = 0.65 * noise(q) + 0.35 * noise(q * 2.0);
  float body = abs(p.x) * (1.15 + p.y * 1.8) + p.y * 0.95 - n * 0.62;
  float shape = (1.0 - smoothstep(0.0, 1.0, body)) * smoothstep(0.0, 0.12, p.y);
  vec3 col = mix(vec3(1.0, 0.30, 0.04), vec3(1.0, 0.86, 0.38), shape * shape);
  float a = clamp(shape * 1.7, 0.0, 1.0) * uLit;
  gl_FragColor = vec4(col * a * 1.5, a);
}
