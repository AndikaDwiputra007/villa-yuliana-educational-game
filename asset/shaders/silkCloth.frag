uniform float uTime;
varying vec2 vUv;
varying float vShade;

void main() {
  vec3 red = vec3(0.42, 0.025, 0.06);
  vec3 gold = vec3(0.72, 0.42, 0.07);
  vec3 dark = vec3(0.14, 0.008, 0.03);
  vec2 f = fract(vUv * vec2(6.0, 8.0));
  float bandG = step(f.x, 0.08) + step(f.y, 0.08);
  float bandD = step(0.42, f.x) * step(f.x, 0.5) + step(0.42, f.y) * step(f.y, 0.5);
  vec3 col = mix(red, dark, clamp(bandD, 0.0, 1.0));
  col = mix(col, gold, clamp(bandG, 0.0, 1.0));
  float sheen = 0.5 + 0.5 * sin(vUv.x * 3.0 + vUv.y * 2.0 + uTime * 0.7);
  col = col * vShade + gold * 0.08 * sheen;
  gl_FragColor = vec4(col, 1.0);
}
