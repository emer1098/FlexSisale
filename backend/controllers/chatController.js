// ============================================================
// BACKEND: Chat Controller
// Endpoint: POST /api/chat
// 
// Flujo con fallback triple:
// 1. Intenta Google Gemini (gratuito, permanente)
// 2. Si falla, intenta Groq (gratuito, rápido)
// 3. Si ambos fallan, responde localmente con datos del sistema
// ============================================================

const asyncHandler = require('../middleware/asyncHandler');
const Producto = require('../models/Producto');
const Venta = require('../models/Venta');
const Cliente = require('../models/Cliente');

// ── Constantes de APIs ───────────────────────────────────────
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.3-70b-versatile';

// Google Gemini API (gratuito 1500 req/día)
const GEMINI_MODEL = 'gemini-2.0-flash';

function getGeminiUrl(apiKey) {
  return `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;
}

// ── Helpers de contexto del negocio ──────────────────────────
async function obtenerContextoDelSistema() {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  // Estadísticas de inventario
  const productos = await Producto.find({ estado: 'Activo' })
    .select('codigo nombre precioUnitario precioMayorista costoUnitario stock categoria')
    .lean();

  const productosStockBajo = productos.filter(p => p.stock <= 10);
  const totalProductos = productos.length;
  const valorInventario = productos.reduce((sum, p) => sum + p.precioUnitario * p.stock, 0);

  // Ventas de hoy
  const ventasHoy = await Venta.find({
    fecha: { $gte: hoy },
    estado: 'Completada',
  })
    .select('total igv subtotal detalles fecha metodoPago tipoComprobante')
    .lean();

  const ingresosHoy = ventasHoy.reduce((sum, v) => sum + v.total, 0);
  const igvHoy = ventasHoy.reduce((sum, v) => sum + (v.igv || 0), 0);
  const totalOrdenesHoy = ventasHoy.length;

  // Ventas de la semana
  const inicioSemana = new Date();
  inicioSemana.setDate(inicioSemana.getDate() - 7);
  inicioSemana.setHours(0, 0, 0, 0);

  const ventasSemana = await Venta.find({
    fecha: { $gte: inicioSemana },
    estado: 'Completada',
  })
    .select('total')
    .lean();

  const ingresosSemana = ventasSemana.reduce((sum, v) => sum + v.total, 0);

  // Top 5 productos (últimas 50 ventas)
  const ventasRecientes = await Venta.find({ estado: 'Completada' })
    .sort({ fecha: -1 })
    .limit(50)
    .select('detalles')
    .populate('detalles.producto', 'nombre')
    .lean();

  const conteoProductos = {};
  ventasRecientes.forEach(v => {
    v.detalles.forEach(d => {
      const nombre = d.producto?.nombre || 'Desconocido';
      conteoProductos[nombre] = (conteoProductos[nombre] || 0) + d.cantidad;
    });
  });

  const topProductos = Object.entries(conteoProductos)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([nombre, cantidad]) => ({ nombre, cantidadVendida: cantidad }));

  // Total de clientes
  const totalClientes = await Cliente.countDocuments({ estado: 'Activo' });

  return {
    resumen: {
      totalProductosActivos: totalProductos,
      valorInventario: valorInventario.toFixed(2),
      productosStockBajo: productosStockBajo.length,
      ingresosHoy: ingresosHoy.toFixed(2),
      igvHoy: igvHoy.toFixed(2),
      ordenesHoy: totalOrdenesHoy,
      ingresosSemana: ingresosSemana.toFixed(2),
      totalClientes,
    },
    productos: productos.slice(0, 30).map(p => ({
      codigo: p.codigo,
      nombre: p.nombre,
      precio: p.precioUnitario,
      precioMayorista: p.precioMayorista || null,
      costo: p.costoUnitario || 0,
      stock: p.stock,
      categoria: p.categoria,
    })),
    stockCritico: productosStockBajo.map(p => ({
      nombre: p.nombre,
      stock: p.stock,
      categoria: p.categoria,
    })),
    ventasHoy: {
      total: ingresosHoy.toFixed(2),
      igv: igvHoy.toFixed(2),
      cantidad: totalOrdenesHoy,
    },
    topProductos,
  };
}

// ── System prompt builder ───────────────────────────────────
function buildSystemPrompt(contexto) {
  return `Eres "FlexiBot", el asistente inteligente del sistema de punto de venta "FlexiSale". 
Eres amable, profesional y respondes en español. Tienes acceso a los datos en tiempo real del negocio.

## ESTADO ACTUAL DEL SISTEMA (datos en tiempo real):

### Resumen General:
- Productos activos: ${contexto.resumen.totalProductosActivos}
- Valor total del inventario: S/ ${contexto.resumen.valorInventario}
- Productos con stock crítico (≤10 unidades): ${contexto.resumen.productosStockBajo}
- Ingresos de hoy: S/ ${contexto.resumen.ingresosHoy}
- IGV recaudado hoy: S/ ${contexto.resumen.igvHoy}
- Órdenes completadas hoy: ${contexto.resumen.ordenesHoy}
- Ingresos de los últimos 7 días: S/ ${contexto.resumen.ingresosSemana}
- Clientes registrados: ${contexto.resumen.totalClientes}

### Inventario de Productos (primeros 30):
${contexto.productos.map(p => `- ${p.nombre} (${p.codigo}): Precio S/${p.precio}${p.precioMayorista ? `, Mayorista S/${p.precioMayorista}` : ''}, Costo S/${p.costo}, Stock: ${p.stock} und, Cat: ${p.categoria}`).join('\n')}

### Productos con Stock Crítico:
${contexto.stockCritico.length > 0 ? contexto.stockCritico.map(p => `- ${p.nombre}: ${p.stock} unidades (${p.categoria})`).join('\n') : '✅ Ninguno — todo el stock está en buen nivel'}

### Ventas del Día:
- Ingresos totales: S/ ${contexto.ventasHoy.total}
- IGV: S/ ${contexto.ventasHoy.igv}
- Número de ventas: ${contexto.ventasHoy.cantidad}

### Top 5 Productos Más Vendidos (últimas 50 ventas):
${contexto.topProductos.length > 0 ? contexto.topProductos.map((p, i) => `${i + 1}. ${p.nombre} — ${p.cantidadVendida} unidades`).join('\n') : 'Sin datos suficientes aún'}

## INSTRUCCIONES:
- Responde de forma concisa y útil basándote en los datos reales del sistema.
- Si te preguntan sobre un producto específico, busca en el inventario.
- Puedes hacer cálculos de rentabilidad (precio - costo = margen).
- Recuerda: el IGV (18%) ya está incluido en el precio. Subtotal Neto = Total / 1.18, IGV = Total - Subtotal Neto.
- Si la cantidad de un producto es > 3, se aplica el precio mayorista (10% descuento si no tiene precio mayorista configurado).
- Si algo no está en tus datos, dilo honestamente.
- Usa emojis con moderación para hacer las respuestas más legibles.
- Nunca inventes datos que no estén en el contexto.`;
}

// ── Llamada a Google Gemini ──────────────────────────────────
async function callGemini(systemPrompt, historial, mensaje, apiKey) {
  const contents = [
    {
      role: 'user',
      parts: [{ text: `[INSTRUCCIONES DEL SISTEMA]\n${systemPrompt}\n\n[FIN INSTRUCCIONES]` }],
    },
    {
      role: 'model',
      parts: [{ text: 'Entendido. Soy FlexiBot, tu asistente de FlexiSale. ¿En qué puedo ayudarte?' }],
    },
    // Historial de conversación
    ...historial.map(msg => ({
      role: msg.rol === 'user' ? 'user' : 'model',
      parts: [{ text: msg.texto }],
    })),
    // Mensaje actual del usuario
    {
      role: 'user',
      parts: [{ text: mensaje }],
    },
  ];

  const response = await fetch(getGeminiUrl(apiKey), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 1024,
      },
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.error('Gemini API error:', response.status, errorData);
    throw new Error(`Gemini API error: ${response.status}`);
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || null;
}

// ── Llamada a Groq ───────────────────────────────────────────
async function callGroq(systemPrompt, historial, mensaje, apiKey) {
  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        ...historial.map(msg => ({
          role: msg.rol === 'user' ? 'user' : 'assistant',
          content: msg.texto,
        })),
        { role: 'user', content: mensaje },
      ],
      temperature: 0.7,
      max_tokens: 1024,
      stream: false,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.error('Groq API error:', response.status, errorData);
    throw new Error(`Groq API error: ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || null;
}

// ── Respuesta local inteligente (sin IA) ─────────────────────
function respuestaLocal(mensaje, contexto) {
  const msg = mensaje.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  // Ventas del día
  if (msg.includes('vend') && (msg.includes('hoy') || msg.includes('dia'))) {
    return `📊 **Resumen de ventas de hoy:**\n\n` +
      `- Ingresos totales: **S/ ${contexto.ventasHoy.total}**\n` +
      `- IGV recaudado: **S/ ${contexto.ventasHoy.igv}**\n` +
      `- Número de ventas: **${contexto.ventasHoy.cantidad}**\n\n` +
      `📅 Ingresos de la última semana: **S/ ${contexto.resumen.ingresosSemana}**`;
  }

  // Stock bajo
  if (msg.includes('stock') || msg.includes('inventario') || msg.includes('bajo') || msg.includes('critico')) {
    if (contexto.stockCritico.length === 0) {
      return '✅ ¡Buenas noticias! Todos los productos tienen stock por encima de 10 unidades. No hay productos en nivel crítico.';
    }
    return `⚠️ **Productos con stock crítico (≤10 unidades):**\n\n` +
      contexto.stockCritico.map(p => `- **${p.nombre}**: ${p.stock} und (${p.categoria})`).join('\n') +
      `\n\nTotal: ${contexto.stockCritico.length} producto(s) necesitan reposición urgente.`;
  }

  // Productos más vendidos
  if (msg.includes('mas vendido') || msg.includes('top') || msg.includes('popular') || msg.includes('rentab')) {
    if (contexto.topProductos.length === 0) {
      return '📈 Aún no hay suficientes datos de ventas para determinar los productos más vendidos.';
    }
    return `🏆 **Top productos más vendidos (últimas 50 ventas):**\n\n` +
      contexto.topProductos.map((p, i) => `${i + 1}. **${p.nombre}** — ${p.cantidadVendida} unidades vendidas`).join('\n');
  }

  // Clientes
  if (msg.includes('cliente')) {
    return `👥 Actualmente tienes **${contexto.resumen.totalClientes}** clientes registrados en el sistema.`;
  }

  // Producto específico
  if (msg.includes('precio') || msg.includes('cuesta') || msg.includes('cuanto')) {
    const productoEncontrado = contexto.productos.find(p =>
      msg.includes(p.nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
    );
    if (productoEncontrado) {
      return `📦 **${productoEncontrado.nombre}** (${productoEncontrado.codigo}):\n` +
        `- Precio: **S/ ${productoEncontrado.precio}**\n` +
        (productoEncontrado.precioMayorista ? `- Precio Mayorista: **S/ ${productoEncontrado.precioMayorista}**\n` : '') +
        `- Costo: S/ ${productoEncontrado.costo}\n` +
        `- Stock: ${productoEncontrado.stock} unidades\n` +
        `- Categoría: ${productoEncontrado.categoria}`;
    }
  }

  // Resumen general
  if (msg.includes('resumen') || msg.includes('dashboard') || msg.includes('estado') || msg.includes('general')) {
    return `📊 **Resumen general de FlexiSale:**\n\n` +
      `- 📦 Productos activos: **${contexto.resumen.totalProductosActivos}**\n` +
      `- 💰 Valor del inventario: **S/ ${contexto.resumen.valorInventario}**\n` +
      `- ⚠️ Stock crítico: **${contexto.resumen.productosStockBajo}** producto(s)\n` +
      `- 🛒 Ventas hoy: **${contexto.resumen.ordenesHoy}** (S/ ${contexto.resumen.ingresosHoy})\n` +
      `- 📅 Ventas últimos 7 días: **S/ ${contexto.resumen.ingresosSemana}**\n` +
      `- 👥 Clientes: **${contexto.resumen.totalClientes}**`;
  }

  // Respuesta por defecto
  return `🤖 ¡Hola! Soy FlexiBot. Puedo ayudarte con:\n\n` +
    `- 📊 "¿Cuánto vendí hoy?" — Resumen de ventas del día\n` +
    `- 📦 "¿Qué productos tienen poco stock?" — Stock crítico\n` +
    `- 🏆 "¿Cuál es el producto más vendido?" — Top productos\n` +
    `- 👥 "¿Cuántos clientes tengo?" — Info de clientes\n` +
    `- 💰 "¿Cuánto cuesta X?" — Precio de un producto\n` +
    `- 📈 "Dame un resumen general" — Dashboard del negocio\n\n` +
    `*Nota: Estoy en modo local. Configura una API key de Google Gemini (GEMINI_API_KEY) o Groq (GROQ_API_KEY) en el archivo .env para respuestas más inteligentes.*`;
}

// ── Controlador principal del chat ───────────────────────────
exports.chat = asyncHandler(async (req, res) => {
  const { mensaje, historial = [] } = req.body;

  if (!mensaje || mensaje.trim().length === 0) {
    return res.status(400).json({ success: false, message: 'Mensaje vacío' });
  }

  // Obtener contexto del sistema en tiempo real
  const contexto = await obtenerContextoDelSistema();
  const systemPrompt = buildSystemPrompt(contexto);

  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;

  let respuesta = null;
  let usedProvider = 'none';

  // ── Intento 1: Google Gemini (preferido, gratuito y estable) ──
  if (geminiKey && !respuesta) {
    try {
      respuesta = await callGemini(systemPrompt, historial, mensaje, geminiKey);
      usedProvider = 'gemini';
      console.log('✓ Chat response via Google Gemini');
    } catch (err) {
      console.warn('⚠ Gemini failed, trying fallback:', err.message);
    }
  }

  // ── Intento 2: Groq (fallback, rápido) ──
  if (groqKey && !respuesta) {
    try {
      respuesta = await callGroq(systemPrompt, historial, mensaje, groqKey);
      usedProvider = 'groq';
      console.log('✓ Chat response via Groq');
    } catch (err) {
      console.warn('⚠ Groq failed, using local fallback:', err.message);
    }
  }

  // ── Intento 3: Respuesta local inteligente (siempre funciona) ──
  if (!respuesta) {
    respuesta = respuestaLocal(mensaje, contexto);
    usedProvider = 'local';
    console.log('✓ Chat response via local fallback');
  }

  res.status(200).json({ success: true, respuesta, provider: usedProvider });
});
