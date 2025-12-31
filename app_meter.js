// ===== CONFIG =====
var CFG = window.APP_CONFIG || {};
var KEY = CFG.key || "dm_thiet_bi_meter_v1";

// ===== Toast =====
function toast(msg, ok){ if(ok===void 0) ok=true;
  var el = document.getElementById("toast");
  el.textContent = msg;
  el.style.background = ok ? "#16a34a" : "#dc2626";
  el.style.opacity = "1";
  el.style.transform = "translateX(-50%) translateY(-6px)";
  clearTimeout(window.__tt);
  window.__tt = setTimeout(function(){
    el.style.opacity = "0";
    el.style.transform = "translateX(-50%)";
  }, 1800);
}

// ===== Load/Store =====
function load(){
  try{
    var raw = localStorage.getItem(KEY);
    var arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  }catch(e){ console.error(e); toast("Lỗi đọc dữ liệu!", false); return []; }
}
function store(d){
  try{ localStorage.setItem(KEY, JSON.stringify(d)); return true; }
  catch(e){ console.error(e); toast("Không lưu được (quota/localStorage)!", false); return false; }
}

// ===== Helpers =====
function normMa(s){
  return String(s || "").trim().toLowerCase();
}

// ===== Date helpers =====
function addMonths(s,m){
  if(!s || !m || m<=0) return "";
  var d = new Date(s+"T00:00:00");
  if(isNaN(d)) return "";
  var day = d.getDate();
  d.setMonth(d.getMonth() + Number(m));
  if(d.getDate() < day) d.setDate(0);
  return d.toISOString().slice(0,10);
}
function calcNext(i){ return {
  kd: i.hasKD ? addMonths(i.lastKD, i.ckKD) : "",
  hc: i.hasHC ? addMonths(i.lastHC, i.ckHC) : "",
  tn: i.hasTN ? addMonths(i.lastTN, i.ckTN) : ""
};}
function nextWorstDate(n){
  var l=[n.kd,n.hc,n.tn].filter(Boolean).map(function(d){return new Date(d+"T00:00:00")});
  if(!l.length) return "";
  l.sort(function(a,b){return a-b});
  return l[0].toISOString().slice(0,10);
}
function statusBadge(it,nextWorst){
  if(it.kdConfirmDate){
    var kq = it.kdResult === "khongdat" ? " (KHÔNG ĐẠT)" : " (ĐẠT)";
    return '<span class="status done">ĐÃ KIỂM ĐỊNH'+kq+'</span>';
  }
  if(!nextWorst) return '<span class="muted">—</span>';
  var t=new Date(); t.setHours(0,0,0,0);
  var d=new Date(nextWorst+"T00:00:00");
  var diff=(d-t)/(1000*3600*24);
  if(diff<0) return '<span class="status bad">Quá hạn</span>';
  if(diff<=30) return '<span class="status warn">Sắp đến hạn</span>';
  return '<span class="status ok">OK</span>';
}
function typePills(i){
  var p=[];
  if(i.hasKD) p.push('<span class="pill kd">Kiểm định</span>');
  if(i.hasHC) p.push('<span class="pill hc">Hiệu chuẩn</span>');
  if(i.hasTN) p.push('<span class="pill tn">Thử nghiệm</span>');
  return p.join(" ");
}
function cyclesText(i){
  var a=[];
  if(i.hasKD && i.ckKD) a.push("KD: "+i.ckKD);
  if(i.hasHC && i.ckHC) a.push("HC: "+i.ckHC);
  if(i.hasTN && i.ckTN) a.push("TN: "+i.ckTN);
  return a.join("<br>");
}
function lastText(i){
  var a=[];
  if(i.hasKD && i.lastKD) a.push("KD: "+i.lastKD);
  if(i.hasHC && i.lastHC) a.push("HC: "+i.lastHC);
  if(i.hasTN && i.lastTN) a.push("TN: "+i.lastTN);
  return a.join("<br>");
}
function nextText(n){
  var a=[];
  if(n.kd) a.push("KD: "+n.kd);
  if(n.hc) a.push("HC: "+n.hc);
  if(n.tn) a.push("TN: "+n.tn);
  return a.join("<br>");
}
function loaiDoDemText(v){
  var map = {
    congto:"Công tơ",
    ct:"CT đo đếm",
    tu:"TU đo đếm",
    datalogger:"Bộ thu thập/Datalogger",
    mdms:"Hệ thống/MDMS",
    khac:"Khác"
  };
  return map[v] || "";
}

// ===== Render =====
function render(){
  var data = load();
  var q = (document.getElementById("q").value||"").toLowerCase();
  var tb = document.querySelector("#tbl tbody");
  tb.innerHTML="";

  data.map(function(it,idx){ return {it:it, idx:idx, next:calcNext(it)}; })
    .filter(function(o){
      if(!q) return true;
      var it=o.it;
      var blob=[
        it.ten,it.ma,it.viTriLap,it.seri,it.hang,it.loaiDoDem,it.capChinhXac,it.tiSoCTTU,it.maDiemDo,
        it.tinhNang,it.note,it.noiDung,it.noiThucHien
      ].join(" ").toLowerCase();
      return blob.indexOf(q)>-1;
    })
    .forEach(function(o,i){
      var it=o.it, idx=o.idx, next=o.next, worst=nextWorstDate(next);

      var tr=document.createElement("tr");
      var fileBtn = it.kdFileName
        ? '<button class="b2" onclick="downloadKD('+idx+')">⬇ Tải file</button>'
        : '<button class="b2" onclick="openKD('+idx+')">📎 Tải file</button>';

      tr.innerHTML =
        '<td class="col-sel"><input type="checkbox" class="rowSel" data-idx="'+idx+'"></td>'+
        '<td class="col-stt">'+(i+1)+'</td>'+
        '<td class="col-ten"><b>'+(it.ten||'')+'</b><div class="muted">'+(it.note||'')+'</div><div class="mono">'+(it.maDiemDo?("Điểm đo: "+it.maDiemDo):"")+'</div></td>'+
        '<td class="col-ma">'+(it.ma||'')+'</td>'+
        '<td class="col-viTri">'+(it.viTriLap||'')+'</td>'+
        '<td class="col-seri">'+(it.seri||'')+'</td>'+
        '<td class="col-hang">'+(it.hang||'')+'</td>'+
        '<td class="col-lv">'+(loaiDoDemText(it.loaiDoDem)||'')+'</td>'+
        '<td class="col-cap">'+(it.capChinhXac||'')+'</td>'+
        '<td class="col-cttu">'+(it.tiSoCTTU||'')+'</td>'+
        '<td class="col-type">'+typePills(it)+'</td>'+
        '<td class="col-cyc">'+cyclesText(it)+'</td>'+
        '<td class="col-last">'+lastText(it)+'</td>'+
        '<td class="col-next">'+nextText(next)+'</td>'+
        '<td class="col-status">'+statusBadge(it, worst)+'</td>'+
        '<td class="col-act">'+
          '<button class="b1" onclick="openKD('+idx+')">✔ Xác nhận KD</button> '+
          fileBtn+' '+
          '<button class="b3" onclick="editItem('+idx+')">Sửa</button> '+
          '<button class="b2" onclick="delItem('+idx+')">Xoá</button>'+
        '</td>';

      tb.appendChild(tr);
    });
}

// ===== Form helpers =====
function _num(v){ var n=Number(v); return (isFinite(n)&&n>=0)?Math.floor(n):0; }
function _val(id){ return (document.getElementById(id).value||"").trim(); }

function readForm(){
  return {
    // core
    ten:_val("ten"),
    ma:_val("ma"),
    soLuong:Math.max(1,_num(document.getElementById("soLuong").value||1)),
    noiThucHien:_val("noiThucHien"),
    noiDung:_val("noiDung"),
    note:_val("note"),
    tinhNang:_val("tinhNang"),

    // đo đếm fields
    viTriLap:_val("viTriLap"),
    seri:_val("seri"),
    hang:_val("hang"),
    loaiDoDem:(document.getElementById("loaiDoDem").value||""),
    capChinhXac:_val("capChinhXac"),
    tiSoCTTU:_val("tiSoCTTU"),
    maDiemDo:_val("maDiemDo"),

    // types + cycles
    hasKD:document.getElementById("hasKD").checked,
    hasHC:document.getElementById("hasHC").checked,
    hasTN:document.getElementById("hasTN").checked,
    ckKD:_num(document.getElementById("ckKD").value),
    ckHC:_num(document.getElementById("ckHC").value),
    ckTN:_num(document.getElementById("ckTN").value),
    lastKD:(document.getElementById("lastKD").value||"").slice(0,10),
    lastHC:(document.getElementById("lastHC").value||"").slice(0,10),
    lastTN:(document.getElementById("lastTN").value||"").slice(0,10),

    // kiểm định confirm + file (sẽ được preserve khi sửa)
    kdConfirmDate:null,
    kdResult:null,
    kdFileName:null,
    kdFileData:null
  };
}
function fillForm(it){
  document.getElementById("ten").value=it.ten||"";
  document.getElementById("ma").value=it.ma||"";
  document.getElementById("soLuong").value=it.soLuong||"";
  document.getElementById("noiThucHien").value=it.noiThucHien||"";
  document.getElementById("noiDung").value=it.noiDung||"";
  document.getElementById("note").value=it.note||"";
  document.getElementById("tinhNang").value=it.tinhNang||"";

  document.getElementById("viTriLap").value=it.viTriLap||"";
  document.getElementById("seri").value=it.seri||"";
  document.getElementById("hang").value=it.hang||"";
  document.getElementById("loaiDoDem").value=it.loaiDoDem||"";
  document.getElementById("capChinhXac").value=it.capChinhXac||"";
  document.getElementById("tiSoCTTU").value=it.tiSoCTTU||"";
  document.getElementById("maDiemDo").value=it.maDiemDo||"";

  document.getElementById("hasKD").checked=!!it.hasKD;
  document.getElementById("hasHC").checked=!!it.hasHC;
  document.getElementById("hasTN").checked=!!it.hasTN;

  document.getElementById("ckKD").value=it.ckKD||"";
  document.getElementById("ckHC").value=it.ckHC||"";
  document.getElementById("ckTN").value=it.ckTN||"";

  document.getElementById("lastKD").value=it.lastKD||"";
  document.getElementById("lastHC").value=it.lastHC||"";
  document.getElementById("lastTN").value=it.lastTN||"";
}
function resetForm(){ fillForm({}); document.getElementById("editingIndex").value=-1; }
function newItem(){ resetForm(); document.getElementById("ten").focus(); window.scrollTo({top:0,behavior:"smooth"}); }

// ===== CRUD =====
function save(){
  var it=readForm();

  if(!it.ten){ toast("Vui lòng nhập Tên thiết bị", false); document.getElementById("ten").focus(); return; }

  // MÃ DUY NHẤT: bắt buộc nhập
  if(!it.ma){ toast("Vui lòng nhập Mã thiết bị (duy nhất)", false); document.getElementById("ma").focus(); return; }

  if(!it.hasKD && !it.hasHC && !it.hasTN){ toast("Chọn ít nhất 1 loại: Kiểm định/Hiệu chuẩn/Thử nghiệm", false); return; }

  var idx=Number(document.getElementById("editingIndex").value||-1);
  var data=load();

  // ===== CHECK DUPLICATE MA (KHÔNG GHI ĐÈ KHI THÊM MỚI) =====
  var maNew = normMa(it.ma);
  var dupIndex = -1;
  for(var j=0;j<data.length;j++){
    var maOld = normMa(data[j] && data[j].ma);
    if(!maOld) continue;
    // đang sửa: cho phép trùng với chính nó
    if(idx>=0 && j===idx) continue;
    if(maOld === maNew){ dupIndex = j; break; }
  }
  if(dupIndex >= 0){
    toast("❌ Mã thiết bị đã tồn tại. Không thể thêm mới / đổi sang mã trùng.", false);
    document.getElementById("ma").focus();
    return;
  }
  // =========================================================

  if(idx>=0 && idx<data.length){
    // preserve KD confirm info + file
    var keep=data[idx]||{};
    it.kdConfirmDate=keep.kdConfirmDate||null;
    it.kdResult=keep.kdResult||null;
    it.kdFileName=keep.kdFileName||null;
    it.kdFileData=keep.kdFileData||null;
    data[idx]=it;
  }else{
    // THÊM MỚI: tuyệt đối không ghi đè
    data.push(it);
  }

  if(store(data)){
    toast(idx>=0 ? "Đã cập nhật thiết bị" : "Đã lưu thiết bị");
    render();
  }
}
function saveAndNew(){ save(); newItem(); }
function editItem(i){
  var data=load();
  document.getElementById("editingIndex").value=i;
  fillForm(data[i]||{});
  window.scrollTo({top:0,behavior:"smooth"});
}
function delItem(i){
  if(!confirm("Xoá thiết bị này?")) return;
  var data=load(); data.splice(i,1);
  if(store(data)){ toast("Đã xoá"); render(); }
}
function clearAll(){
  if(!confirm("Xoá toàn bộ danh mục đo đếm?")) return;
  if(store([])){ toast("Đã xoá tất cả"); render(); }
}

// ===== Export CSV (full list) =====
function exportCSV(){
  var data=load();
  var rows=[[
    "STT","Tên thiết bị","Mã thiết bị","Vị trí lắp","Seri","Hãng","Loại đo đếm","Cấp chính xác","Tỉ số CT/TU","Mã điểm đo",
    "Số lượng","Nội dung","Nơi thực hiện","Thông số/đặc trưng","Áp dụng","Chu kỳ","Gần nhất","Kế hoạch tiếp theo","Ghi chú","Ngày KD xác nhận","Kết quả","Tệp"
  ]];

  data.forEach(function(it,idx){
    var next=calcNext(it);
    var types=[it.hasKD?"KD":"",it.hasHC?"HC":"",it.hasTN?"TN":""].filter(Boolean).join(", ");
    var cycles=[(it.hasKD&&it.ckKD)?"KD:"+it.ckKD:"",(it.hasHC&&it.ckHC)?"HC:"+it.ckHC:"",(it.hasTN&&it.ckTN)?"TN:"+it.ckTN:""].filter(Boolean).join(" | ");
    var lasts=[it.lastKD?"KD:"+it.lastKD:"",it.lastHC?"HC:"+it.lastHC:"",it.lastTN?"TN:"+it.lastTN:""].filter(Boolean).join(" | ");
    var nexts=[next.kd?"KD:"+next.kd:"",next.hc?"HC:"+next.hc:"",next.tn?"TN:"+next.tn:""].filter(Boolean).join(" | ");
    rows.push([
      idx+1,
      it.ten||"", it.ma||"",
      it.viTriLap||"", it.seri||"", it.hang||"", loaiDoDemText(it.loaiDoDem)||"",
      it.capChinhXac||"", it.tiSoCTTU||"", it.maDiemDo||"",
      it.soLuong||1, it.noiDung||"", it.noiThucHien||"", it.tinhNang||"",
      types, cycles, lasts, nexts,
      it.note||"",
      it.kdConfirmDate||"", it.kdResult||"", it.kdFileName||""
    ]);
  });

  downloadCSV(rows,"danh_muc_do_dem.csv");
}
func
const g = localStorage.getItem(window.APP_CONFIG.key + "_GROUP") || "congto";
data = data.filter(it => (it.loaiDoDem||"") === g);  // lọc theo nhóm
