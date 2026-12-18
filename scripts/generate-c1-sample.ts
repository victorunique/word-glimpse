import { mkdirSync, writeFileSync } from 'node:fs';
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

const IRELAND_DETAILED: readonly SeedWord[] = [
  { display: 'Dublin', pos: 'proper noun', ipa: '/ˈdʌb.lɪn/', def: 'The capital city of the Republic of Ireland, set on the River Liffey.', ex: 'We spent a crisp autumn weekend exploring Dublin.' },
  { display: 'Cork', pos: 'proper noun', ipa: '/kɔːk/', def: 'A historic port city in southern Ireland built on the River Lee.', ex: 'The English Market in Cork is famous for local produce.' },
  { display: 'Galway', pos: 'proper noun', ipa: '/ˈɡɔːl.weɪ/', def: 'A lively harbour city on the western coast of Ireland.', ex: 'Street musicians filled the cobbled lanes of Galway.' },
  { display: 'Cliffs of Moher', pos: 'proper noun', ipa: '/klɪfs əv ˈməʊ.ə/', def: 'Dramatic sea cliffs rising along the Atlantic edge of County Clare.', ex: 'Seabirds glided above the Cliffs of Moher.' },
  { display: 'Shamrock', pos: 'noun', ipa: '/ˈʃæm.rɒk/', def: 'A young three-leaved clover associated with Ireland.', ex: 'She pinned a fresh sprig of shamrock to her coat.' },
  { display: 'Harp', pos: 'noun', ipa: '/hɑːp/', def: 'A stringed musical instrument and national emblem of Ireland.', ex: 'The golden harp appears on Irish coins.' },
  { display: 'Bog', pos: 'noun', ipa: '/bɒɡ/', def: 'Wet, spongy peatland common across the Irish midlands.', ex: 'A wooden boardwalk winds safely across the raised bog.' },
  { display: 'Glen', pos: 'noun', ipa: '/ɡlen/', def: 'A narrow, sheltered valley often wooded or lined with streams.', ex: 'Mist lingered in the quiet glen at dawn.' },
  { display: 'Lough', pos: 'noun', ipa: '/lɒx/', def: 'An Irish word for a lake or a sheltered sea inlet.', ex: 'Swans drifted calmly across the glassy lough.' },
  { display: 'Peat', pos: 'noun', ipa: '/piːt/', def: 'Dark, fibrous organic soil formed in wet moorland.', ex: 'Centuries of moss slowly compressed into deep peat.' },
  { display: 'Celt', pos: 'noun', ipa: '/kelt/', def: 'A member of the ancient peoples of western Europe and Ireland.', ex: 'Intricate knotwork reflects the artistry of the Celts.' },
  { display: 'Eire', pos: 'proper noun', ipa: '/ˈeə.rə/', def: 'The Irish name for Ireland, used in English without the fada.', ex: 'Postage stamps from Dublin bear the name Eire.' },
  { display: 'Aran', pos: 'proper noun', ipa: '/ˈær.ən/', def: 'A group of three limestone islands off the mouth of Galway Bay.', ex: 'He wore a warm cable-knit jumper from Aran.' },
  { display: 'Blarney', pos: 'proper noun', ipa: '/ˈblɑː.ni/', def: 'A village near Cork renowned for its medieval castle and stone.', ex: 'Visitors climbed the narrow spiral stairs at Blarney.' },
  { display: 'Castle', pos: 'noun', ipa: '/ˈkɑː.səl/', def: 'A fortified historic residence with stone walls and towers.', ex: 'The ivy-clad castle overlooked the green valley.' },
  { display: 'Emerald', pos: 'noun', ipa: '/ˈem.ə.rəld/', def: 'A bright green gemstone inspiring Ireland’s poetic nickname.', ex: 'Rain-washed pastures gave the Emerald Isle its name.' },
  { display: 'Fiddle', pos: 'noun', ipa: '/ˈfɪd.əl/', def: 'A violin played in traditional Irish folk music.', ex: 'A brisk reel began as soon as the fiddle joined in.' },
  { display: 'Reel', pos: 'noun', ipa: '/riːl/', def: 'A lively traditional dance in quick quadruple time.', ex: 'The musicians played a spirited Donegal reel.' },
  { display: 'Jig', pos: 'noun', ipa: '/dʒɪɡ/', def: 'A rhythmic traditional dance tune in compound time.', ex: 'Everyone clapped along to the cheerful double jig.' },
  { display: 'Lighthouse', pos: 'noun', ipa: '/ˈlaɪt.haʊs/', def: 'A coastal tower whose beacon guides ships past rocky headlands.', ex: 'Hook Lighthouse has warned sailors for eight centuries.' },
];

const UK_DETAILED: readonly SeedWord[] = [
  { display: 'London', pos: 'proper noun', ipa: '/ˈlʌn.dən/', def: 'The capital city of the United Kingdom on the River Thames.', ex: 'Red buses crossed Westminster Bridge in central London.' },
  { display: 'Thames', pos: 'proper noun', ipa: '/temz/', def: 'The major river flowing through southern England into the North Sea.', ex: 'Rowers glided along the Thames in the early morning.' },
  { display: 'Wales', pos: 'proper noun', ipa: '/weɪlz/', def: 'A country in the west of Great Britain famed for mountains and song.', ex: 'We hiked through northern Wales under clear skies.' },
  { display: 'Scotland', pos: 'proper noun', ipa: '/ˈskɒt.lənd/', def: 'The northernmost country of the United Kingdom, rich in lochs and glens.', ex: 'Trains wind through dramatic valleys across Scotland.' },
  { display: 'York', pos: 'proper noun', ipa: '/jɔːk/', def: 'A walled cathedral city in northern England with medieval streets.', ex: 'The Minster towers above the timbered lanes of York.' },
  { display: 'Bath', pos: 'proper noun', ipa: '/bɑːθ/', def: 'A Somerset city celebrated for Roman baths and Georgian crescents.', ex: 'Honey-coloured stone gives Bath its warm glow.' },
  { display: 'Oxford', pos: 'proper noun', ipa: '/ˈɒk.sfəd/', def: 'A historic university city known for its dreaming spires.', ex: 'Bicycles lined the narrow stone colleges of Oxford.' },
  { display: 'Cambridge', pos: 'proper noun', ipa: '/ˈkeɪm.brɪdʒ/', def: 'A university city on the River Cam noted for punting and chapels.', ex: 'Punts drifted lazily past the Backs in Cambridge.' },
  { display: 'Cardiff', pos: 'proper noun', ipa: '/ˈkɑː.dɪf/', def: 'The capital city of Wales, set beside the Bristol Channel.', ex: 'The castle walls sit right in the heart of Cardiff.' },
  { display: 'Belfast', pos: 'proper noun', ipa: '/ˈbel.fɑːst/', def: 'The capital of Northern Ireland with a storied shipbuilding heritage.', ex: 'Yellow gantry cranes frame the skyline of Belfast.' },
  { display: 'Edinburgh', pos: 'proper noun', ipa: '/ˈed.ɪn.bə.rə/', def: 'The hilly capital of Scotland crowned by its volcanic castle rock.', ex: 'Summer festivals fill the wynds and squares of Edinburgh.' },
  { display: 'Scone', pos: 'noun', ipa: '/skɒn/', def: 'A lightly sweetened baked cake served with jam and clotted cream.', ex: 'She warmed a fresh fruit scone for afternoon tea.' },
  { display: 'Tea', pos: 'noun', ipa: '/tiː/', def: 'An aromatic hot drink brewed from cured leaves, a British staple.', ex: 'A pot of builder’s tea welcomed us out of the drizzle.' },
  { display: 'Moor', pos: 'noun', ipa: '/mʊə/', def: 'Open upland covered with heather, bracken, and coarse grass.', ex: 'Purple heather bloomed across the Yorkshire moor.' },
  { display: 'Pier', pos: 'noun', ipa: '/pɪə/', def: 'A raised wooden or iron walkway extending out over the sea.', ex: 'We strolled to the end of the Victorian pier at Brighton.' },
  { display: 'Crown', pos: 'noun', ipa: '/kraʊn/', def: 'A ceremonial headdress symbolising the monarchy.', ex: 'The historic crown is displayed inside the Tower of London.' },
  { display: 'Harbour', pos: 'noun', ipa: '/ˈhɑː.bə/', def: 'A sheltered stretch of coastal water where boats anchor safely.', ex: 'Fishing boats returned to the Cornish harbour at dusk.' },
  { display: 'Cottage', pos: 'noun', ipa: '/ˈkɒt.ɪdʒ/', def: 'A small traditional country house, often with a thatched or slate roof.', ex: 'Roses climbed beside the doorway of the stone cottage.' },
  { display: 'Abbey', pos: 'noun', ipa: '/ˈæb.i/', def: 'A historic church or monastery complex.', ex: 'Sunlight streamed through the tall lancet windows of the abbey.' },
  { display: 'Chalk', pos: 'noun', ipa: '/tʃɔːk/', def: 'Soft white limestone forming southern England’s iconic coastal cliffs.', ex: 'The white chalk cliffs shone brightly above the Channel.' },
];

const AI_DETAILED: readonly SeedWord[] = [
  { display: 'Agent', pos: 'noun', ipa: '/ˈeɪ.dʒənt/', def: 'A software system that perceives its environment and takes actions toward a goal.', ex: 'The planning agent selected the shortest safe route.' },
  { display: 'Model', pos: 'noun', ipa: '/ˈmɒd.əl/', def: 'A mathematical representation trained on data to make predictions or generate output.', ex: 'They evaluated the language model on held-out examples.' },
  { display: 'Token', pos: 'noun', ipa: '/ˈtəʊ.kən/', def: 'A basic text unit, such as a word or subword, processed by a language model.', ex: 'Longer prompts consume more input tokens.' },
  { display: 'Layer', pos: 'noun', ipa: '/ˈleɪ.ə/', def: 'A collection of artificial neurons transforming inputs inside a neural network.', ex: 'Each hidden layer extracts higher-level features.' },
  { display: 'Data', pos: 'noun', ipa: '/ˈdeɪ.tə/', def: 'Structured or unstructured examples used to train and test learning systems.', ex: 'Clean training data improves generalisation markedly.' },
  { display: 'Node', pos: 'noun', ipa: '/nəʊd/', def: 'A single computational unit within a graph or neural network.', ex: 'Every node combines weighted signals from its neighbours.' },
  { display: 'Bias', pos: 'noun', ipa: '/ˈbaɪ.əs/', def: 'An offset parameter in a neuron, or systematic skew in model predictions.', ex: 'Audits help teams detect and reduce dataset bias.' },
  { display: 'Loss', pos: 'noun', ipa: '/lɒs/', def: 'A numerical measure of how far a model’s prediction is from the target.', ex: 'The validation loss fell steadily over ten epochs.' },
  { display: 'Epoch', pos: 'noun', ipa: '/ˈiː.pɒk/', def: 'One complete pass through the entire training dataset.', ex: 'Learning rate schedules often adjust after each epoch.' },
  { display: 'Label', pos: 'noun', ipa: '/ˈleɪ.bəl/', def: 'The ground-truth category or value attached to a training example.', ex: 'Each photograph carried a verified species label.' },
  { display: 'Train', pos: 'verb', ipa: '/treɪn/', def: 'To adjust a model’s parameters using examples so its predictions improve.', ex: 'Engineers train compact models to run on edge devices.' },
  { display: 'Score', pos: 'noun', ipa: '/skɔː/', def: 'A numeric rating indicating confidence or benchmark performance.', ex: 'The classifier achieved a high precision score.' },
  { display: 'Prompt', pos: 'noun', ipa: '/prɒmpt/', def: 'The instruction or context supplied to a generative model.', ex: 'A clear prompt produces far more reliable output.' },
  { display: 'Weight', pos: 'noun', ipa: '/weɪt/', def: 'A learned scalar multiplier controlling the strength of a connection.', ex: 'Optimisers update every weight during backpropagation.' },
  { display: 'Tensor', pos: 'noun', ipa: '/ˈten.sə/', def: 'A multi-dimensional numerical array used in deep learning frameworks.', ex: 'Accelerators multiply large tensors in parallel.' },
  { display: 'Vector', pos: 'noun', ipa: '/ˈvek.tə/', def: 'An ordered list of numbers representing direction or semantic features.', ex: 'Similar concepts sit close together in vector space.' },
  { display: 'Neural', pos: 'adjective', ipa: '/ˈnjʊə.rəl/', def: 'Relating to layered networks loosely inspired by biological brains.', ex: 'Neural translation handles idiomatic phrases smoothly.' },
  { display: 'Vision', pos: 'noun', ipa: '/ˈvɪʒ.ən/', def: 'The branch of AI focused on interpreting images and video.', ex: 'Computer vision assists clinicians in reading scans.' },
  { display: 'Speech', pos: 'noun', ipa: '/spiːtʃ/', def: 'Spoken language processed for recognition or synthesis.', ex: 'On-device speech recognition works without an internet link.' },
  { display: 'Matrix', pos: 'noun', ipa: '/ˈmeɪ.trɪks/', def: 'A rectangular grid of numbers central to linear algebra in AI.', ex: 'Attention layers compute a compatibility matrix.' },
];

const CS_DETAILED: readonly SeedWord[] = [
  { display: 'Bit', pos: 'noun', ipa: '/bɪt/', def: 'The smallest unit of digital information, holding either zero or one.', ex: 'Eight bits combine to form a single byte.' },
  { display: 'Byte', pos: 'noun', ipa: '/baɪt/', def: 'A group of eight bits used as a standard unit of memory.', ex: 'An ASCII character fits neatly inside one byte.' },
  { display: 'Code', pos: 'noun', ipa: '/kəʊd/', def: 'Human-readable instructions written in a programming language.', ex: 'Clear code is easier to test and maintain.' },
  { display: 'Loop', pos: 'noun', ipa: '/luːp/', def: 'A control structure that repeats a block of instructions.', ex: 'The loop terminates once every item is visited.' },
  { display: 'Hash', pos: 'noun', ipa: '/hæʃ/', def: 'A fixed-size digest computed deterministically from arbitrary input.', ex: 'A cryptographic hash verifies file integrity.' },
  { display: 'Heap', pos: 'noun', ipa: '/hiːp/', def: 'A tree-based priority structure or region of dynamically allocated memory.', ex: 'A binary heap retrieves the smallest element rapidly.' },
  { display: 'Tree', pos: 'noun', ipa: '/triː/', def: 'A hierarchical data structure of linked nodes with a single root.', ex: 'Balanced search trees keep lookups logarithmic.' },
  { display: 'Sort', pos: 'verb', ipa: '/sɔːt/', def: 'To arrange elements into a defined order.', ex: 'Merge sort guarantees predictable performance.' },
  { display: 'Stack', pos: 'noun', ipa: '/stæk/', def: 'A last-in, first-out collection used for calls and undo history.', ex: 'Each function call pushes a new frame onto the stack.' },
  { display: 'Queue', pos: 'noun', ipa: '/kjuː/', def: 'A first-in, first-out collection for ordered processing.', ex: 'Print jobs wait patiently in the queue.' },
  { display: 'Array', pos: 'noun', ipa: '/əˈreɪ/', def: 'A contiguous indexed collection of elements.', ex: 'Direct array indexing runs in constant time.' },
  { display: 'Cache', pos: 'noun', ipa: '/kæʃ/', def: 'Fast temporary storage that speeds up repeated data access.', ex: 'A warm processor cache avoids slow memory fetches.' },
  { display: 'Graph', pos: 'noun', ipa: '/ɡrɑːf/', def: 'A set of vertices connected by edges modelling relationships.', ex: 'Route planners represent road networks as a graph.' },
  { display: 'Index', pos: 'noun', ipa: '/ˈɪn.deks/', def: 'A lookup structure or integer position locating an element.', ex: 'Adding a database index halved the query time.' },
  { display: 'Parse', pos: 'verb', ipa: '/pɑːz/', def: 'To analyse a sequence of characters according to formal grammar rules.', ex: 'The compiler parses source files into syntax trees.' },
  { display: 'Query', pos: 'noun', ipa: '/ˈkwɪə.ri/', def: 'A structured request to retrieve or filter stored data.', ex: 'The search query returned twelve matching books.' },
  { display: 'Thread', pos: 'noun', ipa: '/θred/', def: 'An independent sequence of execution within a process.', ex: 'Moving heavy work to a worker thread keeps the UI smooth.' },
  { display: 'Kernel', pos: 'noun', ipa: '/ˈkɜː.nəl/', def: 'The core component of an operating system managing hardware resources.', ex: 'The kernel schedules tasks fairly across processor cores.' },
  { display: 'Binary', pos: 'adjective', ipa: '/ˈbaɪ.nə.ri/', def: 'Expressed in base two using only the digits zero and one.', ex: 'Binary search halves the remaining range at every step.' },
  { display: 'Cipher', pos: 'noun', ipa: '/ˈsaɪ.fə/', def: 'An algorithm for encrypting and decrypting messages.', ex: 'Modern messaging relies on authenticated stream ciphers.' },
];

const GARDEN_DETAILED: readonly SeedWord[] = [
  { display: 'Oak', pos: 'noun', ipa: '/əʊk/', def: 'A sturdy deciduous tree producing acorns and strong timber.', ex: 'An ancient oak shaded the corner of the lawn.' },
  { display: 'Elm', pos: 'noun', ipa: '/elm/', def: 'A tall woodland tree with serrated leaves.', ex: 'A young wych elm grew beside the hedgerow.' },
  { display: 'Ash', pos: 'noun', ipa: '/æʃ/', def: 'A slender tree with feathered leaves and winged seeds.', ex: 'Ash keys fluttered down in the October breeze.' },
  { display: 'Ivy', pos: 'noun', ipa: '/ˈaɪ.vi/', def: 'An evergreen climbing vine that provides winter nectar and shelter.', ex: 'Wrens nested safely in the thick garden ivy.' },
  { display: 'Yew', pos: 'noun', ipa: '/juː/', def: 'A slow-growing evergreen tree with dark needles, often clipped into hedges.', ex: 'A neat yew hedge framed the kitchen garden.' },
  { display: 'Bee', pos: 'noun', ipa: '/biː/', def: 'A pollinating insect vital to flowers, fruit, and wild meadows.', ex: 'A bumblebee dusted itself with lavender pollen.' },
  { display: 'Rose', pos: 'noun', ipa: '/rəʊz/', def: 'A fragrant flowering shrub beloved in British gardens.', ex: 'The climbing rose bloomed well into September.' },
  { display: 'Herb', pos: 'noun', ipa: '/hɜːb/', def: 'An aromatic plant grown for culinary or medicinal use.', ex: 'She snipped fresh mint from the sunny herb border.' },
  { display: 'Lawn', pos: 'noun', ipa: '/lɔːn/', def: 'An area of closely mown grass in a garden or park.', ex: 'Morning dew sparkled across the freshly cut lawn.' },
  { display: 'Moss', pos: 'noun', ipa: '/mɒs/', def: 'A soft, carpet-like green plant thriving in damp shade.', ex: 'Velvety moss softened the edges of the stone path.' },
  { display: 'Fern', pos: 'noun', ipa: '/fɜːn/', def: 'A leafy, non-flowering woodland plant with unfurling fronds.', ex: 'Graceful ferns lined the cool north wall.' },
  { display: 'Mint', pos: 'noun', ipa: '/mɪnt/', def: 'A vigorous, refreshing culinary herb with crinkled leaves.', ex: 'Growing mint in a pot stops it taking over the bed.' },
  { display: 'Sage', pos: 'noun', ipa: '/seɪdʒ/', def: 'A silvery-leaved aromatic herb used in savoury cooking.', ex: 'Purple sage flowers attracted dozens of bees.' },
  { display: 'Shed', pos: 'noun', ipa: '/ʃed/', def: 'A small timber outbuilding for storing tools and seed trays.', ex: 'The watering can hung neatly inside the potting shed.' },
  { display: 'Soil', pos: 'noun', ipa: '/sɔɪl/', def: 'The dark upper layer of earth in which plants root and feed.', ex: 'Homemade compost enriched the heavy clay soil.' },
  { display: 'Petal', pos: 'noun', ipa: '/ˈpet.əl/', def: 'One of the coloured outer segments of a flower.', ex: 'Pink apple petals drifted onto the grass.' },
  { display: 'Robin', pos: 'noun', ipa: '/ˈrɒb.ɪn/', def: 'A friendly red-breasted garden bird known for its winter song.', ex: 'A bold robin perched on the spade handle.' },
  { display: 'Tulip', pos: 'noun', ipa: '/ˈtjuː.lɪp/', def: 'A spring-flowering bulb with bright cup-shaped blooms.', ex: 'Rows of scarlet tulips brightened the April border.' },
  { display: 'Hedge', pos: 'noun', ipa: '/hedʒ/', def: 'A living boundary of closely planted shrubs or small trees.', ex: 'Blackbirds sheltered inside the hawthorn hedge.' },
  { display: 'Spade', pos: 'noun', ipa: '/speɪd/', def: 'A flat-bladed digging tool with a sturdy handle.', ex: 'He turned the vegetable patch with a stainless spade.' },
];

const THEME_SEEDS: readonly ThemeSeed[] = [
  {
    themeId: 'ireland',
    name: 'Ireland',
    category: 'Geography & Travel',
    contextPhrase: 'Irish geography, heritage, or culture',
    words: [
      ...IRELAND_DETAILED,
      'Bay', 'Cove', 'Liffey', 'Limerick', 'Kerry', 'Clare', 'Mayo', 'Sligo',
      'Meath', 'Louth', 'Cavan', 'Laois', 'Offaly', 'Wicklow', 'Wexford',
      'Donegal', 'Kildare', 'Kilkenny', 'Tipperary', 'Waterford', 'Westmeath',
      'Longford', 'Monaghan', 'Roscommon', 'Leitrim', 'Carlow', 'Shannon',
      'Barrow', 'Boyne', 'Blackwater', 'Suir', 'Nore', 'Slaney', 'Erne',
      'Foyle', 'Bann', 'Corrib', 'Derg', 'Ree', 'Mask', 'Neagh', 'Connemara',
      'Burren', 'Dingle', 'Killarney', 'Kinsale', 'Cobh', 'Tralee', 'Ennis',
      'Athlone', 'Dundalk', 'Drogheda', 'Navan', 'Bray', 'Swords', 'Naas',
      'Trim', 'Cashel', 'Tara', 'Newgrange', 'Skellig', 'Achill', 'Inishmore',
      'Howth', 'Dalkey', 'Malahide', 'Westport', 'Clifden', 'Kenmare',
      'Bantry', 'Youghal', 'Adare', 'Bunratty', 'Cahir', 'Gaelic', 'Ceili',
      'Bodhran', 'Tin Whistle', 'Uilleann', 'Claddagh', 'Dolmen', 'Cairn',
      'Round Tower', 'High Cross', 'Soda Bread', 'Colcannon', 'Boxty',
      'Stew', 'Puffin', 'Seal', 'Salmon', 'Trout', 'Heather', 'Gorse',
      'Fuchsia', 'Limestone', 'Granite', 'Headland', 'Peninsula', 'Harbour',
      'Causeway', 'Folklore', 'Ballad', 'Poet',
    ],
  },
  {
    themeId: 'united-kingdom',
    name: 'United Kingdom',
    category: 'Geography & Travel',
    contextPhrase: 'the United Kingdom, its regions, or traditions',
    words: [
      ...UK_DETAILED,
      'Dover', 'Kent', 'Essex', 'Devon', 'Dorset', 'Sussex', 'Surrey',
      'Norfolk', 'Suffolk', 'Cornwall', 'Somerset', 'Cumbria', 'Durham',
      'Cheshire', 'Yorkshire', 'Lancashire', 'Wiltshire', 'Berkshire',
      'Shropshire', 'Highlands', 'Lowlands', 'Orkney', 'Shetland', 'Skye',
      'Mull', 'Arran', 'Anglesey', 'Snowdonia', 'Brecon', 'Gower', 'Antrim',
      'Armagh', 'Down', 'Fermanagh', 'Tyrone', 'Bristol', 'Leeds', 'Hull',
      'Exeter', 'Norwich', 'Chester', 'Lincoln', 'Durham City', 'Salisbury',
      'Canterbury', 'Winchester', 'Brighton', 'Plymouth', 'Glasgow',
      'Aberdeen', 'Dundee', 'Inverness', 'Stirling', 'Swansea', 'Newport',
      'Bangor', 'Derry', 'Lisburn', 'Newry', 'Severn', 'Trent', 'Mersey',
      'Tyne', 'Clyde', 'Forth', 'Avon', 'Wye', 'Ouse', 'Cam', 'Pennines',
      'Cotswolds', 'Lake District', 'Peak District', 'Dartmoor', 'Exmoor',
      'Stonehenge', 'Hadrian', 'Big Ben', 'Tower Bridge', 'Trafalgar',
      'Piccadilly', 'Soho', 'Kew', 'Greenwich', 'Windsor', 'Balmoral',
      'Tartan', 'Bagpipes', 'Thistle', 'Daffodil', 'Tudor Rose', 'Cricket',
      'Rugby', 'Rowing', 'Canal', 'Narrowboat', 'Postbox', 'Pillar Box',
      'Pub', 'Teapot', 'Crumpet', 'Trifle', 'Crumble', 'Pasty', 'Haggis',
      'Shortbread', 'Loch', 'Firth', 'Fell', 'Dale', 'Tarn', 'Tor', 'Wold',
    ],
  },
  {
    themeId: 'artificial-intelligence',
    name: 'Artificial Intelligence',
    category: 'Technology',
    contextPhrase: 'artificial intelligence and machine learning',
    words: [
      ...AI_DETAILED,
      'Bot', 'Net', 'Run', 'Map', 'Set', 'Sum', 'Max', 'Min', 'Log', 'Fit',
      'Step', 'Norm', 'Rank', 'Grid', 'Task', 'Goal', 'Plan', 'Rule', 'Fact',
      'Tree', 'Beam', 'Clip', 'Drop', 'Fine', 'Tune', 'Gate', 'Head', 'Mask',
      'Pool', 'Seed', 'Span', 'Text', 'Word', 'Chat', 'Edge', 'Node', 'Batch',
      'Class', 'Dense', 'Depth', 'Embed', 'Graph', 'Image', 'Input', 'Logic',
      'Noise', 'Prior', 'Query', 'Scale', 'Shift', 'State', 'Voice', 'Width',
      'Align', 'Audio', 'Bayes', 'Chain', 'Chunk', 'Drift', 'Eval', 'Fused',
      'Gamma', 'Index', 'Kappa', 'Logit', 'Metric', 'Alpha', 'Actor',
      'Reward', 'Policy', 'Action', 'Search', 'Sample', 'Signal', 'Kernel',
      'Vector', 'Hidden', 'Output', 'Target', 'Safety', 'Filter', 'Memory',
      'Reason', 'Router', 'Solver', 'Syntax', 'Corpus', 'Decoder', 'Encoder',
      'Feature', 'Cluster', 'Context', 'Control', 'Forward', 'Softmax',
      'Pooling', 'Pruning', 'Ranking', 'Sigmoid', 'Predict', 'Anomaly',
      'Dropout', 'Gradient', 'Learning', 'Training', 'Sequence', 'Semantic',
      'Baseline', 'Classify', 'Evaluate', 'Feedback', 'Generate', 'Inference',
      'Attention', 'Embedding', 'Fine Tune', 'Reasoning', 'Diffusion',
      'Benchmark', 'Alignment', 'Parameter', 'Precision', 'Retrieval',
      'Transformer', 'Perceptron', 'Backprop', 'Tokeniser', 'Autoencoder',
    ],
  },
  {
    themeId: 'computer-science',
    name: 'Computer Science',
    category: 'Technology',
    contextPhrase: 'computer science and software engineering',
    words: [
      ...CS_DETAILED,
      'Bus', 'Cpu', 'Ram', 'Rom', 'Api', 'Dns', 'Tcp', 'Udp', 'Sql', 'Xml',
      'Key', 'Log', 'Map', 'Net', 'Pin', 'Set', 'Tag', 'Var', 'Chip', 'Data',
      'Disk', 'File', 'Flag', 'Fork', 'Grid', 'Host', 'Icon', 'Java', 'Json',
      'Link', 'List', 'Load', 'Lock', 'Mesh', 'Mode', 'Node', 'Null', 'Page',
      'Path', 'Ping', 'Pipe', 'Port', 'Push', 'Root', 'Rust', 'Scan', 'Seed',
      'Slot', 'Sync', 'Task', 'Text', 'Type', 'Unit', 'User', 'Wire', 'Void',
      'Async', 'Block', 'Build', 'Bytes', 'Class', 'Clock', 'Cloud', 'Codec',
      'Const', 'Debug', 'Depth', 'Entry', 'Error', 'Event', 'Fetch', 'Field',
      'Frame', 'Float', 'Flush', 'Input', 'Lexer', 'Logic', 'Macro', 'Merge',
      'Mutex', 'Patch', 'Proxy', 'Range', 'Route', 'Scope', 'Shell', 'Slice',
      'State', 'Store', 'Token', 'Trace', 'Tuple', 'Union', 'Value', 'Yield',
      'Buffer', 'Branch', 'Client', 'Commit', 'Cursor', 'Driver', 'Engine',
      'Filter', 'Format', 'Header', 'Lambda', 'Linker', 'Memory', 'Method',
      'Module', 'Object', 'Packet', 'Parser', 'Plugin', 'Portal', 'Prefix',
      'Record', 'Render', 'Return', 'Router', 'Schema', 'Script', 'Search',
      'Server', 'Signal', 'Socket', 'Stream', 'String', 'Struct', 'Switch',
      'Syntax', 'System', 'Target', 'Vector', 'Window', 'Worker', 'Boolean',
      'Closure', 'Compile', 'Counter', 'Default', 'Dynamic', 'Element',
      'Encrypt', 'Execute', 'Generic', 'Hashing', 'Integer', 'Iterate',
      'Library', 'Network', 'Package', 'Pointer', 'Process', 'Program',
      'Runtime', 'Sandbox', 'Segment', 'Session', 'Storage', 'Testing',
      'Timeout', 'Version', 'Wrapper', 'Abstract', 'Algorithm', 'Compiler',
      'Database', 'Deadlock', 'Function', 'Hardware', 'Protocol', 'Register',
      'Software', 'Variable', 'Recursion', 'Interface', 'Semaphore',
      'Framework', 'Exception', 'Bandwidth', 'Bitmask', 'Checksum',
    ],
  },
  {
    themeId: 'british-garden',
    name: 'British Garden',
    category: 'Nature & Home',
    contextPhrase: 'a British garden, plants, or wildlife',
    words: [
      ...GARDEN_DETAILED,
      'Bud', 'Dew', 'Fig', 'Fir', 'Hoe', 'Log', 'Nut', 'Pea', 'Pod', 'Row',
      'Sap', 'Sun', 'Bed', 'Box', 'Pot', 'Tap', 'Ant', 'Bug', 'Jay', 'Owl',
      'Bark', 'Bean', 'Bulb', 'Bush', 'Clay', 'Crop', 'Dill', 'Fork', 'Frog',
      'Gate', 'Hose', 'Iris', 'Kale', 'Leaf', 'Leek', 'Lily', 'Loam', 'Mole',
      'Moth', 'Newt', 'Path', 'Pear', 'Peat', 'Pine', 'Plum', 'Pond', 'Rake',
      'Reed', 'Root', 'Seed', 'Slug', 'Stem', 'Toad', 'Tree', 'Twig', 'Vine',
      'Wall', 'Wasp', 'Weed', 'Wren', 'Acorn', 'Alder', 'Apple', 'Arbour',
      'Aster', 'Basil', 'Beech', 'Bench', 'Berry', 'Birch', 'Bloom', 'Bough',
      'Briar', 'Broom', 'Cedar', 'Chive', 'Clover', 'Daisy', 'Elder', 'Flora',
      'Frame', 'Frost', 'Fruit', 'Gorse', 'Gourd', 'Graft', 'Grass', 'Grove',
      'Hazel', 'Heath', 'Holly', 'Honey', 'Larch', 'Lilac', 'Lupin', 'Maple',
      'Marsh', 'Mulch', 'Onion', 'Pansy', 'Patio', 'Peach', 'Peony', 'Phlox',
      'Plant', 'Poppy', 'Prune', 'Quince', 'Rowan', 'Shrub', 'Snail', 'Sorrel',
      'Sprig', 'Spruce', 'Stalk', 'Stone', 'Thyme', 'Trellis', 'Verge',
      'Vetch', 'Viola', 'Water', 'Willow', 'Allium', 'Almond', 'Azalea',
      'Balsam', 'Barrow', 'Beetle', 'Border', 'Bramble', 'Canopy', 'Catkin',
      'Celery', 'Cherry', 'Compost', 'Crocus', 'Dahlia', 'Damson', 'Fennel',
      'Flower', 'Foliage', 'Garden', 'Garlic', 'Gravel', 'Grower', 'Hawthorn',
      'Heather', 'Insect', 'Laurel', 'Lichen', 'Marrow', 'Meadow', 'Myrtle',
      'Nectar', 'Nettle', 'Orchard', 'Orchid', 'Parsley', 'Pebble', 'Perch',
      'Pergola', 'Planter', 'Pollen', 'Privet', 'Radish', 'Rocket', 'Runner',
      'Salvia', 'Seedbed', 'Sowing', 'Sprout', 'Stamen', 'Thistle', 'Thrush',
      'Timber', 'Trowel', 'Turnip', 'Violet', 'Walnut', 'Wattle', 'Weeding',
      'Yarrow', 'Bluebell', 'Buddleia', 'Camellia', 'Clematis', 'Daffodil',
      'Foxglove', 'Geranium', 'Hedgehog', 'Hydrangea', 'Jasmine', 'Ladybird',
      'Lavender', 'Magnolia', 'Marigold', 'Primrose', 'Rosemary', 'Snowdrop',
      'Sunflower', 'Sweet Pea', 'Wisteria', 'Blackbird', 'Butterfly',
      'Celandine', 'Chamomile', 'Coriander', 'Courgette', 'Dandelion',
      'Dragonfly', 'Elderberry', 'Gooseberry', 'Greenhouse', 'Honeysuckle',
      'Kingfisher', 'Mistletoe', 'Raspberries', 'Rhododendron', 'Snapdragon',
      'Strawberry', 'Watercress', 'Woodpecker',
    ],
  },
];

function buildLexeme(
  theme: ThemeSeed,
  entry: string | SeedWord,
  index: number,
): Lexeme | null {
  const seed: SeedWord = typeof entry === 'string' ? { display: entry } : entry;
  const norm = normaliseWord(seed.display, index + 1);
  if (!norm.ok) {
    throw new Error(`Invalid seed word "${seed.display}" in ${theme.themeId}`);
  }
  const slug = norm.gridForm.toLowerCase();
  const lexemeId = `${theme.themeId}:${slug}`;
  return {
    lexemeId,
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
    sourceRef: seed.def ? 'wg-curated-c1-verified' : 'wg-curated-c1-draft',
  };
}

function main(): void {
  const themes: Theme[] = [];
  const lexemes: Lexeme[] = [];

  for (const seed of THEME_SEEDS) {
    const seen = new Set<string>();
    const ids: string[] = [];
    seed.words.forEach((raw, idx) => {
      const lex = buildLexeme(seed, raw, idx);
      if (!lex || seen.has(lex.gridForm)) {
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

  const outPath = resolve(process.cwd(), 'src/assets/content/c1-sample.json');
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(
    outPath,
    JSON.stringify({ contentVersion: '0.1.0-c1', themes, lexemes }, null, 2) + '\n',
    'utf8',
  );
  console.log(
    `Generated ${outPath}: ${String(themes.length)} themes, ${String(lexemes.length)} lexemes.`,
  );
}

main();
