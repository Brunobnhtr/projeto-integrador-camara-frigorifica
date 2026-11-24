/* builder (nome no catálogo) → componente React que desenha a peça. */

import {
  UnidadeCondensadora, Evaporador, ValvulaExpansao, FiltroSecador, VisorLiquido,
  Pressostato, Solenoide, BandejaCondensado,
} from './construtores/frio.jsx';
import {
  ResistenciaAletada, VentiladorEC, SensorPT100, ChavePorta, LuminariaLed, PassaCabo, CaixaInterface,
} from './construtores/camara.jsx';
import { GabineteCamara, PortaCamara, Rack } from './construtores/estrutura.jsx';
import {
  FonteDin, FontePlaca, ArduinoMega, Esp32, PlacaDin, Borne, Antena, ChaveRotativa, VentiladorPainel,
} from './construtores/painel.jsx';
import { IhmNextion } from '../ihm/IhmTela3D.jsx';
import {
  DisjuntorDin, DrDin, SeccionadoraDin, ContatorDin, SsrDissipador, ModuloRele, MedidorPzem,
  Sinaleiro, Botao, Emergencia, ControladorPorta,
} from './construtores/mecanismos.jsx';
import { GabinetePainel } from './construtores/gabinete_painel.jsx';

export const REGISTRO = {
  unidadeCondensadora: UnidadeCondensadora,
  evaporador: Evaporador,
  valvulaExpansao: ValvulaExpansao,
  filtroSecador: FiltroSecador,
  visorLiquido: VisorLiquido,
  pressostato: Pressostato,
  solenoide: Solenoide,
  bandejaCondensado: BandejaCondensado,
  resistenciaAletada: ResistenciaAletada,
  ventiladorEC: VentiladorEC,
  sensorPT100: SensorPT100,
  chavePorta: ChavePorta,
  luminariaLed: LuminariaLed,
  passaCabo: PassaCabo,
  caixaInterface: CaixaInterface,
  gabineteCamara: GabineteCamara,
  portaCamara: PortaCamara,
  rack: Rack,
  // painel
  disjuntorDin: DisjuntorDin,
  drDin: DrDin,
  contatorDin: ContatorDin,
  ssrDissipador: SsrDissipador,
  fonteDin: FonteDin,
  fontePlaca: FontePlaca,
  arduinoMega: ArduinoMega,
  esp32: Esp32,
  placaDin: PlacaDin,
  moduloRele: ModuloRele,
  borne: Borne,
  antena: Antena,
  ihmNextion: IhmNextion,
  sinaleiro: Sinaleiro,
  botao: Botao,
  emergencia: Emergencia,
  chaveRotativa: ChaveRotativa,
  controladorPorta: ControladorPorta,
  ventiladorPainel: VentiladorPainel,
  gabinetePainel: GabinetePainel,
  medidorPzem: MedidorPzem,
  seccionadoraDin: SeccionadoraDin,
};

/* Peças grandes demais para contornar ao passar o mouse (o contorno
   cobriria a tela). Continuam clicáveis. */
export const SEM_HOVER = new Set(['gabineteCamara', 'rack', 'gabinetePainel']);
