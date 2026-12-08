varying vec3 vNormal;
varying vec3 vViewPosition;
uniform float uTime;
uniform vec3 uColor;

void main() {
  vec3 viewDir = normalize(vViewPosition);
  float fresnel = pow(1.0 - max(dot(vNormal, viewDir), 0.0), 2.2);
  float shimmer = 0.65 + 0.35 * sin(uTime * 4.0);
  gl_FragColor = vec4(uColor, fresnel * shimmer * 0.85);
}
