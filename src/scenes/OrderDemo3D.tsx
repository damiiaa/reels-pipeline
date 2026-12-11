import React from "react";
import {interpolate, useCurrentFrame, useVideoConfig} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import * as THREE from "three";
import {COLORS, easeInOutCubic} from "../lib/tokens";

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);

/** Girs sobre eixos FIXOS de l'espai (x → dreta, y → amunt, z → cap a l'espectador). */
const forward = (deg: number) => new THREE.Quaternion().setFromAxisAngle(X, THREE.MathUtils.degToRad(-deg));
const right = (deg: number) => new THREE.Quaternion().setFromAxisAngle(Y, THREE.MathUtils.degToRad(-deg));

/**
 * Orientació final del mòbil:
 *  - "AB": primer endavant 90°, després dreta 90°  → la pantalla acaba mirant al SOSTRE
 *  - "BA": primer dreta 90°, després endavant 90°  → la pantalla acaba mirant cap a un COSTAT
 * (aplicar un gir sobre eixos fixos = multiplicar per l'esquerra)
 */
export const orientation = (order: "AB" | "BA", first: number, second: number): THREE.Quaternion =>
  order === "AB"
    ? right(second).multiply(forward(first))
    : forward(second).multiply(right(first));

const Phone: React.FC<{q: THREE.Quaternion; color: string; x: number}> = ({q, color, x}) => (
  <group position={[x, 0, 0]}>
    <group quaternion={q}>
      <mesh>
        <boxGeometry args={[1.1, 2.2, 0.12]} />
        <meshStandardMaterial color="#10131c" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0, 0.065]}>
        <planeGeometry args={[0.98, 2.08]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.55} />
      </mesh>
      {/* fletxa = normal de la pantalla */}
      <arrowHelper args={[new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, 0.08), 1.9, color, 0.45, 0.28]} />
    </group>
    <axesHelper args={[1.9]} />
  </group>
);

type Props = {width: number; height: number; windows?: {w1: [number, number]; w2: [number, number]}};

/** Doble simulació 3D: A·B (cian) a l'esquerra, B·A (ambre) a la dreta. */
export const OrderDemo3D: React.FC<Props> = ({width, height, windows = {w1: [0.8, 2.2], w2: [2.8, 4.2]}}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const ramp = (win: [number, number]) =>
    interpolate(t, win, [0, 90], {extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeInOutCubic});
  const a1 = ramp(windows.w1);
  const a2 = ramp(windows.w2);

  return (
    <ThreeCanvas width={width} height={height} camera={{position: [0, 2.4, 6.4], fov: 42}}>
      <ambientLight intensity={0.7} />
      <pointLight position={[3, 5, 6]} intensity={60} />
      <Phone q={orientation("AB", a1, a2)} color={COLORS.cyan} x={-1.45} />
      <Phone q={orientation("BA", a1, a2)} color={COLORS.amber} x={1.45} />
    </ThreeCanvas>
  );
};
