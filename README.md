# File Converter by AppDIGI

A browser-based PDF utility workspace. The first release focuses on local processing: files are handled in the user's browser and are not uploaded to an AppDIGI backend.

## Available tools
- Merge PDF
- Split PDF by page ranges
- Extract selected PDF pages
- Rotate PDF pages
- JPG/PNG images to PDF
- Basic PDF information

## Technology
- HTML, CSS, vanilla JavaScript
- [pdf-lib](https://pdf-lib.js.org/) for client-side PDF manipulation (MIT)
- Cloudflare Pages or GitHub Pages for static hosting

## Run locally
Serve this directory with any static HTTP server, or open the deployed GitHub Pages site. The PDF library is loaded from jsDelivr, so an internet connection is required to load the library. File processing itself runs locally in the browser.

## Deployment
The repository is configured as a static site. Enable GitHub Pages from the `main` branch root, or connect the repository to Cloudflare Pages with no build command and `/` as the output directory.

## Privacy and limitations
- PDF files and images are processed locally in the browser.
- No file upload endpoint, analytics, or account system is included in this MVP.
- Password-protected/encrypted PDFs may fail to open.
- Image-to-PDF embeds images at their original pixel dimensions; very large images can use substantial device memory.
- PDF-to-Excel, searchable PDF OCR, PDF repair attempts, and JPG/JPEG-to-Excel OCR are supported with the limitations described below. PDF-to-Office formatting reconstruction and advanced editing are not included.
- PDF compression uses structural re-saving without rasterizing pages; it is not guaranteed to reduce file size.

## Project scope
This repository is independent from other AppDIGI/VANNDIK applications.


## Fitur PDF tambahan

- **PDF ke JPG/PNG**: merender seluruh halaman atau rentang tertentu, dengan pilihan format dan skala render 1.5×, 2×, atau 3×. Hasil beberapa halaman dikemas ke ZIP.
- **Kompres PDF**: optimasi struktur PDF tanpa rasterisasi halaman atau penurunan resolusi gambar.

### Catatan penting kompresi

Kompresi saat ini menyimpan ulang struktur PDF menggunakan object streams. Halaman tidak diubah menjadi gambar sehingga teks, tautan, formulir, dan elemen vektor tidak sengaja dirasterisasi. Ukuran file bisa berkurang, tetap, atau bertambah tergantung struktur PDF sumber.

## Library browser tambahan

- PDF.js untuk membaca dan merender halaman PDF.
- JSZip untuk mengemas ekspor gambar multi-halaman.

Library dimuat dari CDN saat aplikasi dibuka. Setelah library termuat, pemrosesan dokumen berlangsung di browser dan file tidak dikirim ke server aplikasi.


## Expanded document tools

### Word
- DOCX to TXT extracts text only.
- DOCX to HTML uses Mammoth; complex layout and some formatting may differ.
- TXT to DOCX creates a basic paragraph-based document, not a full Word layout conversion.

### Excel and CSV
- XLS/XLSX to CSV or JSON for a selected worksheet.
- CSV to XLSX.
- Merge workbooks by importing each source worksheet as a separate sheet. Complex formulas, macros, charts, and advanced workbook features are not guaranteed to be preserved.

### PowerPoint
- PPTX to TXT extracts text from slide XML. It does not preserve slide appearance, animations, speaker notes, or media.

### Images and archives
- Convert JPG, PNG, and WebP images in the browser.
- Create ZIP archives from multiple selected files.

### Browser libraries
- PDF-lib and PDF.js for PDF processing.
- JSZip for ZIP archives and Office package reading.
- SheetJS Community Edition for spreadsheet parsing and writing.
- Mammoth.js for DOCX text and HTML extraction.
- Tesseract.js for Indonesian/English OCR from images and scanned PDF pages.

Libraries load from public CDNs; an internet connection is required to load them. File processing runs locally in the browser, without an AppDIGI file-upload endpoint.


## Performa, batas aman, dan skalabilitas
- Pemrosesan file berlangsung di browser pengguna; aplikasi statis tidak menerima unggahan file ke backend. Trafik konversi tidak menjadi beban CPU server aplikasi.
- Batas awal sisi browser: maksimal 25 file per proses, total 250 MB, dan batas file individual sesuai jenis operasi. PDF rasterisasi dibatasi 40 MB; dokumen Office 40 MB; gambar 25 MB dan 32 megapiksel.
- Render halaman PDF membatasi ukuran kanvas sekitar 16 megapiksel dan sisi 8192 px untuk menekan lonjakan memori. Batas aktual tetap bergantung pada browser dan perangkat.
- Pembuatan ZIP memakai STORE agar tidak menghabiskan CPU untuk mengompresi ulang format yang umumnya sudah terkompresi.
- Ini mengurangi bottleneck backend, tetapi bukan jaminan bebas lag/error pada jutaan pengguna. Kapasitas distribusi statis/CDN, batas bandwidth, cache, ketersediaan CDN library, dan perangkat klien tetap perlu dipantau.
- Belum ada uji beban jutaan pengguna atau uji lintas-browser menyeluruh. Sebelum promosi skala besar, lakukan pengujian nyata pada perangkat kelas rendah/menengah dan pantau Pages/CDN analytics.


### JPG/JPEG ke Excel (OCR)
- Foto atau screenshot JPG/JPEG diproses menggunakan Tesseract.js OCR di browser; bahasa Indonesia dan Inggris tersedia.
- Teks dikenali dan disusun menjadi baris/kolom perkiraan berdasarkan posisi kata pada gambar, kemudian diekspor ke workbook XLSX yang dapat diedit.
- Ini bukan sekadar mengganti ekstensi. Namun OCR bukan pemulihan workbook asli: garis tabel, merged cells, warna, rumus, format angka, dan layout kompleks tidak otomatis dipulihkan. Hasil wajib diperiksa.
- Mesin OCR dan data bahasa dimuat dari CDN saat digunakan pertama kali. File gambar tidak diunggah ke server aplikasi; pemrosesan OCR terjadi di perangkat pengguna.


### PDF ke Excel dan peningkatan OCR gambar
- **PDF ke Excel**: PDF digital dibaca langsung dari lapisan teks untuk hasil yang lebih akurat; halaman scan dirender di browser lalu diproses dengan OCR. Posisi kolom diperkirakan dari tata letak teks.
- Rentang halaman dapat dipilih; maksimal 20 halaman per proses. Setiap halaman diekspor ke sheet tersendiri.
- **JPG/JPEG ke Excel**: posisi awal kolom antarbaris dianalisis bersama agar sel yang sejajar lebih konsisten.
- OCR berjalan lokal di browser. Mesin OCR dan model bahasa diunduh dari CDN saat pertama digunakan.
- OCR tidak menjamin rekonstruksi tabel sempurna. Garis/border, merged cells, formula, warna, format angka, tabel bertingkat, dan layout kompleks tidak dipulihkan. Periksa angka, tanggal, nominal, dan hasil kolom sebelum dipakai.
- PDF terenkripsi atau dokumen yang sangat kompleks mungkin gagal. Batas PDF OCR: 40 MB dan maksimal 20 halaman per proses; ukuran render juga mengikuti batas aman canvas browser.


### Pratinjau dan koreksi OCR sebelum ekspor
- Hasil PDF/JPG/JPEG ke Excel kini ditampilkan sebagai tabel pratinjau sebelum file diunduh.
- Pengguna dapat berpindah antarhalaman/sheet dan mengedit teks atau angka langsung pada sel.
- Tombol **Unduh Excel** menyusun workbook dari isi tabel yang sudah dikoreksi. Sheet ringkasan OCR tetap disertakan.
- Koreksi manual membantu mengatasi salah baca OCR, tetapi tidak merekonstruksi format visual, rumus, border, atau struktur tabel kompleks dari dokumen sumber.


### Peningkatan pembacaan struktur tabel OCR
- Pengelompokan OCR sekarang memakai ambang jarak adaptif terhadap tinggi karakter, bukan satu ambang tetap untuk semua ukuran gambar.
- Posisi awal kolom dikelompokkan dengan toleransi yang dibatasi agar kolom berdekatan tidak mudah tergabung pada gambar resolusi besar.
- Penempatan sel memakai kandidat kolom terdekat dan menghindari menimpa sel lain pada baris yang sama.
- Tetap merupakan estimasi tata letak; hasil tabel harus ditinjau dan dikoreksi di pratinjau sebelum digunakan.


## Konversi HEIC dan WebP ke JPEG

- **HEIC/HEIF ke JPEG** menggunakan heic2any 0.0.4 (MIT) di browser. Mendukung beberapa file sekaligus; hasil dikemas menjadi ZIP. Metadata EXIF tidak dijamin ikut dipertahankan oleh library.
- **WebP ke JPEG** menggunakan browser Canvas dengan kualitas JPEG maksimum (quality 1), mempertahankan dimensi piksel sumber. Area transparan WebP diisi putih karena JPEG tidak mendukung transparansi.
- Kedua fitur dibatasi mengikuti batas file gambar dan perangkat/browser. JPEG tetap merupakan format lossy; kualitas maksimum mengurangi penurunan tambahan, tetapi tidak mengembalikan detail yang tidak ada pada sumber.
- HEIC memerlukan library codec yang dimuat dari CDN; koneksi internet diperlukan saat pertama kali membuka aplikasi.


## Fitur PDF: Compress, Repair, dan OCR

- **Compress PDF** menyimpan ulang struktur PDF dengan object streams tanpa merasterisasi halaman, menurunkan resolusi, atau mengubah gambar menjadi JPEG. Hasil ukuran dapat berkurang, tetap, atau bertambah; aplikasi menampilkan perbandingan ukuran.
- **Repair PDF** mencoba memuat PDF dengan parser toleran terhadap objek tidak valid, menyimpan ulang dokumen yang berhasil dibaca, lalu memvalidasi file hasil. File terenkripsi, terpotong, atau rusak berat mungkin tidak dapat dipulihkan. Ini bukan layanan pemulihan data forensik.
- **OCR PDF** menambahkan lapisan teks tak terlihat pada halaman scan, sehingga tampilan halaman tetap dipertahankan sementara teks dapat dicari dan disalin. Halaman yang sudah memiliki lapisan teks dilewati. Bahasa Indonesia/Inggris tersedia; maksimal 20 halaman per proses.
- OCR memakai Tesseract.js di browser dan PDF.js untuk merender halaman. Hasil OCR dapat salah mengenali karakter/angka dan perlu diperiksa.
- Semua pemrosesan berlangsung lokal di browser. Resolusi OCR, batas halaman, memori perangkat, serta dukungan font standar PDF membatasi hasil; teks dengan karakter di luar encoding font standar dapat dilewati.


## Fitur PDF lanjutan yang ditambahkan

Fitur berikut tersedia pada antarmuka dan diproses lokal di browser:

- **Atur dokumen**: hapus halaman, susun ulang halaman, scan gambar ke PDF, dan bandingkan jumlah serta dimensi halaman dua PDF.
- **Edit dasar**: tambah nomor halaman, watermark teks, crop box, dan tambah teks overlay.
- **Formulir dan tanda tangan visual**: isi field teks/checkbox yang sudah ada pada PDF; tambahkan tanda tangan berbasis teks. Tanda tangan ini bukan tanda tangan digital tersertifikasi.
- **Redaksi PDF**: menutup area tertentu secara permanen dengan merasterisasi semua halaman. Karena itu, teks yang dapat dicari, tautan, formulir, dan elemen vektor hilang; hasil visual bergantung pada resolusi render. Gunakan salinan dokumen.
- **Konversi berbasis teks**: PDF ke Word/Markdown/PowerPoint serta Word/Excel/PowerPoint/HTML ke PDF. Fitur-fitur ini mengekstrak teks dan tidak menjanjikan rekonstruksi layout, gambar, tabel kompleks, animasi, grafik, atau format asli.
- **Ringkas PDF**: ringkasan ekstraktif berbasis frekuensi kalimat secara lokal. Ini bukan AI generatif dan hasil harus diperiksa.

### Batasan yang masih berlaku

- **Protect PDF / Unlock PDF** belum diaktifkan: enkripsi dan dekripsi harus memakai implementasi kriptografi PDF yang benar, bukan sekadar mengunci antarmuka atau mengganti metadata.
- **PDF/A** belum diaktifkan karena konversi PDF/A memerlukan embedding font, metadata XMP, profil warna/output intent, serta validasi kepatuhan.
- **Terjemahan PDF** belum diaktifkan karena belum tersedia mesin terjemahan offline yang layak untuk bahasa yang dipilih. File tidak akan dikirim ke layanan pihak ketiga.
- Perbandingan PDF saat ini memeriksa jumlah dan dimensi halaman, bukan perbedaan visual/teks secara menyeluruh.
- Tanda tangan teks bukan tanda tangan digital berbasis sertifikat. Redaksi merasterisasi halaman agar area yang ditutup tidak tertinggal di layer teks.


### PowerPoint ke Word

- **PPTX ke DOCX** mempertahankan teks sebagai teks Word yang dapat diedit dan menyertakan gambar/foto yang tertaut pada slide sebagai objek gambar Word.
- Gambar disisipkan sebagai objek floating (anchored) sehingga dapat dipilih dan dipindahkan/diatur posisinya di Microsoft Word; ukuran dan koordinat sumber PowerPoint digunakan sebagai pendekatan awal.
- Teks diekstrak dari paragraf DrawingML dalam urutan objek pada slide; urutan slide dipertahankan dan slide tanpa konten diberi penanda.
- Teks dalam objek dan tabel grafis diekstrak sebagai paragraf. Grafik tertanam, SmartArt kompleks, media audio/video, animasi, transisi, catatan pembicara, serta tata letak teks yang kompleks tidak dijamin identik.
- Karena model halaman Word dan slide PowerPoint berbeda, hasil DOCX perlu diperiksa dan mungkin memerlukan penyesuaian posisi. File diproses lokal di browser.


## Cloudflare Pages deployment and maintenance

- Production hosting: Cloudflare Pages Free at `https://fileconverter-appdigi.pages.dev/`.
- Source of truth: this GitHub repository, branch `main`. Continue editing and revising the code in GitHub as usual; successful pushes to `main` trigger a Cloudflare Pages deployment.
- Pull requests receive preview deployments when enabled in the Pages project. Review previews before merging changes to `main`.
- GitHub Actions runs lightweight maintenance checks on pushes, pull requests, and a weekly schedule. These checks validate JavaScript syntax and local HTML asset references; they do not replace real browser and document-conversion tests.
- Document conversion remains browser-local. No document-processing backend or paid API is introduced by this hosting setup.
- The hosting plan is configured for the free tier. Monitor usage and current provider limits; no provider can guarantee millions of simultaneous users without measured load tests and capacity planning.


## Zero-cost, cache, privacy and advertising safeguards

- **Rp0-only policy:** hosting, maintenance checks, and dependency maintenance are configured for free tiers. No paid API, paid worker, paid fallback, or automatic upgrade is part of this project. Review provider usage and billing settings; do not enable paid services or billing-based fallbacks.
- **Cache freshness:** Cloudflare Pages reads `_headers` to require revalidation for static files and prevent browsers retaining stale HTML. A new Pages deployment publishes the new asset version; this does not guarantee every intermediary cache is purged instantly.
- **Automated maintenance:** GitHub Actions validates JavaScript syntax, required policy pages, cache headers, and local asset links on pushes, pull requests, and weekly. Dependabot checks GitHub Actions dependencies weekly and proposes updates as pull requests; it does not silently change production code.
- **Advertising readiness:** About, Privacy, Terms, and Contact pages are linked from the site. The current app does not install ad code. If ads are added later, keep them distinguishable from tools/download controls, do not encourage clicks, do not obstruct content, disclose ad/third-party cookies, and implement required consent controls for applicable regions before enabling ads.
- These checks are technical safeguards, not a guarantee of AdSense approval. Review live-site content usefulness/originality, navigation, rights/licensing, and current Google Publisher Policies before applying.
