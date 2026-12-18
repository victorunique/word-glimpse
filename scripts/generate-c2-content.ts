import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { normaliseWord } from '../src/domain/normaliser/normaliser';
import type { Lexeme, PartOfSpeech, Theme } from '../src/domain/content/validator';

interface SeedWord {
  readonly display: string;
  readonly pos?: PartOfSpeech;
  readonly ipa?: string;
  readonly def?: string;
  readonly ex?: string;
}

interface ThemeSeed {
  readonly themeId: string;
  readonly name: string;
  readonly category: string;
  readonly contextPhrase: string;
  readonly words: readonly (string | SeedWord)[];
}

interface ContentBundle {
  readonly contentVersion: string;
  readonly themes: readonly Theme[];
  readonly lexemes: readonly Lexeme[];
}

const C2_NEW_THEMES: readonly ThemeSeed[] = [
  {
    themeId: 'british-baking',
    name: 'British Baking',
    category: 'Food & Drink',
    contextPhrase: 'British baking, pastries, and puddings',
    words: [
      { display: 'Scone', pos: 'noun', ipa: '/skɒn/', def: 'A lightly sweetened baked cake served warm with jam and clotted cream.', ex: 'She brushed each scone with milk before baking.' },
      { display: 'Victoria Sponge', pos: 'noun', ipa: '/vɪkˈtɔː.ri.ə spʌndʒ/', def: 'Two light sponge layers sandwiched with raspberry jam and cream.', ex: 'A classic Victoria Sponge took pride of place on the cake stand.' },
      { display: 'Meringue', pos: 'noun', ipa: '/məˈræŋ/', def: 'A crisp or chewy sweet made from whisked egg whites and caster sugar.', ex: 'The lemon meringue pie had golden peaks.' },
      { display: 'Treacle', pos: 'noun', ipa: '/ˈtriː.kəl/', def: 'A rich dark syrup used in traditional tarts and puddings.', ex: 'Warm treacle tart paired nicely with custard.' },
      { display: 'Crumpet', pos: 'noun', ipa: '/ˈkrʌm.pɪt/', def: 'A griddle cake full of tiny holes that soak up melted butter.', ex: 'Two toasted crumpets made a cosy Sunday breakfast.' },
      'Bun', 'Pie', 'Jam', 'Egg', 'Oat', 'Rye', 'Fig', 'Nut', 'Pan', 'Tin', 'Cup',
      'Cake', 'Tart', 'Loaf', 'Roll', 'Melt', 'Whip', 'Fold', 'Bake', 'Sift', 'Rise',
      'Zest', 'Pear', 'Plum', 'Milk', 'Salt', 'Roux', 'Curd', 'Flan', 'Puff', 'Suet',
      'Flour', 'Sugar', 'Yeast', 'Cream', 'Dough', 'Crust', 'Crumb', 'Glaze', 'Icing',
      'Whisk', 'Sieve', 'Knead', 'Proof', 'Baste', 'Roast', 'Toast', 'Wafer', 'Fudge',
      'Toffee', 'Pastry', 'Sponge', 'Muffin', 'Biscuit', 'Custard', 'Crumble', 'Pudding',
      'Brownie', 'Flapjack', 'Teacake', 'Chelsea', 'Bakewell', 'Eccles', 'Battenberg',
      'Madeira', 'Dundee', 'Parkin', 'Simnel', 'Trifle', 'Syllabub', 'Posset', 'Fool',
      'Cobbler', 'Galette', 'Brioche', 'Focaccia', 'Ciabatta', 'Sourdough', 'Baguette',
      'Croissant', 'Macaron', 'Eclair', 'Profiterole', 'Choux', 'Filo', 'Shortcrust',
      'Rhubarb', 'Bramley', 'Cinnamon', 'Nutmeg', 'Ginger', 'Vanilla', 'Almond',
      'Hazelnut', 'Walnut', 'Pecan', 'Raisin', 'Sultana', 'Currant', 'Apricot',
      'Treacle Tart', 'Lemon Curd', 'Shortbread', 'Gingerbread', 'Mince Pie',
      'Hot Cross Bun', 'Fruitcake', 'Cheesecake', 'Banoffee', 'Pavlova', 'Roulade',
      'Buttercream', 'Marzipan', 'Fondant', 'Ganache', 'Caramel', 'Praline',
      'Caster Sugar', 'Baking Tray', 'Cooling Rack', 'Rolling Pin', 'Piping Bag',
      'Cornish Pasty', 'Sausage Roll', 'Pork Pie', 'Scotch Egg', 'Quiche',
    ],
  },
  {
    themeId: 'world-oceans',
    name: 'World Oceans',
    category: 'Animals & Nature',
    contextPhrase: 'marine life, coastlines, and oceanography',
    words: [
      { display: 'Coral Reef', pos: 'noun', ipa: '/ˈkɒr.əl riːf/', def: 'A vibrant underwater ridge built by colonies of tiny coral polyps.', ex: 'Parrotfish darted over the shallow coral reef.' },
      { display: 'Narwhal', pos: 'noun', ipa: '/ˈnɑː.wəl/', def: 'An Arctic whale famous for its long spiral tusk.', ex: 'A pod of narwhals surfaced along the ice edge.' },
      { display: 'Kelp', pos: 'noun', ipa: '/kelp/', def: 'Large brown seaweed forming dense underwater forests.', ex: 'Sea otters wrapped themselves in floating kelp.' },
      { display: 'Tide', pos: 'noun', ipa: '/taɪd/', def: 'The regular rise and fall of sea levels driven by the Moon and Sun.', ex: 'Rock pools appeared as the afternoon tide went out.' },
      { display: 'Atoll', pos: 'noun', ipa: '/ˈæt.ɒl/', def: 'A ring-shaped coral reef encircling a sheltered lagoon.', ex: 'Clear turquoise water filled the centre of the atoll.' },
      'Bay', 'Sea', 'Cod', 'Eel', 'Ray', 'Fin', 'Bow', 'Oar', 'Net', 'Fog', 'Ice',
      'Crab', 'Clam', 'Seal', 'Orca', 'Tuna', 'Bass', 'Sole', 'Hake', 'Gull', 'Tern',
      'Skua', 'Wave', 'Surf', 'Swell', 'Foam', 'Salt', 'Sand', 'Cove', 'Pier', 'Buoy',
      'Hull', 'Keel', 'Mast', 'Sail', 'Reef', 'Deep', 'Dusk', 'Whale', 'Shark', 'Squid',
      'Prawn', 'Krill', 'Otter', 'Coral', 'Algae', 'Brine', 'Shoal', 'Drift', 'Surge',
      'Tidal', 'Coast', 'Beach', 'Cliff', 'Inlet', 'Fjord', 'Sound', 'Bight', 'Delta',
      'Abyss', 'Trench', 'Lagoon', 'Estuary', 'Island', 'Harbour', 'Current', 'Breaker',
      'Monsoon', 'Cyclone', 'Dolphin', 'Porpoise', 'Manatee', 'Dugong', 'Walrus',
      'Penguin', 'Puffin', 'Gannet', 'Petrel', 'Albatross', 'Pelican', 'Osprey',
      'Turtle', 'Lobster', 'Oyster', 'Mussel', 'Cockle', 'Whelk', 'Scallop', 'Urchin',
      'Starfish', 'Anemone', 'Barnacle', 'Jellyfish', 'Octopus', 'Cuttlefish', 'Nautilus',
      'Seahorse', 'Mackerel', 'Herring', 'Sardine', 'Anchovy', 'Haddock', 'Halibut',
      'Turbot', 'Plaice', 'Grouper', 'Snapper', 'Marlin', 'Swordfish', 'Barracuda',
      'Stingray', 'Manta Ray', 'Plankton', 'Seagrass', 'Mangrove', 'Saltmarsh',
      'Iceberg', 'Glacier', 'Pacific', 'Atlantic', 'Indian', 'Arctic', 'Southern',
      'Blue Whale', 'Sperm Whale', 'Hammerhead', 'Clownfish', 'Anglerfish', 'Sea Lion',
    ],
  },
  {
    themeId: 'space-exploration',
    name: 'Space Exploration',
    category: 'Science & Technology',
    contextPhrase: 'astronomy, spacecraft, and planetary science',
    words: [
      { display: 'Black Hole', pos: 'noun', ipa: '/blæk həʊl/', def: 'A region of spacetime where gravity is so strong that nothing can escape.', ex: 'Telescopes imaged the glowing ring around a distant black hole.' },
      { display: 'Nebula', pos: 'noun', ipa: '/ˈneb.jʊ.lə/', def: 'A vast interstellar cloud of dust and gas where new stars form.', ex: 'The Orion Nebula is visible even through binoculars.' },
      { display: 'Quasar', pos: 'noun', ipa: '/ˈkweɪ.zɑː/', def: 'An intensely luminous active galactic core powered by a supermassive black hole.', ex: 'Light from that quasar travelled for billions of years.' },
      { display: 'Voyager', pos: 'proper noun', ipa: '/ˈvɔɪ.ɪ.dʒə/', def: 'Twin NASA space probes now travelling through interstellar space.', ex: 'Voyager sent back the first close-up images of Uranus.' },
      { display: 'ISS', pos: 'proper noun', ipa: '/ˌaɪ.esˈes/', def: 'The International Space Station orbiting Earth in low orbit.', ex: 'We watched the bright ISS glide silently overhead.' },
      'Sun', 'Ray', 'Ion', 'Sky', 'Orb', 'Gas', 'Esa', 'Eva', 'Leo', 'Geo', 'Pod',
      'Moon', 'Mars', 'Star', 'Void', 'Dust', 'Core', 'Halo', 'Ring', 'Mass', 'Spin',
      'Axis', 'Tilt', 'Pole', 'Beam', 'Wave', 'Crew', 'Suit', 'Helm', 'Dock', 'Burn',
      'Nasa', 'Jaxa', 'Orbit', 'Comet', 'Solar', 'Lunar', 'Venus', 'Earth', 'Pluto',
      'Titan', 'Ceres', 'Vesta', 'Orion', 'Draco', 'Lyra', 'Vega', 'Rigel', 'Spica',
      'Nova', 'Flare', 'Pulse', 'Probe', 'Rover', 'Craft', 'Stage', 'Boost', 'Radar',
      'Laser', 'Optic', 'Light', 'Phase', 'Apogee', 'Perigee', 'Zenith', 'Nadir',
      'Planet', 'Saturn', 'Uranus', 'Jupiter', 'Mercury', 'Neptune', 'Europa', 'Ganymede',
      'Callisto', 'Enceladus', 'Phobos', 'Deimos', 'Triton', 'Charon', 'Meteor', 'Crater',
      'Corona', 'Aurora', 'Pulsar', 'Magnetar', 'Galaxy', 'Cosmos', 'Cluster', 'Eclipse',
      'Transit', 'Equinox', 'Solstice', 'Gravity', 'Vacuum', 'Plasma', 'Photon', 'Proton',
      'Neutron', 'Redshift', 'Spectrum', 'Telescope', 'Observatory', 'Satellite', 'Capsule',
      'Lander', 'Orbiter', 'Shuttle', 'Rocket', 'Thruster', 'Booster', 'Payload', 'Fairing',
      'Airlock', 'Docking', 'Telemetry', 'Trajectory', 'Slingshot', 'Heatshield', 'Parachute',
      'Spacewalk', 'Astronaut', 'Cosmonaut', 'Apollo', 'Gemini', 'Artemis', 'Hubble',
      'Cassini', 'Galileo', 'Juno', 'Curiosity', 'Ingenuity', 'Light Year', 'Dark Matter',
      'Solar Wind', 'Milky Way', 'Andromeda', 'Supernova', 'Exoplanet', 'Asteroid',
    ],
  },
  {
    themeId: 'classical-music',
    name: 'Classical Music',
    category: 'Culture & Arts',
    contextPhrase: 'classical music, instruments, and performance',
    words: [
      { display: 'String Quartet', pos: 'noun', ipa: '/strɪŋ kwɔːˈtet/', def: 'A chamber ensemble of two violins, a viola, and a cello.', ex: 'Haydn wrote over sixty works for string quartet.' },
      { display: 'Cello', pos: 'noun', ipa: '/ˈtʃel.əʊ/', def: 'A large bass stringed instrument played upright between the knees.', ex: 'The warm cello melody opened the slow movement.' },
      { display: 'Fugue', pos: 'noun', ipa: '/fjuːɡ/', def: 'A contrapuntal composition in which a theme is woven across multiple voices.', ex: 'Bach mastered the intricate art of the keyboard fugue.' },
      { display: 'Oboe', pos: 'noun', ipa: '/ˈəʊ.bəʊ/', def: 'A double-reed woodwind instrument that gives the orchestra its tuning note.', ex: 'The hall hushed as the oboe sounded a clear concert A.' },
      { display: 'Tempo', pos: 'noun', ipa: '/ˈtem.pəʊ/', def: 'The speed or pace at which a piece of music is performed.', ex: 'The conductor steadied the tempo for the finale.' },
      'Key', 'Bar', 'Air', 'Bow', 'Ode', 'Duo', 'Lay', 'Cue', 'Set', 'Dot', 'Tie',
      'Note', 'Rest', 'Clef', 'Beat', 'Tone', 'Tune', 'Song', 'Aria', 'Trio', 'Horn',
      'Harp', 'Lute', 'Fife', 'Drum', 'Gong', 'Reed', 'Pipe', 'Solo', 'Duet', 'Opus',
      'Coda', 'Slur', 'Flat', 'Alto', 'Bass', 'Bach', 'Grieg', 'Elgar', 'Holst', 'Ravel',
      'Verdi', 'Liszt', 'Chord', 'Scale', 'Pitch', 'Meter', 'Pulse', 'Sharp', 'Staff',
      'Score', 'Baton', 'Stand', 'Choir', 'Voice', 'Tenor', 'Piano', 'Organ', 'Viola',
      'Flute', 'Tuba', 'Chime', 'Waltz', 'March', 'Polka', 'Etude', 'Canon', 'Motet',
      'Largo', 'Lento', 'Forte', 'Mezzo', 'Trill', 'Grace', 'Haydn', 'Bizet', 'Faur',
      'Violin', 'Cornet', 'Fagot', 'Guitar', 'Spinet', 'Timbre', 'Rhythm', 'Melody',
      'Sonata', 'Rondo', 'Minuet', 'Gavotte', 'Bolero', 'Scherzo', 'Prelude', 'Nocturne',
      'Ballade', 'Fantasia', 'Cantata', 'Oratorio', 'Requiem', 'Opera', 'Libretto',
      'Overture', 'Intermezzo', 'Allegro', 'Andante', 'Adagio', 'Presto', 'Vivace',
      'Legato', 'Staccato', 'Rubato', 'Vibrato', 'Pizzicato', 'Glissando', 'Crescendo',
      'Diminuendo', 'Cadence', 'Cadenza', 'Harmony', 'Octave', 'Interval', 'Arpeggio',
      'Dominant', 'Tonic', 'Soprano', 'Baritone', 'Contralto', 'Ensemble', 'Chamber',
      'Symphony', 'Concerto', 'Orchestra', 'Conductor', 'Recital', 'Encore', 'Clarinet',
      'Bassoon', 'Trumpet', 'Trombone', 'Timpani', 'Piccolo', 'Celesta', 'Marimba',
      'Harpsichord', 'Mozart', 'Beethoven', 'Brahms', 'Chopin', 'Debussy', 'Vivaldi',
      'Handel', 'Purcell', 'Britten', 'Schubert', 'Schumann', 'Mahler', 'Dvorak',
    ],
  },
  {
    themeId: 'ancient-history',
    name: 'Ancient History',
    category: 'History & Heritage',
    contextPhrase: 'ancient civilisations, archaeology, and heritage',
    words: [
      { display: 'Bronze Age', pos: 'proper noun', ipa: '/brɒnz eɪdʒ/', def: 'A prehistoric period characterised by bronze tools and early cities.', ex: 'Hill forts flourished across Britain during the Bronze Age.' },
      { display: 'Pompeii', pos: 'proper noun', ipa: '/pɒmˈpeɪ.iː/', def: 'A Roman town preserved beneath volcanic ash from Mount Vesuvius.', ex: 'Well-preserved mosaics still line the courtyards of Pompeii.' },
      { display: 'Papyrus', pos: 'noun', ipa: '/pəˈpaɪ.rəs/', def: 'A writing material prepared from Nile marsh reeds in ancient Egypt.', ex: 'Scribes recorded grain harvests on rolls of papyrus.' },
      { display: 'Agora', pos: 'noun', ipa: '/ˈæɡ.ə.rə/', def: 'The central public square and marketplace of an ancient Greek city.', ex: 'Citizens gathered in the sunlit agora to debate new laws.' },
      { display: 'Toga', pos: 'noun', ipa: '/ˈtəʊ.ɡə/', def: 'A draped woollen garment worn by citizens of ancient Rome.', ex: 'Senators wore a white toga bordered with purple.' },
      'Era', 'Urn', 'Axe', 'Bow', 'Ore', 'Tin', 'Law', 'Tax', 'Art', 'Map', 'Dig',
      'Rome', 'Giza', 'Troy', 'Tyre', 'Susa', 'Inca', 'Maya', 'Celt', 'Goth', 'Pict',
      'King', 'Myth', 'Ruins', 'Tomb', 'Seal', 'Coin', 'Mint', 'Arch', 'Dome', 'Wall',
      'Fort', 'Gate', 'Road', 'Port', 'Ship', 'Oar', 'Iron', 'Gold', 'Jade', 'Clay',
      'Kiln', 'Loom', 'Plow', 'Cart', 'Helm', 'Rite', 'Oath', 'Vase', 'Lyre', 'Egypt',
      'Crete', 'Sumer', 'Akkad', 'Assur', 'Nubia', 'Kush', 'Gaul', 'Dacia', 'Thrace',
      'Delphi', 'Sparta', 'Athens', 'Thebes', 'Corinth', 'Rhodes', 'Cyprus', 'Petra',
      'Forum', 'Villa', 'Baths', 'Altar', 'Shrine', 'Relic', 'Shard', 'Stele', 'Rune',
      'Glyph', 'Scroll', 'Codex', 'Scribe', 'Oracle', 'Senate', 'Consul', 'Tribune',
      'Praetor', 'Censor', 'Legion', 'Cohort', 'Shield', 'Spear', 'Sword', 'Chariot',
      'Galley', 'Trireme', 'Tunic', 'Sandal', 'Brooch', 'Torc', 'Crown', 'Sceptre',
      'Bronze', 'Copper', 'Silver', 'Marble', 'Granite', 'Fresco', 'Mosaic', 'Statue',
      'Column', 'Temple', 'Palace', 'Citadel', 'Harbour', 'Aqueduct', 'Cistern', 'Bridge',
      'Barrow', 'Dolmen', 'Menhir', 'Henge', 'Cairn', 'Mound', 'Pyramid', 'Obelisk',
      'Sphinx', 'Mummy', 'Pharaoh', 'Dynasty', 'Empire', 'Kingdom', 'Republic', 'Colony',
      'Treaty', 'Tribute', 'Archive', 'Chronicle', 'Babylon', 'Nineveh', 'Carthage',
      'Alexandria', 'Persepolis', 'Knossos', 'Mycenae', 'Olympia', 'Ephesus', 'Palmyra',
      'Stone Age', 'Iron Age', 'Silk Road', 'Rosetta', 'Parthenon', 'Colosseum',
      'Pantheon', 'Acropolis', 'Ziggurat', 'Cuneiform', 'Amphora', 'Sarcophagus',
      'Gladiator', 'Centurion', 'Philosopher', 'Historian', 'Herodotus', 'Caesar',
    ],
  },
];

function buildLexeme(theme: ThemeSeed, entry: string | SeedWord, index: number): Lexeme {
  const seed: SeedWord = typeof entry === 'string' ? { display: entry } : entry;
  const norm = normaliseWord(seed.display, index + 1);
  if (!norm.ok) {
    throw new Error(`Invalid seed word "${seed.display}" in ${theme.themeId}`);
  }
  const slug = norm.gridForm.toLowerCase();
  return {
    lexemeId: `${theme.themeId}:${slug}`,
    display: norm.display,
    gridForm: norm.gridForm,
    partOfSpeech: seed.pos ?? 'noun',
    ipaGB: seed.ipa ?? `/${slug}/`,
    definition:
      seed.def ??
      `A term associated with ${theme.contextPhrase}, featured in the ${theme.name} word list.`,
    example:
      seed.ex ??
      `We came across "${norm.display}" while exploring the ${theme.name} puzzle.`,
    sourceRef: seed.def ? 'wg-curated-c2-verified' : 'wg-curated-c2-draft',
  };
}

function main(): void {
  const c1Path = resolve(process.cwd(), 'src/assets/content/c1-sample.json');
  const c1 = JSON.parse(readFileSync(c1Path, 'utf8')) as ContentBundle;
  const themes: Theme[] = [...c1.themes];
  const lexemes: Lexeme[] = [...c1.lexemes];

  for (const seed of C2_NEW_THEMES) {
    const seen = new Set<string>();
    const ids: string[] = [];
    seed.words.forEach((raw, idx) => {
      const lex = buildLexeme(seed, raw, idx);
      if (seen.has(lex.gridForm)) {
        return;
      }
      seen.add(lex.gridForm);
      ids.push(lex.lexemeId);
      lexemes.push(lex);
    });
    themes.push({
      themeId: seed.themeId,
      name: seed.name,
      category: seed.category,
      lexemeIds: ids,
      origin: 'builtin',
      revision: 1,
    });
  }

  const contentVersion = '0.2.0-c2';
  const outBundlePath = resolve(process.cwd(), 'src/assets/content/c2-themes.json');
  const outManifestPath = resolve(process.cwd(), 'src/assets/content/manifest.json');
  mkdirSync(dirname(outBundlePath), { recursive: true });

  writeFileSync(
    outBundlePath,
    JSON.stringify({ contentVersion, themes, lexemes }, null, 2) + '\n',
    'utf8',
  );

  const manifest = {
    contentVersion,
    bundleFile: 'c2-themes.json',
    themeCount: themes.length,
    lexemeCount: lexemes.length,
    themes: themes.map((t) => ({
      themeId: t.themeId,
      name: t.name,
      category: t.category,
      wordCount: t.lexemeIds.length,
    })),
  };
  writeFileSync(outManifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log(
    `Generated C2 bundle (${contentVersion}): ${String(themes.length)} themes, ${String(lexemes.length)} lexemes.`,
  );
}

main();
