import { lazy, Suspense } from 'react';
import BarreiraDeErro from './gemeo3d/ui/BarreiraDeErro.jsx';

const VistaGemeo3D = lazy(() => import('./gemeo3d/VistaGemeo3D.jsx'));

/* O site é só o gêmeo digital: câmara de ensaio térmico de 220 V com
   50 produtos energizados, painel com Arduino no comando e ESP32 na
   conectividade. */
export default function App() {
  return (
    <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', background: '#eef1f5' }}>
      <header style={{ background: '#1d3557', color: '#fff', padding: '9px 16px', display: 'flex',
        alignItems: 'baseline', gap: 10, flexShrink: 0 }}>
        <b style={{ fontSize: 15 }}>Gêmeo digital · Cabine de ensaio térmico</b>
        <span style={{ fontSize: 11.5, opacity: 0.75 }}>
          Arduino no comando · ESP32 na conectividade · 50 produtos em ensaio
        </span>
      </header>
      <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
        <BarreiraDeErro>
          <Suspense fallback={<p style={{ padding: 24 }}>Carregando o gêmeo digital…</p>}>
            <VistaGemeo3D />
          </Suspense>
        </BarreiraDeErro>
      </div>
    </div>
  );
}
