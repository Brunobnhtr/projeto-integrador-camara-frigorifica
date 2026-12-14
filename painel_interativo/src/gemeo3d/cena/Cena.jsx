/* O Canvas: iluminação, câmera, seleção com contorno e a câmara.

   - Ambiente de reflexo gerado na hora com Lightformers (sem baixar HDRI:
     roda offline na escola).
   - frameloop "demand" com a simulação parada: a GPU só trabalha quando
     algo muda. Com o ensaio rodando ou a porta se mexendo, vira "always".
   - <Bvh> acelera o clique em malhas densas.
   - Tudo em mm dentro de um único group com escala 0,001. */

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { CameraControls, ContactShadows, Environment, Lightformer, Bvh } from '@react-three/drei';
import { EffectComposer, Outline, Selection } from '@react-three/postprocessing';
import { Camara3D } from './Camara3D.jsx';
import { Painel3D } from './Painel3D.jsx';
import { Mao3D } from './Mao3D.jsx';
import { Destaque3D } from './Destaque3D.jsx';
import { Energia3D } from './Energia3D.jsx';
import { Ambiente3D } from './Ambiente3D.jsx';
import { TvDashboard } from './TvDashboard.jsx';
import { PRESETS } from './presets.js';
import { useLoja } from '../estado/loja.js';

function Iluminacao() {
  return (
    <>
      <hemisphereLight args={['#ffffff', '#8a94a3', 0.55]} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} />
      <directionalLight position={[-4, 3, -2]} intensity={0.45} />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.2} position={[0, 5, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[10, 10, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[5, 2, 3]} rotation={[0, -Math.PI / 2.5, 0]} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={0.8} position={[-5, 2, -2]} rotation={[0, Math.PI / 2, 0]} scale={[6, 3, 1]} />
        <Lightformer form="ring" color="#dbe4ff" intensity={1.5} position={[0, 2, 6]} scale={3} />
      </Environment>
    </>
  );
}

function ControleCamera() {
  const ref = useRef();
  const preset = useLoja(s => s.preset);
  const n = useLoja(s => s.presetN);
  const alvo = useLoja(s => s.cameraAlvo);
  // no vídeo narrado a câmera anda mais devagar, como num travelling
  const video = useLoja(s => s.video.ativo);
  useEffect(() => {
    if (ref.current) ref.current.smoothTime = video ? 0.9 : 0.35;
  }, [video]);
  useEffect(() => {
    if (alvo && ref.current) ref.current.setLookAt(...alvo.pos, ...alvo.alvo, true);
  }, [alvo]);
  useEffect(() => {
    const p = PRESETS[preset];
    if (!p || !ref.current) return;
    const loja = useLoja.getState();
    if (p.corte && !loja.camadas.corte) loja.alternarCamada('corte');
    if (p.porta && !loja.foto?.portaAberta) loja.acao('porta', true);
    if (p.portaPainel !== undefined && loja.camadas.portaPainel !== p.portaPainel) loja.alternarCamada('portaPainel');
    ref.current.setLookAt(...p.pos, ...p.alvo, n > 0);
  }, [preset, n]);
  return (
    <CameraControls ref={ref} makeDefault minDistance={0.25} maxDistance={9}
      maxPolarAngle={Math.PI * 0.495} dollySpeed={0.6} smoothTime={0.35} />
  );
}

/* só no vite (dev): o gravador de vídeos do pitch (entrega_senai/04_pitch/edicao/broll/) mexe na câmera e na cena */
function GanchoDev() {
  const get = useThree(s => s.get);
  useEffect(() => { if (import.meta.env?.DEV) window.__tres = get; }, [get]);
  return null;
}

/* Quadros contínuos só com o ensaio rodando ou algo girando. As portas
   pedem os próprios quadros (invalidate) enquanto se mexem. */
function useFrameloop() {
  const rodando = useLoja(s => s.foto?.estado === 'RODANDO');
  const giro = useLoja(s => (s.foto?.ventilador.rpm ?? 0) > 5 || s.foto?.compressor.ligado);
  const narrando = useLoja(s => s.narracao.ativa || s.video.ativo || !!s.mao || s.foto?.estado === 'BOOT');
  return rodando || giro || narrando ? 'always' : 'demand';
}

function Contorno() {
  const size = useThree(s => s.size);
  return (
    <EffectComposer multisampling={4} autoClear={false}>
      <Outline blur edgeStrength={5} width={size.width} visibleEdgeColor={0xf59f00} hiddenEdgeColor={0x8a5a00} xRay={false} />
    </EffectComposer>
  );
}

/* a cor de fora da sala (só aparece com a câmera longe) e a neblina leve */
function Fundo() {
  const cinema = useLoja(s => s.cinema.ativo);
  const cor = cinema ? '#1c232c' : '#dfe5ec';
  return (
    <>
      <color attach="background" args={[cor]} />
      <fog attach="fog" args={[cor, cinema ? 10 : 14, cinema ? 24 : 32]} />
    </>
  );
}

/* só o contorno de seleção: o efeito de cinema (foco, brilho, vinheta) foi retirado */
function Efeitos() {
  return <Contorno />;
}

export default function Cena() {
  const frameloop = useFrameloop();
  return (
    <Canvas
      frameloop={frameloop}
      dpr={[1, 1.5]}
      camera={{ position: PRESETS.geral.pos, fov: 38, near: 0.02, far: 80 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      onPointerMissed={() => useLoja.getState().selecionar(null)}
    >
      <Fundo />
      <Iluminacao />
      <ControleCamera />
      {import.meta.env?.DEV && <GanchoDev />}
      <Selection>
        <Efeitos />
        <Bvh firstHitOnly>
          <group scale={0.001}>
            <Ambiente3D />
            <Camara3D />
            <Painel3D />
          </group>
        </Bvh>
      </Selection>
      <TvDashboard />
      <Mao3D />
      <Destaque3D />
      <Energia3D />
      <ContactShadows position={[0, 0.001, 0]} opacity={0.45} scale={6} blur={2.6} far={2.2} frames={1} resolution={1024} />
    </Canvas>
  );
}
