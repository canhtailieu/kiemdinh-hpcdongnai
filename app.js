/* =============================
   APP.JS (CHUNG)
   - Dùng cho PTN / Metering ...
   - KEY lấy từ window.APP_CONFIG.key
   ============================= */

(function(){
  const CFG = window.APP_CONFIG || {};
  const KEY = CFG.key || "dm_thiet_bi_v1";
  const IS_METER = !!CFG.meteringFields;

  /* ===== Toast ===== */
  function toast(msg, ok=true){
    const el = document.getElementById("toast");
    if(!el){ alert(msg); return; }
    el.textContent = msg;
    el.style.background = ok ? "#16a34a" : "#dc2626";
    el.style.opacity = "1";
    el.style.transform = "translateX(-50%) translateY(-6px)";
    clearTimeout(window.__tt);
    window.__tt = setTimeout(()=>{
      el.style.opacity="0";
      el.style.transform="translateX(-50%)";
    }, 1800);
  }

  /* ===== Load/Store ===== */
  function load(){
    try{
      const raw = localStorage.getItem(KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    }catch(e){
      console.error(e);
      toast("Lỗi đọc dữ liệu!", false);
      return [];
    }
  }
  function store(d){
    try{
      localStorage.setItem(KEY, JSON.stringify(d));
      return true;
    }catch(e){
      console.error(e);
      toast("Không lưu được (quota/localStorage)!", false);
      return false;
    }
  }

  /* ===== Date helpers ===== */
  function addMonths(s,m){
    if(!s || !m || m<=0) return "";
    const d = new Date(s+"T00:00:00");
    if(isNaN(d)) return "";
    const day = d.getDate();
    d.setMonth(d.getMonth()+Number(m));
    if(d.getDate() < day) d.setDate(0);
    return d.toISOString().slice(0,10);
  }
  function calcNext(i){
    return {
      kd: i.hasKD ? addMonths(i.lastKD, i.ckKD) : "",
      hc: i.hasHC ? addMonths(i.lastHC, i.ckHC) : "",
      tn: i.hasTN ? addMonths(i.lastTN, i.ckTN) : ""
    };
  }
  function nextWorstDate(n){
    const l=[n.kd,n.hc,n.tn].filter(Boolean).map(d=>new Date(d+"T00:00:00"));
    if(!l.length) return "";
    l.sort((a,b)=>a-b);
    return l[0].toISOString().slice(0,10);
  }
  function statusBadge(it,nextWorst){
    if(it && it.kdConfirmDate){
      return '<span class="status done">ĐÃ KIỂM ĐỊNH</span>';
    }
    if(!nextWorst) return '<span class="muted">—</span>';
    const t=new Date(); t.setHours(0,0,0,0);
    const d=new Date(nextWorst+"T00:00:00");
    const diff=(d-t)/(1000*3600*24);
    if(diff<0) return '<span class="status bad">Quá hạn</span>';
    if(diff<=30) return '<span class="status warn">Sắp đến hạn</span>';
    return '<span class="status ok">OK</span>';
  }

  function typePills(i){
    const p=[];
    if(i.hasKD) p.push('<span class="pill kd">Kiểm định</span>');
    if(i.hasHC) p.push('<span class="pill hc">Hiệu chuẩn</span>');
    if(i.hasTN) p.push('<span class="pill tn">Thử nghiệm</span>');
    return p.join(" ");
  }
  function cyclesText(i){
    const a=[];
    if(i.hasKD && i.ckKD) a.push("KD: "+i.ckKD);
    if(i.hasHC && i.ckHC) a.push("HC: "+i.ckHC);
    if(i.hasTN && i.ckTN) a.push("TN: "+i.ckTN);
    return a.join("<br>");
  }
  function lastText(i){
    const a=[];
    if(i.hasKD && i.lastKD) a.push("KD: "+i.lastKD);
    if(i.hasHC && i.lastHC) a.push("HC: "+i.lastHC);
    if(i.hasTN && i.lastTN) a.push("TN: "+i.lastTN);
    return a.join("<br>");
  }
  function nextText(n){
    const a=[];
    if(n.kd) a.push("KD: "+n.kd);
    if(n.hc) a.push("HC: "+n.hc);
    if(n.tn) a.push("TN: "+n.tn);
    return a.join("<br>");
  }

  /* ===== Form helpers ===== */
  const $ = (id)=>document.getElementById(id);

  function numInt(v){
    const n = Number(v);
    if(!Number.isFinite(n) || n<0) return 0;
    return Math.floor(n);
  }
  function val(id){
    const el = $(id);
    return el ? (el.value||"").trim() : "";
  }

  function readForm(){
    const it = {
      ten: val("ten"),
      ma: val("ma"),
      soLuong: Math.max(1, numInt(($("soLuong")?.value)||1)),
      noiThucHien: val("noiThucHien"),
      noiDung: val("noiDung"),
      note: val("note"),
      tinhNang: val("tinhNang"),

      hasKD: !!$("hasKD")?.checked,
      hasHC: !!$("hasHC")?.checked,
      hasTN: !!$("hasTN")?.checked,

      ckKD: numInt($("ckKD")?.value),
      ckHC: numInt($("ckHC")?.value),
      ckTN: numInt($("ckTN")?.value),

      lastKD: ( $("lastKD")?.value || "" ).slice(0,10),
      lastHC: ( $("lastHC")?.value || "" ).slice(0,10),
      lastTN: ( $("lastTN")?.value || "" ).slice(0,10),

      // Theo dõi kết quả KD + file
      kdConfirmDate: null,
      kdResult: null,
      kdFileName: null,
      kdFileData: null
    };

    // Metering fields
    if(IS_METER){
      it.diemDo = val("diemDo");
      it.niemPhong = val("niemPhong");
      it.donViDoDem = val("donViDoDem");
    }
    return it;
  }

  function fillForm(it){
    if($("ten")) $("ten").value = it.ten || "";
    if($("ma")) $("ma").value = it.ma || "";
    if($("soLuong")) $("soLuong").value = it.soLuong || "";
    if($("noiThucHien")) $("noiThucHien").value = it.noiThucHien || "";
    if($("noiDung")) $("noiDung").value = it.noiDung || "";
    if($("note")) $("note").value = it.note || "";
    if($("tinhNang")) $("tinhNang").value = it.tinhNang || "";

    if($("hasKD")) $("hasKD").checked = !!it.hasKD;
    if($("hasHC")) $("hasHC").checked = !!it.hasHC;
    if($("hasTN")) $("hasTN").checked = !!it.hasTN;

    if($("ckKD")) $("ckKD").value = it.ckKD || "";
    if($("ckHC")) $("ckHC").value = it.ckHC || "";
    if($("ckTN")) $("ckTN").value = it.ckTN || "";

    if($("lastKD")) $("lastKD").value = it.lastKD || "";
    if($("lastHC")) $("lastHC").value = it.lastHC || "";
    if($("lastTN")) $("lastTN").value = it.lastTN || "";

    if(IS_METER){
      if($("diemDo")) $("diemDo").value = it.diemDo || "";
      if($("niemPhong")) $("niemPhong").value = it.niemPhong || "";
      if($("donViDoDem")) $("donViDoDem").value = it.donViDoDem || "";
    }
  }

  function resetForm(){
    fillForm({});
    if($("editingIndex")) $("editingIndex").value = -1;
  }

  function newItem(){
    resetForm();
    $("ten")?.focus();
    window.scrollTo({top:0,behavior:"smooth"});
  }

  /* ===== CRUD ===== */
  function save(){
    const it = readForm();

    if(!it.ten){
      toast("Vui lòng nhập Tên thiết bị", false);
      $("ten")?.focus();
      return;
    }
    if(!it.hasKD && !it.hasHC && !it.hasTN){
      toast("Chọn ít nhất 1 loại: KD/HC/TN", false);
      return;
    }

    const idx = Number($("editingIndex")?.value || -1);
    const data = load();

    if(idx>=0 && idx<data.length){
      const keep = data[idx] || {};
      // giữ lịch sử xác nhận/file nếu đã có
      it.kdConfirmDate = keep.kdConfirmDate || null;
      it.kdResult      = keep.kdResult || null;
      it.kdFileName    = keep.kdFileName || null;
      it.kdFileData    = keep.kdFileData || null;
      data[idx] = it;
    }else{
      data.push(it);
    }

    if(store(data)){
      toast(idx>=0 ? "Đã cập nhật thiết bị" : "Đã lưu thiết bị");
      render();
    }
  }

  function saveAndNew(){ save(); newItem(); }

  function editItem(i){
    const data = load();
    $("editingIndex").value = i;
    fillForm(data[i] || {});
    window.scrollTo({top:0,behavior:"smooth"});
  }

  function delItem(i){
    if(!confirm("Xoá thiết bị này?")) return;
    const data = load();
    data.splice(i,1);
    if(store(data)){
      toast("Đã xoá");
      render();
    }
  }

  function clearAll(){
    if(!confirm("Xoá toàn bộ danh mục?")) return;
    if(store([])){
      toast("Đã xoá tất cả");
      render();
    }
  }

  /* ===== Render ===== */
  function render(){
    const data = load();
    const q = ( $("q")?.value || "" ).toLowerCase();
    const tb = document.querySelector("#tbl tbody");
    if(!tb) return;

    tb.innerHTML = "";

    data
      .map((it,idx)=>({it,idx,next:calcNext(it)}))
      .filter(({it})=>{
        if(!q) return true;
        const blob = [it.ten,it.ma,it.tinhNang,it.note,it.noiDung,it.noiThucHien,it.diemDo,it.niemPhong,it.donViDoDem].join(" ").toLowerCase();
        return blob.includes(q);
      })
      .forEach(({it,idx,next},i)=>{
        const worst = nextWorstDate(next);

        const tr = document.createElement("tr");

        // nút file
        const fileBtn = it.kdFileName
          ? `<button class="b2" onclick="downloadKD(${idx})">⬇ Tải file</button>`
          : `<button class="b2" onclick="openKD(${idx})">📎 Tải file</button>`;

        // cell đặc thù metering
        const meterCell = IS_METER
          ? `<td style="white-space:pre-wrap">
              <b>Điểm đo:</b> ${(it.diemDo||"")}<br>
              <b>Niêm phong:</b> ${(it.niemPhong||"")}<br>
              <b>ĐV đo đếm:</b> ${(it.donViDoDem||"")}
            </td>`
          : "";

        // Render theo bảng của bạn (PTN bảng khác Metering)
        if(IS_METER){
          tr.innerHTML = `
            <td style="text-align:center"><input type="checkbox" class="rowSel" data-idx="${idx}"></td>
            <td style="text-align:center">${i+1}</td>
            <td><b>${it.ten||""}</b><div class="muted">${it.note||""}</div></td>
            <td>${it.ma||""}</td>
            ${meterCell}
            <td style="white-space:pre-wrap">${it.tinhNang||""}</td>
            <td>${typePills(it)}</td>
            <td>${cyclesText(it)}</td>
            <td>${lastText(it)}</td>
            <td>${nextText(next)}</td>
            <td>${statusBadge(it, worst)}</td>
            <td>
              <button class="b1" onclick="openKD(${idx})">✔ Xác nhận KD</button>
              ${fileBtn}
              <button class="b3" onclick="editItem(${idx})">Sửa</button>
              <button class="b2" onclick="delItem(${idx})">Xoá</button>
            </td>
          `;
        }else{
          // PTN: nếu bạn giữ bảng PTN cũ, nó vẫn chạy vì không phụ thuộc meteringCell
          tr.innerHTML = `
            <td class="col-sel" style="text-align:center"><input type="checkbox" class="rowSel" data-idx="${idx}"></td>
            <td class="col-stt" style="text-align:center">${i+1}</td>
            <td class="col-ten"><b>${it.ten||""}</b><div class="muted">${it.note||""}</div></td>
            <td class="col-ma">${it.ma||""}</td>
            <td class="col-tn" style="white-space:pre-wrap">${it.tinhNang||""}</td>
            <td class="col-type">${typePills(it)}</td>
            <td class="col-cyc">${cyclesText(it)}</td>
            <td class="col-last">${lastText(it)}</td>
            <td class="col-next">${nextText(next)}</td>
            <td class="col-status">${statusBadge(it, worst)}</td>
            <td class="col-act">
              <button class="b1" onclick="openKD(${idx})">✔ Xác nhận KD</button>
              ${fileBtn}
              <button class="b3" onclick="editItem(${idx})">Sửa</button>
              <button class="b2" onclick="delItem(${idx})">Xoá</button>
            </td>
          `;
        }

        tb.appendChild(tr);
      });
  }

  /* ===== CSV Export ===== */
  function exportCSV(){
    const data=load();
    const header = IS_METER
      ? ["STT","Tên thiết bị","Mã thiết bị","Số lượng","Điểm đo","Niêm phong","Đơn vị đo đếm","Nội dung","Nơi thực hiện","Tính năng","Áp dụng","Chu kỳ","Gần nhất","Kế hoạch tiếp theo","Ghi chú","Ngày KD xác nhận","Kết quả","Tệp"]
      : ["STT","Tên thiết bị","Mã thiết bị","Số lượng","Nội dung","Nơi thực hiện","Tính năng","Áp dụng","Chu kỳ","Gần nhất","Kế hoạch tiếp theo","Ghi chú","Ngày KD xác nhận","Kết quả","Tệp"];

    const rows=[header];

    data.forEach((it,idx)=>{
      const next=calcNext(it);
      const types=[it.hasKD?"KD":"",it.hasHC?"HC":"",it.hasTN?"TN":""].filter(Boolean).join(", ");
      const cycles=[(it.hasKD&&it.ckKD)?`KD:${it.ckKD}`:"",(it.hasHC&&it.ckHC)?`HC:${it.ckHC}`:"",(it.hasTN&&it.ckTN)?`TN:${it.ckTN}`:""].filter(Boolean).join(" | ");
      const lasts=[it.lastKD?`KD:${it.lastKD}`:"",it.lastHC?`HC:${it.lastHC}`:"",it.lastTN?`TN:${it.lastTN}`:""].filter(Boolean).join(" | ");
      const nexts=[next.kd?`KD:${next.kd}`:"",next.hc?`HC:${next.hc}`:"",next.tn?`TN:${next.tn}`:""].filter(Boolean).join(" | ");

      if(IS_METER){
        rows.push([
          idx+1, it.ten||"", it.ma||"", it.soLuong||1,
          it.diemDo||"", it.niemPhong||"", it.donViDoDem||"",
          it.noiDung||"", it.noiThucHien||"", it.tinhNang||"",
          types, cycles, lasts, nexts, it.note||"",
          it.kdConfirmDate||"", it.kdResult||"", it.kdFileName||""
        ]);
      }else{
        rows.push([
          idx+1, it.ten||"", it.ma||"", it.soLuong||1,
          it.noiDung||"", it.noiThucHien||"", it.tinhNang||"",
          types, cycles, lasts, nexts, it.note||"",
          it.kdConfirmDate||"", it.kdResult||"", it.kdFileName||""
        ]);
      }
    });

    downloadCSV(rows, "danh_muc_thiet_bi.csv");
  }

  function downloadCSV(rows,filename){
    const csv = rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");
    a.href=url; a.download=filename;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }

  /* ===== Kế hoạch năm (Excel/PDF) ===== */
  function toggleSelectAll(on){
    document.querySelectorAll(".rowSel").forEach(cb=>cb.checked=!!on);
  }

  function collectPlanRows(){
    const type = $("planType")?.value;
    const y = Number($("planYear")?.value);
    if(!y){ alert("Vui lòng nhập Năm kế hoạch"); return null; }

    const onlySel = !!$("onlySelected")?.checked;
    const picked = new Set(Array.from(document.querySelectorAll(".rowSel")).filter(cb=>cb.checked).map(cb=>Number(cb.dataset.idx)));
    const data = load();

    // Yêu cầu bạn: STT, Tên thiết bị, Mã, Số lượng, Nội dung, Tháng, Nơi thực hiện, Ghi chú
    const header = ["STT","Tên thiết bị","Mã thiết bị","Số lượng thiết bị","Nội dung thực hiện","Thời gian thực hiện (tháng)","Nơi thực hiện","Ghi chú"];
    const rows=[header];
    let stt=0;

    data.forEach((it,idx)=>{
      if(onlySel && !picked.has(idx)) return;

      const next = calcNext(it);
      const map = {
        kd:{applied:it.hasKD,next:next.kd,label:"Kiểm định"},
        hc:{applied:it.hasHC,next:next.hc,label:"Hiệu chuẩn"},
        tn:{applied:it.hasTN,next:next.tn,label:"Thử nghiệm"}
      };
      const m = map[type];
      if(!m || !m.applied || !m.next) return;

      const dt = new Date(m.next+"T00:00:00");
      if(dt.getFullYear() !== y) return;

      const thang = String(dt.getMonth()+1).padStart(2,"0");
      const nd = (it.noiDung||"").trim() || `Thực hiện ${m.label.toLowerCase()} định kỳ`;

      rows.push([++stt, it.ten||"", it.ma||"", it.soLuong||1, nd, thang, it.noiThucHien||"", it.note||""]);
    });

    if(stt===0){
      alert("Không có mục phù hợp tiêu chí để xuất.");
      return null;
    }
    return rows;
  }

  function exportPlanExcel(){
    const rows = collectPlanRows();
    if(!rows) return;

    const esc = (s)=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
    const tableXML = rows.map(r=>"<Row>"+r.map(c=>`<Cell><Data ss:Type="String">${esc(c)}</Data></Cell>`).join("")+"</Row>").join("");
    const xml = `<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="KeHoach">
    <Table>${tableXML}</Table>
  </Worksheet>
</Workbook>`;
    const blob=new Blob([xml],{type:"application/vnd.ms-excel"});
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);
    const y=$("planYear").value; const t=$("planType").value;
    a.download=`ke_hoach_${t}_${y}.xls`;
    document.body.appendChild(a); a.click(); a.remove();
  }

  function exportPlanPDF(){
    const rows = collectPlanRows();
    if(!rows) return;

    // PDF qua print HTML (giống bạn đang dùng): vẫn đảm bảo chạy mọi máy
    const typeText = {kd:"Kiểm định",hc:"Hiệu chuẩn",tn:"Thử nghiệm"}[$("planType").value] || "Kế hoạch";
    const y = $("planYear").value;

    const htmlRows = rows.map((r,i)=>`
      <tr>
        ${r.map((c,idx)=> i===0
          ? `<th style="border:1px solid #cfd6e4;padding:6px 8px;text-align:${idx===0?'center':'left'}">${c}</th>`
          : `<td style="border:1px solid #e5eaf3;padding:6px 8px;vertical-align:top">${c}</td>`
        ).join("")}
      </tr>
    `).join("");

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
      <title>Kế hoạch ${typeText} năm ${y}</title>
      <style>
        body{font-family:Arial,Helvetica,sans-serif;margin:24px;color:#0f172a}
        h2{margin:0 0 10px}
        .muted{color:#6b7280;margin-bottom:14px}
        table{border-collapse:collapse;width:100%;font-size:12px}
        tbody tr:nth-child(odd){background:#fafcff}
        @page{size:A4;margin:14mm}
      </style>
    </head>
    <body onload="window.print()">
      <h2>Kế hoạch ${typeText} năm ${y}</h2>
      <div class="muted">Xuất từ hệ thống quản lý kiểm định (toàn nhà máy)</div>
      <table>${htmlRows}</table>
    </body></html>`;

    const blob=new Blob([html],{type:"text/html"});
    const url=URL.createObjectURL(blob);
    window.open(url,"_blank");
  }

  /* ===== XÁC NHẬN KIỂM ĐỊNH + FILE ===== */
  let __kdIndex = -1;

  function openKD(idx){
    __kdIndex = idx;
    const data = load();
    const it = data[idx] || {};

    $("kdDate").value = it.kdConfirmDate || it.lastKD || "";
    $("kdResult").value = it.kdResult || "dat";
    $("kdFile").value = "";
    $("modalKD").style.display = "flex";
  }
  function closeKD(){
    __kdIndex = -1;
    $("modalKD").style.display = "none";
  }
  function applyKD(){
    if(__kdIndex < 0){ closeKD(); return; }

    const date = ($("kdDate").value || "").slice(0,10);
    if(!date){ alert("Vui lòng chọn Ngày kiểm định."); return; }

    const result = $("kdResult").value;
    const fileInput = $("kdFile");
    const file = fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;

    const data = load();
    const it = data[__kdIndex] || {};

    const persist = (fname, fdata)=>{
      it.kdConfirmDate = date;
      it.kdResult = result;

      // nếu có KD thì cập nhật luôn lastKD
      if(it.hasKD) it.lastKD = date;

      it.kdFileName = fname || it.kdFileName || null;
      it.kdFileData = fdata || it.kdFileData || null;

      data[__kdIndex] = it;
      if(store(data)){
        toast("Đã xác nhận kiểm định");
        render();
        closeKD();
      }
    };

    if(file){
      const reader = new FileReader();
      reader.onload = (ev)=>persist(file.name, ev.target.result);
      reader.onerror = ()=>alert("Không đọc được tệp.");
      reader.readAsDataURL(file);
    }else{
      persist(null, null);
    }
  }

  function downloadKD(idx){
    const data = load();
    const it = data[idx] || {};
    if(!it.kdFileData || !it.kdFileName){
      openKD(idx);
      return;
    }
    const a=document.createElement("a");
    a.href=it.kdFileData;
    a.download=it.kdFileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  /* ===== Bind globals for onclick ===== */
  window.newItem = newItem;
  window.resetForm = resetForm;
  window.save = save;
  window.saveAndNew = saveAndNew;
  window.editItem = editItem;
  window.delItem = delItem;
  window.clearAll = clearAll;

  window.exportCSV = exportCSV;
  window.toggleSelectAll = toggleSelectAll;
  window.exportPlanExcel = exportPlanExcel;
  window.exportPlanPDF = exportPlanPDF;

  window.openKD = openKD;
  window.closeKD = closeKD;
  window.applyKD = applyKD;
  window.downloadKD = downloadKD;

  /* ===== Shortcuts & init ===== */
  document.addEventListener("keydown",(e)=>{
    if((e.ctrlKey||e.metaKey) && e.key==="Enter"){ e.preventDefault(); save(); }
    if(e.key==="Escape"){
      const show = $("modalKD") && $("modalKD").style.display === "flex";
      if(show){ closeKD(); }
      else { e.preventDefault(); resetForm(); }
    }
  });

  window.addEventListener("load", ()=>{
    const today=new Date();
    if($("planYear")) $("planYear").value = today.getFullYear()+1;
    if($("q")) $("q").addEventListener("input", render);
    render();
  });

})();
