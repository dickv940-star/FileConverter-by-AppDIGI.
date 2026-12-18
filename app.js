(() => {
"use strict";
const $=s=>document.querySelector(s),modal=$("#tool-modal"),input=$("#file-input"),list=$("#file-list"),processButton=$("#process-button"),message=$("#modal-message"),rangeInput=$("#page-range"),optionsRow=$("#options-row"),customOptions=$("#custom-options"),processingNote=$("#processing-note");
let activeTool="merge",selectedFiles=[],busy=false,sheetBook=null,sheetBookFile=null,pendingOcr=null,previewPage=0;
const LIMITS={files:25,total:250*1024*1024,defaultFile:100*1024*1024,rasterFile:40*1024*1024,officeFile:40*1024*1024,imageFile:25*1024*1024};
const yieldUI=()=>new Promise(resolve=>setTimeout(resolve,0));
const defs={
"scan-pdf":{title:"Scan ke PDF",desc:"Susun hasil scan JPG/PNG menjadi PDF tanpa mengubah dimensi piksel gambar.",accept:".jpg,.jpeg,.png",multiple:true,group:"PDF"},
"pdf-docx":{title:"PDF ke Word",desc:"Ekstrak teks PDF dan buat dokumen DOCX yang dapat diedit. Tata letak kompleks tidak direkonstruksi.",accept:".pdf",group:"Word"},
"pdf-markdown":{title:"PDF ke Markdown",desc:"Ekstrak teks PDF menjadi Markdown dengan pemisahan halaman.",accept:".pdf",group:"Word"},
"docx-pdf":{title:"Word ke PDF",desc:"Konversi teks DOCX ke PDF. Tata letak, gambar, dan format kompleks tidak dipertahankan.",accept:".docx",group:"PDF"},
"xlsx-pdf":{title:"Excel ke PDF",desc:"Ekspor isi sheet Excel ke PDF berbasis teks. Format spreadsheet kompleks tidak dipertahankan.",accept:".xlsx,.xls,.xlsm",custom:"sheet",group:"PDF"},
"pptx-pdf":{title:"PowerPoint ke PDF",desc:"Ekstrak teks tiap slide menjadi halaman PDF. Desain slide dan media tidak direkonstruksi.",accept:".pptx",group:"PDF"},
"html-pdf":{title:"HTML ke PDF",desc:"Ekspor teks dari file HTML menjadi PDF sederhana. CSS dan tata letak halaman tidak dipertahankan.",accept:".html,.htm",group:"PDF"},
"redact-pdf":{title:"Redaksi permanen PDF",desc:"Tutup area sensitif secara permanen dengan merasterisasi halaman yang dipilih.",accept:".pdf",range:true,custom:"redact",group:"PDF"},
"pdf-forms":{title:"Isi PDF Forms",desc:"Isi field formulir PDF yang sudah tersedia, lalu simpan salinan dokumen.",accept:".pdf",custom:"forms",group:"PDF"},
"edit-pdf":{title:"Tambah teks ke PDF",desc:"Tambahkan teks baru pada halaman PDF dengan posisi yang dapat diatur.",accept:".pdf",custom:"edittext",group:"PDF"},
"sign-pdf":{title:"Tanda tangan PDF",desc:"Tambahkan tanda tangan teks yang terlihat pada dokumen. Ini bukan tanda tangan digital tersertifikasi.",accept:".pdf",custom:"signature",group:"PDF"},
"pdf-pptx":{title:"PDF ke PowerPoint",desc:"Ekstrak teks setiap halaman PDF menjadi slide teks. Tata letak dan gambar tidak direkonstruksi.",accept:".pdf",group:"PowerPoint"},
"pdf-summary":{title:"Ringkas PDF",desc:"Buat ringkasan ekstraktif lokal dari teks PDF. Bukan ringkasan AI generatif.",accept:".pdf",group:"PDF"},
"pdf-xlsx":{title:"PDF ke Excel",desc:"Ekstrak teks dan tabel dari PDF digital atau hasil scan menjadi workbook Excel. Pilih rentang halaman.",accept:".pdf",range:true,custom:"pdfocr",group:"Excel"},
remove:{title:"Hapus halaman PDF",desc:"Hapus halaman tertentu dan simpan halaman yang tersisa.",accept:".pdf",range:true,group:"PDF"},
organize:{title:"Atur urutan halaman",desc:"Susun ulang halaman PDF dengan urutan yang Anda tentukan.",accept:".pdf",custom:"organize",group:"PDF"},
"page-numbers":{title:"Tambah nomor halaman",desc:"Tambahkan nomor halaman pada PDF dengan posisi dan ukuran yang dapat diatur.",accept:".pdf",custom:"pagenumbers",group:"PDF"},
watermark:{title:"Tambah watermark",desc:"Tambahkan watermark teks pada setiap halaman PDF.",accept:".pdf",custom:"watermark",group:"PDF"},
"crop-pdf":{title:"Potong area halaman PDF",desc:"Atur area tampilan halaman dengan koordinat dalam poin PDF.",accept:".pdf",custom:"crop",group:"PDF"},
"compare-pdf":{title:"Bandingkan PDF",desc:"Bandingkan jumlah halaman dan ukuran halaman dari dua dokumen PDF.",accept:".pdf",multiple:true,min:2,group:"PDF"},
merge:{title:"Gabungkan PDF",desc:"Pilih minimal dua PDF. Urutan file menentukan urutan hasil.",accept:".pdf",multiple:true,min:2,group:"PDF"},
split:{title:"Pisahkan PDF",desc:"Simpan rentang halaman PDF menjadi dokumen baru.",accept:".pdf",range:true,group:"PDF"},
extract:{title:"Ekstrak halaman PDF",desc:"Pilih halaman tertentu untuk dokumen baru.",accept:".pdf",range:true,group:"PDF"},
rotate:{title:"Putar PDF",desc:"Putar seluruh halaman sebesar 90 derajat.",accept:".pdf",group:"PDF"},
images:{title:"Gambar ke PDF",desc:"Susun gambar JPG atau PNG menjadi satu dokumen PDF.",accept:".jpg,.jpeg,.png",multiple:true,group:"PDF"},
info:{title:"Info PDF",desc:"Periksa jumlah halaman dan ukuran dokumen.",accept:".pdf",group:"PDF"},
"pdf-images":{title:"PDF ke JPG / PNG",desc:"Ekspor halaman PDF menjadi gambar dalam ZIP.",accept:".pdf",range:true,custom:"pdfimages",group:"PDF"},
compress:{title:"Kompres PDF",desc:"Optimalkan struktur PDF tanpa menurunkan resolusi halaman.",accept:".pdf",custom:"compress",group:"PDF"},
repair:{title:"Perbaiki PDF",desc:"Coba pulihkan struktur PDF yang rusak agar dapat dibuka kembali.",accept:".pdf",custom:"repair",group:"PDF"},
"pdf-ocr":{title:"OCR PDF",desc:"Tambahkan lapisan teks yang dapat dicari pada PDF hasil scan.",accept:".pdf",range:true,custom:"searchablepdf",group:"PDF"},
"docx-txt":{title:"Word ke TXT",desc:"Ekstrak teks dari dokumen Word DOCX.",accept:".docx",group:"Word"},
"docx-html":{title:"Word ke HTML",desc:"Konversi isi DOCX menjadi HTML sederhana.",accept:".docx",group:"Word"},
"txt-docx":{title:"TXT ke Word",desc:"Buat dokumen DOCX dari file teks UTF-8.",accept:".txt",group:"Word"},
"jpg-xlsx":{title:"JPG / JPEG ke Excel",desc:"Kenali teks dan perkiraan kolom dari foto atau screenshot menggunakan OCR, lalu susun hasilnya menjadi workbook Excel yang bisa diedit.",accept:".jpg,.jpeg",custom:"ocr",group:"Excel"},
 "xlsx-csv":{title:"Excel ke CSV",desc:"Ekspor satu lembar kerja Excel menjadi CSV.",accept:".xlsx,.xls,.xlsm",custom:"sheet",group:"Excel"},
"xlsx-json":{title:"Excel ke JSON",desc:"Ekspor data sheet menjadi JSON.",accept:".xlsx,.xls,.xlsm",custom:"sheet",group:"Excel"},
"csv-xlsx":{title:"CSV ke Excel",desc:"Konversi CSV menjadi workbook XLSX.",accept:".csv,.txt",group:"Excel"},
"xlsx-merge":{title:"Gabungkan Excel",desc:"Satukan beberapa workbook, setiap sheet menjadi tab terpisah.",accept:".xlsx,.xls",multiple:true,min:2,group:"Excel"},
"pptx-txt":{title:"PowerPoint ke TXT",desc:"Ekstrak teks dari slide PPTX menjadi satu file teks.",accept:".pptx",group:"PowerPoint"},
"pptx-docx":{title:"PowerPoint ke Word",desc:"Teks dapat diedit; gambar dipertahankan sebagai objek Word yang dapat dipindahkan.",accept:".pptx",group:"Word"},
"image-convert":{title:"Konversi gambar",desc:"Ubah gambar menjadi JPG, PNG, atau WebP.",accept:".jpg,.jpeg,.png,.webp",multiple:true,custom:"image",group:"Gambar"},
 "heic-jpeg":{title:"HEIC ke JPEG",desc:"Konversi foto HEIC/HEIF dari iPhone atau iPad menjadi JPEG kualitas maksimum.",accept:".heic,.heif",multiple:true,group:"Gambar"},
 "webp-jpeg":{title:"WebP ke JPEG",desc:"Konversi gambar WebP menjadi JPEG kualitas maksimum dengan dimensi piksel asli.",accept:".webp",multiple:true,group:"Gambar"},
"make-zip":{title:"Buat arsip ZIP",desc:"Pilih beberapa file untuk dikemas menjadi satu arsip ZIP.",accept:"*/*",multiple:true,min:1,group:"Arsip"}
};
const size=b=>b<1048576?(b/1024).toFixed(1)+" KB":(b/1048576).toFixed(2)+" MB";
const say=(s,ok=false)=>{message.textContent=s;message.className="modal-message"+(ok?" success":"");};
const ext=f=>f.name.split(".").pop().toLowerCase();
function addCustom(type){
customOptions.innerHTML="";
if(type==="pdfimages")customOptions.innerHTML='<label>Format gambar</label><select id="image-format"><option value="image/png" selected>PNG · lossless</option><option value="image/jpeg">JPG · lossy</option></select><label>Resolusi render</label><select id="image-scale"><option value="2">Tinggi 2×</option><option value="3" selected>Sangat tinggi 3×</option></select>';
if(type==="compress")customOptions.innerHTML='<p class="quality-note">Optimasi struktur PDF tanpa rasterisasi atau penurunan resolusi gambar. Ukuran file mungkin tidak berkurang jika PDF sumber sudah optimal.</p>';
if(type==="repair")customOptions.innerHTML='<p class="quality-note">Mencoba membaca ulang objek PDF yang tidak valid lalu menyimpan struktur yang berhasil dipulihkan. Tidak menjamin pemulihan file yang terpotong atau rusak berat.</p>';
if(type==="searchablepdf")customOptions.innerHTML='<label>Bahasa OCR</label><select id="ocr-language"><option value="ind+eng" selected>Indonesia + Inggris</option><option value="ind">Indonesia</option><option value="eng">Inggris</option></select><label>Resolusi OCR</label><select id="searchable-ocr-scale"><option value="1.5">Standar 1.5×</option><option value="2" selected>Tinggi 2×</option></select>';
if(type==="redact")customOptions.innerHTML='<p class="quality-note">PERINGATAN: halaman PDF akan dirasterisasi menjadi gambar agar area tertutup tidak dapat dipulihkan dari layer teks. Ini dapat mengurangi ketajaman, menghapus teks yang dapat dicari, tautan, dan formulir pada halaman yang diproses. Uji pada salinan terlebih dahulu.</p><label>Koordinat kiri (pt)</label><input id="redact-x" type="number" min="0" value="40"><label>Koordinat bawah (pt)</label><input id="redact-y" type="number" min="0" value="40"><label>Lebar area (pt)</label><input id="redact-w" type="number" min="1" value="140"><label>Tinggi area (pt)</label><input id="redact-h" type="number" min="1" value="40">';
if(type==="forms")customOptions.innerHTML='<label>Nilai field formulir</label><textarea id="form-values" rows="5" placeholder="NamaField=Isi teks&#10;Setuju=true"></textarea><p class="quality-note">Satu field per baris. Field teks diisi sebagai teks; checkbox gunakan true atau false. Nama field harus cocok persis.</p>';
if(type==="edittext")customOptions.innerHTML='<label>Teks yang ditambahkan</label><input id="overlay-text" type="text" maxlength="180" placeholder="Teks tambahan"><label>Halaman (kosong = semua)</label><input id="overlay-pages" type="text" placeholder="Contoh: 1, 3-4"><label>Posisi X (pt)</label><input id="overlay-x" type="number" value="40"><label>Posisi Y (pt)</label><input id="overlay-y" type="number" value="40"><label>Ukuran teks</label><input id="overlay-size" type="number" min="6" max="72" value="14">';
if(type==="signature")customOptions.innerHTML='<label>Nama / tanda tangan teks</label><input id="signature-name" type="text" maxlength="100" placeholder="Nama lengkap"><label>Halaman</label><input id="signature-page" type="number" min="1" value="1"><label>Posisi X (pt)</label><input id="signature-x" type="number" value="40"><label>Posisi Y (pt)</label><input id="signature-y" type="number" value="40"><p class="quality-note">Tanda tangan visual berbasis teks saja. Tidak menyertakan sertifikat, kunci privat, timestamp tepercaya, atau validasi identitas.</p>';
if(type==="organize")customOptions.innerHTML='<label>Urutan halaman baru</label><input id="page-order" type="text" placeholder="Contoh: 3, 1, 2, 4"><p class="quality-note">Masukkan semua nomor halaman satu kali. Contoh di atas menyusun halaman 3, 1, 2, lalu 4.</p>';
if(type==="pagenumbers")customOptions.innerHTML='<label>Posisi nomor</label><select id="number-position"><option value="bottom-center">Bawah tengah</option><option value="bottom-right">Bawah kanan</option><option value="bottom-left">Bawah kiri</option><option value="top-center">Atas tengah</option></select><label>Ukuran teks</label><input id="number-size" type="number" min="6" max="36" value="10">';
if(type==="watermark")customOptions.innerHTML='<label>Teks watermark</label><input id="watermark-text" type="text" maxlength="80" placeholder="CONTOH: DOKUMEN INTERNAL"><label>Ukuran teks</label><input id="watermark-size" type="number" min="10" max="100" value="48"><label>Opasitas</label><input id="watermark-opacity" type="number" min="0.05" max="0.8" step="0.05" value="0.2">';
if(type==="crop")customOptions.innerHTML='<p class="quality-note">Koordinat memakai satuan poin PDF (72 poin = 1 inci). Nilai diterapkan pada semua halaman.</p><label>Margin kiri (pt)</label><input id="crop-left" type="number" min="0" value="24"><label>Margin bawah (pt)</label><input id="crop-bottom" type="number" min="0" value="24"><label>Margin kanan (pt)</label><input id="crop-right" type="number" min="0" value="24"><label>Margin atas (pt)</label><input id="crop-top" type="number" min="0" value="24">';
if(type==="sheet")customOptions.innerHTML='<label>Pilih lembar kerja</label><select id="sheet-name"></select>';
 if(type==="pdfocr")customOptions.innerHTML='<label>Bahasa OCR</label><select id="ocr-language"><option value="ind+eng" selected>Indonesia + Inggris</option><option value="ind">Indonesia</option><option value="eng">Inggris</option></select><label>Ketajaman pemindaian</label><select id="pdf-ocr-scale"><option value="1.5">Standar 1.5×</option><option value="2" selected>Tinggi 2×</option></select>';
if(type==="ocr")customOptions.innerHTML='<label>Bahasa teks pada gambar</label><select id="ocr-language"><option value="ind+eng" selected>Indonesia + Inggris</option><option value="ind">Indonesia</option><option value="eng">Inggris</option></select>';
if(type==="image")customOptions.innerHTML='<label>Format hasil</label><select id="image-output"><option value="image/png" selected>PNG · lossless</option><option value="image/jpeg">JPG · lossy</option><option value="image/webp">WebP · lossy</option></select><label>Kualitas JPG/WebP</label><select id="image-quality"><option value="1" selected>100% · maksimum</option><option value="0.95">95% · tinggi</option><option value="0.85">85% · ukuran lebih kecil</option></select>';
customOptions.hidden=!type;
}
function openTool(tool){
activeTool=tool;selectedFiles=[];sheetBook=null;sheetBookFile=null;const d=defs[tool];
$("#modal-title").textContent=d.title;$("#modal-description").textContent=d.desc;
input.accept=d.accept;input.multiple=!!d.multiple;input.value="";
optionsRow.hidden=!d.range;rangeInput.value="";addCustom(d.custom);
processingNote.hidden=!d.custom;
processingNote.textContent=d.custom==="compress"?"Optimasi struktur tanpa rasterisasi; ketajaman teks, vektor, dan gambar tidak sengaja diturunkan. Ukuran file tidak dijamin lebih kecil.":d.custom==="repair"?"Pemulihan dilakukan dengan parser PDF toleran; objek yang rusak berat atau data yang sudah hilang tidak selalu dapat dipulihkan.":d.custom==="searchablepdf"?"OCR menambahkan lapisan teks tak terlihat di atas halaman scan. Tampilan halaman dipertahankan; hasil pengenalan teks tetap perlu diperiksa. Maksimal 20 halaman per proses.":d.custom==="pdfimages"?"PNG dipilih secara default agar ekspor lossless. Render 3× dapat dibatasi otomatis oleh kapasitas browser.":d.custom==="sheet"?"Pilih sheet setelah file Excel dimuat.":d.custom==="image"?"PNG lossless dipilih secara default dan dimensi piksel asli dipertahankan. JPG/WebP hanya digunakan jika dipilih; kualitas 100% tidak dapat memulihkan detail yang sudah hilang pada file sumber.":(d.custom==="ocr"||d.custom==="pdfocr")?"OCR berjalan di browser. Data bahasa akan diunduh saat pertama digunakan; tabel dengan garis/batas yang samar mungkin perlu dirapikan setelah dibuka di Excel.":"";
$("#accepted-types").textContent=d.accept==="*/*"?"Semua jenis file · Arsip ZIP":d.accept.replaceAll(","," · ")+" · Diproses di browser";
$("#progress-wrap").hidden=true;$("#ocr-preview").hidden=true;$("#drop-zone").hidden=false;$("#file-list").hidden=false;optionsRow.hidden=!d.range;customOptions.hidden=!d.custom;processingNote.hidden=!d.custom;processButton.hidden=false;$("#cancel-button").textContent="Batal";pendingOcr=null;previewPage=0;say("");render();modal.hidden=false;document.body.style.overflow="hidden";
}
function closeTool(){if(busy)return;modal.hidden=true;document.body.style.overflow="";}
function render(){
list.innerHTML="";
selectedFiles.forEach((f,i)=>{const row=document.createElement("div");row.className="file-item";const meta=document.createElement("div");meta.className="file-meta";const badge=document.createElement("span");badge.className="file-badge";badge.textContent=ext(f).toUpperCase().slice(0,4);const name=document.createElement("span");name.className="file-name";name.textContent=f.name;const sz=document.createElement("span");sz.className="file-size";sz.textContent=size(f.size);meta.append(badge,name,sz);const del=document.createElement("button");del.className="remove-file";del.textContent="×";del.type="button";del.onclick=()=>{selectedFiles.splice(i,1);render();};row.append(meta,del);list.append(row);});
processButton.disabled=selectedFiles.length<(defs[activeTool].min||1)||busy;
if(defs[activeTool].custom==="sheet"&&selectedFiles[0]&&window.XLSX)loadSheetNames().catch(e=>say(e.message));
}
function valid(f){
const d=defs[activeTool];if(d.accept==="*/*")return true;
const allowed=d.accept.split(",").map(x=>x.replace(".","").trim().toLowerCase());
return allowed.includes(ext(f))|| (activeTool==="images"&&["jpg","jpeg","png"].includes(ext(f)));
}
function addFiles(files){
const d=defs[activeTool];let rejected=0;
for(const f of files){
 if(!valid(f)){say("Format tidak didukung: "+f.name);rejected++;continue;}
 const limit=["pdf-images","compress","repair","pdf-ocr"].includes(activeTool)?LIMITS.rasterFile:
   activeTool==="pdf-xlsx"?LIMITS.rasterFile:activeTool==="jpg-xlsx"?LIMITS.imageFile:["docx-txt","docx-html","txt-docx","xlsx-csv","xlsx-json","csv-xlsx","xlsx-merge","pptx-txt","pptx-docx"].includes(activeTool)?LIMITS.officeFile:
   ["image-convert","heic-jpeg","webp-jpeg","images"].includes(activeTool)?LIMITS.imageFile:
   activeTool==="make-zip"?LIMITS.total:LIMITS.defaultFile;
 if(f.size>limit){say("File "+f.name+" terlalu besar untuk mode ini. Batas yang disarankan: "+size(limit)+".");rejected++;continue;}
 if(!d.multiple&&selectedFiles.length){selectedFiles=[];sheetBook=null;sheetBookFile=null;}
 if(!selectedFiles.some(x=>x.name===f.name&&x.size===f.size)){
  if(selectedFiles.length>=LIMITS.files){say("Maksimal "+LIMITS.files+" file per proses.");break;}
  const nextTotal=selectedFiles.reduce((n,x)=>n+x.size,0)+f.size;
  if(nextTotal>LIMITS.total){say("Total file melebihi batas aman "+size(LIMITS.total)+".");break;}
  selectedFiles.push(f);sheetBook=null;sheetBookFile=null;
 }
}
render();
if(!rejected&&selectedFiles.length) say(selectedFiles.length+" file siap diproses · "+size(selectedFiles.reduce((n,x)=>n+x.size,0))+" total.",true);
}
function ranges(v,total){
if(!v.trim())throw Error("Masukkan rentang halaman, contoh 1-3, 5.");
const set=new Set();for(const p of v.split(",")){const m=p.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);if(!m)throw Error("Format rentang tidak valid.");const s=+m[1],e=+(m[2]||m[1]);if(s<1||e<s||e>total)throw Error("Halaman harus di antara 1 dan "+total+".");for(let n=s;n<=e;n++)set.add(n-1);}return [...set].sort((a,b)=>a-b);
}
function download(data,name,type="application/octet-stream"){const blob=data instanceof Blob?data:new Blob([data],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
async function pdf(file){return PDFLib.PDFDocument.load(await file.arrayBuffer());}
async function pdfjs(file){if(!window.pdfjsLib)throw Error("PDF.js belum termuat.");pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";return pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer()),maxImageSize:16777216}).promise;}
async function canvasPage(doc,n,scale){
 const p=await doc.getPage(n),base=p.getViewport({scale:1});
 const pixelCap=16000000,dimensionCap=8192;
 const safeScale=Math.min(scale,Math.sqrt(pixelCap/(base.width*base.height)),dimensionCap/base.width,dimensionCap/base.height);
 if(safeScale<.1)throw Error("Ukuran halaman terlalu besar untuk dirender dengan aman.");
 const v=p.getViewport({scale:safeScale}),c=document.createElement("canvas");
 c._renderScale=safeScale;
 c.width=Math.ceil(v.width);c.height=Math.ceil(v.height);
 const ctx=c.getContext("2d",{alpha:false});if(!ctx)throw Error("Browser tidak dapat membuat canvas. Tutup tab lain atau gunakan file lebih kecil.");
 await p.render({canvasContext:ctx,viewport:v}).promise;return c;
}
async function loadSheetNames(){
 const file=selectedFiles[0],s=$("#sheet-name");if(!file||!s||!window.XLSX)return;
 if(sheetBookFile!==file){sheetBook=XLSX.read(await file.arrayBuffer(),{type:"array",cellStyles:false,bookVBA:false});sheetBookFile=file;}
 s.innerHTML="";sheetBook.SheetNames.forEach(n=>{const o=document.createElement("option");o.value=n;o.textContent=n;s.append(o);});
}
function docxZip(text){
const esc=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const safeText=text.replace(/\r/g,"").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"");
const paragraphs=safeText.split("\n").map(line=>line?'<w:p><w:r><w:t xml:space="preserve">'+esc(line)+'</w:t></w:r></w:p>':'<w:p/>').join("");
const z=new JSZip();
z.file("[Content_Types].xml",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
z.file("_rels/.rels",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
z.file("word/document.xml",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+paragraphs+'<w:sectPr/></w:body></w:document>');
return z.generateAsync({type:"blob"});
}


async function pptxToDocxZip(pptxZip,slidePaths){
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
 const norm=p=>{const a=[];for(const part of p.replace(/\\/g,"/").split("/")){if(!part||part===".")continue;if(part==="..")a.pop();else a.push(part);}return a.join("/");};
 const mimeByExt={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",gif:"image/gif",bmp:"image/bmp",tif:"image/tiff",tiff:"image/tiff",emf:"image/x-emf",wmf:"image/x-wmf",svg:"image/svg+xml"};
 const media=[],rels=[],contentTypes=new Map(),body=[];let relNo=1,docPr=1;
 let pageW=9144000,pageH=11887200;
 const pres=pptxZip.file("ppt/presentation.xml");
 if(pres){const pd=new DOMParser().parseFromString(await pres.async("text"),"application/xml"),sz=pd.getElementsByTagName("p:sldSz")[0];if(sz){pageW=Number(sz.getAttribute("cx"))||pageW;pageH=Number(sz.getAttribute("cy"))||pageH;}}
 const paraFrom=p=>{
  const runs=[];
  for(const child of [...p.children]){
   if(child.localName==="r"||child.localName==="fld"){
    const t=[...child.getElementsByTagNameNS("http://schemas.openxmlformats.org/drawingml/2006/main","t")].map(n=>n.textContent||"").join("");
    if(t)runs.push('<w:r><w:t xml:space="preserve">'+esc(t)+'</w:t></w:r>');
   }else if(child.localName==="br")runs.push("<w:r><w:br/></w:r>");
  }
  if(!runs.length){const t=[...p.getElementsByTagNameNS("http://schemas.openxmlformats.org/drawingml/2006/main","t")].map(n=>n.textContent||"").join("");if(t)runs.push('<w:r><w:t xml:space="preserve">'+esc(t)+'</w:t></w:r>');}
  return "<w:p>"+runs.join("")+"</w:p>";
 };
 for(let si=0;si<slidePaths.length;si++){
  const path=slidePaths[si],xml=await pptxZip.file(path).async("text"),doc=new DOMParser().parseFromString(xml,"application/xml");
  if(doc.querySelector("parsererror"))throw Error("XML slide "+(si+1)+" tidak valid.");
  const tree=doc.getElementsByTagName("p:spTree")[0],relPath=path.replace("slides/","slides/_rels/")+".rels",relFile=pptxZip.file(relPath),relMap=new Map();
  if(relFile){const rd=new DOMParser().parseFromString(await relFile.async("text"),"application/xml");for(const r of [...rd.getElementsByTagName("Relationship")])relMap.set(r.getAttribute("Id"),r.getAttribute("Target"));}
  body.push('<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Slide '+(si+1)+'</w:t></w:r></w:p>');
  let hasContent=false;
  for(const shape of (tree?[...tree.children]:[])){
   if(shape.localName==="pic"){
    const blip=shape.getElementsByTagNameNS("http://schemas.openxmlformats.org/drawingml/2006/main","blip")[0],rid=blip?.getAttribute("r:embed"),target=relMap.get(rid);
    if(!target)continue;
    const mediaPath=norm("ppt/slides/"+target),source=pptxZip.file(mediaPath);if(!source)continue;
    const filename=mediaPath.split("/").pop(),extension=(filename.split(".").pop()||"png").toLowerCase(),mime=mimeByExt[extension]||"application/octet-stream";
    const bytes=await source.async("uint8array"),wordName="image"+relNo+"."+extension,relationshipId="rId"+relNo++;
    media.push({name:"word/media/"+wordName,bytes});rels.push('<Relationship Id="'+relationshipId+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/'+wordName+'"/>');contentTypes.set(extension,mime);
    const xfrm=shape.getElementsByTagNameNS("http://schemas.openxmlformats.org/drawingml/2006/main","xfrm")[0],off=xfrm?.getElementsByTagNameNS("http://schemas.openxmlformats.org/drawingml/2006/main","off")[0],size=xfrm?.getElementsByTagNameNS("http://schemas.openxmlformats.org/drawingml/2006/main","ext")[0];
    const x=Math.max(0,Number(off?.getAttribute("x"))||0),y=Math.max(0,Number(off?.getAttribute("y"))||0),cx=Math.max(914400,Number(size?.getAttribute("cx"))||2743200),cy=Math.max(914400,Number(size?.getAttribute("cy"))||1828800);
    const anchor='<wp:anchor distT="0" distB="0" distL="114300" distR="114300" simplePos="0" relativeHeight="'+docPr+'" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>'+x+'</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>'+y+'</wp:posOffset></wp:positionV><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapSquare wrapText="bothSides"/><wp:docPr id="'+docPr+'" name="PowerPoint image '+docPr+'"/><wp:cNvGraphicFramePr/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="'+docPr+'" name="'+esc(filename)+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="'+relationshipId+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:anchor>';
    body.push('<w:p><w:r><w:drawing>'+anchor+'</w:drawing></w:r></w:p>');docPr++;hasContent=true;
   }else{
    const paras=[...shape.getElementsByTagNameNS("http://schemas.openxmlformats.org/drawingml/2006/main","p")];
    for(const p of paras){const out=paraFrom(p);if(out!=="<w:p></w:p>"){body.push(out);hasContent=true;}}
   }
  }
  if(!hasContent)body.push('<w:p><w:r><w:t>[Slide tanpa teks atau gambar yang dapat diekstrak]</w:t></w:r></w:p>');
  if(si<slidePaths.length-1)body.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
 }
 const z=new JSZip();
 z.file("[Content_Types].xml",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+[...contentTypes].map(([e,m])=>'<Default Extension="'+e+'" ContentType="'+m+'"/>').join("")+'<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
 z.file("_rels/.rels",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
 z.file("word/_rels/document.xml.rels",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+rels.join("")+'</Relationships>');
 z.file("word/document.xml",'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>'+body.join("")+'<w:sectPr><w:pgSz w:w="'+pageW+'" w:h="'+pageH+'"/><w:pgMar w:top="0" w:right="0" w:bottom="0" w:left="0" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr></w:body></w:document>');
 for(const item of media)z.file(item.name,item.bytes);
 return z.generateAsync({type:"blob"});
}

function wordsToGrid(words,pageWidth){
 const grouped=new Map(),valid=[];
 for(const w of words){
  if(!w.text||!w.text.trim()||(w.confidence??100)<20||!w.bbox)continue;
  const b=w.bbox;
  if(!Number.isFinite(b.x0)||!Number.isFinite(b.x1)||!Number.isFinite(b.y0)||!Number.isFinite(b.y1))continue;
  valid.push(w);
  const key=[w.block_num||0,w.par_num||0,w.line_num||0].join("-");
  if(!grouped.has(key))grouped.set(key,[]);
  grouped.get(key).push(w);
 }
 if(!valid.length)return [];
 const heights=valid.map(w=>Math.max(1,w.bbox.y1-w.bbox.y0)).sort((a,b)=>a-b);
 const medianHeight=heights[Math.floor(heights.length/2)]||10;
 const lines=[...grouped.values()]
  .map(line=>line.sort((a,b)=>a.bbox.x0-b.bbox.x0))
  .sort((a,b)=>a[0].bbox.y0-b[0].bbox.y0);
 const raw=lines.map(line=>{
  const cells=[];let current="",right=null,left=0;
  for(const w of line){
   const gap=right===null?0:w.bbox.x0-right;
   const charWidth=Math.max(3,(w.bbox.x1-w.bbox.x0)/Math.max(1,w.text.trim().length));
   const splitAt=Math.max(12,medianHeight*.9,charWidth*2.4);
   if(current&&gap>splitAt){
    cells.push({text:current.trim(),x:left,right});
    current=w.text.trim();left=w.bbox.x0;
   }else{
    if(!current)left=w.bbox.x0;
    current+=(current?" ":"")+w.text.trim();
   }
   right=w.bbox.x1;
  }
  if(current)cells.push({text:current.trim(),x:left,right});
  return cells;
 }).filter(row=>row.length);
 if(!raw.length)return [];
 const starts=raw.flatMap(row=>row.map(cell=>cell.x)).sort((a,b)=>a-b);
 const tolerance=Math.max(10,Math.min(36,Math.max(pageWidth*.008,medianHeight*1.35)));
 const anchors=[];
 for(const x of starts){
  let best=null,bestDistance=Infinity;
  for(const anchor of anchors){
   const d=Math.abs(anchor.mean-x);
   if(d<=tolerance&&d<bestDistance){best=anchor;bestDistance=d;}
  }
  if(best){best.values.push(x);best.mean=best.values.reduce((sum,v)=>sum+v,0)/best.values.length;}
  else anchors.push({mean:x,values:[x]});
 }
 anchors.sort((a,b)=>a.mean-b.mean);
 const rows=raw.map(line=>{
  const row=Array(anchors.length).fill("");
  for(const cell of line){
   const ranked=anchors.map((a,i)=>({i,d:Math.abs(a.mean-cell.x)})).sort((a,b)=>a.d-b.d);
   let chosen=ranked.find(candidate=>candidate.d<=tolerance&&row[candidate.i]==="");
   if(!chosen)chosen=ranked.find(candidate=>candidate.d<=tolerance);
   if(!chosen)chosen=ranked[0];
   if(chosen){
    const i=chosen.i;
    row[i]=row[i]?row[i]+" "+cell.text:cell.text;
   }
  }
  return row;
 }).filter(row=>row.some(Boolean));
 return rows;
}
function makeOcrWorker(language){
 return Tesseract.createWorker(language,1,{workerPath:"https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js",corePath:"https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1/tesseract-core.wasm.js",langPath:"https://tessdata.projectnaptha.com/4.0.0",logger:m=>{if(m.status==="recognizing text"){$("#progress-text").textContent="Mengenali teks "+Math.round((m.progress||0)*100)+"%";$("#progress-bar").style.width=(10+Math.round((m.progress||0)*65))+"%";}}});
}
function workbookFromOcr(pages,file,language){
 const wb=XLSX.utils.book_new();let totalRows=0,confidenceTotal=0,confidenceCount=0;
 pages.forEach(p=>{if(!p.rows.length)return;const aoa=p.rows.map(r=>Array.from({length:p.cols},(_,i)=>r[i]||"")),ws=XLSX.utils.aoa_to_sheet(aoa);ws["!cols"]=Array.from({length:p.cols},(_,i)=>({wch:Math.min(40,Math.max(12,...aoa.map(r=>String(r[i]||"").length+2)))}));XLSX.utils.book_append_sheet(wb,ws,("Halaman "+p.page).slice(0,31));totalRows+=p.rows.length;confidenceTotal+=p.confidence;confidenceCount++;});
 if(!confidenceCount)throw Error("Tidak ada teks yang cukup jelas terdeteksi. Coba dokumen yang lebih tajam atau tidak miring.");
 const info=XLSX.utils.aoa_to_sheet([["Informasi ekstraksi","Nilai"],["File sumber",file.name],["Bahasa OCR",language],["Halaman diproses",pages.map(p=>p.page).join(", ")],["Total baris",totalRows],["Keyakinan rata-rata OCR",Math.round(confidenceTotal/confidenceCount)+"%"],["Catatan","Setiap halaman menjadi sheet tersendiri. Kolom diperkirakan dari posisi teks; garis tabel, merged cells, warna, rumus, format angka dan layout asli tidak dipulihkan. OCR dapat keliru membaca angka atau karakter."]]);
 XLSX.utils.book_append_sheet(wb,info,"Ringkasan OCR");return {wb,rows:totalRows,pages:confidenceCount,confidence:Math.round(confidenceTotal/confidenceCount),dataPages:pages};
}
async function ocrToWorkbook(file,language){
 const worker=await makeOcrWorker(language);
 try{const result=await worker.recognize(file,{rotateAuto:true}),rows=wordsToGrid(result.data.words||[],result.data.imageSize?.width||3000);if(!rows.length)throw Error("Tidak ada teks yang cukup jelas terdeteksi. Coba gambar lebih tajam, terang, dan tidak miring.");const cols=Math.max(1,...rows.map(r=>r.length));const out=workbookFromOcr([{page:1,rows,cols,confidence:Math.round(result.data.confidence||0)}],file,language);return {...out,cols};}
 finally{await worker.terminate();}
}
function nativePdfRows(textContent){
 const items=(textContent.items||[]).filter(x=>x.str&&x.str.trim()&&x.transform).map(x=>({text:x.str.trim(),x:x.transform[4],y:x.transform[5],width:Math.max(1,x.width||x.str.length*4)})).sort((a,b)=>b.y-a.y||a.x-b.x);
 const lines=[];
 for(const item of items){let line=lines.find(l=>Math.abs(l.y-item.y)<=2.8);if(!line){line={y:item.y,items:[]};lines.push(line);}line.items.push(item);}
 lines.sort((a,b)=>b.y-a.y);
 const synthetic=[];let lineNo=0;
 for(const line of lines){lineNo++;line.items.sort((a,b)=>a.x-b.x);for(const item of line.items){synthetic.push({text:item.text,block_num:1,par_num:1,line_num:lineNo,confidence:100,bbox:{x0:item.x,x1:item.x+item.width,y0:-line.y,y1:-line.y+10}});}}
 return wordsToGrid(synthetic,Math.max(600,...items.map(x=>x.x+x.width)));
}
async function pdfToWorkbook(doc,file,language,scale,pageIndexes){
 const pages=[];let worker=null;
 try{
  for(let i=0;i<pageIndexes.length;i++){
   await yieldUI();const pageNo=pageIndexes[i]+1;$("#progress-text").textContent="Membaca halaman "+pageNo+" dari "+pageIndexes.length+"…";$("#progress-bar").style.width=Math.round((i/pageIndexes.length)*80)+"%";
   const page=await doc.getPage(pageNo),native=await page.getTextContent(),nativeChars=(native.items||[]).reduce((n,x)=>n+(x.str||"").trim().length,0);
   let rows=[],confidence=100;
   if(nativeChars>=15){rows=nativePdfRows(native);}
   if(!rows.length){
    if(!worker){if(!window.Tesseract)throw Error("Library OCR belum termuat. Periksa koneksi internet dan muat ulang aplikasi.");$("#progress-text").textContent="Memuat mesin OCR…";worker=await makeOcrWorker(language);}
    const canvas=await canvasPage(doc,pageNo,scale);
    try{const result=await worker.recognize(canvas,{rotateAuto:true});rows=wordsToGrid(result.data.words||[],canvas.width);confidence=Math.round(result.data.confidence||0);}
    finally{canvas.width=1;canvas.height=1;}
   }
   const cols=Math.max(1,...rows.map(r=>r.length));pages.push({page:pageNo,rows,cols,confidence});
  }
 }finally{if(worker)await worker.terminate();}
 return workbookFromOcr(pages,file,language);
}

async function pdfToSearchablePdf(file,language,scale,pageIndexes){
 const doc=await pdfjs(file),out=await PDFLib.PDFDocument.load(await file.arrayBuffer(),{throwOnInvalidObject:false,updateMetadata:false});
 if(doc.numPages>100)throw Error("OCR PDF dibatasi maksimal 100 halaman. Pilih rentang halaman lebih kecil.");
 const font=await out.embedFont(PDFLib.StandardFonts.Helvetica),worker=await makeOcrWorker(language);let added=0,skipped=0;
 try{
  for(let i=0;i<pageIndexes.length;i++){
   await yieldUI();const pageNo=pageIndexes[i]+1;$("#progress-text").textContent="OCR halaman "+pageNo+" dari "+pageIndexes.length+"…";$("#progress-bar").style.width=Math.round((i/pageIndexes.length)*85)+"%";
   const sourcePage=await doc.getPage(pageNo),native=await sourcePage.getTextContent(),nativeChars=(native.items||[]).reduce((n,x)=>n+(x.str||"").trim().length,0);
   if(nativeChars>=15){skipped++;continue;}
   const canvas=await canvasPage(doc,pageNo,scale),viewport=sourcePage.getViewport({scale:canvas._renderScale});
   try{
    const result=await worker.recognize(canvas,{rotateAuto:true}),words=(result.data.words||[]).filter(w=>w.text&&w.text.trim()&&(w.confidence??100)>=25&&w.bbox),target=out.getPages()[pageNo-1];
    for(const word of words){
     const b=word.bbox,[x0,y0]=viewport.convertToPdfPoint(b.x0,b.y1),[x1,y1]=viewport.convertToPdfPoint(b.x1,b.y0),width=Math.abs(x1-x0),height=Math.abs(y1-y0),text=word.text.trim();
     if(!width||!height)continue;
     try{target.drawText(text,{x:Math.min(x0,x1),y:Math.min(y0,y1),size:Math.max(4,Math.min(48,height*.82)),font,opacity:0});added++;}
     catch(_){skipped++;}
    }
   }finally{canvas.width=1;canvas.height=1;}
  }
 }finally{await worker.terminate();}
 if(!added)throw Error("OCR tidak menghasilkan teks yang dapat ditambahkan. Periksa kualitas scan atau bahasa yang dipilih.");
 const bytes=await out.save({useObjectStreams:true,addDefaultPage:false,objectsPerTick:50});return {bytes,added,skipped,pages:pageIndexes.length};
}

function saveOcrPreviewPage(){
 if(!pendingOcr)return;
 const table=$("#ocr-preview-table");if(!table)return;
 const page=pendingOcr.pages.find(p=>p.page===previewPage);if(!page)return;
 const trs=[...table.querySelectorAll("tbody tr")];
 trs.forEach((tr,r)=>{const cells=[...tr.querySelectorAll("td")];page.rows[r]=Array.from({length:page.cols},(_,c)=>cells[c]?.textContent??"");});
}
function renderOcrPreviewPage(){
 if(!pendingOcr)return;
 const pageNo=Number($("#ocr-preview-page").value),page=pendingOcr.pages.find(p=>p.page===pageNo),table=$("#ocr-preview-table");previewPage=pageNo;
 table.replaceChildren();
 const thead=document.createElement("thead"),head=document.createElement("tr");
 for(let c=0;c<(page?.cols||1);c++){const th=document.createElement("th");th.textContent="Kolom "+(c+1);head.append(th);}
 thead.append(head);table.append(thead);
 const tbody=document.createElement("tbody");
 (page?.rows||[]).forEach((row,r)=>{const tr=document.createElement("tr");for(let c=0;c<(page?.cols||1);c++){const td=document.createElement("td");td.contentEditable="true";td.spellcheck=false;td.dataset.row=r;td.dataset.col=c;td.textContent=row[c]||"";tr.append(td);}tbody.append(tr);});
 table.append(tbody);
 $("#ocr-preview-page-info").textContent=page?(page.rows.length+" baris · "+page.cols+" kolom · keyakinan OCR "+page.confidence+"%"):"Halaman kosong atau tidak ada teks terdeteksi.";
}
function showOcrPreview(result,file,language){
 pendingOcr={pages:result.dataPages,file,language,tool:activeTool};previewPage=result.dataPages[0]?.page||0;
 $("#ocr-preview-page").replaceChildren();
 result.dataPages.forEach(p=>{const option=document.createElement("option");option.value=String(p.page);option.textContent="Halaman "+p.page;$("#ocr-preview-page").append(option);});
 $("#ocr-preview").hidden=false;$("#drop-zone").hidden=true;$("#file-list").hidden=true;optionsRow.hidden=true;customOptions.hidden=true;processingNote.hidden=true;$("#progress-wrap").hidden=true;processButton.hidden=true;$("#cancel-button").textContent="Tutup";
 renderOcrPreviewPage();say("Hasil siap ditinjau. Klik sel untuk mengedit teks atau angka sebelum ekspor.",true);
}
function exportOcrPreview(){
 if(!pendingOcr)return;
 saveOcrPreviewPage();
 const result=workbookFromOcr(pendingOcr.pages,pendingOcr.file,pendingOcr.language);
 const name=pendingOcr.tool==="pdf-xlsx"?pendingOcr.file.name.replace(/\.pdf$/i,"")+"_hasil-ocr.xlsx":pendingOcr.file.name.replace(/\.(jpe?g)$/i,"")+"_hasil-ocr.xlsx";
 XLSX.writeFile(result.wb,name);
 say("Excel berhasil dibuat dari "+result.pages+" halaman dan "+result.rows+" baris. Periksa kembali angka serta format hasil.",true);
}
function extractiveSummary(text,maxSentences=8){
 const stop=new Set("yang dan di ke dari untuk pada dengan adalah ini itu atau sebagai dalam akan dapat tidak juga lebih telah oleh agar jika karena saat para".split(" "));
 const sentences=String(text||"").replace(/\s+/g," ").match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[];
 if(sentences.length<=maxSentences)return sentences.join("\n\n");
 const words=String(text).toLowerCase().match(/[a-z0-9]{3,}/g)||[],freq=new Map();
 for(const w of words)if(!stop.has(w))freq.set(w,(freq.get(w)||0)+1);
 const max=Math.max(1,...freq.values()),ranked=sentences.map((s,i)=>{const terms=s.toLowerCase().match(/[a-z0-9]{3,}/g)||[],score=terms.reduce((n,w)=>n+(stop.has(w)?0:(freq.get(w)||0)/max),0)/Math.max(1,Math.sqrt(terms.length));return {s:s.trim(),i,score};}).sort((a,b)=>b.score-a.score).slice(0,maxSentences).sort((a,b)=>a.i-b.i);
 return ranked.map(x=>x.s).join("\n\n");
}
async function makeTextPdf(text,title){
 if(!window.jspdf?.jsPDF)throw Error("Library PDF generator belum termuat.");
 const {jsPDF}=window.jspdf,doc=new jsPDF({unit:"pt",format:"a4"}),margin=42,lineH=14,maxW=doc.internal.pageSize.getWidth()-margin*2;
 doc.setFont("helvetica","normal");doc.setFontSize(10);
 let y=margin;const lines=doc.splitTextToSize(String(text||"").replace(/\r/g,""),maxW);
 for(const line of lines){if(y>doc.internal.pageSize.getHeight()-margin){doc.addPage();y=margin;}doc.text(line,margin,y);y+=lineH;}
 return doc.output("arraybuffer");
}
async function extractPdfPlainText(file){
 const d=await pdfjs(file),parts=[];
 for(let n=1;n<=d.numPages;n++){await yieldUI();const p=await d.getPage(n),c=await p.getTextContent(),items=c.items.filter(x=>x.str&&x.str.trim());let line="",lastY=null;
 for(const it of items){const y=it.transform?.[5]??0;if(lastY!==null&&Math.abs(y-lastY)>3){parts.push(line.trim());line="";}line+=(line?" ":"")+it.str;lastY=y;}
 if(line.trim())parts.push(line.trim());parts.push("\n---\n");}
 return parts.join("\n");
}

async function doRun(){
if(busy||!selectedFiles.length)return;busy=true;processButton.disabled=true;$("#progress-wrap").hidden=false;$("#progress-bar").style.width="4%";$("#progress-text").textContent="Menyiapkan…";say("");
const f=selectedFiles[0];
try{
 await yieldUI();
 if(selectedFiles.reduce((n,x)=>n+x.size,0)>LIMITS.total)throw Error("Total file terlalu besar untuk diproses sekaligus.");
if(["merge","split","extract","remove","organize","page-numbers","watermark","crop-pdf","compare-pdf","pdf-forms","edit-pdf","sign-pdf","pdf-pptx","pdf-summary","redact-pdf","rotate","images","scan-pdf","docx-pdf","xlsx-pdf","pptx-pdf","html-pdf","pdf-docx","pdf-markdown","info","pdf-images","compress","repair","pdf-ocr"].includes(activeTool)&&!window.PDFLib)throw Error("Library PDF belum termuat.");
if(["docx-txt","docx-html","docx-pdf"].includes(activeTool)&&!window.mammoth)throw Error("Library Word belum termuat.");
if(["xlsx-csv","xlsx-json","csv-xlsx","xlsx-merge","jpg-xlsx","pdf-xlsx","xlsx-pdf"].includes(activeTool)&&!window.XLSX)throw Error("Library Excel belum termuat. Periksa koneksi internet atau muat ulang aplikasi.");
if(["pdf-images","txt-docx","pptx-txt","pptx-docx","pptx-pdf","html-pdf","pdf-docx","pdf-markdown","image-convert","heic-jpeg","webp-jpeg","make-zip"].includes(activeTool)&&!window.JSZip)throw Error("Library ZIP belum termuat. Periksa koneksi internet atau muat ulang aplikasi.");
 if(activeTool==="jpg-xlsx"&&!window.Tesseract)throw Error("Library OCR belum termuat. Periksa koneksi internet dan muat ulang aplikasi.");
if(activeTool==="compare-pdf"){
 const a=await pdf(selectedFiles[0]),b=await pdf(selectedFiles[1]),ap=a.getPages(),bp=b.getPages();
 const lines=["PDF COMPARISON","File A: "+selectedFiles[0].name,"File B: "+selectedFiles[1].name,"Halaman A: "+ap.length,"Halaman B: "+bp.length,""];
 const max=Math.max(ap.length,bp.length);let changed=0;
 for(let i=0;i<max;i++){const x=ap[i],y=bp[i];if(!x||!y){lines.push("Halaman "+(i+1)+": hanya ada pada satu dokumen");changed++;continue;}const xs=x.getSize(),ys=y.getSize(),same=Math.abs(xs.width-ys.width)<0.1&&Math.abs(xs.height-ys.height)<0.1;if(!same)changed++;lines.push("Halaman "+(i+1)+": "+(same?"ukuran sama":"ukuran berbeda")+" | A "+xs.width.toFixed(1)+"×"+xs.height.toFixed(1)+" pt | B "+ys.width.toFixed(1)+"×"+ys.height.toFixed(1));}
 download(lines.join("\n"),"pdf-comparison.txt","text/plain;charset=utf-8");say("Perbandingan struktur selesai. "+changed+" halaman memiliki perbedaan jumlah/ukuran. Ini belum membandingkan perubahan visual atau teks.",true);
}
else if(activeTool==="remove"){const src=await pdf(f),ix=ranges(rangeInput.value,src.getPageCount()),drop=new Set(ix);if(drop.size>=src.getPageCount())throw Error("Tidak boleh menghapus seluruh halaman PDF.");const out=await PDFLib.PDFDocument.create(),keep=src.getPageIndices().filter(i=>!drop.has(i));(await out.copyPages(src,keep)).forEach(p=>out.addPage(p));download(await out.save(),"pages-removed.pdf","application/pdf");say(ix.length+" halaman dihapus; "+keep.length+" halaman dipertahankan.",true);}
else if(activeTool==="organize"){const src=await pdf(f),order=$("#page-order").value.split(",").map(x=>Number(x.trim()));if(order.length!==src.getPageCount()||order.some(n=>!Number.isInteger(n)||n<1||n>src.getPageCount())||new Set(order).size!==src.getPageCount())throw Error("Urutan harus memuat setiap nomor halaman tepat satu kali, dari 1 sampai "+src.getPageCount()+".");const out=await PDFLib.PDFDocument.create();(await out.copyPages(src,order.map(n=>n-1))).forEach(p=>out.addPage(p));download(await out.save(),"organized-pages.pdf","application/pdf");say("Urutan "+order.join(", ")+" berhasil diterapkan.",true);}
else if(activeTool==="page-numbers"){const src=await pdf(f),font=await src.embedFont(PDFLib.StandardFonts.Helvetica),sz=Math.max(6,Math.min(36,Number($("#number-size").value)||10)),pos=$("#number-position").value;src.getPages().forEach((p,i)=>{const {width,height}=p.getSize(),w=font.widthOfTextAtSize(String(i+1),sz),x=pos.endsWith("left")?24:pos.endsWith("right")?width-w-24:(width-w)/2,y=pos.startsWith("top")?height-28:18;p.drawText(String(i+1),{x,y,size:sz,font,color:PDFLib.rgb(.25,.28,.34)});});download(await src.save(),"numbered-"+f.name,"application/pdf");say("Nomor halaman ditambahkan ke "+src.getPageCount()+" halaman.",true);}
else if(activeTool==="watermark"){const label=$("#watermark-text").value.trim();if(!label)throw Error("Masukkan teks watermark.");const src=await pdf(f),font=await src.embedFont(PDFLib.StandardFonts.HelveticaBold),sz=Math.max(10,Math.min(100,Number($("#watermark-size").value)||48)),opacity=Math.max(.05,Math.min(.8,Number($("#watermark-opacity").value)||.2));src.getPages().forEach(p=>{const {width,height}=p.getSize(),tw=font.widthOfTextAtSize(label,sz);p.drawText(label,{x:Math.max(12,(width-tw)/2),y:height/2,size:sz,font,color:PDFLib.rgb(.55,.55,.55),opacity,rotate:PDFLib.degrees(-30)});});download(await src.save(),"watermarked-"+f.name,"application/pdf");say("Watermark teks diterapkan ke "+src.getPageCount()+" halaman.",true);}
else if(activeTool==="crop-pdf"){const src=await pdf(f),l=Math.max(0,Number($("#crop-left").value)||0),b=Math.max(0,Number($("#crop-bottom").value)||0),r=Math.max(0,Number($("#crop-right").value)||0),t=Math.max(0,Number($("#crop-top").value)||0);src.getPages().forEach((p,i)=>{const {width,height}=p.getSize();if(l+r>=width||b+t>=height)throw Error("Margin crop terlalu besar pada halaman "+(i+1)+".");p.setCropBox(l,b,width-l-r,height-b-t);});download(await src.save(),"cropped-"+f.name,"application/pdf");say("Crop box diterapkan pada semua halaman. Konten asli tidak dihapus; crop mengubah area tampilan/print.",true);}
else if(activeTool==="redact-pdf"){const doc=await pdfjs(f),src=await pdf(f),ix=rangeInput.value.trim()?ranges(rangeInput.value,doc.numPages):Array.from({length:doc.numPages},(_,i)=>i),out=await PDFLib.PDFDocument.create(),x=Number($("#redact-x").value)||0,y=Number($("#redact-y").value)||0,w=Number($("#redact-w").value)||0,h=Number($("#redact-h").value)||0;if(w<=0||h<=0)throw Error("Lebar dan tinggi area redaksi harus lebih dari nol.");for(let i=0;i<doc.numPages;i++){await yieldUI();const page=await doc.getPage(i+1),canvas=await canvasPage(doc,i+1,2),vp=page.getViewport({scale:canvas._renderScale}),ctx=canvas.getContext("2d",{alpha:false});if(!ctx)throw Error("Canvas tidak tersedia.");if(ix.includes(i)){const [left,top]=vp.convertToViewportPoint(x,y+h),[right,bottom]=vp.convertToViewportPoint(x+w,y);ctx.fillStyle="#000";ctx.fillRect(Math.min(left,right),Math.min(top,bottom),Math.abs(right-left),Math.abs(bottom-top));}const png=await out.embedPng(await new Promise(resolve=>canvas.toBlob(resolve,"image/png"))),original=src.getPages()[i].getSize(),target=out.addPage([original.width,original.height]);target.drawImage(png,{x:0,y:0,width:original.width,height:original.height});canvas.width=1;canvas.height=1;$("#progress-bar").style.width=Math.round((i+1)/doc.numPages*85)+"%";}download(await out.save(),"redacted-"+f.name,"application/pdf");say("Redaksi diterapkan pada "+ix.length+" halaman. Semua halaman telah dirasterisasi; teks, tautan, dan formulir tidak lagi dapat diedit/cari.",true);}
else if(activeTool==="pdf-forms"){const src=await pdf(f),form=src.getForm(),fields=form.getFields();if(!fields.length)throw Error("PDF ini tidak memiliki field formulir interaktif yang dikenali.");const lines=$("#form-values").value.split(/\r?\n/).filter(x=>x.trim());if(!lines.length)throw Error("Masukkan pasangan NamaField=Nilai.");let changed=0;for(const line of lines){const at=line.indexOf("=");if(at<1)throw Error("Format tidak valid: gunakan NamaField=Nilai.");const name=line.slice(0,at).trim(),value=line.slice(at+1).trim(),field=form.getFields().find(item=>item.getName()===name);if(!field)throw Error("Field tidak ditemukan: "+name);if(field.setText)field.setText(value);else if(field.check&&field.uncheck){if(value.toLowerCase()==="true")field.check();else field.uncheck();}else throw Error("Field "+name+" tidak didukung untuk pengisian otomatis.");changed++;}download(await src.save(),"filled-form-"+f.name,"application/pdf");say(changed+" field berhasil diisi.",true);}
else if(activeTool==="edit-pdf"){const label=$("#overlay-text").value.trim();if(!label)throw Error("Masukkan teks yang akan ditambahkan.");const src=await pdf(f),font=await src.embedFont(PDFLib.StandardFonts.Helvetica),pages=src.getPages(),raw=$("#overlay-pages").value.trim(),ix=raw?ranges(raw,pages.length):pages.map((_,i)=>i),x=Number($("#overlay-x").value)||40,y=Number($("#overlay-y").value)||40,sz=Math.max(6,Math.min(72,Number($("#overlay-size").value)||14));ix.forEach(i=>pages[i].drawText(label,{x,y,size:sz,font,color:PDFLib.rgb(.1,.1,.1)}));download(await src.save(),"edited-"+f.name,"application/pdf");say("Teks tambahan ditempatkan pada "+ix.length+" halaman. Konten lama tidak diedit secara langsung.",true);}
else if(activeTool==="sign-pdf"){const name=$("#signature-name").value.trim();if(!name)throw Error("Masukkan nama tanda tangan.");const src=await pdf(f),pages=src.getPages(),n=Number($("#signature-page").value)||1;if(n<1||n>pages.length)throw Error("Nomor halaman tanda tangan tidak valid.");const page=pages[n-1],font=await src.embedFont(PDFLib.StandardFonts.HelveticaOblique);page.drawText(name,{x:Number($("#signature-x").value)||40,y:Number($("#signature-y").value)||40,size:22,font,color:PDFLib.rgb(.08,.16,.42)});download(await src.save(),"signed-"+f.name,"application/pdf");say("Tanda tangan teks ditambahkan. Ini bukan tanda tangan digital tersertifikasi atau bukti autentikasi.",true);}
else if(activeTool==="pdf-summary"){const text=await extractPdfPlainText(f);if(!text.trim())throw Error("PDF tidak memiliki lapisan teks. Jalankan OCR terlebih dahulu.");const summary=extractiveSummary(text,10);download("RINGKASAN EKSTRAKTIF\n\n"+summary+"\n\nCatatan: ringkasan ini dipilih dari kalimat sumber secara lokal, bukan hasil AI generatif. Periksa dokumen asli untuk konteks lengkap.","ringkasan-"+f.name.replace(/\.pdf$/i,"")+".txt","text/plain;charset=utf-8");say("Ringkasan ekstraktif lokal berhasil dibuat. Periksa kembali konteks dan angka penting.",true);}
else if(activeTool==="pdf-pptx"){const PptxCtor=window.pptxgen||window.PptxGenJS;if(!PptxCtor)throw Error("Library PowerPoint belum termuat.");const text=await extractPdfPlainText(f),chunks=text.split(/\n---\n/).filter(x=>x.trim()),pptx=new PptxCtor();pptx.layout="LAYOUT_WIDE";chunks.forEach((chunk,i)=>{const slide=pptx.addSlide();slide.addText("Halaman "+(i+1),{x:.5,y:.25,w:12,h:.5,fontSize:20,bold:true});slide.addText(chunk,{x:.6,y:1,w:12,h:5.8,fontSize:13,breakLine:false,fit:"shrink"});});const blob=await pptx.write({outputType:"blob"});download(blob,f.name.replace(/\.pdf$/i,"")+".pptx","application/vnd.openxmlformats-officedocument.presentationml.presentation");say(chunks.length+" slide teks dibuat. Gambar dan layout PDF tidak direkonstruksi.",true);}
else if(activeTool==="scan-pdf"){const out=await PDFLib.PDFDocument.create();for(const file of selectedFiles){const buf=await file.arrayBuffer(),image=ext(file)==="png"?await out.embedPng(buf):await out.embedJpg(buf),page=out.addPage([image.width,image.height]);page.drawImage(image,{x:0,y:0,width:image.width,height:image.height});}download(await out.save(),"scans-to-pdf.pdf","application/pdf");say("PDF dibuat dari "+selectedFiles.length+" gambar scan; dimensi piksel sumber dipertahankan.",true);}
else if(activeTool==="pdf-docx"||activeTool==="pdf-markdown"){const text=await extractPdfPlainText(f);if(!text.trim())throw Error("PDF tidak memiliki lapisan teks. Jalankan OCR PDF terlebih dahulu untuk dokumen scan.");if(activeTool==="pdf-docx")download(await docxZip(text),f.name.replace(/\.pdf$/i,"")+".docx","application/vnd.openxmlformats-officedocument.wordprocessingml.document");else download("# "+f.name.replace(/\.pdf$/i,"")+"\n\n"+text,f.name.replace(/\.pdf$/i,"")+".md","text/markdown;charset=utf-8");say("Teks PDF berhasil diekspor. Tata letak, tabel, gambar, dan format kompleks tidak direkonstruksi.",true);}
else if(activeTool==="docx-pdf"){const res=await mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()});download(await makeTextPdf(res.value,f.name),f.name.replace(/\.docx$/i,"")+".pdf","application/pdf");say("PDF teks berhasil dibuat. Periksa ulang format, tabel, gambar, dan pemenggalan halaman.",true);}
else if(activeTool==="xlsx-pdf"){const wb=sheetBookFile===f&&sheetBook?sheetBook:XLSX.read(await f.arrayBuffer(),{type:"array",cellStyles:false,bookVBA:false}),name=$("#sheet-name").value||wb.SheetNames[0],ws=wb.Sheets[name];if(!ws)throw Error("Sheet tidak ditemukan.");const rows=XLSX.utils.sheet_to_csv(ws);download(await makeTextPdf(rows,name),name+".pdf","application/pdf");say("Sheet diekspor sebagai PDF teks. Styling, lebar kolom, grafik, dan format angka spreadsheet tidak dipertahankan.",true);}
else if(activeTool==="pptx-pdf"){const zip=await JSZip.loadAsync(f),paths=Object.keys(zip.files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a,b)=>Number(a.match(/slide(\d+)/)[1])-Number(b.match(/slide(\d+)/)[1]));if(!paths.length)throw Error("Tidak menemukan slide PPTX.");const sections=[];for(let i=0;i<paths.length;i++){const xml=await zip.file(paths[i]).async("text"),doc=new DOMParser().parseFromString(xml,"application/xml");sections.push("SLIDE "+(i+1)+"\n"+[...doc.getElementsByTagName("a:t")].map(n=>n.textContent).filter(Boolean).join("\n"));}download(await makeTextPdf(sections.join("\n\n"),f.name),f.name.replace(/\.pptx$/i,"")+".pdf","application/pdf");say("Teks "+paths.length+" slide diekspor. Desain, gambar, animasi, dan layout slide tidak direkonstruksi.",true);}
else if(activeTool==="html-pdf"){const raw=await f.text(),doc=new DOMParser().parseFromString(raw,"text/html"),txt=doc.body?.innerText||doc.documentElement.textContent||"";download(await makeTextPdf(txt,f.name),f.name.replace(/\.html?$/i,"")+".pdf","application/pdf");say("Teks HTML diekspor ke PDF. CSS, gambar, dan layout web tidak dipertahankan.",true);}
else if(activeTool==="merge"){const out=await PDFLib.PDFDocument.create();for(const file of selectedFiles){const src=await pdf(file);(await out.copyPages(src,src.getPageIndices())).forEach(p=>out.addPage(p));}download(await out.save(),"merged.pdf","application/pdf");}
else if(["split","extract"].includes(activeTool)){const src=await pdf(f),out=await PDFLib.PDFDocument.create(),ix=ranges(rangeInput.value,src.getPageCount());(await out.copyPages(src,ix)).forEach(p=>out.addPage(p));download(await out.save(),"selected-pages.pdf","application/pdf");}
else if(activeTool==="rotate"){const src=await pdf(f);src.getPages().forEach(p=>p.setRotation(PDFLib.degrees((p.getRotation().angle+90)%360)));download(await src.save(),"rotated.pdf","application/pdf");}
else if(activeTool==="images"){const out=await PDFLib.PDFDocument.create();for(const file of selectedFiles){const b=await file.arrayBuffer(),im=ext(file)==="png"?await out.embedPng(b):await out.embedJpg(b),p=out.addPage([im.width,im.height]);p.drawImage(im,{x:0,y:0,width:im.width,height:im.height});}download(await out.save(),"images-to-pdf.pdf","application/pdf");}
else if(activeTool==="info"){const src=await pdf(f);say("PDF valid · "+src.getPageCount()+" halaman · "+size(f.size),true);}
else if(activeTool==="pdf-images"){const doc=await pdfjs(f);if(doc.numPages>250)throw Error("Ekspor gambar dibatasi maksimal 250 halaman per proses.");const ix=rangeInput.value.trim()?ranges(rangeInput.value,doc.numPages):Array.from({length:doc.numPages},(_,i)=>i),fmt=$("#image-format").value,scale=+$("#image-scale").value,zip=new JSZip();for(let i=0;i<ix.length;i++){await yieldUI();const c=await canvasPage(doc,ix[i]+1,scale),blob=await new Promise(r=>c.toBlob(r,fmt,1));if(!blob)throw Error("Gagal merender halaman.");zip.file("page-"+(ix[i]+1)+"."+(fmt==="image/png"?"png":"jpg"),blob);c.width=1;c.height=1;$("#progress-bar").style.width=Math.round((i+1)/ix.length*80)+"%";}download(await zip.generateAsync({type:"blob"}),"pdf-pages.zip","application/zip");say("Berhasil mengekspor "+ix.length+" halaman dalam "+fmt.split("/")[1].toUpperCase()+".",true);}
else if(activeTool==="compress"){const source=await PDFLib.PDFDocument.load(await f.arrayBuffer(),{throwOnInvalidObject:false,updateMetadata:false});const bytes=await source.save({useObjectStreams:true,addDefaultPage:false,objectsPerTick:50,updateFieldAppearances:false});download(bytes,"compressed-"+f.name,"application/pdf");const delta=bytes.length-f.size,result=delta<0?"berkurang "+size(-delta):delta>0?"bertambah "+size(delta):"tetap";say("Optimasi selesai tanpa rasterisasi. Ukuran "+size(f.size)+" → "+size(bytes.length)+" ("+result+"). Kualitas visual dan lapisan teks dipertahankan sejauh struktur sumber memungkinkan.",true);}
else if(activeTool==="repair"){let repaired;try{repaired=await PDFLib.PDFDocument.load(await f.arrayBuffer(),{throwOnInvalidObject:false,updateMetadata:false,ignoreEncryption:false});}catch(error){throw Error("PDF tidak dapat dipulihkan oleh parser lokal. File mungkin terenkripsi, terpotong, atau rusak berat. File asli tidak diubah. Detail: "+(error?.message||"struktur tidak dapat dibaca."));}const pages=repaired.getPageCount();if(!pages)throw Error("Tidak ada halaman yang berhasil dipulihkan. File asli tidak diubah.");const bytes=await repaired.save({useObjectStreams:true,addDefaultPage:false,objectsPerTick:50,updateFieldAppearances:false});const check=await PDFLib.PDFDocument.load(bytes,{throwOnInvalidObject:true});if(check.getPageCount()!==pages)throw Error("Validasi hasil perbaikan gagal. File asli tetap aman.");download(bytes,"repaired-"+f.name,"application/pdf");say("Penyimpanan ulang dan validasi berhasil · "+pages+" halaman · "+size(f.size)+" → "+size(bytes.length)+". Ini memperbaiki struktur yang masih dapat dibaca, bukan menjamin pemulihan seluruh data yang hilang.",true);}
else if(activeTool==="docx-txt"){const res=await mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()});download(res.value,f.name.replace(/\.docx$/i,"")+".txt","text/plain;charset=utf-8");say("Teks berhasil diekstrak. Tata letak dan gambar tidak disertakan.",true);}
else if(activeTool==="docx-html"){const res=await mammoth.convertToHtml({arrayBuffer:await f.arrayBuffer()});const doc='<!doctype html><html lang="id"><meta charset="utf-8"><body>'+res.value+'</body></html>';download(doc,f.name.replace(/\.docx$/i,"")+".html","text/html;charset=utf-8");say("HTML berhasil dibuat. Tata letak kompleks mungkin berubah.",true);}
else if(activeTool==="txt-docx"){const text=await f.text();download(await docxZip(text),f.name.replace(/\.txt$/i,"")+".docx","application/vnd.openxmlformats-officedocument.wordprocessingml.document");say("Dokumen DOCX berhasil dibuat dari teks biasa.",true);}
else if(activeTool==="jpg-xlsx"){const lang=$("#ocr-language").value;$("#progress-text").textContent="Memuat mesin OCR…";const out=await ocrToWorkbook(f,lang);showOcrPreview(out,f,lang);}
else if(activeTool==="pdf-xlsx"){const lang=$("#ocr-language").value,scale=+$("#pdf-ocr-scale").value,doc=await pdfjs(f);if(doc.numPages>100)throw Error("PDF OCR dibatasi maksimal 100 halaman per dokumen. Pilih rentang halaman yang lebih kecil.");const ix=rangeInput.value.trim()?ranges(rangeInput.value,doc.numPages):Array.from({length:doc.numPages},(_,i)=>i);if(ix.length>20)throw Error("Maksimal 20 halaman OCR per proses agar browser tidak kehabisan memori. Pilih rentang halaman lebih kecil.");$("#progress-text").textContent="Menyiapkan mesin OCR…";const out=await pdfToWorkbook(doc,f,lang,scale,ix);showOcrPreview(out,f,lang);}
 else if(activeTool==="pdf-ocr"){const lang=$("#ocr-language").value,scale=+$("#searchable-ocr-scale").value,doc=await pdfjs(f);if(doc.numPages>100)throw Error("PDF OCR dibatasi maksimal 100 halaman per dokumen.");const ix=rangeInput.value.trim()?ranges(rangeInput.value,doc.numPages):Array.from({length:doc.numPages},(_,i)=>i);if(ix.length>20)throw Error("Maksimal 20 halaman OCR per proses. Pilih rentang halaman lebih kecil.");const result=await pdfToSearchablePdf(f,lang,scale,ix);download(result.bytes,f.name.replace(/\.pdf$/i,"")+"_searchable.pdf","application/pdf");say("OCR selesai · "+result.added+" potongan teks ditambahkan · "+result.skipped+" dilewati (termasuk halaman yang sudah memiliki teks). Tampilan halaman scan dipertahankan.",true);}
else if(activeTool==="xlsx-csv"||activeTool==="xlsx-json"){const wb=sheetBookFile===f&&sheetBook?sheetBook:XLSX.read(await f.arrayBuffer(),{type:"array",cellStyles:false,bookVBA:false}),name=$("#sheet-name").value||wb.SheetNames[0],ws=wb.Sheets[name];if(!ws)throw Error("Sheet tidak ditemukan.");if(activeTool==="xlsx-csv")download(XLSX.utils.sheet_to_csv(ws),name+".csv","text/csv;charset=utf-8");else download(JSON.stringify(XLSX.utils.sheet_to_json(ws,{defval:null}),null,2),name+".json","application/json");say("Sheet "+name+" berhasil diekspor.",true);}
else if(activeTool==="csv-xlsx"){const wb=XLSX.read(await f.arrayBuffer(),{type:"string"});XLSX.writeFile(wb,f.name.replace(/\.(csv|txt)$/i,"")+".xlsx");say("Workbook Excel berhasil dibuat.",true);}
else if(activeTool==="xlsx-merge"){const out=XLSX.utils.book_new();for(let i=0;i<selectedFiles.length;i++){await yieldUI();const wb=XLSX.read(await selectedFiles[i].arrayBuffer(),{type:"array",cellStyles:false,bookVBA:false});wb.SheetNames.forEach((n,j)=>{let name=(selectedFiles[i].name.replace(/\.[^.]+$/,"")+"_"+n).slice(0,31),base=name,k=1;while(out.SheetNames.includes(name))name=(base.slice(0,27)+"_"+k++).slice(0,31);XLSX.utils.book_append_sheet(out,XLSX.utils.aoa_to_sheet(XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true})),name);});}XLSX.writeFile(out,"merged-workbooks.xlsx");say("Workbook digabungkan menjadi "+out.SheetNames.length+" sheet.",true);}
else if(activeTool==="pptx-docx"){const zip=await JSZip.loadAsync(f),paths=Object.keys(zip.files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a,b)=>Number(a.match(/slide(\d+)/)[1])-Number(b.match(/slide(\d+)/)[1]));if(!paths.length)throw Error("Tidak menemukan slide PPTX.");for(let i=0;i<paths.length;i++){await yieldUI();$("#progress-text").textContent="Merekonstruksi slide "+(i+1)+" dari "+paths.length+"…";}const blob=await pptxToDocxZip(zip,paths);download(blob,f.name.replace(/\.pptx$/i,"")+".docx","application/vnd.openxmlformats-officedocument.wordprocessingml.document");say("Berhasil membuat Word dari "+paths.length+" slide. Teks tetap dapat diedit; gambar menjadi objek Word yang dapat dipilih dan dipindahkan. Periksa kembali tata letak elemen kompleks.",true);}
else if(activeTool==="pptx-txt"){const zip=await JSZip.loadAsync(f),paths=Object.keys(zip.files).filter(n=>/^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a,b)=>Number(a.match(/slide(\d+)/)[1])-Number(b.match(/slide(\d+)/)[1]));if(!paths.length)throw Error("Tidak menemukan slide PPTX.");const lines=[];for(let i=0;i<paths.length;i++){const xml=await zip.file(paths[i]).async("text"),doc=new DOMParser().parseFromString(xml,"application/xml"),texts=[...doc.getElementsByTagName("a:t")].map(n=>n.textContent).filter(Boolean);lines.push("SLIDE "+(i+1)+"\n"+texts.join("\n"));}download(lines.join("\n\n"),f.name.replace(/\.pptx$/i,"")+".txt","text/plain;charset=utf-8");say("Teks dari "+paths.length+" slide berhasil diekstrak.",true);}
else if(activeTool==="image-convert"){const fmt=$("#image-output").value,q=+$("#image-quality").value,zip=new JSZip();for(const file of selectedFiles){await yieldUI();const url=URL.createObjectURL(file);try{const img=await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error("Gambar tidak dapat dibaca: "+file.name));im.src=url;}),pixels=img.naturalWidth*img.naturalHeight;if(pixels>32000000)throw Error("Resolusi gambar "+file.name+" terlalu besar (maksimum 32 megapiksel).");const c=document.createElement("canvas");c.width=img.naturalWidth;c.height=img.naturalHeight;const ctx=c.getContext("2d");if(!ctx)throw Error("Canvas tidak tersedia.");if(fmt==="image/jpeg"){ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);}ctx.drawImage(img,0,0);const blob=await new Promise(r=>c.toBlob(r,fmt,q));if(!blob)throw Error("Format gambar tidak didukung browser.");const suffix=fmt==="image/jpeg"?"jpg":fmt==="image/png"?"png":"webp";zip.file(file.name.replace(/\.[^.]+$/,"")+"."+suffix,blob);c.width=1;c.height=1;}finally{URL.revokeObjectURL(url);}}download(await zip.generateAsync({type:"blob"}),"converted-images.zip","application/zip");say("Berhasil mengonversi "+selectedFiles.length+" gambar.",true);}
else if(activeTool==="heic-jpeg"){
 if(typeof window.heic2any!=="function")throw Error("Mesin konversi HEIC belum termuat. Periksa koneksi internet, lalu muat ulang halaman.");
 const zip=new JSZip();
 for(let i=0;i<selectedFiles.length;i++){
  await yieldUI();const file=selectedFiles[i];$("#progress-text").textContent="Mengonversi HEIC "+(i+1)+" dari "+selectedFiles.length+"…";
  let converted;
  try{converted=await window.heic2any({blob:file,toType:"image/jpeg",quality:1});}
  catch(error){throw Error("Gagal membaca "+file.name+". Pastikan file HEIC/HEIF valid dan tidak rusak. Detail: "+(error?.message||"codec tidak dapat membaca file."));}
  const outputs=Array.isArray(converted)?converted:[converted];
  if(!outputs.length)throw Error("Tidak ada gambar JPEG yang dihasilkan dari "+file.name+".");
  outputs.forEach((blob,index)=>{
   if(!(blob instanceof Blob)||blob.type!=="image/jpeg"||!blob.size)throw Error("Hasil konversi HEIC tidak valid untuk "+file.name+".");
   const base=file.name.replace(/\.(heic|heif)$/i,""),suffix=outputs.length>1?"-"+(index+1):"";
   zip.file(base+suffix+".jpg",blob);
  });
  $("#progress-bar").style.width=Math.round((i+1)/selectedFiles.length*80)+"%";
 }
 download(await zip.generateAsync({type:"blob"}),"heic-to-jpeg.zip","application/zip");
 say("Berhasil mengonversi "+selectedFiles.length+" file HEIC/HEIF ke JPEG kualitas maksimum. Hasil diunduh sebagai ZIP.",true);
}
else if(activeTool==="webp-jpeg"){
 const zip=new JSZip();
 for(let i=0;i<selectedFiles.length;i++){
  await yieldUI();const file=selectedFiles[i],url=URL.createObjectURL(file);$("#progress-text").textContent="Mengonversi WebP "+(i+1)+" dari "+selectedFiles.length+"…";
  try{
   const img=await new Promise((resolve,reject)=>{const el=new Image();el.onload=()=>resolve(el);el.onerror=()=>reject(Error("Browser tidak dapat membaca gambar WebP."));el.src=url;});
   const width=img.naturalWidth,height=img.naturalHeight;
   if(!width||!height)throw Error("Dimensi gambar WebP tidak valid: "+file.name+".");
   if(width*height>32000000)throw Error("Resolusi "+file.name+" melebihi batas aman 32 megapiksel.");
   const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
   const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas tidak tersedia untuk "+file.name+".");
   ctx.fillStyle="#fff";ctx.fillRect(0,0,width,height);ctx.drawImage(img,0,0,width,height);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",1));
   canvas.width=1;canvas.height=1;
   if(!blob||blob.type!=="image/jpeg"||!blob.size)throw Error("Browser gagal membuat JPEG dari "+file.name+".");
   zip.file(file.name.replace(/\.webp$/i,"")+".jpg",blob);
  }finally{URL.revokeObjectURL(url);}
  $("#progress-bar").style.width=Math.round((i+1)/selectedFiles.length*80)+"%";
 }
 download(await zip.generateAsync({type:"blob"}),"webp-to-jpeg.zip","application/zip");
 say("Berhasil mengonversi "+selectedFiles.length+" gambar WebP ke JPEG kualitas maksimum. Dimensi piksel dipertahankan.",true);
}
else if(activeTool==="make-zip"){const zip=new JSZip();selectedFiles.forEach(file=>zip.file(file.name,file));download(await zip.generateAsync({type:"blob",compression:"STORE"}),"files-archive.zip","application/zip");say(selectedFiles.length+" file berhasil dikemas.",true);}
$("#progress-bar").style.width="100%";$("#progress-text").textContent="Selesai";
}catch(e){console.error(e);say(e.message||"Gagal memproses file.");}
finally{busy=false;processButton.disabled=selectedFiles.length<(defs[activeTool].min||1);}
}
document.querySelectorAll(".tool-card").forEach(b=>b.addEventListener("click",()=>openTool(b.dataset.tool)));
document.querySelectorAll(".category").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".category").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".tool-card").forEach(x=>x.hidden=b.dataset.category!=="all"&&x.dataset.category!==b.dataset.category);}));
$("#ocr-preview-page").addEventListener("change",()=>{saveOcrPreviewPage();renderOcrPreviewPage();});$("#ocr-preview-export").addEventListener("click",exportOcrPreview);
$("#close-modal").onclick=closeTool;$("#cancel-button").onclick=closeTool;modal.addEventListener("click",e=>{if(e.target===modal)closeTool();});input.addEventListener("change",e=>addFiles(e.target.files));
const drop=$("#drop-zone");drop.addEventListener("dragover",e=>{e.preventDefault();drop.classList.add("dragover");});drop.addEventListener("dragleave",()=>drop.classList.remove("dragover"));drop.addEventListener("drop",e=>{e.preventDefault();drop.classList.remove("dragover");addFiles(e.dataTransfer.files);});
processButton.addEventListener("click",doRun);document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!modal.hidden)closeTool();});
})();