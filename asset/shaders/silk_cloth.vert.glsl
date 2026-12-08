uniform float uTime;
varying vec2 vUv;
varying float vShade;

void main() {
  vUv = uv;
  vec3 p = position;
  float amp = (1.0 - uv.y) * 0.07;
  float ph = p.x * 4.2 + uTime * 1.5 + p.y * 2.2;
  p.z += sin(ph) * amp;
  vShade = 0.86 + cos(ph) * amp * 3.5;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
