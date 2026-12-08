varying float vHeight;
uniform vec3 uTopColor;
uniform vec3 uHorizonColor;
uniform vec3 uBottomColor;

void main() {
  vec3 col = mix(uHorizonColor, uTopColor, smoothstep(0.0, 0.55, max(vHeight, 0.0)));
  col = mix(uBottomColor, col, smoothstep(-0.2, 0.05, vHeight));
  gl_FragColor = vec4(col, 1.0);
}
