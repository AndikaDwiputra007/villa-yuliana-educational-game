export const STORY = {
  title: 'Educational Game 3D: Villa Yuliana Soppeng',
  subtitle: 'Jejak Budaya Soppeng',
  intro:
    'Villa Yuliana berdiri di Bukit Botto, Watansoppeng, Kabupaten Soppeng, Sulawesi Selatan. Bangunan bergaya Indis ' +
    '(perpaduan arsitektur Eropa dan rumah panggung Bugis) ini dibangun pada masa Hindia Belanda sekitar 1905–1909, ' +
    'dan sejak 2008 menjadi Museum Daerah Latemmamala. Jelajahi kawasan sekitar Watansoppeng dan Lantai 2 Villa ' +
    'dengan bantuan Minimap [N] untuk mengumpulkan 10 benda budaya, membuka setiap ruangan museum, serta mempelajari koleksinya!'
};

export const SCORE = {
  item: 50,
  door: 100,
  exhibit: 30,
  part: 30,
  torch: 30,
  quizCorrect: 60,
  mainBonus: 300
};

export const ITEMS = {
  kunci_villa: {
    id: 'kunci_villa',
    name: 'Kunci Villa',
    icon: '🗝️',
    group: 'kunci',
    pos: [0.0, 10.3],
    title: 'Kunci Villa',
    body:
      'Kunci tua bergaya kolonial untuk membuka Pintu Utama. Villa Yuliana dibangun pada masa Hindia Belanda ' +
      '(sekitar 1905–1909) di atas Bukit Botto, Watansoppeng.',
    fact: 'Sejak 2008 bangunan ini berfungsi sebagai Museum Daerah Latemmamala.'
  },
  batu_serpih: {
    id: 'batu_serpih',
    name: 'Batu Serpih',
    icon: '🪨',
    group: 'prasejarah',
    pos: [-8.6, 27.6],
    title: 'Batu Serpih (Alat Batu)',
    body:
      'Serpih batu adalah alat sederhana yang dibuat manusia purba dengan memangkas bongkahan batu. ' +
      'Kawasan Lembah Walanae di sekitar Cabbenge, Soppeng, dikenal sebagai situs temuan alat batu dan fosil fauna purba.',
    fact: 'Situs Cabbenge berada di wilayah Kabupaten Soppeng.'
  },
  fosil_gading: {
    id: 'fosil_gading',
    name: 'Fosil Gading Gajah Purba',
    icon: '🦴',
    group: 'prasejarah',
    pos: [-24.5, 22.4],
    title: 'Fosil Gading Gajah Purba',
    body:
      'Gading gajah purba yang telah membatu. Fosil gading gajah pernah ditemukan di Kecamatan Lilirilau, ' +
      'Soppeng, pada tahun 1993 dan menjadi bagian koleksi prasejarah daerah ini.',
    fact: 'Fosil hewan menjadi petunjuk keadaan lingkungan Lembah Walanae sejak zaman Pleistosen.'
  },
  peta_walanae: {
    id: 'peta_walanae',
    name: 'Peta Lembah Walanae',
    icon: '🗺️',
    group: 'prasejarah',
    pos: [-21.8, 4.0],
    title: 'Peta Lembah Walanae',
    body:
      'Gulungan peta kawasan Lembah Walanae, wilayah lembah sungai tempat banyak fosil fauna dan alat batu ' +
      'ditemukan. Sebagian temuan ini dipamerkan di museum Villa Yuliana.',
    fact: 'Temuan Lembah Walanae juga dipamerkan di Museum Calio, Cabbenge.'
  },
  lontara: {
    id: 'lontara',
    name: 'Naskah Lontara',
    icon: '📜',
    group: 'kerajaan',
    pos: [8.6, 27.6],
    title: "Naskah Lontara'",
    body:
      "Lontara' adalah naskah tradisional Bugis–Makassar yang ditulis dengan aksara Lontara. Isinya antara lain " +
      'silsilah, catatan sejarah kerajaan, hukum adat, dan pengetahuan sehari-hari. Pengaruh epos I La Galigo tampak ' +
      "pada bagian awal banyak lontara'.",
    fact: 'Aksara Lontara adalah aksara tradisional masyarakat Bugis.'
  },
  badik: {
    id: 'badik',
    name: 'Badik Bugis',
    icon: '🗡️',
    group: 'kerajaan',
    pos: [23.8, 2.5],
    title: 'Badik',
    body:
      'Badik adalah senjata tikam tradisional masyarakat Bugis–Makassar. Selain sebagai alat bela diri, badik ' +
      "dipandang sebagai lambang kehormatan dan harga diri (siri').",
    fact: "Siri' (harga diri dan kehormatan) adalah nilai penting dalam budaya Bugis."
  },
  uang_kuno: {
    id: 'uang_kuno',
    name: 'Koleksi Uang Kuno',
    icon: '🪙',
    group: 'kerajaan',
    pos: [-3.5, -1.6],
    floor: 2,
    title: 'Koleksi Uang Kuno (Hindia Belanda & Tempo Dulu)',
    body:
      'Koleksi mata uang bersejarah yang masih tersimpan rapi di Museum Villa Yuliana, meliputi uang Belanda ' +
      'satu gulden, mata uang Jepang senilai lima sen, uang Filipina lima piso, serta uang Indonesia buatan tempo ' +
      'dulu senilai Rp5 dan Rp10.',
    fact: 'Di Museum Villa Yuliana aslinya, koleksi uang kertas dan koin kuno ini dipamerkan dalam etalase beralas hijau di ruangan sebelah kiri Lantai II.'
  },
  kepompong: {
    id: 'kepompong',
    name: 'Kokon (Kepompong) Ulat Sutra',
    icon: '🧶',
    group: 'sutra',
    pos: [-8.5, -21.5],
    title: 'Kokon Ulat Sutra',
    body:
      'Kokon adalah rumah ulat sutra yang menjadi bahan dasar benang sutra. Persuteraan termasuk bagian dari ' +
      'memori kolektif dan perniagaan masyarakat Soppeng.',
    fact: 'Satu kokon tersusun dari satu helai benang yang sangat panjang.'
  },
  benang_sutra: {
    id: 'benang_sutra',
    name: 'Benang Sutra',
    icon: '🧵',
    group: 'sutra',
    pos: [22.4, 26.8],
    title: 'Benang Sutra',
    body:
      'Benang sutra dipintal dari kokon, lalu dicelup warna sebelum ditenun. Benang inilah yang menjadi bahan ' +
      "sarung sutra Bugis yang disebut lipa' sabbe.",
    fact: "Sarung sutra Bugis disebut lipa' sabbe."
  },
  teropong: {
    id: 'teropong',
    name: 'Teropong Tenun',
    icon: '🛶',
    group: 'sutra',
    pos: [0.0, 36.2],
    title: 'Teropong Tenun (Shuttle)',
    body:
      'Teropong membawa benang pakan melintasi benang lungsin saat menenun. Dengan alat inilah penenun ' +
      'menghasilkan sarung sutra bermotif garis dan kotak yang khas.',
    fact: 'Menenun membutuhkan ketelitian karena pola dibentuk dari ribuan persilangan benang.'
  }
};

export const ITEM_ORDER = Object.keys(ITEMS);

export const DOORS = {
  main: {
    id: 'main',
    label: 'Pintu Utama',
    requires: ['kunci_villa'],
    room: null,
    roomName: 'Ruang Tengah (Aula)',
    hint: 'Ambil Kunci Villa di pelataran depan (lihat titik kuning di Minimap), lalu buka Pintu Utama di pojok kanan.'
  },
  prasejarah: {
    id: 'prasejarah',
    label: 'Pintu Ruang Prasejarah',
    room: 'prasejarah',
    requires: ['batu_serpih', 'fosil_gading', 'peta_walanae'],
    roomName: 'Ruang Prasejarah Walanae',
    hint: 'Tersebar di sisi barat kota: Taman Kalong Barat, halaman Masjid Agung, dan depan Gedung Indis Barat (titik biru di Minimap).'
  },
  kerajaan: {
    id: 'kerajaan',
    label: 'Pintu Ruang Kerajaan',
    room: 'kerajaan',
    requires: ['lontara', 'badik', 'uang_kuno'],
    roomName: 'Ruang Kerajaan Soppeng',
    hint: 'Koleksi Uang Kuno ada di Galeri Lantai 2 (▲ L2), sedangkan Naskah Lontara & Badik ada di Taman Kalong Timur dan Saoraja Timur.'
  },
  sutra: {
    id: 'sutra',
    label: 'Pintu Ruang Persuteraan',
    room: 'sutra',
    requires: ['kepompong', 'benang_sutra', 'teropong'],
    roomName: 'Ruang Persuteraan (Sutra)',
    hint: 'Tersebar di sekitar kota: Rumah Panggung Belakang, selatan Air Mancur Taman Kalong, dan halaman Rumah Jabatan Timur (titik merah muda di Minimap).'
  }
};

export const DOOR_ORDER = ['main', 'prasejarah', 'kerajaan', 'sutra'];
export const ROOM_DOORS = ['prasejarah', 'kerajaan', 'sutra'];

export const ROOMS = {
  prasejarah: {
    name: 'Ruang Prasejarah Walanae',
    items: ['batu_serpih', 'fosil_gading', 'peta_walanae'],
    pedestals: [[-4.70, -0.75], [-4.70, -2.65], [-4.70, -4.55]]
  },
  kerajaan: {
    name: 'Ruang Kerajaan Soppeng',
    items: ['lontara', 'badik', 'uang_kuno'],
    pedestals: [[4.70, -0.75], [4.70, -2.65], [4.70, -4.55]]
  },
  sutra: {
    name: 'Ruang Persuteraan (Sutra)',
    items: ['kepompong', 'benang_sutra', 'teropong'],
    pedestals: [[-1.18, -3.70], [-1.18, -4.90], [1.18, -4.30]]
  }
};

export const CLOTH = {
  id: 'kain_sutra',
  title: "Kain Sutra Lipa' Sabbe",
  body:
    "Lipa' sabbe adalah sarung sutra tradisional Bugis dengan motif kotak-kotak berwarna. Kain ini sering dikenakan " +
    'pada acara adat dan peristiwa penting. Kilau sutra dan kerapatan tenunannya menjadi tanda mutu kerajinan penenun.',
  fact: "Kain pada model ini memakai efek shader GLSL khusus (gelombang kain dan pola kotak lipa' sabbe)."
};

export const PARTS = {
  kolong: {
    id: 'kolong',
    category: 'CARI PAPAN INFORMASI (1/4)',
    title: 'Pondasi & Plint Indis',
    body:
      'Lantai bangunan ditinggikan di atas fondasi plint batu yang terinspirasi dari kolong rumah panggung Bugis. ' +
      'Unsur ini menjaga lantai tetap kering, sejuk, dan kokoh menghadapi iklim tropis.',
    fact: 'Perpaduan rumah panggung Bugis dan gaya Eropa inilah yang disebut arsitektur Indis.'
  },
  tangga: {
    id: 'tangga',
    category: 'CARI PAPAN INFORMASI (2/4)',
    title: 'Arkade Lengkung & Bata Merah',
    body:
      'Serambi depan ditopang deretan arkade lengkung putih, tangga kayu hijau tosca menuju lantai dua, serta lengkungan bata merah (voussoir) di pojok kanan bawah menara. ' +
      'Villa berdiri di Bukit Botto menghadap Istana Datu Soppeng.',
    fact: 'Dinding utama Villa Yuliana tersusun dari pasangan bata tebal berplester beralur klasik.'
  },
  teras: {
    id: 'teras',
    category: 'CARI PAPAN INFORMASI (3/4)',
    title: 'Balkon Veranda & Railing Hijau',
    body:
      'Balkon lantai dua yang lapang dengan pembatas kayu hijau tosca dan ornamen lengkung merupakan ciri ' +
      'bangunan Indis tropis agar sirkulasi udara tetap sejuk sepanjang hari.',
    fact: 'Paduan cat putih gading dan kayu hijau tosca menjadi ciri tampilan khas Villa Yuliana.'
  },
  atap: {
    id: 'atap',
    category: 'CARI PAPAN INFORMASI (4/4)',
    title: 'Atap Pelana Sirap & Menara Puncak',
    body:
      'Atap gabungan dua pelana bersirap kayu dengan gable hijau tosca serta menara simetris berpenangkal petir ' +
      'melindungi bangunan dari hujan tropis sekaligus menjadi penanda ikonik Kota Watansoppeng.',
    fact: 'Kusen krepyak dan ornamen medali pada menara memperlancar sirkulasi udara di puncak bangunan.'
  }
};
export const PART_IDS = Object.keys(PARTS);

export const TORCH_COUNT = 2;

export const QUIZ = [
  {
    q: 'Villa Yuliana termasuk bangunan berarsitektur apa?',
    options: ['Tongkonan Toraja', 'Joglo Jawa', 'Indis (perpaduan Eropa dan lokal Bugis)', 'Gotik Eropa murni'],
    answer: 2,
    explain: 'Villa Yuliana dikenal sebagai bangunan Indis: arsitektur kolonial Belanda yang berpadu dengan unsur rumah panggung Bugis.'
  },
  {
    q: 'Sejak tahun 2008 Villa Yuliana difungsikan sebagai apa?',
    options: ['Kantor pos', 'Museum Daerah Latemmamala', 'Pasar tradisional', 'Hotel'],
    answer: 1,
    explain: 'Villa Yuliana berfungsi sebagai Museum Daerah Latemmamala yang memamerkan koleksi sejarah dan budaya Soppeng.'
  },
  {
    q: 'Di kota apa Villa Yuliana berada?',
    options: ['Makassar', 'Bulukumba', 'Rantepao', 'Watansoppeng, Kabupaten Soppeng'],
    answer: 3,
    explain: 'Villa Yuliana terletak di Watansoppeng, ibu kota Kabupaten Soppeng, Sulawesi Selatan.'
  },
  {
    q: 'Aksara tradisional yang dipakai menulis naskah Bugis disebut apa?',
    options: ['Hanacaraka', 'Lontara', 'Pallawa', 'Kawi'],
    answer: 1,
    explain: "Aksara Lontara dipakai menulis lontara', yaitu naskah silsilah, sejarah, dan hukum adat Bugis–Makassar."
  }
];

export const TOTAL_EXHIBITS = ITEM_ORDER.filter((id) => ITEMS[id].group !== 'kunci').length + 1;
export const EXHIBIT_IDS = [...ITEM_ORDER.filter((id) => ITEMS[id].group !== 'kunci'), CLOTH.id];
