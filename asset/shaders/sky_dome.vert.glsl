varying float vHeight;

void main() {
  vec4 worldPosition = modelMatrix * vec4(position, 1.0);
  vHeight = normalize(position).y;
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
