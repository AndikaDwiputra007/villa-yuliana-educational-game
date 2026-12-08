import * as THREE from 'three';

export function createArtifactAuraMesh(radius = 0.36) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xffcc44) }
    },
    vertexShader:  `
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
    `,
    fragmentShader:  `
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
    `
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 14), material);
  return { mesh, material };
}

export function createSkyDomeShader(scene) {
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(0x3a7bd5) },
      uHorizonColor: { value: new THREE.Color(0xdbeeff) },
      uBottomColor: { value: new THREE.Color(0x7fa37c) }
    },
    vertexShader:  `
      varying float vHeight;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vHeight = normalize(position).y;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader:  `
      varying float vHeight;
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      void main() {
        vec3 col = mix(uHorizonColor, uTopColor, smoothstep(0.0, 0.55, max(vHeight, 0.0)));
        col = mix(uBottomColor, col, smoothstep(-0.2, 0.05, vHeight));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });

  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(145, 16, 12), skyMaterial);
  scene.add(skyMesh);
  return { skyMesh, skyMaterial };
}

export function createFlame(width = 0.7, height = 1.1) {
  const uniforms = { uTime: { value: 0 }, uLit: { value: 0 }, uSeed: { value: Math.random() * 10 } };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader:  `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader:  `
      uniform float uTime; uniform float uLit; uniform float uSeed;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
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
    `
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  mesh.geometry.translate(0, height / 2, 0);
  mesh.visible = false;
  mesh.renderOrder = 5;
  return { mesh, uniforms };
}

export function createSilkCloth(width = 1.5, height = 2.0) {
  const uniforms = { uTime: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    vertexShader:  `
      uniform float uTime;
      varying vec2 vUv; varying float vShade;
      void main() {
        vUv = uv;
        vec3 p = position;
        float amp = (1.0 - uv.y) * 0.07;
        float ph = p.x * 4.2 + uTime * 1.5 + p.y * 2.2;
        p.z += sin(ph) * amp;
        vShade = 0.86 + cos(ph) * amp * 3.5;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader:  `
      uniform float uTime;
      varying vec2 vUv; varying float vShade;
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
    `
  });
  const geo = new THREE.PlaneGeometry(width, height, 12, 16);
  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, uniforms };
}
