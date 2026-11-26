// shortcut: only Porta/Pusta have real product photos (old site); everything else shows a
// "foto menyusul" tile (ProductPhoto.vue) until the designer sends product/variant photos.
export const PRODUCTS = [
  {
    slug: 'porta',
    name: 'Porta',
    type: 'Book Pouch',
    descId: 'Kantung buku bermodel amplop pos lawas dengan tali dan kancing (string & washer) sebagai pengencang. Dapat diisi beberapa buku sekaligus (sesuai ukuran yang dipilih). Berfungsi untuk melindungi buku dari goresan dan tekukan, membawa perlengkapan membaca dan menulis sekaligus dalam satu wadah; serta sebagai tambahan kompartemen di dalam tas.',
    bullets: [
      'adjustable, available in 3 sizes (S, M, L)',
      'keeps your book safe from bends and creases while in your bag',
      'keep your notes, stationary, stickers, bookmarks, and other reading & writing essentials neatly in one place',
    ],
    sizes: ['S', 'M', 'L'],
    sizeChart: {
      columns: ['Product Size (up to)', 'Book Fit'],
      rows: ['S', 'M', 'L'].map((size) => ({ size, product: null, bookFit: null })),
    },
    photos: ['/porta-book-pouch.webp'],
    variants: [
      { name: 'Mata', sizes: ['S'], photo: null },
      { name: 'Rama', sizes: ['S', 'M'], photo: null },
    ],
  },
  {
    slug: 'pusta',
    name: 'Pusta',
    type: 'Book Sleeves',
    descId: 'Kantung buku adjustable dengan tambahan slot di sekelilingnya. Berfungsi untuk melindungi sampul dan buku dari debu, goresan, atau tekukan selama membaca; menutupi judul buku ketika dibaca di tempat umum; sekaligus menaruh alat tulis, pembatas buku, stiker, atau perlengkapan lainnya untuk keperluanmu membaca dan menulis.',
    bullets: [
      'adjustable, available in 4 sizes (1, 2, 3, 4)',
      'keeps your book title covered while reading in public',
      'keep your notes, stationary, stickers, bookmarks, and other reading & writing essentials in one place',
    ],
    sizes: ['1', '2', '3', '4'],
    sizeChart: {
      columns: ['Product Size (up to)', 'Book Fit'],
      rows: ['1', '2', '3', '4'].map((size) => ({ size, product: null, bookFit: null })),
    },
    photos: ['/pusta-book-sleeve.webp'],
    variants: [
      { name: 'Mata', sizes: ['1', '4'], photo: null },
      { name: 'Rama', sizes: ['2', '3'], photo: null },
    ],
  },
  {
    slug: 'pikat',
    name: 'Pikat',
    type: 'Book Band',
    descId: 'Karet pengencang buku dengan slot dan varian motif yang berwarna-warni. Berfungsi sebagai pengikat lembaran buku, pembatas buku, serta slotnya dapat digunakan untuk menyelipkan alat tulis, pembatas buku, stiker, atau perlengkapan lainnya untuk keperluanmu membaca dan menulis tanpa repot membawa tempat pensil terpisah.',
    bullets: [], sizes: [], sizeChart: null,
    photos: [],
    variants: [],
  },
  {
    slug: 'tulo',
    name: 'Tulo',
    type: 'Groceries Bag',
    descId: 'Tas lipat yang cocok digunakan untuk berbelanja. Disertai dengan kait, mudah dibawa dan dapat digantung di tas untuk menjadi bag charm saat tidak digunakan.',
    bullets: [], sizes: [], sizeChart: null,
    photos: [],
    variants: [],
  },
  {
    slug: 'olala',
    name: 'Olala',
    type: 'Crochet Bag',
    descId: 'Tas dengan lapisan luar berupa crochet motif jala disertai lapisan dalam dari kain bertekstur sisa konveksi.',
    bullets: ['hand-crocheted exterior', 'lining made of leftover fabric', 'one piece available per color', 'adjustable & detachable strap'],
    sizes: [], sizeChart: null,
    photos: [],
    variants: [
      { name: 'Sea Salt', sizes: [], photo: null },
      { name: 'Peas', sizes: [], photo: null },
      { name: 'Mustard', sizes: [], photo: null },
      { name: 'Coffee', sizes: [], photo: null },
    ],
  },
  {
    slug: 'alita',
    name: 'Alita',
    type: 'Hand Bag',
    descId: 'Tas tangan dengan serutan sebagai pengencang. Terdiri atas dua motif kain yang sama-sama merupakan kain sisa konveksi.',
    bullets: [], sizes: [], sizeChart: null,
    photos: [],
    variants: [],
  },
  {
    slug: 'emmy',
    name: 'Emmy',
    type: 'Embroidered Mirror Charm',
    descId: 'Aksesoris tambahan berupa gantungan tas berbentuk lingkaran dengan satu sisi bercermin, dan satu sisi aplikasi sulaman tangan berbentuk bunga yang cantik.',
    bullets: [], sizes: [], sizeChart: null,
    photos: [],
    variants: [],
  },
]

export const getProduct = (slug) => PRODUCTS.find((product) => product.slug === slug)
