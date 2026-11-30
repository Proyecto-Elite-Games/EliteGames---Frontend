import React, { useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import logoEliteGames from "../../assets/img/elite_games_isotipo.svg";

const PORTADA_RESPALDO = logoEliteGames;

const PRECIOS_REFERENCIA_JUEGOS = {
  cuphead: 49900,
  'gta vi': 299900,
  minecraft: 119900,
};

const PORTADAS_REFERENCIA_JUEGOS = {
  cuphead:
    'https://res.cloudinary.com/ghoav03o/image/upload/v1795651073/6e24b0ab10971eb2affa91484af59161.jpg',
  'gta vi':
    'https://res.cloudinary.com/ghoav03o/image/upload/v1795651059/1fbbde827fd01ad7c65495dd61895644.jpg',
  'grand theft auto':
    'https://res.cloudinary.com/ghoav03o/image/upload/v1795651059/1fbbde827fd01ad7c65495dd61895644.jpg',
  minecraft:
    'https://res.cloudinary.com/ghoav03o/image/upload/v1795651072/01d746eef97532f8db1141ce769fc99a.jpg',
};

const parsearPrecioSeguro = (val) => {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') {
    return Number.isFinite(val) && val > 0 ? val : 0;
  }
  const limpio = String(val).trim().replace(/[^0-9.,-]/g, '');
  if (!limpio) return 0;
  const sinMiles = limpio.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  const num = Number(sinMiles);
  return Number.isFinite(num) && num > 0 ? num : 0;
};

const resolverPrecioUnitario = (linea, juegoMatch) => {
  const candidatos = [
    linea?.precioUnitario,
    linea?.precio_unitario,
    linea?.precio,
    linea?.precio_cop,
    linea?.valor,
    linea?.price,
    juegoMatch?.precio,
    juegoMatch?.precio_cop,
    juegoMatch?.precioUnitario,
    juegoMatch?.valor,
    juegoMatch?.price,
  ];
  for (const c of candidatos) {
    const p = parsearPrecioSeguro(c);
    if (p > 0) return p;
  }
  const clave = String(linea?.nombre ?? linea?.titulo ?? juegoMatch?.titulo ?? '')
    .trim()
    .toLowerCase();
  if (clave && PRECIOS_REFERENCIA_JUEGOS[clave]) {
    return PRECIOS_REFERENCIA_JUEGOS[clave];
  }
  for (const [k, pRef] of Object.entries(PRECIOS_REFERENCIA_JUEGOS)) {
    if (clave.includes(k)) return pRef;
  }
  return 0;
};

const resolverPortadaItemPedido = (item, juegosCatalogo) => {
  const directa = String(item?.imagen || item?.imagen_url || item?.portada || '').trim();
  if (directa) return directa;

  const tituloItem = String(item?.titulo || item?.nombre || '').trim().toLowerCase();
  const match = Array.isArray(juegosCatalogo)
    ? juegosCatalogo.find(
        (j) =>
          (item?.juegoId && String(j.id) === String(item.juegoId)) ||
          (item?.id && String(j.id) === String(item.id)) ||
          (tituloItem && String(j.titulo || '').trim().toLowerCase() === tituloItem)
      )
    : null;

  if (match) {
    const imgMatch = String(match?.imagen || match?.imagen_url || '').trim();
    if (imgMatch) return imgMatch;
  }

  for (const [clave, url] of Object.entries(PORTADAS_REFERENCIA_JUEGOS)) {
    if (tituloItem.includes(clave)) return url;
  }

  return PORTADA_RESPALDO;
};

const normalizarItemsPedido = (pedido, juegosCatalogo) => {
  const rawItems =
    Array.isArray(pedido?.items) && pedido.items.length > 0
      ? pedido.items
      : typeof pedido?.juegos === 'string'
      ? pedido.juegos
          .split(',')
          .map((t, idx) => ({ id: `${pedido?.id || 'ped'}-${idx}`, titulo: t.trim(), cantidad: 1 }))
          .filter((x) => x.titulo)
      : [];

  return rawItems.map((it, idx) => {
    const obj = typeof it === 'string' ? { id: idx, titulo: it, cantidad: 1 } : it || {};
    const tituloCandidato = String(obj.titulo || obj.nombre || '').trim().toLowerCase();
    const match = Array.isArray(juegosCatalogo)
      ? juegosCatalogo.find(
          (j) =>
            (obj.juegoId && String(j.id) === String(obj.juegoId)) ||
            (obj.id && String(j.id) === String(obj.id)) ||
            (tituloCandidato && String(j.titulo || '').trim().toLowerCase() === tituloCandidato)
        )
      : null;

    const cantidad = Math.max(1, Number(obj.cantidad || 1) || 1);
    const precioUnitario = resolverPrecioUnitario(obj, match);
    const subGuardado = parsearPrecioSeguro(obj.subtotalLinea ?? obj.subtotal);
    const subtotal = subGuardado > 0 ? subGuardado : precioUnitario * cantidad;
    const imagen = resolverPortadaItemPedido(obj, juegosCatalogo);

    return {
      id: obj.juegoId ?? obj.id ?? `${pedido?.id || 'item'}-${idx}`,
      titulo: obj.titulo || obj.nombre || match?.titulo || `Juego #${idx + 1}`,
      categoria: obj.categoria || match?.categoria || 'JUEGO DIGITAL',
      estudio: obj.estudio || match?.estudio || 'ELITE GAMES',
      imagen,
      cantidad,
      precioUnitario,
      subtotal,
    };
  });
};

const calcularTotalPedidoSeguro = (pedido, itemsNormalizados) => {
  const sumaItems = itemsNormalizados.reduce((acc, it) => acc + Number(it.subtotal || 0), 0);
  if (sumaItems > 0) return sumaItems;
  const totalGuardado = parsearPrecioSeguro(pedido?.total);
  return totalGuardado > 0 ? totalGuardado : 0;
};

export default function MisPedidos({
  pedidos = [],
  juegosCatalogo = [],
  onIrCatalogo,
  onActualizarPedidos,
  onCancelarPedido,
  onEliminarPedido,
  onNotificar,
}) {
  const [filtroEstado, setFiltroEstado] = useState('TODOS');
  const [busqueda, setBusqueda] = useState('');

  const cop = (v) =>
    '$' + Number(v || 0).toLocaleString('es-CO', { minimumFractionDigits: 0 });

  const pedidosEnriquecidos = useMemo(() => {
    return (Array.isArray(pedidos) ? pedidos : []).map((ped) => {
      const itemsDetallados = normalizarItemsPedido(ped, juegosCatalogo);
      const totalCalculado = calcularTotalPedidoSeguro(ped, itemsDetallados);
      const estadoTexto = String(ped?.estado || 'Completado');
      const estadoUpper = estadoTexto.toUpperCase();
      const esCancelado = estadoUpper.includes('CANCEL');
      const esPendiente = estadoUpper.includes('PEND') || estadoUpper.includes('PROCESO');

      return {
        ...ped,
        itemsDetallados,
        totalCalculado,
        estadoTexto,
        esCancelado,
        esPendiente,
      };
    });
  }, [pedidos, juegosCatalogo]);

  const totalInvertidoActivos = useMemo(() => {
    return pedidosEnriquecidos
      .filter((p) => !p.esCancelado)
      .reduce((acc, p) => acc + Number(p.totalCalculado || 0), 0);
  }, [pedidosEnriquecidos]);

  const totalJuegosComprados = useMemo(() => {
    return pedidosEnriquecidos
      .filter((p) => !p.esCancelado)
      .reduce(
        (acc, p) =>
          acc + p.itemsDetallados.reduce((s, it) => s + Number(it.cantidad || 1), 0),
        0
      );
  }, [pedidosEnriquecidos]);

  const pedidosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return pedidosEnriquecidos.filter((p) => {
      const coincideEstado =
        filtroEstado === 'TODOS' ||
        (filtroEstado === 'ACTIVOS' && !p.esCancelado) ||
        (filtroEstado === 'CANCELADOS' && p.esCancelado);

      if (!q) return coincideEstado;
      const coincideId = String(p.id || '').toLowerCase().includes(q);
      const coincideJuego = p.itemsDetallados.some((it) =>
        String(it.titulo || '').toLowerCase().includes(q)
      );
      return coincideEstado && (coincideId || coincideJuego);
    });
  }, [pedidosEnriquecidos, filtroEstado, busqueda]);

  const manejarCancelar = async (pedido) => {
    if (!pedido || pedido.esCancelado) return;

    const confirmacion = await Swal.fire({
      icon: 'warning',
      title: `¿Cancelar compra ${pedido.id}?`,
      text: 'Si confirmas, pasará a estado Cancelada y se notificará para ocultarla al administrador.',
      background: '#131826',
      color: '#ffffff',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#334155',
      confirmButtonText: 'Sí, cancelar compra',
      cancelButtonText: 'Mantener compra',
    });

    const estadoFinal = confirmacion.isConfirmed ? 'Cancelada' : pedido.estadoTexto || 'Completada';

    if (!confirmacion.isConfirmed) {
      const actualizados = pedidosEnriquecidos.map((p) =>
        String(p.id) === String(pedido.id) ? { ...p, estado: estadoFinal } : p
      );
      if (typeof onActualizarPedidos === 'function') {
        await onActualizarPedidos(actualizados);
      }
      return;
    }

    const actualizados = pedidosEnriquecidos.map((p) =>
      String(p.id) === String(pedido.id)
        ? { ...p, estado: 'Cancelada', ocultoParaAdmin: true }
        : p
    );

    try {
      window.dispatchEvent(
        new CustomEvent('elitegames:compra-cancelada', {
          detail: { pedidoId: pedido.id, ocultarAlAdmin: true },
        })
      );
    } catch {
      // Ignora si el entorno no soporta CustomEvent
    }

    if (typeof onActualizarPedidos === 'function') {
      await onActualizarPedidos(actualizados);
    } else if (typeof onCancelarPedido === 'function') {
      await onCancelarPedido(pedido.id);
    }
    if (typeof onNotificar === 'function') {
      onNotificar(
        'ok',
        'Compra cancelada',
        `La compra ${pedido.id} ahora figura como Cancelada y se oculta al administrador.`,
        2400
      );
    }
  };

  const manejarEliminar = async (pedido) => {
    if (!pedido) return;

    const confirmacion = await Swal.fire({
      icon: 'warning',
      title: `¿Eliminar ${pedido.id} del historial?`,
      text: 'Esta acción quitará este pedido de tu lista de Mis pedidos.',
      background: '#131826',
      color: '#ffffff',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#334155',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
    });

    if (!confirmacion.isConfirmed) return;

    const restantes = pedidosEnriquecidos.filter(
      (p) => String(p.id) !== String(pedido.id)
    );
    if (typeof onActualizarPedidos === 'function') {
      await onActualizarPedidos(restantes);
    } else if (typeof onEliminarPedido === 'function') {
      await onEliminarPedido(pedido.id);
    }
    if (typeof onNotificar === 'function') {
      onNotificar(
        'ok',
        'Pedido eliminado',
        `El pedido ${pedido.id} se eliminó de tu historial.`,
        2200
      );
    }
  };

  return (
    <div style={{ maxWidth: '940px', margin: '0 auto', paddingBottom: '44px' }}>
      {pedidosEnriquecidos.length === 0 ? (
        <div
          style={{
            backgroundColor: 'rgba(13, 18, 30, 0.58)',
            padding: '54px 32px',
            borderRadius: '16px',
            border: '1px solid rgba(255,255,255,0.08)',
            textAlign: 'center',
          }}
        >
          <p style={{ color: '#94a3b8', marginBottom: '20px', fontSize: '1.1rem' }}>
            Aún no has realizado ningún pedido.
          </p>
          <button
            type="button"
            onClick={onIrCatalogo}
            className="btn-hover"
            style={{
              padding: '12px 24px',
              backgroundColor: '#00ff66',
              color: '#0b0f19',
              border: 'none',
              borderRadius: '8px',
              fontWeight: '800',
              cursor: 'pointer',
            }}
          >
            Explorar Catalogo
          </button>
        </div>
      ) : (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: '14px',
              marginBottom: '20px',
            }}
          >
            <div
              style={{
                backgroundColor: 'rgba(13, 18, 30, 0.62)',
                border: '1px solid rgba(255,255,255,0.09)',
                borderRadius: '14px',
                padding: '16px 20px',
              }}
            >
              <div
                style={{
                  fontSize: '0.74rem',
                  color: '#94a3b8',
                  textTransform: 'uppercase',
                  fontWeight: '700',
                }}
              >
                Pedidos registrados
              </div>
              <div
                style={{
                  fontSize: '1.55rem',
                  fontWeight: '900',
                  color: '#fff',
                  marginTop: '4px',
                }}
              >
                {pedidosEnriquecidos.length}
              </div>
            </div>

            <div
              style={{
                backgroundColor: 'rgba(13, 18, 30, 0.62)',
                border: '1px solid rgba(56, 189, 248, 0.25)',
                borderRadius: '14px',
                padding: '16px 20px',
              }}
            >
              <div
                style={{
                  fontSize: '0.74rem',
                  color: '#94a3b8',
                  textTransform: 'uppercase',
                  fontWeight: '700',
                }}
              >
                Juegos adquiridos
              </div>
              <div
                style={{
                  fontSize: '1.55rem',
                  fontWeight: '900',
                  color: '#38bdf8',
                  marginTop: '4px',
                }}
              >
                {totalJuegosComprados}
              </div>
            </div>

            <div
              style={{
                backgroundColor: 'rgba(13, 18, 30, 0.62)',
                border: '1px solid rgba(0, 255, 102, 0.28)',
                borderRadius: '14px',
                padding: '16px 20px',
              }}
            >
              <div
                style={{
                  fontSize: '0.74rem',
                  color: '#94a3b8',
                  textTransform: 'uppercase',
                  fontWeight: '700',
                }}
              >
                Total comprado
              </div>
              <div
                style={{
                  fontSize: '1.55rem',
                  fontWeight: '900',
                  color: '#00ff66',
                  marginTop: '4px',
                }}
              >
                {cop(totalInvertidoActivos)}
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
              marginBottom: '20px',
            }}
          >
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {[
                { id: 'TODOS', label: `Todos (${pedidosEnriquecidos.length})` },
                {
                  id: 'ACTIVOS',
                  label: `Activos (${pedidosEnriquecidos.filter((p) => !p.esCancelado).length})`,
                },
                {
                  id: 'CANCELADOS',
                  label: `Cancelados (${pedidosEnriquecidos.filter((p) => p.esCancelado).length})`,
                },
              ].map((tab) => {
                const activa = filtroEstado === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFiltroEstado(tab.id)}
                    className="btn-hover"
                    style={{
                      padding: '8px 14px',
                      borderRadius: '999px',
                      border: activa
                        ? '1px solid #00ff66'
                        : '1px solid rgba(255,255,255,0.12)',
                      backgroundColor: activa
                        ? 'rgba(0,255,102,0.15)'
                        : 'rgba(13, 18, 30, 0.65)',
                      color: activa ? '#00ff66' : '#cbd5e1',
                      fontWeight: '700',
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              placeholder="Buscar por código PED-... o juego..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              style={{
                minWidth: '240px',
                flex: '0 1 300px',
                padding: '9px 14px',
                borderRadius: '10px',
                border: '1px solid rgba(255,255,255,0.14)',
                backgroundColor: 'rgba(13, 18, 30, 0.65)',
                color: '#fff',
                fontSize: '0.86rem',
                outline: 'none',
              }}
            />
          </div>

          {pedidosFiltrados.length === 0 ? (
            <div
              style={{
                backgroundColor: 'rgba(13, 18, 30, 0.58)',
                padding: '36px',
                borderRadius: '14px',
                border: '1px solid rgba(255,255,255,0.08)',
                textAlign: 'center',
                color: '#94a3b8',
              }}
            >
              No hay pedidos que coincidan con el filtro seleccionado.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {pedidosFiltrados.map((ped) => (
                <div
                  key={ped.id}
                  style={{
                    backgroundColor: 'rgba(13, 18, 30, 0.64)',
                    padding: '22px 24px',
                    borderRadius: '16px',
                    border: ped.esCancelado
                      ? '1px solid rgba(239, 68, 68, 0.28)'
                      : '1px solid rgba(0, 255, 102, 0.2)',
                    boxShadow: '0 12px 28px rgba(0, 0, 0, 0.35)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      flexWrap: 'wrap',
                      marginBottom: '16px',
                      paddingBottom: '12px',
                      borderBottom: '1px solid rgba(255,255,255,0.08)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span
                        style={{
                          fontWeight: '900',
                          fontSize: '1.05rem',
                          color: ped.esCancelado ? '#f87171' : '#00ff66',
                          letterSpacing: '0.4px',
                        }}
                      >
                        {ped.id}
                      </span>
                      <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
                        Fecha: {ped.fecha}
                      </span>
                    </div>

                    <span
                      style={{
                        padding: '5px 12px',
                        borderRadius: '999px',
                        fontSize: '0.78rem',
                        fontWeight: '800',
                        backgroundColor: ped.esCancelado
                          ? 'rgba(239, 68, 68, 0.14)'
                          : 'rgba(0, 255, 102, 0.14)',
                        color: ped.esCancelado ? '#fca5a5' : '#00ff66',
                        border: ped.esCancelado
                          ? '1px solid rgba(239, 68, 68, 0.35)'
                          : '1px solid rgba(0, 255, 102, 0.32)',
                      }}
                    >
                      {ped.estadoTexto}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                      gap: '12px',
                      marginBottom: '18px',
                    }}
                  >
                    {ped.itemsDetallados.map((juegoItem) => (
                      <div
                        key={`${ped.id}-${juegoItem.id}-${juegoItem.titulo}`}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          padding: '10px 12px',
                          borderRadius: '12px',
                          backgroundColor: 'rgba(9, 13, 23, 0.85)',
                          border: '1px solid rgba(255,255,255,0.07)',
                        }}
                      >
                        <img
                          src={juegoItem.imagen || PORTADA_RESPALDO}
                          alt={juegoItem.titulo}
                          onError={(e) => {
                            if (e.currentTarget.src !== PORTADA_RESPALDO) {
                              e.currentTarget.src = PORTADA_RESPALDO;
                            }
                          }}
                          style={{
                            width: '56px',
                            height: '74px',
                            borderRadius: '8px',
                            objectFit: 'cover',
                            flexShrink: 0,
                            border: '1px solid rgba(255,255,255,0.12)',
                            backgroundColor: '#0b0f19',
                          }}
                        />

                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              fontSize: '0.68rem',
                              color: '#38bdf8',
                              fontWeight: '800',
                              textTransform: 'uppercase',
                              letterSpacing: '0.4px',
                            }}
                          >
                            {juegoItem.categoria} • {juegoItem.estudio}
                          </div>
                          <div
                            style={{
                              fontSize: '0.95rem',
                              fontWeight: '800',
                              color: '#fff',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              margin: '2px 0',
                            }}
                            title={juegoItem.titulo}
                          >
                            {juegoItem.titulo}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                            Cant.:{' '}
                            <strong style={{ color: '#e2e8f0' }}>{juegoItem.cantidad}</strong>
                            {juegoItem.precioUnitario > 0 && (
                              <span> • Unit.: {cop(juegoItem.precioUnitario)}</span>
                            )}
                          </div>
                          <div
                            style={{
                              fontSize: '0.84rem',
                              fontWeight: '800',
                              color: '#00ff66',
                              marginTop: '2px',
                            }}
                          >
                            {cop(juegoItem.subtotal)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      flexWrap: 'wrap',
                      paddingTop: '12px',
                      borderTop: '1px solid rgba(255,255,255,0.07)',
                    }}
                  >
                    <div style={{ fontWeight: '900', fontSize: '1.12rem', color: '#fff' }}>
                      Total del pedido:{' '}
                      <span style={{ color: ped.esCancelado ? '#94a3b8' : '#00ff66' }}>
                        {cop(ped.totalCalculado)}
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        flexWrap: 'wrap',
                      }}
                    >
                      {!ped.esCancelado && (
                        <button
                          type="button"
                          onClick={() => manejarCancelar(ped)}
                          className="btn-hover"
                          style={{
                            padding: '8px 14px',
                            borderRadius: '8px',
                            border: '1px solid rgba(251, 191, 36, 0.45)',
                            backgroundColor: 'rgba(251, 191, 36, 0.12)',
                            color: '#fde68a',
                            fontWeight: '700',
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                          }}
                        >
                          Cancelar compra
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => manejarEliminar(ped)}
                        className="btn-hover"
                        style={{
                          padding: '8px 14px',
                          borderRadius: '8px',
                          border: '1px solid rgba(239, 68, 68, 0.35)',
                          backgroundColor: 'rgba(239, 68, 68, 0.12)',
                          color: '#fca5a5',
                          fontWeight: '700',
                          fontSize: '0.8rem',
                          cursor: 'pointer',
                        }}
                      >
                        Eliminar del historial
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}