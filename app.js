(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const modal = $("#tool-modal"), input = $("#file-input"), list = $("#file-list");
  const processButton = $("#process-button"), message = $("#modal-message");
  const rangeInput = $("#page-range"), optionsRow = $("#options-row");
  let activeTool = "merge", selectedFiles = [], busy = false;

  const definitions = {
    merge: {title:"Gabungkan PDF", description:"Pilih dua atau lebih file PDF. Urutan file di bawah menentukan urutan dokumen hasil.", accept:".pdf,application/pdf", multiple:true, range:false, min:2},
    split: {title:"Pisahkan PDF", description:"Pilih satu PDF dan tentukan rentang halaman yang ingin disimpan.", accept:".pdf,application/pdf", multiple:false, range:true, min:1},
    extract: {title:"Ekstrak halaman", description:"Simpan halaman pilihan dari satu PDF menjadi dokumen baru.", accept:".pdf,application/pdf", multiple:false, range:true, min:1},
    rotate: {title:"Putar PDF", description:"Putar seluruh halaman pada satu dokumen PDF sebesar 90 derajat.", accept:".pdf,application/pdf", multiple:false, range:false, min:1},
    images: {title:"Gambar ke PDF", description:"Pilih satu atau beberapa gambar JPG atau PNG untuk disusun menjadi PDF.", accept:"image/jpeg,image/png,.jpg,.jpeg,.png", multiple:true, range:false, min:1},
    info: {title:"Info PDF", description:"Lihat informasi dasar dokumen PDF tanpa mengunggahnya.", accept:".pdf,application/pdf", multiple:false, range:false, min:1}
  };

  function formatSize(bytes) { return bytes < 1024*1024 ? (bytes/1024).toFixed(1)+" KB" : (bytes/1024/1024).toFixed(2)+" MB"; }
  function setMessage(text, success=false) { message.textContent=text; message.className="modal-message"+(success?" success":""); }
  function openTool(tool) {
    activeTool=tool; selectedFiles=[]; const d=definitions[tool];
    $("#modal-title").textContent=d.title; $("#modal-description").textContent=d.description;
    input.accept=d.accept; input.multiple=d.multiple; input.value="";
    optionsRow.hidden=!d.range; rangeInput.value="";
    $("#accepted-types").textContent=tool==="images"?"JPG atau PNG · Diproses di browser": "PDF · Diproses di browser";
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
  function download(bytes,name,type="application/pdf"){
    const blob=new Blob([bytes],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");
    a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  async function run(){
    if(busy||!selectedFiles.length)return;
    if(!window.PDFLib){setMessage("Library PDF belum berhasil dimuat. Periksa koneksi internet lalu muat ulang halaman.");return;}
    busy=true;processButton.disabled=true;$("#progress-wrap").hidden=false;$("#progress-bar").style.width="15%";$("#progress-text").textContent="Membaca file…";setMessage("");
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
        download(await out.save(),"images-to-pdf.pdf");
      } else if(activeTool==="info"){
        const src=await readPdf(selectedFiles[0]);const pages=src.getPageCount();
        setMessage("Dokumen valid terbaca. Jumlah halaman: "+pages+". Ukuran file: "+formatSize(selectedFiles[0].size)+".",true);
        $("#progress-bar").style.width="100%";$("#progress-text").textContent="Pemeriksaan selesai";busy=false;processButton.disabled=false;return;
      }
      $("#progress-bar").style.width="100%";$("#progress-text").textContent="Selesai";setMessage("Berhasil. File hasil sudah diunduh ke perangkat Anda.",true);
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