/**
 * PORTAL DE GESTIÓN DE NOTAS Y ASISTENCIA (PGNA)
 * Versión Final Unificada y Estable
 */

// --- VARIABLES GLOBALES Y REFERENCIAS ---
const formAlumno = document.getElementById('form-alumno');
const tablaAlumnos = document.getElementById('tabla-alumnos');
const inputRut = document.getElementById('rut');
let contadorNotas = 2; // Control de columnas dinámicas para el panel de notas

// --- 1. SISTEMA DE NOTIFICACIONES (TOASTS) ---
function mostrarNotificacion(mensaje) {
    const toast = document.getElementById('toast');
    if (!toast) return;

    toast.innerText = mensaje;
    toast.style.display = 'block';

    // Desaparece automáticamente después de 3 segundos
    setTimeout(() => {
        toast.style.display = 'none';
    }, 3000);
}

// --- 2. CARGA INICIAL Y NAVEGACIÓN ---
document.addEventListener('DOMContentLoaded', () => {
    // NUEVO: Poner la fecha de hoy por defecto en el selector
    const selectorFecha = document.getElementById('fecha-asistencia');
    if (selectorFecha) {
        selectorFecha.value = new Date().toISOString().split('T')[0];
    }

    const alumnosGuardados = JSON.parse(localStorage.getItem('alumnos')) || [];
    alumnosGuardados.forEach(alumno => agregarFilaATabla(alumno));
});

function mostrarSeccion(idSeccion) {
    // Ocultar todas las secciones de contenido
    document.querySelectorAll('.content-section').forEach(section => {
        section.style.display = 'none';
    });

    // Mostrar la sección seleccionada y activar el botón correspondiente
    document.getElementById(idSeccion).style.display = 'block';
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('onclick').includes(idSeccion)) {
            btn.classList.add('active');
        }
    });

    // Si entramos al panel de notas, refrescamos la tabla con datos actuales
    if (idSeccion === 'seccion-panel') {
        actualizarTablaGestion();
    }
}

// --- 3. BUSCADOR MULTICRITERIO ---
function filtrarAlumnos() {
    const termino = document.getElementById('buscador').value.toLowerCase();

    // Filtramos tanto la tabla de registro como la de gestión
    const tablas = ['#tabla-alumnos tr', '#tabla-gestion-escolar tr'];

    tablas.forEach(selector => {
        const filas = document.querySelectorAll(selector);
        filas.forEach(fila => {
            const contenidoFila = fila.innerText.toLowerCase();
            fila.style.display = contenidoFila.includes(termino) ? "" : "none";
        });
    });
}

// --- 4. GESTIÓN DE ALUMNOS (REGISTRO) ---
inputRut.addEventListener('input', function (e) {
    // Formateo automático de RUT (XX.XXX.XXX-X)
    let valor = e.target.value.replace(/\./g, '').replace(/-/g, '');
    if (valor.length > 1) {
        valor = valor.replace(/^(\d{1,2})(\d{3})(\d{3})([\dkK]{1})$/, '$1.$2.$3-$4');
    }
    e.target.value = valor;
});

function validarRut(rutCompleto) {
    if (!/^[0-9]+[-| ]+[0-9kK]{1}$/.test(rutCompleto.replace(/\./g, ''))) return false;
    let tmp = rutCompleto.replace(/\./g, '').split('-');
    let digv = tmp[1];
    let rut = tmp[0];
    if (digv == 'K') digv = 'k';
    let m = 0, s = 1;
    for (; rut; rut = Math.floor(rut / 10)) {
        s = (s + rut % 10 * (9 - m++ % 6)) % 11;
    }
    return s ? s - 1 : 'k';
}

formAlumno.addEventListener('submit', function (event) {
    event.preventDefault();

    const nuevoAlumno = {
        nombre: document.getElementById('nombre').value,
        rut: inputRut.value,
        curso: document.getElementById('curso').value,
        notas: ["", ""],
        asistencia: true
    };

    // Validar algoritmo del RUT
    if (String(validarRut(nuevoAlumno.rut)) !== nuevoAlumno.rut.slice(-1).toLowerCase()) {
        mostrarNotificacion("El RUT ingresado no es válido. Por favor, revísalo.");
        return;
    }

    const alumnos = JSON.parse(localStorage.getItem('alumnos')) || [];

    // Validar si el RUT ya existe
    if (alumnos.some(a => a.rut === nuevoAlumno.rut)) {
        mostrarNotificacion(`El RUT ${nuevoAlumno.rut} ya está registrado.`);
        return;
    }

    // Guardar y actualizar interfaz
    alumnos.push(nuevoAlumno);
    localStorage.setItem('alumnos', JSON.stringify(alumnos));
    agregarFilaATabla(nuevoAlumno);
    formAlumno.reset();
    mostrarNotificacion(`Alumno ${nuevoAlumno.nombre} registrado con éxito.`);
});

function agregarFilaATabla(alumno) {
    const nuevaFila = document.createElement('tr');
    nuevaFila.innerHTML = `
        <td>${alumno.nombre}</td>
        <td>${alumno.rut}</td>
        <td>${alumno.curso}</td>
        <td><button type="button" class="btn-eliminar" onclick="eliminarFila(this, '${alumno.rut}')">Eliminar</button></td>
    `;
    tablaAlumnos.appendChild(nuevaFila);
}

function eliminarFila(boton, rut) {
    if (confirm("¿Estás seguro de eliminar a este alumno?")) {
        boton.closest('tr').remove();
        let alumnos = JSON.parse(localStorage.getItem('alumnos')) || [];
        alumnos = alumnos.filter(a => a.rut !== rut);
        localStorage.setItem('alumnos', JSON.stringify(alumnos));
        mostrarNotificacion("Alumno eliminado.");
    }
}

// --- 5. PANEL DE GESTIÓN (REEMPLAZA ESTA FUNCIÓN) ---
function actualizarTablaGestion() {
    const tablaGestion = document.getElementById('tabla-gestion-escolar');
    const alumnos = JSON.parse(localStorage.getItem('alumnos')) || [];
    const fechaSeleccionada = document.getElementById('fecha-asistencia').value; // Leer la fecha del input

    tablaGestion.innerHTML = '';

    alumnos.forEach((alumno, indexAlumno) => {
        const fila = document.createElement('tr');
        const notasCargadas = alumno.notas || ["", ""];

        // LÓGICA DE HISTORIAL: Si no hay registro para esa fecha, por defecto está Presente (true)
        const historial = alumno.historialAsistencia || {};
        const estaPresente = historial[fechaSeleccionada] !== false;

        const textoAsis = estaPresente ? "Presente" : "Ausente";
        const colorAsis = estaPresente ? "#2ecc71" : "#e74c3c";

        fila.innerHTML = `
            <td>${alumno.nombre}</td>
            <td style="text-align: center;">
                <button class="btn-asistencia" style="background-color: ${colorAsis}" 
                onclick="toggleAsistencia(this, ${indexAlumno})">${textoAsis}</button>
            </td>
            ${notasCargadas.map((nota, indexNota) => `
                <td>
                    <input type="number" class="input-nota" value="${nota}" placeholder="0.0" 
                    min="1" max="7" step="0.1" oninput="guardarYCalcular(${indexAlumno}, ${indexNota}, this)">
                </td>
            `).join('')}
            <td class="promedio-celda">0.0</td>
        `;
        tablaGestion.appendChild(fila);
        calcularPromedioFila(fila.querySelector('.input-nota'));
    });
}

function guardarYCalcular(indexAlumno, indexNota, input) {
    let alumnos = JSON.parse(localStorage.getItem('alumnos')) || [];
    if (!alumnos[indexAlumno].notas) alumnos[indexAlumno].notas = [];

    alumnos[indexAlumno].notas[indexNota] = input.value;
    localStorage.setItem('alumnos', JSON.stringify(alumnos));
    calcularPromedioFila(input);
}

function toggleAsistencia(boton, indexAlumno) {
    const fechaSeleccionada = document.getElementById('fecha-asistencia').value;
    if (!fechaSeleccionada) return mostrarNotificacion("Selecciona una fecha primero.");

    let alumnos = JSON.parse(localStorage.getItem('alumnos')) || [];

    // Si el alumno no tiene historial aún, creamos el objeto
    if (!alumnos[indexAlumno].historialAsistencia) {
        alumnos[indexAlumno].historialAsistencia = {};
    }

    if (boton.innerText === "Presente") {
        boton.innerText = "Ausente";
        boton.style.backgroundColor = "#e74c3c";
        alumnos[indexAlumno].historialAsistencia[fechaSeleccionada] = false;
    } else {
        boton.innerText = "Presente";
        boton.style.backgroundColor = "#2ecc71";
        alumnos[indexAlumno].historialAsistencia[fechaSeleccionada] = true;
    }

    localStorage.setItem('alumnos', JSON.stringify(alumnos));
}

function calcularPromedioFila(input) {
    if (!input) return;
    const fila = input.closest('tr');
    const notas = fila.querySelectorAll('.input-nota');
    const celdaPromedio = fila.querySelector('.promedio-celda');
    let suma = 0, contador = 0;

    notas.forEach(n => {
        const valor = parseFloat(n.value);
        if (!isNaN(valor) && valor > 0) {
            suma += valor;
            contador++;
        }
    });

    const promedio = contador > 0 ? (suma / contador).toFixed(1) : "0.0";
    celdaPromedio.innerText = promedio;

    // Aplicar color según nota chilena (Rojo < 4.0)
    celdaPromedio.className = "promedio-celda " + (parseFloat(promedio) < 4.0 ? "nota-roja" : "nota-azul");
}

// --- 6. DINÁMICA DE COLUMNAS ---
function agregarColumnaNota() {
    contadorNotas++;
    const encabezadoFila = document.querySelector('#seccion-panel table thead tr');
    const nuevaCeldaHeader = document.createElement('th');
    nuevaCeldaHeader.innerText = `Nota ${contadorNotas}`;
    encabezadoFila.insertBefore(nuevaCeldaHeader, encabezadoFila.children[encabezadoFila.children.length - 1]);

    const filasAlumnos = document.querySelectorAll('#tabla-gestion-escolar tr');
    filasAlumnos.forEach((fila, indexAlumno) => {
        const nuevaCeldaInput = document.createElement('td');
        nuevaCeldaInput.innerHTML = `<input type="number" class="input-nota" placeholder="0.0" min="1" max="7" step="0.1" oninput="guardarYCalcular(${indexAlumno}, ${contadorNotas - 1}, this)">`;
        fila.insertBefore(nuevaCeldaInput, fila.children[fila.children.length - 1]);
    });
    mostrarNotificacion("Nueva columna de nota añadida.");
}

// --- MODIFICACIÓN EN eliminarUltimaColumnaNota ---
function eliminarUltimaColumnaNota() {
    if (contadorNotas <= 1) return mostrarNotificacion("Mínimo una columna.");

    if (confirm(`¿Eliminar la "Nota ${contadorNotas}"?`)) {
        const encabezadoFila = document.querySelector('#seccion-panel table thead tr');
        encabezadoFila.removeChild(encabezadoFila.children[encabezadoFila.children.length - 2]);

        const filasAlumnos = document.querySelectorAll('#tabla-gestion-escolar tr');
        filasAlumnos.forEach((fila, indexAlumno) => {
            fila.removeChild(fila.children[fila.children.length - 2]);

            let alumnos = JSON.parse(localStorage.getItem('alumnos')) || [];
            if (alumnos[indexAlumno].notas) {
                alumnos[indexAlumno].notas.splice(contadorNotas - 1, 1);
            }
            localStorage.setItem('alumnos', JSON.stringify(alumnos));

            // NUEVO: Recalcular promedio de la fila tras borrar la columna
            const primerInputRestante = fila.querySelector('.input-nota');
            calcularPromedioFila(primerInputRestante);
        });

        contadorNotas--;
        mostrarNotificacion("Columna eliminada y promedios actualizados.");
    }
}

// --- 7. EXPORTACIÓN Y LIMPIEZA ---
function exportarCSV() {
    const alumnos = JSON.parse(localStorage.getItem('alumnos')) || [];
    if (alumnos.length === 0) return mostrarNotificacion("No hay datos para exportar.");

    // 1. Definimos el encabezado y el contenido
    let contenido = "Nombre,RUT,Curso,Promedio\n";
    alumnos.forEach(a => {
        const suma = (a.notas || []).reduce((acc, n) => acc + (parseFloat(n) || 0), 0);
        const prom = a.notas && a.notas.length > 0 ? (suma / a.notas.length).toFixed(1) : "0.0";
        contenido += `${a.nombre},${a.rut},${a.curso},${prom}\n`;
    });

    // 2. EL TRUCO: Agregamos el BOM para que Excel reconozca los acentos y la Ñ
    const BOM = "\uFEFF";
    const blob = new Blob([BOM + contenido], { type: 'text/csv;charset=utf-8;' });

    // 3. Descarga normal
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "reporte_escolar.csv";
    link.click();

    mostrarNotificacion("CSV exportado con éxito para Excel.");
}

function limpiarTodo() {
    if (confirm("¿Borrar todos los datos permanentemente?")) {
        localStorage.removeItem('alumnos');
        location.reload();
    }
}

// --- EXCEL CON % ASISTENCIA ---
function exportarExcel() {
    const tablaOriginal = document.querySelector("#seccion-panel table");
    const alumnos = JSON.parse(localStorage.getItem('alumnos')) || [];
    const fechaSeleccionada = document.getElementById('fecha-asistencia').value;

    if (!tablaOriginal || tablaOriginal.rows.length <= 1) return mostrarNotificacion("No hay datos.");

    const tablaClon = tablaOriginal.cloneNode(true);
    const headerRow = tablaClon.querySelector("thead tr");

    // Nueva cabecera: Nombre, RUT, Asistencia Hoy, % Total, Notas...
    headerRow.innerHTML = `
        <th>Alumno</th>
        <th>RUT</th>
        <th>Hoy (${fechaSeleccionada})</th>
        <th>% Asist. Total</th>
        ${Array.from(headerRow.cells).slice(2).map(c => `<th>${c.innerText}</th>`).join('')}
    `;

    const filasClon = tablaClon.querySelectorAll("tbody tr");
    const filasOriginales = tablaOriginal.querySelectorAll("tbody tr");

    filasClon.forEach((fila, i) => {
        const alumno = alumnos[i];
        const historial = alumno.historialAsistencia || {};
        const estadoAsis = historial[fechaSeleccionada] === false ? "Ausente" : "Presente";
        const porcentaje = obtenerPorcentajeAsistencia(alumno);

        const notasOriginales = filasOriginales[i].querySelectorAll(".input-nota");
        let celdasNotas = "";
        notasOriginales.forEach(input => celdasNotas += `<td>${input.value || "0.0"}</td>`);
        const promedio = filasOriginales[i].querySelector(".promedio-celda").innerText;

        fila.innerHTML = `
            <td>${alumno.nombre}</td>
            <td>${alumno.rut}</td>
            <td>${estadoAsis}</td>
            <td>${porcentaje}</td>
            ${celdasNotas}
            <td>${promedio}</td>
        `;
    });

    const meta = '<meta http-equiv="content-type" content="application/vnd.ms-excel; charset=UTF-8">';
    const blob = new Blob([meta + tablaClon.outerHTML], { type: "application/vnd.ms-excel" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Reporte_Final_${fechaSeleccionada}.xls`;
    link.click();
}

// --- CSV CON % ASISTENCIA ---
function exportarCSV() {
    const alumnos = JSON.parse(localStorage.getItem('alumnos')) || [];
    const fechaSeleccionada = document.getElementById('fecha-asistencia').value;
    if (alumnos.length === 0) return;

    let contenido = `Nombre,RUT,Asist. Hoy (${fechaSeleccionada}),% Asistencia Total,Promedio\n`;

    alumnos.forEach(a => {
        const historial = a.historialAsistencia || {};
        const estadoAsis = historial[fechaSeleccionada] === false ? "Ausente" : "Presente";
        const porcentaje = obtenerPorcentajeAsistencia(a);
        const suma = (a.notas || []).reduce((acc, n) => acc + (parseFloat(n) || 0), 0);
        const prom = a.notas && a.notas.length > 0 ? (suma / a.notas.length).toFixed(1) : "0.0";

        contenido += `${a.nombre},${a.rut},${estadoAsis},${porcentaje},${prom}\n`;
    });

    const blob = new Blob(["\uFEFF" + contenido], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Reporte_${fechaSeleccionada}.csv`;
    link.click();
}

// --- FUNCIÓN DE APOYO: CALCULAR % ASISTENCIA ---
function obtenerPorcentajeAsistencia(alumno) {
    const historial = alumno.historialAsistencia || {};
    const fechas = Object.keys(historial);
    if (fechas.length === 0) return "100%"; // Si no hay registros, asumimos 100%

    const diasPresente = fechas.filter(f => historial[f] !== false).length;
    const porcentaje = (diasPresente / fechas.length) * 100;
    return porcentaje.toFixed(0) + "%";
}

function limpiarNotasYAsistencia() {
    if (confirm("¿Estás seguro? Se borrarán todas las notas e historiales de asistencia, pero se mantendrán los alumnos registrados.")) {
        let alumnos = JSON.parse(localStorage.getItem('alumnos')) || [];
        alumnos.forEach(a => {
            a.notas = ["", ""]; // Reiniciar a 2 notas vacías
            a.historialAsistencia = {}; // Borrar historial
        });
        localStorage.setItem('alumnos', JSON.stringify(alumnos));
        actualizarTablaGestion();
        mostrarNotificacion("Notas y asistencia reiniciadas.");
    }
}