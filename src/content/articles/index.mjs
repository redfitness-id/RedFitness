// @ts-check
import publishedSnapshot from './published-snapshot.mjs';

export const rubrics = {
  membership: 'Gym & Membership',
  location: 'Gym Near You',
  training: 'Personal Training',
  pilates: 'Pilates & Studio',
  classes: 'Classes & Programs',
  goals: 'Fitness Goals & Workouts',
  recovery: 'Wellness & Recovery',
  lifestyle: 'Lifestyle & Fitness Trends',
};


export const rubricSlugs = {
  membership: 'gym-membership',
  location: 'gym-near-you',
  training: 'personal-training',
  pilates: 'pilates-studio',
  classes: 'classes-programs',
  goals: 'fitness-goals-workouts',
  recovery: 'wellness-recovery',
  lifestyle: 'lifestyle-fitness-trends',
};

/** @param {keyof typeof rubrics} rubric */
export const rubricPath = rubric => `/articles?rubric=${rubricSlugs[rubric]}`;

/**
 * @typedef {{
 *   articleId: string,
 *   rubricSlug: string,
 *   keywordSlug: string,
 *   rubric: keyof typeof rubrics,
 *   title: string,
 *   seoTitle?: string,
 *   metaDescription?: string,
 *   imageAlt?: string,
 *   imageCaption?: string,
 *   authorId: string,
 *   topicCluster: string,
 *   primaryKeyword: string,
 *   secondaryKeywords: string[],
 *   searchIntent: 'compare' | 'prepare' | 'plan',
 *   pillarPage: '/membership' | '/clubs' | '/personal-training' | '/pilates-performer',
 *   relatedArticleIds?: string[],
 *   internalLinkTargets: string[],
 *   datePublished?: string,
 *   dateModified?: string,
 *   reviewedByAuthorId?: string,
 *   directAnswer: string,
 *   description: string,
 *   image: string,
 *   body: string
 * }} Article
 */

/** @type {Article[]} */
const repositoryArticles = [
  {
    articleId: 'a0001',
    rubricSlug: 'gym-membership',
    keywordSlug: 'pertanyaan-sebelum-daftar-membership-gym',
    rubric: 'membership',
    title: '7 Pertanyaan Sebelum Daftar Membership Gym',
    primaryKeyword: 'pertanyaan sebelum daftar membership gym',
    description: 'Bandingkan pilihan membership gym dari akses cabang, biaya awal, dan aturan kelas hingga cara mengubah keanggotaan.',
    image: '/assets/background/member.webp',
    authorId: 'red-fitness',
    datePublished: '2026-12-10',
    topicCluster: 'membership',
    secondaryKeywords: ['cek ketentuan membership gym', 'biaya awal dan akses cabang'],
    searchIntent: 'compare',
    pillarPage: '/membership',
    internalLinkTargets: ['/articles/a0005'],
    relatedArticleIds: ['a0002', 'a0008'],
    directAnswer: 'Sebelum mendaftar membership gym, minta rincian tertulis tentang cabang yang bisa diakses, biaya awal dan berkala, masa berlaku, akses kelas, serta aturan perubahan atau pembatalan. Bandingkan ketentuannya dengan dua jadwal latihan yang realistis.',
    body: `
## Mulai dari dua jadwal kunjungan yang realistis

Bayangkan dua hari biasa dalam seminggu. Tentukan kapan Anda bisa datang, dari mana Anda berangkat, dan aktivitas apa yang ingin Anda lakukan. Bila rencananya latihan sebelum kerja pada Selasa dan ikut kelas pada Sabtu, gunakan dua skenario itu saat bertanya ke klub. Jawaban yang menyebut hari, cabang, dan kegiatan akan lebih mudah dibandingkan daripada daftar manfaat yang panjang.

## Bawa tujuh pertanyaan ini saat menghubungi klub

1. **Cabang mana yang bisa saya gunakan?** Sebutkan cabang utama dan cabang cadangan. Mintalah ketentuan akses untuk pilihan yang sedang Anda pertimbangkan.
2. **Apa saja komponen pembayaran awal dan berikutnya?** Minta rincian tertulis, termasuk kapan tagihan berikutnya jatuh tempo dan apakah ada biaya tambahan untuk aktivitas yang Anda inginkan.
3. **Bagaimana masa berlaku dan perpanjangannya?** Catat tanggal mulai, masa komitmen, dan langkah yang perlu diambil jika ingin berhenti atau mengubah pilihan.
4. **Apakah kelas yang saya incar termasuk dalam pilihan tersebut?** Sebutkan nama kelas dan cabangnya. Tanyakan apakah perlu reservasi dan bagaimana jika kelas penuh.
5. **Bagaimana jika jadwal saya berubah?** Tanyakan ketentuan jeda, perubahan cabang, atau pembatalan serta tenggat pengajuannya.
6. **Kapan waktu terbaik untuk melihat klub?** Minta waktu kunjungan yang mendekati jam latihan Anda. Perjalanan dan suasana pada jam tersebut akan membantu menilai apakah rutinitasnya masuk akal.
7. **Siapa yang bisa menjawab pertanyaan setelah saya bergabung?** Simpan kanal resmi klub untuk menanyakan akses, jadwal, atau perubahan keanggotaan.

## Apakah akses cabang atau kelas otomatis termasuk?

Cek ketentuan paket yang Anda pilih dengan menyebutkan cabang dan kelas yang ingin digunakan. Simpan jawaban tertulis dari klub agar Anda bisa membandingkan penawaran yang berbeda.

## Bandingkan pilihan dalam satu catatan

Buat satu baris untuk setiap opsi dengan kolom cabang, jam kunjungan, aktivitas utama, total awal, biaya berikutnya, dan aturan perubahan. Biarkan kolom yang belum jelas kosong dan tanyakan kembali. Jika kelas menjadi penentu, gunakan [panduan membaca jadwal kelas](/articles/a0005) untuk menyiapkan pertanyaan yang lebih spesifik.

Saat bertanya ke RED FITNESS, sebutkan cabang dan dua jadwal kunjungan Anda terlebih dahulu. Misalnya, “Saya berencana latihan Selasa sepulang kerja dan Sabtu pagi. Pilihan membership apa yang mendukung jadwal ini, dan boleh minta rincian ketentuannya?” Simpan jawabannya agar keputusan bisa ditinjau kembali sebelum mendaftar.
`,
  },
  {
    articleId: 'a0002',
    rubricSlug: 'gym-near-you',
    keywordSlug: 'cara-memilih-gym-dekat-rumah-atau-kantor',
    rubric: 'location',
    title: 'Gym Dekat Rumah atau Kantor? Cara Membandingkan Lokasinya',
    primaryKeyword: 'pilih gym dekat rumah atau kantor',
    description: 'Uji rute pada jam latihan, bandingkan hambatan perjalanan, dan pilih cabang gym yang bisa Anda kunjungi secara rutin.',
    image: '/assets/background/home/9.webp',
    authorId: 'red-fitness',
    datePublished: '2026-12-10',
    topicCluster: 'location',
    secondaryKeywords: ['bandingkan lokasi gym', 'cek rute gym pada jam latihan'],
    searchIntent: 'compare',
    pillarPage: '/clubs',
    internalLinkTargets: ['/articles/a0008'],
    directAnswer: 'Pilih lokasi yang bisa Anda datangi pada hari biasa dan pada hari ketika jadwal berubah. Bandingkan perjalanan dari pintu ke pintu pada jam latihan, lalu cek alamat serta layanan yang ingin Anda tanyakan pada cabang tersebut.',
    body: `
## Ukur perjalanan dari pintu ke pintu

Buka peta pada jam ketika Anda benar-benar berencana berangkat. Untuk gym dekat kantor, hitung waktu dari meja kerja sampai pintu klub, lalu perjalanan pulang setelah latihan. Untuk gym dekat rumah, ukur dari pintu rumah dan catat berapa banyak waktu yang perlu disisihkan sebelum agenda berikutnya. Jika naik angkutan umum, masukkan waktu jalan kaki dan menunggu. Jika berkendara, masukkan waktu untuk tiba di pintu klub setelah kendaraan ditinggalkan.

## Coba dua hari dengan pola berbeda

Gunakan satu hari kerja biasa dan satu hari ketika agenda berubah, misalnya rapat yang sering molor atau hari bekerja dari rumah. Catat rute yang masih bisa dipakai saat jadwal bergeser. Gym dekat kantor mungkin lebih cocok bila latihan menyatu dengan perjalanan pulang. Gym dekat rumah mungkin lebih praktis bila Anda banyak bekerja dari rumah atau hanya punya waktu pada akhir pekan.

Setelah itu, tulis batas waktu yang Anda anggap wajar untuk seluruh kunjungan: berangkat, latihan, dan pulang. Jika rencana hanya berhasil saat perjalanan lancar, buat opsi kedua sebelum memutuskan. [Panduan rutinitas gym untuk pekerja kantoran](/articles/a0008) memberi contoh cara menempatkan jadwal cadangan.

## Mulai dari alamat resmi, lalu periksa kecocokan cabangnya

Direktori RED FITNESS mencantumkan cabang di Jakarta, Bogor, Bekasi, dan Tangerang Selatan. Gunakan alamat lengkap karena nama kecamatan dan nama area bisa berbeda dari sebutan sehari-hari. Contohnya, entri Cileungsi berada di Kabupaten Bogor, Tambun berada di Kabupaten Bekasi, dan Graha Raya Bintaro berada di Tangerang Selatan. Buka tautan peta dari kartu cabang yang relevan dan uji rutenya pada jam latihan Anda.

## Buat keputusan dengan tiga catatan

Untuk setiap cabang, tulis waktu perjalanan yang paling sering terjadi, satu hambatan utama, dan kapan Anda akan datang jika jadwal utama batal. Pilih cabang yang punya jadwal cadangan masuk akal. Saat menghubungi klub, sebutkan nama cabang, jam rencana kunjungan, dan layanan yang ingin Anda tanyakan agar tim dapat memberi jawaban sesuai lokasi.
`,
  },
  {
    articleId: 'a0003',
    rubricSlug: 'personal-training',
    keywordSlug: 'persiapan-sesi-pertama-personal-trainer',
    rubric: 'training',
    title: 'Apa yang Perlu Disiapkan untuk Sesi Pertama dengan Personal Trainer?',
    primaryKeyword: 'persiapan sesi pertama personal trainer',
    description: 'Siapkan tujuan, riwayat latihan, dan pertanyaan untuk sesi pertama dengan personal trainer agar Anda bisa menilai kecocokan program.',
    image: '/assets/background/TRAINER/16.webp',
    authorId: 'red-fitness',
    datePublished: '2026-12-10',
    topicCluster: 'coaching',
    secondaryKeywords: ['apa yang ditanyakan ke personal trainer', 'tujuan asesmen personal training'],
    searchIntent: 'prepare',
    pillarPage: '/personal-training',
    internalLinkTargets: ['/articles/a0006'],
    relatedArticleIds: ['a0007'],
    directAnswer: 'Siapkan satu tujuan yang bisa diamati, ringkasan pengalaman latihan, jadwal yang benar-benar tersedia, dan pertanyaan tentang asesmen. Sampaikan batasan gerak yang relevan kepada trainer sebelum sesi dimulai.',
    body: `
## Tulis tujuan yang bisa dibicarakan dalam satu menit

Ubah target yang umum menjadi hal yang dapat diamati. Misalnya, “Saya ingin bisa datang dua kali seminggu dan memahami cara mencatat latihan saya.” Tambahkan alasan, waktu yang tersedia, dan kendala terbesar. Catatan ini membantu Anda dan trainer menyepakati ukuran kemajuan yang bisa dibicarakan kembali. Jika Anda memiliki batasan gerak atau arahan dari tenaga kesehatan, sampaikan batasannya sebelum latihan dimulai.

## Bawa ringkasan pengalaman yang singkat

Tuliskan kegiatan yang sudah pernah Anda lakukan, kapan terakhir melakukannya, serta gerakan yang terasa nyaman atau membingungkan. Kalau belum pernah berlatih di gym, jelaskan kegiatan rutin Anda dan gerakan yang ingin dipelajari. Sertakan berapa kali Anda bisa berlatih sendiri di antara sesi. Untuk menyusun gambaran jadwal awal, lihat [rencana minggu pertama untuk pemula](/articles/a0006).

## Tanyakan bagaimana sesi dan evaluasinya berjalan

Halaman Personal Training RED FITNESS menjelaskan asesmen dan pelatihan yang disesuaikan dengan tujuan. Sebelum membuat janji, tanyakan pada klub pilihan apa yang perlu dibawa, bagaimana asesmen pertama dijalankan, dan apakah ada bagian sesi yang perlu Anda persiapkan. Pertanyaan lain yang bisa membantu menilai kecocokan:

- Bagaimana Anda memilih latihan awal berdasarkan pengalaman saya?
- Apa yang perlu saya catat setelah latihan sendiri?
- Jika saya hanya punya dua jadwal dalam seminggu, bagaimana program akan disesuaikan?
- Kapan kita akan membahas kembali target dan cara menilai kemajuan?
- Bagaimana mengatur ulang sesi jika jadwal berubah?

## Pulang dengan rencana yang bisa diulang

Sebelum selesai, ulangi kesepakatan dengan bahasa Anda sendiri: kapan berlatih berikutnya, hal mana yang boleh dicoba sendiri, dan kapan perlu bertanya. Catat satu petunjuk gerakan yang paling berguna. Jika rencana belum terasa jelas, minta trainer merangkum langkah berikutnya. Saat bertanya ke RED FITNESS, sertakan nama cabang, dua pilihan waktu, dan satu tujuan yang ingin dibahas pada sesi pertama.
`,
  },
  {
    articleId: 'a0004',
    rubricSlug: 'pilates-studio',
    keywordSlug: 'persiapan-reformer-pilates-pertama',
    rubric: 'pilates',
    title: 'Pertama Kali Reformer Pilates? Ini yang Perlu Anda Tanyakan ke Studio',
    primaryKeyword: 'persiapan reformer pilates pertama',
    description: 'Siapkan pertanyaan tentang format, perlengkapan, dan jadwal sebelum mencoba sesi Reformer Pilates pertama.',
    image: '/assets/background/1.webp',
    authorId: 'red-fitness',
    datePublished: '2026-12-10',
    topicCluster: 'pilates',
    secondaryKeywords: ['pertanyaan studio sebelum reformer pilates', 'apa yang dibawa saat reformer pilates'],
    searchIntent: 'prepare',
    pillarPage: '/pilates-performer',
    internalLinkTargets: ['/articles/a0002'],
    relatedArticleIds: ['a0007', 'a0003'],
    directAnswer: 'Saat menghubungi studio, sampaikan bahwa ini sesi pertama Anda. Tanyakan format yang tersedia, cara reservasi, jam tiba, dan aturan perlengkapan. Minta instruktur menjelaskan cara naik, turun, dan menggunakan Reformer sebelum sesi dimulai.',
    body: `
## Kenali alat dan format sesi

Reformer menggunakan platform yang bergerak serta pegas untuk mengatur tahanan. Pada kunjungan pertama, beri tahu instruktur bahwa Anda baru mengenal alat tersebut dan minta penjelasan tentang cara naik, turun, serta kapan harus menunggu instruksi sebelum mengubah pengaturan. Tanyakan format yang tersedia dan bagaimana studio menangani peserta yang baru mulai. Bila punya batasan gerak atau arahan dari tenaga kesehatan, sampaikan sebelum sesi agar instruktur bisa menjelaskan pilihan yang tersedia.

## Hubungi studio sebelum menyiapkan perlengkapan

Aturan bisa berbeda menurut studio dan sesi. Daripada membeli perlengkapan terlebih dahulu, tanyakan kebutuhan kaus kaki, pakaian yang disarankan, dan barang yang bisa dibawa masuk. Pastikan kapan harus tiba untuk pengarahan, cara reservasi, serta ketentuan bila terlambat atau perlu mengubah jadwal. Jika suatu waktu cocok untuk Anda, minta konfirmasi cabang dan jam yang tertulis agar mudah dicocokkan dengan rute.

Untuk menanyakan Pilates Performer di RED FITNESS, kanal klub tersedia untuk Citra 8, Green Pramuka, Cileungsi, dan Graha Raya Bintaro. Tanyakan sesi, format, dan jadwal yang tersedia langsung ke cabang pilihan. Gunakan [panduan membandingkan lokasi gym](/articles/a0002) jika dua cabang masih sama-sama masuk akal dari sisi perjalanan.

## Selama sesi, gunakan bahasa yang spesifik

Jika petunjuk terasa terlalu cepat, minta instruktur mengulang satu langkah. Anda bisa bertanya, “Kapan saya perlu berhenti supaya posisi alat bisa diperiksa?” atau “Bisakah saya melihat contoh gerakan sekali lagi?” Hindari mengubah pegas tanpa petunjuk. Setelah sesi, catat petunjuk yang membantu, waktu perjalanan, dan pertanyaan yang belum terjawab.

## Pertanyaan tentang sesi pertama

### Apakah panduan Pilates pemula sama dengan sesi Reformer?

[NHS menjelaskan Pilates pemula lewat panduan latihan yang bisa dilakukan dengan matras](https://www.nhs.uk/live-well/exercise/pilates-and-yoga/pilates-for-beginners/). Untuk sesi Reformer, pastikan studio menyediakan pengarahan tentang alat dan format yang sesuai dengan tingkat pengalaman Anda.

### Apakah perlu membawa kaus kaki khusus?

Tanyakan langsung ke cabang saat memesan sesi karena persyaratan perlengkapan ditentukan oleh studio.

## Contoh pesan untuk kunjungan pertama

“Halo, saya baru pertama kali ingin mencoba Reformer Pilates. Apakah ada sesi yang sesuai di cabang ini? Saya bisa datang pada dua waktu berikut. Mohon info cara reservasi, perlengkapan, dan jam tiba yang disarankan.” Tambahkan preferensi bila Anda ingin bertanya tentang sesi individu atau kelompok. Jawaban dari klub akan membantu Anda menentukan satu sesi yang cocok untuk dicoba.
`,
  },
  {
    articleId: 'a0005',
    rubricSlug: 'classes-programs',
    keywordSlug: 'cara-baca-jadwal-kelas-gym',
    rubric: 'classes',
    title: 'Cara Membaca Jadwal Kelas Gym Sebelum Ikut Kelas Pertama',
    primaryKeyword: 'cara membaca jadwal kelas gym',
    description: 'Gunakan jadwal kelas gym untuk memilih cabang, jam, dan pilihan cadangan, lalu cek cara reservasi sebelum berangkat.',
    image: '/assets/background/CLASSES/21.webp',
    authorId: 'red-fitness',
    datePublished: '2026-12-10',
    topicCluster: 'classes',
    secondaryKeywords: ['cara memilih kelas gym pertama', 'cek jadwal kelas per cabang'],
    searchIntent: 'prepare',
    pillarPage: '/clubs',
    internalLinkTargets: ['/timetable', '/articles/a0001'],
    relatedArticleIds: ['a0006'],
    directAnswer: 'Mulai dari cabang dan hari yang bisa Anda datangi, lalu catat jam, format kelas, dan satu jadwal cadangan. Konfirmasikan reservasi, perlengkapan, dan aturan kedatangan ke klub sebelum berangkat.',
    body: `
## Baca jadwal berdasarkan cabang dan hari

Mulailah dari cabang yang dapat Anda datangi secara rutin, lalu pilih hari dan jam. Nama kelas saja belum cukup untuk merencanakan kunjungan. Catat nama, jam mulai, cabang, dan kapan Anda harus berangkat. Jika jadwal menampilkan durasi atau instruktur, simpan juga informasi itu; ketersediaannya bisa berubah. [Timetable RED FITNESS](/timetable) memungkinkan Anda melihat jadwal berdasarkan klub dan hari.

## Cocokkan nama kelas dengan pengalaman yang Anda cari

Gunakan deskripsi kelas atau tanyakan langsung pada klub tentang bentuk sesi. Sebutkan apa yang Anda cari, misalnya kelas dengan instruksi gerak bertahap atau sesi yang cocok dengan waktu istirahat kerja Anda. Jika nama kelas belum familier, tanyakan contoh aktivitas selama sesi, apa yang harus disiapkan, dan cara memberi tahu instruktur bahwa ini kunjungan pertama. Cek cara reservasi dan ketentuan akses pada membership yang Anda pertimbangkan.

## Simpan pilihan cadangan sebelum berangkat

Untuk kelas utama, beri ruang waktu antara tiba di klub dan mulai sesi. Untuk cadangan, pilih jam lain di cabang yang sama atau satu hari lain yang memang masih kosong. Hindari mengandalkan jadwal dari tangkapan layar lama. Cek kembali jadwal pada hari keberangkatan dan tanyakan apa yang biasanya dilakukan jika kuota penuh atau ada perubahan instruktur.

Contoh catatan yang bisa Anda salin:

- **Pilihan utama:** Kamis sepulang kerja, satu kelas di cabang yang paling mudah dijangkau.
- **Cadangan:** Sabtu pagi di cabang yang sama.
- **Perlu dikonfirmasi:** cara reservasi, batas waktu tiba, perlengkapan, dan akses kelas.

## Catat apa yang memengaruhi keputusan bergabung

Sesudah kunjungan, tulis apakah waktunya pas, apakah instruksi mudah diikuti, dan apakah Anda bisa mengulang jadwal itu pekan depan. Jika kelas akan menjadi bagian utama rutinitas, bawa catatan itu saat membandingkan [ketentuan membership yang perlu ditanyakan](/articles/a0001). Jika Anda belum menemukan kelas atau jam yang cocok, buka Club Finder dan tanyakan langsung kepada klub tentang jadwal terbaru.
`,
  },
  {
    articleId: 'a0006',
    rubricSlug: 'fitness-goals-workouts',
    keywordSlug: 'rencana-gym-minggu-pertama-untuk-pemula',
    rubric: 'goals',
    title: 'Rencana Gym Minggu Pertama untuk Pemula',
    primaryKeyword: 'rencana gym minggu pertama untuk pemula',
    description: 'Susun kunjungan gym pertama dengan target sederhana, catatan latihan, dan cara memilih langkah berikutnya.',
    image: '/assets/images/asian-athletic-man-with-rope-doing-exercise-in-fitness-gym-free-photo.webp',
    authorId: 'red-fitness',
    datePublished: '2026-12-10',
    topicCluster: 'coaching',
    secondaryKeywords: ['kunjungan gym pertama', 'target latihan pemula'],
    searchIntent: 'plan',
    pillarPage: '/personal-training',
    internalLinkTargets: ['/articles/a0003'],
    directAnswer: 'Untuk minggu pertama, jadwalkan kunjungan yang realistis, pelajari alur klub, dan catat satu aktivitas yang bisa Anda ulangi. Bila belum mengenal peralatan, minta petunjuk sebelum menggunakannya.',
    body: `
## Tentukan apa yang ingin Anda pelajari

Tulis tujuan untuk minggu pertama dalam bentuk tindakan, misalnya mengenal alur kunjungan, mengetahui cara meminta bantuan, dan mencatat latihan yang Anda pahami. Tetapkan dua waktu yang realistis, dengan satu waktu cadangan. Sisakan waktu untuk menemukan area yang akan Anda gunakan dan bertanya sebelum mulai. Anda bisa menyesuaikan jumlah kunjungan dengan jadwal dan pengalaman sendiri. Untuk melihat bagaimana latihan aerobik dan penguatan otot dibahas secara umum, lihat [panduan aktivitas fisik untuk orang dewasa dari CDC](https://www.cdc.gov/physical-activity-basics/guidelines/adults.html).

## Kunjungan pertama: kenali alur dan catat instruksi

Tanyakan kepada staf area mana yang bisa digunakan dan apa yang harus dilakukan jika tidak tahu cara memakai suatu alat. Pilih aktivitas yang sudah familier sambil mempelajari alur klub. Bila ingin mencoba gerakan atau peralatan baru, minta petunjuk sebelum menggunakannya. Catat nama gerakan atau alat, durasi aktivitas, dan satu instruksi yang dapat Anda ulangi pada kunjungan berikutnya.

## Kunjungan berikutnya: ulangi sesuatu yang sudah dipahami

Buka catatan sebelum berangkat. Pilih satu atau dua bagian dari kunjungan pertama yang ingin diulang; misalnya, waktu kedatangan yang berhasil atau gerakan yang petunjuknya sudah jelas. Tanyakan kembali jika masih ragu. Setelah kunjungan, bandingkan apa yang terasa lebih mudah direncanakan dan apa yang masih menghambat. Pertanyaan yang spesifik, seperti cara menyesuaikan alat tertentu, lebih mudah dibahas daripada sekadar meminta “program pemula”.

## Tinjau jadwal sebelum menyusun minggu kedua

Gunakan tiga kolom: **bisa saya ulangi**, **perlu saya tanyakan**, dan **jadwal berikutnya**. Isi dengan satu hal per kolom. Jika Anda ingin bantuan menyusun rutinitas, bawa catatan itu ke percakapan dengan trainer. [Panduan sesi pertama personal trainer](/articles/a0003) membantu Anda memilih pertanyaan tentang asesmen dan waktu latihan.

Contoh tujuan yang bisa Anda sampaikan ke RED FITNESS: “Saya bisa datang dua kali seminggu setelah kerja dan ingin belajar menggunakan peralatan dengan instruksi yang jelas. Bagaimana asesmen awal dan sesi yang bisa saya tanyakan di cabang pilihan?” Beri tahu klub tentang pengalaman, waktu yang tersedia, dan perubahan jadwal yang paling sering terjadi.
`,
  },
  {
    articleId: 'a0007',
    rubricSlug: 'wellness-recovery',
    keywordSlug: 'catatan-latihan-dan-hari-istirahat',
    rubric: 'recovery',
    title: 'Cara Mencatat Latihan dan Menjadwalkan Hari Istirahat',
    primaryKeyword: 'cara mengatur jadwal istirahat latihan gym',
    description: 'Buat catatan latihan yang mudah ditinjau, sisakan waktu istirahat, dan siapkan pertanyaan tentang jadwal untuk personal trainer.',
    image: '/assets/background/TRAINER/17.webp',
    authorId: 'red-fitness',
    datePublished: '2026-12-10',
    topicCluster: 'coaching',
    secondaryKeywords: ['cara mencatat sesi latihan', 'hari cadangan latihan gym'],
    searchIntent: 'plan',
    pillarPage: '/personal-training',
    internalLinkTargets: ['/articles/a0006'],
    directAnswer: 'Catat tanggal, aktivitas, durasi, dan apa yang terasa mudah atau sulit diulang. Sisakan hari istirahat dan satu waktu cadangan di kalender, lalu gunakan catatan beberapa sesi untuk meninjau rencana Anda.',
    body: `
## Gunakan catatan yang bisa diisi dalam satu menit

Catat tanggal, aktivitas, durasi atau jumlah yang Anda ingat, dan bagaimana sesi terasa bagi Anda. Tambahkan satu hal yang mungkin memengaruhi rencana berikutnya, seperti perjalanan, jam kerja yang berubah, atau agenda keluarga. Contohnya: “Rabu sore, datang terlambat karena rapat, menyelesaikan sesi lebih singkat, ingin mencoba berangkat lebih awal pekan depan.” Gunakan format yang sama tiap kali agar mudah dibaca kembali.

## Tempatkan hari istirahat bersama agenda lain

Saat membuka kalender, tandai hari yang tersedia untuk latihan dan hari yang ingin dibiarkan kosong. Jika ada perjalanan atau jadwal kerja panjang, catat itu sebelum memilih jam latihan. Saat jadwal bergeser, pindahkan sesi ke satu waktu cadangan yang sudah dipilih. Biarkan agenda kembali teratur sebelum menambah sesi lain. Untuk contoh susunan awal, lihat [rencana gym minggu pertama](/articles/a0006).

## Tinjau pola, bukan satu kunjungan

Setelah beberapa sesi, baca catatan dan cari hambatan yang berulang. Jika jadwal sore tiga kali berbenturan dengan rapat, coba jam lain yang bisa dipertahankan. Jika setelah latihan Anda sulit mengingat apa yang dikerjakan, kurangi jumlah kolom catatan dan pakai nama gerakan yang bisa dikenali lagi. Simpan satu pertanyaan yang masih terbuka, seperti cara berpindah jadwal tanpa mengubah terlalu banyak bagian program.

## Bawa catatan saat berdiskusi dengan trainer

Bagikan waktu yang benar-benar Anda miliki, sesi yang terlewat, dan bagian rencana yang ingin dipertahankan. Tanyakan bagaimana trainer akan menata jadwal latihan dan hari istirahat berdasarkan catatan tersebut. Kalau ada batasan aktivitas dari tenaga kesehatan, sampaikan batasan yang sudah diberikan. Persiapkan dua opsi jadwal agar percakapan bisa menghasilkan langkah yang dapat Anda jalankan.

Saat menghubungi tim Personal Training RED FITNESS, Anda bisa bertanya tentang sesi awal dengan menyertakan contoh kalender dan ringkasan latihan. Catatan sederhana sudah cukup untuk memulai percakapan tentang jadwal yang realistis.
`,
  },
  {
    articleId: 'a0008',
    rubricSlug: 'lifestyle-fitness-trends',
    keywordSlug: 'rutinitas-gym-untuk-pekerja-kantoran',
    rubric: 'lifestyle',
    title: 'Cara Menjaga Rutinitas Gym Saat Jadwal Kerja Berubah',
    primaryKeyword: 'rutinitas gym untuk pekerja kantoran',
    description: 'Pasangkan jadwal gym dengan pola kerja, siapkan waktu cadangan, dan uji apakah rencana Anda mudah dijalankan saat pekan sibuk.',
    image: '/assets/background/home/8.webp',
    authorId: 'red-fitness',
    datePublished: '2026-12-10',
    topicCluster: 'membership',
    secondaryKeywords: ['jadwal gym saat kerja hibrida', 'cara tetap rutin ke gym saat sibuk'],
    searchIntent: 'plan',
    pillarPage: '/membership',
    internalLinkTargets: ['/articles/a0002', '/articles/a0001'],
    relatedArticleIds: ['a0006'],
    directAnswer: 'Pasangkan satu kunjungan dengan agenda yang sudah rutin dan simpan satu waktu cadangan. Untuk jadwal hibrida, hitung perjalanan dari kantor dan rumah secara terpisah sebelum memilih cabang atau akses membership.',
    body: `
## Kaitkan kunjungan dengan agenda yang sudah ada

Pilih titik awal yang bisa dikenali dari kalender, misalnya setelah rapat mingguan berakhir atau sesudah mengantar anak pada Sabtu pagi. Sisihkan waktu untuk perjalanan, berganti pakaian, latihan, dan pulang. Jika Anda bekerja dengan pola hibrida, buat satu rencana untuk hari kantor dan satu untuk hari bekerja dari rumah. [Panduan memilih gym dekat rumah atau kantor](/articles/a0002) bisa membantu menghitung perjalanan keduanya.

## Buat aturan pindah jadwal sebelum pekan sibuk

Tentukan satu hari dan jam cadangan. Misalnya, “Jika baru bisa meninggalkan kantor setelah pukul tujuh, saya pindah ke Sabtu pagi.” Simpan waktu cadangan di kalender agar mudah melihat apakah sudah terisi. Jika kedua pilihan batal, jadwalkan kunjungan berikutnya pada saat Anda membuka kalender kembali. Anda dapat mengulang rutinitas yang sudah dikenali tanpa harus menyusun semuanya dari awal setiap pekan.

## Kurangi persiapan pada hari kunjungan

Simpan daftar pendek barang yang biasa dibawa dan periksa pada malam sebelumnya. Tulis di kalender satu fokus latihan atau kelas yang ingin diikuti. Bila kelas memerlukan reservasi, simpan pengingat sesuai waktu yang dikonfirmasi klub. Setelah dua minggu, lihat apa yang paling sering menggagalkan rencana: waktu berangkat, rute, persiapan, atau jam kelas yang berbenturan. Ubah satu hal dalam jadwal berikutnya agar tahu perubahan mana yang membantu.

## Gunakan pola kerja saat bertanya tentang membership

Jika Anda membutuhkan dua pilihan lokasi, sebutkan kedua cabang dan tanyakan aturan akses untuk paket yang sedang dipertimbangkan. Jika Anda mengandalkan kelas pada jam tertentu, sebutkan hari, jam, dan cabangnya. Jangan memakai akses lintas cabang atau jadwal kelas sebagai asumsi saat menghitung rutinitas. [Daftar pertanyaan membership](/articles/a0001) membantu mencatat ketentuan yang masih perlu dikonfirmasi.

Bawa satu contoh pekan kerja normal dan satu pekan sibuk ketika berbicara dengan RED FITNESS. Tim klub dapat memberi informasi tentang pilihan yang perlu Anda bandingkan sebelum menetapkan jadwal.
`,
  },
];

// Runtime clients receive the catalog from the server. Do not ship a bundled
// copy of revisions that an administrator may later withdraw.
export const articles = typeof __EDITORIAL_RUNTIME_CLIENT__ !== 'undefined' && __EDITORIAL_RUNTIME_CLIENT__
  ? [] : publishedSnapshot?.articles ?? repositoryArticles;

// Canonical URL segments are explicit and remain fixed when editorial titles,
// targeting, or rubric assignments change. Update them only in an approved migration.
/** @param {Pick<Article, 'articleId' | 'rubricSlug' | 'keywordSlug'>} article */
export function articlePath({ articleId, rubricSlug, keywordSlug }) {
  return `/articles/${rubricSlug}/${articleId}/${keywordSlug}`;
}

/** @param {string} articleId @param {Article[]} [items] */
export function getArticle(articleId, items = articles) {
  return items.find(article => article.articleId === articleId);
}

/** @param {string} path @param {Article[]} [items] */
export function getArticleByPath(path, items = articles) {
  return items.find(article => articlePath(article) === path);
}

/** @param {string} target @param {Article[]} [items] */
export function resolveArticleLink(target, items = articles) {
  const match = /^\/articles\/(a\d{4,})$/.exec(target);
  if (!match) return target;
  const article = getArticle(match[1], items);
  if (!article) throw new Error(`Unknown article link: ${target}`);
  return articlePath(article);
}

/** @param {Article} article @param {Article[]} [items] */
export function articleMarkdown(article, items = articles) {
  return article.body.trim().replace(/(\]\()(\/articles\/a\d{4,})(\))/g,
    (_match, opening, target, closing) => opening + resolveArticleLink(target, items) + closing);
}
