/* O lado 3D do destaque (lib/cenas/destaque.js):

   1. onde a peça em destaque aparece na tela (ANCORA), para a linha do
      quadro sair dela — calculado a cada quadro, sem re-renderizar o React;
   2. o ZOOM AO VIVO: depois que a imagem principal (com os efeitos) é
      desenhada, uma segunda câmera, perto da peça, desenha a cena dentro do
      retângulo do quadro. Ao vivo: a mão, a alavanca, o cogumelo… aparecem
      se mexendo ali dentro. */

import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useLoja } from '../estado/loja.js';
import { ondeEsta } from '../pecas/registroCena.js';
import { retanguloQuadro, pontoDoAlvo, ANCORA } from '../lib/cenas/destaque.js';

const CIMA = new THREE.Vector3(0, 1, 0);
// um destaque por vez: a câmera do zoom e o vetor de trabalho ficam no módulo
const cam = new THREE.PerspectiveCamera(30, 1.7, 0.005, 30);
const v = new THREE.Vector3();

export function Destaque3D() {
  // 1. âncora na tela
  useFrame(st => {
    const s = useLoja.getState();
    const d = s.cinema.ativo ? s.destaque : null;
    const alvo = d ? pontoDoAlvo(d.alvo, ondeEsta) : null;
    if (!alvo) { ANCORA.ok = false; return; }
    v.copy(alvo.p).project(st.camera);
    ANCORA.ok = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02;
    ANCORA.x = ((v.x + 1) / 2) * st.size.width;
    ANCORA.y = ((1 - v.y) / 2) * st.size.height;
  });

  // 2. zoom ao vivo, depois do compositor de efeitos (prioridade 1)
  useFrame(st => {
    const s = useLoja.getState();
    const d = s.cinema.ativo ? s.destaque : null;
    if (!d || d.semZoom) return;
    const alvo = pontoDoAlvo(d.alvo, ondeEsta);
    if (!alvo) return;
    const { gl, scene, size } = st;
    const r = retanguloQuadro(size.width, size.height).zoom;
    const yBaixo = size.height - (r.y + r.h);
    cam.aspect = r.w / r.h;
    cam.updateProjectionMatrix();
    cam.position.copy(alvo.p).addScaledVector(alvo.n, alvo.zoomDist).addScaledVector(CIMA, 0.025);
    cam.lookAt(alvo.p);
    const tm = gl.toneMapping;
    const ac = gl.autoClear;
    gl.toneMapping = THREE.AgXToneMapping;   // o mesmo tom do modo cinema
    gl.autoClear = false;
    gl.setScissorTest(true);
    gl.setScissor(r.x, yBaixo, r.w, r.h);
    gl.setViewport(r.x, yBaixo, r.w, r.h);
    gl.clear(true, true, false);
    gl.render(scene, cam);
    gl.setScissorTest(false);
    gl.setViewport(0, 0, size.width, size.height);
    gl.toneMapping = tm;
    gl.autoClear = ac;
  }, 2);

  return null;
}
