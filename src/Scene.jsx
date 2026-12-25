import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { stage } from './stage.js';
import { play } from './sound.js';

const LAYERS = ['L_interface', 'L_apis', 'L_agents', 'L_infra'];
const SPREAD = [[0, -0.15, 2.0], [0, 0, 0.75], [0, 0.1, -0.6], [0, 0, -2.0]];
const ANCHORS = [[-1.3, -0.75, 1.15], [1.4, 1.2, 0.35], [-1.4, 1.2, -0.2], [1.5, 1.75, 0]];
const jackAt = (i) => new THREE.Vector3([-1.02, -0.34, 0.34, 1.02][i % 4], [0.83, 0.3, -0.23][Math.floor(i / 4)], 0.36);
const v = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = THREE.MathUtils.damp;

function useAssets(onProgress, onReady) {
  const gl = useThree((s) => s.gl);
  const [assets, setAssets] = useState(null);
  useEffect(() => {
    let live = true;
    const manager = new THREE.LoadingManager();
    manager.onProgress = (_, done, total) => onProgress(done / total);
    const ktx = new KTX2Loader(manager).setTranscoderPath('/basis/').detectSupport(gl);
    const draco = new DRACOLoader(manager).setDecoderPath('/draco/');
    const gltf = new GLTFLoader(manager).setDRACOLoader(draco);
    Promise.all([
      gltf.loadAsync('/models/exchange.glb'),
      ...['wood', 'labels', 'floor'].map((n) => ktx.loadAsync(`/tex/${n}.ktx2`)),
    ]).then(([model, wood, labels, floor]) => {
      if (!live) return;
      wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
      for (const t of [wood, labels]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; }
      setAssets({ model: model.scene, wood, labels, floor });
      onReady(true);
    }).catch((e) => { console.warn(e); onReady(false); });
    return () => { live = false; ktx.dispose(); draco.dispose(); };
  }, [gl]);
  return assets;
}

function prepare({ model, wood, labels }) {
  const layers = LAYERS.map((name) => model.getObjectByName(name));
  const materials = layers.map(() => []);
  layers.forEach((layer, li) => {
    const own = new Map(); // one material copy per layer, so a layer can be dimmed on its own
    layer.traverse((o) => {
      if (!o.isMesh) return;
      const name = o.material.name;
      if (!own.has(o.material)) {
        const m = name === 'glass'
          ? new THREE.MeshStandardMaterial({ color: '#dfe8e4', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false })
          : o.material.clone();
        if (name === 'walnut') { m.map = wood; m.color.set('#ffffff'); }
        if (name === 'labels') { m.map = labels; m.color.set('#e6ddc8'); m.roughness = 0.85; m.envMapIntensity = 0.4; }
        if (name === 'filament') m.emissiveIntensity = 3;
        m.userData.base = m.color.clone();
        own.set(o.material, m);
        materials[li].push(m);
      }
      o.material = own.get(o.material);
    });
  });
  const lamps = Array.from({ length: 12 }, (_, i) => {
    const lamp = model.getObjectByName(`lamp_${i}`);
    lamp.material = lamp.material.clone();
    lamp.material.emissive.set('#ff9a3c');
    return lamp;
  });
  return { model, layers, materials, lamps, dial: model.getObjectByName('dial'), needle: model.getObjectByName('needle'),
    keys: [0, 1, 2, 3].map((i) => model.getObjectByName(`key_${i}`)) };
}

function Cord({ from, jack, color, sag }) {
  const mesh = useRef();
  const end = useRef(jackAt(jack));
  const last = useRef(null);
  const curve = useMemo(() => new THREE.CatmullRomCurve3([0, 1, 2, 3, 4].map(() => v(0, 0, 0))), []);
  useFrame((_, dt) => {
    const to = jackAt(jack);
    end.current.lerp(to, 1 - Math.exp(-7 * Math.min(dt, 0.05)));
    mesh.current.visible = stage.explode < 0.04;
    if (last.current && last.current.distanceTo(end.current) < 0.002) return;
    last.current = end.current.clone();
    const a = v(...from), b = end.current, lift = b.distanceTo(to) * 0.5;
    curve.points[0].copy(a);
    curve.points[1].set(a.x, a.y + 0.12, a.z + 0.18);
    curve.points[2].set((a.x + b.x) / 2, Math.min(a.y, b.y) - sag + Math.abs(a.y - b.y) * 0.3, b.z + 0.45 + lift);
    curve.points[3].set(b.x, b.y - 0.05, b.z + 0.26 + lift);
    curve.points[4].set(b.x, b.y, b.z + 0.04 + lift);
    mesh.current.geometry.dispose();
    mesh.current.geometry = new THREE.TubeGeometry(curve, 48, 0.028, 8);
  });
  return (
    <mesh ref={mesh}>
      <bufferGeometry />
      <meshStandardMaterial color={color} roughness={0.45} />
    </mesh>
  );
}

// A bright ring on the line that has just been connected.
function Glow({ jack }) {
  const ref = useRef();
  useFrame((s) => {
    ref.current.visible = stage.work > 0 && stage.explode < 0.04;
    const t = s.clock.elapsedTime;
    ref.current.position.copy(jackAt(jack)).y += 0.09;
    ref.current.scale.setScalar(1 + Math.sin(t * 5) * 0.07);
  });
  return (
    <mesh ref={ref}>
      <torusGeometry args={[0.19, 0.022, 8, 40]} />
      <meshBasicMaterial color="#ffb347" toneMapped={false} />
    </mesh>
  );
}

function Dust({ count }) {
  const ref = useRef();
  const positions = useMemo(() => Float32Array.from({ length: count * 3 }, (_, i) => (Math.random() - 0.5) * [12, 7, 6][i % 3]), [count]);
  useFrame((s) => { ref.current.rotation.y = s.clock.elapsedTime * 0.015; ref.current.position.y = Math.sin(s.clock.elapsedTime * 0.1) * 0.2; });
  return (
    <points ref={ref}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
      <pointsMaterial size={0.022} color="#8a6a3c" transparent opacity={0.45} depthWrite={false} />
    </points>
  );
}

// Broken brass rings that only show while the cabinet is apart.
function Rings() {
  const ref = useRef();
  useFrame((s) => {
    ref.current.children.forEach((c, i) => { c.rotation.z = s.clock.elapsedTime * 0.08 * (i % 2 ? -1 : 1) + i; c.material.opacity = stage.explode * 0.5; });
    ref.current.visible = stage.explode > 0.02;
  });
  return (
    <group ref={ref} position={[0, 0, -1]}>
      {[2.3, 2.75, 3.3].map((r, i) => (
        <mesh key={r} rotation={[0.3 * i, 0.2, 0]}>
          <torusGeometry args={[r, 0.012, 6, 80, 2.2 + i]} />
          <meshStandardMaterial color="#b08238" metalness={1} roughness={0.35} transparent />
        </mesh>
      ))}
    </group>
  );
}

function Exchange({ onProgress, onReady, onJack, labels: tags }) {
  const assets = useAssets(onProgress, onReady);
  const parts = useMemo(() => assets && prepare(assets), [assets]);
  const rig = useRef(), body = useRef();
  const [jack, setJack] = useState(0);
  const anim = useRef({ explode: 0, contact: 0, work: 0, spin: 0, keys: [0, 0, 0, 0] });
  const { gl, scene, camera, size } = useThree();

  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.5;
    return () => { env.dispose(); pm.dispose(); };
  }, [gl, scene]);
  useEffect(() => { setJack(stage.jack); });

  useFrame((s, raw) => {
    if (!parts) return;
    const dt = Math.min(raw, 0.05), a = anim.current, t = s.clock.elapsedTime;
    if (stage.jack !== jack) setJack(stage.jack);
    a.explode = ease(a.explode, stage.explode, 4, dt);
    a.contact = ease(a.contact, stage.contact, 4, dt);
    const e = a.explode, narrow = size.width < 900;
    const height = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const width = height * size.width / size.height;

    // where the cabinet sits and how big it is
    let scale = narrow
      ? Math.min(0.8, width / THREE.MathUtils.lerp(4.2, 7.6, e))
      : Math.min(1.08, (width * 0.55) / THREE.MathUtils.lerp(4.0, 7.8, e));
    let x = narrow ? -0.25 * e * scale : width * 0.22 - 0.45 * e * scale;
    let y = narrow ? height * 0.19 : 0;
    // beside (or, on a phone, above) the job and project tickets
    a.work = ease(a.work, stage.work, 4, dt);
    const w = a.work;
    const workScale = narrow ? Math.min(width / 4.4, (height * 0.34) / 3.9) : Math.min(1.05, (width * 0.4) / 3.9);
    scale = THREE.MathUtils.lerp(scale, workScale, w);
    x = THREE.MathUtils.lerp(x, narrow ? 0 : width * 0.245, w);
    y = THREE.MathUtils.lerp(y, narrow ? height * (0.5 - 0.235) : 0, w);
    // at Contact it sits in a box the page reserves for it, so it can never cover the words
    const box = stage.dock?.getBoundingClientRect();
    if (a.contact > 0.01 && box) {
      const k = a.contact, unit = height / size.height;
      scale = THREE.MathUtils.lerp(scale, Math.min(box.width / 4.0, box.height / 4.0) * unit, k);
      x = THREE.MathUtils.lerp(x, (box.left + box.width / 2 - size.width / 2) * unit, k);
      y = THREE.MathUtils.lerp(y, (size.height / 2 - box.top - box.height / 2) * unit, k);
    }
    rig.current.position.set(x, y, 0);
    rig.current.scale.setScalar(scale);
    // while working through the tickets the board leans towards the line being connected
    const lean = jackAt(stage.jack);
    a.lx = ease(a.lx ?? 0, lean.x * w, 3, dt);
    a.ly = ease(a.ly ?? 0, (lean.y - 0.3) * w, 3, dt);
    const yaw = THREE.MathUtils.lerp(-0.34, 0.98, e) + Math.sin(t * 0.3) * 0.05 + s.pointer.x * 0.12 + stage.drag - w * 0.05 + a.lx * 0.22;
    rig.current.rotation.set(0.08 + e * 0.12 - s.pointer.y * 0.05 - a.ly * 0.2, yaw, 0);

    parts.layers.forEach((layer, i) => {
      const [sx, sy, sz] = SPREAD[i];
      const on = stage.active === i;
      layer.position.set(sx * e, (sy + (on ? 0.22 : 0)) * e, sz * e);
      const dim = stage.active >= 0 && !on ? 1 - 0.55 * e : 1;
      for (const m of parts.materials[i]) m.color.lerp(tmp.copy(m.userData.base).multiplyScalar(dim), Math.min(1, dt * 8));
      const tag = tags.current[i];
      if (tag) {
        const p = tmp3.set(...ANCHORS[i]).add(layer.position);
        body.current.localToWorld(p).project(camera);
        const px = THREE.MathUtils.clamp((p.x + 1) / 2 * size.width, 60, size.width - 60);
        tag.style.transform = `translate(${px}px, ${(1 - p.y) / 2 * size.height}px) translate(-50%, -50%)`;
        tag.style.opacity = e > 0.75 ? (on || stage.active < 0 ? 1 : 0.5) : 0;
      }
    });

    parts.lamps.forEach((lamp, i) => {
      lamp.material.emissiveIntensity = i === stage.jack ? 3 : 0.25 + Math.max(0, Math.sin(t * 1.3 + i * 2.4) - 0.9) * 14;
    });
    parts.needle.rotation.z = THREE.MathUtils.clamp(0.7 - stage.speed * 0.02 + Math.sin(t * 7) * 0.03, -0.75, 0.75);
    stage.speed *= 0.92;
    if (a.spin > 0) { const d = Math.min(a.spin, dt * 7); a.spin -= d; parts.dial.rotateY(-d); }
    parts.keys.forEach((k, i) => { k.rotation.x = ease(k.rotation.x, 0.38 + (a.keys[i] ? 0.5 : 0), 14, dt); });
  });

  const hit = (e) => {
    const target = e.nativeEvent.target;
    if (target.closest?.('a,button,.card,.ticket,dialog')) return;
    e.stopPropagation();
    const n = e.object.name, pan = THREE.MathUtils.clamp(e.pointer.x, -1, 1);
    const lamp = n.startsWith('lamp_') ? +n.slice(5) : nearestJack(e);
    if (lamp >= 0) { play('plug', pan); onJack(lamp); }
    else if (n === 'dial') { anim.current.spin = Math.PI * 1.6; play('dial', pan); }
    else if (n.startsWith('key_')) { const i = +n.slice(4); anim.current.keys[i] ^= 1; play('tick', pan); }
  };
  // jacks and name strips are merged meshes, so find the jack from where the click landed
  const nearestJack = (e) => {
    if (!e.object.name.startsWith('L_apis') || stage.explode > 0.1) return -1;
    const p = parts.layers[1].worldToLocal(e.point.clone());
    for (let i = 0; i < 12; i++) { const j = jackAt(i); if (Math.abs(p.x - j.x) < 0.27 && p.y - j.y < 0.26 && j.y - p.y < 0.25) return i; }
    return -1;
  };

  return (
    <>
      <group ref={rig}>
        <group ref={body} onClick={parts ? hit : undefined}
          onPointerMove={(e) => { const n = e.object.name; document.body.style.cursor = /^(lamp_|key_|dial)/.test(n) || nearestJack(e) >= 0 ? 'pointer' : ''; }}
          onPointerOut={() => { document.body.style.cursor = ''; }}>
          {parts && <primitive object={parts.model} />}
          {parts && (
            <>
              <Glow jack={jack} />
              <Cord from={[-0.3, -0.79, 0.64]} jack={jack} color="#c8401a" sag={0.25} />
              <Cord from={[0, -0.79, 0.64]} jack={(jack + 6) % 12} color="#d8ccae" sag={0.2} />
              <Cord from={[0.3, -0.79, 0.64]} jack={jack === 11 ? 10 : 11} color="#17120e" sag={0.1} />
            </>
          )}
        </group>
        {assets && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.72, 0]}>
            <planeGeometry args={[8, 8]} />
            <meshBasicMaterial color="#3a2410" alphaMap={assets.floor} transparent opacity={0.6} depthWrite={false} />
          </mesh>
        )}
        <Rings />
      </group>
      <Dust count={size.width < 900 ? 90 : 220} />
    </>
  );
}
const tmp = new THREE.Color();
const tmp3 = new THREE.Vector3();

export default function Scene({ running, ...props }) {
  return (
    <Canvas
      className="gl"
      frameloop={running ? 'always' : 'never'}
      dpr={[1, window.innerWidth < 900 ? 1.5 : 1.75]}
      camera={{ position: [0, 0, 11], fov: 30 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 0.95; }}
      eventSource={document.getElementById('root')}
      eventPrefix="client"
    >
      <directionalLight position={[-4, 5, 6]} intensity={2.4} color="#ffe6c4" />
      <directionalLight position={[5, 1, 2]} intensity={0.8} color="#cfe0ff" />
      <Exchange {...props} />
    </Canvas>
  );
}
