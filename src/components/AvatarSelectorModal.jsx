import React, { useState } from 'react';

export const AVATARES_CLOUDINARY = [
  {
    id: 'avatar-1',
    nombre: 'Avatar 1',
    url: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795653263/Gemini_Generated_Image_f3mf25f3mf25f3mf.jpg',
  },
  {
    id: 'avatar-2',
    nombre: 'Avatar 2',
    url: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795653237/Gemini_Generated_Image_432wl4432wl4432w.jpg',
  },
  {
    id: 'avatar-3',
    nombre: 'Avatar 3',
    url: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795653224/Gemini_Generated_Image_syb9m5syb9m5syb9.jpg',
  },
  {
    id: 'avatar-4',
    nombre: 'Avatar 4',
    url: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795653217/Gemini_Generated_Image_bbe38mbbe38mbbe3.jpg',
  },
  {
    id: 'avatar-5',
    nombre: 'Avatar 5',
    url: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795653214/Gemini_Generated_Image_oq8m2joq8m2joq8m.jpg',
  },
  {
    id: 'avatar-6',
    nombre: 'Avatar 6',
    url: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795653208/Gemini_Generated_Image_40vt2t40vt2t40vt.jpg',
  },
];

export function AvatarConLapiz({
  src,
  alt = 'Avatar',
  size = 84,
  onClickLapiz,
  tituloLapiz = 'Editar avatar',
  mostrarLapiz = true,
}) {
  return (
    <div
      style={{
        position: 'relative',
        width: `${size}px`,
        height: `${size}px`,
        flexShrink: 0,
      }}
    >
      <img
        src={src || AVATARES_CLOUDINARY[0].url}
        alt={alt}
        width={size}
        height={size}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '50%',
          objectFit: 'cover',
          border: '2px solid #00ff66',
          display: 'block',
          boxShadow: '0 0 18px rgba(0, 255, 102, 0.22)',
        }}
      />

      {mostrarLapiz && (
        <button
          type="button"
          onClick={onClickLapiz}
          title={tituloLapiz}
          aria-label={tituloLapiz}
          style={{
            position: 'absolute',
            bottom: '0px',
            right: '0px',
            width: '30px',
            height: '30px',
            borderRadius: '50%',
            backgroundColor: '#00ff66',
            color: '#0b0f19',
            border: '2px solid #131826',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.45)',
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
            <path d="m15 5 4 4" />
          </svg>
        </button>
      )}
    </div>
  );
}

export default function AvatarSelectorPanel({
  avatarActual,
  onSeleccionarAvatar,
  avatares = AVATARES_CLOUDINARY,
  titulo = 'Elige tu avatar',
}) {
  const [hoverId, setHoverId] = useState(null);

  return (
    <div
      style={{
        backgroundColor: '#0b0f19',
        border: '1px solid rgba(0, 255, 102, 0.22)',
        borderRadius: '14px',
        padding: '20px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          flexWrap: 'wrap',
          marginBottom: '18px',
          paddingBottom: '14px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        }}
      >
        <div>
          <div
            style={{
              fontSize: '0.75rem',
              color: '#00ff66',
              fontWeight: '800',
              textTransform: 'uppercase',
              letterSpacing: '0.6px',
              marginBottom: '4px',
            }}
          >
            Galería de avatares
          </div>
          <div style={{ fontSize: '1rem', fontWeight: '800', color: '#fff' }}>{titulo}</div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '0.82rem', color: '#94a3b8' }}>Vista previa:</span>
          <img
            src={avatarActual || avatares[0]?.url}
            alt="Vista previa de avatar"
            width="52"
            height="52"
            style={{
              width: '52px',
              height: '52px',
              borderRadius: '50%',
              objectFit: 'cover',
              border: '2px solid #00ff66',
            }}
          />
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(84px, 1fr))',
          gap: '16px',
          justifyItems: 'center',
        }}
      >
        {avatares.map((av) => {
          const seleccionado = avatarActual === av.url;
          const estaHover = hoverId === av.id;

          return (
            <button
              key={av.id}
              type="button"
              onClick={() => onSeleccionarAvatar(av.url)}
              onMouseEnter={() => setHoverId(av.id)}
              onMouseLeave={() => setHoverId(null)}
              title={av.nombre}
              style={{
                background: 'transparent',
                border: 'none',
                padding: '4px',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '6px',
                transform: seleccionado || estaHover ? 'scale(1.06)' : 'scale(1)',
                transition: 'transform 0.2s ease',
              }}
            >
              <img
                src={av.url}
                alt={av.nombre}
                width="72"
                height="72"
                style={{
                  width: '72px',
                  height: '72px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: seleccionado
                    ? '3px solid #00ff66'
                    : estaHover
                    ? '2px solid rgba(0, 255, 102, 0.6)'
                    : '2px solid rgba(255, 255, 255, 0.16)',
                  boxShadow: seleccionado ? '0 0 16px rgba(0, 255, 102, 0.35)' : 'none',
                }}
              />
              <span
                style={{
                  fontSize: '0.74rem',
                  fontWeight: seleccionado ? '800' : '600',
                  color: seleccionado ? '#00ff66' : '#cbd5e1',
                }}
              >
                {av.nombre}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}