# Vegetasi dan suhu permukaan lahan di Panimbang

**Kabupaten Pandeglang, Banten · 2022 dan 2026**  
Universitas Winaya Mukti · Analis GIS · Google Earth Engine dan ArcGIS

Saya membandingkan sebaran vegetasi dengan suhu permukaan lahan di Kecamatan Panimbang, termasuk kawasan sekitar KEK Tanjung Lesung. Pada dua tahun pengamatan, lokasi dengan indeks vegetasi lebih tinggi cenderung memiliki permukaan lebih sejuk.

[Buka skrip Google Earth Engine](scripts/panimbang.js) · [Petunjuk menjalankan](#menjalankan-skrip)

## Hasil utama

| Indikator | 2022 | 2026 | Perubahan |
|---|---:|---:|---:|
| Rata-rata suhu permukaan lahan (LST) | 33,63 °C | 35,15 °C | +1,52 °C |
| Proporsi wilayah dengan LST di atas 35 °C | 33,9% | 50,3% | +16,4 poin persentase |
| Korelasi Pearson antara NDVI dan LST | −0,605 | −0,695 | Hubungan negatif menguat |

Dalam periode pengamatan 2026, lebih dari separuh wilayah pengamatan memiliki suhu permukaan di atas 35 °C. Luas lahan tanpa vegetasi bertambah **186,11 ha** dibandingkan dengan 2022.

## Peta dan hubungan antarvariabel

Klik gambar untuk melihat detail setiap tahun.

| Suhu permukaan · 2022 | Suhu permukaan · 2026 |
|---|---|
| [![LST 2022](assets/lst-2022.png)](assets/lst-2022.png) | [![LST 2026](assets/lst-2026.png)](assets/lst-2026.png) |
| **Indeks vegetasi · 2022** | **Indeks vegetasi · 2026** |
| [![NDVI 2022](assets/ndvi-2022.png)](assets/ndvi-2022.png) | [![NDVI 2026](assets/ndvi-2026.png)](assets/ndvi-2026.png) |
| **Hubungan NDVI dan LST · 2022** | **Hubungan NDVI dan LST · 2026** |
| [![Diagram pencar 2022](assets/scatterplot-2022.png)](assets/scatterplot-2022.png) | [![Diagram pencar 2026](assets/scatterplot-2026.png)](assets/scatterplot-2026.png) |

## Alur metode pengerjaan

[Baca panduan langkah demi langkah (.txt)](Metode-Panimbang.txt)

1. Saya membatasi area analisis sesuai batas administrasi Kecamatan Panimbang dan mengolah citra Landsat Collection 2 Level 2 di Google Earth Engine.
2. Saya menghitung indeks vegetasi (NDVI) dari kanal inframerah dekat dan merah, lalu mengestimasi suhu permukaan (LST) dengan memperhitungkan emisivitas permukaan.
3. Saya memetakan masing-masing variabel dalam lima kelas serta menguji hubungan keduanya dengan korelasi Pearson dan uji t.

**Batas interpretasi** · LST mengukur suhu permukaan tanah dan objek yang tertangkap satelit. Suhu udara bisa berbeda. Perbandingan dua tahun ini menunjukkan hubungan statistik dan belum cukup untuk menetapkan penyebab perubahan suhu.

## Menjalankan skrip

1. Unggah batas Kecamatan Panimbang tahun 2024 ke [Earth Engine](https://code.earthengine.google.com/) sebagai aset tabel. Jika memakai shapefile, sertakan berkas .shp, .shx, .dbf, dan .prj dalam satu ZIP.
2. Impor aset tersebut sebagai `batasPanimbang`. Salin [panimbang.js](scripts/panimbang.js) ke editor, lalu pilih **Run**.
3. Periksa peta, jumlah citra, statistik, dan grafik di **Console**. Jalankan ekspor yang diperlukan dari **Tasks**. Skrip menyiapkan raster LST dan kelas NDVI, statistik suhu, luas kelas, serta hasil uji korelasi di folder Drive `LST`.

### Cara membaca hasil

Tabel dan gambar di atas berasal dari laporan akhir. Skrip mengadaptasi Lampiran 1, halaman 51–70. Belum ada verifikasi ulang angka melalui Earth Engine.

- **Periode** · Tabel 3.1 mencantumkan dua tahun penuh. Lampiran memakai 1 Januari hingga sebelum 31 Desember 2022 dan 1 Januari hingga sebelum 30 Juni 2026. [Earth Engine mengecualikan tanggal akhir](https://developers.google.com/earth-engine/apidocs/ee-imagecollection-filterdate). Perbedaan cakupan musim membatasi perbandingan langsung.
- **Komposit** · Lampiran menghitung median seluruh koleksi setelah penyaringan spasial, waktu, dan masker piksel. Untuk menguji uraian Bab III, ubah `duaCitra` menjadi `true` agar hanya dua citra dengan tutupan awan terendah yang digunakan.
- **Pengolahan kanal** · Lampiran menghitung NDVI dari nilai digital tanpa menerapkan faktor skala dan offset reflektansi. Lampiran juga memperlakukan ST_B10 sebagai suhu kecerahan sebelum koreksi emisivitas. [Katalog Landsat 8 Level 2](https://developers.google.com/earth-engine/datasets/catalog/LANDSAT_LC08_C02_T1_L2) menyatakan ST_B10 sudah berupa suhu permukaan. Koreksi tambahan dapat menggeser hasil. Skrip mempertahankan langkah ini untuk menelusuri laporan.
- **Ambang dan sampel** · Angka tabel mengikuti istilah laporan (>35 °C). Kode memasukkan tepat 35 °C ke kelas tertinggi. Korelasi menargetkan 5.000 piksel dan diagram pencar 2.000 piksel dengan seed 1. Uji dua arah memakai pendekatan nilai kritis 1,96 untuk sampel besar.
