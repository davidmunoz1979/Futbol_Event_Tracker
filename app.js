
// v11 - limpio y funcional
let events = [];
let startTime;
let pausedTime = 0;
let timerInterval = null;
let isPaused = false;
let offsetMinutes = 0; // 0 primera parte, 45 segunda
let half = 0; // 0 sin iniciar, 1 primera, 2 segunda

// --------- RELOJ ---------
function updateTimer(){
  const now = new Date();
  const elapsed = new Date(now - startTime);
  const totalMinutes = offsetMinutes + elapsed.getUTCMinutes();
  const min = String(totalMinutes).padStart(2,'0');
  const sec = String(elapsed.getUTCSeconds()).padStart(2,'0');
  document.getElementById('timer').textContent = `${min}:${sec}`;
  if (half === 2 && totalMinutes >= 90){ endSecondHalf(); }
}

function startFirstHalf(){
  clearInterval(timerInterval);
  half = 1; offsetMinutes = 0; pausedTime = 0; isPaused = false;
  startTime = new Date();
  timerInterval = setInterval(updateTimer, 1000);
  setStatus('Inicio 1ª parte');
}
function pauseCurrent(){
  if (timerInterval && !isPaused){
    clearInterval(timerInterval);
    isPaused = true;
    pausedTime = new Date() - startTime;
    setStatus(half === 1 ? 'Pausa 1ª parte' : 'Pausa 2ª parte');
  }
}
function continueCurrent(){
  if (isPaused){
    startTime = new Date() - pausedTime;
    startTime = new Date(startTime);
    isPaused = false;
    timerInterval = setInterval(updateTimer, 1000);
    setStatus(half === 1 ? 'Continúa 1ª parte' : 'Continúa 2ª parte');
  }
}
function endFirstHalf(){
  if (half !== 1) return;
  clearInterval(timerInterval); isPaused = true;
  setStatus('Fin 1ª parte');
}
function startSecondHalf(){
  clearInterval(timerInterval);
  half = 2; offsetMinutes = 45; pausedTime = 0; isPaused = false;
  startTime = new Date();
  timerInterval = setInterval(updateTimer, 1000);
  setStatus('Inicio 2ª parte');
}
function endSecondHalf(){
  if (half !== 2) return;
  clearInterval(timerInterval); isPaused = true;
  setStatus('Fin 2ª parte');
}
function restartMatch(){
  clearInterval(timerInterval);
  startTime = null; pausedTime = 0; isPaused = false; offsetMinutes = 0; half = 0;
  document.getElementById('timer').textContent = '00:00';
  setStatus('Partido reiniciado');
}
function newMatch(){
  restartMatch();
  events = [];
  const list = document.getElementById('eventList'); if (list) list.innerHTML = '';
  setStatus('Nuevo partido listo para comenzar');
}

// --------- EVENTOS ---------
function recordEvent(e){
  const field = document.getElementById('field-img');
  const rect = field.getBoundingClientRect();

  // Normalizar 0-100 sin símbolo %
  const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
  const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));

  const player = document.getElementById('player')?.value || 'Sin jugador';
  const eventType = document.getElementById('event')?.value || 'Evento';
  const time = document.getElementById('timer').textContent;

  const evt = { time, player, eventType, x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) };
  events.push(evt);
  displayEvent(evt);
}

function displayEvent(evt){
  const li = document.createElement('li');
  li.textContent = `${evt.time} - ${evt.player} - ${evt.eventType} (X:${evt.x}, Y:${evt.y})`;
  document.getElementById('eventList').appendChild(li);
}

function exportToCSV(){
  const headers = ['Tiempo','Jugador','Evento','X','Y'];
  const rows = events.map(e => [e.time, e.player, e.eventType, e.x, e.y]);
  const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'eventos_partido.csv';
  link.click();
}

// --------- JUGADORES (CSV/XLSX/XLS) ---------
function addPlayerOption(name){
  if (!name || String(name).trim()==='') return;
  const select = document.getElementById('player');
  const opt = document.createElement('option');
  opt.value = String(name).trim();
  opt.textContent = String(name).trim();
  select.appendChild(opt);
}
function loadPlayersFromCSVText(text){
  const lines = text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  lines.forEach(n => addPlayerOption(n));
  setStatus('Jugadores cargados desde CSV');
}
function loadPlayersFromExcelArrayBuffer(buf){
  const data = new Uint8Array(buf);
  const wb = XLSX.read(data, {type:'array'});
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet, {header:1});
  rows.forEach(row => {
    const first = Array.isArray(row) ? row[0] : row;
    if (first !== undefined && first !== null && String(first).trim()!==''){
      addPlayerOption(String(first).trim());
    }
  });
  setStatus('Jugadores cargados desde Excel');
}

// --------- INIT ---------
document.addEventListener('DOMContentLoaded', () => {
  // Botones reloj
  document.getElementById('btnStart1').addEventListener('click', startFirstHalf);
  document.getElementById('btnPause').addEventListener('click', pauseCurrent);
  document.getElementById('btnContinue').addEventListener('click', continueCurrent);
  document.getElementById('btnEnd1').addEventListener('click', endFirstHalf);
  document.getElementById('btnStart2').addEventListener('click', startSecondHalf);
  document.getElementById('btnPause2').addEventListener('click', pauseCurrent);
  document.getElementById('btnContinue2').addEventListener('click', continueCurrent);
  document.getElementById('btnEnd2').addEventListener('click', endSecondHalf);
  document.getElementById('btnRestart').addEventListener('click', restartMatch);
  document.getElementById('btnNew').addEventListener('click', newMatch);

  // Export
  document.getElementById('btnExport').addEventListener('click', exportToCSV);

  // Click en cancha
  const field = document.getElementById('field-img');
  field.addEventListener('click', recordEvent);

  // Carga jugadores
  const fileInput = document.getElementById('playerFile');
  fileInput.addEventListener('change', (e)=>{
    const file = e.target.files[0];
    if (!file) return;
    // Reset opciones salvo placeholder
    const select = document.getElementById('player');
    select.innerHTML = '<option value="">Seleccione jugador</option>';

    const name = file.name.toLowerCase();
    const reader = new FileReader();
    if (name.endsWith('.csv')){
      reader.onload = (evt)=> loadPlayersFromCSVText(evt.target.result);
      reader.readAsText(file, 'utf-8');
    } else if (name.endsWith('.xlsx') || name.endsWith('.xls')){
      reader.onload = (evt)=> loadPlayersFromExcelArrayBuffer(evt.target.result);
      reader.readAsArrayBuffer(file);
    } else {
      setStatus('Formato no soportado. Usa CSV, XLSX o XLS.');
    }
  });
});

// --------- UTIL ---------
function setStatus(msg){
  const el = document.getElementById('status');
  if (el) el.textContent = msg;
}


// --- Override setStatus for player status message ---
function updatePlayerStatus(msg, color='green'){
  const el = document.getElementById('player-status');
  if(el){ el.textContent = msg; el.style.color = color; }
}

// Enhance file input listener
document.addEventListener('DOMContentLoaded', () => {
  const fileInput = document.getElementById('playerFile');
  if(!fileInput) return;
  fileInput.addEventListener('change', e => {
    const file = e.target.files[0];
    if(!file) return;
    const select = document.getElementById('player');
    select.innerHTML = '<option value="">Seleccione jugador</option>';
    const name = file.name.toLowerCase();
    const reader = new FileReader();
    if(name.endsWith('.csv')){
      reader.onload = evt => {
        loadPlayersFromCSVText(evt.target.result);
        updatePlayerStatus('Jugadores cargados correctamente (CSV)');
      };
      reader.readAsText(file, 'utf-8');
    } else if(name.endsWith('.xlsx') || name.endsWith('.xls')){
      reader.onload = evt => {
        loadPlayersFromExcelArrayBuffer(evt.target.result);
        updatePlayerStatus('Jugadores cargados correctamente (Excel)');
      };
      reader.readAsArrayBuffer(file);
    } else {
      updatePlayerStatus('Formato no soportado', 'red');
    }
  });
});

// Escudo del club - manejo de carga
document.addEventListener('DOMContentLoaded', () => {
  const logoFile = document.getElementById('logoFile');
  const clubLogo = document.getElementById('club-logo');
  if (logoFile && clubLogo) {
    logoFile.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (evt) => {
        clubLogo.src = evt.target.result;
      };
      reader.readAsDataURL(file);
    });
  }
});
