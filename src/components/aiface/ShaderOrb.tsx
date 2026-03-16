"use client";

import { useThree, useFrame } from "@react-three/fiber";
import { useMemo, useRef, useEffect } from "react";
import * as THREE from "three";

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform float u_time;
  uniform float u_mode;
  uniform float u_fullscreen;
  uniform vec2 u_resolution;
  varying vec2 vUv;

  // Generic 2D Simplex Noise from Inigo Quilez
  vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }
  float snoise(vec2 v){
    const vec4 C = vec4(0.211324865405187, 0.366025403784439,
             -0.577350269189626, 0.024390243902439);
    vec2 i  = floor(v + dot(v, C.yy) );
    vec2 x0 = v -   i + dot(i, C.xx);
    vec2 i1;
    i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod(i, 289.0);
    vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
    + i.x + vec3(0.0, i1.x, 1.0 ));
    vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
    m = m*m ;
    m = m*m ;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
    vec3 g;
    g.x  = a0.x  * x0.x  + h.x  * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  void main() {
    // Center the UV coordinates (0 to 1 -> -0.5 to 0.5)
    vec2 uv = vUv - 0.5;
    
    // Distance from the center
    float dist = length(uv);
    
    // Smooth circle mask for anti-aliasing edge
    float circle = u_fullscreen > 0.5 ? 1.0 : smoothstep(0.5, 0.49, dist);
    
    if (u_fullscreen < 0.5 && dist > 0.5) {
      discard; // Transparent outside the circle
    }
    
    // Aspect correction for patterns
    vec2 patternUv = uv;
    if (u_resolution.y > 0.0) {
      patternUv.x *= u_resolution.x / u_resolution.y;
    }
    
    vec3 finalColor = vec3(0.0);

    if (u_mode < 0.5) {
      // DEFAULT: Liquid Metal (Swirl)
      float angle = atan(patternUv.y, patternUv.x);
      float radius = length(patternUv);
      vec2 polarUv = vec2(angle * 1.5 + u_time * 0.2, radius * 3.0 - u_time * 0.4);
      
      float n1 = snoise(polarUv * 1.5 + u_time * 0.3);
      float n2 = snoise(vec2(polarUv.x * 2.0, polarUv.y * 1.5) - u_time * 0.5);
      
      vec2 distortedUv = patternUv + vec2(n1, n2) * 0.2;
      float n3 = snoise(distortedUv * 5.0 + u_time * 0.5);
      
      float intensity = smoothstep(-0.2, 0.8, n3);
      float highlight = pow(1.0 - abs(n3 * 2.0 - 1.0), 30.0);
      
      // Edge shadow removed if fullscreen to avoid dark ring on screen
      float edgeShadow = u_fullscreen > 0.5 ? 0.0 : smoothstep(0.35, 0.5, dist);
      
      vec3 baseColor = mix(vec3(0.05), vec3(0.95), intensity);
      finalColor = baseColor + vec3(1.0) * highlight * 0.8;
      finalColor = mix(finalColor, vec3(0.0), edgeShadow * 1.5);
      
      float centerDarkness = smoothstep(0.0, 0.3, length(patternUv));
      finalColor = mix(vec3(0.0), finalColor, centerDarkness + 0.2);

    } else if (u_mode < 1.5) {
      // MODE 1: Ring Mode
      float r = length(patternUv);
      float ring = smoothstep(0.35, 0.38, r) - smoothstep(0.38, 0.41, r);
      float n = snoise(patternUv * 6.0 - vec2(u_time * 0.5, u_time * 0.5));
      float glow = exp(-8.0 * abs(r - 0.38));
      finalColor = vec3(0.9, 0.95, 1.0) * (ring + glow * 0.4) * (0.6 + 0.5 * n);

    } else if (u_mode < 2.5) {
      // MODE 2: Glow Crescent Mode
      vec2 offset = vec2(0.04 * sin(u_time), 0.04 * cos(u_time));
      float r1 = length(patternUv);
      float r2 = length(patternUv - offset);
      float crescent = smoothstep(0.4, 0.2, r1) * smoothstep(0.2, 0.4, r2);
      float pulse = 0.5 + 0.5 * sin(u_time * 2.0);
      finalColor = mix(vec3(0.02, 0.0, 0.05), vec3(0.3, 0.1, 0.8), crescent + pulse * 0.05);
      finalColor += vec3(0.1, 0.4, 1.0) * exp(-6.0 * r1) * (0.5 + 0.5 * pulse);

    } else if (u_mode < 3.5) {
      // MODE 3: Glitch Mode
      float scanline = sin(patternUv.y * 150.0 - u_time * 10.0) * 0.04;
      float n = snoise(vec2(patternUv.y * 10.0, u_time));
      float glitchOffset = step(0.9, n) * 0.05 * sin(u_time * 20.0);
      
      float r = snoise(patternUv * 10.0 + vec2(glitchOffset, 0.0));
      float g = snoise(patternUv * 10.0);
      float b = snoise(patternUv * 10.0 - vec2(glitchOffset, 0.0));
      
      vec3 col = vec3(r, g, b);
      col = smoothstep(0.2, 0.8, col);
      
      float block = step(0.85, snoise(vec2(floor(patternUv.y * 15.0), floor(u_time * 8.0))));
      col = mix(col, vec3(1.0, 0.3, 0.1), block * 0.4);
      
      finalColor = col - scanline;

    } else {
      // MODE 4: Star Field Mode
      float n = snoise(patternUv * 120.0 + vec2(u_time * 0.5, 0.0));
      float star = step(0.95, n);
      star *= (0.5 + 0.5 * sin(u_time * 5.0 + n * 100.0));
      
      float cloud = snoise(patternUv * 2.0 - vec2(u_time * 0.1, u_time * 0.2));
      finalColor = vec3(star) + vec3(0.05, 0.1, 0.2) * smoothstep(0.2, 0.8, cloud);
    }

    gl_FragColor = vec4(finalColor, circle);
  }
`;

export default function ShaderOrb({ mode, isWatchMode }: { mode: number, isWatchMode: boolean }) {
  const mesh = useRef<THREE.Mesh>(null);
  const { viewport } = useThree();

  const uniforms = useMemo(
    () => ({
      u_time: { value: 0 },
      u_mode: { value: mode },
      u_fullscreen: { value: isWatchMode ? 1.0 : 0.0 },
      u_resolution: { value: new THREE.Vector2(viewport.width, viewport.height) }
    }),
    []
  );

  useEffect(() => {
    if (mesh.current) {
      // @ts-ignore
      mesh.current.material.uniforms.u_mode.value = mode;
      // @ts-ignore
      mesh.current.material.uniforms.u_fullscreen.value = isWatchMode ? 1.0 : 0.0;
    }
  }, [mode, isWatchMode]);

  useFrame((state) => {
    if (mesh.current) {
      // @ts-ignore
      mesh.current.material.uniforms.u_time.value = state.clock.elapsedTime;
      // @ts-ignore
      mesh.current.material.uniforms.u_resolution.value.set(viewport.width, viewport.height);
    }
  });

  return (
    <mesh ref={mesh} scale={[viewport.width, viewport.height, 1]}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent={true}
      />
    </mesh>
  );
}
