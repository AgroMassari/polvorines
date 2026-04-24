import PDFDocument from "pdfkit";
import fs from "node:fs";
import path from "node:path";

const ORANGE = "#f97316";
const NAVY = "#0f172a";
const GRAY = "#64748b";
const LIGHT = "#f1f5f9";

const outDir = path.resolve(process.cwd(), "..", "docs");
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, "PolvorinControl-Manual.pdf");

const doc = new PDFDocument({
  size: "A4",
  margins: { top: 60, bottom: 60, left: 60, right: 60 },
  info: {
    Title: "Manual de Uso - PolvorinControl",
    Author: "PolvorinControl",
    Subject: "Guía completa de uso del sistema",
  },
});

doc.pipe(fs.createWriteStream(outPath));

function h1(text: string) {
  if (doc.y > 60) doc.addPage();
  doc.fillColor(NAVY).font("Helvetica-Bold").fontSize(24).text(text);
  doc
    .moveTo(60, doc.y + 4)
    .lineTo(535, doc.y + 4)
    .strokeColor(ORANGE)
    .lineWidth(2)
    .stroke();
  doc.moveDown(1);
}

function h2(text: string) {
  if (doc.y > 720) doc.addPage();
  doc.moveDown(0.5);
  doc.fillColor(ORANGE).font("Helvetica-Bold").fontSize(15).text(text);
  doc.moveDown(0.3);
}

function h3(text: string) {
  if (doc.y > 720) doc.addPage();
  doc.moveDown(0.3);
  doc.fillColor(NAVY).font("Helvetica-Bold").fontSize(12).text(text);
  doc.moveDown(0.2);
}

function p(text: string) {
  doc
    .fillColor("#1e293b")
    .font("Helvetica")
    .fontSize(10.5)
    .text(text, { align: "justify", lineGap: 2 });
  doc.moveDown(0.4);
}

function bullets(items: string[]) {
  doc.fillColor("#1e293b").font("Helvetica").fontSize(10.5);
  items.forEach((item) => {
    doc.text(`•  ${item}`, { indent: 10, lineGap: 2 });
    doc.moveDown(0.15);
  });
  doc.moveDown(0.3);
}

function callout(title: string, body: string) {
  const y = doc.y;
  const height = 60;
  doc.rect(60, y, 475, height).fillAndStroke(LIGHT, ORANGE);
  doc
    .fillColor(ORANGE)
    .font("Helvetica-Bold")
    .fontSize(11)
    .text(title, 70, y + 8, { width: 455 });
  doc
    .fillColor("#334155")
    .font("Helvetica")
    .fontSize(10)
    .text(body, 70, y + 26, { width: 455 });
  doc.y = y + height + 10;
}

// ==================== COVER ====================
doc.rect(0, 0, doc.page.width, doc.page.height).fill(NAVY);
doc.rect(0, 0, doc.page.width, 8).fill(ORANGE);

doc.rect(60, 200, 80, 80).fill(ORANGE);
doc
  .fillColor("white")
  .font("Helvetica-Bold")
  .fontSize(48)
  .text("P", 60, 215, { width: 80, align: "center" });

doc
  .fillColor("white")
  .font("Helvetica-Bold")
  .fontSize(36)
  .text("PolvorinControl", 60, 320);
doc
  .fillColor(ORANGE)
  .font("Helvetica")
  .fontSize(16)
  .text("Sistema de gestión de polvorines", 60, 365);
doc
  .fillColor("#94a3b8")
  .fontSize(13)
  .text("Manual de uso", 60, 390);

doc
  .fillColor("#cbd5e1")
  .font("Helvetica")
  .fontSize(11)
  .text(
    "Este manual describe paso a paso cómo operar PolvorinControl para gestionar depósitos de explosivos, materiales, movimientos de stock, transportes con seguimiento GPS y reportes de cumplimiento.",
    60,
    700,
    { width: 475, align: "left" },
  );

// ==================== INDEX ====================
doc.addPage();
h1("Índice");
const idx = [
  "1. Introducción y conceptos básicos",
  "2. Roles y permisos",
  "3. Primer ingreso al sistema",
  "4. Panel principal (Dashboard)",
  "5. Gestión de polvorines",
  "6. Gestión de materiales",
  "7. Registro de movimientos",
  "8. Transportes y seguimiento GPS",
  "9. Centro de alertas",
  "10. Reportes y exportación (CSV / PDF)",
  "11. Gestión de usuarios y roles",
  "12. Notificaciones y configuración",
  "13. Instalación como app en el celular (PWA)",
  "14. Preguntas frecuentes",
];
bullets(idx);

// ==================== 1 INTRO ====================
doc.addPage();
h1("1. Introducción y conceptos básicos");
p(
  "PolvorinControl es un sistema web pensado para empresas del rubro minero, petrolero, construcción y voladura que necesitan llevar el control formal de sus depósitos de explosivos (polvorines), los materiales almacenados, los movimientos de stock y los transportes hasta los frentes de obra.",
);
p("Conceptos clave que vas a usar en todo el sistema:");
bullets([
  "Polvorín: depósito habilitado donde se almacenan los materiales explosivos.",
  "Material: cada producto explosivo registrado (emulsión, ANFO, mecha lenta, detonadores, etc.) con su lote y fecha de vencimiento.",
  "Movimiento: cada ingreso, egreso, traslado entre polvorines o uso operativo.",
  "Transporte: traslado físico de material desde un polvorín hacia otro destino, con seguimiento GPS y remito digital.",
  "Alerta: aviso automático del sistema sobre stock bajo, vencimientos próximos, licencias por vencer o capacidad excedida.",
]);

// ==================== 2 ROLES ====================
h1("2. Roles y permisos");
p(
  "Cada usuario del sistema tiene asignado uno de tres roles. El rol determina qué acciones puede realizar.",
);
h3("Operario");
bullets([
  "Consulta polvorines, materiales, movimientos y transportes.",
  "Registra movimientos de stock (ingresos, egresos, traslados, usos).",
  "Actualiza la ubicación GPS de un transporte en curso desde su celular.",
]);
h3("Supervisor");
bullets([
  "Todo lo del Operario.",
  "Crea y edita polvorines y materiales.",
  "Cambia el estado de los transportes (en preparación, en tránsito, entregado).",
  "Descarga reportes en CSV y PDF.",
]);
h3("Oficial de Cumplimiento");
bullets([
  "Todo lo del Supervisor.",
  "Elimina polvorines, materiales y transportes.",
  "Gestiona los usuarios y les asigna roles.",
  "Acceso completo a auditoría y reportes de cumplimiento.",
]);

// ==================== 3 PRIMER INGRESO ====================
h1("3. Primer ingreso al sistema");
p(
  "La primera vez que alguien entra a PolvorinControl debe registrarse con un correo electrónico o con su cuenta de Google. El sistema usa Clerk para gestionar la autenticación de forma segura.",
);
h3("Pasos para crear tu cuenta");
bullets([
  "Abrí la URL del sistema en cualquier navegador.",
  "Tocá Regístrese e ingresá tu correo y contraseña, o elegí Continuar con Google.",
  "Confirmá el código de verificación que te llega al mail.",
  "Listo: ya estás dentro.",
]);
callout(
  "Importante - Primer Oficial automático",
  "El primer usuario que entra al sistema queda automáticamente promovido al rol de Oficial de Cumplimiento. Desde ahí podrá registrar al resto del equipo y asignarles su rol correspondiente.",
);

// ==================== 4 DASHBOARD ====================
h1("4. Panel principal (Dashboard)");
p(
  "Apenas iniciás sesión, llegás al Dashboard. Es la vista general del estado del sistema en tiempo real.",
);
h3("Información que vas a ver");
bullets([
  "Cantidad total de polvorines y de materiales registrados.",
  "Movimientos del día y de la semana.",
  "Transportes activos en este momento.",
  "Alertas críticas sin resolver.",
  "Acceso rápido para descargar el reporte de cumplimiento en PDF.",
]);

// ==================== 5 POLVORINES ====================
h1("5. Gestión de polvorines");
p(
  "Desde el menú lateral entrás a Polvorines. Esta sección lista todos los depósitos con su capacidad, vencimiento de habilitación y stock actual.",
);
h3("Crear un polvorín nuevo");
bullets([
  "Tocá el botón Nuevo polvorín arriba a la derecha.",
  "Completá: nombre, ubicación, coordenadas GPS, capacidad máxima en kilos, fecha de habilitación y autoridad otorgante.",
  "Guardá. El polvorín queda disponible para recibir materiales.",
]);
h3("Editar o dar de baja");
bullets([
  "Hacé clic en el polvorín para ver el detalle completo.",
  "Desde ahí podés modificar sus datos (rol Supervisor o superior).",
  "Solo el Oficial de Cumplimiento puede eliminarlo.",
]);

// ==================== 6 MATERIALES ====================
h1("6. Gestión de materiales");
p(
  "Cada lote de explosivo se registra como un Material. Esto te permite trazar cuándo entró, dónde está, cuánto queda y cuándo vence.",
);
h3("Cargar un material nuevo");
bullets([
  "Entrá a Materiales y tocá Nuevo material.",
  "Indicá el polvorín donde se va a almacenar, tipo, marca, lote, cantidad inicial, unidad de medida y fecha de vencimiento.",
  "Guardá. El stock queda disponible y empieza a contar para alertas de vencimiento.",
]);
h3("Trazabilidad por lote");
p(
  "Desde el detalle de cualquier material podés descargar un PDF de Trazabilidad que muestra el historial completo de movimientos de ese lote en particular: cuándo ingresó, qué movimientos tuvo y cuál es su saldo actual. Sirve para auditorías y para cumplir requisitos del RENAR / ANMaC.",
);

// ==================== 7 MOVIMIENTOS ====================
h1("7. Registro de movimientos");
p(
  "Cada vez que entra, sale o se traslada un material, hay que registrar un movimiento. El sistema actualiza el stock automáticamente y deja registro del usuario que lo realizó.",
);
h3("Tipos de movimiento");
bullets([
  "Entrada: ingreso de mercadería al polvorín (compra, devolución, recepción de proveedor).",
  "Salida: egreso del polvorín, sea para envío a un frente de obra, voladura, descarte por vencimiento u otro motivo operativo.",
  "Transferencia: movimiento entre dos polvorines de la empresa.",
]);
h3("Cómo cargar un movimiento");
bullets([
  "Entrá a Movimientos y tocá Nuevo movimiento.",
  "Elegí el tipo, el material, el polvorín de origen (y destino si es traslado).",
  "Cargá la cantidad, fecha y hora, observaciones y orden o pedido si corresponde.",
  "Guardá. El sistema deja registro del usuario que hizo la operación para auditoría.",
]);

// ==================== 8 TRANSPORTES ====================
h1("8. Transportes y seguimiento GPS");
p(
  "Cuando un material sale del polvorín hacia el frente de obra en camión, se genera un Transporte. El sistema permite seguir su recorrido en tiempo real desde el celular del operario.",
);
h3("Crear un transporte");
bullets([
  "Entrá a Transportes y tocá Nuevo transporte.",
  "Indicá: polvorín de origen, destino, materiales y cantidades, vehículo, conductor, escolta si corresponde y guía de tránsito.",
  "El estado inicial es En preparación.",
]);
h3("Estados del transporte");
bullets([
  "En preparación: cargando el camión, no salió aún.",
  "En tránsito: el camión está en ruta. Acá se habilita el seguimiento GPS.",
  "Entregado: llegó al destino y se descargó.",
  "Cancelado: el transporte no se realizó.",
]);
h3("Seguimiento GPS desde el celular");
bullets([
  "Cuando el transporte está En tránsito, el conductor abre PolvorinControl en su celular.",
  "Entra al detalle del transporte y toca Actualizar mi ubicación.",
  "El navegador pide permiso para usar el GPS y envía la posición al servidor.",
  "Cualquier persona con acceso al transporte ve la última posición en el mapa del remito digital.",
]);
callout(
  "Tip - Funciona offline parcialmente",
  "Una vez instalada como app en el celular, la pantalla de transportes carga aún sin conexión. Las actualizaciones GPS se envían cuando el celular recupera señal.",
);

// ==================== 9 ALERTAS ====================
h1("9. Centro de alertas");
p(
  "El sistema genera alertas automáticas para que no se te pase ningún tema crítico. Las vas a ver en el ícono de campana arriba a la derecha y en la sección Alertas del menú.",
);
h3("Tipos de alerta");
bullets([
  "Críticas (rojo): material vencido, polvorín con habilitación vencida, capacidad excedida.",
  "Advertencias (ámbar): stock bajo, vencimiento próximo en menos de 30 días, habilitación a renovar.",
  "Informativas (azul): novedades operativas y avisos generales.",
]);
p(
  "El contador del ícono de campana muestra cuántas alertas activas hay. Hacé clic para ver el resumen y entrar al detalle.",
);

// ==================== 10 REPORTES ====================
h1("10. Reportes y exportación");
p(
  "PolvorinControl permite descargar reportes en formato CSV (compatible con Excel) y PDF para presentar a auditorías, autoridades de control o gerencia.",
);
h3("Reportes en CSV");
bullets([
  "Inventario actual: stock por polvorín y por material.",
  "Movimientos: historial filtrable por fecha (desde / hasta).",
  "Transportes: listado completo con estados y destinos.",
  "Para descargar: en cada sección hay un botón Exportar CSV. Se descarga directamente al equipo.",
]);
h3("Reportes en PDF");
bullets([
  "Reporte de cumplimiento: documento institucional con tapa, inventario, movimientos del período, transportes y alertas activas. Pensado para presentar a la autoridad de aplicación.",
  "Trazabilidad por lote: historia completa de un lote específico para auditorías puntuales.",
  "Ambos se generan desde el Dashboard o desde el detalle del material correspondiente.",
]);
callout(
  "Quién puede descargar reportes",
  "Solo los roles Supervisor y Oficial de Cumplimiento tienen acceso a los reportes. Los Operarios pueden consultar la información en pantalla pero no exportarla.",
);

// ==================== 11 USUARIOS ====================
h1("11. Gestión de usuarios y roles");
p(
  "Esta sección solo está disponible para el Oficial de Cumplimiento. Se accede desde el menú lateral en Usuarios.",
);
h3("Cambiar el rol de un usuario");
bullets([
  "Entrá a Usuarios.",
  "Buscá al usuario en la tabla.",
  "Tocá el selector de rol en la columna Acciones.",
  "Elegí Operario, Supervisor u Oficial. El cambio se aplica al instante.",
]);
callout(
  "Buena práctica",
  "Mantené al menos dos Oficiales de Cumplimiento activos en todo momento. Si el único Oficial pierde acceso, no va a quedar nadie con permisos para gestionar el sistema.",
);

// ==================== 12 NOTIFICACIONES ====================
h1("12. Notificaciones y configuración");
h3("Panel de notificaciones (campana)");
p(
  "El ícono de campana arriba a la derecha muestra cuántas alertas activas hay y permite abrir un panel rápido con las primeras 8. Desde ahí podés ir al detalle completo en la sección Alertas.",
);
h3("Menú de configuración (rueda)");
bullets([
  "Mi perfil: cambiá tu nombre, foto, contraseña, métodos de inicio de sesión.",
  "Gestionar usuarios (solo Oficial): atajo a la sección Usuarios.",
  "Cerrar sesión: terminá tu sesión actual de forma segura.",
]);

// ==================== 13 PWA ====================
h1("13. Instalación como app en el celular");
p(
  "PolvorinControl es una Progressive Web App (PWA), lo que significa que se puede instalar en cualquier celular como si fuera una app nativa, sin pasar por Play Store ni App Store.",
);
h3("Android (Chrome)");
bullets([
  "Abrí la URL del sistema en Chrome.",
  "Tocá el menú de tres puntos arriba a la derecha.",
  "Elegí Agregar a pantalla de inicio o Instalar app.",
  "Aceptá. El ícono naranja de PolvorinControl queda en tu pantalla de inicio.",
]);
h3("iPhone (Safari)");
bullets([
  "Abrí la URL del sistema en Safari.",
  "Tocá el botón Compartir (cuadrado con flecha hacia arriba).",
  "Elegí Agregar a pantalla de inicio.",
  "Confirmá el nombre y tocá Agregar.",
]);

// ==================== 14 FAQ ====================
h1("14. Preguntas frecuentes");
h3("¿Olvidé mi contraseña, qué hago?");
p(
  "En la pantalla de inicio de sesión, tocá el enlace ¿Olvidaste tu contraseña? e ingresá tu mail. Vas a recibir un enlace para restablecerla.",
);
h3("¿Puedo usar el sistema sin internet?");
p(
  "Una vez instalado como app, podés consultar la información cargada previamente sin conexión. Para registrar movimientos, transportes o actualizar GPS necesitás internet.",
);
h3("¿Cómo registro un material vencido para descarte?");
p(
  "Cargá un movimiento de tipo Egreso, indicá la cantidad total y aclará en observaciones que es para descarte por vencimiento. Quedá registrado en la trazabilidad del lote.",
);
h3("¿Puedo borrar un movimiento mal cargado?");
p(
  "Por trazabilidad y auditoría, los movimientos no se pueden borrar. Si cargaste algo mal, registrá un movimiento de corrección con observaciones que aclaren el motivo.",
);
h3("¿Quién ve mi ubicación cuando comparto GPS?");
p(
  "Solo los usuarios autenticados del sistema con permiso de ver el transporte. La ubicación se guarda únicamente para ese transporte específico, no se hace seguimiento personal.",
);

// Footer on each page would go here if needed
doc.end();
console.log("Manual generado en:", outPath);
