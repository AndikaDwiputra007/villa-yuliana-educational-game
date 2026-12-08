========================================================================
EDUCATIONAL GAME 3D - VILLA YULIANA SOPPENG
========================================================================

Proyek Akhir Mata Kuliah Grafika Komputer berbasis web 3D menggunakan
Three.js (r169), Vite, Custom GLSL Shaders, dan model 3D Blender (.glb).
Game ini menghadirkan rekonstruksi interaktif bangunan cagar budaya
Villa Yuliana (Museum Daerah Latemmamala) beserta kawasan Kota
Watansoppeng, Kabupaten Soppeng, Sulawesi Selatan.

TAUTAN PROYEK — EDUCATIONAL GAME 3D VILLA YULIANA SOPPENG

1. Repositori GitHub (Source Code):
   https://github.com/AndikaDwiputra007/villa-yuliana-educational-game

2. Live Demo Website (Vercel):
   https://project-game-villa-yuliana.vercel.app

PANDUAN INSTALASI & CARA MENJALANKAN
------------------------------------------------------------------------
Cara 1 - Menggunakan Node.js & Vite (Disarankan):
  1. Clone repositori atau ekstrak arsip .zip ini:
       git clone [https://github.com/AndikaDwiputra007/villa-yuliana-educational-game.git](https://github.com/AndikaDwiputra007/villa-yuliana-educational-game.git)
       cd villa-yuliana-educational-game
  2. Install seluruh dependensi proyek:
       npm install
  3. Jalankan server pengembangan lokal:
       npm run dev
  4. Buka browser dan akses alamat:
       http://localhost:5173

Cara 2 - Build Produksi & Preview Lokal:
       npm run build
       npm run preview
  Hasil build produksi siap deploy akan terbentuk di dalam folder dist/.

Cara 3 - Preview Cepat Tanpa npm install (VS Code Live Server):
  1. Buka folder villa-yuliana-educational-game di Visual Studio Code.
  2. Klik kanan file preview_live_server.html lalu pilih
     "Open with Live Server" (memerlukan koneksi internet untuk memuat
     modul Three.js dari CDN).

Opsional - Membuat Audio Voice Over Neural Bahasa Indonesia:
  Di Windows, klik ganda scripts/BUAT_VO_INDONESIA.bat atau jalankan:
       pip install edge-tts
       python scripts/generate_vo_indonesia.py
  Lima file audio (vo_babak_1.mp3 s.d. vo_babak_5.mp3) akan tersimpan
  otomatis di folder public/audio/.


STRUKTUR PROYEK LENGKAP
------------------------------------------------------------------------
villa-yuliana-educational-game/
|-- index.html                       Entry HTML utama (Vite)
|-- preview_live_server.html         Versi preview via VS Code Live Server
|-- package.json                     Konfigurasi proyek & dependensi
|-- vite.config.js                   Konfigurasi bundler Vite
|-- .gitignore                       Filter file untuk GitHub / GitLab
|-- .vercelignore                    Filter upload saat deploy ke Vercel
|-- README.txt                       Panduan instalasi & catatan proyek
|-- public/                          Aset runtime yang dilayani Vite
|   |-- models/villa_yuliana.glb     Model 3D utama Villa Yuliana
|   |-- textures/                    15 tekstur PBR (fabric, lontar, metal, stone, wood)
|   +-- audio/                       Direktori audio backsound & voice over opsional
|-- asset/                           Katalog lengkap aset 3D, tekstur, & shader
|   |-- README.txt                   Indeks rinci seluruh aset
|   |-- models/                      31 file model 3D format .glb siap impor Blender
|   |   |-- bangunan/                Villa, Masjid Agung, Rumah Bugis, Indis, Gazebo, Kolam
|   |   |-- lingkungan/              Pohon Glodokan, Pohon Kalong, Pagar, Lampu, Bangku, Kalong
|   |   |-- properti_museum/         Tangga, Papan Nama, Papan Info, Obor, Vitrin, Buku Kuis, Lemari, Kain
|   |   +-- artefak_misi/            10 artefak budaya & Kunci Villa
|   |-- textures/                    37 file tekstur (pbr/, villa_glb/, prosedural/)
|   +-- shaders/                     8 file source code GLSL (.vert.glsl & .frag.glsl)
|-- scripts/                         Utilitas generator Voice Over Bahasa Indonesia
+-- src/                             Source code utama aplikasi Three.js
    |-- main.js                      Loop utama, inisialisasi scene & binding gameplay
    |-- core/
    |   |-- sceneSetup.js            Konfigurasi Scene, PerspectiveCamera, WebGLRenderer
    |   |-- assetLoader.js           Loader GLB, optimasi material & mergeGeometries batching
    |   |-- villaFallbackBuilder.js  Interior L1 & L2, tangga 18 anak tangga, pagar, pintu & vitrin
    |   |-- watansoppengEnv.js       Kawasan Watansoppeng, Taman Kalong & pepohonan InstancedMesh
    |   |-- lighting.js              Pencahayaan Siang / Malam (Hemisphere, Directional, Bulan)
    |   |-- customShaders.js         4 Custom GLSL Shader (Aura, Sky Dome, Api Obor, Kain Sutra)
    |   |-- pbrAssets.js             Manajer tekstur aset & material
    |   |-- proceduralTextures.js    Generator tekstur kanvas prosedural (ubin, papan, lukisan)
    |   |-- propsBuilder.js          Pembangun 3D artefak misi, vitrin, obor & Buku Kuis
    |   |-- kalongSystem.js          Sistem kawanan kelelawar Kalong siang/malam
    |   |-- streetLampSystem.js      16 Lampu Hias Kota Soppeng + pooling PointLight
    |   |-- renderDistanceManager.js Pengaturan render distance optimal & culling
    |   |-- celebrationSystem.js     Partikel 3D kembang api & efek perayaan misi
    |   |-- cutsceneSystem.js        Cutscene kamera sinematik 5 babak + Voice Over
    |   +-- performanceMonitor.js    Pemantau FPS real-time & Average FPS
    |-- gameplay/
    |   |-- playerController.js      Kontrol First-Person (WASD), OrbitControls & elevasi tangga
    |   |-- mobileControls.js        Joystick virtual & sentuh untuk perangkat HP
    |   |-- interactionSystem.js     Raycasting interaksi & line-of-sight dinding
    |   +-- questManager.js          Manajemen Main Quest, 3 Side Quests & sistem skor
    |-- data/
    |   +-- culturalData.js          Konten sejarah Soppeng, data 10 artefak & bank soal kuis
    |-- ui/
    |   |-- hudManager.js            HUD misi, inventaris, FPS/Avg FPS, modal edukasi & Buku Kuis
    |   |-- minimap.js               Minimap 2D kawasan Watansoppeng & penanda item/lantai
    |   +-- styles.css               Tampilan antarmuka responsif (Desktop & Mobile)
    +-- audio/
        +-- audioManager.js          Synthesizer musik tradisi Bugis, SFX & Voice Over


RINGKASAN CUSTOM GLSL SHADERS
------------------------------------------------------------------------
Tersedia secara runtime di src/core/customShaders.js dan sebagai file
GLSL terpisah di folder asset/shaders/:
  1. Artifact Aura Shader (artifact_aura.vert.glsl / .frag.glsl)
     Efek Fresnel rim glow dan denyut halus pada artefak.
  2. Dynamic Sky Dome Shader (sky_dome.vert.glsl / .frag.glsl)
     Gradien kubah langit yang berubah mulus antara mode Siang dan Malam.
  3. Torch Flame Shader (torch_flame.vert.glsl / .frag.glsl)
     Animasi nyala api obor berbasis procedural value noise 2-oktaf.
  4. Silk Cloth Shader (silk_cloth.vert.glsl / .frag.glsl)
     Animasi gelombang kain serta pola motif kotak-kotak tenun sutra
     Bugis Lipa' Sabbe.


FITUR & KONTROL PERMAINAN
------------------------------------------------------------------------
- Mode Perangkat: Mendukung Laptop/PC (Keyboard + Mouse) dan Handphone
  (Joystick Virtual + Sentuh).
- Main Quest: Menemukan Kunci Villa, membuka Pintu Utama & 3 Ruang Pamer
  (Prasejarah Walanae, Kerajaan Soppeng, Persuteraan), serta mempelajari
  10 koleksi museum.
- 3 Side Quests:
    1. Cari 4 Papan Informasi Arsitektur.
    2. Selesaikan Buku Kuis Budaya Soppeng (pilihan jawaban acak; semua
       4 soal harus dijawab benar agar misi selesai).
    3. Nyalakan 2 Obor Pelataran.
- Pemantau Performa: Menampilkan FPS saat ini dan Average FPS (Avg FPS).
- Cutscene Akhir: Terbuka otomatis setelah seluruh Main Quest dan
  3 Side Quests terselesaikan.

Daftar Tombol Kontrol:
  W A S D / Panah : Berjalan
  Shift           : Berlari
  E / Klik Kiri   : Mengambil item, membuka pintu, berinteraksi & belajar
  Mouse           : Mengarahkan pandangan (FPS) / memutar kamera (Orbit)
  C               : Beralih antara mode First-Person & OrbitControls
  L               : Beralih suasana Siang Cerah / Malam Terang Bulan
  M               : Mengaktifkan / mematikan backsound musik tradisi Bugis
  N               : Menampilkan / menyembunyikan Minimap 2D
  V               : Memutar ulang Cutscene Sejarah (setelah semua misi selesai)


