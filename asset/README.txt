========================================================================
KATALOG ASET 3D, TEKSTUR & SHADER - VILLA YULIANA SOPPENG
========================================================================

Folder asset/ ini berisi kumpulan lengkap aset 3D format glTF 2.0 Binary
(.glb), file tekstur, dan source code GLSL shader dari proyek
Educational Game 3D Villa Yuliana Soppeng.

Cara membuka model 3D di Blender (3.6 / 4.x):
  Buka File -> Import -> glTF 2.0 (.glb/.gltf), lalu pilih file .glb
  pada folder asset/models/.


1. MODEL 3D BLENDER (.glb) - 31 FILE
------------------------------------------------------------------------
A. Bangunan (asset/models/bangunan/):
   - villa_yuliana.glb                 Model 3D utama Villa Yuliana 1905
   - masjid_agung_darussalam.glb       Masjid Agung Darussalam Watansoppeng
   - rumah_panggung_bugis.glb          Rumah Panggung Bugis tradisional
   - gedung_indis_saoraja.glb          Gedung Indis 2 lantai / Saoraja
   - rumah_indis_1lantai_atap_merah.glb Rumah Indis 1 lantai beratap merah
   - gazebo_taman_kalong.glb           Gazebo kayu hijau tosca Taman Kalong
   - kolam_air_mancur.glb              Kolam air mancur pusat Taman Kalong

B. Lingkungan (asset/models/lingkungan/):
   - pohon_glodokan_tiang.glb          Pohon Glodokan tiang 7 tingkat
   - pohon_peneduh_kalong.glb          Pohon peneduh besar habitat Kalong
   - pagar_villa_yuliana.glb           Modul pagar keliling Villa Yuliana
   - lampu_hias_soppeng.glb            Lampu hias kota khas Kabupaten Soppeng
   - bangku_taman.glb                  Bangku kayu taman
   - kalong_kelelawar.glb              Model 3D kelelawar Kalong Watansoppeng

C. Properti Museum (asset/models/properti_museum/):
   - tangga_serambi_villa.glb          Tangga kayu serambi 18 anak tangga
   - papan_nama_villa_yuliana.glb      Papan kayu utama VILLA YULIANA
   - papan_informasi_edukasi.glb       Papan kayu informasi arsitektur
   - obor_pelataran.glb                Tiang obor pelataran
   - vitrin_display_museum.glb         Vitrin kaca display museum
   - meja_buku_kuis_soppeng.glb        Meja & Buku Kuis Budaya Soppeng
   - lemari_arsip_lantai2.glb          Lemari arsip Galeri Lantai 2
   - kain_sutra_lipa_sabbe.glb         Pajangan Kain Sutra Lipa' Sabbe

D. Artefak Misi (asset/models/artefak_misi/):
   - kunci_villa.glb
   - batu_serpih.glb
   - fosil_gading_purba.glb
   - peta_lembah_walanae.glb
   - naskah_lontara.glb
   - badik_bugis.glb
   - koleksi_uang_kuno.glb
   - kepompong_ulat_sutra.glb
   - benang_sutra.glb
   - teropong_tenun.glb


2. TEKSTUR (asset/textures/) - 37 FILE
------------------------------------------------------------------------
- pbr/        : 15 tekstur PBR (fabric, lontar, metal, stone, wood -
                masing-masing color, normal, rough)
- villa_glb/  : 10 tekstur PNG ekstraksi internal dari villa_yuliana.glb
                (paving, plester beralur, krepyak tosca, bata merah
                lengkungan, dan atap sirap kayu)
- prosedural/ : 12 tekstur prosedural game (ubin Lantai 1, papan kayu
                Lantai 2, atap sirap, paving, papan nama Villa Yuliana,
                papan informasi arsitektur, halaman kiri/kanan Buku Kuis,
                kain Lipa' Sabbe, dan 3 lukisan Galeri Lantai 2)


3. CUSTOM GLSL SHADERS (asset/shaders/) - 8 FILE
------------------------------------------------------------------------
Source code GLSL terpisah yang diimplementasikan secara runtime pada
src/core/customShaders.js:
- artifact_aura.vert.glsl & artifact_aura.frag.glsl
- sky_dome.vert.glsl      & sky_dome.frag.glsl
- torch_flame.vert.glsl   & torch_flame.frag.glsl
- silk_cloth.vert.glsl    & silk_cloth.frag.glsl
