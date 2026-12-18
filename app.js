(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const modal = $("#tool-modal"), input = $("#file-input"), list = $("#file-list");
  const processButton = $("#process-button"), message = $("#modal-message");
  const rangeInput = $("#page-range"), optionsRow = $("#options-row");
  const customOptions = $("#custom-options"), processingNote = $("#processing-note");
  let activeTool = "merge", selectedFiles = [], busy = false;

  const definitions = {
    merge: {title:"Gabungkan PDF", description:"Pilih dua atau lebih file PDF. Urutan file di bawah menentukan urutan dokumen hasil.", accept:".pdf,application/pdf", multiple:true, range:false, min:2},
    split: {title:"Pisahkan PDF", description:"Pilih satu PDF dan tentukan rentang halaman yang ingin disimpan.", accept:".pdf,application/pdf", multiple:false, range:true, min:1},
    extract: {title:"Ekstrak halaman", description:"Simpan halaman pilihan dari satu PDF menjadi dokumen baru.", accept:".pdf,application/pdf", multiple:false, range:true, min:1},
    rotate: {title:"Putar PDF", description:"Putar seluruh halaman pada satu dokumen PDF sebesar 90 derajat.", accept:".pdf,application/pdf", multiple:false, range:false, min:1},
    images: {title:"Gambar ke PDF", description:"Pilih satu atau beberapa gambar JPG atau PNG untuk disusun menjadi PDF.", accept:"image/jpeg,image/png,.jpg,.jpeg,.png", multiple:true, range:false, min:1},
    info: {title:"Info PDF", description:"Lihat informasi dasar dokumen PDF tanpa mengunggahnya.", accept:".pdf,application/pdf", multiple:false, range:false, min:1},
    "pdf-images": {title:"PDF ke JPG / PNG", description:"Ubah halaman PDF menjadi gambar. Hasil beberapa halaman dikemas dalam satu file ZIP.", accept:".pdf,application/pdf", multiple:false, range:true, min:1, custom:"images"},
    compress: {title:"Kompres PDF", description:"Optimalkan ukuran dengan merender halaman menjadi gambar terkompresi.", accept:".pdf,application/pdf", multiple:false, range:false, min:1, custom:"compress"}
  };

  function formatSize(bytes) { return bytes < 1024*1024 ? (bytes/1024).toFixed(1)+" KB" : (bytes/1024/1024).toFixed(2)+" MB"; }
  function setMessage(text, success=false) { message.textContent=text; message.className="modal-message"+(success?" success":""); }
  function openTool(tool) {
    activeTool=tool; selectedFiles=[]; const d=definitions[tool];
    $("#modal-title").textContent=d.title; $("#modal-description").textContent=d.description;
    input.accept=d.accept; input.multiple=d.multiple; input.value="";
    optionsRow.hidden=!d.range; rangeInput.value="";
    customOptions.hidden=!d.custom; processingNote.hidden=!d.custom; customOptions.innerHTML=""; processingNote.textContent="";
    if(d.custom==="images"){
      customOptions.innerHTML='<label for="image-format">Format gambar</label><select id="image-format"><option value="image/jpeg">JPG (ukuran lebih kecil)</option><option value="image/png">PNG (tanpa kehilangan kualitas)</option></select><label for="image-scale">Resolusi render</label><select id="image-scale"><option value="1.5">Standar (1.5×)</option><option value="2" selected>Tinggi (2×)</option><option value="3">Sangat tinggi (3×)</option></select>';
      processingNote.textContent="Setiap halaman akan diekspor sebagai gambar. File hasil diunduh dalam ZIP. Resolusi tinggi membutuhkan memori lebih besar.";
    } else if(d.custom==="compress"){
      customOptions.innerHTML='<label for="compress-level">Tingkat kompresi</label><select id="compress-level"><option value="0.88|1.6">Ringan — kualitas tinggi</option><option value="0.74|1.25" selected>Seimbang — ukuran lebih kecil</option><option value="0.58|1">Kuat — file lebih kecil</option></select>';
      processingNote.textContent="PENTING: metode ini merasterisasi setiap halaman menjadi gambar. Teks tidak lagi dapat dipilih/dicari dan kualitas dapat berubah. Hasil tidak selalu lebih kecil, terutama untuk PDF berbasis teks.";
    }
    $("#accepted-types").textContent=tool==="images"?"JPG atau PNG · Diproses di browser":"PDF · Diproses di browser";
    $("#progress-wrap").hidden=true; setMessage(""); renderFiles(); modal.hidden=false; document.body.style.overflow="hidden";
  }
  function closeTool(){ if(busy)return; modal.hidden=true; document.body.style.overflow=""; }
  function renderFiles(){
    list.innerHTML="";
    selectedFiles.forEach((file,index)=>{
      const row=document.createElement("div"); row.className="file-item";
      const meta=document.createElement("div"); meta.className="file-meta";
      const badge=document.createElement("span"); badge.className="file-badge"; badge.textContent=file.type.includes("image")?"IMG":"PDF";
      const name=document.createElement("span"); name.className="file-name"; name.textContent=file.name;
      const size=document.createElement("span"); size.className="file-size"; size.textContent=formatSize(file.size);
      meta.append(badge,name,size);
      const remove=document.createElement("button"); remove.className="remove-file"; remove.type="button"; remove.textContent="×"; remove.setAttribute("aria-label","Hapus "+file.name);
      remove.addEventListener("click",()=>{selectedFiles.splice(index,1);renderFiles();});
      row.append(meta,remove);list.append(row);
    });
    processButton.disabled=selectedFiles.length<definitions[activeTool].min||busy;
  }
  function addFiles(files){
    const d=definitions[activeTool]; const incoming=Array.from(files);
    for(const file of incoming){
      const valid=activeTool==="images" ? /^image\/(jpeg|png)$/.test(file.type) : file.type==="application/pdf"||file.name.toLowerCase().endsWith(".pdf");
      if(!valid){setMessage("Format file tidak didukung: "+file.name);continue;}
      if(!d.multiple && selectedFiles.length) selectedFiles=[];
      if(selectedFiles.some(f=>f.name===file.name&&f.size===file.size))continue;
      selectedFiles.push(file);
    }
    renderFiles();
  }
  function parseRanges(value,total){
    if(!value.trim())throw new Error("Masukkan rentang halaman, contoh 1-3, 5.");
    const pages=new Set();
    for(const part of value.split(",")){
      const p=part.trim(); if(!p)continue;
      const m=p.match(/^(\d+)(?:\s*-\s*(\d+))?$/); if(!m)throw new Error("Format rentang halaman tidak valid.");
      const start=Number(m[1]),end=Number(m[2]||m[1]);
      if(start<1||end<start||end>total)throw new Error("Rentang halaman harus antara 1 dan "+total+".");
      for(let n=start;n<=end;n++)pages.add(n-1);
    }
    return [...pages].sort((a,b)=>a-b);
  }
  async function readPdf(file){return PDFLib.PDFDocument.load(await file.arrayBuffer(),{ignoreEncryption:false});}
  async function openPdfJs(file){
    if(!window.pdfjsLib)throw new Error("Library renderer PDF belum termuat. Muat ulang halaman dan coba lagi.");
    pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
    return pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;
  }
  function download(bytes,name,type="application/pdf"){
    const blob=new Blob([bytes],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");
    a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  async function renderPage(pdf,pageNumber,scale){
    const page=await pdf.getPage(pageNumber),viewport=page.getViewport({scale});
    const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d",{alpha:false});
    canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
    await page.render({canvasContext:ctx,viewport}).promise;
    return canvas;
  }
  async function exportImages(file){
    if(!window.JSZip)throw new Error("Library ZIP belum termuat. Periksa koneksi internet.");
    const pdf=await openPdfJs(file),indices=rangeInput.value.trim()?parseRanges(rangeInput.value,pdf.numPages):Array.from({length:pdf.numPages},(_,i)=>i);
    const format=$("#image-format").value,scale=Number($("#image-scale").value),ext=format==="image/png"?"png":"jpg",zip=new JSZip();
    for(let i=0;i<indices.length;i++){
      const pageNo=indices[i]+1,canvas=await renderPage(pdf,pageNo,scale);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,format,0.92));
      if(!blob)throw new Error("Gagal membuat gambar halaman "+pageNo+".");
      zip.file("halaman-"+String(pageNo).padStart(3,"0")+"."+ext,blob);
      canvas.width=1;canvas.height=1;
      $("#progress-bar").style.width=Math.round((i+1)/indices.length*85)+"%";
      $("#progress-text").textContent="Merender halaman "+(i+1)+" dari "+indices.length+"…";
    }
    const zipped=await zip.generateAsync({type:"blob",compression:"DEFLATE",compressionOptions:{level:5}});
    download(zipped,"pdf-images.zip","application/zip");
    return indices.length;
  }
  async function compressPdf(file){
    const [quality,scale]=($("#compress-level").value).split("|").map(Number);
    const source=await openPdfJs(file),out=await PDFLib.PDFDocument.create();
    for(let i=1;i<=source.numPages;i++){
      const canvas=await renderPage(source,i,scale),blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",quality));
      if(!blob)throw new Error("Gagal mengoptimalkan halaman "+i+".");
      const bytes=new Uint8Array(await blob.arrayBuffer()),image=await out.embedJpg(bytes);
      const page=out.addPage([image.width/scale,image.height/scale]);
      page.drawImage(image,{x:0,y:0,width:image.width/scale,height:image.height/scale});
      canvas.width=1;canvas.height=1;
      $("#progress-bar").style.width=Math.round(i/source.numPages*85)+"%";
      $("#progress-text").textContent="Mengoptimalkan halaman "+i+" dari "+source.numPages+"…";
    }
    const result=await out.save({useObjectStreams:true}),before=file.size,after=result.length;
    download(result,"compressed-"+file.name);
    return {before,after};
  }
  async function run(){
    if(busy||!selectedFiles.length)return;
    if(!window.PDFLib){setMessage("Library PDF belum berhasil dimuat. Periksa koneksi internet lalu muat ulang halaman.");return;}
    busy=true;processButton.disabled=true;$("#progress-wrap").hidden=false;$("#progress-bar").style.width="10%";$("#progress-text").textContent="Membaca file…";setMessage("");
    try{
      if(activeTool==="merge"){
        const out=await PDFLib.PDFDocument.create();
        for(let i=0;i<selectedFiles.length;i++){const src=await readPdf(selectedFiles[i]);const pages=await out.copyPages(src,src.getPageIndices());pages.forEach(p=>out.addPage(p));$("#progress-bar").style.width=Math.round(20+(i+1)/selectedFiles.length*65)+"%";}
        download(await out.save(), "merged-document.pdf");
      } else if(activeTool==="split"||activeTool==="extract"){
        const src=await readPdf(selectedFiles[0]);const indices=parseRanges(rangeInput.value,src.getPageCount());const out=await PDFLib.PDFDocument.create();
        const pages=await out.copyPages(src,indices);pages.forEach(p=>out.addPage(p));$("#progress-bar").style.width="85%";
        download(await out.save(),activeTool==="split"?"split-pages.pdf":"extracted-pages.pdf");
      } else if(activeTool==="rotate"){
        const src=await readPdf(selectedFiles[0]);src.getPages().forEach(page=>page.setRotation(PDFLib.degrees((page.getRotation().angle+90)%360)));
        download(await src.save(),"rotated-document.pdf");
      } else if(activeTool==="images"){
        const out=await PDFLib.PDFDocument.create();
        for(let i=0;i<selectedFiles.length;i++){
          const file=selectedFiles[i],bytes=await file.arrayBuffer();
          const image=file.type==="image/png"?await out.embedPng(bytes):await out.embedJpg(bytes);
          const page=out.addPage([image.width,image.height]);page.drawImage(image,{x:0,y:0,width:image.width,height:image.height});
          $("#progress-bar").style.width=Math.round(20+(i+1)/selectedFiles.length*65)+"%";
        }
        download(await out.save(), "images-to-pdf.pdf");
      } else if(activeTool==="pdf-images"){
        const count=await exportImages(selectedFiles[0]);
        setMessage("Berhasil mengekspor "+count+" halaman ke dalam file ZIP.",true);
      } else if(activeTool==="compress"){
        const sizes=await compressPdf(selectedFiles[0]),delta=((sizes.before-sizes.after)/sizes.before*100);
        setMessage(delta>0?"Selesai. Ukuran berubah dari "+formatSize(sizes.before)+" menjadi "+formatSize(sizes.after)+" (berkurang "+delta.toFixed(1)+"%).":"Selesai, tetapi hasil justru "+Math.abs(delta).toFixed(1)+"% lebih besar ("+formatSize(sizes.after)+"). File tetap diunduh; coba tingkat kompresi lain.",true);
      } else if(activeTool==="info"){
        const src=await readPdf(selectedFiles[0]);const pages=src.getPageCount();
        setMessage("Dokumen valid terbaca. Jumlah halaman: "+pages+". Ukuran file: "+formatSize(selectedFiles[0].size)+".",true);
        $("#progress-bar").style.width="100%";$("#progress-text").textContent="Pemeriksaan selesai";busy=false;processButton.disabled=false;return;
      }
      $("#progress-bar").style.width="100%";$("#progress-text").textContent="Selesai";
      if(activeTool!=="compress"&&activeTool!=="pdf-images")setMessage("Berhasil. File hasil sudah diunduh ke perangkat Anda.",true);
    }catch(error){console.error(error);setMessage(error.message||"Terjadi kesalahan saat memproses file.");}
    finally{busy=false;processButton.disabled=selectedFiles.length<definitions[activeTool].min;}
  }

  document.querySelectorAll(".tool-card").forEach(card=>card.addEventListener("click",()=>openTool(card.dataset.tool)));
  document.querySelectorAll(".category").forEach(btn=>btn.addEventListener("click",()=>{
    document.querySelectorAll(".category").forEach(b=>b.classList.toggle("active",b===btn));
    document.querySelectorAll(".tool-card").forEach(card=>card.hidden=btn.dataset.category!=="all"&&card.dataset.category!==btn.dataset.category);
  }));
  $("#close-modal").addEventListener("click",closeTool);$("#cancel-button").addEventListener("click",closeTool);
  modal.addEventListener("click",e=>{if(e.target===modal)closeTool();});
  input.addEventListener("change",e=>addFiles(e.target.files));
  const drop=$("#drop-zone");
  drop.addEventListener("dragover",e=>{e.preventDefault();drop.classList.add("dragover");});
  drop.addEventListener("dragleave",()=>drop.classList.remove("dragover"));
  drop.addEventListener("drop",e=>{e.preventDefault();drop.classList.remove("dragover");addFiles(e.dataTransfer.files);});
  processButton.addEventListener("click",run);
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!modal.hidden)closeTool();});
})();