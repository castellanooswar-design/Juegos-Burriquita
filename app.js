// --- NAVEGACIÓN ENTRE VISTAS ---
const vistas = {
  menu: document.getElementById("vista-menu"),
  rompecabezas: document.getElementById("vista-rompecabezas"),
  laberinto: document.getElementById("vista-laberinto"),
  colorear: document.getElementById("vista-colorear"),
};

function mostrarVista(nombre) {
  Object.values(vistas).forEach((v) => v.classList.remove("activa"));
  vistas[nombre].classList.add("activa");

  if (nombre === "rompecabezas") iniciarRompecabezas();
  if (nombre === "laberinto") iniciarLaberinto();
  if (nombre === "colorear") iniciarColorear();
  if (nombre !== "laberinto") detenerLaberinto();
}

document.querySelectorAll(".tarjeta").forEach((btn) => {
  btn.addEventListener("click", () => mostrarVista(btn.dataset.juego));
});

document.querySelectorAll("[data-volver]").forEach((btn) => {
  btn.addEventListener("click", () => mostrarVista("menu"));
});

// =========================================================
// MÓDULO 1: ROMPECABEZAS (4x3 PIEZAS)
// =========================================================
const FILAS_P = 4;
const COLS_P = 3;
let piezaArrastrada = null;

function iniciarRompecabezas() {
  const tablero = document.getElementById("puzzle-tablero");
  const bandeja = document.getElementById("puzzle-piezas");
  const estado = document.getElementById("puzzle-estado");

  tablero.innerHTML = "";
  bandeja.innerHTML = "";
  estado.textContent = "Arrastra las piezas al tablero para armar la imagen";
  estado.style.color = "#23324b";

  // Crear las 12 celdas destino
  for (let i = 0; i < FILAS_P * COLS_P; i++) {
    const celda = document.createElement("div");
    celda.className = "celda-puzzle";
    celda.dataset.index = i;

    celda.addEventListener("dragover", (e) => {
      e.preventDefault();
      if (!celda.hasChildNodes()) celda.classList.add("resaltada");
    });
    celda.addEventListener("dragleave", () => celda.classList.remove("resaltada"));
    celda.addEventListener("drop", (e) => {
      e.preventDefault();
      celda.classList.remove("resaltada");
      if (piezaArrastrada && !celda.hasChildNodes() && piezaArrastrada.dataset.index === celda.dataset.index) {
        colocarPiezaEnCelda(piezaArrastrada, celda);
      }
    });

    // Soporte táctil o clic directo: tocar pieza y luego tocar celda
    celda.addEventListener("click", () => {
      if (piezaArrastrada && !celda.hasChildNodes() && piezaArrastrada.dataset.index === celda.dataset.index) {
        colocarPiezaEnCelda(piezaArrastrada, celda);
      }
    });

    tablero.appendChild(celda);
  }

  // Crear y mezclar las 12 piezas
  const indices = Array.from({ length: FILAS_P * COLS_P }, (_, i) => i).sort(() => Math.random() - 0.5);

  indices.forEach((idx) => {
    const fila = Math.floor(idx / COLS_P);
    const col = idx % COLS_P;

    const pieza = document.createElement("div");
    pieza.className = "pieza-item";
    pieza.draggable = true;
    pieza.dataset.index = idx;
    pieza.style.backgroundImage = "url('img/burriquita.jpg')";
    pieza.style.backgroundSize = `${COLS_P * 100}% ${FILAS_P * 100}%`;
    pieza.style.backgroundPosition = `${(col / (COLS_P - 1)) * 100}% ${(fila / (FILAS_P - 1)) * 100}%`;

    pieza.addEventListener("dragstart", () => {
      piezaArrastrada = pieza;
    });

    pieza.addEventListener("click", () => {
      document.querySelectorAll(".pieza-item").forEach((p) => (p.style.outline = "none"));
      piezaArrastrada = pieza;
      pieza.style.outline = "4px solid #f08c1e";
    });

    bandeja.appendChild(pieza);
  });
}

function colocarPiezaEnCelda(pieza, celda) {
  pieza.draggable = false;
  pieza.style.outline = "none";
  pieza.style.backgroundSize = `${COLS_P * 100}% ${FILAS_P * 100}%`;
  celda.appendChild(pieza);
  piezaArrastrada = null;

  const totalEncajadas = document.querySelectorAll("#puzzle-tablero .pieza-item").length;
  if (totalEncajadas === FILAS_P * COLS_P) {
    const estado = document.getElementById("puzzle-estado");
    estado.textContent = "¡Felicidades! ¡Completaste La Burriquita!";
    estado.style.color = "#1e961e";
  }
}

document.getElementById("btn-puzzle-reiniciar").addEventListener("click", iniciarRompecabezas);

// =========================================================
// MÓDULO 2: LABERINTO (10x10 CON 5 VIDAS)
// =========================================================
const L_ROWS = 10;
const L_COLS = 10;
let labGrid = [];
let labPlayer = [0, 0];
let labStart = [0, 0];
let labGoal = [9, 9];
let labHazards = [];
let labLives = 5;
let labGameOver = false;
let labWon = false;
let labTimer = null;

const imgBurraLab = new Image();
imgBurraLab.src = "img/burriquita.jpg";

function iniciarLaberinto() {
  detenerLaberinto();
  labLives = 5;
  labGameOver = false;
  labWon = false;

  // Elegir inicio y meta separados
  while (true) {
    labStart = [Math.floor(Math.random() * L_ROWS), Math.floor(Math.random() * L_COLS)];
    labGoal = [Math.floor(Math.random() * L_ROWS), Math.floor(Math.random() * L_COLS)];
    const dist = Math.abs(labStart[0] - labGoal[0]) + Math.abs(labStart[1] - labGoal[1]);
    if (dist >= 8) break;
  }

  // Generar muros asegurando camino válido
  while (true) {
    labGrid = Array.from({ length: L_ROWS }, () =>
      Array.from({ length: L_COLS }, () => (Math.random() < 0.25 ? 1 : 0))
    );
    labGrid[labStart[0]][labStart[1]] = 0;
    labGrid[labGoal[0]][labGoal[1]] = 0;
    if (existeCaminoLab()) break;
  }

  labPlayer = [...labStart];
  generarPeligrosLab();
  actualizarHudLab("Usa flechas, botones o haz clic en una casilla verde");
  dibujarLaberinto();

  labTimer = setInterval(moverPeligrosLab, 700);
}

function detenerLaberinto() {
  if (labTimer) {
    clearInterval(labTimer);
    labTimer = null;
  }
}

function existeCaminoLab() {
  const visitados = new Set([`${labStart[0]},${labStart[1]}`]);
  const cola = [[...labStart]];
  while (cola.length > 0) {
    const [r, c] = cola.shift();
    if (r === labGoal[0] && c === labGoal[1]) return true;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nr = r + dr;
      const nc = c + dc;
      const key = `${nr},${nc}`;
      if (nr >= 0 && nr < L_ROWS && nc >= 0 && nc < L_COLS && labGrid[nr][nc] === 0 && !visitados.has(key)) {
        visitados.add(key);
        cola.push([nr, nc]);
      }
    }
  }
  return false;
}

function generarPeligrosLab() {
  const libres = [];
  for (let r = 0; r < L_ROWS; r++) {
    for (let c = 0; c < L_COLS; c++) {
      const dist = Math.abs(r - labStart[0]) + Math.abs(c - labStart[1]);
      if (labGrid[r][c] === 0 && dist > 2 && !(r === labGoal[0] && c === labGoal[1])) {
        libres.push([r, c]);
      }
    }
  }
  libres.sort(() => Math.random() - 0.5);
  const tipos = ["Lobo", "Perro", "Acantilado", "Lobo", "Perro"];
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  labHazards = tipos.slice(0, libres.length).map((tipo, i) => ({
    tipo,
    pos: libres[i],
    dir: dirs[Math.floor(Math.random() * dirs.length)],
  }));
}

function actualizarHudLab(msg) {
  document.getElementById("lab-hud").textContent = `VIDAS: ${labLives} / 5 | ${msg}`;
}

function moverJugadorLab(dr, dc) {
  if (labGameOver) return;
  const nr = labPlayer[0] + dr;
  const nc = labPlayer[1] + dc;
  if (nr >= 0 && nr < L_ROWS && nc >= 0 && nc < L_COLS && labGrid[nr][nc] === 0) {
    labPlayer = [nr, nc];
    verificarColisionesLab();
    dibujarLaberinto();
  }
}

function moverPeligrosLab() {
  if (labGameOver) return;
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const h of labHazards) {
    let [r, c] = h.pos;
    let [dr, dc] = h.dir;
    let nr = r + dr;
    let nc = c + dc;

    if (nr < 0 || nr >= L_ROWS || nc < 0 || nc >= L_COLS || labGrid[nr][nc] === 1 || (nr === labGoal[0] && nc === labGoal[1])) {
      const opciones = dirs.filter(([dR, dC]) => {
        const tr = r + dR;
        const tc = c + dC;
        return tr >= 0 && tr < L_ROWS && tc >= 0 && tc < L_COLS && labGrid[tr][tc] === 0 && !(tr === labGoal[0] && tc === labGoal[1]);
      });
      if (opciones.length > 0) {
        h.dir = opciones[Math.floor(Math.random() * opciones.length)];
        nr = r + h.dir[0];
        nc = c + h.dir[1];
      } else {
        continue;
      }
    }
    h.pos = [nr, nc];
  }
  verificarColisionesLab();
  dibujarLaberinto();
}

function verificarColisionesLab() {
  if (labPlayer[0] === labGoal[0] && labPlayer[1] === labGoal[1]) {
    labGameOver = true;
    labWon = true;
    actualizarHudLab("¡Lo Lograste! La Burriquita llegó a salvo");
    return;
  }

  for (const h of labHazards) {
    if (h.pos[0] === labPlayer[0] && h.pos[1] === labPlayer[1]) {
      labLives--;
      if (labLives <= 0) {
        labLives = 0;
        labGameOver = true;
        actualizarHudLab(`¡Sin vidas! Te atrapó: ${h.tipo}`);
      } else {
        labPlayer = [...labStart];
        actualizarHudLab(`¡Cuidado con ${h.tipo}! -1 vida`);
      }
      break;
    }
  }
}

function dibujarLaberinto() {
  const canvas = document.getElementById("canvas-laberinto");
  const ctx = canvas.getContext("2d");
  const cs = canvas.width / L_COLS;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let r = 0; r < L_ROWS; r++) {
    for (let c = 0; c < L_COLS; c++) {
      const x = c * cs;
      const y = r * cs;
      if (labGrid[r][c] === 1) {
        ctx.fillStyle = "#2e3d57";
      } else if (Math.abs(r - labPlayer[0]) + Math.abs(c - labPlayer[1]) === 1 && !labGameOver) {
        ctx.fillStyle = "#dbedd6";
      } else {
        ctx.fillStyle = "#f5f2e6";
      }
      ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);
    }
  }

  // Meta
  const gx = labGoal[1] * cs;
  const gy = labGoal[0] * cs;
  ctx.fillStyle = "#26b852";
  ctx.fillRect(gx + 4, gy + 4, cs - 8, cs - 8);
  ctx.font = `${Math.floor(cs * 0.6)}px Arial`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("🏁", gx + cs / 2, gy + cs / 2);

  // Peligros
  for (const h of labHazards) {
    const hx = h.pos[1] * cs;
    const hy = h.pos[0] * cs;
    const icono = h.tipo === "Lobo" ? "🐺" : h.tipo === "Perro" ? "🐕" : "🕳️";
    ctx.fillText(icono, hx + cs / 2, hy + cs / 2);
  }

  // Jugador (La Burriquita)
  const px = labPlayer[1] * cs;
  const py = labPlayer[0] * cs;
  ctx.fillStyle = "#ffeb8c";
  ctx.fillRect(px + 3, py + 3, cs - 6, cs - 6);
  if (imgBurraLab.complete && imgBurraLab.naturalWidth > 0) {
    ctx.drawImage(imgBurraLab, px + 4, py + 4, cs - 8, cs - 8);
  }

  // Carteles de Victoria o Derrota
  if (labWon || (labGameOver && labLives <= 0)) {
    ctx.fillStyle = "rgba(15, 22, 32, 0.78)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(75, 110, 350, 280);
    ctx.strokeStyle = labWon ? "#f5c21b" : "#d92b2b";
    ctx.lineWidth = 6;
    ctx.strokeRect(75, 110, 350, 280);

    if (imgBurraLab.complete) {
      ctx.drawImage(imgBurraLab, 175, 130, 150, 150);
    }

    ctx.fillStyle = labWon ? "#1ea550" : "#d92b2b";
    ctx.fillRect(100, 305, 300, 55);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 24px Arial";
    ctx.fillText(labWon ? "¡Lo Lograste!" : "¡Inténtalo de Nuevo!", 250, 333);
  }
}

document.querySelectorAll(".btn-dir").forEach((btn) => {
  btn.addEventListener("click", () => moverJugadorLab(Number(btn.dataset.dr), Number(btn.dataset.dc)));
});

document.getElementById("btn-lab-reiniciar").addEventListener("click", iniciarLaberinto);

document.getElementById("canvas-laberinto").addEventListener("click", (e) => {
  if (labGameOver) return;
  const rect = e.target.getBoundingClientRect();
  const cs = rect.width / L_COLS;
  const col = Math.floor((e.clientX - rect.left) / cs);
  const row = Math.floor((e.clientY - rect.top) / cs);
  const dr = row - labPlayer[0];
  const dc = col - labPlayer[1];
  if (Math.abs(dr) + Math.abs(dc) === 1) moverJugadorLab(dr, dc);
});

window.addEventListener("keydown", (e) => {
  if (!vistas.laberinto.classList.contains("activa")) return;
  if (e.key === "ArrowUp" || e.key.toLowerCase() === "w") moverJugadorLab(-1, 0);
  if (e.key === "ArrowDown" || e.key.toLowerCase() === "s") moverJugadorLab(1, 0);
  if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") moverJugadorLab(0, -1);
  if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") moverJugadorLab(0, 1);
  if (e.key.toLowerCase() === "r") iniciarLaberinto();
});

// =========================================================
// MÓDULO 3: COLOREAR (LIMPIO EN LOCAL Y EN GITHUB PAGES)
// =========================================================
const PALETA_WEB = [
  { nombre: "Rojo", rgb: [230, 40, 40], css: "#e62828" },
  { nombre: "Azul", rgb: [40, 100, 230], css: "#2864e6" },
  { nombre: "Amarillo", rgb: [255, 210, 0], css: "#ffd200" },
  { nombre: "Verde", rgb: [40, 180, 60], css: "#28b43c" },
  { nombre: "Naranja", rgb: [255, 130, 0], css: "#ff8200" },
  { nombre: "Rosa", rgb: [255, 140, 190], css: "#ff8cbe" },
  { nombre: "Marrón", rgb: [139, 69, 19], css: "#8b4513" },
  { nombre: "Morado", rgb: [145, 45, 180], css: "#912db4" },
  { nombre: "Negro", rgb: [35, 35, 35], css: "#232323" },
  { nombre: "Borrador", rgb: [255, 255, 255], css: "#ffffff" },
];

let colorActual = PALETA_WEB[0].rgb;
let mascaraLineasWeb = null;
let canvasLineasLimpio = null;
let canvasBloqueadoPorCors = false;

function construirPaletaWeb() {
  const cont = document.getElementById("paleta-colores");
  cont.innerHTML = "";
  PALETA_WEB.forEach((item, idx) => {
    const btn = document.createElement("button");
    btn.className = "btn-color" + (idx === 0 ? " activo" : "");
    btn.style.backgroundColor = item.css;
    if (item.nombre === "Borrador") btn.textContent = "Borrador";

    btn.addEventListener("click", () => {
      document.querySelectorAll(".btn-color").forEach((b) => b.classList.remove("activo"));
      btn.classList.add("activo");
      colorActual = item.rgb;
    });
    cont.appendChild(btn);
  });
}

function iniciarColorear() {
  construirPaletaWeb();
  const canvas = document.getElementById("canvas-colorear");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  canvasBloqueadoPorCors = false;

  const img = new Image();
  img.src = "img/burriquita2.jpg";
  img.onload = () => {
    // 1. Prepara una capa limpia en blanco y negro alto contraste (elimina el ruido JPEG)
    canvasLineasLimpio = document.createElement("canvas");
    canvasLineasLimpio.width = canvas.width;
    canvasLineasLimpio.height = canvas.height;
    const ctxLimpio = canvasLineasLimpio.getContext("2d");

    ctxLimpio.fillStyle = "#ffffff";
    ctxLimpio.fillRect(0, 0, canvas.width, canvas.height);

    const escala = Math.min(canvas.width / img.width, canvas.height / img.height);
    const nw = Math.floor(img.width * escala);
    const nh = Math.floor(img.height * escala);
    const ox = Math.floor((canvas.width - nw) / 2);
    const oy = Math.floor((canvas.height - nh) / 2);

    // Alto contraste para volver blanco puro el fondo y negro puro las líneas
    ctxLimpio.filter = "grayscale(100%) contrast(350%) brightness(115%)";
    ctxLimpio.drawImage(img, ox, oy, nw, nh);
    ctxLimpio.filter = "none";

    // Dibuja la base limpia en el lienzo principal
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(canvasLineasLimpio, 0, 0);

    try {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;
      mascaraLineasWeb = new Uint8Array(canvas.width * canvas.height);

      for (let i = 0, p = 0; i < data.length; i += 4, p++) {
        if (data[i] < 160) {
          data[i] = 0;
          data[i + 1] = 0;
          data[i + 2] = 0;
          mascaraLineasWeb[p] = 1;
        } else {
          data[i] = 255;
          data[i + 1] = 255;
          data[i + 2] = 255;
        }
        data[i + 3] = 255;
      }
      ctx.putImageData(imgData, 0, 0);
    } catch (err) {
      canvasBloqueadoPorCors = true;
    }
  };
}

const canvasColorear = document.getElementById("canvas-colorear");
let pintandoLibre = false;

canvasColorear.addEventListener("pointerdown", (e) => {
  const rect = canvasColorear.getBoundingClientRect();
  const x = Math.floor(((e.clientX - rect.left) / rect.width) * canvasColorear.width);
  const y = Math.floor(((e.clientY - rect.top) / rect.height) * canvasColorear.height);

  if (!canvasBloqueadoPorCors && mascaraLineasWeb) {
    rellenarZonaWeb(canvasColorear, x, y, colorActual);
  } else {
    pintandoLibre = true;
    pintarPincelLocal(x, y);
  }
});

canvasColorear.addEventListener("pointermove", (e) => {
  if (!pintandoLibre || !canvasBloqueadoPorCors) return;
  const rect = canvasColorear.getBoundingClientRect();
  const x = Math.floor(((e.clientX - rect.left) / rect.width) * canvasColorear.width);
  const y = Math.floor(((e.clientY - rect.top) / rect.height) * canvasColorear.height);
  pintarPincelLocal(x, y);
});

window.addEventListener("pointerup", () => {
  pintandoLibre = false;
});

function pintarPincelLocal(x, y) {
  const ctx = canvasColorear.getContext("2d");
  ctx.fillStyle = `rgb(${colorActual[0]}, ${colorActual[1]}, ${colorActual[2]})`;
  ctx.beginPath();
  ctx.arc(x, y, 14, 0, Math.PI * 2);
  ctx.fill();

  // Superpone la capa limpia en blanco puro/negro puro sin acumular ruido
  if (canvasLineasLimpio) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(canvasLineasLimpio, 0, 0);
    ctx.restore();
  }
}

function rellenarZonaWeb(canvas, startX, startY, fillRgb) {
  const w = canvas.width;
  const h = canvas.height;
  const startIdx = startY * w + startX;
  if (startX < 0 || startX >= w || startY < 0 || startY >= h || mascaraLineasWeb[startIdx]) return;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const p0 = startIdx * 4;
  const targetR = data[p0];
  const targetG = data[p0 + 1];
  const targetB = data[p0 + 2];

  if (targetR === fillRgb[0] && targetG === fillRgb[1] && targetB === fillRgb[2]) return;

  const visitados = new Uint8Array(w * h);
  const cola = [startX, startY];
  visitados[startIdx] = 1;

  while (cola.length > 0) {
    const y = cola.pop();
    const x = cola.pop();
    const idx = y * w + x;
    const p = idx * 4;

    data[p] = fillRgb[0];
    data[p + 1] = fillRgb[1];
    data[p + 2] = fillRgb[2];

    const vecinos = [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1],
    ];
    for (const [nx, ny] of vecinos) {
      if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
        const nIdx = ny * w + nx;
        if (!visitados[nIdx] && !mascaraLineasWeb[nIdx]) {
          const np = nIdx * 4;
          if (data[np] === targetR && data[np + 1] === targetG && data[np + 2] === targetB) {
            visitados[nIdx] = 1;
            cola.push(nx, ny);
          }
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

document.getElementById("btn-colorear-limpiar").addEventListener("click", iniciarColorear);