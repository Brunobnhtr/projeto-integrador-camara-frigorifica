/* Registro dos objetos da cena, para a narração achar onde cada peça está
   no mundo (e a câmera ir até ela), em qualquer referencial — inclusive
   na porta aberta. */

import * as THREE from 'three';

const OBJETOS = new Map();       // inst → Object3D
const REFERENCIAIS = new Map();  // 'placa:QP' etc. → Object3D

export function registrarObjeto(inst, obj) {
  if (obj) OBJETOS.set(inst, obj);
  else OBJETOS.delete(inst);
}
/* inst → Object3D de todas as peças na cena (para o visual da energização) */
export const objetosRegistrados = () => OBJETOS;

export function registrarReferencial(frame, obj) {
  if (obj) REFERENCIAIS.set(frame, obj);
  return () => REFERENCIAIS.delete(frame);
}

const v = new THREE.Vector3();
const q = new THREE.Quaternion();

/* Posição (m, mundo) e normal da face da peça. */
export function ondeEsta(inst, localMm = null, frame = null) {
  const obj = frame ? REFERENCIAIS.get(frame) : OBJETOS.get(inst);
  if (!obj) return null;
  obj.updateWorldMatrix(true, false);
  const p = localMm ? v.set(...localMm).applyMatrix4(obj.matrixWorld) : obj.getWorldPosition(v);
  obj.getWorldQuaternion(q);
  const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
  return { p: p.clone(), normal };
}
