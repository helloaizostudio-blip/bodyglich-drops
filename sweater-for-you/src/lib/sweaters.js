// Visual metadata for each sweater (ids must match server/styles.js).
export const SWEATERS = [
  {
    id: 'pink',
    name: 'Oversized pink knit',
    blurb: 'slouchy, soft & a little too big',
    color: '#f6c1cf',
    rib: '#eaa0b4',
    variant: 'heart',
    heart: '#ffffff',
  },
  {
    id: 'cream',
    name: 'Cream cable-knit',
    blurb: 'classic braids, endlessly cozy',
    color: '#f3e6cf',
    rib: '#e2cfae',
    variant: 'cable',
  },
  {
    id: 'brown',
    name: 'Chocolate brown',
    blurb: 'warm like hot cocoa',
    color: '#8a5a44',
    rib: '#6f4433',
    variant: 'plain',
  },
  {
    id: 'white',
    name: 'White fluffy winter',
    blurb: 'like wearing a cloud',
    color: '#fdfbf7',
    rib: '#ece6dc',
    variant: 'fluffy',
  },
  {
    id: 'red',
    name: 'Red romantic',
    blurb: 'with a tiny knitted heart',
    color: '#d9485f',
    rib: '#b8364c',
    variant: 'heart',
    heart: '#ffd9e0',
  },
];

export const sweaterById = (id) => SWEATERS.find((s) => s.id === id);
