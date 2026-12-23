// Public fields from Supabase clubs, verified for the eight listed records.
// Refresh changed fields from the same record before rebuilding these landing pages.
export const clubPages = [
  {
    "id": "d78ff3b2-f6da-4f14-bb61-2af82b7442d9",
    "name": "Red Fitness Bogor",
    "city": "Kota Bogor",
    "address": "Super Indo Pajajaran, Jl. Raya Pajajaran No.7a, RT.04/RW.11, Baranangsiang, Kec. Bogor Timur, Kota Bogor, Jawa Barat 16143",
    "image_url": "https://tfsofdkjiqlmikgswffh.supabase.co/storage/v1/object/public/fitness-assets/clubs/1790162149047-kelyoouq959.jpg",
    "slug": "bogor",
    "contactKey": "bogor"
  },
  {
    "id": "489b914e-6fae-476d-bc9f-f7ba28ebdea1",
    "name": "Red Fitness Cileungsi",
    "city": "Kabupaten Bogor",
    "address": "Metropolitan Mall Cileungsi, Jl. Kota Taman Metropolitan, Cileungsi Kidul, Kec. Cileungsi, Kabupaten Bogor, Jawa Barat 16820",
    "image_url": "https://tfsofdkjiqlmikgswffh.supabase.co/storage/v1/object/public/fitness-assets/clubs/1790162332489-xgx6duans1h.jpg",
    "slug": "cileungsi",
    "contactKey": "cileungsi"
  },
  {
    "id": "b6017e76-962e-4662-9faf-b4db0272eb6f",
    "name": "Red Fitness Citra 8",
    "city": "Jakarta Barat",
    "address": "Citra Garden 8, Area Aerobliss, Pegadungan, Kec. Kalideres, DKI Jakarta 11830",
    "image_url": "https://tfsofdkjiqlmikgswffh.supabase.co/storage/v1/object/public/fitness-assets/clubs/1790161765684-dcolsvyrgqr.jpg",
    "slug": "citra-8",
    "contactKey": "citra_8_jkt"
  },
  {
    "id": "85e01ef6-2320-4336-b590-9641398db763",
    "name": "Red Fitness Graha Raya Bintaro",
    "city": "Tangerang Selatan",
    "address": "Transmart Graha Raya, Jl. Boulevard Graha Raya, Paku Jaya, Kec. Serpong Utara, Kota Tangerang Selatan, Banten 15324",
    "image_url": "https://tfsofdkjiqlmikgswffh.supabase.co/storage/v1/object/public/fitness-assets/clubs/1790227343390-6m7dyf4aywu.jpg",
    "slug": "graha-raya-bintaro",
    "contactKey": "graha_raya_bintaro"
  },
  {
    "id": "3e944fc7-a20c-4168-b211-4c0a1984fe5e",
    "name": "Red Fitness Green Pramuka",
    "city": "Jakarta Pusat",
    "address": "Green Pramuka Square Mall, Jl. Rw. Jaya No.49, Rawasari, Kec. Cempaka Putih, Kota Jakarta Pusat, DKI Jakarta 10570",
    "image_url": "https://tfsofdkjiqlmikgswffh.supabase.co/storage/v1/object/public/fitness-assets/clubs/1790235701133-jjgiqubcwu.jpg",
    "slug": "green-pramuka",
    "contactKey": "green_pramuka_square"
  },
  {
    "id": "fbb61061-e8b5-47ff-858e-c0d8625e1f0f",
    "name": "Red Fitness Kramat Jati",
    "city": "Jakarta Timur",
    "address": "Lippo Plaza Kramat Jati, Jl. Raya Jakarta-Bogor Km 19, RT.14/RW.6, Kramat Jati, Kec. Kramat Jati, Kota Jakarta Timur, DKI Jakarta 13510",
    "image_url": "https://tfsofdkjiqlmikgswffh.supabase.co/storage/v1/object/public/fitness-assets/clubs/1790162159860-bgsphphc4xt.jpg",
    "slug": "kramat-jati",
    "contactKey": "kramat_jati"
  },
  {
    "id": "b9cac0d7-f09a-451e-a961-e384588fce24",
    "name": "Red Fitness Taman Palem",
    "city": "Jakarta Barat",
    "address": "Superindo Building, Jl. Permata Taman Palem, Pegadungan, Kec. Kalideres, Kota Jakarta Barat, DKI Jakarta 11830",
    "image_url": "https://tfsofdkjiqlmikgswffh.supabase.co/storage/v1/object/public/fitness-assets/clubs/1790162722316-ik30810ec7r.jpg",
    "slug": "taman-palem",
    "contactKey": "taman_palem"
  },
  {
    "id": "07c0aefa-f296-49ef-a1ac-1866a7aae989",
    "name": "Red Fitness Tambun",
    "city": "Kabupaten Bekasi",
    "address": "Metland Tambun, Jl. Sultan Hasanudin, Lantai 2 Blk. A, Tambun, Kec. Tambun Selatan, Kabupaten Bekasi, Jawa Barat 17510",
    "image_url": "https://tfsofdkjiqlmikgswffh.supabase.co/storage/v1/object/public/fitness-assets/clubs/1790161755115-6owcp7vbk3y.jpg",
    "slug": "tambun",
    "contactKey": "tambun"
  }
];

/** @param {(typeof clubPages)[number]} club */
export const clubPath = club => '/clubs/' + club.slug;

/** @param {string} path */
export const getClubPage = path => clubPages.find(club => clubPath(club) === path);

/** @param {string} id */
export const getClubPageById = id => clubPages.find(club => club.id === id);

/** @param {{ name: string, address: string }} club */
export const clubMapUrl = club => 'https://www.google.com/maps/search/?' + new URLSearchParams({ api: '1', query: club.name + ', ' + club.address });

