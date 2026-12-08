varying vec3 vNormal;
varying vec3 vViewPosition;
uniform float uTime;

void main() {
  float pulse = 1.0 + 0.08 * sin(uTime * 3.2);
  vec4 mvPosition = modelViewMatrix * vec4(position * pulse, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vViewPosition = -mvPosition.xyz;
  gl_Position = projectionMatrix * mvPosition;
}
