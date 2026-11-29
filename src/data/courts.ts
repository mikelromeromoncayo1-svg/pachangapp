import type { Court } from '../types';

export const INITIAL_COURTS: Court[] = [
  {
    id: 'biurdana',
    name: 'Canchas de Biurdana',
    neighborhood: 'Biurdana / San Juan',
    address: 'C. de Biurdana, Pamplona (Parque de la Biurdana)',
    description: 'Pistas polideportivas exteriores de Biurdana junto al río Arga. Canchas de asfalto/hormigón para fútbol sala y baloncesto 3x3 al aire libre.',
    coordinates: {
      lat: 42.8175781,
      lng: -1.6641689,
    },
    sports: ['futbol', 'basket'],
    surface: 'Hormigón pulido deportivo',
    lighting: true,
    photoUrl: './courts/biurdana_court_v2.jpg?v=3',
    mapsDirectUrl: 'https://maps.app.goo.gl/f2j49ehpbey6PCJc9',
  },
  {
    id: 'mendillorri',
    name: 'Pistas Deportivas Mendillorri',
    neighborhood: 'Mendillorri',
    address: 'Calle Concejo de Sarriguren (Pistas exteriores)',
    description: 'Canchas deportivas exteriores de Mendillorri con porterías de futbito, canastas y vallas metálicas. Muy concurridas los fines de semana y tardes.',
    coordinates: {
      lat: 42.812515,
      lng: -1.6216341,
    },
    sports: ['futbol', 'basket'],
    surface: 'Asfalto deportivo pintado',
    lighting: true,
    photoUrl: './courts/mendillorri_court_v2.jpg?v=3',
    mapsDirectUrl: 'https://maps.app.goo.gl/T6ccBai1xQY47iEw8',
  },
  {
    id: 'cuatrovientos',
    name: 'Pistas de Cuatrovientos',
    neighborhood: 'San Jorge / Cuatrovientos',
    address: 'Paseo Sandua / Parque fluvial cerca de Cuatrovientos',
    description: 'Foto real de la pista polideportiva abierta de Cuatrovientos. Porterías de fútbol sala y canastas de baloncesto para partidos callejeros.',
    coordinates: {
      lat: 42.8247565,
      lng: -1.6596628,
    },
    sports: ['futbol', 'basket'],
    surface: 'Asfalto / Hormigón exterior',
    lighting: false,
    photoUrl: './courts/cuatrovientos.png',
    mapsDirectUrl: 'https://maps.app.goo.gl/E7cAXdDdPkfrAneSA',
  },
];
