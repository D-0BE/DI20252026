// Estado simple en memoria: { nombre: valor }
const estado = new Map();
// Estado para selección múltiple
const seleccionados = new Set();
const lista = document.getElementById("lista");
const estadoUI = document.getElementById("estado");
const btnCargar = document.getElementById("btn-cargar-nombres");
const btnReset = document.getElementById("btn-reset");
const btnDeath = document.getElementById("btn-death")
const inputArchivo = document.getElementById("input-archivo");
const tpl = document.getElementById("tpl-persona");



// --------- Utilidades ---------

function normalizaNombre(s) {
  return s.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim();
}


function renderPersona(nombre, valor = 10) {
  const node = tpl.content.firstElementChild.cloneNode(true);
  node.dataset.nombre = nombre;
  node.querySelector(".nombre").textContent = nombre;
  const span = node.querySelector(".contador");
  span.textContent = valor;
  span.dataset.valor = String(valor);
  actualizarColorContador(span, valor);
  
  // Aplicar selección si está seleccionada
  if (seleccionados.has(nombre)) {
    node.classList.add("seleccionado");
  }
  
  return node;
}

function bump(el) {
  el.classList.add("bump");
  setTimeout(() => el.classList.remove("bump"), 160);
}

function actualizarColorContador(spanElement, valor) {
  spanElement.classList.remove("rojo", "verde");
  if (valor <= 5) {
    spanElement.classList.add("rojo");
  } else {
    spanElement.classList.add("verde");
  }
}

// --------- Funciones de selección múltiple ---------
function toggleSeleccion(nombre) {
  if (seleccionados.has(nombre)) {
    seleccionados.delete(nombre);
  } else {
    seleccionados.add(nombre);
  }
}

function actualizarVisualizacionSeleccion(card, nombre) {
  if (seleccionados.has(nombre)) {
    card.classList.add("seleccionado");
  } else {
    card.classList.remove("seleccionado");
  }
}

function actualizarSeleccionados(increment) {
  if (seleccionados.size === 0) return;
  
  seleccionados.forEach(nombre => {
    if (!estado.has(nombre)) return;
    
    let valor = estado.get(nombre);
    valor += increment;
    valor = Math.max(0, Math.min(10, valor));
    
    estado.set(nombre, valor);
    
    // Actualizar la visualización
    const card = document.querySelector(`[data-nombre="${nombre}"]`);
    if (card) {
      const span = card.querySelector(".contador");
      span.dataset.valor = String(valor);
      span.textContent = valor.toFixed(1);
      actualizarColorContador(span, valor);
      bump(span);
    }
  });
}

// Render completo desde estado
function renderLista() {
  lista.innerHTML = "";
  const nombres = Array.from(estado.keys()).sort((a, b) =>
    normalizaNombre(a).localeCompare(normalizaNombre(b))
  );
  for (const n of nombres) {
    const v = estado.get(n) ?? 10;
    lista.appendChild(renderPersona(n, v));
  }
}

// Mensaje de estado accesible
function setEstado(msg) {
  estadoUI.textContent = msg ?? "";
}

// --------- Carga de nombres ---------
async function cargarNombresDesdeTxt(url = "nombres.txt") {
  setEstado("Cargando nombres…");
  const res = await fetch(url);
  if (!res.ok) throw new Error(`No se pudo leer ${url}`);
  const text = await res.text();

  // Permite .txt (una por línea) o .json (array de strings)
  let nombres;
  if (url.endsWith(".json")) {
    const arr = JSON.parse(text);
    nombres = Array.isArray(arr) ? arr : [];
  } else {
    nombres = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  }

  if (nombres.length === 0) throw new Error("El archivo no contiene nombres.");

  // Inicializa estado si no existían
  for (const n of nombres) {
    if (!estado.has(n)) estado.set(n, 10);
  }
  renderLista();
  setEstado(`Cargados ${nombres.length} nombres.`);
}

// Carga desde archivo local (input file)
async function cargarDesdeArchivoLocal(file) {
  const text = await file.text();
  let nombres;
  if (file.name.endsWith(".json")) {
    const arr = JSON.parse(text);
    nombres = Array.isArray(arr) ? arr : [];
  } else {
    nombres = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  }

  if (nombres.length === 0) throw new Error("El archivo no contiene nombres.");

  for (const n of nombres) {
    if (!estado.has(n)) estado.set(n, 10);
  }
  renderLista();
  setEstado(`Cargados ${nombres.length} nombres desde archivo local.`);
}

// --------- Interacción ---------
// Variables para controlar la repetición automática
let intervaloRepeticion = null;
let tiempoInicial = null;

function actualizarContador(btn, card, increment) {
  // Si hay selecciones múltiples, actualizar todas
  if (seleccionados.size > 0) {
    actualizarSeleccionados(increment);
    return;
  }
  
  // Si no hay selección múltiple, comportamiento normal
  const nombre = card.dataset.nombre;
  if (!estado.has(nombre)) return;

  const span = card.querySelector(".contador");
  let valor = Number(span.dataset.valor || "10");

  valor += increment;
  valor = Math.max(0, Math.min(10, valor)); // Limita el num max = 10, y el min = 0.

  estado.set(nombre, valor);
  span.dataset.valor = String(valor);
  span.textContent = valor.toFixed(1);   // Limita los decimales a 1.
  actualizarColorContador(span, valor);
  bump(span);
}

function iniciarRepeticion(btn, card, increment) {
  // Primer cambio inmediato
  actualizarContador(btn, card, increment);
  
  // Iniciar repetición después de 300ms
  tiempoInicial = setTimeout(() => {
    intervaloRepeticion = setInterval(() => {
      actualizarContador(btn, card, increment);
    }, 150); // Repetir cada 100ms
  }, 500);
}

function detenerRepeticion() {
  if (intervaloRepeticion) {
    clearInterval(intervaloRepeticion);
    intervaloRepeticion = null;
  }
  if (tiempoInicial) {
    clearTimeout(tiempoInicial);
    tiempoInicial = null;
  }
}

// Eventos para mousedown (iniciar repetición)
lista.addEventListener("mousedown", (ev) => {
  const btn = ev.target.closest("button");
  if (!btn) return;
  const card = btn.closest(".persona");
  if (!card) return;

  // Prevenir comportamiento por defecto para evitar selección de texto
  ev.preventDefault();

  let increment = 0;
  if (btn.classList.contains("btn-mas")) increment = 0.1;
  if (btn.classList.contains("btn-menos")) increment = -0.1;
  
  if (increment !== 0) {
    iniciarRepeticion(btn, card, increment);
  }
});

// Eventos para mouseup y mouseleave (detener repetición)
lista.addEventListener("mouseup", detenerRepeticion);
lista.addEventListener("mouseleave", detenerRepeticion);

// Mantener el evento click como fallback
lista.addEventListener("click", (ev) => {
  const btn = ev.target.closest("button");
  const card = ev.target.closest(".persona");
  
  // Si se hizo clic en un botón, manejar el contador
  if (btn && card) {
    // Solo procesar si no hay repetición activa
    if (!intervaloRepeticion && !tiempoInicial) {
      let increment = 0;
      if (btn.classList.contains("btn-mas")) increment = 0.1;
      if (btn.classList.contains("btn-menos")) increment = -0.1;
      
      if (increment !== 0) {
        actualizarContador(btn, card, increment);
      }
    }
    return;
  }
  
  // Si se hizo clic en la tarjeta pero no en un botón, manejar selección
  if (card && !btn) {
    const nombre = card.dataset.nombre;
    if (nombre) {
      toggleSeleccion(nombre);
      actualizarVisualizacionSeleccion(card, nombre);
      
      // Actualizar mensaje de estado
      if (seleccionados.size > 0) {
        setEstado(`${seleccionados.size} alumno(s) seleccionado(s). Los botones +/- afectarán a todos los seleccionados.`);
      } else {
        setEstado("");
      }
    }
  }
});

// Evento para limpiar selección con Escape
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape" && seleccionados.size > 0) {
    seleccionados.clear();
    renderLista();
    setEstado("Selección limpiada.");
  }
});

btnReset.addEventListener("click", () => {
  for (const n of estado.keys()) estado.set(n, 10);
  renderLista();
  setEstado("Todos los contadores han sido reiniciados a 10.");
});

btnDeath.addEventListener("click", () => {
  for (const n of estado.keys()) estado.set(n, 0);
  renderLista();
  setEstado("Has matado a la clase :(");
});

btnCargar.addEventListener("click", async () => {
  try {
    await cargarNombresDesdeTxt("nombres.txt");
  } catch (err) {
    console.error(err);
    setEstado("No se pudo cargar nombres.txt. Puedes subir un archivo local.");
  }
});

inputArchivo.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    await cargarDesdeArchivoLocal(file);
  } catch (err) {
    console.error(err);
    setEstado("No se pudo leer el archivo local.");
  } finally {
    inputArchivo.value = "";
  }
});

// --------- Bootstrap ---------
// Opción A (recomendada en local con live server): intenta cargar nombres.txt
// Opción B: si falla, el usuario puede usar “Cargar archivo local”
cargarNombresDesdeTxt("nombres.txt").catch(() => {
  setEstado("Consejo: coloca un nombres.txt junto a esta página o usa 'Cargar archivo local'.");
});