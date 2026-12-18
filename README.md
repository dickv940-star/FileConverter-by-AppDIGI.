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
- PDF-to-Office conversion, OCR, compression, repair, and advanced editing are not included yet.
- A browser-based re-save is not marketed as lossless or as guaranteed file-size compression.

## Project scope
This repository is independent from other AppDIGI/VANNDIK applications.


## Fitur PDF tambahan

- **PDF ke JPG/PNG**: merender seluruh halaman atau rentang tertentu, dengan pilihan format dan skala render 1.5×, 2×, atau 3×. Hasil beberapa halaman dikemas ke ZIP.
- **Kompres PDF**: membuat ulang setiap halaman sebagai JPEG pada kualitas dan skala terpilih, lalu menyusun kembali dokumen PDF.

### Catatan penting kompresi

Fitur kompresi saat ini menggunakan rasterisasi halaman. Teks, tautan, formulir, layer, dan elemen vektor pada PDF sumber tidak dipertahankan sebagai objek yang dapat diedit atau dicari. Hasil kompresi juga tidak dijamin selalu lebih kecil; PDF berbasis teks atau grafis sederhana dapat menjadi lebih besar. Pengguna diberi peringatan sebelum memproses dan melihat perbandingan ukuran file setelah proses.

## Library browser tambahan

- PDF.js untuk membaca dan merender halaman PDF.
- JSZip untuk mengemas ekspor gambar multi-halaman.

Library dimuat dari CDN saat aplikasi dibuka. Setelah library termuat, pemrosesan dokumen berlangsung di browser dan file tidak dikirim ke server aplikasi.
