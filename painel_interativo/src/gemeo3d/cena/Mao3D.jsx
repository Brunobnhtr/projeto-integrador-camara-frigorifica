/* A mão do operador, em 3D: chega até a peça, aciona e sai.

   Pedida por estado/mao.js (loja.mao = { id, inst, acao, sentido }).
   Feita de primitivas (sem modelo baixado — roda offline): palma, quatro
   dedos com três falanges, polegar, pulso e a manga do uniforme.

   Linha do tempo de um acionamento:
     entra (de baixo e da direita, ao longo do antebraço — o braço não tapa
     a câmera) → aproxima (os dedos tomam a pose) → aciona (aperta / gira /
     empurra; no fim, avisa "contato" e a ação acontece) → segura → sai.

   A peça é procurada a cada quadro (ondeEsta): se a porta estiver girando,
   a mão acompanha. Tudo em metros, no referencial do mundo. */

import { useCallback, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import { useLoja } from '../estado/loja.js';
import { maoAvisar } from '../estado/mao.js';
import { ondeEsta } from '../pecas/registroCena.js';
import { INSTANCIAS_PAINEL } from '../dados/painel_bom.js';
import { PECAS } from '../dados/catalogo/index.js';

const PELE = new THREE.MeshStandardMaterial({ color: '#d29a76', roughness: 0.6, metalness: 0 });
const MANGA = new THREE.MeshStandardMaterial({ color: '#24476b', roughness: 0.85 });
const PUNHO = new THREE.MeshStandardMaterial({ color: '#16324d', roughness: 0.9 });

/* dedos (indicador → mínimo): posição na palma, comprimento das falanges, raio */
const DEDOS = [
  { x: -0.027, z: 0.000, comp: [0.036, 0.024, 0.020], r: 0.0085 },
  { x: -0.009, z: -0.003, comp: [0.040, 0.027, 0.021], r: 0.0088 },
  { x: 0.009, z: 0.000, comp: [0.037, 0.025, 0.020], r: 0.0084 },
  { x: 0.026, z: 0.008, comp: [0.029, 0.019, 0.017], r: 0.0075 },
];
const POLEGAR = { pos: [-0.04, -0.007, 0.056], comp: [0.032, 0.027], r: 0.0098 };

/* poses: curvatura das 3 juntas de cada dedo (rad, negativo = fecha) e do polegar [abertura, j1, j2] */
const fechado = [-1.45, -1.55, -0.9];
const POSES = {
  relaxada: { dedos: [[-0.2, -0.25, -0.1], [-0.25, -0.3, -0.12], [-0.3, -0.35, -0.14], [-0.35, -0.4, -0.15]], polegar: [0.15, -0.2, -0.2] },
  apontar: { dedos: [[0, 0, 0], fechado, fechado, [-1.4, -1.5, -0.9]], polegar: [-0.35, -0.7, -0.6] },
  agarrar: { dedos: [[-1.0, -1.1, -0.7], [-1.0, -1.15, -0.7], [-1.05, -1.15, -0.7], [-1.05, -1.2, -0.7]], polegar: [-0.2, -0.6, -0.5] },
  aberta: { dedos: [[0.03, 0, 0], [0.03, 0, 0], [0.03, 0, 0], [0.03, 0, 0]], polegar: [-0.25, -0.25, -0.15] },
};
/* onde a pose encosta na peça, no referencial da mão */
const CONTATO = {
  apontar: new THREE.Vector3(-0.027, 0, -0.087),
  agarrar: new THREE.Vector3(-0.004, -0.03, -0.035),
  aberta: new THREE.Vector3(0, -0.014, 0.045),
};

/* o que cada ação faz. local = ponto da peça, em mm, no referencial dela */
const ACOES = {
  botao: { pose: 'apontar', orient: 'frente', local: () => [0, 0, 8], curso: { n: -0.0055 }, aciona: 0.18 },
  tela: { pose: 'apontar', orient: 'frente', local: () => [0, -22, 6], curso: { n: -0.0015 }, aciona: 0.15 },
  golpe: { pose: 'aberta', orient: 'palma', local: () => [0, 0, 27], curso: { n: -0.012 }, aciona: 0.09, aproxima: 0.2 },
  // ligar: a manopla vai da vertical (0) para a horizontal (I); desligar: o contrário
  manopla: {
    pose: 'agarrar', orient: 'frente', local: () => [0, 0, 14], aciona: 0.45,
    girar: m => (m.sentido === 'desligar' ? Math.PI / 2 : -Math.PI / 2),
    rolar: m => (m.sentido === 'desligar' ? 0 : Math.PI / 2),
  },
  alavanca: {
    pose: 'apontar', orient: 'frente', aciona: 0.2,
    local: (d, m) => (m.sentido === 'descer' ? [0, 8, d + 6] : [0, 14, d + 12]),
    curso: m => (m.sentido === 'descer' ? { n: 0.008, up: -0.004 } : { n: -0.009, up: 0.003 }),
  },
};
const T = { entra: 0.7, aproxima: 0.3, segura: 0.35, sai: 0.65 };
const suave = x => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const CIMA = new THREE.Vector3(0, 1, 0);

/* orientação da mão em frente à peça (n = normal da face, para fora) */
function orientar(orient, n, rolar = 0) {
  const direita = new THREE.Vector3().crossVectors(CIMA, n).normalize();
  let Z, X;
  if (orient === 'palma') {
    // dedos para cima, palma virada para a peça
    Z = CIMA.clone().negate().addScaledVector(direita, 0.35).addScaledVector(n, 0.25).normalize();
    X = new THREE.Vector3().crossVectors(n, Z).normalize();
  } else {
    // dedos entrando na peça, o antebraço vindo de baixo e da direita
    Z = n.clone().addScaledVector(direita, 0.55).addScaledVector(CIMA, -0.45).normalize();
    X = new THREE.Vector3().crossVectors(CIMA, Z).normalize();
  }
  const Y = new THREE.Vector3().crossVectors(Z, X);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  if (rolar) q.premultiply(new THREE.Quaternion().setFromAxisAngle(n, rolar));
  return q;
}

function Segmento({ comp, r }) {
  return (
    <mesh position={[0, 0, -comp / 2]} rotation={[Math.PI / 2, 0, 0]} material={PELE}>
      <capsuleGeometry args={[r, comp, 6, 14]} />
    </mesh>
  );
}

/* guardar(chave, objeto): o Mao3D guarda as juntas para animá-las */
function Mao({ guardar }) {
  return (
    <group>
      <RoundedBox args={[0.082, 0.026, 0.092]} radius={0.011} smoothness={4} position={[0, 0, 0.046]} material={PELE} />
      {DEDOS.map((d, i) => (
        <group key={i} position={[d.x, 0, d.z]}>
          <group ref={el => guardar(`d${i}0`, el)}>
            <Segmento comp={d.comp[0]} r={d.r} />
            <group position={[0, 0, -d.comp[0]]} ref={el => guardar(`d${i}1`, el)}>
              <Segmento comp={d.comp[1]} r={d.r * 0.93} />
              <group position={[0, 0, -d.comp[1]]} ref={el => guardar(`d${i}2`, el)}>
                <Segmento comp={d.comp[2]} r={d.r * 0.86} />
              </group>
            </group>
          </group>
        </group>
      ))}
      <group position={POLEGAR.pos} ref={el => guardar('p0', el)}>
        <group ref={el => guardar('p1', el)}>
          <Segmento comp={POLEGAR.comp[0]} r={POLEGAR.r} />
          <group position={[0, 0, -POLEGAR.comp[0]]} ref={el => guardar('p2', el)}>
            <Segmento comp={POLEGAR.comp[1]} r={POLEGAR.r * 0.9} />
          </group>
        </group>
      </group>
      {/* pulso, punho e manga do uniforme, ao longo do antebraço (+Z) */}
      <mesh position={[0, 0, 0.14]} rotation={[Math.PI / 2, 0, 0]} material={PELE}><cylinderGeometry args={[0.026, 0.03, 0.1, 20]} /></mesh>
      <mesh position={[0, 0, 0.19]} rotation={[Math.PI / 2, 0, 0]} material={PUNHO}><cylinderGeometry args={[0.037, 0.037, 0.025, 24]} /></mesh>
      <mesh position={[0, 0, 0.39]} rotation={[Math.PI / 2, 0, 0]} material={MANGA}><cylinderGeometry args={[0.044, 0.036, 0.38, 24]} /></mesh>
    </group>
  );
}

export function Mao3D() {
  const raiz = useRef();
  const juntas = useRef({});
  const guardar = useCallback((k, el) => { juntas.current[k] = el; }, []);
  const curva = useRef(POSES.relaxada.dedos.map(j => [...j]));
  const curvaPol = useRef([...POSES.relaxada.polegar]);
  const exec = useRef(null);
  const tmp = useRef({ p: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3() });

  useFrame((st, dt) => {
    const pedido = useLoja.getState().mao;
    const g = raiz.current;
    if (!g) return;
    if (!pedido) { g.visible = false; exec.current = null; return; }
    if (exec.current?.id !== pedido.id) exec.current = { id: pedido.id, t: 0, avisou: false };
    const e = exec.current;
    const cfg = ACOES[pedido.acao] ?? ACOES.botao;
    const linha = INSTANCIAS_PAINEL[pedido.inst];
    const d = PECAS[linha?.peca]?.dims?.[2] ?? 20;
    const onde = ondeEsta(pedido.inst, cfg.local(d, pedido));
    if (!onde) { maoAvisar(pedido.id, 'contato'); maoAvisar(pedido.id, 'fim'); return; }
    st.invalidate();
    if (!useLoja.getState().video.pausado) e.t += Math.min(dt, 0.05);   // pausa o vídeo, a mão congela
    const valor = x => (typeof x === 'function' ? x(pedido) : x);
    const girar = valor(cfg.girar) ?? 0;

    const tAprox = cfg.aproxima ?? T.aproxima;
    const marcos = [T.entra, T.entra + tAprox, T.entra + tAprox + cfg.aciona, T.entra + tAprox + cfg.aciona + T.segura];
    const fim = marcos[3] + T.sai;
    const n = onde.normal.normalize();
    const q = orientar(cfg.orient, n, valor(cfg.rolar) ?? 0);
    const curso = valor(cfg.curso) ?? {};
    const alvo = onde.p;
    const braco = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    const longe = tmp.current.a.copy(alvo).addScaledVector(braco, 0.32);
    const perto = tmp.current.b.copy(alvo).addScaledVector(n, 0.012);
    const feito = alvo.clone().addScaledVector(n, curso.n ?? 0).addScaledVector(CIMA, curso.up ?? 0);

    let ponto, giro = 0, pose = cfg.pose;
    const t = e.t;
    if (t < marcos[0]) { ponto = longe.clone().lerp(perto, suave(t / marcos[0])); pose = 'relaxada'; }
    else if (t < marcos[1]) ponto = perto.clone().lerp(alvo, suave((t - marcos[0]) / tAprox));
    else if (t < marcos[2]) {
      const k = suave((t - marcos[1]) / cfg.aciona);
      ponto = alvo.clone().lerp(feito, k);
      giro = girar * k;
    } else if (t < marcos[3]) { ponto = feito; giro = girar; }
    else { const k = suave(Math.min(1, (t - marcos[3]) / T.sai)); ponto = feito.clone().lerp(longe, k); giro = girar; pose = 'relaxada'; }

    if (!e.avisou && t >= marcos[2]) { e.avisou = true; maoAvisar(pedido.id, 'contato'); }
    if (t >= fim) { g.visible = false; maoAvisar(pedido.id, 'fim'); return; }

    // a mão: orientação (com o giro da manopla em torno da normal) e posição do ponto de contato
    const qf = giro ? q.clone().premultiply(new THREE.Quaternion().setFromAxisAngle(n, giro)) : q;
    const contato = CONTATO[cfg.pose].clone().applyQuaternion(qf);
    g.quaternion.copy(qf);
    g.position.copy(ponto).sub(contato);
    g.scale.setScalar(Math.min(1, t / 0.2) * 0.999 + 0.001);
    g.visible = true;

    // dedos indo para a pose
    const alvoPose = POSES[pose];
    const k = Math.min(1, dt * 14);
    curva.current.forEach((j, i) => j.forEach((v, s) => {
      j[s] = v + (alvoPose.dedos[i][s] - v) * k;
      const el = juntas.current[`d${i}${s}`];
      if (el) el.rotation.x = j[s];
    }));
    curvaPol.current.forEach((v, s) => { curvaPol.current[s] = v + (alvoPose.polegar[s] - v) * k; });
    const [ab, p1, p2] = curvaPol.current;
    const J = juntas.current;
    J.p0?.rotation.set(0, 0.6 + ab, 0);
    if (J.p1) J.p1.rotation.x = p1;
    if (J.p2) J.p2.rotation.x = p2;
  });

  return <group ref={raiz} visible={false}><Mao guardar={guardar} /></group>;
}
