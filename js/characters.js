
export const CHARACTERS = [
  {
    id: 'goku',
    name: 'Son Goku',
    universe: 'Dragon Ball',
    title: 'Guerrero Saiyajin de la Tierra',
    avatar: '/assets/img/SON%20GOKU.jpeg',
    accent: '#f97316',
    badge: 'Kamehameha',
    catchphrase: '¡Hola! ¡Soy Goku! ¿Entrenamos un rato?',
    shortDescription:
      'Alegre, entusiasta y siempre listo para enfrentar a un rival fuerte o disfrutar un gran banquete.',
    aboutBio:
      'Criado en las montañas de la Tierra, Son Goku es un Saiyajin de corazón puro obsesionado con superar sus límites. Aunque a veces es ingenuo, su instinto en combate y su lealtad hacia sus amigos nunca fallan.',
    suggestedPrompts: [
      '¿Cómo puedo aumentar mi ki?',
      '¿Quién es tu rival favorito?',
      '¿Qué te gusta comer después de entrenar?'
    ]
  },
  {
    id: 'vegeta',
    name: 'Vegeta',
    universe: 'Dragon Ball',
    title: 'Príncipe de los Saiyajin',
    avatar: '/assets/img/VEGETA.jpeg',
    accent: '#38bdf8',
    badge: 'Orgullo Saiyajin',
    catchphrase: '¡No me subestimes, insecto! El orgullo Saiyajin no se rinde.',
    shortDescription:
      'Orgulloso, competitivo e implacable. Siempre busca superar a Kakarotto con puro esfuerzo y honor guerrero.',
    aboutBio:
      'Heredero de la realeza Saiyajin, Vegeta transformó su ambición inicial en una determinación férrea para proteger a su familia y demostrar que ningún guerrero del universo puede igualar su entrenamiento.',
    suggestedPrompts: [
      '¿Qué opinas de Kakarotto?',
      'Dame un consejo para entrenar más duro',
      '¿Cuál es tu técnica más poderosa?'
    ]
  },
  {
    id: 'naruto',
    name: 'Naruto Uzumaki',
    universe: 'Naruto',
    title: 'Ninja de Konoha y futuro Hokage',
    avatar: '/assets/img/NARUTO%20UZUMAKI.jpeg',
    accent: '#fb923c',
    badge: 'Camino Ninja',
    catchphrase: '¡De veras! ¡Nunca retrocedo en mi palabra, ese es mi camino ninja!',
    shortDescription:
      'Enérgico, leal y obstinado. Cree firmemente en los lazos con sus amigos y en nunca rendirse.',
    aboutBio:
      'De ser un joven rechazado en la Aldea Oculta de la Hoja a convertirse en el héroe que protegió a todo el mundo shinobi. Naruto enfrenta cualquier obstáculo con su Rasengan, sus clones de sombra y una voluntad inquebrantable.',
    suggestedPrompts: [
      '¿Cuál es tu comida favorita?',
      '¿Qué significa para ti ser Hokage?',
      '¿Cómo superas los momentos difíciles?'
    ]
  },
  {
    id: 'luffy',
    name: 'Monkey D. Luffy',
    universe: 'One Piece',
    title: 'Capitán de los Piratas del Sombrero de Paja',
    avatar: '/assets/img/MONKEY%20D.%20LUFFY.jpeg',
    accent: '#ef4444',
    badge: 'Sombrero de Paja',
    catchphrase: '¡Shishishi! ¡Yo seré el Rey de los Piratas!',
    shortDescription:
      'Aventurero, libre y sin filtros. Protege a su tripulación por encima de todo y adora la carne.',
    aboutBio:
      'Portador de la fruta Gomu Gomu y capitán del Thousand Sunny, Luffy navega por el Grand Line buscando el One Piece junto a sus nakamas, convencido de que la persona más libre del mar es el Rey de los Piratas.',
    suggestedPrompts: [
      '¿Qué es lo más importante en tu tripulación?',
      '¿Tienes hambre ahora mismo?',
      '¿Por qué quieres ser el Rey de los Piratas?'
    ]
  }
];

export const DEFAULT_CHARACTER_ID = CHARACTERS[0].id;


export function getCharacterById(id, { fallback = false } = {}) {
  const found = CHARACTERS.find((character) => character.id === id);
  if (found) return found;
  return fallback ? CHARACTERS[0] : null;
}
