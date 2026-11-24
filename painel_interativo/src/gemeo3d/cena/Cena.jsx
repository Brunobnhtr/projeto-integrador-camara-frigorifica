/* O Canvas: iluminação, câmera, seleção com contorno e a câmara.

   - Ambiente de reflexo gerado na hora com Lightformers (sem baixar HDRI:
     roda offline na escola).
   - frameloop "demand" com a simulação parada: a GPU só trabalha quando
     algo muda. Com o ensaio rodando ou a porta se mexendo, vira "always".
   - <Bvh> acelera o clique em malhas densas.
   - Tudo em mm dentro de um único group com escala 0,001. */

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { CameraControls, ContactShadows, Environment, Lightformer, Bvh } from '@react-three/drei';
import { EffectComposer, Outline, Selection, Bloom, DepthOfField, Vignette, Noise, SMAA, ToneMapping, BrightnessContrast, HueSaturation } from '@react-three/postprocessing';
import { ToneMappingMode, BlendFunction } from 'postprocessing';
import { Camara3D } from './Camara3D.jsx';
import { Painel3D } from './Painel3D.jsx';
import { Mao3D } from './Mao3D.jsx';
import { Destaque3D } from './Destaque3D.jsx';
import { Energia3D } from './Energia3D.jsx';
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

function Piso() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]}>
        <planeGeometry args={[9000, 9000]} />
        <meshStandardMaterial color="#c9d1da" roughness={0.9} metalness={0} />
      </mesh>
      <gridHelper args={[9000, 45, '#aeb8c4', '#bcc5cf']} position={[0, 0, 0]} />
    </group>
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

/* Modo cinema: a imagem de um filme de produto.
   (Sem N8AO: o pacote n8ao quebra com o three r187 — erro em setupRenderTarget.)
   - foco: nítido no ponto para onde a câmera olha, fundo levemente desfocado;
   - bloom: só o que brilha de verdade (fios energizados, LEDs, sinaleiros);
   - AgX: mapeamento de tons de cinema; vinheta e granulação leves. */
function EfeitosCinema() {
  const dof = useRef();
  const controls = useThree(s => s.controls);
  useFrame(() => {
    if (dof.current?.target && controls?.getTarget) controls.getTarget(dof.current.target);
  });
  return (
    <EffectComposer multisampling={0}>
      <DepthOfField ref={dof} target={[0, 0, 0]} worldFocusRange={1.1} bokehScale={2.2} />
      <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.82} luminanceSmoothing={0.25} />
      <ToneMapping mode={ToneMappingMode.AGX} />
      <BrightnessContrast brightness={0.02} contrast={0.14} />
      <HueSaturation saturation={0.14} />
      <Vignette offset={0.28} darkness={0.55} />
      <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.22} />
      <SMAA />
    </EffectComposer>
  );
}

/* fundo claro no uso normal; estúdio escuro no modo cinema */
function Fundo() {
  const cinema = useLoja(s => s.cinema.ativo);
  const cor = cinema ? '#1c232c' : '#dfe5ec';
  return (
    <>
      <color attach="background" args={[cor]} />
      <fog attach="fog" args={[cor, cinema ? 6 : 8, cinema ? 16 : 22]} />
    </>
  );
}

function Efeitos() {
  const cinema = useLoja(s => s.cinema.ativo && s.cinema.efeitos);
  return cinema ? <EfeitosCinema /> : <Contorno />;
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
      <Selection>
        <Efeitos />
        <Bvh firstHitOnly>
          <group scale={0.001}>
            <Piso />
            <Camara3D />
            <Painel3D />
          </group>
        </Bvh>
      </Selection>
      <Mao3D />
      <Destaque3D />
      <Energia3D />
      <ContactShadows position={[0, 0.001, 0]} opacity={0.45} scale={6} blur={2.6} far={2.2} frames={1} resolution={1024} />
    </Canvas>
  );
}
