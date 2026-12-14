/* Modelo real (GLB) + partes vivas do procedural.

   Quando a peça tem GLB (de CAD do fabricante ou de imagem → 3D), o GLB é
   a CASCA: o corpo, com a aparência real. O construtor procedural continua
   desenhando por cima só o que muda com o estado (alavanca, LEDs, display,
   etiqueta) — o corpo procedural some.

   Nos construtores: o que é corpo vai dentro de <Corpo>…</Corpo> (ou usa
   CorpoModular/Bornes, que já respeitam a casca). No raio-X a peça volta a
   ser toda procedural, com o corpo translúcido e o mecanismo à mostra.

   ModeloEncaixado: carrega o GLB e o ENCAIXA nas medidas do catálogo
   (dims [w, h, d]): escala uniforme para caber, centro em x e y, encosto em
   z = 0 (a placa de montagem). Serve qualquer arquivo, em qualquer escala. */

import { useMemo } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';
import { useCasca } from './casca_ctx.js';

/* o que é corpo: some quando o GLB está desenhando a peça */
export function Corpo({ children }) {
  return useCasca() ? null : children;
}

const GRAU = Math.PI / 180;

/* porta: peça de porta (botão, sinaleiro, N1040) — o corpo fica atrás da
   chapa; a FRENTE do modelo vai a z = ajuste.frente (padrão 6 mm). */
export function ModeloEncaixado({ url, dims, rot = [0, 0, 0], ajuste = {}, porta = false, base = false }) {
  const { scene } = useGLTF(url);
  const objeto = useMemo(() => {
    const copia = scene.clone(true);
    copia.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = true;
      // modelos de imagem → 3D costumam vir com o material "transparente" (alfa
      // da textura): a peça vira um fantasma. Aqui todo corpo é opaco.
      for (const m of [o.material].flat()) {
        if (m.transparent || m.opacity < 1 || m.alphaTest) {
          m.transparent = false; m.opacity = 1; m.alphaTest = 0; m.depthWrite = true; m.needsUpdate = true;
        }
      }
    });
    const orientado = new THREE.Group();
    copia.rotation.set(...rot.map(g => g * GRAU));
    orientado.add(copia);
    orientado.updateMatrixWorld(true);
    const caixa = new THREE.Box3().setFromObject(orientado);
    const tam = caixa.getSize(new THREE.Vector3());
    const [w, h, d] = dims;
    // escala uniforme: cabe nas medidas sem deformar (ajuste.escala corrige a mão)
    const s = (ajuste.escala ?? 1) * Math.min(w / (tam.x || 1), h / (tam.y || 1), d / (tam.z || 1));
    const centro = caixa.getCenter(new THREE.Vector3());
    const raiz = new THREE.Group();
    orientado.scale.setScalar(s);
    if (base) {
      // peça de piso/câmara: apoiada em y = 0, centrada em x e z
      orientado.position.set(-centro.x * s, -caixa.min.y * s, -centro.z * s);
    } else {
      const z = porta ? (ajuste.frente ?? 6) - caixa.max.z * s : -caixa.min.z * s;
      orientado.position.set(-centro.x * s, -centro.y * s, z);
    }
    raiz.add(orientado);
    if (ajuste.deslocar) raiz.position.set(...ajuste.deslocar);
    return raiz;
  }, [scene, dims, rot, ajuste, porta, base]);
  return <primitive object={objeto} />;
}
