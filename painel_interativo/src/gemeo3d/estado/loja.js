/* Estado da aba 3D (zustand).

   Duas velocidades de leitura:
   - a interface assina com seletores e re-renderiza a ~4 Hz (foto);
   - a cena lê `useLoja.getState().foto` dentro de useFrame, sem re-render
     (girar ventilador a 60 fps não pode re-renderizar o React). */

import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { estadosVisuais } from '../lib/estados_painel.js';

export const useLoja = create((set, get) => ({
  // seleção: { tipo: 'peca', inst } | { tipo: 'dut', id } | null
  selecionado: null,
  hover: null,
  selecionar: sel => set({ selecionado: sel }),
  passarPor: h => {
    const chave = x => (x ? `${x.tipo}|${x.inst ?? x.id ?? x.quadro ?? ''}` : '');
    if (chave(get().hover) !== chave(h)) set({ hover: h });
  },

  camadas: {
    corte: false,          // tira a parede direita e o teto para ver dentro
    casaMaquinasAberta: true,
    rotulos: true,
    duts: true,
    portaPainel: true,     // porta do painel aberta (mostra a montagem)
    raioX: false,          // mostra o mecanismo por dentro de todas as peças
    fiacao: true,          // fios e cabos
  },
  alternarCamada: k => set(s => ({ camadas: { ...s.camadas, [k]: !s.camadas[k] } })),

  preset: 'geral',
  presetN: 0,               // muda a cada clique, para repetir o mesmo preset
  irPara: preset => set(s => ({ preset, presetN: s.presetN + 1 })),

  // simulação
  foto: null,
  velocidade: 60,
  definirVelocidade: v => set({ velocidade: v }),
  publicarFoto: foto => set({ foto, estados: estadosVisuais(foto) }),
  estados: {},

  // narração: roteiro passo a passo sobre a cena
  narracao: {
    ativa: false,
    titulo: '',
    passos: [],
    indice: 0,
    sobrepor: {},          // inst → estado visual forçado durante a narração
    fios: {},              // fioId → progresso 0..1 (fios já percorridos ficam acesos)
    foco: null,            // inst que a câmera acompanha e que mostra o raio-X
    pausada: false,
  },
  definirNarracao: parcial => set(s => ({ narracao: { ...s.narracao, ...parcial } })),
  // vídeo narrado (estado/motorCenas.js): a sequência de cenas do roteiro V4.2
  video: {
    ativo: false, sequencia: null, titulo: '', total: 0, indice: 0,
    cena: null, fase: 'parado', fonte: null, duracao: null, legenda: null, pausado: false,
    sobrepor: {},          // inst → estado visual forçado pelo vídeo (a mão liga o disjuntor etc.)
  },
  // modo cinema: tela limpa + efeitos enquanto o vídeo narrado toca
  cinema: {
    ativo: false,
    aoTocar: true,         // o vídeo entra sozinho no modo cinema
    efeitos: true,         // oclusão, foco, bloom, vinheta (desligue em PC fraco)
    legendas: true,        // o texto falado embaixo, frase por frase
  },
  // destaque do vídeo: quadro com zoom ao vivo + detalhes (lib/cenas/destaque.js)
  destaque: null,          // { alvo: { peca } | { dut }, modo, marca, … , n }
  // modo da página (ui/TelaInicial.jsx): null = tela de escolha;
  // 'videos' · 'passo' (energização peça por peça) · 'simulacao' (o usuário opera)
  modo: null,
  // dentro da simulação: 'operar' (passa o mouse e clica, como na vida real) ou 'editar'
  simModo: 'operar',
  // vídeo da energização: cada peça mostra se a energia já chegou (lib/energia.js, cena/Energia3D.jsx)
  energiaVisual: false,
  energia: null,           // { inst: 'sem' | 'espera' | 'ativa' } enquanto energiaVisual
  fiosVivos: '',           // ids dos fios com a energia correndo, separados por vírgula
  // mão do operador (estado/mao.js + cena/Mao3D.jsx)
  mao: null,               // { id, inst, acao, sentido } enquanto a mão está em cena
  maoLigada: true,         // as manobras do operador são feitas pela mão
  cameraAlvo: null,        // { pos, alvo, n } — a narração leva a câmera até a peça
  modoNarrado: true,       // INICIAR / emergência / LIGA disparam a narração
  vozLigada: true,
  // ações do operador — preenchidas pelo driver da simulação
  acao: () => {},
  registrarAcao: fn => set({ acao: fn }),
}));

/* só no desenvolvimento (npm run dev): a loja no console, para testes e diagnóstico */
if (import.meta.env?.DEV && typeof window !== 'undefined') window.__loja = useLoja;

/* Estado visual de uma peça: o do simulador, com o que a narração sobrepõe. */
export function useEstado(inst) {
  return useLoja(useShallow(s => {
    const base = s.estados[inst];
    const sob = s.narracao.ativa ? s.narracao.sobrepor[inst] : s.video.ativo ? s.video.sobrepor?.[inst] : null;
    return sob ? { ...base, ...sob } : (base ?? VAZIO);
  }));
}
const VAZIO = {};

/* A peça está mostrando o mecanismo por dentro? */
export function useRaioX(inst) {
  return useLoja(s => s.camadas.raioX || (s.narracao.ativa && s.narracao.foco === inst));
}
